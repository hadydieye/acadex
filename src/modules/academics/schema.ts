import { z } from 'zod';
import { LESSON_TYPES } from '@/db/schema/enums';
import { isIsoDate, MAX_YEAR_MONTHS, periodIssue, SUBJECT_COLORS } from './rules';

/** Schémas Zod du module academics (API_SPECIFICATION §2.1 et §2.6, M02 §5). */

const isoDate = z.string().refine(isIsoDate, 'Date invalide.');
const uuid = z.string().uuid('Identifiant invalide.');

const PERIOD_MESSAGES = {
  END_BEFORE_START: 'La date de fin doit être postérieure à la date de début.',
  TOO_LONG: `Une année universitaire dure au plus ${MAX_YEAR_MONTHS} mois.`,
} as const;

function checkPeriod(maxMonths?: number) {
  return (
    v: { startDate?: string | undefined; endDate?: string | undefined },
    ctx: z.RefinementCtx,
  ) => {
    if (!v.startDate || !v.endDate) return;
    const issue = periodIssue(v.startDate, v.endDate, maxMonths);
    if (issue) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endDate'],
        message: PERIOD_MESSAGES[issue],
      });
    }
  };
}

export { PERIOD_MESSAGES };

// --- Années (FR-ACAD-001, -003) ---
const yearLabel = z
  .string()
  .trim()
  .min(4, 'Le libellé compte au moins 4 caractères.')
  .max(20, 'Le libellé compte au plus 20 caractères.');

export const createAcademicYearSchema = z
  .object({
    label: yearLabel,
    startDate: isoDate,
    endDate: isoDate,
    isCurrent: z.boolean().default(false),
  })
  .superRefine(checkPeriod(MAX_YEAR_MONTHS));
export type CreateAcademicYearInput = z.input<typeof createAcademicYearSchema>;

export const updateAcademicYearSchema = z
  .object({
    id: uuid,
    label: yearLabel.optional(),
    startDate: isoDate.optional(),
    endDate: isoDate.optional(),
  })
  .superRefine(checkPeriod(MAX_YEAR_MONTHS));
export type UpdateAcademicYearInput = z.input<typeof updateAcademicYearSchema>;

// --- Semestres (FR-ACAD-002, -003) ---
const semesterName = z
  .string()
  .trim()
  .min(1, 'Le nom est requis.')
  .max(60, 'Le nom compte au plus 60 caractères.');
const orderIndex = z.coerce.number().int().min(1).max(12);

export const createSemesterSchema = z
  .object({
    academicYearId: uuid,
    name: semesterName,
    orderIndex: orderIndex.default(1),
    startDate: isoDate,
    endDate: isoDate,
    isCurrent: z.boolean().default(false),
  })
  .superRefine(checkPeriod());
export type CreateSemesterInput = z.input<typeof createSemesterSchema>;

export const updateSemesterSchema = z
  .object({
    id: uuid,
    name: semesterName.optional(),
    orderIndex: orderIndex.optional(),
    startDate: isoDate.optional(),
    endDate: isoDate.optional(),
  })
  .superRefine(checkPeriod());
export type UpdateSemesterInput = z.input<typeof updateSemesterSchema>;

// --- Matières (FR-ACAD-004) ---
const subjectFields = {
  code: z
    .string()
    .trim()
    .max(20, 'Le code compte au plus 20 caractères.')
    .regex(/^[A-Z0-9-]*$/, 'Majuscules, chiffres et tirets uniquement.')
    .optional()
    .transform((v) => (v ? v : undefined)),
  name: z
    .string()
    .trim()
    .min(2, 'Le nom compte au moins 2 caractères.')
    .max(120, 'Le nom compte au plus 120 caractères.'),
  professorName: z
    .string()
    .trim()
    .max(120, 'Le nom compte au plus 120 caractères.')
    .optional()
    .transform((v) => (v ? v : undefined)),
  credits: z.coerce
    .number({ invalid_type_error: 'Nombre de crédits invalide.' })
    .min(0.5, 'Au moins 0,5 crédit.')
    .max(30, 'Au plus 30 crédits.')
    .refine((v) => Number.isInteger(v * 2), 'Par pas de 0,5 crédit.'),
  colorHex: z.enum(SUBJECT_COLORS, { errorMap: () => ({ message: 'Couleur non proposée.' }) }),
  targetMasteryPct: z.coerce.number().int().min(0).max(100),
};

export const createSubjectSchema = z.object({
  semesterId: uuid,
  ...subjectFields,
  credits: subjectFields.credits.default(3),
  colorHex: subjectFields.colorHex.default(SUBJECT_COLORS[0]),
  targetMasteryPct: subjectFields.targetMasteryPct.default(80),
});
export type CreateSubjectInput = z.input<typeof createSubjectSchema>;

// --- Communs ---
export const idSchema = z.object({ id: uuid });

export const deleteWithConfirmationSchema = z.object({
  id: uuid,
  confirmationName: z.string(),
});

export const DELETION_ENTITIES = [
  'academic_year',
  'semester',
  'subject',
  'chapter',
  'lesson',
] as const;
export type DeletionEntity = (typeof DELETION_ENTITIES)[number];

export const deletionImpactSchema = z.object({ entity: z.enum(DELETION_ENTITIES), id: uuid });

const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .optional()
    .transform((v) => (v ? v : undefined));

/** Date facultative : chaîne vide = absente ; `null` en modification = effacer. */
const optionalDate = z
  .union([isoDate, z.literal('')])
  .optional()
  .transform((v) => (v ? v : undefined));

export const updateSubjectSchema = z.object({
  id: uuid,
  code: subjectFields.code,
  name: subjectFields.name.optional(),
  professorName: subjectFields.professorName,
  credits: subjectFields.credits.optional(),
  colorHex: subjectFields.colorHex.optional(),
  targetMasteryPct: subjectFields.targetMasteryPct.optional(),
});
export type UpdateSubjectInput = z.input<typeof updateSubjectSchema>;

// --- Chapitres (FR-ACAD-005, -006) ---
const chapterTitle = z
  .string()
  .trim()
  .min(2, 'Le titre compte au moins 2 caractères.')
  .max(200, 'Le titre compte au plus 200 caractères.');
const difficulty = z.coerce.number().int().min(1, 'Entre 1 et 5.').max(5, 'Entre 1 et 5.');

export const createChapterSchema = z.object({
  subjectId: uuid,
  title: chapterTitle,
  description: optionalText(2000, 'La description compte au plus 2 000 caractères.'),
  difficulty: difficulty.default(3),
  targetDate: optionalDate,
});
export type CreateChapterInput = z.input<typeof createChapterSchema>;

export const updateChapterSchema = z.object({
  id: uuid,
  title: chapterTitle,
  description: optionalText(2000, 'La description compte au plus 2 000 caractères.'),
  difficulty,
  targetDate: optionalDate,
});
export type UpdateChapterInput = z.input<typeof updateChapterSchema>;

export const reorderChaptersSchema = z.object({
  subjectId: uuid,
  orderedIds: z.array(uuid).min(1),
});

// --- Leçons (FR-ACAD-007, -008) ---
export const upsertLessonSchema = z.object({
  id: uuid.optional(),
  /** En modification, un autre chapitre de la même matière déplace la leçon (BR-013). */
  chapterId: uuid,
  title: z
    .string()
    .trim()
    .min(2, 'Le titre compte au moins 2 caractères.')
    .max(200, 'Le titre compte au plus 200 caractères.'),
  lessonType: z.enum(LESSON_TYPES, { errorMap: () => ({ message: 'Type de séance invalide.' }) }),
  scheduledDate: optionalDate,
});
export type UpsertLessonInput = z.input<typeof upsertLessonSchema>;

/** Lecture explicite d'une leçon (BR-087) ; extension de `upsertLesson` pour l'action unitaire. */
export const setLessonReadSchema = z.object({ id: uuid, isRead: z.boolean() });

export const reorderLessonsSchema = z.object({
  chapterId: uuid,
  orderedIds: z.array(uuid).min(1),
});

// --- Notes (FR-ACAD-009, -010) ---
/** Taille maximale de `content_json` sérialisé (M02 §5). */
export const NOTE_MAX_BYTES = 1_000_000;

export const saveNoteSchema = z.object({
  id: uuid.optional(),
  chapterId: uuid,
  lessonId: uuid.optional().nullable(),
  title: z
    .string()
    .trim()
    .min(1, 'Le titre est requis.')
    .max(200, 'Le titre compte au plus 200 caractères.'),
  contentJson: z
    .record(z.unknown())
    .refine((v) => v.type === 'doc', 'Contenu de note invalide.')
    .refine(
      (v) => new TextEncoder().encode(JSON.stringify(v)).length <= NOTE_MAX_BYTES,
      'La note dépasse 1 Mo.',
    ),
  contentMarkdown: z.string().max(NOTE_MAX_BYTES),
});
export type SaveNoteInput = z.input<typeof saveNoteSchema>;
