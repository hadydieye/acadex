import { sql } from 'drizzle-orm';
import { check, integer, jsonb, pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { authUsers } from 'drizzle-orm/supabase';
import { inList, timestamps } from './_helpers';
import { AI_MODE_PREFERENCES, THEME_PREFERENCES } from './enums';

/** Fenêtre d'étude par jour ISO 1–7 (ESR-07) ; `null` = aucun créneau ce jour. */
export type StudyWindow = Record<
  '1' | '2' | '3' | '4' | '5' | '6' | '7',
  { start: string; end: string } | null
>;

export const DEFAULT_STUDY_WINDOW: StudyWindow = {
  '1': { start: '08:00', end: '22:00' },
  '2': { start: '08:00', end: '22:00' },
  '3': { start: '08:00', end: '22:00' },
  '4': { start: '08:00', end: '22:00' },
  '5': { start: '08:00', end: '22:00' },
  '6': { start: '08:00', end: '22:00' },
  '7': { start: '08:00', end: '22:00' },
};

// §3.1 — profil du propriétaire unique.
export const profiles = pgTable(
  'profiles',
  {
    id: uuid('id')
      .primaryKey()
      .references(() => authUsers.id, { onDelete: 'cascade' }),
    fullName: text('full_name').notNull(),
    university: text('university').notNull().default('UGANC'),
    program: text('program')
      .notNull()
      .default('Licence 1 — Intelligence Artificielle et Analyse Prédictive'),
    timezone: text('timezone').notNull().default('Africa/Conakry'),
    themePreference: text('theme_preference', { enum: THEME_PREFERENCES })
      .notNull()
      .default('dark'),
    defaultSessionMinutes: integer('default_session_minutes').notNull().default(50),
    dailyMaxWorkMinutes: integer('daily_max_work_minutes').notNull().default(480),
    studyWindowJson: jsonb('study_window_json')
      .$type<StudyWindow>()
      .notNull()
      .default(DEFAULT_STUDY_WINDOW),
    aiModePreference: text('ai_mode_preference', { enum: AI_MODE_PREFERENCES })
      .notNull()
      .default('manual_bridge'),
    ...timestamps,
  },
  (t) => [
    check('profiles_theme_check', inList(t.themePreference, THEME_PREFERENCES)),
    check('profiles_ai_mode_check', inList(t.aiModePreference, AI_MODE_PREFERENCES)),
    check('profiles_session_minutes_check', sql`${t.defaultSessionMinutes} between 15 and 240`),
    check('profiles_daily_max_check', sql`${t.dailyMaxWorkMinutes} between 60 and 960`),
  ],
);

/** Colonne `user_id` standard (DATABASE_SCHEMA §1) : référence `profiles.id`, cascade. */
export const ownerId = () =>
  uuid('user_id')
    .notNull()
    .references(() => profiles.id, { onDelete: 'cascade' });
