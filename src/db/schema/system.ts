import { sql } from 'drizzle-orm';
import { boolean, check, index, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { inList, primaryId, timestamps } from './_helpers';
import { AUTOMATION_LOG_STATUSES, NOTIFICATION_TYPES } from './enums';
import { ownerId } from './profiles';

// §3.15 — centre de notifications.
export const notifications = pgTable(
  'notifications',
  {
    id: primaryId(),
    userId: ownerId(),
    type: text('type', { enum: NOTIFICATION_TYPES }).notNull(),
    title: text('title').notNull(),
    body: text('body'),
    actionUrl: text('action_url'),
    isRead: boolean('is_read').notNull().default(false),
    readAt: timestamp('read_at', { withTimezone: true }),
    emailSent: boolean('email_sent').notNull().default(false),
    ...timestamps,
  },
  (t) => [
    check('notifications_type_check', inList(t.type, NOTIFICATION_TYPES)),
    check(
      'notifications_action_url_check',
      sql`${t.actionUrl} is null or ${t.actionUrl} like '/%'`,
    ),
    index('notifications_user_unread_idx').on(t.userId, t.isRead, t.createdAt.desc()),
  ],
);

// §3.15 — journal d'automatisation et approbations (BR-100 à BR-102).
export const automationLogs = pgTable(
  'automation_logs',
  {
    id: primaryId(),
    userId: ownerId(),
    ruleCode: text('rule_code').notNull(),
    dedupKey: text('dedup_key').notNull().unique(),
    targetType: text('target_type'),
    targetId: uuid('target_id'),
    payloadJson: jsonb('payload_json').$type<Record<string, unknown>>().notNull().default({}),
    status: text('status', { enum: AUTOMATION_LOG_STATUSES }).notNull(),
    decidedAt: timestamp('decided_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    check('automation_logs_status_check', inList(t.status, AUTOMATION_LOG_STATUSES)),
    index('automation_logs_user_status_idx').on(t.userId, t.status, t.createdAt.desc()),
    index('automation_logs_rule_idx').on(t.ruleCode, t.createdAt.desc()),
  ],
);
