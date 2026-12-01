import { describe, expect, it } from 'vitest';
import { isValidTimezone, updateProfileSchema } from './schema';

describe('updateProfileSchema (CAM-11)', () => {
  const valid = {
    fullName: 'Prénom Nom',
    university: 'UGANC',
    program: 'Licence 1 — Intelligence Artificielle et Analyse Prédictive',
    timezone: 'Africa/Conakry',
  };

  it('accepte un profil valide', () => {
    expect(updateProfileSchema.safeParse(valid).success).toBe(true);
  });

  it('refuse un fuseau inconnu et un nom trop court', () => {
    const r = updateProfileSchema.safeParse({ ...valid, fullName: 'A', timezone: 'Mars/Olympus' });
    expect(r.error?.issues.map((i) => i.path[0]).sort()).toEqual(['fullName', 'timezone']);
  });

  it('isValidTimezone', () => {
    expect(isValidTimezone('Europe/Paris')).toBe(true);
    expect(isValidTimezone('pas/un/fuseau')).toBe(false);
  });
});
