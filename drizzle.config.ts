import { defineConfig } from 'drizzle-kit';

// Les migrations utilisent la connexion directe (port 5432), jamais le pooler (ARCHITECTURE §4.3).
try {
  process.loadEnvFile('.env.local');
} catch {
  // Pas de fichier local : les variables viennent de l'environnement (CI).
}

// `generate` n'a pas besoin de base ; `migrate`, `check` et `studio` exigent DIRECT_URL.
const url = process.env.DIRECT_URL ?? '';

export default defineConfig({
  schema: [
    './src/db/schema/profiles.ts',
    './src/db/schema/academics.ts',
    './src/db/schema/documents.ts',
    './src/db/schema/planner.ts',
    './src/db/schema/learning.ts',
    './src/db/schema/system.ts',
  ],
  out: './src/db/migrations',
  dialect: 'postgresql',
  dbCredentials: { url },
  schemaFilter: ['public'],
  strict: true,
  verbose: true,
});
