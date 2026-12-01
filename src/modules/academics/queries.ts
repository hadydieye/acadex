import 'server-only';
import { and, asc, count, desc, eq, sql } from 'drizzle-orm';
import { getDb } from '@/db';
import {
  academicYears,
  chapters,
  lessons,
  notes,
  progressRecords,
  semesters,
  subjects,
} from '@/db/schema';
import { CHAPTER_STATUS_META, subjectMastery, type ChapterStatus } from '@/modules/progress';

/** Lectures du module academics pour les React Server Components (API_SPECIFICATION §1). */

export type SemesterRow = {
  id: string;
  academicYearId: string;
  name: string;
  orderIndex: number;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
};

export type YearWithSemesters = {
  id: string;
  label: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  semesters: SemesterRow[];
};

/** SCR-ACAD-02 : années (récentes d'abord) et leurs semestres ordonnés. */
export async function listAcademicYears(userId: string): Promise<YearWithSemesters[]> {
  const db = getDb();
  const [years, sems] = await Promise.all([
    db
      .select({
        id: academicYears.id,
        label: academicYears.label,
        startDate: academicYears.startDate,
        endDate: academicYears.endDate,
        isCurrent: academicYears.isCurrent,
      })
      .from(academicYears)
      .where(eq(academicYears.userId, userId))
      .orderBy(desc(academicYears.startDate)),
    db
      .select({
        id: semesters.id,
        academicYearId: semesters.academicYearId,
        name: semesters.name,
        orderIndex: semesters.orderIndex,
        startDate: semesters.startDate,
        endDate: semesters.endDate,
        isCurrent: semesters.isCurrent,
      })
      .from(semesters)
      .where(eq(semesters.userId, userId))
      .orderBy(asc(semesters.orderIndex), asc(semesters.startDate)),
  ]);
  return years.map((y) => ({ ...y, semesters: sems.filter((s) => s.academicYearId === y.id) }));
}

export type SubjectCard = {
  id: string;
  name: string;
  code: string | null;
  credits: number;
  colorHex: string;
  targetMasteryPct: number;
  chaptersCount: number;
  /** `null` sans chapitre (affiché « — », M06 §4.5). */
  masteryPct: number | null;
};

/** Grille des matières d'un semestre (SCR-ACAD-01, FR-ACAD-012). */
export async function listSubjectCards(userId: string, semesterId: string): Promise<SubjectCard[]> {
  const db = getDb();
  const [rows, masteries] = await Promise.all([
    db
      .select({
        id: subjects.id,
        name: subjects.name,
        code: subjects.code,
        credits: subjects.credits,
        colorHex: subjects.colorHex,
        targetMasteryPct: subjects.targetMasteryPct,
        chaptersCount: count(chapters.id),
      })
      .from(subjects)
      .leftJoin(chapters, eq(chapters.subjectId, subjects.id))
      .where(and(eq(subjects.userId, userId), eq(subjects.semesterId, semesterId)))
      .groupBy(subjects.id)
      .orderBy(sql`lower(${subjects.name})`),
    db
      .select({ subjectId: chapters.subjectId, mastery: progressRecords.computedMasteryPct })
      .from(chapters)
      .innerJoin(subjects, eq(subjects.id, chapters.subjectId))
      .leftJoin(progressRecords, eq(progressRecords.chapterId, chapters.id))
      .where(and(eq(chapters.userId, userId), eq(subjects.semesterId, semesterId))),
  ]);
  return rows.map((r) => ({
    ...r,
    credits: Number(r.credits),
    masteryPct: subjectMastery(
      masteries.filter((m) => m.subjectId === r.id).map((m) => Number(m.mastery ?? 0)),
    ),
  }));
}

export type AcademicContext = {
  currentYear: { id: string; label: string; startDate: string; endDate: string } | null;
  currentSemester: {
    id: string;
    name: string;
    startDate: string;
    endDate: string;
    academicYearId: string;
  } | null;
  subjectsInCurrentSemester: number;
};

/** Contexte courant : sert à l'assistant P03 (étape de reprise) et à l'en-tête du cursus. */
export async function getAcademicContext(userId: string): Promise<AcademicContext> {
  const db = getDb();
  const [[currentYear], [currentSemester]] = await Promise.all([
    db
      .select({
        id: academicYears.id,
        label: academicYears.label,
        startDate: academicYears.startDate,
        endDate: academicYears.endDate,
      })
      .from(academicYears)
      .where(and(eq(academicYears.userId, userId), eq(academicYears.isCurrent, true)))
      .limit(1),
    db
      .select({
        id: semesters.id,
        name: semesters.name,
        startDate: semesters.startDate,
        endDate: semesters.endDate,
        academicYearId: semesters.academicYearId,
      })
      .from(semesters)
      .where(and(eq(semesters.userId, userId), eq(semesters.isCurrent, true)))
      .limit(1),
  ]);
  let subjectsInCurrentSemester = 0;
  if (currentSemester) {
    const [row] = await db
      .select({ n: count() })
      .from(subjects)
      .where(and(eq(subjects.userId, userId), eq(subjects.semesterId, currentSemester.id)));
    subjectsInCurrentSemester = row?.n ?? 0;
  }
  return {
    currentYear: currentYear ?? null,
    currentSemester: currentSemester ?? null,
    subjectsInCurrentSemester,
  };
}

export type ChapterRow = {
  id: string;
  title: string;
  description: string | null;
  orderIndex: number;
  difficulty: number;
  targetDate: string | null;
  status: ChapterStatus;
  statusLabel: string;
  statusTone: (typeof CHAPTER_STATUS_META)[ChapterStatus]['tone'];
  masteryPct: number;
  lessonsRead: number;
  lessonsTotal: number;
  documentsCount: number;
};

export type SubjectDetail = {
  id: string;
  name: string;
  code: string | null;
  professorName: string | null;
  credits: number;
  colorHex: string;
  targetMasteryPct: number;
  masteryPct: number | null;
  semester: { id: string; name: string; startDate: string; endDate: string };
  chapters: ChapterRow[];
};

/** SCR-ACAD-03 : en-tête de la matière et chapitres ordonnés avec statut et maîtrise. */
export async function getSubjectDetail(
  userId: string,
  subjectId: string,
): Promise<SubjectDetail | null> {
  const db = getDb();
  const [subject] = await db
    .select({
      id: subjects.id,
      name: subjects.name,
      code: subjects.code,
      professorName: subjects.professorName,
      credits: subjects.credits,
      colorHex: subjects.colorHex,
      targetMasteryPct: subjects.targetMasteryPct,
      semesterId: semesters.id,
      semesterName: semesters.name,
      semesterStart: semesters.startDate,
      semesterEnd: semesters.endDate,
    })
    .from(subjects)
    .innerJoin(semesters, eq(semesters.id, subjects.semesterId))
    .where(and(eq(subjects.id, subjectId), eq(subjects.userId, userId)))
    .limit(1);
  if (!subject) return null;

  const rows = await db
    .select({
      id: chapters.id,
      title: chapters.title,
      description: chapters.description,
      orderIndex: chapters.orderIndex,
      difficulty: chapters.difficulty,
      targetDate: chapters.targetDate,
      status: chapters.status,
      mastery: progressRecords.computedMasteryPct,
      lessonsTotal:
        sql<number>`(select count(*) from lessons l where l.chapter_id = ${chapters.id})`.mapWith(
          Number,
        ),
      lessonsRead:
        sql<number>`(select count(*) from lessons l where l.chapter_id = ${chapters.id} and l.is_read)`.mapWith(
          Number,
        ),
      documentsCount:
        sql<number>`(select count(*) from documents d where d.chapter_id = ${chapters.id})`.mapWith(
          Number,
        ),
    })
    .from(chapters)
    .leftJoin(progressRecords, eq(progressRecords.chapterId, chapters.id))
    .where(and(eq(chapters.subjectId, subjectId), eq(chapters.userId, userId)))
    .orderBy(asc(chapters.orderIndex), asc(chapters.createdAt));

  const chapterRows: ChapterRow[] = rows.map(({ mastery, ...r }) => ({
    ...r,
    masteryPct: Number(mastery ?? 0),
    statusLabel: CHAPTER_STATUS_META[r.status].label,
    statusTone: CHAPTER_STATUS_META[r.status].tone,
  }));

  return {
    id: subject.id,
    name: subject.name,
    code: subject.code,
    professorName: subject.professorName,
    credits: Number(subject.credits),
    colorHex: subject.colorHex,
    targetMasteryPct: subject.targetMasteryPct,
    masteryPct: subjectMastery(chapterRows.map((c) => c.masteryPct)),
    semester: {
      id: subject.semesterId,
      name: subject.semesterName,
      startDate: subject.semesterStart,
      endDate: subject.semesterEnd,
    },
    chapters: chapterRows,
  };
}

export type LessonRow = {
  id: string;
  title: string;
  lessonType: (typeof lessons.$inferSelect)['lessonType'];
  scheduledDate: string | null;
  isRead: boolean;
  notesCount: number;
};

export type ChapterDetail = {
  id: string;
  title: string;
  description: string | null;
  difficulty: number;
  targetDate: string | null;
  status: ChapterStatus;
  statusLabel: string;
  statusTone: (typeof CHAPTER_STATUS_META)[ChapterStatus]['tone'];
  masteryPct: number;
  hasPracticalValidation: boolean;
  selfRatingPct: number;
  statusOverride: 'in_progress' | 'read' | 'to_review' | null;
  subject: { id: string; name: string; colorHex: string };
  semester: { startDate: string; endDate: string };
  /** Chapitres de la même matière : cibles possibles d'un déplacement de leçon (BR-013). */
  siblings: Array<{ id: string; title: string }>;
  lessons: LessonRow[];
};

/** SCR-ACAD-04 : chapitre, progression et leçons ordonnées. */
export async function getChapterDetail(
  userId: string,
  chapterId: string,
): Promise<ChapterDetail | null> {
  const db = getDb();
  const [row] = await db
    .select({
      id: chapters.id,
      title: chapters.title,
      description: chapters.description,
      difficulty: chapters.difficulty,
      targetDate: chapters.targetDate,
      status: chapters.status,
      mastery: progressRecords.computedMasteryPct,
      practical: progressRecords.hasPracticalValidation,
      selfRating: progressRecords.selfRatingPct,
      statusOverride: chapters.statusOverride,
      subjectId: subjects.id,
      subjectName: subjects.name,
      colorHex: subjects.colorHex,
      semesterStart: semesters.startDate,
      semesterEnd: semesters.endDate,
    })
    .from(chapters)
    .innerJoin(subjects, eq(subjects.id, chapters.subjectId))
    .innerJoin(semesters, eq(semesters.id, subjects.semesterId))
    .leftJoin(progressRecords, eq(progressRecords.chapterId, chapters.id))
    .where(and(eq(chapters.id, chapterId), eq(chapters.userId, userId)))
    .limit(1);
  if (!row) return null;

  const [lessonRows, siblings] = await Promise.all([
    db
      .select({
        id: lessons.id,
        title: lessons.title,
        lessonType: lessons.lessonType,
        scheduledDate: lessons.scheduledDate,
        isRead: lessons.isRead,
        notesCount:
          sql<number>`(select count(*) from notes n where n.lesson_id = ${lessons.id})`.mapWith(
            Number,
          ),
      })
      .from(lessons)
      .where(and(eq(lessons.chapterId, chapterId), eq(lessons.userId, userId)))
      .orderBy(asc(lessons.orderIndex), asc(lessons.createdAt)),
    db
      .select({ id: chapters.id, title: chapters.title })
      .from(chapters)
      .where(and(eq(chapters.subjectId, row.subjectId), eq(chapters.userId, userId)))
      .orderBy(asc(chapters.orderIndex)),
  ]);

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    difficulty: row.difficulty,
    targetDate: row.targetDate,
    status: row.status,
    statusLabel: CHAPTER_STATUS_META[row.status].label,
    statusTone: CHAPTER_STATUS_META[row.status].tone,
    masteryPct: Number(row.mastery ?? 0),
    hasPracticalValidation: row.practical ?? false,
    selfRatingPct: row.selfRating ?? 0,
    statusOverride: row.statusOverride,
    subject: { id: row.subjectId, name: row.subjectName, colorHex: row.colorHex },
    semester: { startDate: row.semesterStart, endDate: row.semesterEnd },
    siblings,
    lessons: lessonRows,
  };
}

export type NoteSummary = {
  id: string;
  title: string;
  lessonId: string | null;
  lessonTitle: string | null;
  updatedAt: Date;
};

/** Notes d'un chapitre (SCR-ACAD-04), éventuellement limitées à une leçon (SCR-ACAD-05). */
export async function listNotes(
  userId: string,
  scope: { chapterId: string; lessonId?: string },
): Promise<NoteSummary[]> {
  return getDb()
    .select({
      id: notes.id,
      title: notes.title,
      lessonId: notes.lessonId,
      lessonTitle: lessons.title,
      updatedAt: notes.updatedAt,
    })
    .from(notes)
    .leftJoin(lessons, eq(lessons.id, notes.lessonId))
    .where(
      and(
        eq(notes.userId, userId),
        eq(notes.chapterId, scope.chapterId),
        scope.lessonId ? eq(notes.lessonId, scope.lessonId) : undefined,
      ),
    )
    .orderBy(desc(notes.updatedAt));
}

export type NoteDetail = {
  id: string;
  title: string;
  contentJson: Record<string, unknown>;
  updatedAt: string;
  chapter: { id: string; title: string };
  subject: { id: string; name: string };
  lesson: { id: string; title: string } | null;
};

/** Note ouverte dans l'éditeur (SCR-ACAD-05). */
export async function getNote(userId: string, noteId: string): Promise<NoteDetail | null> {
  const [row] = await getDb()
    .select({
      id: notes.id,
      title: notes.title,
      contentJson: notes.contentJson,
      updatedAt: notes.updatedAt,
      chapterId: chapters.id,
      chapterTitle: chapters.title,
      subjectId: subjects.id,
      subjectName: subjects.name,
      lessonId: lessons.id,
      lessonTitle: lessons.title,
    })
    .from(notes)
    .innerJoin(chapters, eq(chapters.id, notes.chapterId))
    .innerJoin(subjects, eq(subjects.id, chapters.subjectId))
    .leftJoin(lessons, eq(lessons.id, notes.lessonId))
    .where(and(eq(notes.id, noteId), eq(notes.userId, userId)))
    .limit(1);
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    contentJson: row.contentJson,
    updatedAt: row.updatedAt.toISOString(),
    chapter: { id: row.chapterId, title: row.chapterTitle },
    subject: { id: row.subjectId, name: row.subjectName },
    lesson: row.lessonId && row.lessonTitle ? { id: row.lessonId, title: row.lessonTitle } : null,
  };
}

export type LessonDetail = LessonRow & {
  chapter: { id: string; title: string };
  subject: { id: string; name: string; colorHex: string };
};

/** SCR-ACAD-05 : métadonnées de la leçon. */
export async function getLessonDetail(
  userId: string,
  lessonId: string,
): Promise<LessonDetail | null> {
  const [row] = await getDb()
    .select({
      id: lessons.id,
      title: lessons.title,
      lessonType: lessons.lessonType,
      scheduledDate: lessons.scheduledDate,
      isRead: lessons.isRead,
      notesCount:
        sql<number>`(select count(*) from notes n where n.lesson_id = ${lessons.id})`.mapWith(
          Number,
        ),
      chapterId: chapters.id,
      chapterTitle: chapters.title,
      subjectId: subjects.id,
      subjectName: subjects.name,
      colorHex: subjects.colorHex,
    })
    .from(lessons)
    .innerJoin(chapters, eq(chapters.id, lessons.chapterId))
    .innerJoin(subjects, eq(subjects.id, chapters.subjectId))
    .where(and(eq(lessons.id, lessonId), eq(lessons.userId, userId)))
    .limit(1);
  if (!row) return null;
  const { chapterId, chapterTitle, subjectId, subjectName, colorHex, ...lesson } = row;
  return {
    ...lesson,
    chapter: { id: chapterId, title: chapterTitle },
    subject: { id: subjectId, name: subjectName, colorHex },
  };
}
