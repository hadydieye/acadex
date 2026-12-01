import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { ConflictError, ForbiddenError } from './errors';

const requireOwnerSession = vi.fn();
vi.mock('@/db/context', () => ({ requireOwnerSession: () => requireOwnerSession() }));

const { ownerAction, toActionError } = await import('./action');
const OWNER = { userId: '11111111-1111-4111-8111-111111111111', kind: 'owner' as const };
const meta = { module: 'test', action: 'demo' };
const schema = z.object({ name: z.string().min(2, '2 caractères minimum.') });

beforeEach(() => {
  requireOwnerSession.mockReset();
  vi.spyOn(process.stdout, 'write').mockReturnValue(true);
  vi.spyOn(process.stderr, 'write').mockReturnValue(true);
});

describe('ownerAction (API_SPECIFICATION §1)', () => {
  it('valide, vérifie le propriétaire puis exécute', async () => {
    requireOwnerSession.mockResolvedValue(OWNER);
    const action = ownerAction(meta, schema, async (input, ctx) => `${input.name}:${ctx.userId}`);
    await expect(action({ name: 'Algèbre' })).resolves.toEqual({
      ok: true,
      data: `Algèbre:${OWNER.userId}`,
    });
  });

  it('VALIDATION_ERROR avant toute vérification de session', async () => {
    const action = ownerAction(meta, schema, async () => 'jamais');
    const result = await action({ name: 'x' });
    expect(result).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR', fieldErrors: { name: ['2 caractères minimum.'] } },
    });
    expect(requireOwnerSession).not.toHaveBeenCalled();
  });

  it('TC-AUTH-004 (pipeline) — un non-propriétaire obtient FORBIDDEN sans exécution', async () => {
    requireOwnerSession.mockRejectedValue(new ForbiddenError());
    const handler = vi.fn();
    const result = await ownerAction(meta, schema, handler)({ name: 'Algèbre' });
    expect(result).toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });
    expect(handler).not.toHaveBeenCalled();
  });

  it('transmet code et sous-code métier', async () => {
    requireOwnerSession.mockResolvedValue(OWNER);
    const result = await ownerAction(meta, schema, async () => {
      throw new ConflictError(
        'Une matière portant ce nom existe déjà dans ce semestre.',
        'DUPLICATE_NAME',
      );
    })({ name: 'Algèbre' });
    expect(result).toEqual({
      ok: false,
      error: {
        code: 'CONFLICT',
        subCode: 'DUPLICATE_NAME',
        message: 'Une matière portant ce nom existe déjà dans ce semestre.',
      },
    });
  });

  it('masque les erreurs inattendues (message générique)', () => {
    expect(toActionError(new Error('stack PostgreSQL'), meta)).toEqual({
      ok: false,
      error: { code: 'INTERNAL_ERROR', message: 'Une erreur inattendue est survenue. Réessayez.' },
    });
  });
});
