# API_SPECIFICATION — Contrats d'Interface et Flux Backend

## 1. Principes de Conception des Interfaces Backend

ACADEX utilise deux mécanismes complémentaires dans Next.js App Router :
1. **Next.js Server Actions** (`src/modules/<domaine>/actions.ts`) : Pour toutes les mutations déclenchées par l'interface utilisateur (formulaires React Hook Form, validations de sessions, éditeur Tiptap).
2. **Route Handlers REST** (`src/app/api/**/route.ts`) : Pour le streaming binaire (ZIP, prévisualisation PDF), les webhooks sécurisés (Worker Python) et les tâches planifiées (Cron).

### Format standardisé de réponse (`ActionResult<T>`)
Toutes les Server Actions retournent une union discriminée strictement typée :
- Succès : `{ ok: true, data: T }`
- Échec : `{ ok: false, error: { code: ErrorCode, message: string, fieldErrors?: Record<string, string[]> } }`

Les codes `ErrorCode` (et sous-codes métier) sont catalogués dans [CONTRATS_DONNEES_API §5](./cahier-des-charges/CONTRATS_DONNEES_API.md). Les messages sont en français.

### Gardes et pipeline commun (ADR-014)
Chaque Server Action suit le même pipeline : `schema.safeParse(input)` → `requireOwnerSession()` (sinon `UNAUTHORIZED` / `FORBIDDEN`) → service métier → `ActionResult<T>` → `revalidatePath` / `revalidateTag`. Toute référence reçue en entrée (`chapterId`, `subjectId`…) est vérifiée comme appartenant au propriétaire ; sinon `NOT_FOUND` (BR-002). Les Route Handlers système (cron, webhook du worker) utilisent `requireSystemContext()`.

### Lectures
Les lectures initiales des pages passent par des fonctions serveur `queries.ts` appelées dans les React Server Components (jamais par une Server Action). Les lectures répétées côté client (sondage) passent par des Route Handlers `GET` (§3), afin de ne pas bloquer les mutations : les Server Actions d'un même client s'exécutent en série. La limite de corps des Server Actions est portée à 2 Mo (`serverActions.bodySizeLimit`) pour les notes Tiptap.

---

## 2. Contrats des Server Actions par Module

### 2.1 Module `academics`
| Action | Entrée (Zod) | Rôle & Règles métier |
| :--- | :--- | :--- |
| `createAcademicYear` | `{ label, startDate, endDate, isCurrent }` | Crée l'année ; si `isCurrent = true`, désactive l'ancienne année active dans la même transaction |
| `createSubject` | `{ semesterId, code?, name, professorName?, credits, colorHex, targetMasteryPct }` | Crée une matière dans le semestre cible |
| `createChapter` | `{ subjectId, title, description?, difficulty, targetDate? }` | Crée le chapitre et initialise automatiquement sa ligne `progress_records` à `0 %` |
| `upsertLesson` | `{ id?, chapterId, title, lessonType, scheduledDate?, isRead? }` | Crée ou met à jour une leçon et recalcule `last_studied_at` si `isRead = true` |
| `saveNote` | `{ id?, chapterId, lessonId?, title, contentJson, contentMarkdown }` | Sauvegarde la note Tiptap et déclenche en arrière-plan l'analyse déterministe de blocs structurés (définitions/théorèmes) |

### 2.2 Module `documents`
| Action | Entrée (Zod) | Rôle & Règles métier |
| :--- | :--- | :--- |
| `requestDocumentUpload` | `{ filename, mimeType, fileSizeBytes, subjectId?, chapterId? }` | Valide l'extension/taille (≤ 50 Mo), crée l'entrée `documents` (`status: 'uploaded'`) et retourne une URL signée d'upload Supabase Storage |
| `confirmDocumentUpload` | `{ documentId }` | Passe le statut à `'queued'`, pousse le job dans la file PGMQ `document_extraction` et notifie le Worker Python |
| `confirmDocumentClassification` | `{ documentId, subjectId, chapterId, lessonId?, documentType }` | Enregistre la validation manuelle du classement académique |
| `retryDocumentExtraction` | `{ documentId }` | Réinitialise l'erreur et réinjecte le document dans PGMQ |
| `deleteDocument` | `{ documentId }` | Supprime l'objet dans Supabase Storage puis supprime la ligne PostgreSQL |

### 2.3 Module `ai-assistant`
| Action | Entrée (Zod) | Rôle & Règles métier |
| :--- | :--- | :--- |
| `buildContextualPrompt` | `{ conversationId?, subjectId?, chapterId?, mode, userQuery }` | Exécute une recherche FTS PostgreSQL sur les documents/notes liés, extrait les passages avec `documentId` et `page`, assemble le prompt structuré (mode Professeur/Exercices/Révision/Résumé) et le retourne prêt à copier |
| `importExternalAIResponse` | `{ conversationId?, subjectId?, chapterId?, mode, userQuery, generatedPrompt, source, rawResponseMarkdown }` | Parse la réponse collée depuis ChatGPT ou Gemini, sépare les citations documentaires des compléments généraux et sauvegarde dans `ai_conversations` / `ai_responses` |
| `generateViaFreeTierAPI` | `{ conversationId?, subjectId?, chapterId?, mode, userQuery }` | Optionnel : vérifie le quota journalier local ; si disponible, appelle l'API gratuite configurée ; si quota épuisé (`429`), retourne `QUOTA_EXCEEDED` avec le prompt prêt à copier |
| `convertAIResponseToStudyItems` | `{ responseId, targetChapterId, extractType: 'flashcards' \| 'quiz' }` | Extrait les paires Q/R structurées d'une réponse IA importée vers `flashcards` ou `assessments` |

### 2.4 Module `planner`
| Action | Entrée (Zod) | Rôle & Règles métier |
| :--- | :--- | :--- |
| `upsertScheduleSlot` | `{ id?, subjectId, dayOfWeek, startTime, endTime, sessionKind, groupLabel?, room? }` | Ajoute ou modifie un créneau récurrent après vérification d'absence de chevauchement |
| `recordScheduleException` | `{ scheduleSlotId, originalDate, exceptionType, newDate?, newStartTime?, newEndTime?, newGroupLabel?, reason? }` | Enregistre un cours reporté, annulé ou un changement de groupe pour une date précise |
| `upsertTask` | `{ id?, subjectId?, chapterId?, title, taskCategory, externalTicketRef?, priority, status, dueAt?, estimatedMinutes }` | Gère devoirs, examens et tickets professionnels |
| `generateStudyProposals` | `{ rangeStart, rangeEnd }` | Calcule de manière déterministe les créneaux libres (hors cours UGANC actifs et indisponibilités) et insère des `study_sessions` avec `approval_status = 'proposed'` |
| `respondToStudyProposal` | `{ sessionId, decision: 'approved' \| 'rejected', updatedStartsAt?, updatedEndsAt? }` | Applique la validation ou la modification horaire choisie par l'utilisateur |

### 2.5 Module `assessments` & `progress`
| Action | Entrée (Zod) | Rôle & Règles métier |
| :--- | :--- | :--- |
| `submitAssessmentAttempt` | `{ assessmentId, answers: Record<string, unknown> }` | Corrige les questions fermées, enregistre le score et déclenche le recalcul de `progress_records` |
| `reviewFlashcard` | `{ flashcardId, quality: 0 \| 1 \| 2 \| 3 }` | Applique l'algorithme SM-2 simplifié (`ease_factor`, `interval_days`, `next_review_at`) et met à jour `flashcards_retention_pct` |
| `updateSelfRating` | `{ chapterId, selfRatingPct }` | Met à jour l'auto-évaluation tout en respectant le plafond de 40 % si aucune évaluation pratique n'a été réalisée |

### 2.6 Module `academics` — contrats complémentaires (CAM-03, Phase 2)
| Action | Entrée (Zod) | Rôle & Règles métier |
| :--- | :--- | :--- |
| `updateAcademicYear` | `{ id, label?, startDate?, endDate? }` | Modifie l'année ; contrôle de l'inclusion des semestres existants (BR-014) et de l'unicité (BR-016) |
| `setCurrentAcademicYear` | `{ id }` | Rend l'année courante et désactive l'ancienne dans la même transaction (BR-015) |
| `deleteAcademicYear` | `{ id, confirmationName }` | Refus si courante (`CURRENT_ENTITY_DELETE`, BR-020) ; exige le nom exact ; cascade de DATABASE_SCHEMA §4 |
| `createSemester` | `{ academicYearId, name, orderIndex, startDate, endDate, isCurrent }` | Dates incluses dans l'année (`DATE_OUT_OF_RANGE`) ; unicité du nom dans l'année ; si `isCurrent`, bascule transactionnelle |
| `updateSemester` | `{ id, name?, orderIndex?, startDate?, endDate? }` | Mêmes contrôles |
| `setCurrentSemester` | `{ id }` | Le semestre courant doit appartenir à l'année courante (BR-015) ; bascule transactionnelle |
| `deleteSemester` | `{ id, confirmationName }` | Comme `deleteAcademicYear` |
| `updateSubject` | `{ id, code?, name?, professorName?, credits?, colorHex?, targetMasteryPct? }` | Validations de M02 §5 ; unicité dans le semestre |
| `deleteSubject` | `{ id, confirmationName }` | Cascade ; documents détachés (BR-019) |
| `updateChapter` | `{ id, title?, description?, difficulty?, targetDate? }` | Unicité du titre dans la matière ; avertissement si `targetDate` hors semestre (BR-022) |
| `deleteChapter` | `{ id }` | Cascade ; documents détachés |
| `reorderChapters` | `{ subjectId, orderedIds: uuid[] }` | Réécrit `order_index` 1..n en une transaction (BR-017) ; la liste doit contenir exactement les chapitres de la matière |
| `reorderLessons` | `{ chapterId, orderedIds: uuid[] }` | Idem pour les leçons |
| `deleteLesson` | `{ id }` | Notes et documents liés détachés (`lesson_id = NULL`) |
| `deleteNote` | `{ id }` | Suppression de la note |
| `getDeletionImpact` | `{ entity: 'academic_year' \| 'semester' \| 'subject' \| 'chapter' \| 'lesson', id }` | Lecture : compteurs par type d'élément supprimé ou détaché (M02 §6) |
| `upsertLesson` (extension) | ajout de `chapterId` modifiable | Déplacement uniquement vers un chapitre de la même matière (BR-013) |

### 2.7 Module `settings` — contrats complémentaires (CAM-11, Phases 2 et 6)
| Action | Entrée (Zod) | Rôle & Règles métier |
| :--- | :--- | :--- |
| `updateProfile` | `{ fullName, university, program, timezone }` | `timezone` : identifiant IANA valide |
| `updateStudyPreferences` | `{ defaultSessionMinutes (15–240), dailyMaxWorkMinutes (60–960), studyWindow }` | `studyWindow` : 7 entrées `{ start, end } \| null`, `end > start` |
| `updateThemePreference` | `{ theme: 'dark' \| 'light' \| 'system' }` | Persiste en base et en cookie (rendu sans flash) |
| `changePassword` | `{ currentPassword, newPassword }` | Vérifie l'ancien mot de passe ; nouveau ≥ 12 caractères |
| `updateNotificationPreferences`, `updateAiPreferences`, `signOutAllSessions` | — | P1 |

### 2.8 Socle — authentification (CAM-12, Phase 1)
| Élément | Contrat |
| :--- | :--- |
| `signIn` (Server Action) | `{ email, password, next? }` → session cookies ; échec : message unique « Identifiants incorrects. » ; `next` limité aux chemins internes (H-03) |
| `requestPasswordReset` (Server Action) | `{ email }` → réponse identique que l'adresse existe ou non ; e-mail envoyé par le SMTP Resend de Supabase Auth (ADR-022), lien vers `/auth/callback?next=/login/update-password` |
| `updatePassword` (Server Action) | `{ newPassword }` (≥ 12 caractères), session de récupération requise |
| `signOut` (Server Action) | Invalide la session et les cookies |
| `GET /auth/callback` | Échange le code du lien Supabase contre une session puis redirige vers `next` interne |

---

## 3. Contrats des Route Handlers REST (`/api/*`)

| Méthode & Route | Authentification | Payload / Réponse | Rôle |
| :--- | :--- | :--- | :--- |
| `GET /api/health` | Publique | `200 OK { status: "ok", timestamp }` | Sonde de disponibilité Vercel |
| `GET /api/documents/[id]/preview` | Session Cookie Owner | Redirection `302` vers URL signée Supabase Storage (validité 5 min) ou JSON pages extraites | Prévisualisation sécurisée d'un document privé |
| `GET /api/documents/status?ids=…` | Session Cookie Owner | `200 OK [{ id, extractionStatus, extractionError?, extractionWarnings, pageCount? }]` | Sondage du statut d'extraction (toutes les 3 s tant qu'un document est `queued`/`processing`) |
| `POST /api/webhooks/worker-callback` | Header `X-Worker-Secret` (`requireSystemContext()`) | Body `{ documentId, status, pageCount?, error? }` → `200 OK` | Reçoit la notification de fin de traitement du Worker Python et crée une notification interne |
| `POST` et `GET /api/cron/automation` | Header `Authorization: Bearer <CRON_SECRET>` (`requireSystemContext()`) — `POST` par GitHub Actions (horaire), `GET` par Vercel Cron (quotidien, en-tête ajouté automatiquement par Vercel) | `200 OK { executedRules, generatedNotifications }` | Exécute le moteur d'automatisation déterministe horaire |
| `GET /api/export/zip` | Session Cookie Owner | Stream `application/zip` (`acadex-backup-YYYY-MM-DD.zip`) | Exporte l'intégralité de la base en JSON, les notes en Markdown et les fichiers Storage |
| `DELETE /api/account` | Session Cookie Owner + confirmation explicite | `200 OK` | Supprime tous les fichiers Storage puis supprime l'utilisateur `auth.users` |
