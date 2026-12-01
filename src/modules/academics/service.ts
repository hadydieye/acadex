import 'server-only';
import { and, eq, ne, sql } from 'drizzle-orm';
import { getDb, type Db } from '@/db';
import { academicYears, semesters, subjects } from '@/db/schema';
import { isUniqueViolation } from '@/lib/db-errors';
import { ConflictError, NotFoundError, UnprocessableError, ValidationError } from '@/lib/errors';
import { confirmationMatches, isWithin, MAX_YEAR_MONTHS, periodIssue } from './rules';
import {
  PERIOD_MESSAGES,
  type createAcademicYearSchema,
  type createSemesterSchema,
  type createSubjectSchema,
  type DeletionEntity,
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

  // Périmètres supprimés en cascade (DATABASE_SCHEMA §4).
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
      (select count(*) from semesters where user_id = ${u} and id in (${semesterScope}))::int as semesters,
      (select count(*) from subjects where user_id = ${u} and id in (${subjectScope}))::int as subjects,
      (select count(*) from chapters where user_id = ${u} and id in (${chapterScope}))::int as chapters,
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
