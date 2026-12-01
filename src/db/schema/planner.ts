import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgTable,
  smallint,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from 'drizzle-orm/pg-core';
import { chapters, subjects } from './academics';
import { inList, primaryId, timestamps } from './_helpers';
import {
  APPROVAL_STATUSES,
  AVAILABILITY_KINDS,
  EXCEPTION_TYPES,
  EXECUTION_STATUSES,
  SESSION_KINDS,
  SESSION_SOURCES,
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from './enums';
import { ownerId } from './profiles';

// §3.9 — grille hebdomadaire récurrente (ADR-011).
export const scheduleSlots = pgTable(
  'schedule_slots',
  {
    id: primaryId(),
    userId: ownerId(),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => subjects.id, { onDelete: 'cascade' }),
    dayOfWeek: smallint('day_of_week').notNull(),
    startTime: time('start_time').notNull(),
    endTime: time('end_time').notNull(),
    sessionKind: text('session_kind', { enum: SESSION_KINDS }).notNull(),
    groupLabel: text('group_label'),
    room: text('room'),
    isActive: boolean('is_active').notNull().default(true),
    activeFrom: date('active_from'),
    activeUntil: date('active_until'),
    ...timestamps,
  },
  (t) => [
    check('schedule_slots_day_check', sql`${t.dayOfWeek} between 1 and 7`),
    check('schedule_slots_time_check', sql`${t.endTime} > ${t.startTime}`),
    check('schedule_slots_kind_check', inList(t.sessionKind, SESSION_KINDS)),
    check(
      'schedule_slots_active_range_check',
      sql`${t.activeFrom} is null or ${t.activeUntil} is null or ${t.activeUntil} >= ${t.activeFrom}`,
    ),
    index('schedule_slots_user_day_idx').on(t.userId, t.dayOfWeek),
  ],
);

// §3.9 — dérogations datées.
export const scheduleExceptions = pgTable(
  'schedule_exceptions',
  {
    id: primaryId(),
    userId: ownerId(),
    scheduleSlotId: uuid('schedule_slot_id')
      .notNull()
      .references(() => scheduleSlots.id, { onDelete: 'cascade' }),
    originalDate: date('original_date').notNull(),
    exceptionType: text('exception_type', { enum: EXCEPTION_TYPES }).notNull(),
    newDate: date('new_date'),
    newStartTime: time('new_start_time'),
    newEndTime: time('new_end_time'),
    newGroupLabel: text('new_group_label'),
    newRoom: text('new_room'),
    reason: text('reason'),
    ...timestamps,
  },
  (t) => [
    check('schedule_exceptions_type_check', inList(t.exceptionType, EXCEPTION_TYPES)),
    check(
      'schedule_exceptions_postponed_check',
      sql`${t.exceptionType} <> 'postponed' or (${t.newDate} is not null and ${t.newStartTime} is not null and ${t.newEndTime} is not null)`,
    ),
    check(
      'schedule_exceptions_group_check',
      sql`${t.exceptionType} <> 'group_changed' or ${t.newGroupLabel} is not null`,
    ),
    check(
      'schedule_exceptions_room_check',
      sql`${t.exceptionType} <> 'room_changed' or ${t.newRoom} is not null`,
    ),
    check(
      'schedule_exceptions_new_time_check',
      sql`${t.newStartTime} is null or ${t.newEndTime} is null or ${t.newEndTime} > ${t.newStartTime}`,
    ),
    uniqueIndex('schedule_exceptions_slot_date_idx').on(t.scheduleSlotId, t.originalDate),
  ],
);

// §3.9 bis — indisponibilités (ESR-03).
export const availabilityBlocks = pgTable(
  'availability_blocks',
  {
    id: primaryId(),
    userId: ownerId(),
    kind: text('kind', { enum: AVAILABILITY_KINDS }).notNull(),
    dayOfWeek: smallint('day_of_week'),
    dateStart: date('date_start'),
    dateEnd: date('date_end'),
    startTime: time('start_time').notNull(),
    endTime: time('end_time').notNull(),
    label: text('label'),
    ...timestamps,
  },
  (t) => [
    check('availability_blocks_kind_check', inList(t.kind, AVAILABILITY_KINDS)),
    check('availability_blocks_time_check', sql`${t.endTime} > ${t.startTime}`),
    check(
      'availability_blocks_shape_check',
      sql`(${t.kind} = 'recurring' and ${t.dayOfWeek} between 1 and 7 and ${t.dateStart} is null and ${t.dateEnd} is null)
        or (${t.kind} = 'one_off' and ${t.dayOfWeek} is null and ${t.dateStart} is not null and (${t.dateEnd} is null or ${t.dateEnd} >= ${t.dateStart}))`,
    ),
    index('availability_blocks_user_idx').on(t.userId),
  ],
);

// §3.10
export const tasks = pgTable(
  'tasks',
  {
    id: primaryId(),
    userId: ownerId(),
    subjectId: uuid('subject_id').references(() => subjects.id, { onDelete: 'set null' }),
    chapterId: uuid('chapter_id').references(() => chapters.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    description: text('description'),
    taskCategory: text('task_category', { enum: TASK_CATEGORIES }).notNull(),
    externalTicketRef: text('external_ticket_ref'),
    priority: text('priority', { enum: TASK_PRIORITIES }).notNull().default('medium'),
    status: text('status', { enum: TASK_STATUSES }).notNull().default('todo'),
    dueAt: timestamp('due_at', { withTimezone: true }),
    previousDueAt: timestamp('previous_due_at', { withTimezone: true }),
    deferredAt: timestamp('deferred_at', { withTimezone: true }),
    estimatedMinutes: integer('estimated_minutes').notNull().default(60),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    check('tasks_category_check', inList(t.taskCategory, TASK_CATEGORIES)),
    check('tasks_priority_check', inList(t.priority, TASK_PRIORITIES)),
    check('tasks_status_check', inList(t.status, TASK_STATUSES)),
    check('tasks_estimate_check', sql`${t.estimatedMinutes} > 0`),
    index('tasks_user_status_due_idx').on(t.userId, t.status, t.dueAt),
    index('tasks_user_category_idx').on(t.userId, t.taskCategory),
  ],
);

// §3.11
export const studySessions = pgTable(
  'study_sessions',
  {
    id: primaryId(),
    userId: ownerId(),
    subjectId: uuid('subject_id').references(() => subjects.id, { onDelete: 'set null' }),
    chapterId: uuid('chapter_id').references(() => chapters.id, { onDelete: 'set null' }),
    taskId: uuid('task_id').references(() => tasks.id, { onDelete: 'set null' }),
    rescheduledFromSessionId: uuid('rescheduled_from_session_id').references(
      (): AnyPgColumn => studySessions.id,
      { onDelete: 'set null' },
    ),
    title: text('title').notNull(),
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
    source: text('source', { enum: SESSION_SOURCES }).notNull().default('manual'),
    approvalStatus: text('approval_status', { enum: APPROVAL_STATUSES })
      .notNull()
      .default('approved'),
    executionStatus: text('execution_status', { enum: EXECUTION_STATUSES })
      .notNull()
      .default('planned'),
    startedAt: timestamp('started_at', { withTimezone: true }),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    actualMinutes: integer('actual_minutes'),
    notes: text('notes'),
    ...timestamps,
  },
  (t) => [
    check('study_sessions_range_check', sql`${t.endsAt} > ${t.startsAt}`),
    check('study_sessions_source_check', inList(t.source, SESSION_SOURCES)),
    check('study_sessions_approval_check', inList(t.approvalStatus, APPROVAL_STATUSES)),
    check('study_sessions_execution_check', inList(t.executionStatus, EXECUTION_STATUSES)),
    check(
      'study_sessions_actual_check',
      sql`${t.actualMinutes} is null or ${t.actualMinutes} >= 0`,
    ),
    index('study_sessions_user_range_idx').on(t.userId, t.startsAt, t.endsAt),
    index('study_sessions_user_approval_idx').on(t.userId, t.approvalStatus),
    uniqueIndex('study_sessions_one_running_idx')
      .on(t.userId)
      .where(sql`execution_status = 'in_progress'`),
  ],
);
