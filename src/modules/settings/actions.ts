'use server';

import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { getDb } from '@/db';
import { profiles } from '@/db/schema';
import { ownerAction } from '@/lib/action';
import { updateProfileSchema } from './schema';

/** Server Actions du module settings (API_SPECIFICATION §2.7). */
const _updateProfile = ownerAction(
  { module: 'settings', action: 'updateProfile' },
  updateProfileSchema,
  async (input, ctx) => {
    await getDb().update(profiles).set(input).where(eq(profiles.id, ctx.userId));
    revalidatePath('/', 'layout');
    return { ok: true as const };
  },
);

export async function updateProfile(input: unknown) {
  return _updateProfile(input);
}
