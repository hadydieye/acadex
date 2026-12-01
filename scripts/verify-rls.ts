/**
 * Vérification automatique de RLS (NFR-SEC-003, TC-NFR-SEC-003) :
 *  1. chaque table de `public` a RLS activé ET forcé ;
 *  2. chaque table a au moins une politique pour `authenticated` fondée sur auth.uid() ;
 *  3. le rôle `anon` n'a aucun privilège sur les tables de `public` ;
 *  4. une requête REST avec la clé anon ne renvoie aucune ligne.
 */
import postgres from 'postgres';
import { loadScriptEnv, requireEnv } from './_env';

loadScriptEnv();

const sql = postgres(requireEnv('DIRECT_URL'), { max: 1, onnotice: () => {} });
const failures: string[] = [];

try {
  const tables = await sql<{ table: string; rls: boolean; forced: boolean }[]>`
    select c.relname as table, c.relrowsecurity as rls, c.relforcerowsecurity as forced
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r'
    order by c.relname
  `;
  if (tables.length === 0) failures.push('Aucune table dans public : migrations non appliquées ?');

  const policies = await sql<{ table: string; qual: string | null; check: string | null }[]>`
    select tablename as table, qual, with_check as check
    from pg_policies
    where schemaname = 'public' and 'authenticated' = any(roles)
  `;

  const anonGrants = await sql<{ table: string; privilege: string }[]>`
    select table_name as table, privilege_type as privilege
    from information_schema.role_table_grants
    where table_schema = 'public' and grantee = 'anon'
  `;

  for (const t of tables) {
    if (!t.rls) failures.push(`${t.table} : RLS désactivé`);
    if (!t.forced) failures.push(`${t.table} : RLS non forcé`);
    const own = policies.filter((p) => p.table === t.table);
    const usesUid = own.some((p) => `${p.qual ?? ''} ${p.check ?? ''}`.includes('auth.uid()'));
    if (!usesUid)
      failures.push(`${t.table} : aucune politique authenticated fondée sur auth.uid()`);
  }
  for (const g of anonGrants) failures.push(`${g.table} : privilège ${g.privilege} accordé à anon`);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && anonKey) {
    for (const t of tables) {
      const res = await fetch(`${url}/rest/v1/${t.table}?select=*&limit=1`, {
        headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
      });
      if (res.ok) {
        const rows = (await res.json()) as unknown[];
        if (rows.length > 0) failures.push(`${t.table} : lisible avec la clé anon`);
      }
    }
  } else {
    console.warn('Clé anon absente : contrôle REST ignoré.');
  }

  console.log(`${tables.length} tables contrôlées.`);
} finally {
  await sql.end();
}

if (failures.length > 0) {
  console.error(`\n${failures.length} non-conformité(s) RLS :`);
  for (const f of failures) console.error(` - ${f}`);
  process.exit(1);
}
console.log('OK : RLS conforme sur toutes les tables.');
