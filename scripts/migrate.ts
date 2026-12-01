/**
 * Applique les migrations (Drizzle + SQL manuel) sur DIRECT_URL (DEVOPS §4).
 * Usage : pnpm db:migrate
 */
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';

try {
  process.loadEnvFile('.env.local');
} catch {
  // Variables fournies par l'environnement (CI).
}

const url = process.env.DIRECT_URL;
if (!url) {
  console.error('DIRECT_URL est requis.');
  process.exit(1);
}

const client = postgres(url, { max: 1, onnotice: () => {} });
try {
  await migrate(drizzle(client), { migrationsFolder: './src/db/migrations' });
  console.log('Migrations appliquées.');
} finally {
  await client.end();
}
