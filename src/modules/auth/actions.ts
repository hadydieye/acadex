'use server';

import { redirect } from 'next/navigation';
import { type ZodError } from 'zod';
import { type ActionResult, zodFieldErrors } from '@/lib/action';
import { getPublicEnv } from '@/lib/env';
import { GENERIC_ERROR_MESSAGE } from '@/lib/errors';
import { logger } from '@/lib/logger';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { safeNextPath } from './next-path';
import { newPasswordSchema, passwordResetRequestSchema, signInSchema } from './schema';

const MODULE = 'auth';
const INVALID_CREDENTIALS = 'Identifiants incorrects.';
const RATE_LIMITED = 'Trop de tentatives. Réessayez dans quelques minutes.';

function validationError(error: ZodError): ActionResult<never> {
  return {
    ok: false,
    error: {
      code: 'VALIDATION_ERROR',
      message: 'Certains champs sont invalides.',
      fieldErrors: zodFieldErrors(error),
    },
  };
}

/** Connexion du propriétaire (FR-AUTH-001, FR-AUTH-003). Message d'échec non discriminant. */
export async function signIn(raw: unknown): Promise<ActionResult<{ redirectTo: string }>> {
  const parsed = signInSchema.safeParse(raw);
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error) {
    const rateLimited = error.status === 429 || error.code === 'over_request_rate_limit';
    logger.warn('Échec de connexion', {
      module: MODULE,
      action: 'signIn',
      reason: error.code ?? 'unknown',
    });
    return {
      ok: false,
      error: rateLimited
        ? { code: 'QUOTA_EXCEEDED', subCode: 'RATE_LIMITED', message: RATE_LIMITED }
        : { code: 'UNAUTHORIZED', subCode: 'INVALID_CREDENTIALS', message: INVALID_CREDENTIALS },
    };
  }
  return { ok: true, data: { redirectTo: safeNextPath(parsed.data.next) } };
}

/**
 * Demande de lien de réinitialisation (FR-AUTH-004). Réponse identique que l'adresse existe
 * ou non ; l'e-mail est envoyé par le SMTP Resend configuré dans Supabase Auth (ADR-022).
 */
export async function requestPasswordReset(raw: unknown): Promise<ActionResult<null>> {
  const parsed = passwordResetRequestSchema.safeParse(raw);
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createSupabaseServerClient();
  const redirectTo = new URL('/auth/callback', getPublicEnv().NEXT_PUBLIC_APP_URL);
  redirectTo.searchParams.set('next', '/login/update-password');
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: redirectTo.toString(),
  });
  if (error) {
    logger.warn('Échec de la demande de réinitialisation', {
      module: MODULE,
      action: 'requestPasswordReset',
      reason: error.code ?? 'unknown',
    });
    if (error.status === 429) {
      return {
        ok: false,
        error: { code: 'QUOTA_EXCEEDED', subCode: 'RATE_LIMITED', message: RATE_LIMITED },
      };
    }
  }
  return { ok: true, data: null };
}

/** Nouveau mot de passe après un lien de réinitialisation valide (FR-AUTH-004). */
export async function updatePassword(raw: unknown): Promise<ActionResult<{ redirectTo: string }>> {
  const parsed = newPasswordSchema.safeParse(raw);
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createSupabaseServerClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) {
    return {
      ok: false,
      error: {
        code: 'UNAUTHORIZED',
        subCode: 'LINK_EXPIRED',
        message: 'Ce lien a expiré, demandez-en un nouveau.',
      },
    };
  }
  const { error } = await supabase.auth.updateUser({ password: parsed.data.newPassword });
  if (error) {
    logger.warn('Échec du changement de mot de passe', {
      module: MODULE,
      action: 'updatePassword',
      reason: error.code ?? 'unknown',
    });
    return { ok: false, error: { code: 'INTERNAL_ERROR', message: GENERIC_ERROR_MESSAGE } };
  }
  return { ok: true, data: { redirectTo: '/' } };
}

/** Déconnexion (FR-AUTH-005) : session et cookies invalidés. */
export async function signOut(): Promise<never> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect('/login');
}
