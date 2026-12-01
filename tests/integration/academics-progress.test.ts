import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { firstRow, sql } from './setup';
import { TEST_ACCOUNTS } from '../support/accounts';
import { AppError } from '@/lib/errors';
import { fixedClock } from '@/lib/clock';
import * as academics from '@/modules/academics/service';
import { recomputeChapterProgress, recordChapterStudy } from '@/modules/progress';

// Services academics et progress contre la base locale migrée (`pnpm seed:test`).
// Chaque test repart d'un cursus vide pour le propriétaire de test.

let ownerId = '';
let intruderId = '';

async function expectAppError(promise: Promise<unknown>, code: string, subCode?: string) {
  const err = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(err).toBeInstanceOf(AppError);
  expect((err as AppError).code).toBe(code);
  if (subCode) expect((err as AppError).subCode).toBe(subCode);
}

async function currentYearAndSemester() {
  const year = await academics.createAcademicYear(ownerId, {
    label: '2026-2027',
    startDate: '2026-10-01',
    endDate: '2027-07-31',
    isCurrent: true,
  });
  const s1 = await academics.createSemester(ownerId, {
    academicYearId: year.id,
    name: 'Semestre 1',
    orderIndex: 1,
    startDate: '2026-10-01',
    endDate: '2027-02-15',
    isCurrent: true,
  });
  return { yearId: year.id, s1Id: s1.id };
}

beforeAll(async () => {
  const users = await sql<{ id: string; email: string }[]>`
    select id, email from auth.users where email in (${TEST_ACCOUNTS.owner.email}, ${TEST_ACCOUNTS.intruder.email})`;
  ownerId = users.find((u) => u.email === TEST_ACCOUNTS.owner.email)?.id ?? '';
  intruderId = users.find((u) => u.email === TEST_ACCOUNTS.intruder.email)?.id ?? '';
  expect(ownerId, 'pnpm seed:test doit avoir été exécuté').not.toBe('');
});

beforeEach(async () => {
  await sql`delete from public.academic_years where user_id in (${ownerId}, ${intruderId})`;
});

afterAll(async () => {
  await sql`delete from public.academic_years where user_id in (${ownerId}, ${intruderId})`;
  await sql.end();
});

describe('Années et semestres (M02)', () => {
  it('TC-ACAD-003 — un semestre hors des dates de l’année est refusé', async () => {
    const { yearId } = await currentYearAndSemester();
    await expectAppError(
      academics.createSemester(ownerId, {
        academicYearId: yearId,
        name: 'Semestre 0',
        orderIndex: 1,
        startDate: '2026-09-01',
        endDate: '2027-01-31',
        isCurrent: false,
      }),
      'UNPROCESSABLE',
      'DATE_OUT_OF_RANGE',
    );
  });

  it('TC-ACAD-004 — définir S2 courant retire S1 dans la même transaction', async () => {
    const { yearId, s1Id } = await currentYearAndSemester();
    const s2 = await academics.createSemester(ownerId, {
      academicYearId: yearId,
      name: 'Semestre 2',
      orderIndex: 2,
      startDate: '2027-02-16',
      endDate: '2027-07-31',
      isCurrent: false,
    });
    await academics.setCurrentSemester(ownerId, s2.id);
    const rows = await sql<{ id: string }[]>`
      select id from public.semesters where user_id = ${ownerId} and is_current`;
    expect(rows.map((r) => r.id)).toEqual([s2.id]);
    expect(rows.map((r) => r.id)).not.toContain(s1Id);
  });

  it('BR-015 — une nouvelle année courante retire le semestre courant de l’ancienne', async () => {
    await currentYearAndSemester();
    await academics.createAcademicYear(ownerId, {
      label: '2027-2028',
      startDate: '2027-10-01',
      endDate: '2028-07-31',
      isCurrent: true,
    });
    const [row] = await sql<{ n: number }[]>`
      select count(*)::int as n from public.semesters where user_id = ${ownerId} and is_current`;
    expect(row?.n).toBe(0);
  });

  it('BR-016 — libellé d’année en double refusé (DUPLICATE_NAME)', async () => {
    await currentYearAndSemester();
    await expectAppError(
      academics.createAcademicYear(ownerId, {
        label: '2026-2027',
        startDate: '2026-10-01',
        endDate: '2027-07-31',
        isCurrent: false,
      }),
      'CONFLICT',
      'DUPLICATE_NAME',
    );
  });

  it('modifier l’année sans couvrir ses semestres est refusé', async () => {
    const { yearId } = await currentYearAndSemester();
    await expectAppError(
      academics.updateAcademicYear(ownerId, { id: yearId, startDate: '2026-11-01' }),
      'UNPROCESSABLE',
      'DATE_OUT_OF_RANGE',
    );
  });

  it('TC-ACAD-015 — le semestre et l’année courants ne peuvent pas être supprimés', async () => {
    const { yearId, s1Id } = await currentYearAndSemester();
    await expectAppError(
      academics.deleteSemester(ownerId, s1Id, 'Semestre 1'),
      'CONFLICT',
      'CURRENT_ENTITY_DELETE',
    );
    await expectAppError(
      academics.deleteAcademicYear(ownerId, yearId, '2026-2027'),
      'CONFLICT',
      'CURRENT_ENTITY_DELETE',
    );
  });

  it('BR-018 — suppression refusée sans le nom exact, acceptée avec', async () => {
    const { yearId } = await currentYearAndSemester();
    const s2 = await academics.createSemester(ownerId, {
      academicYearId: yearId,
      name: 'Semestre 2',
      orderIndex: 2,
      startDate: '2027-02-16',
      endDate: '2027-07-31',
      isCurrent: false,
    });
    await expectAppError(
      academics.deleteSemester(ownerId, s2.id, 'semestre 2'),
      'VALIDATION_ERROR',
    );
    await academics.deleteSemester(ownerId, s2.id, 'Semestre 2');
    const [row] = await sql<{ n: number }[]>`
      select count(*)::int as n from public.semesters where id = ${s2.id}`;
    expect(row?.n).toBe(0);
  });

  it('BR-002 — un identifiant d’un autre propriétaire donne NOT_FOUND', async () => {
    const { yearId } = await currentYearAndSemester();
    await expectAppError(academics.setCurrentAcademicYear(intruderId, yearId), 'NOT_FOUND');
  });
});

describe('Matières (M02)', () => {
  it('TC-ACAD-005 — doublon insensible casse et accents refusé, accepté dans un autre semestre', async () => {
    const { yearId, s1Id } = await currentYearAndSemester();
    const base = {
      code: undefined,
      professorName: undefined,
      credits: 3,
      colorHex: '#C5A66D' as const,
      targetMasteryPct: 80,
    };
    await academics.createSubject(ownerId, { ...base, semesterId: s1Id, name: 'Probabilités' });
    await expectAppError(
      academics.createSubject(ownerId, { ...base, semesterId: s1Id, name: 'probabilites' }),
      'CONFLICT',
      'DUPLICATE_NAME',
    );
    const s2 = await academics.createSemester(ownerId, {
      academicYearId: yearId,
      name: 'Semestre 2',
      orderIndex: 2,
      startDate: '2027-02-16',
      endDate: '2027-07-31',
      isCurrent: false,
    });
    await expect(
      academics.createSubject(ownerId, { ...base, semesterId: s2.id, name: 'probabilites' }),
    ).resolves.toHaveProperty('id');
  });

  it('getDeletionImpact — compte les éléments supprimés et les documents détachés', async () => {
    const { yearId, s1Id } = await currentYearAndSemester();
    const subject = await academics.createSubject(ownerId, {
      semesterId: s1Id,
      name: 'Probabilités',
      code: undefined,
      professorName: undefined,
      credits: 3,
      colorHex: '#C5A66D',
      targetMasteryPct: 80,
    });
    const chapter = await firstRow(sql<{ id: string }[]>`
      insert into public.chapters (user_id, subject_id, title) values (${ownerId}, ${subject.id}, 'Lois discrètes') returning id`);
    await sql`insert into public.lessons (user_id, chapter_id, title) values
      (${ownerId}, ${chapter.id}, 'Cours 1'), (${ownerId}, ${chapter.id}, 'Cours 2')`;
    await sql`insert into public.documents (user_id, subject_id, title, original_filename, storage_path, mime_type, file_size_bytes)
      values (${ownerId}, ${subject.id}, 'Cours1', 'Cours1.pdf', ${`${ownerId}/test/${Date.now()}.pdf`}, 'application/pdf', 1000)`;

    const impact = await academics.getDeletionImpact(ownerId, 'academic_year', yearId);
    expect(impact.name).toBe('2026-2027');
    expect(impact.requiresNameConfirmation).toBe(true);
    expect(impact.deleted).toMatchObject({ semesters: 1, subjects: 1, chapters: 1, lessons: 2 });
    expect(impact.detached.documents).toBe(1);

    const chapterImpact = await academics.getDeletionImpact(ownerId, 'chapter', chapter.id);
    expect(chapterImpact).toMatchObject({
      requiresNameConfirmation: false,
      deleted: { subjects: 0, chapters: 1, lessons: 2 },
    });
    await sql`delete from public.documents where user_id = ${ownerId}`;
  });
});

describe('Noyau progress (M06)', () => {
  async function chapterWithLessons(n: number) {
    const { s1Id } = await currentYearAndSemester();
    const subject = await academics.createSubject(ownerId, {
      semesterId: s1Id,
      name: 'Algèbre',
      code: undefined,
      professorName: undefined,
      credits: 3,
      colorHex: '#C5A66D',
      targetMasteryPct: 80,
    });
    const chapter = await firstRow(sql<{ id: string }[]>`
      insert into public.chapters (user_id, subject_id, title) values (${ownerId}, ${subject.id}, 'Espaces vectoriels') returning id`);
    for (let i = 1; i <= n; i++) {
      await sql`insert into public.lessons (user_id, chapter_id, title, order_index) values (${ownerId}, ${chapter.id}, ${`Cours ${i}`}, ${i})`;
    }
    return chapter.id;
  }

  it('TC-ACAD-006 — un recalcul crée la ligne progress_records à 0 % (Non commencé)', async () => {
    const chapterId = await chapterWithLessons(1);
    const r = await recomputeChapterProgress(ownerId, chapterId);
    expect(r).toEqual({ masteryPct: 0, status: 'not_started' });
  });

  it('TC-PROG-001 — leçons toutes lues + auto-évaluation 100 : M = 40, état Lu', async () => {
    const chapterId = await chapterWithLessons(2);
    await sql`update public.lessons set is_read = true where chapter_id = ${chapterId}`;
    await recomputeChapterProgress(ownerId, chapterId);
    await sql`update public.progress_records set self_rating_pct = 100 where chapter_id = ${chapterId}`;
    const r = await recordChapterStudy(ownerId, chapterId);
    expect(r).toEqual({ masteryPct: 40, status: 'read' });
    const [row] = await sql<{ status: string; last: Date | null }[]>`
      select c.status, p.last_studied_at as last from public.chapters c
      join public.progress_records p on p.chapter_id = c.id where c.id = ${chapterId}`;
    expect(row?.status).toBe('read');
    expect(row?.last).not.toBeNull();
  });

  it('TC-PROG-003 — auto-évaluation 75 et un quiz à 90 % : M = 84,55, état Maîtrisé', async () => {
    const chapterId = await chapterWithLessons(1);
    await recomputeChapterProgress(ownerId, chapterId);
    await sql`update public.progress_records set self_rating_pct = 75 where chapter_id = ${chapterId}`;
    const assessment = await firstRow(sql<{ id: string }[]>`
      insert into public.assessments (user_id, chapter_id, title, assessment_type)
      values (${ownerId}, ${chapterId}, 'Quiz 1', 'quiz') returning id`);
    await sql`insert into public.assessment_attempts
      (user_id, assessment_id, chapter_id, started_at, submitted_at, duration_seconds, answers_json, points_json, score_pct)
      values (${ownerId}, ${assessment.id}, ${chapterId}, now() - interval '10 minutes', now(), 600, '{}', '{}', 90)`;
    const r = await recomputeChapterProgress(ownerId, chapterId, {
      clock: fixedClock(new Date(Date.now() + 1000).toISOString()),
    });
    // (0,2 × 75 + 0,35 × 90) / 0,55 = 84,55
    expect(r).toEqual({ masteryPct: 84.55, status: 'mastered' });
  });

  it('BR-002 — recalcul du chapitre d’un autre propriétaire : NOT_FOUND', async () => {
    const chapterId = await chapterWithLessons(1);
    await expectAppError(recomputeChapterProgress(intruderId, chapterId), 'NOT_FOUND');
  });
});

describe('Matières et chapitres (incrément 2)', () => {
  const subjectInput = (semesterId: string, name: string) => ({
    semesterId,
    name,
    code: undefined,
    professorName: undefined,
    credits: 3,
    colorHex: '#C5A66D' as const,
    targetMasteryPct: 80,
  });
  const chapterInput = (subjectId: string, title: string, targetDate?: string) => ({
    subjectId,
    title,
    description: undefined,
    difficulty: 3,
    targetDate,
  });
  const order = (subjectId: string) =>
    sql<{ title: string; order_index: number }[]>`
      select title, order_index from public.chapters where subject_id = ${subjectId} order by order_index`;

  it('TC-ACAD-006 — createChapter initialise progress_records à 0 % (Non commencé)', async () => {
    const { s1Id } = await currentYearAndSemester();
    const subject = await academics.createSubject(ownerId, subjectInput(s1Id, 'Analyse'));
    const chapter = await academics.createChapter(ownerId, chapterInput(subject.id, 'Suites'));
    const [row] = await sql<{ status: string; mastery: string }[]>`
      select c.status, p.computed_mastery_pct as mastery from public.chapters c
      join public.progress_records p on p.chapter_id = c.id where c.id = ${chapter.id}`;
    expect(row).toEqual({ status: 'not_started', mastery: '0.00' });
  });

  it('BR-022 — date cible hors semestre : créé avec un avertissement', async () => {
    const { s1Id } = await currentYearAndSemester();
    const subject = await academics.createSubject(ownerId, subjectInput(s1Id, 'Analyse'));
    const r = await academics.createChapter(
      ownerId,
      chapterInput(subject.id, 'Séries', '2027-06-01'),
    );
    expect(r.warnings).toEqual(['OUTSIDE_SEMESTER']);
  });

  it('TC-ACAD-007 — C3 en tête : ordre persistant C3, C1, C2 (1, 2, 3)', async () => {
    const { s1Id } = await currentYearAndSemester();
    const subject = await academics.createSubject(ownerId, subjectInput(s1Id, 'Analyse'));
    const c1 = await academics.createChapter(ownerId, chapterInput(subject.id, 'C1'));
    const c2 = await academics.createChapter(ownerId, chapterInput(subject.id, 'C2'));
    const c3 = await academics.createChapter(ownerId, chapterInput(subject.id, 'C3'));
    await academics.reorderChapters(ownerId, {
      subjectId: subject.id,
      orderedIds: [c3.id, c1.id, c2.id],
    });
    expect(await order(subject.id)).toEqual([
      { title: 'C3', order_index: 1 },
      { title: 'C1', order_index: 2 },
      { title: 'C2', order_index: 3 },
    ]);
    await expectAppError(
      academics.reorderChapters(ownerId, { subjectId: subject.id, orderedIds: [c1.id, c2.id] }),
      'CONFLICT',
      'STALE_ORDER',
    );
  });

  it('BR-017 — supprimer un chapitre garde la fratrie contiguë', async () => {
    const { s1Id } = await currentYearAndSemester();
    const subject = await academics.createSubject(ownerId, subjectInput(s1Id, 'Analyse'));
    await academics.createChapter(ownerId, chapterInput(subject.id, 'C1'));
    const c2 = await academics.createChapter(ownerId, chapterInput(subject.id, 'C2'));
    await academics.createChapter(ownerId, chapterInput(subject.id, 'C3'));
    await academics.deleteChapter(ownerId, c2.id);
    expect(await order(subject.id)).toEqual([
      { title: 'C1', order_index: 1 },
      { title: 'C3', order_index: 2 },
    ]);
  });

  it('BR-016 — titre de chapitre en double dans la matière refusé', async () => {
    const { s1Id } = await currentYearAndSemester();
    const subject = await academics.createSubject(ownerId, subjectInput(s1Id, 'Analyse'));
    await academics.createChapter(ownerId, chapterInput(subject.id, 'Intégrales'));
    await expectAppError(
      academics.createChapter(ownerId, chapterInput(subject.id, 'integrales')),
      'CONFLICT',
      'DUPLICATE_NAME',
    );
  });

  it('TC-ACAD-014 — supprimer la matière supprime ses chapitres et détache ses documents', async () => {
    const { s1Id } = await currentYearAndSemester();
    const subject = await academics.createSubject(ownerId, subjectInput(s1Id, 'Probabilités'));
    const chapter = await academics.createChapter(ownerId, chapterInput(subject.id, 'Lois'));
    const doc = await firstRow(sql<{ id: string }[]>`
      insert into public.documents (user_id, subject_id, chapter_id, title, original_filename, storage_path, mime_type, file_size_bytes)
      values (${ownerId}, ${subject.id}, ${chapter.id}, 'Cours', 'Cours.pdf', ${`${ownerId}/test/${Date.now()}-s.pdf`}, 'application/pdf', 1000)
      returning id`);

    await expectAppError(
      academics.deleteSubject(ownerId, subject.id, 'probabilités'),
      'VALIDATION_ERROR',
    );
    await academics.deleteSubject(ownerId, subject.id, 'Probabilités');

    const [chapters] = await sql<{ n: number }[]>`
      select count(*)::int as n from public.chapters where id = ${chapter.id}`;
    expect(chapters?.n).toBe(0);
    const [document] = await sql<{ subject_id: string | null; chapter_id: string | null }[]>`
      select subject_id, chapter_id from public.documents where id = ${doc.id}`;
    expect(document).toEqual({ subject_id: null, chapter_id: null });
    await sql`delete from public.documents where id = ${doc.id}`;
  });
});
