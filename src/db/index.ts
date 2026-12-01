import 'server-only';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { getServerEnv } from '@/lib/env';
import * as schema from './schema';

/**
 * Client Drizzle côté serveur (ARCHITECTURE §4.3) : pooler transactionnel Supabase,
 * `prepare: false` pour la compatibilité PgBouncer/Supavisor.
 * ADR-014 : ce rôle n'est pas filtré par RLS — chaque repository filtre sur `user_id`.
 */
type Db = ReturnType<typeof drizzle<typeof schema>>;

const globalForDb = globalThis as unknown as { acadexDb?: Db };

function createDb(): Db {
  const client = postgres(getServerEnv().DATABASE_URL, { prepare: false, max: 5 });
  return drizzle(client, { schema, casing: 'snake_case' });
}

export function getDb(): Db {
  globalForDb.acadexDb ??= createDb();
  return globalForDb.acadexDb;
}

export type { Db };
