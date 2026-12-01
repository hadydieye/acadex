import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { buildCsp } from './csp';
import { AppError, HTTP_STATUS, NotFoundError } from './errors';
import { fixedClock } from './clock';
import { redact } from './logger';
import { zodFieldErrors } from './action';
import { initialsOf } from '@/modules/settings/queries';

describe('buildCsp (NFR-SEC-009)', () => {
  it('production : nonce, pas de unsafe-eval, Supabase autorisé', () => {
    const csp = buildCsp({
      nonce: 'abc',
      supabaseUrl: 'https://p.supabase.co/',
      isDev: false,
      isHttps: true,
    });
    expect(csp).toContain("script-src 'self' 'nonce-abc' 'strict-dynamic'");
    expect(csp).not.toContain('unsafe-eval');
    expect(csp).toContain("connect-src 'self' https://p.supabase.co wss://p.supabase.co");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain('upgrade-insecure-requests');
  });

  it('développement : unsafe-eval autorisé pour le rechargement à chaud', () => {
    expect(
      buildCsp({ nonce: 'n', supabaseUrl: 'http://127.0.0.1:54321', isDev: true, isHttps: false }),
    ).toContain("'unsafe-eval'");
  });

  it('production servie en HTTP (build local, CI) : pas de upgrade-insecure-requests', () => {
    const csp = buildCsp({
      nonce: 'n',
      supabaseUrl: 'http://127.0.0.1:54321',
      isDev: false,
      isHttps: false,
    });
    expect(csp).not.toContain('upgrade-insecure-requests');
    expect(csp).not.toContain('unsafe-eval');
  });
});

describe('erreurs applicatives', () => {
  it('associent chaque code à un statut HTTP', () => {
    expect(new NotFoundError().status).toBe(404);
    expect(new AppError('CONFLICT', 'x', { subCode: 'DUPLICATE_NAME' }).subCode).toBe(
      'DUPLICATE_NAME',
    );
    expect(HTTP_STATUS.QUOTA_EXCEEDED).toBe(429);
  });
});

describe('horloge injectable', () => {
  it('fige l’instant', () => {
    expect(fixedClock('2026-12-01T08:00:00Z').now().toISOString()).toBe('2026-12-01T08:00:00.000Z');
    expect(() => fixedClock('pas une date')).toThrow();
  });
});

describe('logger (NFR-SEC-012)', () => {
  it('masque les champs sensibles', () => {
    expect(
      redact({ module: 'auth', password: 'x', apiKey: 'k', extractedText: 't', count: 2 }),
    ).toEqual({
      module: 'auth',
      password: '[masqué]',
      apiKey: '[masqué]',
      extractedText: '[masqué]',
      count: 2,
    });
  });
});

describe('zodFieldErrors', () => {
  it('regroupe les messages par champ', () => {
    const r = z
      .object({ a: z.string().min(2, 'trop court'), b: z.number() })
      .safeParse({ a: 'x', b: 'y' });
    expect(r.success).toBe(false);
    if (!r.success) expect(Object.keys(zodFieldErrors(r.error))).toEqual(['a', 'b']);
  });
});

describe('initialsOf', () => {
  it.each([
    ['Mamadou Diallo', 'MD'],
    ['élodie', 'É'],
    ['  Aïssatou   Bah  Camara ', 'AC'],
  ])('%s → %s', (name, expected) => {
    expect(initialsOf(name)).toBe(expected);
  });
});

describe('logger — sortie JSON', () => {
  it('écrit une ligne JSON, erreurs sur stderr', async () => {
    const { logger } = await import('./logger');
    const out: string[] = [];
    const err: string[] = [];
    const so = vi
      .spyOn(process.stdout, 'write')
      .mockImplementation((c) => (out.push(String(c)), true));
    const se = vi
      .spyOn(process.stderr, 'write')
      .mockImplementation((c) => (err.push(String(c)), true));
    logger.info('ok', { module: 'm', action: 'a', durationMs: 3 });
    logger.debug('dbg', { module: 'm', action: 'a' });
    logger.warn('attention', { module: 'm', action: 'a', token: 'secret' });
    logger.error('ko', { module: 'm', action: 'a' });
    so.mockRestore();
    se.mockRestore();
    expect(JSON.parse(out[0] ?? '{}')).toMatchObject({ level: 'info', module: 'm', durationMs: 3 });
    expect(JSON.parse(err[0] ?? '{}')).toMatchObject({ level: 'warn', token: '[masqué]' });
    expect(err).toHaveLength(2);
  });
});
