CREATE TABLE "profiles" (
	"id" uuid PRIMARY KEY NOT NULL,
	"full_name" text NOT NULL,
	"university" text DEFAULT 'UGANC' NOT NULL,
	"program" text DEFAULT 'Licence 1 — Intelligence Artificielle et Analyse Prédictive' NOT NULL,
	"timezone" text DEFAULT 'Africa/Conakry' NOT NULL,
	"theme_preference" text DEFAULT 'dark' NOT NULL,
	"default_session_minutes" integer DEFAULT 50 NOT NULL,
	"daily_max_work_minutes" integer DEFAULT 480 NOT NULL,
	"study_window_json" jsonb DEFAULT '{"1":{"start":"08:00","end":"22:00"},"2":{"start":"08:00","end":"22:00"},"3":{"start":"08:00","end":"22:00"},"4":{"start":"08:00","end":"22:00"},"5":{"start":"08:00","end":"22:00"},"6":{"start":"08:00","end":"22:00"},"7":{"start":"08:00","end":"22:00"}}'::jsonb NOT NULL,
	"ai_mode_preference" text DEFAULT 'manual_bridge' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profiles_theme_check" CHECK ("profiles"."theme_preference" in ('dark', 'light', 'system')),
	CONSTRAINT "profiles_ai_mode_check" CHECK ("profiles"."ai_mode_preference" in ('manual_bridge', 'free_api')),
	CONSTRAINT "profiles_session_minutes_check" CHECK ("profiles"."default_session_minutes" between 15 and 240),
	CONSTRAINT "profiles_daily_max_check" CHECK ("profiles"."daily_max_work_minutes" between 60 and 960)
);
--> statement-breakpoint
CREATE TABLE "academic_years" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"label" text NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"is_current" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "academic_years_dates_check" CHECK ("academic_years"."end_date" > "academic_years"."start_date")
);
--> statement-breakpoint
CREATE TABLE "chapters" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"subject_id" uuid NOT NULL,
	"order_index" integer DEFAULT 1 NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"status" text DEFAULT 'not_started' NOT NULL,
	"status_override" text,
	"status_override_at" timestamp with time zone,
	"difficulty" smallint DEFAULT 3 NOT NULL,
	"target_date" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chapters_status_check" CHECK ("chapters"."status" in ('not_started', 'in_progress', 'read', 'to_review', 'mastered')),
	CONSTRAINT "chapters_status_override_check" CHECK ("chapters"."status_override" is null or "chapters"."status_override" in ('in_progress', 'read', 'to_review')),
	CONSTRAINT "chapters_difficulty_check" CHECK ("chapters"."difficulty" between 1 and 5)
);
--> statement-breakpoint
CREATE TABLE "lessons" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"chapter_id" uuid NOT NULL,
	"title" text NOT NULL,
	"lesson_type" text DEFAULT 'cm' NOT NULL,
	"scheduled_date" date,
	"is_read" boolean DEFAULT false NOT NULL,
	"order_index" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lessons_type_check" CHECK ("lessons"."lesson_type" in ('cm', 'td', 'tp', 'self_study'))
);
--> statement-breakpoint
CREATE TABLE "notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"chapter_id" uuid NOT NULL,
	"lesson_id" uuid,
	"title" text NOT NULL,
	"content_json" jsonb NOT NULL,
	"content_markdown" text DEFAULT '' NOT NULL,
	"search_vector" "tsvector" GENERATED ALWAYS AS (to_tsvector('french_unaccent'::regconfig, coalesce(title, '') || ' ' || coalesce(content_markdown, ''))) STORED,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "semesters" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"academic_year_id" uuid NOT NULL,
	"name" text NOT NULL,
	"order_index" smallint DEFAULT 1 NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"is_current" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "semesters_dates_check" CHECK ("semesters"."end_date" > "semesters"."start_date")
);
--> statement-breakpoint
CREATE TABLE "subjects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"semester_id" uuid NOT NULL,
	"code" text,
	"name" text NOT NULL,
	"professor_name" text,
	"credits" numeric(4, 1) DEFAULT '3.0' NOT NULL,
	"color_hex" text DEFAULT '#C5A66D' NOT NULL,
	"target_mastery_pct" smallint DEFAULT 80 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "subjects_credits_check" CHECK ("subjects"."credits" between 0.5 and 30),
	CONSTRAINT "subjects_color_check" CHECK ("subjects"."color_hex" ~ '^#[0-9A-Fa-f]{6}$'),
	CONSTRAINT "subjects_target_check" CHECK ("subjects"."target_mastery_pct" between 0 and 100)
);
--> statement-breakpoint
CREATE TABLE "document_pages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"document_id" uuid NOT NULL,
	"page" integer NOT NULL,
	"text" text NOT NULL,
	"ocr_used" boolean DEFAULT false NOT NULL,
	"search_vector" "tsvector" GENERATED ALWAYS AS (to_tsvector('french_unaccent'::regconfig, text)) STORED,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "document_pages_page_check" CHECK ("document_pages"."page" >= 1)
);
--> statement-breakpoint
CREATE TABLE "documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"subject_id" uuid,
	"chapter_id" uuid,
	"lesson_id" uuid,
	"title" text NOT NULL,
	"original_filename" text NOT NULL,
	"storage_path" text NOT NULL,
	"mime_type" text NOT NULL,
	"file_size_bytes" bigint NOT NULL,
	"content_hash" text,
	"document_type" text DEFAULT 'autre' NOT NULL,
	"extraction_status" text DEFAULT 'uploaded' NOT NULL,
	"extraction_error" text,
	"extraction_warnings" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"extraction_started_at" timestamp with time zone,
	"page_count" integer,
	"suggested_subject_id" uuid,
	"suggested_chapter_id" uuid,
	"suggestion_confidence" numeric(3, 2),
	"classification_confirmed" boolean DEFAULT false NOT NULL,
	"search_vector" "tsvector" GENERATED ALWAYS AS (to_tsvector('french_unaccent'::regconfig, coalesce(title, ''))) STORED,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "documents_storage_path_unique" UNIQUE("storage_path"),
	CONSTRAINT "documents_size_check" CHECK ("documents"."file_size_bytes" > 0 and "documents"."file_size_bytes" <= 52428800),
	CONSTRAINT "documents_type_check" CHECK ("documents"."document_type" in ('cours_magistral', 'td', 'tp', 'annale_examen', 'fiche_revision', 'livre_reference', 'autre')),
	CONSTRAINT "documents_status_check" CHECK ("documents"."extraction_status" in ('uploaded', 'queued', 'processing', 'ready', 'failed'))
);
--> statement-breakpoint
CREATE TABLE "availability_blocks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"day_of_week" smallint,
	"date_start" date,
	"date_end" date,
	"start_time" time NOT NULL,
	"end_time" time NOT NULL,
	"label" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "availability_blocks_kind_check" CHECK ("availability_blocks"."kind" in ('recurring', 'one_off')),
	CONSTRAINT "availability_blocks_time_check" CHECK ("availability_blocks"."end_time" > "availability_blocks"."start_time"),
	CONSTRAINT "availability_blocks_shape_check" CHECK (("availability_blocks"."kind" = 'recurring' and "availability_blocks"."day_of_week" between 1 and 7 and "availability_blocks"."date_start" is null and "availability_blocks"."date_end" is null)
        or ("availability_blocks"."kind" = 'one_off' and "availability_blocks"."day_of_week" is null and "availability_blocks"."date_start" is not null and ("availability_blocks"."date_end" is null or "availability_blocks"."date_end" >= "availability_blocks"."date_start")))
);
--> statement-breakpoint
CREATE TABLE "schedule_exceptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"schedule_slot_id" uuid NOT NULL,
	"original_date" date NOT NULL,
	"exception_type" text NOT NULL,
	"new_date" date,
	"new_start_time" time,
	"new_end_time" time,
	"new_group_label" text,
	"new_room" text,
	"reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "schedule_exceptions_type_check" CHECK ("schedule_exceptions"."exception_type" in ('postponed', 'cancelled', 'group_changed', 'room_changed')),
	CONSTRAINT "schedule_exceptions_postponed_check" CHECK ("schedule_exceptions"."exception_type" <> 'postponed' or ("schedule_exceptions"."new_date" is not null and "schedule_exceptions"."new_start_time" is not null and "schedule_exceptions"."new_end_time" is not null)),
	CONSTRAINT "schedule_exceptions_group_check" CHECK ("schedule_exceptions"."exception_type" <> 'group_changed' or "schedule_exceptions"."new_group_label" is not null),
	CONSTRAINT "schedule_exceptions_room_check" CHECK ("schedule_exceptions"."exception_type" <> 'room_changed' or "schedule_exceptions"."new_room" is not null),
	CONSTRAINT "schedule_exceptions_new_time_check" CHECK ("schedule_exceptions"."new_start_time" is null or "schedule_exceptions"."new_end_time" is null or "schedule_exceptions"."new_end_time" > "schedule_exceptions"."new_start_time")
);
--> statement-breakpoint
CREATE TABLE "schedule_slots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"subject_id" uuid NOT NULL,
	"day_of_week" smallint NOT NULL,
	"start_time" time NOT NULL,
	"end_time" time NOT NULL,
	"session_kind" text NOT NULL,
	"group_label" text,
	"room" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"active_from" date,
	"active_until" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "schedule_slots_day_check" CHECK ("schedule_slots"."day_of_week" between 1 and 7),
	CONSTRAINT "schedule_slots_time_check" CHECK ("schedule_slots"."end_time" > "schedule_slots"."start_time"),
	CONSTRAINT "schedule_slots_kind_check" CHECK ("schedule_slots"."session_kind" in ('cm', 'td', 'tp')),
	CONSTRAINT "schedule_slots_active_range_check" CHECK ("schedule_slots"."active_from" is null or "schedule_slots"."active_until" is null or "schedule_slots"."active_until" >= "schedule_slots"."active_from")
);
--> statement-breakpoint
CREATE TABLE "study_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"subject_id" uuid,
	"chapter_id" uuid,
	"task_id" uuid,
	"rescheduled_from_session_id" uuid,
	"title" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"source" text DEFAULT 'manual' NOT NULL,
	"approval_status" text DEFAULT 'approved' NOT NULL,
	"execution_status" text DEFAULT 'planned' NOT NULL,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"actual_minutes" integer,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "study_sessions_range_check" CHECK ("study_sessions"."ends_at" > "study_sessions"."starts_at"),
	CONSTRAINT "study_sessions_source_check" CHECK ("study_sessions"."source" in ('manual', 'planner_suggestion', 'automation_reschedule')),
	CONSTRAINT "study_sessions_approval_check" CHECK ("study_sessions"."approval_status" in ('proposed', 'approved', 'rejected')),
	CONSTRAINT "study_sessions_execution_check" CHECK ("study_sessions"."execution_status" in ('planned', 'in_progress', 'completed', 'missed')),
	CONSTRAINT "study_sessions_actual_check" CHECK ("study_sessions"."actual_minutes" is null or "study_sessions"."actual_minutes" >= 0)
);
--> statement-breakpoint
CREATE TABLE "tasks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"subject_id" uuid,
	"chapter_id" uuid,
	"title" text NOT NULL,
	"description" text,
	"task_category" text NOT NULL,
	"external_ticket_ref" text,
	"priority" text DEFAULT 'medium' NOT NULL,
	"status" text DEFAULT 'todo' NOT NULL,
	"due_at" timestamp with time zone,
	"previous_due_at" timestamp with time zone,
	"deferred_at" timestamp with time zone,
	"estimated_minutes" integer DEFAULT 60 NOT NULL,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tasks_category_check" CHECK ("tasks"."task_category" in ('homework', 'exam', 'revision', 'pro_ticket', 'personal')),
	CONSTRAINT "tasks_priority_check" CHECK ("tasks"."priority" in ('low', 'medium', 'high', 'urgent')),
	CONSTRAINT "tasks_status_check" CHECK ("tasks"."status" in ('todo', 'in_progress', 'done', 'deferred')),
	CONSTRAINT "tasks_estimate_check" CHECK ("tasks"."estimated_minutes" > 0)
);
--> statement-breakpoint
CREATE TABLE "ai_conversations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"subject_id" uuid,
	"chapter_id" uuid,
	"mode" text NOT NULL,
	"title" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ai_conversations_mode_check" CHECK ("ai_conversations"."mode" in ('professor', 'exercises', 'revision', 'summary'))
);
--> statement-breakpoint
CREATE TABLE "ai_responses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"conversation_id" uuid NOT NULL,
	"user_query" text NOT NULL,
	"generated_prompt" text NOT NULL,
	"context_excerpts_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"response_source" text NOT NULL,
	"raw_response_markdown" text NOT NULL,
	"citations_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"has_general_knowledge_section" boolean DEFAULT false NOT NULL,
	"is_structured" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ai_responses_source_check" CHECK ("ai_responses"."response_source" in ('chatgpt_manual_import', 'gemini_manual_import', 'free_api_gemini', 'free_api_groq', 'local_fts_extract')),
	CONSTRAINT "ai_responses_length_check" CHECK (char_length("ai_responses"."raw_response_markdown") <= 100000)
);
--> statement-breakpoint
CREATE TABLE "assessment_attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"assessment_id" uuid NOT NULL,
	"chapter_id" uuid NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"submitted_at" timestamp with time zone NOT NULL,
	"duration_seconds" integer NOT NULL,
	"answers_json" jsonb NOT NULL,
	"points_json" jsonb NOT NULL,
	"score_pct" numeric(5, 2) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "assessment_attempts_duration_check" CHECK ("assessment_attempts"."duration_seconds" >= 0),
	CONSTRAINT "assessment_attempts_score_check" CHECK ("assessment_attempts"."score_pct" between 0 and 100)
);
--> statement-breakpoint
CREATE TABLE "assessments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"chapter_id" uuid NOT NULL,
	"title" text NOT NULL,
	"assessment_type" text NOT NULL,
	"origin" text DEFAULT 'manual' NOT NULL,
	"time_limit_seconds" integer,
	"last_score_pct" numeric(5, 2),
	"attempts_count" integer DEFAULT 0 NOT NULL,
	"last_attempted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "assessments_type_check" CHECK ("assessments"."assessment_type" in ('quiz', 'exercise_set', 'mock_exam')),
	CONSTRAINT "assessments_origin_check" CHECK ("assessments"."origin" in ('manual', 'deterministic_rule', 'ai_imported')),
	CONSTRAINT "assessments_time_limit_check" CHECK ("assessments"."time_limit_seconds" is null or "assessments"."time_limit_seconds" > 0),
	CONSTRAINT "assessments_score_check" CHECK ("assessments"."last_score_pct" is null or "assessments"."last_score_pct" between 0 and 100)
);
--> statement-breakpoint
CREATE TABLE "flashcards" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"chapter_id" uuid NOT NULL,
	"front_markdown" text NOT NULL,
	"back_markdown" text NOT NULL,
	"origin" text DEFAULT 'manual' NOT NULL,
	"ease_factor" numeric(4, 2) DEFAULT '2.50' NOT NULL,
	"interval_days" integer DEFAULT 0 NOT NULL,
	"repetitions" integer DEFAULT 0 NOT NULL,
	"next_review_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "flashcards_origin_check" CHECK ("flashcards"."origin" in ('manual', 'deterministic_rule', 'ai_imported')),
	CONSTRAINT "flashcards_ease_check" CHECK ("flashcards"."ease_factor" between 1.30 and 3.00),
	CONSTRAINT "flashcards_interval_check" CHECK ("flashcards"."interval_days" between 0 and 365)
);
--> statement-breakpoint
CREATE TABLE "progress_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"chapter_id" uuid NOT NULL,
	"self_rating_pct" smallint DEFAULT 0 NOT NULL,
	"exercises_avg_pct" numeric(5, 2),
	"quizzes_avg_pct" numeric(5, 2),
	"flashcards_retention_pct" numeric(5, 2),
	"has_practical_validation" boolean DEFAULT false NOT NULL,
	"has_successful_attempt" boolean DEFAULT false NOT NULL,
	"computed_mastery_pct" numeric(5, 2) DEFAULT '0' NOT NULL,
	"total_study_minutes" integer DEFAULT 0 NOT NULL,
	"last_studied_at" timestamp with time zone,
	"last_recomputed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "progress_records_chapter_id_unique" UNIQUE("chapter_id"),
	CONSTRAINT "progress_records_self_rating_check" CHECK ("progress_records"."self_rating_pct" in (0, 25, 50, 75, 100)),
	CONSTRAINT "progress_records_mastery_check" CHECK ("progress_records"."computed_mastery_pct" between 0 and 100 and ("progress_records"."has_practical_validation" or "progress_records"."computed_mastery_pct" <= 40))
);
--> statement-breakpoint
CREATE TABLE "questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"assessment_id" uuid NOT NULL,
	"order_index" integer NOT NULL,
	"question_type" text NOT NULL,
	"prompt_markdown" text NOT NULL,
	"options_json" jsonb,
	"correct_answer_json" jsonb NOT NULL,
	"explanation_markdown" text,
	"source_document_id" uuid,
	"source_page" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "questions_type_check" CHECK ("questions"."question_type" in ('single_choice', 'multiple_choice', 'true_false', 'short_answer', 'open_exercise'))
);
--> statement-breakpoint
CREATE TABLE "automation_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"rule_code" text NOT NULL,
	"dedup_key" text NOT NULL,
	"target_type" text,
	"target_id" uuid,
	"payload_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"status" text NOT NULL,
	"decided_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "automation_logs_dedup_key_unique" UNIQUE("dedup_key"),
	CONSTRAINT "automation_logs_status_check" CHECK ("automation_logs"."status" in ('executed', 'pending_approval', 'approved', 'dismissed', 'failed'))
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"type" text NOT NULL,
	"title" text NOT NULL,
	"body" text,
	"action_url" text,
	"is_read" boolean DEFAULT false NOT NULL,
	"read_at" timestamp with time zone,
	"email_sent" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notifications_type_check" CHECK ("notifications"."type" in ('reminder', 'late_alert', 'planner_proposal', 'doc_ready', 'system')),
	CONSTRAINT "notifications_action_url_check" CHECK ("notifications"."action_url" is null or "notifications"."action_url" like '/%')
);
--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_id_users_id_fk" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academic_years" ADD CONSTRAINT "academic_years_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chapters" ADD CONSTRAINT "chapters_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chapters" ADD CONSTRAINT "chapters_subject_id_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_chapter_id_chapters_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_chapter_id_chapters_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lessons"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "semesters" ADD CONSTRAINT "semesters_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "semesters" ADD CONSTRAINT "semesters_academic_year_id_academic_years_id_fk" FOREIGN KEY ("academic_year_id") REFERENCES "public"."academic_years"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subjects" ADD CONSTRAINT "subjects_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subjects" ADD CONSTRAINT "subjects_semester_id_semesters_id_fk" FOREIGN KEY ("semester_id") REFERENCES "public"."semesters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_pages" ADD CONSTRAINT "document_pages_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_pages" ADD CONSTRAINT "document_pages_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_subject_id_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_chapter_id_chapters_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lessons"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_suggested_subject_id_subjects_id_fk" FOREIGN KEY ("suggested_subject_id") REFERENCES "public"."subjects"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_suggested_chapter_id_chapters_id_fk" FOREIGN KEY ("suggested_chapter_id") REFERENCES "public"."chapters"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "availability_blocks" ADD CONSTRAINT "availability_blocks_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schedule_exceptions" ADD CONSTRAINT "schedule_exceptions_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schedule_exceptions" ADD CONSTRAINT "schedule_exceptions_schedule_slot_id_schedule_slots_id_fk" FOREIGN KEY ("schedule_slot_id") REFERENCES "public"."schedule_slots"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schedule_slots" ADD CONSTRAINT "schedule_slots_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schedule_slots" ADD CONSTRAINT "schedule_slots_subject_id_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_sessions" ADD CONSTRAINT "study_sessions_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_sessions" ADD CONSTRAINT "study_sessions_subject_id_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_sessions" ADD CONSTRAINT "study_sessions_chapter_id_chapters_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_sessions" ADD CONSTRAINT "study_sessions_task_id_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_sessions" ADD CONSTRAINT "study_sessions_rescheduled_from_session_id_study_sessions_id_fk" FOREIGN KEY ("rescheduled_from_session_id") REFERENCES "public"."study_sessions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_subject_id_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_chapter_id_chapters_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_conversations" ADD CONSTRAINT "ai_conversations_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_conversations" ADD CONSTRAINT "ai_conversations_subject_id_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_conversations" ADD CONSTRAINT "ai_conversations_chapter_id_chapters_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_responses" ADD CONSTRAINT "ai_responses_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_responses" ADD CONSTRAINT "ai_responses_conversation_id_ai_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."ai_conversations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessment_attempts" ADD CONSTRAINT "assessment_attempts_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessment_attempts" ADD CONSTRAINT "assessment_attempts_assessment_id_assessments_id_fk" FOREIGN KEY ("assessment_id") REFERENCES "public"."assessments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessment_attempts" ADD CONSTRAINT "assessment_attempts_chapter_id_chapters_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessments" ADD CONSTRAINT "assessments_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessments" ADD CONSTRAINT "assessments_chapter_id_chapters_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "flashcards" ADD CONSTRAINT "flashcards_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "flashcards" ADD CONSTRAINT "flashcards_chapter_id_chapters_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "progress_records" ADD CONSTRAINT "progress_records_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "progress_records" ADD CONSTRAINT "progress_records_chapter_id_chapters_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_assessment_id_assessments_id_fk" FOREIGN KEY ("assessment_id") REFERENCES "public"."assessments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_source_document_id_documents_id_fk" FOREIGN KEY ("source_document_id") REFERENCES "public"."documents"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "automation_logs" ADD CONSTRAINT "automation_logs_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "academic_years_one_current_idx" ON "academic_years" USING btree ("user_id") WHERE is_current = true;--> statement-breakpoint
CREATE UNIQUE INDEX "academic_years_label_unique_idx" ON "academic_years" USING btree ("user_id",lower(immutable_unaccent(label)));--> statement-breakpoint
CREATE INDEX "chapters_subject_order_idx" ON "chapters" USING btree ("subject_id","order_index");--> statement-breakpoint
CREATE INDEX "chapters_user_status_idx" ON "chapters" USING btree ("user_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "chapters_title_unique_idx" ON "chapters" USING btree ("subject_id",lower(immutable_unaccent(title)));--> statement-breakpoint
CREATE INDEX "lessons_chapter_order_idx" ON "lessons" USING btree ("chapter_id","order_index");--> statement-breakpoint
CREATE INDEX "notes_search_idx" ON "notes" USING gin ("search_vector");--> statement-breakpoint
CREATE INDEX "notes_user_chapter_idx" ON "notes" USING btree ("user_id","chapter_id");--> statement-breakpoint
CREATE UNIQUE INDEX "semesters_one_current_idx" ON "semesters" USING btree ("user_id") WHERE is_current = true;--> statement-breakpoint
CREATE INDEX "semesters_year_order_idx" ON "semesters" USING btree ("academic_year_id","order_index");--> statement-breakpoint
CREATE UNIQUE INDEX "semesters_name_unique_idx" ON "semesters" USING btree ("academic_year_id",lower(immutable_unaccent(name)));--> statement-breakpoint
CREATE INDEX "subjects_user_semester_idx" ON "subjects" USING btree ("user_id","semester_id");--> statement-breakpoint
CREATE UNIQUE INDEX "subjects_name_unique_idx" ON "subjects" USING btree ("semester_id",lower(immutable_unaccent(name)));--> statement-breakpoint
CREATE UNIQUE INDEX "document_pages_document_page_idx" ON "document_pages" USING btree ("document_id","page");--> statement-breakpoint
CREATE INDEX "document_pages_search_idx" ON "document_pages" USING gin ("search_vector");--> statement-breakpoint
CREATE INDEX "document_pages_user_document_idx" ON "document_pages" USING btree ("user_id","document_id");--> statement-breakpoint
CREATE INDEX "documents_search_idx" ON "documents" USING gin ("search_vector");--> statement-breakpoint
CREATE INDEX "documents_user_classification_idx" ON "documents" USING btree ("user_id","subject_id","chapter_id");--> statement-breakpoint
CREATE INDEX "documents_user_status_idx" ON "documents" USING btree ("user_id","extraction_status");--> statement-breakpoint
CREATE INDEX "documents_user_hash_idx" ON "documents" USING btree ("user_id","content_hash");--> statement-breakpoint
CREATE INDEX "availability_blocks_user_idx" ON "availability_blocks" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "schedule_exceptions_slot_date_idx" ON "schedule_exceptions" USING btree ("schedule_slot_id","original_date");--> statement-breakpoint
CREATE INDEX "schedule_slots_user_day_idx" ON "schedule_slots" USING btree ("user_id","day_of_week");--> statement-breakpoint
CREATE INDEX "study_sessions_user_range_idx" ON "study_sessions" USING btree ("user_id","starts_at","ends_at");--> statement-breakpoint
CREATE INDEX "study_sessions_user_approval_idx" ON "study_sessions" USING btree ("user_id","approval_status");--> statement-breakpoint
CREATE UNIQUE INDEX "study_sessions_one_running_idx" ON "study_sessions" USING btree ("user_id") WHERE execution_status = 'in_progress';--> statement-breakpoint
CREATE INDEX "tasks_user_status_due_idx" ON "tasks" USING btree ("user_id","status","due_at");--> statement-breakpoint
CREATE INDEX "tasks_user_category_idx" ON "tasks" USING btree ("user_id","task_category");--> statement-breakpoint
CREATE INDEX "ai_conversations_user_idx" ON "ai_conversations" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "ai_responses_conversation_idx" ON "ai_responses" USING btree ("conversation_id","created_at");--> statement-breakpoint
CREATE INDEX "assessment_attempts_user_chapter_idx" ON "assessment_attempts" USING btree ("user_id","chapter_id","submitted_at");--> statement-breakpoint
CREATE INDEX "assessments_user_chapter_idx" ON "assessments" USING btree ("user_id","chapter_id");--> statement-breakpoint
CREATE INDEX "flashcards_user_due_idx" ON "flashcards" USING btree ("user_id","next_review_at");--> statement-breakpoint
CREATE INDEX "flashcards_chapter_idx" ON "flashcards" USING btree ("chapter_id");--> statement-breakpoint
CREATE INDEX "questions_assessment_order_idx" ON "questions" USING btree ("assessment_id","order_index");--> statement-breakpoint
CREATE INDEX "automation_logs_user_status_idx" ON "automation_logs" USING btree ("user_id","status","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "automation_logs_rule_idx" ON "automation_logs" USING btree ("rule_code","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "notifications_user_unread_idx" ON "notifications" USING btree ("user_id","is_read","created_at" DESC NULLS LAST);