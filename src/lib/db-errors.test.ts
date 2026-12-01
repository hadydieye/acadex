import { describe, expect, it } from 'vitest';
import { isUniqueViolation } from './db-errors';

describe('isUniqueViolation', () => {
  const pg = { code: '23505', constraint_name: 'subjects_name_unique_idx' };

  it('reconnaît l’erreur directe et l’erreur enveloppée par Drizzle', () => {
    expect(isUniqueViolation(pg)).toBe(true);
    expect(isUniqueViolation(new Error('wrapped', { cause: pg }))).toBe(true);
  });

  it('filtre sur la contrainte demandée', () => {
    expect(isUniqueViolation(pg, 'subjects_name_unique_idx')).toBe(true);
    expect(isUniqueViolation(pg, 'chapters_title_unique_idx')).toBe(false);
  });

  it('ignore les autres erreurs', () => {
    expect(isUniqueViolation({ code: '23503' })).toBe(false);
    expect(isUniqueViolation(new Error('x'))).toBe(false);
    expect(isUniqueViolation(null)).toBe(false);
  });
});
