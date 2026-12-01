import { describe, expect, it } from 'vitest';
import { classifyRoute } from './routes';

describe('classifyRoute (NFR-SEC-001)', () => {
  it.each([
    ['/api/health', 'public-api'],
    ['/api/cron/automation', 'system-api'],
    ['/api/webhooks/worker-callback', 'system-api'],
    ['/login', 'public-page'],
    ['/login/reset', 'public-page'],
    ['/login/update-password', 'public-page'],
    ['/auth/callback', 'public-page'],
    ['/acces-refuse', 'forbidden-page'],
    ['/', 'protected'],
    ['/planner', 'protected'],
    ['/loginx', 'protected'],
    ['/api/healthz', 'protected'],
    ['/api/export/zip', 'protected'],
    ['/api/cron', 'protected'],
  ] as const)('%s → %s', (path, kind) => {
    expect(classifyRoute(path)).toBe(kind);
  });
});
