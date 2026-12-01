'use server';

import { revalidatePath } from 'next/cache';
import { ownerAction } from '@/lib/action';
import { setChapterStatusSchema, updateSelfRatingSchema } from './schema';
import { setChapterStatus as setStatus, updateSelfRating as updateRating } from './service';

/** Server Actions du module progress (API_SPECIFICATION §2.5, FR-PROG-004 et -005). */
const _updateSelfRating = ownerAction(
  { module: 'progress', action: 'updateSelfRating' },
  updateSelfRatingSchema,
  async (i, ctx) => {
    const result = await updateRating(ctx.userId, i.chapterId, i.selfRatingPct);
    revalidatePath('/', 'layout');
    return result;
  },
);

const _setChapterStatus = ownerAction(
  { module: 'progress', action: 'setChapterStatus' },
  setChapterStatusSchema,
  async (i, ctx) => {
    const result = await setStatus(ctx.userId, i.chapterId, i.status);
    revalidatePath('/', 'layout');
    return result;
  },
);

export async function updateSelfRating(input: unknown) {
  return _updateSelfRating(input);
}
export async function setChapterStatus(input: unknown) {
  return _setChapterStatus(input);
}
