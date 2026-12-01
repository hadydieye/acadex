import { createClient } from '@supabase/supabase-js';
import postgres from 'postgres';

try {
  process.loadEnvFile('.env.local');
} catch {
  // CI : variables déjà exportées.
}

export function env(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Variable manquante pour les tests d'intégration : ${name}`);
  return v;
}

export const sql = postgres(env('DIRECT_URL'), { max: 2, onnotice: () => {} });

export function anonClient() {
  return createClient(env('NEXT_PUBLIC_SUPABASE_URL'), env('NEXT_PUBLIC_SUPABASE_ANON_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function signedInClient(email: string, password: string) {
  const client = anonClient();
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.user) throw error ?? new Error('connexion impossible');
  return { client, userId: data.user.id };
}

/** Premier résultat d'une requête, ou erreur explicite si aucune ligne. */
export async function firstRow<T>(query: Promise<T[]>): Promise<T> {
  const rows = await query;
  const row = rows[0];
  if (row === undefined) throw new Error('Requête sans résultat');
  return row;
}
