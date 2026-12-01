import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  smallint,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { chapters, subjects } from './academics';
import { documents } from './documents';
import { createdAtOnly, inList, primaryId, timestamps } from './_helpers';
import {
  AI_MODES,
  AI_RESPONSE_SOURCES,
  ASSESSMENT_TYPES,
  CONTENT_ORIGINS,
  QUESTION_TYPES,
  SELF_RATING_VALUES,
} from './enums';
import { ownerId } from './profiles';

// §3.12 — évaluations.
export const assessments = pgTable(
  'assessments',
  {
    id: primaryId(),
    userId: ownerId(),
    chapterId: uuid('chapter_id')
      .notNull()
      .references(() => chapters.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    assessmentType: text('assessment_type', { enum: ASSESSMENT_TYPES }).notNull(),
    origin: text('origin', { enum: CONTENT_ORIGINS }).notNull().default('manual'),
    timeLimitSeconds: integer('time_limit_seconds'),
    lastScorePct: numeric('last_score_pct', { precision: 5, scale: 2 }),
    attemptsCount: integer('attempts_count').notNull().default(0),
    lastAttemptedAt: timestamp('last_attempted_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    check('assessments_type_check', inList(t.assessmentType, ASSESSMENT_TYPES)),
    check('assessments_origin_check', inList(t.origin, CONTENT_ORIGINS)),
    check(
      'assessments_time_limit_check',
      sql`${t.timeLimitSeconds} is null or ${t.timeLimitSeconds} > 0`,
    ),
    check(
      'assessments_score_check',
      sql`${t.lastScorePct} is null or ${t.lastScorePct} between 0 and 100`,
    ),
    index('assessments_user_chapter_idx').on(t.userId, t.chapterId),
  ],
);

export const questions = pgTable(
  'questions',
  {
    id: primaryId(),
    userId: ownerId(),
    assessmentId: uuid('assessment_id')
      .notNull()
      .references(() => assessments.id, { onDelete: 'cascade' }),
    orderIndex: integer('order_index').notNull(),
    questionType: text('question_type', { enum: QUESTION_TYPES }).notNull(),
    promptMarkdown: text('prompt_markdown').notNull(),
    optionsJson: jsonb('options_json').$type<unknown>(),
    correctAnswerJson: jsonb('correct_answer_json').$type<unknown>().notNull(),
    explanationMarkdown: text('explanation_markdown'),
    sourceDocumentId: uuid('source_document_id').references(() => documents.id, {
      onDelete: 'set null',
    }),
    sourcePage: integer('source_page'),
    ...timestamps,
  },
  (t) => [
    check('questions_type_check', inList(t.questionType, QUESTION_TYPES)),
    index('questions_assessment_order_idx').on(t.assessmentId, t.orderIndex),
  ],
);

// ESR-02 — tentatives immuables (BR-091).
export const assessmentAttempts = pgTable(
  'assessment_attempts',
  {
    id: primaryId(),
    userId: ownerId(),
    assessmentId: uuid('assessment_id')
      .notNull()
      .references(() => assessments.id, { onDelete: 'cascade' }),
    chapterId: uuid('chapter_id')
      .notNull()
      .references(() => chapters.id, { onDelete: 'cascade' }),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
    submittedAt: timestamp('submitted_at', { withTimezone: true }).notNull(),
    durationSeconds: integer('duration_seconds').notNull(),
    answersJson: jsonb('answers_json').$type<unknown>().notNull(),
    pointsJson: jsonb('points_json').$type<unknown>().notNull(),
    scorePct: numeric('score_pct', { precision: 5, scale: 2 }).notNull(),
    ...createdAtOnly,
  },
  (t) => [
    check('assessment_attempts_duration_check', sql`${t.durationSeconds} >= 0`),
    check('assessment_attempts_score_check', sql`${t.scorePct} between 0 and 100`),
    index('assessment_attempts_user_chapter_idx').on(t.userId, t.chapterId, t.submittedAt),
  ],
);

export const flashcards = pgTable(
  'flashcards',
  {
    id: primaryId(),
    userId: ownerId(),
    chapterId: uuid('chapter_id')
      .notNull()
      .references(() => chapters.id, { onDelete: 'cascade' }),
    frontMarkdown: text('front_markdown').notNull(),
    backMarkdown: text('back_markdown').notNull(),
    origin: text('origin', { enum: CONTENT_ORIGINS }).notNull().default('manual'),
    easeFactor: numeric('ease_factor', { precision: 4, scale: 2 }).notNull().default('2.50'),
    intervalDays: integer('interval_days').notNull().default(0),
    repetitions: integer('repetitions').notNull().default(0),
    nextReviewAt: timestamp('next_review_at', { withTimezone: true }).notNull().defaultNow(),
    lastReviewedAt: timestamp('last_reviewed_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    check('flashcards_origin_check', inList(t.origin, CONTENT_ORIGINS)),
    check('flashcards_ease_check', sql`${t.easeFactor} between 1.30 and 3.00`),
    check('flashcards_interval_check', sql`${t.intervalDays} between 0 and 365`),
    index('flashcards_user_due_idx').on(t.userId, t.nextReviewAt),
    index('flashcards_chapter_idx').on(t.chapterId),
  ],
);

// §3.13 — maîtrise par chapitre (ADR-019). Composante NULL = indisponible.
export const progressRecords = pgTable(
  'progress_records',
  {
    id: primaryId(),
    userId: ownerId(),
    chapterId: uuid('chapter_id')
      .notNull()
      .unique()
      .references(() => chapters.id, { onDelete: 'cascade' }),
    selfRatingPct: smallint('self_rating_pct').notNull().default(0),
    exercisesAvgPct: numeric('exercises_avg_pct', { precision: 5, scale: 2 }),
    quizzesAvgPct: numeric('quizzes_avg_pct', { precision: 5, scale: 2 }),
    flashcardsRetentionPct: numeric('flashcards_retention_pct', { precision: 5, scale: 2 }),
    hasPracticalValidation: boolean('has_practical_validation').notNull().default(false),
    hasSuccessfulAttempt: boolean('has_successful_attempt').notNull().default(false),
    computedMasteryPct: numeric('computed_mastery_pct', { precision: 5, scale: 2 })
      .notNull()
      .default('0'),
    totalStudyMinutes: integer('total_study_minutes').notNull().default(0),
    lastStudiedAt: timestamp('last_studied_at', { withTimezone: true }),
    lastRecomputedAt: timestamp('last_recomputed_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    check('progress_records_self_rating_check', inList(t.selfRatingPct, SELF_RATING_VALUES)),
    check(
      'progress_records_mastery_check',
      sql`${t.computedMasteryPct} between 0 and 100 and (${t.hasPracticalValidation} or ${t.computedMasteryPct} <= 40)`,
    ),
  ],
);

// §3.14 — historique IA.
export const aiConversations = pgTable(
  'ai_conversations',
  {
    id: primaryId(),
    userId: ownerId(),
    subjectId: uuid('subject_id').references(() => subjects.id, { onDelete: 'set null' }),
    chapterId: uuid('chapter_id').references(() => chapters.id, { onDelete: 'set null' }),
    mode: text('mode', { enum: AI_MODES }).notNull(),
    title: text('title').notNull(),
    ...timestamps,
  },
  (t) => [
    check('ai_conversations_mode_check', inList(t.mode, AI_MODES)),
    index('ai_conversations_user_idx').on(t.userId, t.updatedAt),
  ],
);

export type PromptExcerpt = {
  ref: string;
  documentId: string | null;
  noteId: string | null;
  title: string;
  page: number | null;
  excerpt: string;
};
export type Citation = PromptExcerpt & { verified: boolean };

export const aiResponses = pgTable(
  'ai_responses',
  {
    id: primaryId(),
    userId: ownerId(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => aiConversations.id, { onDelete: 'cascade' }),
    userQuery: text('user_query').notNull(),
    generatedPrompt: text('generated_prompt').notNull(),
    contextExcerptsJson: jsonb('context_excerpts_json')
      .$type<PromptExcerpt[]>()
      .notNull()
      .default([]),
    responseSource: text('response_source', { enum: AI_RESPONSE_SOURCES }).notNull(),
    rawResponseMarkdown: text('raw_response_markdown').notNull(),
    citationsJson: jsonb('citations_json').$type<Citation[]>().notNull().default([]),
    hasGeneralKnowledgeSection: boolean('has_general_knowledge_section').notNull().default(false),
    isStructured: boolean('is_structured').notNull().default(true),
    ...createdAtOnly,
  },
  (t) => [
    check('ai_responses_source_check', inList(t.responseSource, AI_RESPONSE_SOURCES)),
    check('ai_responses_length_check', sql`char_length(${t.rawResponseMarkdown}) <= 100000`),
    index('ai_responses_conversation_idx').on(t.conversationId, t.createdAt),
  ],
);
