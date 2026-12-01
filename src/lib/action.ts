import 'server-only';
import { type z } from 'zod';
import { requireOwnerSession, type OwnerContext } from '@/db/context';
import { AppError, GENERIC_ERROR_MESSAGE, type ErrorCode, type FieldErrors } from '@/lib/errors';
import { logger } from '@/lib/logger';

/** Format standard de retour des Server Actions (API_SPECIFICATION §1). */
export type ActionResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      error: { code: ErrorCode; subCode?: string; message: string; fieldErrors?: FieldErrors };
    };

export function zodFieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_';
    (out[key] ??= []).push(issue.message);
  }
  return out;
}

export function toActionError(
  err: unknown,
  meta: { module: string; action: string },
): ActionResult<never> {
  if (err instanceof AppError) {
    return {
      ok: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.subCode ? { subCode: err.subCode } : {}),
        ...(err.fieldErrors ? { fieldErrors: err.fieldErrors } : {}),
      },
    };
  }
  logger.error('Erreur inattendue', {
    ...meta,
    error: err instanceof Error ? err.message : String(err),
  });
  return { ok: false, error: { code: 'INTERNAL_ERROR', message: GENERIC_ERROR_MESSAGE } };
}

/**
 * Enveloppe d'une Server Action du propriétaire : Zod → requireOwnerSession() → handler.
 * (API_SPECIFICATION §1, « Gardes et pipeline commun »).
 */
export function ownerAction<S extends z.ZodTypeAny, T>(
  meta: { module: string; action: string },
  schema: S,
  handler: (input: z.infer<S>, ctx: OwnerContext) => Promise<T>,
) {
  return async (raw: unknown): Promise<ActionResult<T>> => {
    const started = Date.now();
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Certains champs sont invalides.',
          fieldErrors: zodFieldErrors(parsed.error),
        },
      };
    }
    try {
      const ctx = await requireOwnerSession();
      const data = await handler(parsed.data, ctx);
      logger.info('action', { ...meta, durationMs: Date.now() - started });
      return { ok: true, data };
    } catch (err) {
      return toActionError(err, meta);
    }
  };
}
