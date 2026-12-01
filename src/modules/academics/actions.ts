'use server';

import { revalidatePath } from 'next/cache';
import type { z } from 'zod';
import { ownerAction } from '@/lib/action';
import {
  createAcademicYearSchema,
  createSemesterSchema,
  createChapterSchema,
  createSubjectSchema,
  deleteWithConfirmationSchema,
  deletionImpactSchema,
  idSchema,
  reorderChaptersSchema,
  reorderLessonsSchema,
  saveNoteSchema,
  setLessonReadSchema,
  upsertLessonSchema,
  updateAcademicYearSchema,
  updateChapterSchema,
  updateSemesterSchema,
  updateSubjectSchema,
} from './schema';
import * as service from './service';

/** Server Actions du module academics (API_SPECIFICATION §2.1 et §2.6). */
const MODULE = 'academics';

/** Le cursus alimente la navigation, le Dashboard et les pages du module. */
function revalidateAcademics() {
  revalidatePath('/', 'layout');
}

function mutation<S extends z.ZodTypeAny, T>(
  action: string,
  schema: S,
  handler: (input: z.infer<S>, userId: string) => Promise<T>,
) {
  return ownerAction({ module: MODULE, action }, schema, async (input, ctx) => {
    const result = await handler(input, ctx.userId);
    revalidateAcademics();
    return result;
  });
}

const _createAcademicYear = mutation('createAcademicYear', createAcademicYearSchema, (i, u) =>
  service.createAcademicYear(u, i),
);
const _updateAcademicYear = mutation('updateAcademicYear', updateAcademicYearSchema, (i, u) =>
  service.updateAcademicYear(u, i),
);
const _setCurrentAcademicYear = mutation('setCurrentAcademicYear', idSchema, (i, u) =>
  service.setCurrentAcademicYear(u, i.id),
);
const _deleteAcademicYear = mutation('deleteAcademicYear', deleteWithConfirmationSchema, (i, u) =>
  service.deleteAcademicYear(u, i.id, i.confirmationName),
);
const _createSemester = mutation('createSemester', createSemesterSchema, (i, u) =>
  service.createSemester(u, i),
);
const _updateSemester = mutation('updateSemester', updateSemesterSchema, (i, u) =>
  service.updateSemester(u, i),
);
const _setCurrentSemester = mutation('setCurrentSemester', idSchema, (i, u) =>
  service.setCurrentSemester(u, i.id),
);
const _deleteSemester = mutation('deleteSemester', deleteWithConfirmationSchema, (i, u) =>
  service.deleteSemester(u, i.id, i.confirmationName),
);
const _createSubject = mutation('createSubject', createSubjectSchema, (i, u) =>
  service.createSubject(u, i),
);
const _updateSubject = mutation('updateSubject', updateSubjectSchema, (i, u) =>
  service.updateSubject(u, i),
);
const _deleteSubject = mutation('deleteSubject', deleteWithConfirmationSchema, (i, u) =>
  service.deleteSubject(u, i.id, i.confirmationName),
);
const _createChapter = mutation('createChapter', createChapterSchema, (i, u) =>
  service.createChapter(u, i),
);
const _updateChapter = mutation('updateChapter', updateChapterSchema, (i, u) =>
  service.updateChapter(u, i),
);
const _deleteChapter = mutation('deleteChapter', idSchema, (i, u) =>
  service.deleteChapter(u, i.id),
);
const _reorderChapters = mutation('reorderChapters', reorderChaptersSchema, (i, u) =>
  service.reorderChapters(u, i),
);
const _upsertLesson = mutation('upsertLesson', upsertLessonSchema, (i, u) =>
  service.upsertLesson(u, i),
);
const _setLessonRead = mutation('setLessonRead', setLessonReadSchema, (i, u) =>
  service.setLessonRead(u, i.id, i.isRead),
);
const _deleteLesson = mutation('deleteLesson', idSchema, (i, u) => service.deleteLesson(u, i.id));
const _reorderLessons = mutation('reorderLessons', reorderLessonsSchema, (i, u) =>
  service.reorderLessons(u, i),
);
const _deleteNote = mutation('deleteNote', idSchema, (i, u) => service.deleteNote(u, i.id));
// L'autosave ne revalide pas les pages : seul l'éditeur affiche la note pendant la frappe.
const _saveNote = ownerAction({ module: MODULE, action: 'saveNote' }, saveNoteSchema, (i, ctx) =>
  service.saveNote(ctx.userId, i),
);
const _getDeletionImpact = ownerAction(
  { module: MODULE, action: 'getDeletionImpact' },
  deletionImpactSchema,
  (i, ctx) => service.getDeletionImpact(ctx.userId, i.entity, i.id),
);

// Un fichier 'use server' n'exporte que des fonctions async déclarées.
export async function createAcademicYear(input: unknown) {
  return _createAcademicYear(input);
}
export async function updateAcademicYear(input: unknown) {
  return _updateAcademicYear(input);
}
export async function setCurrentAcademicYear(input: unknown) {
  return _setCurrentAcademicYear(input);
}
export async function deleteAcademicYear(input: unknown) {
  return _deleteAcademicYear(input);
}
export async function createSemester(input: unknown) {
  return _createSemester(input);
}
export async function updateSemester(input: unknown) {
  return _updateSemester(input);
}
export async function setCurrentSemester(input: unknown) {
  return _setCurrentSemester(input);
}
export async function deleteSemester(input: unknown) {
  return _deleteSemester(input);
}
export async function createSubject(input: unknown) {
  return _createSubject(input);
}
export async function updateSubject(input: unknown) {
  return _updateSubject(input);
}
export async function deleteSubject(input: unknown) {
  return _deleteSubject(input);
}
export async function createChapter(input: unknown) {
  return _createChapter(input);
}
export async function updateChapter(input: unknown) {
  return _updateChapter(input);
}
export async function deleteChapter(input: unknown) {
  return _deleteChapter(input);
}
export async function reorderChapters(input: unknown) {
  return _reorderChapters(input);
}
export async function upsertLesson(input: unknown) {
  return _upsertLesson(input);
}
export async function setLessonRead(input: unknown) {
  return _setLessonRead(input);
}
export async function deleteLesson(input: unknown) {
  return _deleteLesson(input);
}
export async function reorderLessons(input: unknown) {
  return _reorderLessons(input);
}
export async function saveNote(input: unknown) {
  return _saveNote(input);
}
export async function deleteNote(input: unknown) {
  return _deleteNote(input);
}
/** Lecture déclenchée à l'ouverture de la modale de suppression (SCR-ACAD-07). */
export async function getDeletionImpact(input: unknown) {
  return _getDeletionImpact(input);
}
