# ACADEX

Espace de travail académique personnel, privé et intelligent (PWA) — Modular Monolith Next.js 15 + Supabase.
Utilisateur unique : son propriétaire (Licence 1 IA & Analyse Prédictive, UGANC).

La **documentation de référence** est dans [`docs/`](./docs/README.md). Ordre de préséance en cas de doute (ADR-012) :
[DECISIONS](./docs/DECISIONS.md) > [cahier des charges](./docs/CAHIER_DES_CHARGES.md) > documents techniques > PRD.

## État d'avancement

| Phase | Contenu                                                                                        | État                      |
| :---- | :--------------------------------------------------------------------------------------------- | :------------------------ |
| 1     | Socle : outillage, design system, schéma complet + migrations, RLS, authentification, coquille | **En cours de livraison** |
| 2     | Gestion académique, éditeur Tiptap, noyau de progression                                       | À venir                   |
| 3     | Documents, worker Python, recherche, notifications, cron                                       | À venir                   |
| 4     | Planificateur                                                                                  | À venir                   |
| 5     | Évaluations, progrès, assistant IA (0 $)                                                       | À venir                   |
| 6     | Automatisations, exports, PWA, production                                                      | À venir                   |

## Prérequis

- Node.js **22 LTS** et pnpm **9** (ADR-015) — `mise install` lit `mise.toml`, sinon `.nvmrc`.
- Docker (pile Supabase locale).
- Python 3.11 + Tesseract `fra` (worker, à partir de la phase 3).

## Démarrage local

```bash
pnpm install
pnpm supabase:start                 # pile Supabase locale (Docker)
pnpm exec supabase status -o env    # URL et clés locales
cp .env.example .env.local          # puis renseigner les valeurs affichées
pnpm db:migrate                     # extensions, schéma, RLS, files PGMQ, bucket
pnpm verify:rls                     # contrôle NFR-SEC-003
pnpm seed:test                      # comptes de test locaux → copier OWNER_USER_ID dans .env.local
pnpm dev
```

Production : le compte propriétaire est créé par
`OWNER_EMAIL=… OWNER_PASSWORD=… OWNER_FULL_NAME="…" pnpm seed:owner`, qui affiche l'`OWNER_USER_ID` à reporter dans Vercel.
Le rôle du worker se crée sans connexion : l'activer par environnement avec
`ALTER ROLE acadex_worker WITH LOGIN PASSWORD '…';` (ADR-014).

> Réseau à forte latence : si `next build` échoue en récupérant les polices Google (`AggregateError ETIMEDOUT`),
> exportez `NODE_OPTIONS=--network-family-autoselection-attempt-timeout=2000`.

## Scripts

| Script                                         | Rôle                                                                |
| :--------------------------------------------- | :------------------------------------------------------------------ |
| `pnpm dev` / `build` / `start`                 | Application                                                         |
| `pnpm check`                                   | lint + format + typage + tests unitaires (avant chaque PR)          |
| `pnpm test` / `test:coverage`                  | Tests unitaires Vitest (co-localisés `*.test.ts`)                   |
| `pnpm test:integration`                        | Tests sur la base locale (`tests/integration`)                      |
| `pnpm test:e2e`                                | Playwright, 3 tailles d'écran (`ACADEX_E2E_FULL=1` : 3 navigateurs) |
| `pnpm db:generate` / `db:migrate` / `db:check` | Migrations Drizzle (+ SQL manuel versionné)                         |
| `pnpm verify:rls`                              | Vérification RLS                                                    |
| `pnpm seed:owner` / `seed:test`                | Provisionnement                                                     |
| `pnpm docs:matrix`                             | Régénère et contrôle la matrice de traçabilité                      |

## Organisation

```text
src/app/          routes Next.js (App Router) : (auth), (workspace), api
src/components/   ui (primitives shadcn), layout (coquille), shared
src/modules/      modules métier — API publique via index.ts uniquement
src/db/           schéma Drizzle, migrations, gardes requireOwnerSession() / requireSystemContext()
src/lib/          env, erreurs, ActionResult, logger, horloge, CSP, clients Supabase
scripts/          migrate, seed-owner, seed-test, verify-rls
tests/            integration, e2e, support
supabase/         configuration de la pile locale
```

## Règles essentielles

- Aucune bibliothèque hors [TRD](./docs/TRD.md) / [DECISIONS §4](./docs/DECISIONS.md) ; versions exactes figées.
- Toute Server Action : Zod → `requireOwnerSession()` → service → `ActionResult<T>`. Chaque requête Drizzle filtre sur `user_id` : **RLS ne filtre pas Drizzle** (ADR-014).
- Couleurs uniquement via les tokens de `src/app/globals.css` (règle ESLint).
- Conventional Commits ; branches `feat/<module>-<sujet>` → `develop` → `main`.
