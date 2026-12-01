import 'server-only';
import { timingSafeEqual } from 'node:crypto';
import { getServerEnv } from '@/lib/env';
import { ForbiddenError, UnauthorizedError } from '@/lib/errors';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/**
 * Gardes d'accès (ADR-014). Tout repository reçoit un `userId` issu de l'une de ces fonctions
 * et filtre chaque requête sur `user_id`.
 */
export type OwnerContext = { userId: string; kind: 'owner' };
export type SystemContext = { userId: string; kind: 'system'; source: 'cron' | 'worker' };

/** Vérifie la session Supabase et que l'utilisateur est le propriétaire (BR-001). */
export async function requireOwnerSession(): Promise<OwnerContext> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (error || !userId) {
    throw new UnauthorizedError();
  }
  if (userId !== getServerEnv().OWNER_USER_ID) {
    throw new ForbiddenError();
  }
  return { userId, kind: 'owner' };
}

/** Comparaison en temps constant (NFR-SEC-010). */
export function safeEqual(received: string | null | undefined, expected: string): boolean {
  if (!received) return false;
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  if (a.length !== b.length) {
    // Comparaison factice pour ne pas révéler la longueur attendue par le temps de réponse.
    timingSafeEqual(b, b);
    return false;
  }
  return timingSafeEqual(a, b);
}

/**
 * Contexte système pour le cron (`Authorization: Bearer CRON_SECRET`) et le webhook du worker
 * (`X-Worker-Secret`). Renvoie le propriétaire configuré.
 */
export function requireSystemContext(
  headers: Headers,
  source: SystemContext['source'],
): SystemContext {
  const env = getServerEnv();
  const ok =
    source === 'cron'
      ? safeEqual(headers.get('authorization'), `Bearer ${env.CRON_SECRET}`)
      : safeEqual(headers.get('x-worker-secret'), env.WORKER_WEBHOOK_SECRET);
  if (!ok) {
    throw new UnauthorizedError('Secret invalide.');
  }
  return { userId: env.OWNER_USER_ID, kind: 'system', source };
}
