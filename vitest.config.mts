import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const alias = {
  '@': fileURLToPath(new URL('./src', import.meta.url)),
  // `server-only` lève une erreur hors du runtime React Server : neutralisé pour les tests Node.
  'server-only': fileURLToPath(new URL('./tests/support/empty-module.ts', import.meta.url)),
};

export default defineConfig({
  resolve: { alias },
  test: {
    coverage: {
      provider: 'v8',
      // NFR-MAINT-002 : règles métier et algorithmes. L'infrastructure (clients Supabase, client
      // Drizzle, services et repositories adossés à la base, composants) est couverte par les
      // tests d'intégration et E2E ; les règles pures des modules restent dans des fichiers
      // dédiés, couverts ici.
      include: [
        'src/modules/**/*.ts',
        'src/lib/{action,clock,csp,db-errors,env,errors,logger}.ts',
        'src/db/context.ts',
      ],
      exclude: [
        'src/modules/**/*.test.ts',
        'src/modules/**/actions.ts',
        'src/modules/**/queries.ts',
        'src/modules/**/service.ts',
        'src/modules/**/repository.ts',
        'src/modules/**/components/**',
        'src/modules/**/index.ts',
      ],
      thresholds: { lines: 85, branches: 85 },
    },
    projects: [
      {
        resolve: { alias },
        test: {
          name: 'unit',
          environment: 'node',
          include: ['src/**/*.test.ts'],
          env: { TZ: 'UTC' },
        },
      },
      {
        resolve: { alias },
        test: {
          name: 'integration',
          environment: 'node',
          include: ['tests/integration/**/*.test.ts'],
          testTimeout: 30_000,
          fileParallelism: false,
          env: { TZ: 'UTC' },
        },
      },
    ],
  },
});
