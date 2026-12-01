# DATABASE_SCHEMA — Modèle de Données PostgreSQL & Drizzle ORM

> **Version 1.1 (01/12/2026)** — intègre les extensions de schéma P0 acceptées (ADR-023 : ESR-01, -02, -03, -04, -07, -09, -11, -12, -15, -16), les décisions ADR-014, ADR-017, ADR-018, ADR-020 et les compléments issus de l'audit (`AUDIT_REPORT.md`, AUD-C02). Les extensions P1/P2 (ESR-05, -06, -08, -10, -13, -14) restent décrites dans [CONTRATS_DONNEES_API §2](./cahier-des-charges/CONTRATS_DONNEES_API.md) et ne font pas partie de la migration initiale.

## 1. Vue d'Ensemble et Conventions

- **SGBD** : PostgreSQL 15+ (hébergé sur Supabase)
- **Extensions requises** : `pgcrypto` (pour `gen_random_uuid()`), `pgmq` (files d'attente), `unaccent` (recherche insensible aux accents).
- **Configuration de recherche plein texte** (ESR-09) : configuration dédiée `french_unaccent` (copie de `french` dont les jetons passent par le dictionnaire `unaccent` puis `french_stem`). Toutes les colonnes `search_vector` utilisent `to_tsvector('french_unaccent', …)` ; les requêtes utilisent `websearch_to_tsquery('french_unaccent', …)`. « algebre » trouve donc « algèbre ».
- **Fonction immuable** `immutable_unaccent(text)` (enveloppe `IMMUTABLE` de `unaccent` avec dictionnaire explicite) pour les index d'unicité insensibles aux accents (ESR-16).
- **Conventions de nommage** :
  - Tables et colonnes en `snake_case` dans PostgreSQL, mappées en `camelCase` dans les schémas Drizzle (`src/db/schema/*.ts`).
  - Énumérations par contrainte `CHECK` sur une colonne `text`.
  - Toutes les tables métier possèdent :
    - `id` : `uuid` (`PRIMARY KEY DEFAULT gen_random_uuid()`)
    - `user_id` : `uuid` (`NOT NULL REFERENCES profiles(id) ON DELETE CASCADE` — `profiles.id` référence lui-même `auth.users(id) ON DELETE CASCADE`, ce qui assure la purge complète à la suppression du compte)
    - `created_at` : `timestamptz` (`NOT NULL DEFAULT now()`)
    - `updated_at` : `timestamptz` (`NOT NULL DEFAULT now()`), maintenu par le trigger SQL `set_updated_at()` (`BEFORE UPDATE`) sur chaque table, afin d'être correct quel que soit le client (application, worker, script)
  - Exceptions explicitement signalées : tables immuables (`assessment_attempts`, `ai_responses`, `document_pages`) sans `updated_at`.
- **Sécurité (ADR-014)** : RLS activé **et forcé** sur toutes les tables, `anon` révoqué, politique `auth.uid() = user_id` pour `authenticated`. Les requêtes Drizzle (rôle propriétaire) ne sont pas filtrées par RLS : le filtrage par `user_id` est obligatoire dans chaque repository. Le worker utilise le rôle dédié `acadex_worker` (droits listés au §5).

---

## 2. Diagramme Entité-Relation (Mermaid)

```mermaid
erDiagram
    PROFILES ||--o{ ACADEMIC_YEARS : owns
    PROFILES ||--o{ AVAILABILITY_BLOCKS : declares
    ACADEMIC_YEARS ||--o{ SEMESTERS : contains
    SEMESTERS ||--o{ SUBJECTS : contains
    SUBJECTS ||--o{ CHAPTERS : contains
    CHAPTERS ||--o{ LESSONS : contains
    CHAPTERS ||--o{ DOCUMENTS : references
    SUBJECTS ||--o{ DOCUMENTS : categorizes
    DOCUMENTS ||--o{ DOCUMENT_PAGES : split_into
    LESSONS ||--o{ NOTES : has
    CHAPTERS ||--o{ NOTES : has
    SUBJECTS ||--o{ SCHEDULE_SLOTS : scheduled_in
    SCHEDULE_SLOTS ||--o{ SCHEDULE_EXCEPTIONS : modified_by
    SUBJECTS ||--o{ TASKS : linked_to
    CHAPTERS ||--o{ TASKS : linked_to
    TASKS ||--o{ STUDY_SESSIONS : planned_as
    CHAPTERS ||--o{ STUDY_SESSIONS : focuses_on
    STUDY_SESSIONS ||--o{ STUDY_SESSIONS : rescheduled_as
    CHAPTERS ||--o{ ASSESSMENTS : evaluates
    ASSESSMENTS ||--o{ QUESTIONS : contains
    ASSESSMENTS ||--o{ ASSESSMENT_ATTEMPTS : attempted_in
    CHAPTERS ||--o{ FLASHCARDS : drills
    CHAPTERS ||--|| PROGRESS_RECORDS : tracks
    CHAPTERS ||--o{ AI_CONVERSATIONS : contextualizes
    AI_CONVERSATIONS ||--o{ AI_RESPONSES : contains
```

---

## 3. Catalogue Détaillé des Tables

### 3.1 `profiles` — Profil et préférences du propriétaire unique
- **Rôle** : Étend `auth.users` avec les paramètres académiques, préférences d'étude et configuration UI. Ligne créée par `scripts/seed-owner.ts`.
- **Clé primaire** : `id` (`uuid`, FK vers `auth.users.id ON DELETE CASCADE`).
- **Colonnes** :
  - `id` (`uuid`, PK, FK `auth.users.id`)
  - `full_name` (`text`, NOT NULL)
  - `university` (`text`, NOT NULL, DEFAULT `'UGANC'`)
  - `program` (`text`, NOT NULL, DEFAULT `'Licence 1 — Intelligence Artificielle et Analyse Prédictive'`)
  - `timezone` (`text`, NOT NULL, DEFAULT `'Africa/Conakry'`)
  - `theme_preference` (`text`, NOT NULL, DEFAULT `'dark'`, CHECK `IN ('dark', 'light', 'system')`)
  - `default_session_minutes` (`integer`, NOT NULL, DEFAULT `50`, CHECK `BETWEEN 15 AND 240`)
  - `daily_max_work_minutes` (`integer`, NOT NULL, DEFAULT `480`, CHECK `BETWEEN 60 AND 960`)
  - `study_window_json` (`jsonb`, NOT NULL — ESR-07 — fenêtre d'étude par jour ISO 1–7 : `{ "1": { "start": "08:00", "end": "22:00" }, …, "7": null }` ; `null` = aucun créneau ce jour ; DEFAULT : 08:00–22:00 tous les jours)
  - `ai_mode_preference` (`text`, NOT NULL, DEFAULT `'manual_bridge'`, CHECK `IN ('manual_bridge', 'free_api')`)
  - `created_at`, `updated_at` (`timestamptz`, NOT NULL)
- `notification_prefs_json` (ESR-07, volet notifications) est P1 et n'est pas créé dans la migration initiale.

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
- **Index & Contraintes** : Index partiel unique `(user_id) WHERE is_current = true` garantissant une seule année active à la fois ; index unique `(user_id, lower(immutable_unaccent(label)))` (ESR-16, BR-016).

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
- **Index & Contraintes** : Index partiel unique `(user_id) WHERE is_current = true` ; index sur `(academic_year_id, order_index)` ; index unique `(academic_year_id, lower(immutable_unaccent(name)))` (ESR-16). L'inclusion des dates dans celles de l'année (BR-014) est contrôlée par le service.

### 3.4 `subjects` — Matières / Unités d'Enseignement
- **Rôle** : Représente chaque matière du semestre (ex. *Algèbre Linéaire*, *Algorithmique & Python*, *Probabilités*).
- **Colonnes** :
  - `id` (`uuid`, PK)
  - `user_id` (`uuid`, NOT NULL, FK `profiles.id ON DELETE CASCADE`)
  - `semester_id` (`uuid`, NOT NULL, FK `semesters.id ON DELETE CASCADE`)
  - `code` (`text`, NULL — code UE/ECUE)
  - `name` (`text`, NOT NULL)
  - `professor_name` (`text`, NULL)
  - `credits` (`numeric(4,1)`, NOT NULL, DEFAULT `3.0`, CHECK `BETWEEN 0.5 AND 30` — sert aussi de coefficient, ECART-21)
  - `color_hex` (`text`, NOT NULL, DEFAULT `'#C5A66D'`, CHECK format `#RRGGBB`)
  - `target_mastery_pct` (`smallint`, NOT NULL, DEFAULT `80`, CHECK `BETWEEN 0 AND 100`)
  - `created_at`, `updated_at` (`timestamptz`)
- **Index** : `(user_id, semester_id)` ; index unique `(semester_id, lower(immutable_unaccent(name)))` (ESR-16).

### 3.5 `chapters` — Chapitres d'une matière
- **Rôle** : Unité granulaire d'apprentissage, de révision et de calcul de maîtrise.
- **Colonnes** :
  - `id` (`uuid`, PK)
  - `user_id` (`uuid`, NOT NULL, FK `profiles.id ON DELETE CASCADE`)
  - `subject_id` (`uuid`, NOT NULL, FK `subjects.id ON DELETE CASCADE`)
  - `order_index` (`integer`, NOT NULL, DEFAULT `1`)
  - `title` (`text`, NOT NULL)
  - `description` (`text`, NULL)
  - `status` (`text`, NOT NULL, DEFAULT `'not_started'`, CHECK `IN ('not_started', 'in_progress', 'read', 'to_review', 'mastered')` — ADR-018 ; libellés : Non commencé, En cours, Lu, À réviser, Maîtrisé)
  - `status_override` (`text`, NULL, CHECK `IN ('in_progress', 'read', 'to_review')` — ESR-01 ; forçage manuel, jamais `mastered`, BR-083)
  - `status_override_at` (`timestamptz`, NULL — ESR-01)
  - `difficulty` (`smallint`, NOT NULL, DEFAULT `3`, CHECK `BETWEEN 1 AND 5`)
  - `target_date` (`date`, NULL)
  - `created_at`, `updated_at` (`timestamptz`)
- **Index** : `(subject_id, order_index)`, `(user_id, status)` ; index unique `(subject_id, lower(immutable_unaccent(title)))` (ESR-16).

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

### 3.7 `documents` — Supports pédagogiques (métadonnées)
- **Rôle** : Métadonnées des fichiers stockés sur Supabase Storage, statut d'extraction et classification suggérée. Le **texte extrait est stocké page par page dans `document_pages`** (§3.16, ADR-017), qui remplace les colonnes `extracted_text` et `structured_pages` de la version 1.0 et réalise ADR-010 sous forme de table.
- **Colonnes** :
  - `id` (`uuid`, PK)
  - `user_id` (`uuid`, NOT NULL, FK `profiles.id ON DELETE CASCADE`)
  - `subject_id` (`uuid`, NULL, FK `subjects.id ON DELETE SET NULL`)
  - `chapter_id` (`uuid`, NULL, FK `chapters.id ON DELETE SET NULL`)
  - `lesson_id` (`uuid`, NULL, FK `lessons.id ON DELETE SET NULL`)
  - `title` (`text`, NOT NULL)
  - `original_filename` (`text`, NOT NULL)
  - `storage_path` (`text`, NOT NULL, UNIQUE — voir SECURITY §4)
  - `mime_type` (`text`, NOT NULL)
  - `file_size_bytes` (`bigint`, NOT NULL, CHECK `> 0 AND <= 52428800`)
  - `content_hash` (`text`, NULL — SHA-256 hexadécimal du fichier, ESR-04)
  - `document_type` (`text`, NOT NULL, DEFAULT `'autre'`, CHECK `IN ('cours_magistral', 'td', 'tp', 'annale_examen', 'fiche_revision', 'livre_reference', 'autre')`)
  - `extraction_status` (`text`, NOT NULL, DEFAULT `'uploaded'`, CHECK `IN ('uploaded', 'queued', 'processing', 'ready', 'failed')`)
  - `extraction_error` (`text`, NULL — format `CODE: message`, codes dans CONTRATS §5)
  - `extraction_warnings` (`jsonb`, NOT NULL, DEFAULT `'[]'` — ESR-04 ; ex. `[{ "code": "OCR_PARTIAL", "pages": [3, 7] }]`)
  - `extraction_started_at` (`timestamptz`, NULL — passage à `processing`, sert au délai maximal de 10 min)
  - `page_count` (`integer`, NULL)
  - `suggested_subject_id` (`uuid`, NULL, FK `subjects.id ON DELETE SET NULL`)
  - `suggested_chapter_id` (`uuid`, NULL, FK `chapters.id ON DELETE SET NULL`)
  - `suggestion_confidence` (`numeric(3,2)`, NULL)
  - `classification_confirmed` (`boolean`, NOT NULL, DEFAULT `false`)
  - `search_vector` (`tsvector`, GENERATED ALWAYS AS (`to_tsvector('french_unaccent', coalesce(title, ''))`) STORED — titre seul ; le contenu est indexé par page)
  - `created_at`, `updated_at` (`timestamptz`)
- **Index** :
  - `GIN (search_vector)`.
  - `(user_id, subject_id, chapter_id)`, `(user_id, extraction_status)`, `(user_id, content_hash)` (ESR-04).

### 3.8 `notes` — Notes enrichies (Tiptap)
- **Rôle** : Contenu rédigé par l'étudiant (synthèses, prise de notes en cours, fiches).
- **Colonnes** :
  - `id` (`uuid`, PK)
  - `user_id` (`uuid`, NOT NULL, FK `profiles.id ON DELETE CASCADE`)
  - `chapter_id` (`uuid`, NOT NULL, FK `chapters.id ON DELETE CASCADE`)
  - `lesson_id` (`uuid`, NULL, FK `lessons.id ON DELETE SET NULL`)
  - `title` (`text`, NOT NULL)
  - `content_json` (`jsonb`, NOT NULL — arbre documentaire Tiptap, ≤ 1 Mo sérialisé)
  - `content_markdown` (`text`, NOT NULL, DEFAULT `''` — export et contexte IA)
  - `search_vector` (`tsvector`, GENERATED ALWAYS AS (`to_tsvector('french_unaccent', coalesce(title, '') || ' ' || coalesce(content_markdown, ''))`) STORED)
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
  - `active_from` (`date`, NULL), `active_until` (`date`, NULL — changement de groupe définitif, FR-PLAN-003 : l'ancien créneau reçoit `active_until`, le nouveau `active_from`)
  - `created_at`, `updated_at` (`timestamptz`)
- **Colonnes `schedule_exceptions`** :
  - `id` (`uuid`, PK), `user_id` (`uuid`, FK), `schedule_slot_id` (`uuid`, FK `schedule_slots.id ON DELETE CASCADE`)
  - `original_date` (`date`, NOT NULL)
  - `exception_type` (`text`, NOT NULL, CHECK `IN ('postponed', 'cancelled', 'group_changed', 'room_changed')`)
  - `new_date` (`date`, NULL), `new_start_time` (`time`, NULL), `new_end_time` (`time`, NULL)
  - `new_group_label` (`text`, NULL), `new_room` (`text`, NULL), `reason` (`text`, NULL)
  - `created_at`, `updated_at` (`timestamptz`)
- **Contraintes** : unique `(schedule_slot_id, original_date)` (ESR-12, BR-062) ; CHECK : `postponed` ⇒ `new_date`, `new_start_time`, `new_end_time` renseignés ; `group_changed` ⇒ `new_group_label` renseigné ; `room_changed` ⇒ `new_room` renseigné.

### 3.9 bis `availability_blocks` — Indisponibilités personnelles (ESR-03)
- **Rôle** : Indisponibilités récurrentes (ex. tous les samedis 08:00–13:00) et ponctuelles (ex. du 12/01 au 14/01) exclues par le planificateur (FR-PLAN-007).
- **Colonnes** :
  - `id` (`uuid`, PK), `user_id` (`uuid`, FK)
  - `kind` (`text`, NOT NULL, CHECK `IN ('recurring', 'one_off')`)
  - `day_of_week` (`smallint`, NULL, CHECK `BETWEEN 1 AND 7`)
  - `date_start` (`date`, NULL), `date_end` (`date`, NULL)
  - `start_time` (`time`, NOT NULL), `end_time` (`time`, NOT NULL, CHECK `end_time > start_time`)
  - `label` (`text`, NULL)
  - `created_at`, `updated_at` (`timestamptz`)
- **Contraintes** : CHECK `recurring` ⇒ `day_of_week` renseigné et dates NULL ; `one_off` ⇒ `date_start` renseignée, `date_end >= date_start` (NULL = même jour), `day_of_week` NULL.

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
  - `previous_due_at` (`timestamptz`, NULL — dernière échéance avant report explicite, AC-PLAN-021)
  - `deferred_at` (`timestamptz`, NULL — date du dernier report explicite)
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
  - `rescheduled_from_session_id` (`uuid`, NULL, FK `study_sessions.id ON DELETE SET NULL` — session manquée à l'origine d'une proposition de report, AUTO-R03)
  - `title` (`text`, NOT NULL)
  - `starts_at` (`timestamptz`, NOT NULL)
  - `ends_at` (`timestamptz`, NOT NULL, CHECK `ends_at > starts_at`)
  - `source` (`text`, NOT NULL, DEFAULT `'manual'`, CHECK `IN ('manual', 'planner_suggestion', 'automation_reschedule')`)
  - `approval_status` (`text`, NOT NULL, DEFAULT `'approved'`, CHECK `IN ('proposed', 'approved', 'rejected')`)
  - `execution_status` (`text`, NOT NULL, DEFAULT `'planned'`, CHECK `IN ('planned', 'in_progress', 'completed', 'missed')`)
  - `started_at` (`timestamptz`, NULL — démarrage effectif, chronomètre)
  - `completed_at` (`timestamptz`, NULL — fin effective)
  - `actual_minutes` (`integer`, NULL, CHECK `>= 0`)
  - `notes` (`text`, NULL)
  - `created_at`, `updated_at` (`timestamptz`)
- **Index** : `(user_id, starts_at, ends_at)`, `(user_id, approval_status)` ; index partiel unique `(user_id) WHERE execution_status = 'in_progress'` (une seule session en cours, BR-073).

### 3.12 `assessments`, `questions`, `assessment_attempts` & `flashcards` — Évaluations et répétition espacée
- **Colonnes `assessments`** :
  - `id` (`uuid`, PK), `user_id` (`uuid`, FK), `chapter_id` (`uuid`, FK `chapters.id ON DELETE CASCADE`)
  - `title` (`text`, NOT NULL)
  - `assessment_type` (`text`, NOT NULL, CHECK `IN ('quiz', 'exercise_set', 'mock_exam')`)
  - `origin` (`text`, NOT NULL, DEFAULT `'manual'`, CHECK `IN ('manual', 'deterministic_rule', 'ai_imported')`)
  - `time_limit_seconds` (`integer`, NULL, CHECK `> 0` — mode chronométré, FR-ASSESS-006 ; NULL = libre)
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
  - `correct_answer_json` (`jsonb`, NOT NULL — formats de M07 §3)
  - `explanation_markdown` (`text`, NULL)
  - `source_document_id` (`uuid`, NULL, FK `documents.id ON DELETE SET NULL`)
  - `source_page` (`integer`, NULL)
  - `created_at`, `updated_at` (`timestamptz`)
- **Colonnes `assessment_attempts`** (ESR-02 — immuable après soumission, BR-091) :
  - `id` (`uuid`, PK), `user_id` (`uuid`, FK)
  - `assessment_id` (`uuid`, NOT NULL, FK `assessments.id ON DELETE CASCADE`)
  - `chapter_id` (`uuid`, NOT NULL, FK `chapters.id ON DELETE CASCADE`)
  - `started_at` (`timestamptz`, NOT NULL), `submitted_at` (`timestamptz`, NOT NULL)
  - `duration_seconds` (`integer`, NOT NULL, CHECK `>= 0`)
  - `answers_json` (`jsonb`, NOT NULL), `points_json` (`jsonb`, NOT NULL — points obtenus/possibles par question)
  - `score_pct` (`numeric(5,2)`, NOT NULL, CHECK `BETWEEN 0 AND 100`)
  - `created_at` (`timestamptz`, NOT NULL)
  - **Index** : `(user_id, chapter_id, submitted_at)`. Aucune mise à jour permise (pas de politique `UPDATE`, aucune action applicative).
- **Colonnes `flashcards`** :
  - `id` (`uuid`, PK), `user_id` (`uuid`, FK), `chapter_id` (`uuid`, FK `chapters.id ON DELETE CASCADE`)
  - `front_markdown` (`text`, NOT NULL), `back_markdown` (`text`, NOT NULL)
  - `origin` (`text`, NOT NULL, DEFAULT `'manual'`, CHECK `IN ('manual', 'deterministic_rule', 'ai_imported')`)
  - `ease_factor` (`numeric(4,2)`, NOT NULL, DEFAULT `2.50`, CHECK `BETWEEN 1.30 AND 3.00`)
  - `interval_days` (`integer`, NOT NULL, DEFAULT `0`, CHECK `BETWEEN 0 AND 365`)
  - `repetitions` (`integer`, NOT NULL, DEFAULT `0`)
  - `next_review_at` (`timestamptz`, NOT NULL, DEFAULT `now()`)
  - `last_reviewed_at` (`timestamptz`, NULL)
  - `created_at`, `updated_at` (`timestamptz`)
  - **Index** : `(user_id, next_review_at)`, `(chapter_id)`.

### 3.13 `progress_records` — Suivi objectif de maîtrise par chapitre
- **Rôle** : Agrège en temps réel les métriques de lecture et d'évaluation pour distinguer un chapitre simplement parcouru d'un chapitre réellement maîtrisé (calcul : ADR-019, M06 §4).
- **Colonnes** :
  - `id` (`uuid`, PK), `user_id` (`uuid`, NOT NULL, FK `profiles.id ON DELETE CASCADE`), `chapter_id` (`uuid`, NOT NULL, UNIQUE, FK `chapters.id ON DELETE CASCADE`)
  - `self_rating_pct` (`smallint`, NOT NULL, DEFAULT `0`, CHECK `IN (0, 25, 50, 75, 100)` — BR-086)
  - `exercises_avg_pct` (`numeric(5,2)`, NULL — NULL = composante indisponible, ADR-019)
  - `quizzes_avg_pct` (`numeric(5,2)`, NULL — idem)
  - `flashcards_retention_pct` (`numeric(5,2)`, NULL — idem)
  - `has_practical_validation` (`boolean`, NOT NULL, DEFAULT `false` — vrai dès qu'au moins un quiz, une série d'exercices ou un examen blanc est soumis)
  - `has_successful_attempt` (`boolean`, NOT NULL, DEFAULT `false` — au moins une tentative ≥ 60 %, ADR-019)
  - `computed_mastery_pct` (`numeric(5,2)`, NOT NULL, DEFAULT `0` — plafonné à `40.00` si `has_practical_validation = false`)
  - `total_study_minutes` (`integer`, NOT NULL, DEFAULT `0`)
  - `last_studied_at` (`timestamptz`, NULL)
  - `last_recomputed_at` (`timestamptz`, NULL — rattrapage AUTO-R12)
  - `created_at`, `updated_at` (`timestamptz`, NOT NULL)

### 3.14 `ai_conversations` & `ai_responses` — Historique IA hybride et traçabilité
- **Colonnes `ai_conversations`** :
  - `id` (`uuid`, PK), `user_id` (`uuid`, FK)
  - `subject_id` (`uuid`, NULL, FK `subjects.id ON DELETE SET NULL`)
  - `chapter_id` (`uuid`, NULL, FK `chapters.id ON DELETE SET NULL`)
  - `mode` (`text`, NOT NULL, CHECK `IN ('professor', 'exercises', 'revision', 'summary')`)
  - `title` (`text`, NOT NULL)
  - `created_at`, `updated_at` (`timestamptz`)
- **Colonnes `ai_responses`** (immuables) :
  - `id` (`uuid`, PK), `user_id` (`uuid`, FK), `conversation_id` (`uuid`, NOT NULL, FK `ai_conversations.id ON DELETE CASCADE`)
  - `user_query` (`text`, NOT NULL)
  - `generated_prompt` (`text`, NOT NULL — prompt contextualisé produit par ACADEX)
  - `context_excerpts_json` (`jsonb`, NOT NULL, DEFAULT `'[]'` — ESR-15, ADR-020 : extraits fournis au prompt `[{ "ref": "S1", "documentId": "…", "noteId": null, "title": "…", "page": 4, "excerpt": "…" }]`)
  - `response_source` (`text`, NOT NULL, CHECK `IN ('chatgpt_manual_import', 'gemini_manual_import', 'free_api_gemini', 'free_api_groq', 'local_fts_extract')`)
  - `raw_response_markdown` (`text`, NOT NULL, CHECK longueur ≤ 100 000)
  - `citations_json` (`jsonb`, NOT NULL, DEFAULT `'[]'` — `[{ "ref": "S2", "documentId": "…", "noteId": null, "title": "…", "page": 4, "excerpt": "…", "verified": true }]`)
  - `has_general_knowledge_section` (`boolean`, NOT NULL, DEFAULT `false`)
  - `is_structured` (`boolean`, NOT NULL, DEFAULT `true` — `false` = réponse « non structurée », BR-053)
  - `created_at` (`timestamptz`, NOT NULL)

### 3.15 Tables techniques complémentaires (`notifications`, `automation_logs`)
- **`notifications`** :
  - `id` (`uuid`, PK), `user_id` (`uuid`, FK)
  - `type` (`text`, NOT NULL, CHECK `IN ('reminder', 'late_alert', 'planner_proposal', 'doc_ready', 'system')`)
  - `title` (`text`, NOT NULL), `body` (`text`, NULL), `action_url` (`text`, NULL — chemin interne uniquement)
  - `is_read` (`boolean`, NOT NULL, DEFAULT `false`), `read_at` (`timestamptz`, NULL)
  - `email_sent` (`boolean`, NOT NULL, DEFAULT `false`)
  - `created_at`, `updated_at` (`timestamptz`)
  - **Index** : `(user_id, is_read, created_at DESC)`.
- **`automation_logs`** :
  - `id` (`uuid`, PK), `user_id` (`uuid`, FK)
  - `rule_code` (`text`, NOT NULL — ex. `UNSTUDIED_CHAPTER_48H`, catalogue M08 §3)
  - `dedup_key` (`text`, NOT NULL, UNIQUE — idempotence, BR-100)
  - `target_type` (`text`, NULL — ex. `chapter`, `task`, `study_session`, `document`, `note`), `target_id` (`uuid`, NULL)
  - `payload_json` (`jsonb`, NOT NULL, DEFAULT `'{}'` — aperçu de l'action préparée, motif de rejet)
  - `status` (`text`, NOT NULL, CHECK `IN ('executed', 'pending_approval', 'approved', 'dismissed', 'failed')`)
  - `decided_at` (`timestamptz`, NULL)
  - `created_at`, `updated_at` (`timestamptz`)
  - **Index** : `(user_id, status, created_at DESC)`, `(rule_code, created_at DESC)`.

### 3.16 `document_pages` — Texte extrait et index plein texte par page (ESR-11, ADR-017)
- **Rôle** : Stockage unique du texte extrait, une ligne par page PDF / diapositive PPTX / section de 2 500 caractères (TXT, MD, DOCX) / image. Sert à la recherche avec numéro de page, aux extraits de l'assistant et à l'aperçu « Texte extrait ».
- **Colonnes** :
  - `id` (`uuid`, PK), `user_id` (`uuid`, FK)
  - `document_id` (`uuid`, NOT NULL, FK `documents.id ON DELETE CASCADE`)
  - `page` (`integer`, NOT NULL, CHECK `>= 1`)
  - `text` (`text`, NOT NULL)
  - `ocr_used` (`boolean`, NOT NULL, DEFAULT `false`)
  - `search_vector` (`tsvector`, GENERATED ALWAYS AS (`to_tsvector('french_unaccent', text)`) STORED)
  - `created_at` (`timestamptz`, NOT NULL)
- **Contraintes & Index** : unique `(document_id, page)` ; `GIN (search_vector)` ; `(user_id, document_id)`.
- **Écriture** : le worker remplace l'ensemble des pages d'un document dans une transaction (suppression puis insertion) à chaque extraction. Une page dont le texte dépasse 900 000 caractères est tronquée avec l'avertissement `INDEX_TRUNCATED` (cas exceptionnel).

---

## 4. Règles de Suppression, Conservation et Confidentialité

1. **Suppression en cascade contrôlée** :
   - La suppression d'un `Subject` ou `Chapter` entraîne la suppression en cascade de ses leçons, notes, évaluations, tentatives et flashcards, mais passe les `documents.subject_id` / `chapter_id` à `NULL` (`ON DELETE SET NULL`) afin de ne jamais détruire accidentellement un support PDF importé.
   - La suppression d'un document supprime ses pages (`document_pages`, cascade) et le fichier binaire dans **Supabase Storage** : suppression de l'objet Storage puis de la ligne ; en cas d'échec de la seconde étape, l'opération est rejouable (idempotente).
2. **Droit à l'oubli total** : La suppression du compte propriétaire (`DELETE /api/account`) purge le bucket Storage dédié puis supprime l'entrée dans `auth.users`, déclenchant la suppression en cascade (`profiles` puis toutes les tables métier).
3. **Confidentialité** : Aucune donnée n'est partagée avec des tiers à des fins d'entraînement. Les extraits envoyés lors d'une utilisation manuelle vers ChatGPT/Gemini sont explicitement contrôlés et copiés par l'utilisateur lui-même.

---

## 5. Rôles et objets SQL hors Drizzle (migrations SQL manuelles)

| Objet | Contenu |
| :--- | :--- |
| Configuration FTS | `CREATE TEXT SEARCH CONFIGURATION french_unaccent (COPY = french)` + mappage `unaccent, french_stem` |
| Fonctions | `immutable_unaccent(text)`, `set_updated_at()` (trigger) |
| Files PGMQ | `pgmq.create('document_extraction')`, `pgmq.create('automation_jobs')` |
| RLS | `ENABLE` + `FORCE ROW LEVEL SECURITY` sur chaque table ; politiques `auth.uid() = user_id` (`profiles` : `auth.uid() = id`) ; `REVOKE ALL … FROM anon` |
| Rôle `acadex_worker` | `LOGIN` ; `USAGE` sur `pgmq` et accès aux fonctions de lecture/suppression de la file `document_extraction` ; `SELECT` sur `documents`, `subjects`, `chapters`, `semesters` ; `UPDATE` limité aux colonnes `extraction_status`, `extraction_error`, `extraction_warnings`, `extraction_started_at`, `page_count`, `document_type`, `suggested_subject_id`, `suggested_chapter_id`, `suggestion_confidence`, `updated_at` de `documents` ; `INSERT`/`DELETE` sur `document_pages` ; attribut `BYPASSRLS` ou politiques dédiées (à fixer dans la migration) ; aucun autre droit |
| Storage | Bucket privé `acadex-documents` et politiques par préfixe `{user_id}/` (SECURITY §4) |
