# DEVOPS — Git, CI/CD, Environnements et Sauvegardes

## 1. Conventions Git et Versionnement

- **Stratégie de branches** :
  - `main` : Branche de production protégée (déploiement automatique Vercel Production après validation CI).
  - `develop` : Branche d'intégration (déploiement Vercel Preview).
  - `feat/<module>-<description>`, `fix/<module>-<description>`, `docs/<sujet>` : Branches de travail courtes.
- **Conventional Commits obligatoires** (vérifiés en CI via Commitlint) :
  - Format : `<type>(<scope>): <description en français ou anglais>`
  - Types autorisés : `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`.
  - Scopes recommandés : `academics`, `documents`, `ai`, `planner`, `progress`, `assessments`, `automation`, `db`, `worker`, `ui`.
- **Semantic Versioning (`SemVer`)** :
  - `0.x.y` durant le développement pré-MVP.
  - `1.0.0` lors de la mise en production complète du MVP validé.
- **Maintenance des dépendances** :
  - **Dependabot** configuré (`.github/dependabot.yml`) avec vérification hebdomadaire pour `npm` (via `pnpm`), `pip` (Worker Python) et `github-actions`, regroupant les mises à jour mineures/patch ; **les mises à jour majeures sont ignorées** tant qu'une ADR ne les autorise pas (ADR-015).
- **Runtime** : Node.js 22 LTS (`.nvmrc`, champ `engines`), pnpm 9 (champ `packageManager`), versions exactes dans `package.json` (ADR-015).

---

## 2. Pipeline CI/CD (GitHub Actions)

```mermaid
flowchart LR
    PR["Push / Pull Request<br/>(feat/* -> develop -> main)"]
    LINT["Job 1 : Qualité & Typage<br/>pnpm lint (ESLint)<br/>pnpm format:check (Prettier)<br/>pnpm typecheck (tsc --noEmit)"]
    UNIT["Job 2 : Tests Unitaires & Intégration<br/>pnpm test:unit (Vitest)"]
    BUILD["Job 3 : Build Next.js<br/>pnpm build"]
    E2E["Job 4 : Tests E2E<br/>Playwright sur Preview / Conteneur"]
    MIG["Job 5 : Migrations DB (main uniquement)<br/>pnpm db:migrate (drizzle-kit)"]
    DEPLOY["Déploiement Vercel Production<br/>+ Notification Sentry Release"]

    PR --> LINT --> UNIT --> BUILD --> E2E
    E2E -->| Branche main | MIG --> DEPLOY
```

**Budget de minutes (OPEN-013)** : si le dépôt est privé, le palier gratuit de GitHub Actions est limité (2 000 min/mois). La CI est donc **à étages** : sur les branches de travail, E2E Chromium Desktop + Mobile uniquement ; matrice complète (3 navigateurs × 3 tailles + axe-core) sur `develop` et `main`. Les tests d'intégration utilisent la pile Supabase locale (Docker, images mises en cache).

### 2.1 Workflows planifiés

| Workflow | Déclencheur | Rôle |
| :--- | :--- | :--- |
| `automation-cron.yml` | `schedule: '7 * * * *'` + `workflow_dispatch` | Appelle `POST $APP_URL/api/cron/automation` avec `Authorization: Bearer $CRON_SECRET` ; échec → notification GitHub. Maintient aussi l'activité du projet Supabase (ADR-024). |
| Cron Vercel (`vercel.json`) | Quotidien, 02:30 UTC | Secours du précédent (le plan Hobby n'autorise qu'une exécution par jour). |
| `backup.yml` | Quotidien, 02:00 UTC + `workflow_dispatch` | Sauvegarde chiffrée de la base (§5.1). |

Un dépôt sans activité pendant une longue période peut voir ses workflows planifiés désactivés par GitHub : vérification mensuelle (RSK-03).

---

## 3. Gestion des Environnements

| Environnement | Branche Git | Base Supabase | Hébergement | Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Development** | Locale | Instance locale Supabase CLI ou projet Supabase Dev | `localhost:3000` + Worker Python local | Développement quotidien et tests |
| **Preview** | Pull Requests & `develop` | Projet Supabase Staging/Dev | Vercel Preview URLs | Recette fonctionnelle et tests Playwright |
| **Production** | `main` | Projet Supabase Production | Vercel Production (`*.vercel.app` ; domaine personnalisé optionnel, seul poste payant) + Worker Prod | Utilisation réelle quotidienne UGANC |

> Le palier gratuit Supabase limite le nombre de projets actifs et met en pause un projet inactif 7 jours : le développement et les tests d'intégration utilisent la **pile locale Supabase CLI** (Docker) ; un projet distant de Staging n'est créé que si nécessaire (il sera mis en pause sans trafic).

---

## 4. Migrations de Base de Données Sûres

1. Toute évolution de schéma est modifiée dans `src/db/schema/*.ts`.
2. Génération du fichier SQL via `pnpm drizzle-kit generate` (jamais de `drizzle-kit push` directement sur la production).
3. Revue systématique du fichier SQL généré dans `src/db/migrations/` pour vérifier l'absence de `DROP COLUMN` / `DROP TABLE` destructif non souhaité.
4. Application automatique avant le déploiement production via `pnpm drizzle-kit migrate` en CI/CD.

---

## 5. Stratégie de Sauvegarde et Procédure de Restauration

### 5.1 Sauvegardes automatiques (3 niveaux)
1. **Sauvegarde native Supabase** : **non incluse dans le plan gratuit** (ECART-04) ; elle n'est pas comptée dans la stratégie de sauvegarde.
2. **Export logique automatisé (GitHub Actions Cron quotidien à 02:00 UTC)** :
   - Exécute `pg_dump --format=custom --no-owner` sur la base de production (client PostgreSQL de version **≥ celle du serveur** installé dans le runner), chiffre l'archive avec GPG (`BACKUP_ENCRYPTION_PASSPHRASE`) et la stocke dans un stockage externe sécurisé avec rétention de 30 jours. Les artefacts GitHub ne conviennent que pour de petites bases (quota de stockage limité sur un dépôt privé gratuit).
   - **Fichiers Storage** : non couverts par `pg_dump`. Stratégie à trancher (OPEN-012) : copie chiffrée périodique du bucket hors GitHub Artifacts, ou export ZIP manuel assumé comme seule sauvegarde des fichiers.
3. **Export ZIP manuel à la demande** : Disponible à tout moment depuis *Paramètres → Sauvegarde & Export* (`GET /api/export/zip`).

### 5.2 Procédure de restauration testée
1. **Restauration partielle (notes ou document supprimé)** : Extraction depuis l'archive ZIP manuelle la plus récente et réimportation via l'interface ACADEX.
2. **Restauration complète après sinistre** :
   - Provisionner une nouvelle base PostgreSQL Supabase et appliquer les migrations (`pnpm db:migrate`).
   - Déchiffrer le dernier dump (`gpg -d backup.dump.gpg > backup.dump`).
   - Restaurer les données : `pg_restore --clean --if-exists --no-owner -d "$DIRECT_URL" backup.dump`.
   - Réuploader le dossier `documents/` de l'archive ZIP vers le bucket privé `acadex-documents` et vérifier la cohérence des chemins `storage_path`.
