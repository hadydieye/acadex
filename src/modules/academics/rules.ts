/**
 * Règles pures du module academics (M02 §5, BR-014, BR-020). Les dates sont des chaînes
 * `AAAA-MM-JJ` (type `date` PostgreSQL) : l'ordre lexicographique est l'ordre chronologique.
 */

/** Durée maximale d'une année universitaire (M02 §5). */
export const MAX_YEAR_MONTHS = 18;

/**
 * Palette des matières (M02 §5) : 12 teintes lisibles sur fond sombre et clair. Hypothèse en
 * attendant leur ajout à DESIGN_SYSTEM ; la première est la couleur par défaut.
 */
export const SUBJECT_COLORS = [
  '#C5A66D',
  '#5B8DEF',
  '#3FB68B',
  '#E0795C',
  '#A47BE0',
  '#E3B341',
  '#4BB8C9',
  '#D96C9A',
  '#8AA65A',
  '#7E8CA3',
  '#C9825B',
  '#6F9CDB',
] as const;
export const DEFAULT_SUBJECT_COLOR = SUBJECT_COLORS[0];

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** Ajoute des mois à une date `AAAA-MM-JJ` (jour borné à la fin du mois). */
export function addMonths(isoDate: string, months: number): string {
  const [y, m, d] = isoDate.split('-').map(Number) as [number, number, number];
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const lastDay = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
  ).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  return target.toISOString().slice(0, 10);
}

export type PeriodIssue = 'END_BEFORE_START' | 'TOO_LONG';

/** `end_date > start_date` (BR-014) et, pour une année, durée ≤ 18 mois. */
export function periodIssue(
  startDate: string,
  endDate: string,
  maxMonths?: number,
): PeriodIssue | null {
  if (endDate <= startDate) return 'END_BEFORE_START';
  if (maxMonths !== undefined && endDate > addMonths(startDate, maxMonths)) return 'TOO_LONG';
  return null;
}

/** Une période est incluse dans une autre (BR-014). */
export function isWithin(
  inner: { startDate: string; endDate: string },
  outer: { startDate: string; endDate: string },
): boolean {
  return inner.startDate >= outer.startDate && inner.endDate <= outer.endDate;
}

/** La confirmation de suppression exige le nom exact (BR-018), espaces de bord ignorés. */
export function confirmationMatches(expected: string, typed: string): boolean {
  return expected.trim() === typed.trim();
}

/** Suggestion de libellé d'année universitaire (P03) : rentrée en septembre. */
export function suggestYearLabel(today: string): string {
  const [y, m] = today.split('-').map(Number) as [number, number];
  const start = m >= 8 ? y : y - 1;
  return `${start}-${start + 1}`;
}

/**
 * Un réordonnancement doit contenir exactement la fratrie actuelle, sans doublon (BR-017,
 * `reorderChapters` / `reorderLessons`).
 */
export function isSameIdSet(current: readonly string[], ordered: readonly string[]): boolean {
  if (current.length !== ordered.length) return false;
  const set = new Set(ordered);
  return set.size === ordered.length && current.every((id) => set.has(id));
}

export type DateWarning = 'OUTSIDE_SEMESTER';

/** Date cible ou date de leçon hors des bornes du semestre : avertissement non bloquant (BR-022). */
export function semesterDateWarning(
  date: string | null | undefined,
  semester: { startDate: string; endDate: string },
): DateWarning | null {
  if (!date) return null;
  return date < semester.startDate || date > semester.endDate ? 'OUTSIDE_SEMESTER' : null;
}

export const LESSON_TYPE_LABELS = {
  cm: 'Cours magistral',
  td: 'Travaux dirigés',
  tp: 'Travaux pratiques',
  self_study: 'Étude personnelle',
} as const;

export type LessonState = 'not_started' | 'in_progress' | 'read';

/** État d'une leçon (M06 §4.4) : lue par action explicite, en cours dès qu'une note existe. */
export function lessonState(isRead: boolean, notesCount: number): LessonState {
  if (isRead) return 'read';
  return notesCount > 0 ? 'in_progress' : 'not_started';
}

/** Titre par défaut d'une note : « Note du JJ/MM/AAAA » (M02 §5). */
export function defaultNoteTitle(today: string): string {
  const [y, m, d] = today.split('-');
  return `Note du ${d}/${m}/${y}`;
}
