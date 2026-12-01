import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const VALID = {
  NEXT_PUBLIC_APP_URL: 'http://localhost:3000',
  NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321',
  NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon',
  SUPABASE_SERVICE_ROLE_KEY: 'service',
  DATABASE_URL: 'postgresql://x',
  OWNER_USER_ID: '11111111-1111-4111-8111-111111111111',
  CRON_SECRET: 'c'.repeat(32),
  WORKER_WEBHOOK_SECRET: 'w'.repeat(32),
};

beforeEach(() => {
  vi.resetModules();
  for (const [k, v] of Object.entries(VALID)) vi.stubEnv(k, v);
});
afterEach(() => vi.unstubAllEnvs());

describe('variables d’environnement (ENVIRONMENT_VARIABLES.md)', () => {
  it('valide la configuration serveur et applique le quota par défaut (H-15)', async () => {
    const { getServerEnv } = await import('./env');
    const env = getServerEnv();
    expect(env.STORAGE_QUOTA_BYTES).toBe(996_147_200);
    expect(getServerEnv()).toBe(env); // mise en cache
  });

  it('refuse un OWNER_USER_ID invalide et un secret trop court', async () => {
    vi.stubEnv('OWNER_USER_ID', 'pas-un-uuid');
    vi.stubEnv('CRON_SECRET', 'court');
    const { getServerEnv } = await import('./env');
    expect(() => getServerEnv()).toThrow(/OWNER_USER_ID.*CRON_SECRET|CRON_SECRET.*OWNER_USER_ID/);
  });

  it('valide les variables publiques', async () => {
    const { getPublicEnv } = await import('./env');
    expect(getPublicEnv().NEXT_PUBLIC_SUPABASE_URL).toBe('http://127.0.0.1:54321');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'pas une url');
    expect(() => getPublicEnv()).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
  });
});
