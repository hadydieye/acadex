import 'server-only';
import { and, asc, eq, max, ne, sql } from 'drizzle-orm';
import { getDb, type Db } from '@/db';
import { academicYears, chapters, lessons, notes, semesters, subjects } from '@/db/schema';
import { isUniqueViolation } from '@/lib/db-errors';
import { ConflictError, NotFoundError, UnprocessableError, ValidationError } from '@/lib/errors';
import {
  initChapterProgress,
  recomputeChapterProgress,
  recordChapterStudy,
} from '@/modules/progress';
import {
  confirmationMatches,
  isSameIdSet,
  isWithin,
  MAX_YEAR_MONTHS,
  periodIssue,
  semesterDateWarning,
  type DateWarning,
} from './rules';
import {
  PERIOD_MESSAGES,
  type createAcademicYearSchema,
  type createSemesterSchema,
  type createChapterSchema,
  type createSubjectSchema,
  type DeletionEntity,
  type reorderChaptersSchema,
  type reorderLessonsSchema,
  type saveNoteSchema,
  type upsertLessonSchema,
  type updateChapterSchema,
  type updateSubjectSchema,
  type updateAcademicYearSchema,
  type updateSemesterSchema,
} from './schema';
import type { z } from 'zod';

/**
 * Services du module academics (M02, API_SPECIFICATION §2.1 et §2.6). Chaque requête filtre
 * sur `userId` (ADR-014, BR-002) ; une référence d'un autre propriétaire donne `NOT_FOUND`.
 */
type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

const DUPLICATE = {
  year: 'Une année portant ce libellé existe déjà.',
  semester: 'Un semestre portant ce nom existe déjà dans cette année.',
  subject: 'Une matière portant ce nom existe déjà dans ce semestre.',
  chapter: 'Un chapitre portant ce titre existe déjà dans cette matière.',
} as const;

function periodError(issue: NonNullable<ReturnType<typeof periodIssue>>): ValidationError {
  return new ValidationError('Certains champs sont invalides.', {
    endDate: [PERIOD_MESSAGES[issue]],
  });
}

async function rethrowDuplicate<T>(promise: Promise<T>, index: string, message: string) {
  try {
    return await promise;
  } catch (err) {
    if (isUniqueViolation(err, index)) throw new ConflictError(message, 'DUPLICATE_NAME');
    throw err;
  }
}

async function findYear(db: Db | Tx, userId: string, id: string) {
  const [year] = await db
    .select()
    .from(academicYears)
    .where(and(eq(academicYears.id, id), eq(academicYears.userId, userId)))
    .limit(1);
  if (!year) throw new NotFoundError();
  return year;
}

async function findSemester(db: Db | Tx, userId: string, id: string) {
  const [semester] = await db
    .select()
    .from(semesters)
    .where(and(eq(semesters.id, id), eq(semesters.userId, userId)))
    .limit(1);
  if (!semester) throw new NotFoundError();
  return semester;
}

/** Le semestre courant appartient à l'année courante (BR-015) : sinon il cesse d'être courant. */
async function clearForeignCurrentSemester(tx: Tx, userId: string, currentYearId: string) {
  await tx
    .update(semesters)
    .set({ isCurrent: false })
    .where(
      and(
        eq(semesters.userId, userId),
        eq(semesters.isCurrent, true),
        ne(semesters.academicYearId, currentYearId),
      ),
    );
}

// --- Années ---

export async function createAcademicYear(
  userId: string,
  input: z.output<typeof createAcademicYearSchema>,
) {
  const db = getDb();
  return rethrowDuplicate(
    db.transaction(async (tx) => {
      if (input.isCurrent) {
        await tx
          .update(academicYears)
          .set({ isCurrent: false })
          .where(and(eq(academicYears.userId, userId), eq(academicYears.isCurrent, true)));
      }
      const [year] = await tx
        .insert(academicYears)
        .values({ userId, ...input })
        .returning({ id: academicYears.id });
      if (input.isCurrent && year) await clearForeignCurrentSemester(tx, userId, year.id);
      return { id: year!.id };
    }),
    'academic_years_label_unique_idx',
    DUPLICATE.year,
  );
}

export async function updateAcademicYear(
  userId: string,
  input: z.output<typeof updateAcademicYearSchema>,
) {
  const db = getDb();
  const year = await findYear(db, userId, input.id);
  const next = {
    label: input.label ?? year.label,
    startDate: input.startDate ?? year.startDate,
    endDate: input.endDate ?? year.endDate,
  };
  const issue = periodIssue(next.startDate, next.endDate, MAX_YEAR_MONTHS);
  if (issue) throw periodError(issue);

  const children = await db
    .select({ startDate: semesters.startDate, endDate: semesters.endDate })
    .from(semesters)
    .where(and(eq(semesters.academicYearId, year.id), eq(semesters.userId, userId)));
  if (children.some((s) => !isWithin(s, next))) {
    throw new UnprocessableError(
      'Les semestres existants doivent rester compris dans les dates de l’année.',
      'DATE_OUT_OF_RANGE',
    );
  }
  await rethrowDuplicate(
    db
      .update(academicYears)
      .set(next)
      .where(and(eq(academicYears.id, year.id), eq(academicYears.userId, userId))),
    'academic_years_label_unique_idx',
    DUPLICATE.year,
  );
  return { id: year.id };
}

export async function setCurrentAcademicYear(userId: string, id: string) {
  const db = getDb();
  await findYear(db, userId, id);
  await db.transaction(async (tx) => {
    await tx
      .update(academicYears)
      .set({ isCurrent: false })
      .where(and(eq(academicYears.userId, userId), eq(academicYears.isCurrent, true)));
    await tx
      .update(academicYears)
      .set({ isCurrent: true })
      .where(and(eq(academicYears.id, id), eq(academicYears.userId, userId)));
    await clearForeignCurrentSemester(tx, userId, id);
  });
  return { id };
}

export async function deleteAcademicYear(userId: string, id: string, confirmationName: string) {
  const db = getDb();
  const year = await findYear(db, userId, id);
  if (year.isCurrent) {
    throw new ConflictError('Désignez d’abord une autre année courante.', 'CURRENT_ENTITY_DELETE');
  }
  if (!confirmationMatches(year.label, confirmationName)) {
    throw new ValidationError('Saisissez le libellé exact pour confirmer.', {
      confirmationName: ['Le libellé saisi ne correspond pas.'],
    });
  }
  await db
    .delete(academicYears)
    .where(and(eq(academicYears.id, id), eq(academicYears.userId, userId)));
  return { id };
}

// --- Semestres ---

function assertInYear(
  period: { startDate: string; endDate: string },
  year: { label: string; startDate: string; endDate: string },
) {
  if (!isWithin(period, year)) {
    throw new UnprocessableError(
      `Les dates du semestre doivent être comprises dans l'année ${year.label}.`,
      'DATE_OUT_OF_RANGE',
    );
  }
}

function assertCurrentYear(year: { isCurrent: boolean }) {
  if (!year.isCurrent) {
    throw new UnprocessableError(
      'Le semestre courant doit appartenir à l’année courante.',
      'NOT_IN_CURRENT_YEAR',
    );
  }
}

export async function createSemester(userId: string, input: z.output<typeof createSemesterSchema>) {
  const db = getDb();
  const year = await findYear(db, userId, input.academicYearId);
  assertInYear(input, year);
  if (input.isCurrent) assertCurrentYear(year);

  return rethrowDuplicate(
    db.transaction(async (tx) => {
      if (input.isCurrent) {
        await tx
          .update(semesters)
          .set({ isCurrent: false })
          .where(and(eq(semesters.userId, userId), eq(semesters.isCurrent, true)));
      }
      const [semester] = await tx
        .insert(semesters)
        .values({ userId, ...input })
        .returning({ id: semesters.id });
      return { id: semester!.id };
    }),
    'semesters_name_unique_idx',
    DUPLICATE.semester,
  );
}

export async function updateSemester(userId: string, input: z.output<typeof updateSemesterSchema>) {
  const db = getDb();
  const semester = await findSemester(db, userId, input.id);
  const year = await findYear(db, userId, semester.academicYearId);
  const next = {
    name: input.name ?? semester.name,
    orderIndex: input.orderIndex ?? semester.orderIndex,
    startDate: input.startDate ?? semester.startDate,
    endDate: input.endDate ?? semester.endDate,
  };
  const issue = periodIssue(next.startDate, next.endDate);
  if (issue) throw periodError(issue);
  assertInYear(next, year);

  await rethrowDuplicate(
    db
      .update(semesters)
      .set(next)
      .where(and(eq(semesters.id, semester.id), eq(semesters.userId, userId))),
    'semesters_name_unique_idx',
    DUPLICATE.semester,
  );
  return { id: semester.id };
}

export async function setCurrentSemester(userId: string, id: string) {
  const db = getDb();
  const semester = await findSemester(db, userId, id);
  assertCurrentYear(await findYear(db, userId, semester.academicYearId));
  await db.transaction(async (tx) => {
    await tx
      .update(semesters)
      .set({ isCurrent: false })
      .where(and(eq(semesters.userId, userId), eq(semesters.isCurrent, true)));
    await tx
      .update(semesters)
      .set({ isCurrent: true })
      .where(and(eq(semesters.id, id), eq(semesters.userId, userId)));
  });
  return { id };
}

export async function deleteSemester(userId: string, id: string, confirmationName: string) {
  const db = getDb();
  const semester = await findSemester(db, userId, id);
  if (semester.isCurrent) {
    throw new ConflictError('Désignez d’abord un autre semestre courant.', 'CURRENT_ENTITY_DELETE');
  }
  if (!confirmationMatches(semester.name, confirmationName)) {
    throw new ValidationError('Saisissez le nom exact pour confirmer.', {
      confirmationName: ['Le nom saisi ne correspond pas.'],
    });
  }
  await db.delete(semesters).where(and(eq(semesters.id, id), eq(semesters.userId, userId)));
  return { id };
}

// --- Matières ---

export async function createSubject(userId: string, input: z.output<typeof createSubjectSchema>) {
  const db = getDb();
  await findSemester(db, userId, input.semesterId);
  const [subject] = await rethrowDuplicate(
    db
      .insert(subjects)
      .values({ userId, ...input, credits: String(input.credits) })
      .returning({ id: subjects.id }),
    'subjects_name_unique_idx',
    DUPLICATE.subject,
  );
  return { id: subject!.id };
}

async function findSubject(db: Db | Tx, userId: string, id: string) {
  const [subject] = await db
    .select()
    .from(subjects)
    .where(and(eq(subjects.id, id), eq(subjects.userId, userId)))
    .limit(1);
  if (!subject) throw new NotFoundError();
  return subject;
}

export async function updateSubject(userId: string, input: z.output<typeof updateSubjectSchema>) {
  const db = getDb();
  const subject = await findSubject(db, userId, input.id);
  await rethrowDuplicate(
    db
      .update(subjects)
      .set({
        name: input.name ?? subject.name,
        code: input.code ?? null,
        professorName: input.professorName ?? null,
        credits: input.credits === undefined ? subject.credits : String(input.credits),
        colorHex: input.colorHex ?? subject.colorHex,
        targetMasteryPct: input.targetMasteryPct ?? subject.targetMasteryPct,
      })
      .where(and(eq(subjects.id, subject.id), eq(subjects.userId, userId))),
    'subjects_name_unique_idx',
    DUPLICATE.subject,
  );
  return { id: subject.id };
}

/** Cascade de DATABASE_SCHEMA §4 ; les documents sont détachés par `SET NULL` (BR-019). */
export async function deleteSubject(userId: string, id: string, confirmationName: string) {
  const db = getDb();
  const subject = await findSubject(db, userId, id);
  if (!confirmationMatches(subject.name, confirmationName)) {
    throw new ValidationError('Saisissez le nom exact pour confirmer.', {
      confirmationName: ['Le nom saisi ne correspond pas.'],
    });
  }
  await db.delete(subjects).where(and(eq(subjects.id, id), eq(subjects.userId, userId)));
  return { id, semesterId: subject.semesterId };
}

// --- Chapitres ---

async function findChapter(db: Db | Tx, userId: string, id: string) {
  const [chapter] = await db
    .select()
    .from(chapters)
    .where(and(eq(chapters.id, id), eq(chapters.userId, userId)))
    .limit(1);
  if (!chapter) throw new NotFoundError();
  return chapter;
}

async function semesterOfSubject(db: Db | Tx, userId: string, subjectId: string) {
  const [row] = await db
    .select({ startDate: semesters.startDate, endDate: semesters.endDate })
    .from(subjects)
    .innerJoin(semesters, eq(semesters.id, subjects.semesterId))
    .where(and(eq(subjects.id, subjectId), eq(subjects.userId, userId)))
    .limit(1);
  if (!row) throw new NotFoundError();
  return row;
}

/** Réécrit `order_index` 1..n dans l'ordre donné (BR-017). */
async function writeChapterOrder(tx: Tx, userId: string, orderedIds: readonly string[]) {
  for (const [i, id] of orderedIds.entries()) {
    await tx
      .update(chapters)
      .set({ orderIndex: i + 1 })
      .where(and(eq(chapters.id, id), eq(chapters.userId, userId)));
  }
}

async function siblingChapterIds(db: Db | Tx, userId: string, subjectId: string) {
  const rows = await db
    .select({ id: chapters.id })
    .from(chapters)
    .where(and(eq(chapters.subjectId, subjectId), eq(chapters.userId, userId)))
    .orderBy(asc(chapters.orderIndex), asc(chapters.createdAt));
  return rows.map((r) => r.id);
}

export type ChapterResult = { id: string; warnings: DateWarning[] };

/** Crée le chapitre en fin de liste et initialise sa progression à 0 % (FR-ACAD-005). */
export async function createChapter(
  userId: string,
  input: z.output<typeof createChapterSchema>,
): Promise<ChapterResult> {
  const db = getDb();
  const semester = await semesterOfSubject(db, userId, input.subjectId);
  const id = await rethrowDuplicate(
    db.transaction(async (tx) => {
      const [last] = await tx
        .select({ max: max(chapters.orderIndex) })
        .from(chapters)
        .where(and(eq(chapters.subjectId, input.subjectId), eq(chapters.userId, userId)));
      const [chapter] = await tx
        .insert(chapters)
        .values({
          userId,
          subjectId: input.subjectId,
          title: input.title,
          description: input.description ?? null,
          difficulty: input.difficulty,
          targetDate: input.targetDate ?? null,
          orderIndex: (last?.max ?? 0) + 1,
        })
        .returning({ id: chapters.id });
      await initChapterProgress(tx, userId, chapter!.id);
      return chapter!.id;
    }),
    'chapters_title_unique_idx',
    DUPLICATE.chapter,
  );
  const warning = semesterDateWarning(input.targetDate, semester);
  return { id, warnings: warning ? [warning] : [] };
}

/** Remplace les champs modifiables (formulaire complet) ; champ vide = effacé. */
export async function updateChapter(
  userId: string,
  input: z.output<typeof updateChapterSchema>,
): Promise<ChapterResult> {
  const db = getDb();
  const chapter = await findChapter(db, userId, input.id);
  const semester = await semesterOfSubject(db, userId, chapter.subjectId);
  await rethrowDuplicate(
    db
      .update(chapters)
      .set({
        title: input.title,
        description: input.description ?? null,
        difficulty: input.difficulty,
        targetDate: input.targetDate ?? null,
      })
      .where(and(eq(chapters.id, chapter.id), eq(chapters.userId, userId))),
    'chapters_title_unique_idx',
    DUPLICATE.chapter,
  );
  const warning = semesterDateWarning(input.targetDate, semester);
  return { id: chapter.id, warnings: warning ? [warning] : [] };
}

/** Supprime le chapitre (cascade, documents détachés) et garde la fratrie contiguë. */
export async function deleteChapter(userId: string, id: string) {
  const db = getDb();
  const chapter = await findChapter(db, userId, id);
  await db.transaction(async (tx) => {
    await tx.delete(chapters).where(and(eq(chapters.id, id), eq(chapters.userId, userId)));
    await writeChapterOrder(tx, userId, await siblingChapterIds(tx, userId, chapter.subjectId));
  });
  return { id, subjectId: chapter.subjectId };
}

/** `reorderChapters` : la liste doit contenir exactement les chapitres de la matière (BR-017). */
export async function reorderChapters(
  userId: string,
  input: z.output<typeof reorderChaptersSchema>,
) {
  const db = getDb();
  await findSubject(db, userId, input.subjectId);
  await db.transaction(async (tx) => {
    const current = await siblingChapterIds(tx, userId, input.subjectId);
    if (!isSameIdSet(current, input.orderedIds)) {
      throw new ConflictError(
        'La liste des chapitres a changé entre-temps. Rechargez la page.',
        'STALE_ORDER',
      );
    }
    await writeChapterOrder(tx, userId, input.orderedIds);
  });
  return { subjectId: input.subjectId };
}

// --- Leçons ---

async function findLesson(db: Db | Tx, userId: string, id: string) {
  const [lesson] = await db
    .select()
    .from(lessons)
    .where(and(eq(lessons.id, id), eq(lessons.userId, userId)))
    .limit(1);
  if (!lesson) throw new NotFoundError();
  return lesson;
}

async function siblingLessonIds(db: Db | Tx, userId: string, chapterId: string) {
  const rows = await db
    .select({ id: lessons.id })
    .from(lessons)
    .where(and(eq(lessons.chapterId, chapterId), eq(lessons.userId, userId)))
    .orderBy(asc(lessons.orderIndex), asc(lessons.createdAt));
  return rows.map((r) => r.id);
}

async function writeLessonOrder(tx: Tx, userId: string, orderedIds: readonly string[]) {
  for (const [i, id] of orderedIds.entries()) {
    await tx
      .update(lessons)
      .set({ orderIndex: i + 1 })
      .where(and(eq(lessons.id, id), eq(lessons.userId, userId)));
  }
}

async function nextLessonIndex(tx: Tx, userId: string, chapterId: string) {
  const [last] = await tx
    .select({ max: max(lessons.orderIndex) })
    .from(lessons)
    .where(and(eq(lessons.chapterId, chapterId), eq(lessons.userId, userId)));
  return (last?.max ?? 0) + 1;
}

export type LessonResult = { id: string; chapterId: string; warnings: DateWarning[] };

/**
 * `upsertLesson` : création en fin de chapitre, ou modification ; un `chapterId` différent
 * déplace la leçon en fin de chapitre cible, uniquement dans la même matière (BR-013).
 */
export async function upsertLesson(
  userId: string,
  input: z.output<typeof upsertLessonSchema>,
): Promise<LessonResult> {
  const db = getDb();
  const target = await findChapter(db, userId, input.chapterId);
  const semester = await semesterOfSubject(db, userId, target.subjectId);
  const fields = {
    title: input.title,
    lessonType: input.lessonType,
    scheduledDate: input.scheduledDate ?? null,
  };

  let id: string;
  let previousChapterId: string | null = null;
  if (input.id) {
    const lesson = await findLesson(db, userId, input.id);
    id = lesson.id;
    if (lesson.chapterId !== target.id) {
      const source = await findChapter(db, userId, lesson.chapterId);
      if (source.subjectId !== target.subjectId) {
        throw new UnprocessableError(
          'Une leçon ne peut être déplacée que vers un chapitre de la même matière.',
          'MOVE_OUTSIDE_SUBJECT',
        );
      }
      previousChapterId = source.id;
    }
    await db.transaction(async (tx) => {
      await tx
        .update(lessons)
        .set(
          previousChapterId
            ? {
                ...fields,
                chapterId: target.id,
                orderIndex: await nextLessonIndex(tx, userId, target.id),
              }
            : fields,
        )
        .where(and(eq(lessons.id, id), eq(lessons.userId, userId)));
      if (previousChapterId) {
        await writeLessonOrder(tx, userId, await siblingLessonIds(tx, userId, previousChapterId));
      }
    });
  } else {
    id = await db.transaction(async (tx) => {
      const [lesson] = await tx
        .insert(lessons)
        .values({
          userId,
          chapterId: target.id,
          ...fields,
          orderIndex: await nextLessonIndex(tx, userId, target.id),
        })
        .returning({ id: lessons.id });
      return lesson!.id;
    });
  }

  // Le nombre de leçons change l'état « Lu » du chapitre (M06 §4.3, règle 4).
  await recomputeChapterProgress(userId, target.id);
  if (previousChapterId) await recomputeChapterProgress(userId, previousChapterId);

  const warning = semesterDateWarning(input.scheduledDate, semester);
  return { id, chapterId: target.id, warnings: warning ? [warning] : [] };
}

/** Marquer comme lue / non lue par action explicite (FR-ACAD-008, BR-087). */
export async function setLessonRead(userId: string, id: string, isRead: boolean) {
  const db = getDb();
  const lesson = await findLesson(db, userId, id);
  await db
    .update(lessons)
    .set({ isRead })
    .where(and(eq(lessons.id, id), eq(lessons.userId, userId)));
  const progress = isRead
    ? await recordChapterStudy(userId, lesson.chapterId)
    : await recomputeChapterProgress(userId, lesson.chapterId);
  return { id, chapterId: lesson.chapterId, ...progress };
}

/** Notes et documents liés sont détachés (`lesson_id = NULL`, DATABASE_SCHEMA §4). */
export async function deleteLesson(userId: string, id: string) {
  const db = getDb();
  const lesson = await findLesson(db, userId, id);
  await db.transaction(async (tx) => {
    await tx.delete(lessons).where(and(eq(lessons.id, id), eq(lessons.userId, userId)));
    await writeLessonOrder(tx, userId, await siblingLessonIds(tx, userId, lesson.chapterId));
  });
  await recomputeChapterProgress(userId, lesson.chapterId);
  return { id, chapterId: lesson.chapterId };
}

export async function reorderLessons(userId: string, input: z.output<typeof reorderLessonsSchema>) {
  const db = getDb();
  await findChapter(db, userId, input.chapterId);
  await db.transaction(async (tx) => {
    const current = await siblingLessonIds(tx, userId, input.chapterId);
    if (!isSameIdSet(current, input.orderedIds)) {
      throw new ConflictError(
        'La liste des leçons a changé entre-temps. Rechargez la page.',
        'STALE_ORDER',
      );
    }
    await writeLessonOrder(tx, userId, input.orderedIds);
  });
  return { chapterId: input.chapterId };
}

// --- Notes ---

async function findNote(db: Db | Tx, userId: string, id: string) {
  const [note] = await db
    .select({ id: notes.id, chapterId: notes.chapterId })
    .from(notes)
    .where(and(eq(notes.id, id), eq(notes.userId, userId)))
    .limit(1);
  if (!note) throw new NotFoundError();
  return note;
}

/**
 * `saveNote` : création ou sauvegarde (autosave). La progression n'est recalculée qu'à la
 * création — une note est une activité (M06 §3) ; sa date de mise à jour est lue au recalcul
 * suivant pour l'inactivité. Concurrence entre onglets : le dernier enregistrement gagne (H-09).
 */
export async function saveNote(userId: string, input: z.output<typeof saveNoteSchema>) {
  const db = getDb();
  await findChapter(db, userId, input.chapterId);
  if (input.lessonId) {
    const lesson = await findLesson(db, userId, input.lessonId);
    if (lesson.chapterId !== input.chapterId) {
      throw new UnprocessableError(
        'La leçon choisie n’appartient pas à ce chapitre.',
        'LESSON_OUTSIDE_CHAPTER',
      );
    }
  }
  const fields = {
    chapterId: input.chapterId,
    lessonId: input.lessonId ?? null,
    title: input.title,
    contentJson: input.contentJson,
    contentMarkdown: input.contentMarkdown,
  };

  if (input.id) {
    const note = await findNote(db, userId, input.id);
    const [saved] = await db
      .update(notes)
      .set(fields)
      .where(and(eq(notes.id, note.id), eq(notes.userId, userId)))
      .returning({ updatedAt: notes.updatedAt });
    if (note.chapterId !== input.chapterId) {
      await recomputeChapterProgress(userId, note.chapterId);
      await recomputeChapterProgress(userId, input.chapterId);
    }
    return { id: note.id, updatedAt: saved!.updatedAt.toISOString() };
  }

  const [created] = await db
    .insert(notes)
    .values({ userId, ...fields })
    .returning({ id: notes.id, updatedAt: notes.updatedAt });
  await recomputeChapterProgress(userId, input.chapterId);
  return { id: created!.id, updatedAt: created!.updatedAt.toISOString() };
}

export async function deleteNote(userId: string, id: string) {
  const db = getDb();
  const note = await findNote(db, userId, id);
  await db.delete(notes).where(and(eq(notes.id, id), eq(notes.userId, userId)));
  await recomputeChapterProgress(userId, note.chapterId);
  return { id, chapterId: note.chapterId };
}

// --- Impact de suppression (BR-018, M02 §6) ---

export type DeletionImpact = {
  name: string;
  /** Saisie du nom exact exigée (année, semestre, matière). */
  requiresNameConfirmation: boolean;
  deleted: {
    semesters: number;
    subjects: number;
    chapters: number;
    lessons: number;
    notes: number;
    assessments: number;
    attempts: number;
    flashcards: number;
    scheduleSlots: number;
  };
  detached: { documents: number; notes: number };
};

export async function getDeletionImpact(
  userId: string,
  entity: DeletionEntity,
  id: string,
): Promise<DeletionImpact> {
  const db = getDb();
  const u = sql`${userId}::uuid`;
  const target = sql`${id}::uuid`;

  const nameQuery = {
    academic_year: sql`select label from academic_years where id = ${target} and user_id = ${u}`,
    semester: sql`select name from semesters where id = ${target} and user_id = ${u}`,
    subject: sql`select name from subjects where id = ${target} and user_id = ${u}`,
    chapter: sql`select title from chapters where id = ${target} and user_id = ${u}`,
    lesson: sql`select title from lessons where id = ${target} and user_id = ${u}`,
  }[entity];
  const named = await db.execute<Record<string, string>>(nameQuery);
  const first = named[0];
  if (!first) throw new NotFoundError();
  const name = Object.values(first)[0] ?? '';

  // Périmètres supprimés en cascade (DATABASE_SCHEMA §4). Les compteurs ne citent que les
  // descendants : l'élément supprimé lui-même n'est pas une conséquence (M02 §6).
  const semesterScope = {
    academic_year: sql`select id from semesters where user_id = ${u} and academic_year_id = ${target}`,
    semester: sql`select ${target}`,
    subject: sql`select null::uuid where false`,
    chapter: sql`select null::uuid where false`,
    lesson: sql`select null::uuid where false`,
  }[entity];
  const subjectScope = {
    academic_year: sql`select id from subjects where user_id = ${u} and semester_id in (${semesterScope})`,
    semester: sql`select id from subjects where user_id = ${u} and semester_id = ${target}`,
    subject: sql`select ${target}`,
    chapter: sql`select null::uuid where false`,
    lesson: sql`select null::uuid where false`,
  }[entity];
  const chapterScope =
    entity === 'chapter'
      ? sql`select ${target}`
      : sql`select id from chapters where user_id = ${u} and subject_id in (${subjectScope})`;
  const lessonDetach = entity === 'lesson' ? sql`lesson_id = ${target}` : sql`false`;

  const [row] = await db.execute<Record<string, number>>(sql`
    select
      (select count(*) from semesters where user_id = ${u} and id in (${semesterScope}) and id <> ${target})::int as semesters,
      (select count(*) from subjects where user_id = ${u} and id in (${subjectScope}) and id <> ${target})::int as subjects,
      (select count(*) from chapters where user_id = ${u} and id in (${chapterScope}) and id <> ${target})::int as chapters,
      (select count(*) from lessons where user_id = ${u} and chapter_id in (${chapterScope}))::int as lessons,
      (select count(*) from notes where user_id = ${u} and chapter_id in (${chapterScope}))::int as notes,
      (select count(*) from assessments where user_id = ${u} and chapter_id in (${chapterScope}))::int as assessments,
      (select count(*) from assessment_attempts where user_id = ${u} and chapter_id in (${chapterScope}))::int as attempts,
      (select count(*) from flashcards where user_id = ${u} and chapter_id in (${chapterScope}))::int as flashcards,
      (select count(*) from schedule_slots where user_id = ${u} and subject_id in (${subjectScope}))::int as schedule_slots,
      (select count(*) from documents where user_id = ${u}
        and (subject_id in (${subjectScope}) or chapter_id in (${chapterScope}) or ${lessonDetach}))::int as documents_detached,
      (select count(*) from notes where user_id = ${u} and ${lessonDetach})::int as notes_detached
  `);
  const c = (key: string) => Number(row?.[key] ?? 0);

  return {
    name,
    requiresNameConfirmation:
      entity === 'academic_year' || entity === 'semester' || entity === 'subject',
    deleted: {
      semesters: c('semesters'),
      subjects: c('subjects'),
      chapters: c('chapters'),
      lessons: c('lessons'),
      notes: c('notes'),
      assessments: c('assessments'),
      attempts: c('attempts'),
      flashcards: c('flashcards'),
      scheduleSlots: c('schedule_slots'),
    },
    detached: { documents: c('documents_detached'), notes: c('notes_detached') },
  };
}
