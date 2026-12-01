import { z } from 'zod';
import { CHAPTER_STATUSES, SELF_RATING_VALUES } from '@/db/schema/enums';

/**
 * Auto-évaluation sur 5 niveaux libellés (FR-PROG-004, BR-086). Seul « Je sais refaire seul »
 * (75) est nommé par la spécification (AC-PROG-009) ; les autres libellés sont une proposition.
 */
export const SELF_RATING_LEVELS: ReadonlyArray<{
  value: (typeof SELF_RATING_VALUES)[number];
  label: string;
}> = [
  { value: 0, label: 'Pas encore abordé' },
  { value: 25, label: 'J’en ai une idée' },
  { value: 50, label: 'Je comprends avec mes notes' },
  { value: 75, label: 'Je sais refaire seul' },
  { value: 100, label: 'Je pourrais l’expliquer' },
];

export const updateSelfRatingSchema = z.object({
  chapterId: z.string().uuid(),
  selfRatingPct: z.coerce
    .number()
    .refine(
      (v) => (SELF_RATING_VALUES as readonly number[]).includes(v),
      'Valeurs possibles : 0, 25, 50, 75 ou 100.',
    ),
});

/**
 * Forçage manuel de l'état (FR-PROG-005, BR-083). « Maîtrisé » est accepté par le schéma pour
 * être refusé explicitement par le service (`FORBIDDEN_STATUS`) ; `null` retire le forçage.
 */
export const setChapterStatusSchema = z.object({
  chapterId: z.string().uuid(),
  status: z.enum(CHAPTER_STATUSES).nullable(),
});
