/**
 * Provisionnement du propriétaire unique (SECURITY §2, ADR-014, ADR-022).
 * Crée l'utilisateur Supabase Auth **déjà confirmé** et sa ligne `profiles`, puis affiche
 * l'identifiant à reporter dans OWNER_USER_ID. Idempotent : réutilise un compte existant.
 *
 * Usage :
 *   OWNER_EMAIL=… OWNER_PASSWORD=… OWNER_FULL_NAME="Prénom Nom" pnpm seed:owner
 * Le mot de passe n'est jamais écrit sur disque ni journalisé.
 */
import { createClient } from '@supabase/supabase-js';
import postgres from 'postgres';
import { loadScriptEnv, requireEnv } from './_env';

loadScriptEnv();

const email = requireEnv('OWNER_EMAIL');
const password = requireEnv('OWNER_PASSWORD');
const fullName = requireEnv('OWNER_FULL_NAME');
if (password.length < 12) {
  console.error('Le mot de passe doit contenir au moins 12 caractères (H-02).');
  process.exit(1);
}

const admin = createClient(
  requireEnv('NEXT_PUBLIC_SUPABASE_URL'),
  requireEnv('SUPABASE_SERVICE_ROLE_KEY'),
  {
    auth: { autoRefreshToken: false, persistSession: false },
  },
);

async function findUserIdByEmail(target: string): Promise<string | null> {
  for (let page = 1; page < 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 100 });
    if (error) throw error;
    const found = data.users.find((u) => u.email?.toLowerCase() === target.toLowerCase());
    if (found) return found.id;
    if (data.users.length < 100) return null;
  }
  return null;
}

let userId = await findUserIdByEmail(email);
if (userId) {
  console.log('Compte existant réutilisé.');
} else {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user) {
    console.error(`Création du compte impossible : ${error?.message ?? 'réponse vide'}`);
    process.exit(1);
  }
  userId = data.user.id;
  console.log('Compte propriétaire créé (e-mail confirmé).');
}

const sql = postgres(requireEnv('DIRECT_URL'), { max: 1, onnotice: () => {} });
try {
  await sql`
    insert into public.profiles (id, full_name)
    values (${userId}, ${fullName})
    on conflict (id) do update set full_name = excluded.full_name
  `;
} finally {
  await sql.end();
}

console.log(`\nOWNER_USER_ID=${userId}\n`);
console.log('Reportez cette valeur dans .env.local (développement) ou dans Vercel (production).');
