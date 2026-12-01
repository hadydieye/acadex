/**
 * Valeurs énumérées de DATABASE_SCHEMA v1.1 (contraintes CHECK). Réutilisées par les schémas
 * Zod des modules pour garantir une seule source de vérité.
 */
export const THEME_PREFERENCES = ['dark', 'light', 'system'] as const;
export const AI_MODE_PREFERENCES = ['manual_bridge', 'free_api'] as const;

export const CHAPTER_STATUSES = [
  'not_started',
  'in_progress',
  'read',
  'to_review',
  'mastered',
] as const;
export const CHAPTER_STATUS_OVERRIDES = ['in_progress', 'read', 'to_review'] as const;
export const LESSON_TYPES = ['cm', 'td', 'tp', 'self_study'] as const;

export const DOCUMENT_TYPES = [
  'cours_magistral',
  'td',
  'tp',
  'annale_examen',
  'fiche_revision',
  'livre_reference',
  'autre',
] as const;
export const EXTRACTION_STATUSES = ['uploaded', 'queued', 'processing', 'ready', 'failed'] as const;

export const SESSION_KINDS = ['cm', 'td', 'tp'] as const;
export const EXCEPTION_TYPES = ['postponed', 'cancelled', 'group_changed', 'room_changed'] as const;
export const AVAILABILITY_KINDS = ['recurring', 'one_off'] as const;

export const TASK_CATEGORIES = ['homework', 'exam', 'revision', 'pro_ticket', 'personal'] as const;
export const TASK_PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;
export const TASK_STATUSES = ['todo', 'in_progress', 'done', 'deferred'] as const;

export const SESSION_SOURCES = ['manual', 'planner_suggestion', 'automation_reschedule'] as const;
export const APPROVAL_STATUSES = ['proposed', 'approved', 'rejected'] as const;
export const EXECUTION_STATUSES = ['planned', 'in_progress', 'completed', 'missed'] as const;

export const ASSESSMENT_TYPES = ['quiz', 'exercise_set', 'mock_exam'] as const;
export const CONTENT_ORIGINS = ['manual', 'deterministic_rule', 'ai_imported'] as const;
export const QUESTION_TYPES = [
  'single_choice',
  'multiple_choice',
  'true_false',
  'short_answer',
  'open_exercise',
] as const;

export const AI_MODES = ['professor', 'exercises', 'revision', 'summary'] as const;
export const AI_RESPONSE_SOURCES = [
  'chatgpt_manual_import',
  'gemini_manual_import',
  'free_api_gemini',
  'free_api_groq',
  'local_fts_extract',
] as const;

export const NOTIFICATION_TYPES = [
  'reminder',
  'late_alert',
  'planner_proposal',
  'doc_ready',
  'system',
] as const;
export const AUTOMATION_LOG_STATUSES = [
  'executed',
  'pending_approval',
  'approved',
  'dismissed',
  'failed',
] as const;

export const SELF_RATING_VALUES = [0, 25, 50, 75, 100] as const;
