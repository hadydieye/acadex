# API_SPECIFICATION — Contrats d'Interface et Flux Backend

## 1. Principes de Conception des Interfaces Backend

ACADEX utilise deux mécanismes complémentaires dans Next.js App Router :
1. **Next.js Server Actions** (`src/modules/<domaine>/actions.ts`) : Pour toutes les mutations déclenchées par l'interface utilisateur (formulaires React Hook Form, validations de sessions, éditeur Tiptap).
2. **Route Handlers REST** (`src/app/api/**/route.ts`) : Pour le streaming binaire (ZIP, prévisualisation PDF), les webhooks sécurisés (Worker Python) et les tâches planifiées (Cron).

### Format standardisé de réponse (`ActionResult<T>`)
Toutes les Server Actions retournent une union discriminée strictement typée :
- Succès : `{ ok: true, data: T }`
- Échec : `{ ok: false, error: { code: ErrorCode, message: string, fieldErrors?: Record<string, string[]> } }`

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

---

## 3. Contrats des Route Handlers REST (`/api/*`)

| Méthode & Route | Authentification | Payload / Réponse | Rôle |
| :--- | :--- | :--- | :--- |
| `GET /api/health` | Publique | `200 OK { status: "ok", timestamp }` | Sonde de disponibilité Vercel |
| `GET /api/documents/[id]/preview` | Session Cookie Owner | Redirection `302` vers URL signée Supabase Storage (validité 5 min) ou JSON pages extraites | Prévisualisation sécurisée d'un document privé |
| `POST /api/webhooks/worker-callback` | Header `X-Worker-Secret` | Body `{ documentId, status, pageCount?, error? }` → `200 OK` | Reçoit la notification de fin de traitement du Worker Python et crée une notification interne |
| `POST /api/cron/automation` | Header `Authorization: Bearer <CRON_SECRET>` | `200 OK { executedRules, generatedNotifications }` | Exécute le moteur d'automatisation déterministe horaire |
| `GET /api/export/zip` | Session Cookie Owner | Stream `application/zip` (`acadex-backup-YYYY-MM-DD.zip`) | Exporte l'intégralité de la base en JSON, les notes en Markdown et les fichiers Storage |
| `DELETE /api/account` | Session Cookie Owner + confirmation explicite | `200 OK` | Supprime tous les fichiers Storage puis supprime l'utilisateur `auth.users` |
