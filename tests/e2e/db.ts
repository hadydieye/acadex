import postgres from 'postgres';
import { TEST_ACCOUNTS } from '../support/accounts';

/**
 * Accès direct à la base locale de test pour préparer les scénarios E2E (jamais la production :
 * `seed:test` refuse de tourner hors local, et ces comptes n'existent que là).
 */
function connect() {
  try {
    process.loadEnvFile('.env.local');
  } catch {
    // CI : variables déjà exportées.
  }
  const url = process.env.DIRECT_URL;
  if (!url) throw new Error('DIRECT_URL est requis pour les tests E2E du cursus.');
  return postgres(url, { max: 1, onnotice: () => {} });
}

/** Repart d'un cursus vide pour le propriétaire de test (cascade : tout le cursus). */
export async function resetOwnerAcademics(): Promise<void> {
  const sql = connect();
  try {
    await sql`
      delete from public.academic_years
      where user_id = (select id from auth.users where email = ${TEST_ACCOUNTS.owner.email})`;
  } finally {
    await sql.end();
  }
}
