/**
 * Jeu de données `seed:test` (CRITERES §3) — base LOCALE uniquement.
 * Crée le propriétaire de test et un second compte « intrus » (tests NFR-SEC-002 / AC-AUTH-004).
 */
import { createClient } from '@supabase/supabase-js';
import postgres from 'postgres';
import { TEST_ACCOUNTS as ACCOUNTS } from '../tests/support/accounts';
import { loadScriptEnv, requireEnv } from './_env';

loadScriptEnv();

const url = requireEnv('NEXT_PUBLIC_SUPABASE_URL');
const directUrl = requireEnv('DIRECT_URL');
const isLocal = (u: string) => /(^|\/\/|@)(127\.0\.0\.1|localhost)(:|\/|$)/.test(u);
if (!isLocal(url) || !isLocal(directUrl)) {
  console.error('seed:test refuse de s’exécuter hors d’une base locale.');
  process.exit(1);
}

const TEST_ACCOUNTS = {
  owner: { ...ACCOUNTS.owner, fullName: 'Propriétaire Test' },
  intruder: { ...ACCOUNTS.intruder, fullName: 'Intrus Test' },
} as const;

const admin = createClient(url, requireEnv('SUPABASE_SERVICE_ROLE_KEY'), {
  auth: { autoRefreshToken: false, persistSession: false },
});
const sql = postgres(directUrl, { max: 1, onnotice: () => {} });

async function ensureUser(
  account: (typeof TEST_ACCOUNTS)[keyof typeof TEST_ACCOUNTS],
): Promise<string> {
  const { data: list, error: listError } = await admin.auth.admin.listUsers({
    page: 1,
    perPage: 200,
  });
  if (listError) throw listError;
  let id = list.users.find((u) => u.email === account.email)?.id;
  if (!id) {
    const { data, error } = await admin.auth.admin.createUser({
      email: account.email,
      password: account.password,
      email_confirm: true,
    });
    if (error || !data.user) throw error ?? new Error('création impossible');
    id = data.user.id;
  }
  await sql`insert into public.profiles (id, full_name) values (${id}, ${account.fullName})
            on conflict (id) do update set full_name = excluded.full_name`;
  return id;
}

try {
  const ownerId = await ensureUser(TEST_ACCOUNTS.owner);
  const intruderId = await ensureUser(TEST_ACCOUNTS.intruder);
  console.log(`OWNER_USER_ID=${ownerId}`);
  console.log(`TEST_INTRUDER_USER_ID=${intruderId}`);
} finally {
  await sql.end();
}
