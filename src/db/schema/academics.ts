import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { FTS_CONFIG, inList, primaryId, timestamps, tsvector } from './_helpers';
import { CHAPTER_STATUSES, CHAPTER_STATUS_OVERRIDES, LESSON_TYPES } from './enums';
import { ownerId } from './profiles';

// §3.2
export const academicYears = pgTable(
  'academic_years',
  {
    id: primaryId(),
    userId: ownerId(),
    label: text('label').notNull(),
    startDate: date('start_date').notNull(),
    endDate: date('end_date').notNull(),
    isCurrent: boolean('is_current').notNull().default(false),
    ...timestamps,
  },
  (t) => [
    check('academic_years_dates_check', sql`${t.endDate} > ${t.startDate}`),
    uniqueIndex('academic_years_one_current_idx')
      .on(t.userId)
      .where(sql`is_current = true`),
    uniqueIndex('academic_years_label_unique_idx').on(
      t.userId,
      sql`lower(immutable_unaccent(label))`,
    ),
  ],
);

// §3.3
export const semesters = pgTable(
  'semesters',
  {
    id: primaryId(),
    userId: ownerId(),
    academicYearId: uuid('academic_year_id')
      .notNull()
      .references(() => academicYears.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    orderIndex: smallint('order_index').notNull().default(1),
    startDate: date('start_date').notNull(),
    endDate: date('end_date').notNull(),
    isCurrent: boolean('is_current').notNull().default(false),
    ...timestamps,
  },
  (t) => [
    check('semesters_dates_check', sql`${t.endDate} > ${t.startDate}`),
    uniqueIndex('semesters_one_current_idx')
      .on(t.userId)
      .where(sql`is_current = true`),
    index('semesters_year_order_idx').on(t.academicYearId, t.orderIndex),
    uniqueIndex('semesters_name_unique_idx').on(
      t.academicYearId,
      sql`lower(immutable_unaccent(name))`,
    ),
  ],
);

// §3.4
export const subjects = pgTable(
  'subjects',
  {
    id: primaryId(),
    userId: ownerId(),
    semesterId: uuid('semester_id')
      .notNull()
      .references(() => semesters.id, { onDelete: 'cascade' }),
    code: text('code'),
    name: text('name').notNull(),
    professorName: text('professor_name'),
    credits: numeric('credits', { precision: 4, scale: 1 }).notNull().default('3.0'),
    colorHex: text('color_hex').notNull().default('#C5A66D'),
    targetMasteryPct: smallint('target_mastery_pct').notNull().default(80),
    ...timestamps,
  },
  (t) => [
    check('subjects_credits_check', sql`${t.credits} between 0.5 and 30`),
    check('subjects_color_check', sql`${t.colorHex} ~ '^#[0-9A-Fa-f]{6}$'`),
    check('subjects_target_check', sql`${t.targetMasteryPct} between 0 and 100`),
    index('subjects_user_semester_idx').on(t.userId, t.semesterId),
    uniqueIndex('subjects_name_unique_idx').on(t.semesterId, sql`lower(immutable_unaccent(name))`),
  ],
);

// §3.5 — 5 états (ADR-018).
export const chapters = pgTable(
  'chapters',
  {
    id: primaryId(),
    userId: ownerId(),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => subjects.id, { onDelete: 'cascade' }),
    orderIndex: integer('order_index').notNull().default(1),
    title: text('title').notNull(),
    description: text('description'),
    status: text('status', { enum: CHAPTER_STATUSES }).notNull().default('not_started'),
    statusOverride: text('status_override', { enum: CHAPTER_STATUS_OVERRIDES }),
    statusOverrideAt: timestamp('status_override_at', { withTimezone: true }),
    difficulty: smallint('difficulty').notNull().default(3),
    targetDate: date('target_date'),
    ...timestamps,
  },
  (t) => [
    check('chapters_status_check', inList(t.status, CHAPTER_STATUSES)),
    check(
      'chapters_status_override_check',
      sql`${t.statusOverride} is null or ${inList(t.statusOverride, CHAPTER_STATUS_OVERRIDES)}`,
    ),
    check('chapters_difficulty_check', sql`${t.difficulty} between 1 and 5`),
    index('chapters_subject_order_idx').on(t.subjectId, t.orderIndex),
    index('chapters_user_status_idx').on(t.userId, t.status),
    uniqueIndex('chapters_title_unique_idx').on(t.subjectId, sql`lower(immutable_unaccent(title))`),
  ],
);

// §3.6
export const lessons = pgTable(
  'lessons',
  {
    id: primaryId(),
    userId: ownerId(),
    chapterId: uuid('chapter_id')
      .notNull()
      .references(() => chapters.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    lessonType: text('lesson_type', { enum: LESSON_TYPES }).notNull().default('cm'),
    scheduledDate: date('scheduled_date'),
    isRead: boolean('is_read').notNull().default(false),
    orderIndex: integer('order_index').notNull().default(1),
    ...timestamps,
  },
  (t) => [
    check('lessons_type_check', inList(t.lessonType, LESSON_TYPES)),
    index('lessons_chapter_order_idx').on(t.chapterId, t.orderIndex),
  ],
);

// §3.8
export const notes = pgTable(
  'notes',
  {
    id: primaryId(),
    userId: ownerId(),
    chapterId: uuid('chapter_id')
      .notNull()
      .references(() => chapters.id, { onDelete: 'cascade' }),
    lessonId: uuid('lesson_id').references(() => lessons.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    contentJson: jsonb('content_json').$type<Record<string, unknown>>().notNull(),
    contentMarkdown: text('content_markdown').notNull().default(''),
    searchVector: tsvector('search_vector').generatedAlwaysAs(
      sql.raw(
        `to_tsvector('${FTS_CONFIG}'::regconfig, coalesce(title, '') || ' ' || coalesce(content_markdown, ''))`,
      ),
    ),
    ...timestamps,
  },
  (t) => [
    index('notes_search_idx').using('gin', t.searchVector),
    index('notes_user_chapter_idx').on(t.userId, t.chapterId),
  ],
);
