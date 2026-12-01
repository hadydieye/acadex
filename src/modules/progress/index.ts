// API publique du module progress (M06, ADR-019).
export { semesterMastery, subjectMastery } from './aggregate';
export {
  computeMastery,
  MASTERED_THRESHOLD_PCT,
  MASTERY_WEIGHTS,
  READING_CAP_PCT,
  SUCCESSFUL_ATTEMPT_PCT,
  type MasteryComponents,
} from './mastery';
export {
  initChapterProgress,
  recomputeChapterProgress,
  recordChapterStudy,
  setChapterStatus,
  updateSelfRating,
  type DbOrTx,
  type RecomputeResult,
} from './service';
export {
  CHAPTER_STATUS_META,
  deriveChapterStatus,
  type ChapterStatus,
  type StatusOverride,
} from './status';
export { SELF_RATING_LEVELS } from './schema';
