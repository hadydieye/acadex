import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FlatCompat } from '@eslint/eslintrc';
import tseslint from 'typescript-eslint';

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

const MODULES = [
  'auth',
  'search',
  'notifications',
  'dashboard',
  'academics',
  'documents',
  'ai-assistant',
  'planner',
  'progress',
  'assessments',
  'automation',
  'settings',
];

export default tseslint.config(
  {
    ignores: [
      '.next/**',
      'node_modules/**',
      'coverage/**',
      'playwright-report/**',
      'test-results/**',
      'src/db/migrations/**',
      'docs/**',
      'worker/**',
      'next-env.d.ts',
    ],
  },
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  {
    rules: {
      'no-console': 'error',
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  // Frontières du Modular Monolith (NFR-MAINT-003, ARCHITECTURE §1) : un module n'est importé
  // que par son index.ts ; repositories et accès base interdits hors de leur module.
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/modules/**', 'src/db/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: MODULES.flatMap((m) => [
                `@/modules/${m}/repository`,
                `@/modules/${m}/service`,
              ]),
              message: "Passez par l'API publique du module (@/modules/<module>).",
            },
          ],
        },
      ],
    },
  },
  ...MODULES.map((m) => ({
    files: [`src/modules/${m}/**/*.{ts,tsx}`],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: MODULES.filter((o) => o !== m).flatMap((o) => [`@/modules/${o}/*`]),
              message:
                "Un module n'importe un autre module que via son index.ts (@/modules/<module>).",
            },
          ],
        },
      ],
    },
  })),
  // Composants client : jamais d'accès base (README, règle d'or n°2).
  {
    files: ['src/components/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/db', '@/db/*', 'drizzle-orm', 'drizzle-orm/*', 'postgres'],
              message: 'Accès base interdit dans les composants.',
            },
            {
              group: ['@/lib/supabase/admin'],
              message: 'La clé service_role est réservée au serveur.',
            },
          ],
        },
      ],
    },
  },
  // Couleurs : tokens uniquement (NFR-UI-001).
  {
    files: ['src/app/**/*.tsx', 'src/components/**/*.tsx', 'src/modules/**/*.tsx'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Literal[value=/#[0-9a-fA-F]{3,8}\\b|rgba?\\(|hsla?\\(/]',
          message: 'Couleur en dur interdite : utilisez les tokens Obsidian Champagne.',
        },
        {
          selector: 'TemplateElement[value.raw=/#[0-9a-fA-F]{3,8}\\b|rgba?\\(|hsla?\\(/]',
          message: 'Couleur en dur interdite : utilisez les tokens Obsidian Champagne.',
        },
      ],
    },
  },
  {
    files: ['scripts/**/*.ts', '*.config.{ts,mts,mjs}', 'tests/**/*.ts'],
    rules: { 'no-console': 'off' },
  },
);
