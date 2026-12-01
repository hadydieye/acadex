import 'server-only';
import { and, count, desc, eq, lt, max, sql } from 'drizzle-orm';
import { getDb, type Db } from '@/db';
import {
  assessmentAttempts,
  assessments,
  chapters,
  flashcards,
  lessons,
  notes,
  progressRecords,
  studySessions,
} from '@/db/schema';
import { systemClock, type Clock } from '@/lib/clock';
import { ForbiddenError, NotFoundError, ValidationError } from '@/lib/errors';
import { averageOrNull, computeMastery, SUCCESSFUL_ATTEMPT_PCT } from './mastery';
import { deriveChapterStatus, type ChapterStatus } from './status';

/**
 * Service public du noyau `progress` (ADR-019, IMPLEMENTATION_PLAN Phase 2 tâche 4) : appelé
 * par les autres modules (lecture de leçon, note, session, tentative, flashcard, cron).
 */
type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
export type DbOrTx = Db | Tx;

const DAY_MS = 24 * 60 * 60 * 1000;
const OVERDUE_DAYS = 7;

/** Crée la ligne `progress_records` à 0 % d'un nouveau chapitre (FR-ACAD-005). */
export async function initChapterProgress(
  db: DbOrTx,
  userId: string,
  chapterId: string,
): Promise<void> {
  await db.insert(progressRecords).values({ userId, chapterId }).onConflictDoNothing();
}

export type RecomputeResult = { masteryPct: number; status: ChapterStatus };

function latest(a: Date | null, b: Date | null): Date | null {
  if (!a) return b;
  if (!b) return a;
  return a > b ? a : b;
}

/**
 * Recalcule les composantes, la maîtrise et l'état d'un chapitre, puis les persiste
 * (FR-PROG-001 à 003). `userId` filtre chaque requête (ADR-014, BR-002).
 */
export async function recomputeChapterProgress(
  userId: string,
  chapterId: string,
  opts: { db?: DbOrTx; clock?: Clock } = {},
): Promise<RecomputeResult> {
  const db = opts.db ?? getDb();
  const now = (opts.clock ?? systemClock).now();

  const [chapter] = await db
    .select({
      status: chapters.status,
      override: chapters.statusOverride,
      overrideAt: chapters.statusOverrideAt,
    })
    .from(chapters)
    .where(and(eq(chapters.id, chapterId), eq(chapters.userId, userId)))
    .limit(1);
  if (!chapter) throw new NotFoundError();

  await initChapterProgress(db, userId, chapterId);
  const [record] = await db
    .select()
    .from(progressRecords)
    .where(and(eq(progressRecords.chapterId, chapterId), eq(progressRecords.userId, userId)))
    .limit(1);
  if (!record) throw new NotFoundError();

  const [lessonStats, noteStats, sessionStats, overdueStats, attempts] = await Promise.all([
    db
      .select({
        total: count(),
        read: sql<number>`count(*) filter (where ${lessons.isRead})`.mapWith(Number),
      })
      .from(lessons)
      .where(and(eq(lessons.chapterId, chapterId), eq(lessons.userId, userId)))
      .then(([row]) => ({ total: row?.total ?? 0, read: row?.read ?? 0 })),
    db
      .select({ total: count(), lastAt: max(notes.updatedAt) })
      .from(notes)
      .where(and(eq(notes.chapterId, chapterId), eq(notes.userId, userId)))
      .then(([row]) => ({ total: row?.total ?? 0, lastAt: row?.lastAt ?? null })),
    db
      .select({ total: count(), lastAt: max(studySessions.completedAt) })
      .from(studySessions)
      .where(
        and(
          eq(studySessions.chapterId, chapterId),
          eq(studySessions.userId, userId),
          eq(studySessions.executionStatus, 'completed'),
        ),
      )
      .then(([row]) => ({ total: row?.total ?? 0, lastAt: row?.lastAt ?? null })),
    db
      .select({ total: count() })
      .from(flashcards)
      .where(
        and(
          eq(flashcards.chapterId, chapterId),
          eq(flashcards.userId, userId),
          lt(flashcards.nextReviewAt, new Date(now.getTime() - OVERDUE_DAYS * DAY_MS)),
        ),
      )
      .then(([row]) => row?.total ?? 0),
    db
      .select({
        assessmentId: assessmentAttempts.assessmentId,
        type: assessments.assessmentType,
        scorePct: assessmentAttempts.scorePct,
        submittedAt: assessmentAttempts.submittedAt,
      })
      .from(assessmentAttempts)
      .innerJoin(assessments, eq(assessments.id, assessmentAttempts.assessmentId))
      .where(
        and(eq(assessmentAttempts.chapterId, chapterId), eq(assessmentAttempts.userId, userId)),
      )
      .orderBy(desc(assessmentAttempts.submittedAt)),
  ]);

  // Dernière tentative de chaque évaluation (M06 §4.1) : la liste est triée par date décroissante.
  const latestByAssessment = new Map<string, (typeof attempts)[number]>();
  for (const a of attempts) {
    if (!latestByAssessment.has(a.assessmentId)) latestByAssessment.set(a.assessmentId, a);
  }
  const latestAttempts = [...latestByAssessment.values()];
  const exercisesAvgPct = averageOrNull(
    latestAttempts.filter((a) => a.type === 'exercise_set').map((a) => Number(a.scorePct)),
  );
  const quizzesAvgPct = averageOrNull(
    latestAttempts.filter((a) => a.type !== 'exercise_set').map((a) => Number(a.scorePct)),
  );
  const successful = attempts.filter((a) => Number(a.scorePct) >= SUCCESSFUL_ATTEMPT_PCT);
  const hasPracticalValidation = attempts.length > 0;
  const lastAttemptAt = attempts[0]?.submittedAt ?? null;

  const flashcardsRetentionPct =
    record.flashcardsRetentionPct === null ? null : Number(record.flashcardsRetentionPct);
  const masteryPct = computeMastery({
    selfRatingPct: record.selfRatingPct,
    exercisesAvgPct,
    quizzesAvgPct,
    flashcardsRetentionPct,
    hasPracticalValidation,
  });

  const lastActivityAt = [
    record.lastStudiedAt,
    noteStats.lastAt,
    sessionStats.lastAt,
    lastAttemptAt,
  ].reduce<Date | null>((acc, d) => latest(acc, d), null);
  const hasActivity =
    lessonStats.read > 0 ||
    noteStats.total > 0 ||
    sessionStats.total > 0 ||
    attempts.length > 0 ||
    flashcardsRetentionPct !== null;

  const next = deriveChapterStatus({
    now,
    previousStatus: chapter.status,
    override: chapter.override,
    overrideAt: chapter.overrideAt,
    masteryPct,
    hasSuccessfulAttempt: successful.length > 0,
    lastSuccessfulAttemptAt: successful[0]?.submittedAt ?? null,
    lessonsTotal: lessonStats.total,
    lessonsRead: lessonStats.read,
    hasActivity,
    lastActivityAt,
    overdueFlashcards: overdueStats,
  });

  await db
    .update(progressRecords)
    .set({
      exercisesAvgPct: exercisesAvgPct === null ? null : String(exercisesAvgPct),
      quizzesAvgPct: quizzesAvgPct === null ? null : String(quizzesAvgPct),
      hasPracticalValidation,
      hasSuccessfulAttempt: successful.length > 0,
      computedMasteryPct: String(masteryPct),
      lastRecomputedAt: now,
    })
    .where(and(eq(progressRecords.chapterId, chapterId), eq(progressRecords.userId, userId)));

  await db
    .update(chapters)
    .set({ status: next.status, statusOverride: next.override, statusOverrideAt: next.overrideAt })
    .where(and(eq(chapters.id, chapterId), eq(chapters.userId, userId)));

  return { masteryPct, status: next.status };
}

/** Met à jour la date de dernière étude puis recalcule (lecture de leçon, FR-ACAD-008). */
export async function recordChapterStudy(
  userId: string,
  chapterId: string,
  opts: { db?: DbOrTx; clock?: Clock } = {},
): Promise<RecomputeResult> {
  const db = opts.db ?? getDb();
  const now = (opts.clock ?? systemClock).now();
  await initChapterProgress(db, userId, chapterId);
  await db
    .update(progressRecords)
    .set({ lastStudiedAt: now })
    .where(and(eq(progressRecords.chapterId, chapterId), eq(progressRecords.userId, userId)));
  return recomputeChapterProgress(userId, chapterId, { db, clock: opts.clock ?? systemClock });
}

/** Auto-évaluation (FR-PROG-004) : ne lève jamais le plafond de lecture (BR-086). */
export async function updateSelfRating(
  userId: string,
  chapterId: string,
  selfRatingPct: number,
  opts: { clock?: Clock } = {},
): Promise<RecomputeResult> {
  const db = getDb();
  const [chapter] = await db
    .select({ id: chapters.id })
    .from(chapters)
    .where(and(eq(chapters.id, chapterId), eq(chapters.userId, userId)))
    .limit(1);
  if (!chapter) throw new NotFoundError();
  await initChapterProgress(db, userId, chapterId);
  await db
    .update(progressRecords)
    .set({ selfRatingPct })
    .where(and(eq(progressRecords.chapterId, chapterId), eq(progressRecords.userId, userId)));
  return recomputeChapterProgress(userId, chapterId, { db, ...opts });
}

/**
 * Forçage manuel « En cours », « Lu » ou « À réviser » ; `null` le retire (FR-PROG-005).
 * « Maîtrisé » ne se déclare pas : il se prouve par une tentative réussie (BR-083).
 */
export async function setChapterStatus(
  userId: string,
  chapterId: string,
  status: ChapterStatus | null,
  opts: { clock?: Clock } = {},
): Promise<RecomputeResult> {
  if (status === 'mastered') {
    throw new ForbiddenError(
      'La maîtrise se prouve par un exercice ou un quiz réussi.',
      'FORBIDDEN_STATUS',
    );
  }
  if (status === 'not_started') {
    throw new ValidationError('Cet état ne peut pas être forcé.', {
      status: ['Choisissez En cours, Lu ou À réviser.'],
    });
  }
  const db = getDb();
  const now = (opts.clock ?? systemClock).now();
  const updated = await db
    .update(chapters)
    .set({ statusOverride: status, statusOverrideAt: status ? now : null })
    .where(and(eq(chapters.id, chapterId), eq(chapters.userId, userId)))
    .returning({ id: chapters.id });
  if (updated.length === 0) throw new NotFoundError();
  return recomputeChapterProgress(userId, chapterId, { db, ...opts });
}
