import 'server-only';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { profiles } from '@/db/schema';

export type ProfileSummary = { fullName: string; initials: string; timezone: string };

export function initialsOf(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? [parts[0], parts[parts.length - 1]] : [parts[0] ?? '?'];
  return letters
    .map((p) => (p ?? '').charAt(0).toLocaleUpperCase('fr'))
    .join('')
    .slice(0, 2);
}

/** Lecture du profil du propriétaire (filtre user_id obligatoire, ADR-014). */
export async function getProfileSummary(userId: string): Promise<ProfileSummary | null> {
  const row = await getDb()
    .select({ fullName: profiles.fullName, timezone: profiles.timezone })
    .from(profiles)
    .where(eq(profiles.id, userId))
    .limit(1);
  const profile = row[0];
  if (!profile) return null;
  return {
    fullName: profile.fullName,
    initials: initialsOf(profile.fullName),
    timezone: profile.timezone,
  };
}

export type Profile = { fullName: string; university: string; program: string; timezone: string };

/** Profil complet (assistant P03, paramètres). */
export async function getProfile(userId: string): Promise<Profile | null> {
  const [row] = await getDb()
    .select({
      fullName: profiles.fullName,
      university: profiles.university,
      program: profiles.program,
      timezone: profiles.timezone,
    })
    .from(profiles)
    .where(eq(profiles.id, userId))
    .limit(1);
  return row ?? null;
}
