import { roundTo2 } from './mastery';

/**
 * Agrégations de la maîtrise (M06 §4.5, BR-085). Fonctions pures.
 */

/** Maîtrise d'une matière : moyenne des chapitres ; `null` sans chapitre (affiché « — »). */
export function subjectMastery(chapterMasteries: readonly number[]): number | null {
  if (chapterMasteries.length === 0) return null;
  return roundTo2(chapterMasteries.reduce((s, m) => s + m, 0) / chapterMasteries.length);
}

/**
 * Maîtrise d'un semestre : moyenne des matières pondérée par les crédits ; les matières sans
 * chapitre (`mastery = null`) sont exclues.
 */
export function semesterMastery(
  subjects: ReadonlyArray<{ mastery: number | null; credits: number }>,
): number | null {
  let weighted = 0;
  let credits = 0;
  for (const s of subjects) {
    if (s.mastery === null || s.credits <= 0) continue;
    weighted += s.mastery * s.credits;
    credits += s.credits;
  }
  return credits === 0 ? null : roundTo2(weighted / credits);
}
