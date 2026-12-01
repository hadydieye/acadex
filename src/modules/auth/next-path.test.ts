import { describe, expect, it } from 'vitest';
import { safeNextPath } from './next-path';

describe('safeNextPath (FR-AUTH-003, NFR-SEC-011)', () => {
  it('TC-AUTH-005 — ignore une URL externe et renvoie vers /', () => {
    expect(safeNextPath('https://evil.example')).toBe('/');
  });

  it.each([
    ['//evil.example/x'],
    ['/\\evil.example'],
    ['javascript:alert(1)'],
    ['evil.example'],
    ['/planner\n'],
    [''],
    [null],
    [undefined],
  ])('refuse %j', (value) => {
    expect(safeNextPath(value)).toBe('/');
  });

  it('accepte un chemin interne avec paramètres', () => {
    expect(safeNextPath('/planner?view=week#today')).toBe('/planner?view=week#today');
  });

  it('ne renvoie jamais vers les pages de connexion', () => {
    expect(safeNextPath('/login')).toBe('/');
    expect(safeNextPath('/auth/callback?code=x')).toBe('/');
  });

  it('respecte la valeur de repli', () => {
    expect(safeNextPath('https://x.y', '/academics')).toBe('/academics');
  });
});
