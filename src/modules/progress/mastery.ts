/**
 * Calcul de la maîtrise d'un chapitre (M06 §4.1–4.2, ADR-019, BR-080, BR-081).
 * Fonctions pures : aucune dépendance à la base ni à l'horloge.
 */

/** Poids des composantes (PRD FR-PROG-01, OPEN-004 tranchée par ADR-019). */
export const MASTERY_WEIGHTS = {
  selfRating: 0.2,
  exercises: 0.35,
  quizzes: 0.35,
  flashcards: 0.1,
} as const;

/** Plafond tant qu'aucune tentative d'exercice ou de quiz n'existe (BR-080). */
export const READING_CAP_PCT = 40;
/** Seuil fixe de l'état « Maîtrisé » (BR-082). */
export const MASTERED_THRESHOLD_PCT = 80;
/** Score minimal d'une tentative réussie (H-12). */
export const SUCCESSFUL_ATTEMPT_PCT = 60;

export type MasteryComponents = {
  /** Auto-évaluation, toujours disponible (0, 25, 50, 75, 100). */
  selfRatingPct: number;
  /** `null` = composante indisponible (aucune donnée). */
  exercisesAvgPct: number | null;
  quizzesAvgPct: number | null;
  flashcardsRetentionPct: number | null;
  /** Au moins une tentative d'exercice ou de quiz soumise (BR-095). */
  hasPracticalValidation: boolean;
};

export function roundTo2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * M = Σ(poids × valeur) / Σ(poids) sur les composantes disponibles, plafonné à 40 % sans
 * validation pratique, arrondi à 2 décimales (M06 §4.2).
 */
export function computeMastery(c: MasteryComponents): number {
  const parts: Array<[weight: number, value: number | null]> = [
    [MASTERY_WEIGHTS.selfRating, c.selfRatingPct],
    [MASTERY_WEIGHTS.exercises, c.exercisesAvgPct],
    [MASTERY_WEIGHTS.quizzes, c.quizzesAvgPct],
    [MASTERY_WEIGHTS.flashcards, c.flashcardsRetentionPct],
  ];
  let weighted = 0;
  let totalWeight = 0;
  for (const [weight, value] of parts) {
    if (value === null) continue;
    weighted += weight * value;
    totalWeight += weight;
  }
  const raw = totalWeight === 0 ? 0 : weighted / totalWeight;
  const capped = c.hasPracticalValidation ? raw : Math.min(raw, READING_CAP_PCT);
  return roundTo2(Math.min(100, Math.max(0, capped)));
}

/** Moyenne simple, `null` si la liste est vide (composante indisponible). */
export function averageOrNull(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  return roundTo2(values.reduce((sum, v) => sum + v, 0) / values.length);
}
