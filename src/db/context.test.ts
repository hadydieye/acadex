import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/supabase/server', () => ({ createSupabaseServerClient: vi.fn() }));

const OWNER = '11111111-1111-4111-8111-111111111111';
const CRON = 'c'.repeat(40);
const WORKER = 'w'.repeat(40);

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://localhost:3000');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://127.0.0.1:54321');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service');
  vi.stubEnv('DATABASE_URL', 'postgresql://x');
  vi.stubEnv('OWNER_USER_ID', OWNER);
  vi.stubEnv('CRON_SECRET', CRON);
  vi.stubEnv('WORKER_WEBHOOK_SECRET', WORKER);
});

async function load() {
  const supabase = await import('@/lib/supabase/server');
  const ctx = await import('./context');
  return { ctx, createClient: vi.mocked(supabase.createSupabaseServerClient) };
}

function fakeClient(sub: string | null) {
  return {
    auth: { getClaims: async () => ({ data: sub ? { claims: { sub } } : null, error: null }) },
  } as never;
}

describe('requireOwnerSession (ADR-014, BR-001)', () => {
  it('renvoie le contexte du propriétaire', async () => {
    const { ctx, createClient } = await load();
    createClient.mockResolvedValue(fakeClient(OWNER));
    await expect(ctx.requireOwnerSession()).resolves.toEqual({ userId: OWNER, kind: 'owner' });
  });

  it('sans session → UNAUTHORIZED', async () => {
    const { ctx, createClient } = await load();
    createClient.mockResolvedValue(fakeClient(null));
    await expect(ctx.requireOwnerSession()).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  });

  it('TC-AUTH-004 (garde) — utilisateur non propriétaire → FORBIDDEN', async () => {
    const { ctx, createClient } = await load();
    createClient.mockResolvedValue(fakeClient('22222222-2222-4222-8222-222222222222'));
    await expect(ctx.requireOwnerSession()).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});

describe('requireSystemContext (NFR-SEC-010)', () => {
  it('accepte le bon secret cron', async () => {
    const { ctx } = await load();
    const headers = new Headers({ authorization: `Bearer ${CRON}` });
    expect(ctx.requireSystemContext(headers, 'cron')).toEqual({
      userId: OWNER,
      kind: 'system',
      source: 'cron',
    });
  });

  it.each([[undefined], ['Bearer faux'], [`Bearer ${CRON}x`], [CRON]])(
    'refuse %j',
    async (value) => {
      const { ctx } = await load();
      const headers = new Headers(value ? { authorization: value } : {});
      expect(() => ctx.requireSystemContext(headers, 'cron')).toThrow(/Secret invalide/);
    },
  );

  it('le secret du worker ne vaut pas pour le cron, et inversement', async () => {
    const { ctx } = await load();
    expect(() =>
      ctx.requireSystemContext(new Headers({ authorization: `Bearer ${WORKER}` }), 'cron'),
    ).toThrow();
    expect(() =>
      ctx.requireSystemContext(new Headers({ 'x-worker-secret': CRON }), 'worker'),
    ).toThrow();
    expect(
      ctx.requireSystemContext(new Headers({ 'x-worker-secret': WORKER }), 'worker').source,
    ).toBe('worker');
  });
});
