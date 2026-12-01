import { describe, expect, it } from 'vitest';
import { newPasswordSchema, signInSchema } from './schema';

describe('schémas d’authentification', () => {
  it('TC-AUTH-006 (règle) — refuse un mot de passe de 8 caractères', () => {
    const r = newPasswordSchema.safeParse({ newPassword: 'abcdefgh', confirmPassword: 'abcdefgh' });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toBe('12 caractères minimum.');
  });

  it('accepte 12 caractères identiques à la confirmation', () => {
    expect(
      newPasswordSchema.safeParse({ newPassword: 'a'.repeat(12), confirmPassword: 'a'.repeat(12) })
        .success,
    ).toBe(true);
  });

  it('refuse une confirmation différente', () => {
    const r = newPasswordSchema.safeParse({
      newPassword: 'a'.repeat(12),
      confirmPassword: 'b'.repeat(12),
    });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(['confirmPassword']);
  });

  it('exige une adresse e-mail valide', () => {
    expect(signInSchema.safeParse({ email: 'pas-un-email', password: 'x' }).success).toBe(false);
    expect(signInSchema.safeParse({ email: ' moi@acadex.test ', password: 'x' }).success).toBe(
      true,
    );
  });
});
