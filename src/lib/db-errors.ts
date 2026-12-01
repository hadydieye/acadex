/**
 * Détection des erreurs PostgreSQL remontées par postgres.js, éventuellement enveloppées par
 * Drizzle (`cause`).
 */
function pgError(err: unknown): { code?: string; constraint_name?: string } | null {
  let current: unknown = err;
  for (let depth = 0; depth < 5 && current; depth++) {
    if (typeof current === 'object' && current !== null && 'code' in current) {
      const code = (current as { code?: unknown }).code;
      if (typeof code === 'string' && /^[0-9A-Z]{5}$/.test(code)) {
        return current as { code?: string; constraint_name?: string };
      }
    }
    current = (current as { cause?: unknown }).cause;
  }
  return null;
}

/** Violation d'unicité (23505), éventuellement sur une contrainte ou un index précis. */
export function isUniqueViolation(err: unknown, constraint?: string): boolean {
  const pg = pgError(err);
  if (pg?.code !== '23505') return false;
  return constraint === undefined || pg.constraint_name === constraint;
}
