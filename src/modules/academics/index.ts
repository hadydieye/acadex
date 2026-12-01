// API publique du module academics (M02).
export {
  getAcademicContext,
  listAcademicYears,
  listSubjectCards,
  getChapterDetail,
  getLessonDetail,
  getNote,
  listNotes,
  type LessonDetail,
  type NoteDetail,
  type NoteSummary,
  getSubjectDetail,
  type ChapterDetail,
  type LessonRow,
  type AcademicContext,
  type ChapterRow,
  type SubjectDetail,
  type SemesterRow,
  type SubjectCard,
  type YearWithSemesters,
} from './queries';
export { DEFAULT_SUBJECT_COLOR, defaultNoteTitle, SUBJECT_COLORS, suggestYearLabel } from './rules';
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
