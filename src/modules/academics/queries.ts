import 'server-only';
import { and, asc, count, desc, eq, sql } from 'drizzle-orm';
import { getDb } from '@/db';
import { academicYears, chapters, progressRecords, semesters, subjects } from '@/db/schema';
import { subjectMastery } from '@/modules/progress';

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
