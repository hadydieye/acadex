import { MASTERED_THRESHOLD_PCT } from './mastery';

/**
 * Dérivation de l'état d'un chapitre (M06 §3 et §4.3, BR-082 à BR-084). Fonction pure.
 *
 * Stockage du marquage « À réviser » : qu'il soit manuel ou automatique (BR-084), il est porté
 * par `status_override = 'to_review'` et daté par `status_override_at`. La règle 1 (« reste À
 * réviser tant qu'aucune tentative réussie n'a eu lieu depuis le marquage ») s'évalue donc sur
 * cette date dans les deux cas, sans colonne supplémentaire.
 */
export type ChapterStatus = 'not_started' | 'in_progress' | 'read' | 'to_review' | 'mastered';
export type StatusOverride = 'in_progress' | 'read' | 'to_review';

/** Inactivité au-delà de laquelle un chapitre maîtrisé passe « À réviser » (BR-084). */
export const INACTIVITY_DAYS = 30;
/** Nombre de flashcards en retard de plus de 7 jours déclenchant « À réviser » (BR-084). */
export const OVERDUE_FLASHCARDS_THRESHOLD = 5;

const DAY_MS = 24 * 60 * 60 * 1000;

export type StatusInput = {
  now: Date;
  previousStatus: ChapterStatus;
  override: StatusOverride | null;
  overrideAt: Date | null;
  masteryPct: number;
  /** Au moins une tentative à ≥ 60 % (BR-082). */
  hasSuccessfulAttempt: boolean;
  lastSuccessfulAttemptAt: Date | null;
  lessonsTotal: number;
  lessonsRead: number;
  /** Leçon lue, note, session terminée, tentative ou révision de flashcard. */
  hasActivity: boolean;
  lastActivityAt: Date | null;
  /** Flashcards du chapitre en retard de plus de 7 jours. */
  overdueFlashcards: number;
};

export type StatusResult = {
  status: ChapterStatus;
  override: StatusOverride | null;
  overrideAt: Date | null;
};

function needsReview(input: StatusInput): boolean {
  const inactive =
    input.lastActivityAt === null ||
    input.now.getTime() - input.lastActivityAt.getTime() > INACTIVITY_DAYS * DAY_MS;
  return (
    input.masteryPct < MASTERED_THRESHOLD_PCT ||
    inactive ||
    input.overdueFlashcards >= OVERDUE_FLASHCARDS_THRESHOLD
  );
}

export function deriveChapterStatus(input: StatusInput): StatusResult {
  let override = input.override;
  let overrideAt = input.overrideAt;

  // 1. « À réviser » tient jusqu'à une tentative réussie postérieure au marquage.
  if (override === 'to_review') {
    const markedAt = overrideAt ?? input.now;
    const succeededSince =
      input.lastSuccessfulAttemptAt !== null &&
      input.lastSuccessfulAttemptAt.getTime() > markedAt.getTime();
    if (!succeededSince) {
      return { status: 'to_review', override, overrideAt: markedAt };
    }
    override = null;
    overrideAt = null;
  }

  // 3 (évalué avant 2) : un chapitre maîtrisé qui se dégrade passe « À réviser » et le reste
  // jusqu'à la prochaine tentative réussie.
  if (input.previousStatus === 'mastered' && needsReview(input)) {
    return { status: 'to_review', override: 'to_review', overrideAt: input.now };
  }

  // 2. Maîtrisé : M ≥ 80 et au moins une tentative réussie ; le forçage manuel cède.
  if (input.masteryPct >= MASTERED_THRESHOLD_PCT && input.hasSuccessfulAttempt) {
    return { status: 'mastered', override: null, overrideAt: null };
  }
  if (override === 'in_progress' || override === 'read') {
    return { status: override, override, overrideAt };
  }

  // 4. Lu : toutes les leçons (≥ 1) sont lues.
  if (input.lessonsTotal > 0 && input.lessonsRead === input.lessonsTotal) {
    return { status: 'read', override, overrideAt };
  }
  // 5–6.
  return { status: input.hasActivity ? 'in_progress' : 'not_started', override, overrideAt };
}

/** Libellés et tons sémantiques des états (M06 §3) : la couleur n'est jamais seule. */
export const CHAPTER_STATUS_META: Record<
  ChapterStatus,
  { label: string; tone: 'neutral' | 'info' | 'primary' | 'warning' | 'success' }
> = {
  not_started: { label: 'Non commencé', tone: 'neutral' },
  in_progress: { label: 'En cours', tone: 'info' },
  read: { label: 'Lu', tone: 'primary' },
  to_review: { label: 'À réviser', tone: 'warning' },
  mastered: { label: 'Maîtrisé', tone: 'success' },
};
