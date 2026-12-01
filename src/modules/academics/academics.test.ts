import { describe, expect, it } from 'vitest';
import {
  addMonths,
  confirmationMatches,
  isIsoDate,
  isWithin,
  periodIssue,
  suggestYearLabel,
} from './rules';
import {
  createAcademicYearSchema,
  createSemesterSchema,
  createSubjectSchema,
  updateAcademicYearSchema,
} from './schema';

describe('règles de dates (BR-014, M02 §5)', () => {
  it('isIsoDate refuse les dates impossibles', () => {
    expect(isIsoDate('2026-10-01')).toBe(true);
    expect(isIsoDate('2026-02-30')).toBe(false);
    expect(isIsoDate('01/10/2026')).toBe(false);
  });

  it('addMonths borne le jour à la fin du mois', () => {
    expect(addMonths('2026-10-01', 18)).toBe('2028-04-01');
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
  });

  it('periodIssue : fin avant début et durée maximale', () => {
    expect(periodIssue('2026-10-01', '2027-07-31', 18)).toBeNull();
    expect(periodIssue('2026-10-01', '2026-10-01')).toBe('END_BEFORE_START');
    expect(periodIssue('2026-10-01', '2028-06-01', 18)).toBe('TOO_LONG');
  });

  it('TC-ACAD-003 — un semestre qui déborde de l’année n’est pas inclus', () => {
    const year = { startDate: '2026-10-01', endDate: '2027-07-31' };
    expect(isWithin({ startDate: '2026-09-01', endDate: '2027-01-31' }, year)).toBe(false);
    expect(isWithin({ startDate: '2026-10-01', endDate: '2027-02-15' }, year)).toBe(true);
  });

  it('confirmation : nom exact, espaces de bord ignorés, casse respectée', () => {
    expect(confirmationMatches('Probabilités', ' Probabilités ')).toBe(true);
    expect(confirmationMatches('Probabilités', 'probabilites')).toBe(false);
  });

  it('suggestion de libellé d’année selon la rentrée', () => {
    expect(suggestYearLabel('2026-12-01')).toBe('2026-2027');
    expect(suggestYearLabel('2027-03-15')).toBe('2026-2027');
  });
});

describe('schémas Zod', () => {
  it('TC-ACAD-002 — date de fin antérieure : erreur sur le champ endDate', () => {
    const r = createAcademicYearSchema.safeParse({
      label: '2026-2027',
      startDate: '2027-07-31',
      endDate: '2026-10-01',
    });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(['endDate']);
  });

  it('année valide : isCurrent vaut false par défaut', () => {
    const r = createAcademicYearSchema.parse({
      label: ' 2026-2027 ',
      startDate: '2026-10-01',
      endDate: '2027-07-31',
    });
    expect(r).toEqual({
      label: '2026-2027',
      startDate: '2026-10-01',
      endDate: '2027-07-31',
      isCurrent: false,
    });
  });

  it('modification partielle sans dates : acceptée', () => {
    expect(
      updateAcademicYearSchema.safeParse({
        id: '6f1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d',
        label: '2026-27',
      }).success,
    ).toBe(true);
  });

  it('semestre : nom requis et dates ordonnées', () => {
    const r = createSemesterSchema.safeParse({
      academicYearId: '6f1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d',
      name: '',
      startDate: '2027-02-01',
      endDate: '2027-01-01',
    });
    expect(r.success).toBe(false);
    expect(r.error?.issues.map((i) => i.path[0]).sort()).toEqual(['endDate', 'name']);
  });

  it('matière : valeurs par défaut et code facultatif vide', () => {
    const r = createSubjectSchema.parse({
      semesterId: '6f1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d',
      name: 'Probabilités',
      code: '',
    });
    expect(r).toMatchObject({
      code: undefined,
      credits: 3,
      colorHex: '#C5A66D',
      targetMasteryPct: 80,
    });
  });

  it('matière : crédits par pas de 0,5, code en majuscules', () => {
    const base = { semesterId: '6f1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d', name: 'Algèbre' };
    expect(createSubjectSchema.safeParse({ ...base, credits: 2.5 }).success).toBe(true);
    expect(createSubjectSchema.safeParse({ ...base, credits: 2.3 }).success).toBe(false);
    expect(createSubjectSchema.safeParse({ ...base, code: 'alg-101' }).success).toBe(false);
    expect(createSubjectSchema.safeParse({ ...base, colorHex: '#000000' }).success).toBe(false);
  });
});

describe('incrément 2 — règles chapitres', () => {
  it('isSameIdSet : même fratrie, sans doublon ni intrus', async () => {
    const { isSameIdSet } = await import('./rules');
    expect(isSameIdSet(['a', 'b', 'c'], ['c', 'a', 'b'])).toBe(true);
    expect(isSameIdSet(['a', 'b', 'c'], ['a', 'a', 'b'])).toBe(false);
    expect(isSameIdSet(['a', 'b'], ['a', 'b', 'x'])).toBe(false);
    expect(isSameIdSet(['a', 'b'], ['a', 'x'])).toBe(false);
  });

  it('BR-022 — date hors semestre : avertissement non bloquant', async () => {
    const { semesterDateWarning } = await import('./rules');
    const s = { startDate: '2026-10-19', endDate: '2027-02-01' };
    expect(semesterDateWarning(undefined, s)).toBeNull();
    expect(semesterDateWarning('2026-12-01', s)).toBeNull();
    expect(semesterDateWarning('2027-03-01', s)).toBe('OUTSIDE_SEMESTER');
    expect(semesterDateWarning('2026-10-01', s)).toBe('OUTSIDE_SEMESTER');
  });

  it('chapitre : difficulté 1–5 par défaut 3, date vide ignorée', async () => {
    const { createChapterSchema } = await import('./schema');
    const r = createChapterSchema.parse({
      subjectId: '6f1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d',
      title: ' Suites numériques ',
      description: '',
      targetDate: '',
    });
    expect(r).toEqual({
      subjectId: '6f1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d',
      title: 'Suites numériques',
      description: undefined,
      difficulty: 3,
      targetDate: undefined,
    });
    expect(
      createChapterSchema.safeParse({ subjectId: r.subjectId, title: 'X', difficulty: 6 }).error
        ?.issues.length,
    ).toBe(2);
  });
});

describe('incrément 3 — leçons', () => {
  it('M06 §4.4 — état d’une leçon', async () => {
    const { lessonState } = await import('./rules');
    expect(lessonState(false, 0)).toBe('not_started');
    expect(lessonState(false, 2)).toBe('in_progress');
    expect(lessonState(true, 0)).toBe('read');
  });

  it('upsertLessonSchema : type obligatoire parmi cm/td/tp/self_study', async () => {
    const { upsertLessonSchema } = await import('./schema');
    const base = { chapterId: '6f1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d', title: 'Cours 1' };
    expect(upsertLessonSchema.safeParse({ ...base, lessonType: 'td' }).success).toBe(true);
    expect(upsertLessonSchema.safeParse({ ...base, lessonType: 'atelier' }).success).toBe(false);
    expect(
      upsertLessonSchema.parse({ ...base, lessonType: 'cm', scheduledDate: '' }).scheduledDate,
    ).toBeUndefined();
  });
});
