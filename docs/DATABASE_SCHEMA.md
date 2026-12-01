# DATABASE_SCHEMA — Modèle de Données PostgreSQL & Drizzle ORM

## 1. Vue d'Ensemble et Conventions

- **SGBD** : PostgreSQL 15+ (hébergé sur Supabase)
- **Extensions requises** : `uuid-ossp` (ou `pgcrypto` pour `gen_random_uuid()`), `pgmq` (files d'attente), `unaccent` (amélioration de la recherche plein texte en français).
- **Conventions de nommage** :
  - Tables et colonnes en `snake_case` dans PostgreSQL, mappées en `camelCase` dans les schémas Drizzle (`src/db/schema/*.ts`).
  - Toutes les tables métier possèdent :
    - `id` : `uuid` (`PRIMARY KEY DEFAULT gen_random_uuid()`)
    - `user_id` : `uuid` (`NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`)
    - `created_at` : `timestamptz` (`NOT NULL DEFAULT now()`)
    - `updated_at` : `timestamptz` (`NOT NULL DEFAULT now()`)

---

## 2. Diagramme Entité-Relation (Mermaid)

```mermaid
erDiagram
    PROFILES ||--o{ ACADEMIC_YEARS : owns
    ACADEMIC_YEARS ||--o{ SEMESTERS : contains
    SEMESTERS ||--o{ SUBJECTS : contains
    SUBJECTS ||--o{ CHAPTERS : contains
    CHAPTERS ||--o{ LESSONS : contains
    CHAPTERS ||--o{ DOCUMENTS : references
    SUBJECTS ||--o{ DOCUMENTS : categorizes
    LESSONS ||--o{ NOTES : has
    CHAPTERS ||--o{ NOTES : has
    SUBJECTS ||--o{ SCHEDULE_SLOTS : scheduled_in
    SCHEDULE_SLOTS ||--o{ SCHEDULE_EXCEPTIONS : modified_by
    SUBJECTS ||--o{ TASKS : linked_to
    CHAPTERS ||--o{ TASKS : linked_to
    TASKS ||--o{ STUDY_SESSIONS : planned_as
    CHAPTERS ||--o{ STUDY_SESSIONS : focuses_on
    CHAPTERS ||--o{ ASSESSMENTS : evaluates
    ASSESSMENTS ||--o{ QUESTIONS : contains
    CHAPTERS ||--o{ FLASHCARDS : drills
    CHAPTERS ||--|| PROGRESS_RECORDS : tracks
    CHAPTERS ||--o{ AI_CONVERSATIONS : contextualizes
    AI_CONVERSATIONS ||--o{ AI_RESPONSES : contains
```

---

## 3. Catalogue Détaillé des Tables

### 3.1 `profiles` — Profil et préférences du propriétaire unique
- **Rôle** : Étend `auth.users` avec les paramètres académiques, préférences d'étude et configuration UI.
- **Clé primaire** : `id` (`uuid`, FK vers `auth.users.id ON DELETE CASCADE`).
- **Colonnes** :
  - `id` (`uuid`, PK, FK `auth.users.id`)
  - `full_name` (`text`, NOT NULL)
  - `university` (`text`, NOT NULL, DEFAULT `'UGANC'`)
  - `program` (`text`, NOT NULL, DEFAULT `'Licence 1 — Intelligence Artificielle et Analyse Prédictive'`)
  - `timezone` (`text`, NOT NULL, DEFAULT `'Africa/Conakry'`)
  - `theme_preference` (`text`, NOT NULL, DEFAULT `'dark'`, CHECK `IN ('dark', 'light', 'system')`)
  - `default_session_minutes` (`integer`, NOT NULL, DEFAULT `50`, CHECK `> 0 AND <= 240`)
  - `daily_max_work_minutes` (`integer`, NOT NULL, DEFAULT `480`)
  - `ai_mode_preference` (`text`, NOT NULL, DEFAULT `'manual_bridge'`, CHECK `IN ('manual_bridge', 'free_api')`)
  - `created_at`, `updated_at` (`timestamptz`, NOT NULL)

### 3.2 `academic_years` — Années universitaires
- **Rôle** : Regroupe les semestres d'une année académique (ex. `2026-2027`).
- **Colonnes** :
  - `id` (`uuid`, PK)
  - `user_id` (`uuid`, NOT NULL, FK `profiles.id ON DELETE CASCADE`)
  - `label` (`text`, NOT NULL — ex. `'2026-2027'`)
  - `start_date` (`date`, NOT NULL)
  - `end_date` (`date`, NOT NULL, CHECK `end_date > start_date`)
  - `is_current` (`boolean`, NOT NULL, DEFAULT `false`)
  - `created_at`, `updated_at` (`timestamptz`)
- **Index & Contraintes** : Index partiel unique `(user_id) WHERE is_current = true` garantissant une seule année active à la fois.

### 3.3 `semesters` — Semestres universitaires
- **Rôle** : Subdivise une année académique (Semestre 1, Semestre 2).
- **Colonnes** :
  - `id` (`uuid`, PK)
  - `user_id` (`uuid`, NOT NULL, FK `profiles.id ON DELETE CASCADE`)
  - `academic_year_id` (`uuid`, NOT NULL, FK `academic_years.id ON DELETE CASCADE`)
  - `name` (`text`, NOT NULL — ex. `'Semestre 1'`)
  - `order_index` (`smallint`, NOT NULL, DEFAULT `1`)
  - `start_date` (`date`, NOT NULL)
  - `end_date` (`date`, NOT NULL, CHECK `end_date > start_date`)
  - `is_current` (`boolean`, NOT NULL, DEFAULT `false`)
  - `created_at`, `updated_at` (`timestamptz`)
- **Index & Contraintes** : Index partiel unique `(user_id) WHERE is_current = true` ; index sur `(academic_year_id, order_index)`.

### 3.4 `subjects` — Matières / Unités d'Enseignement
- **Rôle** : Représente chaque matière du semestre (ex. *Algèbre Linéaire*, *Algorithmique & Python*, *Probabilités*).
- **Colonnes** :
  - `id` (`uuid`, PK)
  - `user_id` (`uuid`, NOT NULL, FK `profiles.id ON DELETE CASCADE`)
  - `semester_id` (`uuid`, NOT NULL, FK `semesters.id ON DELETE CASCADE`)
  - `code` (`text`, NULL — code UE/ECUE)
  - `name` (`text`, NOT NULL)
  - `professor_name` (`text`, NULL)
  - `credits` (`numeric(4,1)`, NOT NULL, DEFAULT `3.0`)
  - `color_hex` (`text`, NOT NULL, DEFAULT `'#C5A66D'`)
  - `target_mastery_pct` (`smallint`, NOT NULL, DEFAULT `80`, CHECK `BETWEEN 0 AND 100`)
  - `created_at`, `updated_at` (`timestamptz`)
- **Index** : `(user_id, semester_id)`.

### 3.5 `chapters` — Chapitres d'une matière
- **Rôle** : Unité granulaire d'apprentissage, de révision et de calcul de maîtrise.
- **Colonnes** :
  - `id` (`uuid`, PK)
  - `user_id` (`uuid`, NOT NULL, FK `profiles.id ON DELETE CASCADE`)
  - `subject_id` (`uuid`, NOT NULL, FK `subjects.id ON DELETE CASCADE`)
  - `order_index` (`integer`, NOT NULL, DEFAULT `1`)
  - `title` (`text`, NOT NULL)
  - `description` (`text`, NULL)
  - `status` (`text`, NOT NULL, DEFAULT `'not_started'`, CHECK `IN ('not_started', 'in_progress', 'reviewed', 'mastered')`)
  - `difficulty` (`smallint`, NOT NULL, DEFAULT `3`, CHECK `BETWEEN 1 AND 5`)
  - `target_date` (`date`, NULL)
  - `created_at`, `updated_at` (`timestamptz`)
- **Index** : `(subject_id, order_index)`, `(user_id, status)`.

### 3.6 `lessons` — Leçons et séances de cours
- **Rôle** : Représente chaque séance (CM, TD, TP, travail autonome) rattachée à un chapitre.
- **Colonnes** :
  - `id` (`uuid`, PK)
  - `user_id` (`uuid`, NOT NULL, FK `profiles.id ON DELETE CASCADE`)
  - `chapter_id` (`uuid`, NOT NULL, FK `chapters.id ON DELETE CASCADE`)
  - `title` (`text`, NOT NULL)
  - `lesson_type` (`text`, NOT NULL, DEFAULT `'cm'`, CHECK `IN ('cm', 'td', 'tp', 'self_study')`)
  - `scheduled_date` (`date`, NULL)
  - `is_read` (`boolean`, NOT NULL, DEFAULT `false`)
  - `order_index` (`integer`, NOT NULL, DEFAULT `1`)
  - `created_at`, `updated_at` (`timestamptz`)
- **Index** : `(chapter_id, order_index)`.

### 3.7 `documents` — Supports pédagogiques et extraction FTS
- **Rôle** : Métadonnées des fichiers stockés sur Supabase Storage, contenu extrait par le worker Python, classification suggérée et index de recherche plein texte.
- **Colonnes** :
  - `id` (`uuid`, PK)
  - `user_id` (`uuid`, NOT NULL, FK `profiles.id ON DELETE CASCADE`)
  - `subject_id` (`uuid`, NULL, FK `subjects.id ON DELETE SET NULL`)
  - `chapter_id` (`uuid`, NULL, FK `chapters.id ON DELETE SET NULL`)
  - `lesson_id` (`uuid`, NULL, FK `lessons.id ON DELETE SET NULL`)
  - `title` (`text`, NOT NULL)
  - `original_filename` (`text`, NOT NULL)
  - `storage_path` (`text`, NOT NULL, UNIQUE)
  - `mime_type` (`text`, NOT NULL)
  - `file_size_bytes` (`bigint`, NOT NULL, CHECK `> 0`)
  - `document_type` (`text`, NOT NULL, DEFAULT `'autre'`, CHECK `IN ('cours_magistral', 'td', 'tp', 'annale_examen', 'fiche_revision', 'livre_reference', 'autre')`)
  - `extraction_status` (`text`, NOT NULL, DEFAULT `'uploaded'`, CHECK `IN ('uploaded', 'queued', 'processing', 'ready', 'failed')`)
  - `extraction_error` (`text`, NULL)
  - `page_count` (`integer`, NULL)
  - `extracted_text` (`text`, NULL)
  - `structured_pages` (`jsonb`, NULL — tableau `[{ "page": 1, "text": "..." }]` pour citations précises)
  - `suggested_subject_id` (`uuid`, NULL, FK `subjects.id ON DELETE SET NULL`)
  - `suggested_chapter_id` (`uuid`, NULL, FK `chapters.id ON DELETE SET NULL`)
  - `suggestion_confidence` (`numeric(3,2)`, NULL)
  - `classification_confirmed` (`boolean`, NOT NULL, DEFAULT `false`)
  - `search_vector` (`tsvector`, GENERATED ALWAYS AS (`to_tsvector('french', coalesce(title, '') || ' ' || coalesce(extracted_text, ''))`) STORED)
  - `created_at`, `updated_at` (`timestamptz`)
- **Index** :
  - `idx_documents_search_vector` : `GIN (search_vector)` pour recherche plein texte rapide.
  - `(user_id, subject_id, chapter_id)` et `(user_id, extraction_status)`.

### 3.8 `notes` — Notes enrichies (Tiptap)
- **Rôle** : Contenu rédigé par l'étudiant (synthèses, prise de notes en cours, fiches).
- **Colonnes** :
  - `id` (`uuid`, PK)
  - `user_id` (`uuid`, NOT NULL, FK `profiles.id ON DELETE CASCADE`)
  - `chapter_id` (`uuid`, NOT NULL, FK `chapters.id ON DELETE CASCADE`)
  - `lesson_id` (`uuid`, NULL, FK `lessons.id ON DELETE SET NULL`)
  - `title` (`text`, NOT NULL)
  - `content_json` (`jsonb`, NOT NULL — arbre documentaire Tiptap)
  - `content_markdown` (`text`, NOT NULL, DEFAULT `''` — export et contexte IA)
  - `search_vector` (`tsvector`, GENERATED ALWAYS AS (`to_tsvector('french', coalesce(title, '') || ' ' || coalesce(content_markdown, ''))`) STORED)
  - `created_at`, `updated_at` (`timestamptz`)
- **Index** : `GIN (search_vector)`, `(user_id, chapter_id)`.

### 3.9 `schedule_slots` & `schedule_exceptions` — Emploi du temps universitaire & aléas (Tables techniques dédiées)
- **Rôle** : Modéliser les cours hebdomadaires récurrents de l'UGANC et gérer proprement les reports, annulations ou changements de groupes sans altérer la grille de référence.
- **Colonnes `schedule_slots`** :
  - `id` (`uuid`, PK), `user_id` (`uuid`, FK), `subject_id` (`uuid`, FK `subjects.id ON DELETE CASCADE`)
  - `day_of_week` (`smallint`, NOT NULL, CHECK `BETWEEN 1 AND 7` — 1 = Lundi)
  - `start_time` (`time`, NOT NULL), `end_time` (`time`, NOT NULL, CHECK `end_time > start_time`)
  - `session_kind` (`text`, NOT NULL, CHECK `IN ('cm', 'td', 'tp')`)
  - `group_label` (`text`, NULL — ex. `'Groupe A'`)
  - `room` (`text`, NULL)
  - `is_active` (`boolean`, NOT NULL, DEFAULT `true`)
- **Colonnes `schedule_exceptions`** :
  - `id` (`uuid`, PK), `user_id` (`uuid`, FK), `schedule_slot_id` (`uuid`, FK `schedule_slots.id ON DELETE CASCADE`)
  - `original_date` (`date`, NOT NULL)
  - `exception_type` (`text`, NOT NULL, CHECK `IN ('postponed', 'cancelled', 'group_changed', 'room_changed')`)
  - `new_date` (`date`, NULL), `new_start_time` (`time`, NULL), `new_end_time` (`time`, NULL)
  - `new_group_label` (`text`, NULL), `new_room` (`text`, NULL), `reason` (`text`, NULL)

### 3.10 `tasks` — Devoirs, examens et tickets professionnels
- **Rôle** : Centralise toutes les obligations ponctuelles (académiques et professionnelles).
- **Colonnes** :
  - `id` (`uuid`, PK)
  - `user_id` (`uuid`, NOT NULL, FK `profiles.id ON DELETE CASCADE`)
  - `subject_id` (`uuid`, NULL, FK `subjects.id ON DELETE SET NULL`)
  - `chapter_id` (`uuid`, NULL, FK `chapters.id ON DELETE SET NULL`)
  - `title` (`text`, NOT NULL)
  - `description` (`text`, NULL)
  - `task_category` (`text`, NOT NULL, CHECK `IN ('homework', 'exam', 'revision', 'pro_ticket', 'personal')`)
  - `external_ticket_ref` (`text`, NULL — identifiant du ticket pro le cas échéant)
  - `priority` (`text`, NOT NULL, DEFAULT `'medium'`, CHECK `IN ('low', 'medium', 'high', 'urgent')`)
  - `status` (`text`, NOT NULL, DEFAULT `'todo'`, CHECK `IN ('todo', 'in_progress', 'done', 'deferred')`)
  - `due_at` (`timestamptz`, NULL)
  - `estimated_minutes` (`integer`, NOT NULL, DEFAULT `60`, CHECK `> 0`)
  - `completed_at` (`timestamptz`, NULL)
  - `created_at`, `updated_at` (`timestamptz`)
- **Index** : `(user_id, status, due_at)`, `(user_id, task_category)`.

### 3.11 `study_sessions` — Sessions de travail planifiées et réalisées
- **Rôle** : Créneaux de travail proposés par le planificateur intelligent ou créés manuellement, avec cycle d'approbation utilisateur.
- **Colonnes** :
  - `id` (`uuid`, PK)
  - `user_id` (`uuid`, NOT NULL, FK `profiles.id ON DELETE CASCADE`)
  - `subject_id` (`uuid`, NULL, FK `subjects.id ON DELETE SET NULL`)
  - `chapter_id` (`uuid`, NULL, FK `chapters.id ON DELETE SET NULL`)
  - `task_id` (`uuid`, NULL, FK `tasks.id ON DELETE SET NULL`)
  - `title` (`text`, NOT NULL)
  - `starts_at` (`timestamptz`, NOT NULL)
  - `ends_at` (`timestamptz`, NOT NULL, CHECK `ends_at > starts_at`)
  - `source` (`text`, NOT NULL, DEFAULT `'manual'`, CHECK `IN ('manual', 'planner_suggestion', 'automation_reschedule')`)
  - `approval_status` (`text`, NOT NULL, DEFAULT `'approved'`, CHECK `IN ('proposed', 'approved', 'rejected')`)
  - `execution_status` (`text`, NOT NULL, DEFAULT `'planned'`, CHECK `IN ('planned', 'in_progress', 'completed', 'missed')`)
  - `actual_minutes` (`integer`, NULL)
  - `notes` (`text`, NULL)
  - `created_at`, `updated_at` (`timestamptz`)
- **Index** : `(user_id, starts_at, ends_at)`, `(user_id, approval_status)`.

### 3.12 `assessments`, `questions` & `flashcards` — Évaluations et répétition espacée
- **Colonnes `assessments`** :
  - `id` (`uuid`, PK), `user_id` (`uuid`, FK), `chapter_id` (`uuid`, FK `chapters.id ON DELETE CASCADE`)
  - `title` (`text`, NOT NULL)
  - `assessment_type` (`text`, NOT NULL, CHECK `IN ('quiz', 'exercise_set', 'mock_exam')`)
  - `origin` (`text`, NOT NULL, DEFAULT `'manual'`, CHECK `IN ('manual', 'deterministic_rule', 'ai_imported')`)
  - `last_score_pct` (`numeric(5,2)`, NULL, CHECK `BETWEEN 0 AND 100`)
  - `attempts_count` (`integer`, NOT NULL, DEFAULT `0`)
  - `last_attempted_at` (`timestamptz`, NULL)
  - `created_at`, `updated_at` (`timestamptz`)
- **Colonnes `questions`** :
  - `id` (`uuid`, PK), `user_id` (`uuid`, FK), `assessment_id` (`uuid`, FK `assessments.id ON DELETE CASCADE`)
  - `order_index` (`integer`, NOT NULL)
  - `question_type` (`text`, NOT NULL, CHECK `IN ('single_choice', 'multiple_choice', 'true_false', 'short_answer', 'open_exercise')`)
  - `prompt_markdown` (`text`, NOT NULL)
  - `options_json` (`jsonb`, NULL — choix possibles pour QCM)
  - `correct_answer_json` (`jsonb`, NOT NULL)
  - `explanation_markdown` (`text`, NULL)
  - `source_document_id` (`uuid`, NULL, FK `documents.id ON DELETE SET NULL`)
  - `source_page` (`integer`, NULL)
- **Colonnes `flashcards`** :
  - `id` (`uuid`, PK), `user_id` (`uuid`, FK), `chapter_id` (`uuid`, FK `chapters.id ON DELETE CASCADE`)
  - `front_markdown` (`text`, NOT NULL), `back_markdown` (`text`, NOT NULL)
  - `origin` (`text`, NOT NULL, DEFAULT `'manual'`, CHECK `IN ('manual', 'deterministic_rule', 'ai_imported')`)
  - `ease_factor` (`numeric(4,2)`, NOT NULL, DEFAULT `2.50`)
  - `interval_days` (`integer`, NOT NULL, DEFAULT `0`)
  - `repetitions` (`integer`, NOT NULL, DEFAULT `0`)
  - `next_review_at` (`timestamptz`, NOT NULL, DEFAULT `now()`)
  - `last_reviewed_at` (`timestamptz`, NULL)

### 3.13 `progress_records` — Suivi objectif de maîtrise par chapitre
- **Rôle** : Agrège en temps réel les métriques de lecture et d'évaluation pour distinguer un chapitre simplement parcouru d'un chapitre réellement maîtrisé.
- **Colonnes** :
  - `id` (`uuid`, PK), `user_id` (`uuid`, FK), `chapter_id` (`uuid`, NOT NULL, UNIQUE, FK `chapters.id ON DELETE CASCADE`)
  - `self_rating_pct` (`smallint`, NOT NULL, DEFAULT `0`, CHECK `BETWEEN 0 AND 100`)
  - `exercises_avg_pct` (`numeric(5,2)`, NOT NULL, DEFAULT `0`)
  - `quizzes_avg_pct` (`numeric(5,2)`, NOT NULL, DEFAULT `0`)
  - `flashcards_retention_pct` (`numeric(5,2)`, NOT NULL, DEFAULT `0`)
  - `has_practical_validation` (`boolean`, NOT NULL, DEFAULT `false` — vrai dès qu'au moins un quiz ou exercice est complété)
  - `computed_mastery_pct` (`numeric(5,2)`, NOT NULL, DEFAULT `0` — plafonné à `40.00` si `has_practical_validation = false`)
  - `total_study_minutes` (`integer`, NOT NULL, DEFAULT `0`)
  - `last_studied_at` (`timestamptz`, NULL)
  - `updated_at` (`timestamptz`, NOT NULL)

### 3.14 `ai_conversations` & `ai_responses` — Historique IA hybride et traçabilité
- **Colonnes `ai_conversations`** :
  - `id` (`uuid`, PK), `user_id` (`uuid`, FK)
  - `subject_id` (`uuid`, NULL, FK `subjects.id ON DELETE SET NULL`)
  - `chapter_id` (`uuid`, NULL, FK `chapters.id ON DELETE SET NULL`)
  - `mode` (`text`, NOT NULL, CHECK `IN ('professor', 'exercises', 'revision', 'summary')`)
  - `title` (`text`, NOT NULL)
  - `created_at`, `updated_at` (`timestamptz`)
- **Colonnes `ai_responses`** :
  - `id` (`uuid`, PK), `user_id` (`uuid`, FK), `conversation_id` (`uuid`, NOT NULL, FK `ai_conversations.id ON DELETE CASCADE`)
  - `user_query` (`text`, NOT NULL)
  - `generated_prompt` (`text`, NOT NULL — prompt contextualisé produit par ACADEX)
  - `response_source` (`text`, NOT NULL, CHECK `IN ('chatgpt_manual_import', 'gemini_manual_import', 'free_api_gemini', 'free_api_groq', 'local_fts_extract')`)
  - `raw_response_markdown` (`text`, NOT NULL)
  - `citations_json` (`jsonb`, NOT NULL, DEFAULT `'[]'` — `[{ "documentId": "...", "title": "...", "page": 4, "excerpt": "..." }]`)
  - `has_general_knowledge_section` (`boolean`, NOT NULL, DEFAULT `false`)
  - `created_at` (`timestamptz`, NOT NULL)

### 3.15 Tables techniques complémentaires (`notifications`, `automation_logs`)
- **`notifications`** : `id`, `user_id`, `type` (`reminder`, `late_alert`, `planner_proposal`, `doc_ready`, `system`), `title`, `body`, `action_url`, `is_read`, `email_sent`, `created_at`.
- **`automation_logs`** : `id`, `user_id`, `rule_code` (ex. `UNSTUDIED_CHAPTER_48H`), `dedup_key` (`UNIQUE` pour garantir l'idempotence), `payload_json`, `status` (`executed`, `pending_approval`, `approved`, `dismissed`), `created_at`.

---

## 4. Règles de Suppression, Conservation et Confidentialité

1. **Suppression en cascade contrôlée** :
   - La suppression d'un `Subject` ou `Chapter` entraîne la suppression en cascade de ses leçons, notes, évaluations et flashcards, mais passe les `documents.subject_id` / `chapter_id` à `NULL` (`ON DELETE SET NULL`) afin de ne jamais détruire accidentellement un support PDF importé.
   - La suppression d'un document supprime également le fichier binaire dans **Supabase Storage** via une transaction applicative atomique.
2. **Droit à l'oubli total** : La suppression du compte propriétaire (`DELETE /api/account`) purge le bucket Storage dédié puis supprime l'entrée dans `auth.users`, déclenchant la suppression en cascade de l'intégralité des tables métier.
3. **Confidentialité** : Aucune donnée n'est partagée avec des tiers à des fins d'entraînement. Les extraits envoyés lors d'une utilisation manuelle vers ChatGPT/Gemini sont explicitement contrôlés et copiés par l'utilisateur lui-même.
