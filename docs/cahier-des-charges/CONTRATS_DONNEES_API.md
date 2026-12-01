# Modèle de données, permissions et contrats techniques

> Annexe du [Cahier des charges](../CAHIER_DES_CHARGES.md). **Ce document ne crée pas de second modèle de données.** La référence reste [DATABASE_SCHEMA.md](../DATABASE_SCHEMA.md) et [API_SPECIFICATION.md](../API_SPECIFICATION.md). Il liste :
> 1. la correspondance entre fonctionnalités et entités existantes ;
> 2. les **extensions de schéma requises** (ESR) par des exigences du cahier des charges, à reporter dans DATABASE_SCHEMA après validation ;
> 3. les **contrats API manquants** (CAM), à reporter dans API_SPECIFICATION ;
> 4. la matrice des permissions et le catalogue des codes d'erreur.

---

## 1. Correspondance fonctionnalités ↔ entités existantes

| Module | Entités (DATABASE_SCHEMA) | Opérations clés | Contrats existants |
| :--- | :--- | :--- | :--- |
| M00 Socle | `auth.users`, `profiles`, `notifications` | Connexion, garde, notifications | Middleware, `requireOwnerSession()` |
| M01 Dashboard | lecture de toutes les tables ci-dessous | Lecture agrégée | — (CAM-02) |
| M02 Académique | `academic_years`, `semesters`, `subjects`, `chapters`, `lessons`, `notes`, `progress_records` (init) | CRUD, ordre, courant | `createAcademicYear`, `createSubject`, `createChapter`, `upsertLesson`, `saveNote` |
| M03 Documents | `documents`, Storage `acadex-documents`, PGMQ `document_extraction` | Import, extraction, classement, aperçu | `requestDocumentUpload`, `confirmDocumentUpload`, `confirmDocumentClassification`, `retryDocumentExtraction`, `deleteDocument`, `GET /api/documents/[id]/preview`, `POST /api/webhooks/worker-callback` |
| M04 Assistant | `ai_conversations`, `ai_responses`, lecture `documents`/`notes` | Prompt, import, conversion | `buildContextualPrompt`, `importExternalAIResponse`, `generateViaFreeTierAPI`, `convertAIResponseToStudyItems` |
| M05 Planning | `schedule_slots`, `schedule_exceptions`, `tasks`, `study_sessions` | Emploi du temps, aléas, tâches, propositions | `upsertScheduleSlot`, `recordScheduleException`, `upsertTask`, `generateStudyProposals`, `respondToStudyProposal` |
| M06 Progrès | `progress_records`, `chapters.status` | Calcul, états | `updateSelfRating` |
| M07 Exercices | `assessments`, `questions`, `flashcards` | Passation, correction, SM-2 | `submitAssessmentAttempt`, `reviewFlashcard` |
| M08 Automatisation | `automation_logs`, `notifications`, PGMQ `automation_jobs` | Règles, approbations | `POST /api/cron/automation` |
| M09 Paramètres | `profiles`, toutes les tables (export), Storage | Préférences, export, suppression | `GET /api/export/zip`, `DELETE /api/account` |

Validations : chaque contrat valide ses entrées par un schéma Zod partagé client/serveur (`src/modules/<domaine>/schema.ts`) reprenant les règles de champ des annexes modules (ex. M02 §5). Les messages d'erreur Zod sont traduits en français.

## 2. Extensions de schéma requises (ESR)

| ID | Extension | Motif (exigences) | Priorité | Impact |
| :--- | :--- | :--- | :--- | :--- |
| ESR-01 | `chapters.status` : ajouter `to_review` ; renommer l'affichage de `reviewed` en « Lu » (ou renommer la valeur en `read`) ; ajouter `status_override text NULL` et `status_override_at timestamptz NULL` | 5 états exigés (FR-PROG-003, FR-PROG-005) — ECART-01 | P0 | Migration CHECK + 2 colonnes |
| ESR-02 | Table `assessment_attempts` (`id`, `user_id`, `assessment_id` FK CASCADE, `chapter_id` FK CASCADE, `started_at`, `submitted_at`, `duration_seconds`, `answers_json`, `points_json`, `score_pct numeric(5,2)`, `created_at`) + index `(user_id, chapter_id, submitted_at)` ; RLS standard | Historique des tentatives (FR-ASSESS-009, FR-PROG-009), calcul de E et Q (M06 §4.1) | P0 | Nouvelle table |
| ESR-03 | Table `availability_blocks` (`id`, `user_id`, `kind` `recurring`/`one_off`, `day_of_week` NULL, `date_start` NULL, `date_end` NULL, `start_time`, `end_time`, `label`) ; CHECK cohérence selon `kind` | Disponibilités personnelles (FR-PLAN-007) | P0 | Nouvelle table |
| ESR-04 | `documents.content_hash text NULL` + index `(user_id, content_hash)` ; `documents.extraction_warnings jsonb NOT NULL DEFAULT '[]'` | Doublons (FR-DOC-003), OCR partiel et autres avertissements (FR-DOC-019) | P0 | 2 colonnes |
| ESR-05 | `archived_at timestamptz NULL` sur `academic_years`, `semesters`, `subjects` | Archivage (FR-ACAD-013) | P1 | 3 colonnes |
| ESR-06 | Table `ai_quota_usage` (`user_id`, `provider`, `usage_date`, `request_count`, PK `(user_id, provider, usage_date)`) | Plafond local API gratuite (FR-AI-015), citée par TRD §2.4 | P1 | Nouvelle table |
| ESR-07 | `profiles.study_window_json jsonb` (par jour : début, fin) ; `profiles.notification_prefs_json jsonb` (heure du résumé, e-mails examens) | FR-PLAN-007, FR-SET-002, FR-SET-005 | P0 (fenêtre) / P1 (notifications) | 2 colonnes |
| ESR-08 | `last_viewed_at` sur `documents`, `notes`, `lessons` | « Derniers éléments consultés » au sens strict (PRD FR-DASH-04) — ECART-11 | P2 | 3 colonnes |
| ESR-09 | Configuration de recherche `french_unaccent` (dictionnaire `unaccent` + `french_stem`) utilisée par les colonnes générées `search_vector` | Recherche insensible aux accents (FR-SRCH-003) — ECART-05 | P0 | Migration SQL |
| ESR-10 | Table `task_chapters` (`task_id`, `chapter_id`, PK composée) | Examen multi-chapitres (FR-PLAN-017) | P1 | Nouvelle table |
| ESR-11 | Table `document_pages` (`document_id`, `page`, `text`, `search_vector`) | Recherche paginée à grande échelle, contournement de la limite `tsvector` (FR-DOC-021) — ECART-07 | P0 (ADR-017) | Nouvelle table |
| ESR-12 | Contrainte unique `(schedule_slot_id, original_date)` sur `schedule_exceptions` | BR-062 | P0 | Index unique |
| ESR-13 | Table `progress_snapshots` (`chapter_id`, `snapshot_date`, `mastery_pct`) | Courbe d'évolution (FR-PROG-011) | P1 | Nouvelle table |
| ESR-14 | Table `automation_settings` (`user_id`, `rule_code`, `enabled`) | Activer/désactiver une règle (FR-AUTO-010) | P1 | Nouvelle table |
| ESR-15 | `ai_responses.context_excerpts_json jsonb` (extraits fournis au prompt) | Vérification des citations (FR-AI-009) — ECART-12 | P0 (ADR-020) | 1 colonne |
| ESR-16 | Index uniques fonctionnels (sur `lower(unaccent(name))`) pour BR-016 | Unicité des noms | P0 | Index (nécessite une fonction `unaccent` immuable) |

**Statut au 01/12/2026 (ADR-023)** : ESR-01 (valeur `read`, ADR-018), ESR-02, -03, -04, -07 (fenêtre d'étude), -09, -11 (promue P0, ADR-017), -12, -15 (ADR-020) et -16 sont **intégrées à DATABASE_SCHEMA v1.1**. ESR-05, -06, -07 (volet notifications), -08, -10, -13, -14 restent différées (P1/P2).

Toute ESR doit respecter les conventions de DATABASE_SCHEMA §1 (`id`, `user_id`, horodatages, RLS `auth.uid() = user_id`).

## 3. Contrats API manquants (CAM)

Format de retour : `ActionResult<T>` (API_SPECIFICATION §1).

**Statut au 01/12/2026** : CAM-03, CAM-11 (contrats P0) et CAM-12 sont **spécifiés** dans API_SPECIFICATION §2.6–2.8 ; la lecture de statut de CAM-04 est spécifiée (`GET /api/documents/status`). Les autres CAM sont à spécifier au début de leur phase (IMPLEMENTATION_PLAN).

| ID | Module | Contrats à spécifier | Exigences |
| :--- | :--- | :--- | :--- |
| CAM-01 | Socle | `searchWorkspace({ q, types?, subjectId?, chapterId?, limit, cursor? })` → résultats typés avec extrait surligné et page | FR-SRCH-001 à 004 |
| CAM-02 | Dashboard | Service RSC `getDashboardSnapshot(now)` (lecture seule, par zones) | FR-DASH-001 à 013 |
| CAM-03 | Académique | `createSemester`, `updateAcademicYear`, `updateSemester`, `updateSubject`, `updateChapter`, `setCurrentAcademicYear`, `setCurrentSemester`, `deleteAcademicYear`, `deleteSemester`, `deleteSubject`, `deleteChapter`, `deleteLesson`, `deleteNote`, `reorderChapters`, `reorderLessons`, `getDeletionImpact`, `archiveEntity`/`unarchiveEntity` (P1), `duplicateSemesterStructure` (P2) | FR-ACAD-001 à 015 |
| CAM-04 | Documents | `updateDocumentMetadata({ documentId, title?, documentType? })`, `getStorageUsage()`, extension de `requestDocumentUpload` avec `contentHash` et `allowDuplicate`, `bulkClassifyDocuments` (P1), `bulkDeleteDocuments` (P1) | FR-DOC-003, 014, 018, 020 |
| CAM-05 | Assistant | `listConversations`, `renameConversation`, `deleteConversation`, `getContextExcerpts` (mode Extraits), `saveResponseAsNote` (P1), `buildSummaryParts` (P1) | FR-AI-010, 012, 013, 016 |
| CAM-06 | Planning | `deleteScheduleSlot`, `deactivateSlotFrom({ slotId, fromDate })`, `updateScheduleException`, `deleteScheduleException`, `deleteTask`, `rescheduleTask`, `upsertAvailabilityBlock`, `deleteAvailabilityBlock`, `approveAllProposals` | FR-PLAN-001 à 004, 007, 009, 014 |
| CAM-07 | Planning | `createStudySession`, `updateStudySession`, `startStudySession`, `completeStudySession({ actualMinutes })`, `markSessionMissed`, `correctSessionStatus`, `deleteStudySession` | FR-PLAN-010 à 012, FR-DASH-002 |
| CAM-08 | Progrès | `setChapterStatusOverride({ chapterId, status })` ; service public `recomputeChapterProgress(chapterId)` | FR-PROG-001, 003, 005 |
| CAM-09 | Exercices | `createAssessment`, `updateAssessment`, `deleteAssessment`, `duplicateAssessment`, `upsertQuestion`, `deleteQuestion`, `reorderQuestions`, `importQuestionsFromText`, `upsertFlashcard`, `deleteFlashcard`, `getDueFlashcards`, `saveAttemptDraft` (P1), extension de `submitAssessmentAttempt` pour l'auto-évaluation au barème | FR-ASSESS-001 à 013 |
| CAM-10 | Automatisation | `approveAutomationAction`, `dismissAutomationAction`, `approveAllPending`, `listAutomationLogs`, `markNotificationRead`, `markAllNotificationsRead`, `setAutomationRuleEnabled` (P1) | FR-AUTO-004 à 006, 010 ; FR-NOTIF-002 |
| CAM-11 | Paramètres | `updateProfile`, `updateStudyPreferences`, `updateThemePreference`, `updateNotificationPreferences` (P1), `updateAiPreferences` (P1), `changePassword`, `signOutAllSessions` (P1), paramètre `include` sur `GET /api/export/zip` | FR-SET-001 à 012 |
| CAM-12 | Socle | Route `GET /auth/callback` (échange du code des liens de réinitialisation Supabase) et pages SCR-AUTH-02/03 ; absentes de l'arborescence ARCHITECTURE §6 | FR-AUTH-004 |

## 4. Profils et matrice des permissions

| Acteur | Authentification | Peut | Ne peut pas |
| :--- | :--- | :--- | :--- |
| **Visiteur anonyme** | Aucune | `/login`, flux de réinitialisation, `GET /api/health` | Toute autre route ; toute table (`anon` révoqué) |
| **Propriétaire** (`OWNER`) | Session Supabase, `user.id = OWNER_USER_ID` | Toutes les fonctionnalités sur ses propres données | Accéder à des données d'un autre `user_id` ; forcer « Maîtrisé » ; contourner les approbations du système (les siennes valent décision) |
| **Utilisateur authentifié non propriétaire** | Session valide, id ≠ `OWNER_USER_ID` | Se déconnecter | Tout le reste (403) |
| **Worker Python** | `X-Worker-Secret` (entrant) ; rôle PostgreSQL dédié `acadex_worker` (`WORKER_DATABASE_URL`) + accès Storage en lecture au bucket (sortant) — ADR-014 | Lire la file `document_extraction`, télécharger le fichier concerné, écrire texte/pages/type/suggestion/statut du document, appeler `worker-callback` | Modifier `subject_id`/`chapter_id`/`classification_confirmed` (BR-035) ; lire d'autres tables que `documents`, `subjects`, `chapters` du semestre courant |
| **Ordonnanceur (cron)** | `Authorization: Bearer CRON_SECRET` | Exécuter `/api/cron/automation` | Toute autre route |
| **Workflow de sauvegarde** | Secret `DIRECT_URL` + passphrase GPG (GitHub Actions) | `pg_dump` en lecture | Écrire en base |

Matrice par opération (propriétaire seul autorisé, sauf mention) :

| Opération | Anonyme | Non propriétaire | Propriétaire | Worker | Cron |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Lire/écrire entités académiques, notes, tâches, sessions, évaluations | ✗ | ✗ | ✔ | ✗ | ✔ (règles M08 uniquement, via services) |
| Créer un document / téléverser | ✗ | ✗ | ✔ | ✗ | ✗ |
| Écrire le résultat d'extraction | ✗ | ✗ | ✗ | ✔ | ✔ (statut `failed TIMEOUT`, purge) |
| Valider un classement | ✗ | ✗ | ✔ | ✗ | ✗ |
| Approuver une proposition | ✗ | ✗ | ✔ | ✗ | ✗ |
| Exporter / supprimer le compte | ✗ | ✗ | ✔ | ✗ | ✗ |

## 5. Catalogue des codes d'erreur (`ErrorCode`)

| Code | HTTP équivalent | Usage |
| :--- | :--- | :--- |
| `VALIDATION_ERROR` | 400 | Échec Zod, avec `fieldErrors` |
| `UNAUTHORIZED` | 401 | Session absente/expirée, secret webhook/cron invalide |
| `FORBIDDEN` | 403 | Utilisateur non propriétaire ; action interdite (`FORBIDDEN_STATUS`) |
| `NOT_FOUND` | 404 | Ressource absente ou d'un autre `user_id` |
| `CONFLICT` | 409 | Concurrence ; `DUPLICATE_NAME`, `EXCEPTION_EXISTS`, `SLOT_OVERLAP`, `SESSION_CONFLICT`, `SESSION_ALREADY_RUNNING`, `PROPOSAL_ALREADY_HANDLED`, `ATTEMPT_ALREADY_SUBMITTED`, `CURRENT_ENTITY_DELETE` |
| `UNPROCESSABLE` | 422 | Règle métier : `DATE_OUT_OF_RANGE`, `EXCEPTION_DAY_MISMATCH`, `RANGE_TOO_LARGE`, `EMPTY_ASSESSMENT`, `INVALID_QUESTION`, `INVALID_SELF_RATING` |
| `PAYLOAD_TOO_LARGE` | 413 | Fichier > 50 Mo, réponse IA > 100 000 caractères |
| `QUOTA_EXCEEDED` | 429 / 507 | Quota de stockage ou quota IA |
| `UNSUPPORTED_FORMAT` | 415 | Format refusé |
| `EXTERNAL_ERROR` | 502 / 504 | Worker, Resend ou fournisseur IA indisponible |
| `INTERNAL_ERROR` | 500 | Erreur non prévue (message générique, Sentry) |

Codes d'extraction (`documents.extraction_error`, préfixe) : `UNSUPPORTED_FORMAT`, `CORRUPTED_FILE`, `PASSWORD_PROTECTED`, `EXTRACTION_ERROR`, `TIMEOUT`. Avertissements (`extraction_warnings`) : `NO_TEXT`, `OCR_PARTIAL`, `INDEX_TRUNCATED`.

> La hiérarchie `AppError` d'ARCHITECTURE §5 (Validation, Unauthorized/Forbidden, NotFound, ExternalQuota, Internal) est conservée ; les codes ci-dessus en sont des spécialisations (`code` + `subCode`).
