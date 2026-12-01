import { describe, expect, it } from 'vitest';
import { semesterMastery, subjectMastery } from './aggregate';
import { averageOrNull, computeMastery, type MasteryComponents } from './mastery';
import { deriveChapterStatus, type StatusInput } from './status';

const NONE: MasteryComponents = {
  selfRatingPct: 0,
  exercisesAvgPct: null,
  quizzesAvgPct: null,
  flashcardsRetentionPct: null,
  hasPracticalValidation: false,
};

describe('computeMastery (M06 §4.2)', () => {
  it('TC-PROG-001 — auto-évaluation à 100 sans pratique : plafonné à 40', () => {
    expect(computeMastery({ ...NONE, selfRatingPct: 100 })).toBe(40);
  });

  it('TC-PROG-002 — flashcards parfaites sans pratique : toujours 40', () => {
    expect(computeMastery({ ...NONE, selfRatingPct: 100, flashcardsRetentionPct: 100 })).toBe(40);
  });

  it('TC-PROG-003 — S = 80, Q = 90 : renormalisation sur les composantes disponibles', () => {
    expect(
      computeMastery({
        ...NONE,
        selfRatingPct: 80,
        quizzesAvgPct: 90,
        hasPracticalValidation: true,
      }),
    ).toBe(86.36);
  });

  it('TC-PROG-004 — S = 50, E = 40, Q = 60, F = 70 : 52', () => {
    expect(
      computeMastery({
        selfRatingPct: 50,
        exercisesAvgPct: 40,
        quizzesAvgPct: 60,
        flashcardsRetentionPct: 70,
        hasPracticalValidation: true,
      }),
    ).toBe(52);
  });

  it('aucune donnée : 0', () => {
    expect(computeMastery(NONE)).toBe(0);
  });

  it('averageOrNull : null sans valeur, moyenne arrondie sinon', () => {
    expect(averageOrNull([])).toBeNull();
    expect(averageOrNull([60, 70, 71])).toBe(67);
  });
});

const NOW = new Date('2026-12-01T12:00:00Z');
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 24 * 60 * 60 * 1000);

const BASE: StatusInput = {
  now: NOW,
  previousStatus: 'not_started',
  override: null,
  overrideAt: null,
  masteryPct: 0,
  hasSuccessfulAttempt: false,
  lastSuccessfulAttemptAt: null,
  lessonsTotal: 0,
  lessonsRead: 0,
  hasActivity: false,
  lastActivityAt: null,
  overdueFlashcards: 0,
};

describe('deriveChapterStatus (M06 §4.3)', () => {
  it('sans activité : Non commencé', () => {
    expect(deriveChapterStatus(BASE).status).toBe('not_started');
  });

  it('une leçon lue sur deux : En cours', () => {
    const r = deriveChapterStatus({
      ...BASE,
      lessonsTotal: 2,
      lessonsRead: 1,
      hasActivity: true,
      lastActivityAt: NOW,
    });
    expect(r.status).toBe('in_progress');
  });

  it('TC-PROG-001 — toutes les leçons lues, M = 40 : Lu', () => {
    const r = deriveChapterStatus({
      ...BASE,
      masteryPct: 40,
      lessonsTotal: 3,
      lessonsRead: 3,
      hasActivity: true,
      lastActivityAt: NOW,
    });
    expect(r.status).toBe('read');
  });

  it('TC-PROG-003 — M ≥ 80 avec une tentative réussie : Maîtrisé', () => {
    const r = deriveChapterStatus({
      ...BASE,
      masteryPct: 86.36,
      hasSuccessfulAttempt: true,
      lastSuccessfulAttemptAt: NOW,
      hasActivity: true,
      lastActivityAt: NOW,
    });
    expect(r).toEqual({ status: 'mastered', override: null, overrideAt: null });
  });

  it('TC-PROG-008 — M ≥ 80 sans tentative réussie : jamais Maîtrisé', () => {
    const r = deriveChapterStatus({
      ...BASE,
      masteryPct: 85,
      hasActivity: true,
      lastActivityAt: NOW,
    });
    expect(r.status).not.toBe('mastered');
  });

  it('TC-PROG-005 — Maîtrisé puis M tombe à 71 : À réviser, marquage daté', () => {
    const r = deriveChapterStatus({
      ...BASE,
      previousStatus: 'mastered',
      masteryPct: 71,
      hasSuccessfulAttempt: true,
      lastSuccessfulAttemptAt: daysAgo(10),
      hasActivity: true,
      lastActivityAt: NOW,
    });
    expect(r).toEqual({ status: 'to_review', override: 'to_review', overrideAt: NOW });
  });

  it('TC-PROG-006 — Maîtrisé sans activité depuis 31 jours : À réviser', () => {
    const r = deriveChapterStatus({
      ...BASE,
      previousStatus: 'mastered',
      masteryPct: 90,
      hasSuccessfulAttempt: true,
      lastSuccessfulAttemptAt: daysAgo(31),
      hasActivity: true,
      lastActivityAt: daysAgo(31),
    });
    expect(r.status).toBe('to_review');
  });

  it('Maîtrisé avec 5 flashcards en retard : À réviser', () => {
    const r = deriveChapterStatus({
      ...BASE,
      previousStatus: 'mastered',
      masteryPct: 90,
      hasSuccessfulAttempt: true,
      lastSuccessfulAttemptAt: daysAgo(2),
      hasActivity: true,
      lastActivityAt: daysAgo(2),
      overdueFlashcards: 5,
    });
    expect(r.status).toBe('to_review');
  });

  it('À réviser sans tentative réussie depuis le marquage : reste À réviser', () => {
    const r = deriveChapterStatus({
      ...BASE,
      previousStatus: 'to_review',
      override: 'to_review',
      overrideAt: daysAgo(3),
      masteryPct: 90,
      hasSuccessfulAttempt: true,
      lastSuccessfulAttemptAt: daysAgo(5),
      hasActivity: true,
      lastActivityAt: NOW,
    });
    expect(r).toEqual({ status: 'to_review', override: 'to_review', overrideAt: daysAgo(3) });
  });

  it('TC-PROG-007 — À réviser puis tentative réussie (M = 85) : redevient Maîtrisé', () => {
    const r = deriveChapterStatus({
      ...BASE,
      previousStatus: 'to_review',
      override: 'to_review',
      overrideAt: daysAgo(3),
      masteryPct: 85,
      hasSuccessfulAttempt: true,
      lastSuccessfulAttemptAt: NOW,
      hasActivity: true,
      lastActivityAt: NOW,
    });
    expect(r).toEqual({ status: 'mastered', override: null, overrideAt: null });
  });

  it('À réviser levé par une tentative réussie mais M < 80 : retombe sur les règles suivantes', () => {
    const r = deriveChapterStatus({
      ...BASE,
      override: 'to_review',
      overrideAt: daysAgo(3),
      masteryPct: 65,
      hasSuccessfulAttempt: true,
      lastSuccessfulAttemptAt: NOW,
      lessonsTotal: 2,
      lessonsRead: 2,
      hasActivity: true,
      lastActivityAt: NOW,
    });
    expect(r).toEqual({ status: 'read', override: null, overrideAt: null });
  });

  it('forçage « Lu » : appliqué tant que Maîtrisé n’est pas atteint', () => {
    const at = daysAgo(1);
    const forced = deriveChapterStatus({
      ...BASE,
      override: 'read',
      overrideAt: at,
      hasActivity: true,
      lastActivityAt: NOW,
    });
    expect(forced).toEqual({ status: 'read', override: 'read', overrideAt: at });

    const mastered = deriveChapterStatus({
      ...BASE,
      override: 'read',
      overrideAt: at,
      masteryPct: 82,
      hasSuccessfulAttempt: true,
      lastSuccessfulAttemptAt: NOW,
      hasActivity: true,
      lastActivityAt: NOW,
    });
    expect(mastered.status).toBe('mastered');
  });

  it('forçage « En cours » sur un chapitre dont toutes les leçons sont lues', () => {
    const r = deriveChapterStatus({
      ...BASE,
      override: 'in_progress',
      overrideAt: daysAgo(1),
      lessonsTotal: 1,
      lessonsRead: 1,
      hasActivity: true,
      lastActivityAt: NOW,
    });
    expect(r.status).toBe('in_progress');
  });
});

describe('agrégations (M06 §4.5)', () => {
  it('maîtrise d’une matière : moyenne des chapitres, null sans chapitre', () => {
    expect(subjectMastery([])).toBeNull();
    expect(subjectMastery([40, 52, 86.36])).toBe(59.45);
  });

  it('TC-PROG-012 — semestre pondéré par les crédits : 3 cr. à 60 % + 6 cr. à 90 % = 80 %', () => {
    expect(
      semesterMastery([
        { mastery: 60, credits: 3 },
        { mastery: 90, credits: 6 },
        { mastery: null, credits: 4 },
      ]),
    ).toBe(80);
  });

  it('semestre sans matière évaluable : null', () => {
    expect(semesterMastery([{ mastery: null, credits: 3 }])).toBeNull();
  });
});

describe('schémas progress', () => {
  it('BR-086 — auto-évaluation : seulement 0, 25, 50, 75, 100', async () => {
    const { updateSelfRatingSchema, SELF_RATING_LEVELS } = await import('./schema');
    const chapterId = '6f1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';
    expect(updateSelfRatingSchema.safeParse({ chapterId, selfRatingPct: 75 }).success).toBe(true);
    expect(updateSelfRatingSchema.safeParse({ chapterId, selfRatingPct: 80 }).success).toBe(false);
    expect(SELF_RATING_LEVELS.find((l) => l.value === 75)?.label).toBe('Je sais refaire seul');
  });

  it('forçage : null autorisé (retrait), valeur inconnue refusée', async () => {
    const { setChapterStatusSchema } = await import('./schema');
    const chapterId = '6f1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';
    expect(setChapterStatusSchema.safeParse({ chapterId, status: null }).success).toBe(true);
    expect(setChapterStatusSchema.safeParse({ chapterId, status: 'read' }).success).toBe(true);
    expect(setChapterStatusSchema.safeParse({ chapterId, status: 'done' }).success).toBe(false);
  });
});
