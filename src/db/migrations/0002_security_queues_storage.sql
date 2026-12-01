-- ACADEX — migration manuelle 0002 : sécurité, files PGMQ et Storage.
-- Références : ADR-014, SECURITY §3–4, DATABASE_SCHEMA v1.1 §1 et §5.
-- Rappel ADR-014 : les requêtes Drizzle (rôle propriétaire) ne sont PAS filtrées par RLS ;
-- RLS protège les accès directs (clé anon, PostgREST, Storage) et le rôle du worker.

-- 1. Triggers updated_at
CREATE TRIGGER "profiles_set_updated_at" BEFORE UPDATE ON public."profiles"
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
--> statement-breakpoint
CREATE TRIGGER "academic_years_set_updated_at" BEFORE UPDATE ON public."academic_years"
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
--> statement-breakpoint
CREATE TRIGGER "semesters_set_updated_at" BEFORE UPDATE ON public."semesters"
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
--> statement-breakpoint
CREATE TRIGGER "subjects_set_updated_at" BEFORE UPDATE ON public."subjects"
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
--> statement-breakpoint
CREATE TRIGGER "chapters_set_updated_at" BEFORE UPDATE ON public."chapters"
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
--> statement-breakpoint
CREATE TRIGGER "lessons_set_updated_at" BEFORE UPDATE ON public."lessons"
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
--> statement-breakpoint
CREATE TRIGGER "notes_set_updated_at" BEFORE UPDATE ON public."notes"
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
--> statement-breakpoint
CREATE TRIGGER "documents_set_updated_at" BEFORE UPDATE ON public."documents"
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
--> statement-breakpoint
CREATE TRIGGER "schedule_slots_set_updated_at" BEFORE UPDATE ON public."schedule_slots"
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
--> statement-breakpoint
CREATE TRIGGER "schedule_exceptions_set_updated_at" BEFORE UPDATE ON public."schedule_exceptions"
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
--> statement-breakpoint
CREATE TRIGGER "availability_blocks_set_updated_at" BEFORE UPDATE ON public."availability_blocks"
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
--> statement-breakpoint
CREATE TRIGGER "tasks_set_updated_at" BEFORE UPDATE ON public."tasks"
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
--> statement-breakpoint
CREATE TRIGGER "study_sessions_set_updated_at" BEFORE UPDATE ON public."study_sessions"
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
--> statement-breakpoint
CREATE TRIGGER "assessments_set_updated_at" BEFORE UPDATE ON public."assessments"
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
--> statement-breakpoint
CREATE TRIGGER "questions_set_updated_at" BEFORE UPDATE ON public."questions"
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
--> statement-breakpoint
CREATE TRIGGER "flashcards_set_updated_at" BEFORE UPDATE ON public."flashcards"
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
--> statement-breakpoint
CREATE TRIGGER "progress_records_set_updated_at" BEFORE UPDATE ON public."progress_records"
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
--> statement-breakpoint
CREATE TRIGGER "ai_conversations_set_updated_at" BEFORE UPDATE ON public."ai_conversations"
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
--> statement-breakpoint
CREATE TRIGGER "notifications_set_updated_at" BEFORE UPDATE ON public."notifications"
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
--> statement-breakpoint
CREATE TRIGGER "automation_logs_set_updated_at" BEFORE UPDATE ON public."automation_logs"
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
--> statement-breakpoint

-- 2. RLS activé et forcé sur toutes les tables
ALTER TABLE public."profiles" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."profiles" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."academic_years" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."academic_years" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."semesters" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."semesters" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."subjects" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."subjects" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."chapters" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."chapters" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."lessons" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."lessons" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."notes" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."notes" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."documents" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."documents" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."schedule_slots" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."schedule_slots" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."schedule_exceptions" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."schedule_exceptions" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."availability_blocks" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."availability_blocks" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."tasks" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."tasks" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."study_sessions" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."study_sessions" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."assessments" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."assessments" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."questions" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."questions" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."flashcards" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."flashcards" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."progress_records" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."progress_records" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."ai_conversations" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."ai_conversations" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."notifications" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."notifications" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."automation_logs" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."automation_logs" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."document_pages" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."document_pages" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."assessment_attempts" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."assessment_attempts" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."ai_responses" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public."ai_responses" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint

-- 3. Aucun droit pour anon (SECURITY §3)
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
--> statement-breakpoint
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;
--> statement-breakpoint
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM anon;
--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon;
--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon;
--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon;
--> statement-breakpoint

-- 4. Politiques du propriétaire authentifié : auth.uid() = user_id
CREATE POLICY "profiles_owner_select" ON public."profiles" FOR SELECT TO authenticated USING ((select auth.uid()) = id);
--> statement-breakpoint
CREATE POLICY "profiles_owner_update" ON public."profiles" FOR UPDATE TO authenticated USING ((select auth.uid()) = id) WITH CHECK ((select auth.uid()) = id);
--> statement-breakpoint
CREATE POLICY "academic_years_owner_all" ON public."academic_years" FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
--> statement-breakpoint
CREATE POLICY "semesters_owner_all" ON public."semesters" FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
--> statement-breakpoint
CREATE POLICY "subjects_owner_all" ON public."subjects" FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
--> statement-breakpoint
CREATE POLICY "chapters_owner_all" ON public."chapters" FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
--> statement-breakpoint
CREATE POLICY "lessons_owner_all" ON public."lessons" FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
--> statement-breakpoint
CREATE POLICY "notes_owner_all" ON public."notes" FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
--> statement-breakpoint
CREATE POLICY "documents_owner_all" ON public."documents" FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
--> statement-breakpoint
CREATE POLICY "schedule_slots_owner_all" ON public."schedule_slots" FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
--> statement-breakpoint
CREATE POLICY "schedule_exceptions_owner_all" ON public."schedule_exceptions" FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
--> statement-breakpoint
CREATE POLICY "availability_blocks_owner_all" ON public."availability_blocks" FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
--> statement-breakpoint
CREATE POLICY "tasks_owner_all" ON public."tasks" FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
--> statement-breakpoint
CREATE POLICY "study_sessions_owner_all" ON public."study_sessions" FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
--> statement-breakpoint
CREATE POLICY "assessments_owner_all" ON public."assessments" FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
--> statement-breakpoint
CREATE POLICY "questions_owner_all" ON public."questions" FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
--> statement-breakpoint
CREATE POLICY "flashcards_owner_all" ON public."flashcards" FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
--> statement-breakpoint
CREATE POLICY "progress_records_owner_all" ON public."progress_records" FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
--> statement-breakpoint
CREATE POLICY "ai_conversations_owner_all" ON public."ai_conversations" FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
--> statement-breakpoint
CREATE POLICY "notifications_owner_all" ON public."notifications" FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
--> statement-breakpoint
CREATE POLICY "automation_logs_owner_all" ON public."automation_logs" FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
--> statement-breakpoint
CREATE POLICY "document_pages_owner_select" ON public."document_pages" FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
--> statement-breakpoint
CREATE POLICY "document_pages_owner_delete" ON public."document_pages" FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);
--> statement-breakpoint
CREATE POLICY "document_pages_owner_insert" ON public."document_pages" FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
--> statement-breakpoint
CREATE POLICY "assessment_attempts_owner_select" ON public."assessment_attempts" FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
--> statement-breakpoint
CREATE POLICY "assessment_attempts_owner_delete" ON public."assessment_attempts" FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);
--> statement-breakpoint
CREATE POLICY "assessment_attempts_owner_insert" ON public."assessment_attempts" FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
--> statement-breakpoint
CREATE POLICY "ai_responses_owner_select" ON public."ai_responses" FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
--> statement-breakpoint
CREATE POLICY "ai_responses_owner_delete" ON public."ai_responses" FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);
--> statement-breakpoint
CREATE POLICY "ai_responses_owner_insert" ON public."ai_responses" FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
--> statement-breakpoint

-- 5. Files PGMQ (ARCHITECTURE §4.4)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pgmq.list_queues() WHERE queue_name = 'document_extraction') THEN
    PERFORM pgmq.create('document_extraction');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pgmq.list_queues() WHERE queue_name = 'automation_jobs') THEN
    PERFORM pgmq.create('automation_jobs');
  END IF;
END
$$;
--> statement-breakpoint

-- 6. Rôle restreint du worker (ADR-014). Créé sans connexion : l'activation (LOGIN + mot de passe)
--    se fait hors migration, par environnement :  ALTER ROLE acadex_worker WITH LOGIN PASSWORD '…';
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'acadex_worker') THEN
    CREATE ROLE acadex_worker NOLOGIN;
  END IF;
END
$$;
--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO acadex_worker;
--> statement-breakpoint
GRANT USAGE ON SCHEMA pgmq TO acadex_worker;
--> statement-breakpoint
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA pgmq TO acadex_worker;
--> statement-breakpoint
GRANT SELECT, UPDATE, DELETE ON pgmq.q_document_extraction TO acadex_worker;
--> statement-breakpoint
GRANT SELECT, INSERT ON pgmq.a_document_extraction TO acadex_worker;
--> statement-breakpoint
GRANT SELECT ON public.semesters, public.subjects, public.chapters TO acadex_worker;
--> statement-breakpoint
GRANT SELECT ON public.documents TO acadex_worker;
--> statement-breakpoint
GRANT UPDATE (extraction_status, extraction_error, extraction_warnings, extraction_started_at, page_count,
  document_type, suggested_subject_id, suggested_chapter_id, suggestion_confidence, updated_at)
  ON public.documents TO acadex_worker;
--> statement-breakpoint
GRANT SELECT, INSERT, DELETE ON public.document_pages TO acadex_worker;
--> statement-breakpoint
CREATE POLICY "semesters_worker_select" ON public.semesters FOR SELECT TO acadex_worker USING (true);
--> statement-breakpoint
CREATE POLICY "subjects_worker_select" ON public.subjects FOR SELECT TO acadex_worker USING (true);
--> statement-breakpoint
CREATE POLICY "chapters_worker_select" ON public.chapters FOR SELECT TO acadex_worker USING (true);
--> statement-breakpoint
CREATE POLICY "documents_worker_select" ON public.documents FOR SELECT TO acadex_worker USING (true);
--> statement-breakpoint
CREATE POLICY "documents_worker_update" ON public.documents FOR UPDATE TO acadex_worker USING (true) WITH CHECK (true);
--> statement-breakpoint
CREATE POLICY "document_pages_worker_all" ON public.document_pages FOR ALL TO acadex_worker USING (true) WITH CHECK (true);
--> statement-breakpoint

-- 7. Bucket Storage privé et politiques par préfixe {user_id}/ (SECURITY §4)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'acadex-documents', 'acadex-documents', false, 52428800,
  ARRAY[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'text/plain', 'text/markdown', 'image/png', 'image/jpeg', 'image/webp'
  ]
)
ON CONFLICT (id) DO UPDATE
  SET public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
--> statement-breakpoint
CREATE POLICY "acadex_documents_owner_select" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'acadex-documents' AND (storage.foldername(name))[1] = (select auth.uid())::text);
--> statement-breakpoint
CREATE POLICY "acadex_documents_owner_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'acadex-documents' AND (storage.foldername(name))[1] = (select auth.uid())::text);
--> statement-breakpoint
CREATE POLICY "acadex_documents_owner_update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'acadex-documents' AND (storage.foldername(name))[1] = (select auth.uid())::text)
  WITH CHECK (bucket_id = 'acadex-documents' AND (storage.foldername(name))[1] = (select auth.uid())::text);
--> statement-breakpoint
CREATE POLICY "acadex_documents_owner_delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'acadex-documents' AND (storage.foldername(name))[1] = (select auth.uid())::text);
