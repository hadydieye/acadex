// API publique du module academics (M02).
export {
  getAcademicContext,
  listAcademicYears,
  listSubjectCards,
  type AcademicContext,
  type SemesterRow,
  type SubjectCard,
  type YearWithSemesters,
} from './queries';
export { DEFAULT_SUBJECT_COLOR, SUBJECT_COLORS, suggestYearLabel } from './rules';
export {
  createAcademicYearSchema,
  createSemesterSchema,
  createSubjectSchema,
  type CreateAcademicYearInput,
  type CreateSemesterInput,
  type CreateSubjectInput,
  type DeletionEntity,
} from './schema';
export type { DeletionImpact } from './service';
