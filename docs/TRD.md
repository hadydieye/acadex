# TRD — Spécifications Techniques et Contraintes d'Exécution

## 1. Matrice de Compatibilité de la Stack Technique

Toutes les technologies imposées ont été auditées pour vérifier leur interopérabilité sous **Next.js App Router** et **TypeScript strict**. Les versions majeures ci-dessous sont **figées** (ADR-015) : toute montée de version majeure exige une nouvelle ADR. Les bibliothèques complémentaires autorisées sont listées dans [DECISIONS §4](./DECISIONS.md) (ADR-016).

| Domaine | Technologie retenue | Version cible | Justification & Rôle technique |
| :--- | :--- | :--- | :--- |
| **Runtime & Langage** | Node.js + TypeScript | Node 22 LTS (ADR-015) / TS 5.x | Typage strict bout-en-bout (`strict: true`, `noUncheckedIndexedAccess: true`) |
| **Framework Full-Stack** | Next.js (App Router) + React | Next.js 15.x / React 19 | Rendu hybride RSC/Client, Server Actions, Route Handlers, PWA |
| **Gestionnaire de paquets** | pnpm | pnpm 9.x | Installation rapide, déterministe (`pnpm-lock.yaml`), économie disque |
| **Styling & UI** | Tailwind CSS + shadcn/ui + Lucide | Tailwind 3.4+ / Radix UI | Tokens CSS *Obsidian Champagne*, composants accessibles et personnalisables |
| **Éditeur riche** | Tiptap | Tiptap 2.x | Éditeur headless extensible (JSON/Markdown), compatible SSR/Client Next.js |
| **Formulaires & Validation** | React Hook Form + Zod | RHF 7.x / Zod 3.x | Schémas de validation partagés entre client et Server Actions |
| **État serveur client** | TanStack Query | v5.x | Cache optimiste, invalidation ciblée, polling léger des statuts d'extraction |
| **Visualisation & Calendrier** | Recharts + FullCalendar | Recharts 2.x / FC 6.x | Graphiques analytiques de maîtrise et vue calendrier hebdomadaire/mensuelle |
| **Dates** | date-fns + `@date-fns/tz` | v4.x | Manipulation immuable des dates, fuseaux horaires (`Africa/Conakry` / UTC) via `@date-fns/tz`, locale `fr` |
| **Base de données & Auth** | Supabase (PostgreSQL + Auth + Storage) | PostgreSQL 15+ | Stockage relationnel, FTS natif, authentification JWT/Cookies, buckets privés |
| **ORM** | Drizzle ORM + drizzle-kit + pilote `postgres` | Drizzle 0.x (version exacte figée) | Requêtes SQL type-safe sans surcharge runtime, migrations SQL versionnées |
| **Files d'attente** | Supabase Queues (PGMQ) | Extension `pgmq` | File transactionnelle persistante directement dans PostgreSQL |
| **Traitement documentaire** | Worker Python spécialisé | Python 3.11 | `fastapi` + `uvicorn`, `pymupdf` (fitz), `python-docx`, `python-pptx`, `pytesseract` + `tesseract-ocr-fra`, `charset-normalizer`, `psycopg` |
| **Architecture IA** | Hybride (FTS + Pont Manuel + API Free Tier) | N/A | Budget 0 $, zéro dépendance bloquante à un LLM externe |
| **Notifications** | Notifications internes + Resend | Resend SDK + SMTP | Centre de notifications en base + emails transactionnels (P1) ; SMTP de Supabase Auth pour les e-mails d'authentification (ADR-022) |
| **Observabilité & Qualité** | Sentry (P1) + ESLint + Prettier + Vitest + Playwright | Versions exactes figées à l'installation | Capture d'erreurs prod, lint strict, tests unitaires et E2E |
| **Hébergement & CI/CD** | Vercel + GitHub Actions | N/A | Déploiement continu frontend/backend Next.js + pipelines de vérification |

---

## 2. Analyse des Contraintes Techniques Critiques

### 2.1 Contrainte Vercel vs Worker Python Documentaire
- **Constat technique** : Les fonctions Serverless et Edge de Vercel sont optimisées pour Node.js/TypeScript avec des limites strictes de taille de bundle (250 Mo décompressé) et de durée d'exécution (bornée sur le plan Hobby gratuit ; valeur exacte à vérifier sur la documentation Vercel au moment du déploiement), et ne permettent pas d'embarquer les binaires système **Tesseract OCR**, **Poppler** ni un démon Python persistant.
- **Résolution retenue** :
  1. Le frontend et l'API métier résident sur **Vercel** (Next.js).
  2. L'ingestion documentaire dépose le fichier dans **Supabase Storage** et publie un message dans **PGMQ** (`document_extraction`).
  3. Un **Worker Python léger** dédié (hébergé sur un tier gratuit compatible Docker/Python tel que Hugging Face Spaces, Render Free Web Service réveillé par webhook, ou Railway/Fly.io minimal) consomme la file PGMQ par SQL direct (`pgmq.read` / `pgmq.delete`) avec un rôle PostgreSQL dédié et restreint (`acadex_worker`, ADR-014), extrait le texte, écrit le résultat dans PostgreSQL et met à jour le statut du document.

### 2.2 Contrainte PGMQ (File d'attente vs Exécuteur)
- **Constat technique** : `pgmq` stocke et verrouille des messages de manière transactionnelle dans PostgreSQL, mais n'exécute pas de code par lui-même.
- **Résolution retenue** :
  - **Pour les tâches TypeScript rapides** (automatisations déterministes, recalcul de maîtrise, rappels) : déclenchement **toutes les heures par un workflow GitHub Actions** (`automation-cron.yml`), avec un **cron Vercel quotidien de secours** (le plan Hobby n'autorise qu'une exécution quotidienne), appelant le Route Handler sécurisé `/api/cron/automation` qui dépile et traite les messages PGMQ (ADR-024).
  - **Pour le traitement documentaire Python** : lors de l'enqueue dans PGMQ, Next.js réveille le worker en appelant son endpoint `/process` (secret partagé `WORKER_WEBHOOK_SECRET`) **après l'envoi de la réponse, via `after()` de Next.js** — jamais par un appel non attendu, qui peut être interrompu à la fin d'une fonction serverless. Le rattrapage (messages restés en file pendant la veille du worker) est assuré par le cron horaire (AUTO-R11).

### 2.3 Cohérence Drizzle ORM et Supabase RLS (ADR-009, précisée par ADR-014)
- **Constat technique** : Une connexion PostgreSQL via Drizzle avec la chaîne de connexion propriétaire (`DATABASE_URL`) **n'est pas filtrée par les politiques RLS**. RLS ne constitue donc pas une barrière pour les requêtes applicatives.
- **Résolution retenue (option A)** :
  1. **Barrière applicative effective** : Drizzle s'exécute uniquement côté serveur (modules marqués `server-only`, jamais importés dans un composant client). Toute Server Action et tout Route Handler utilisateur appelle `requireOwnerSession()` (nom unique), qui vérifie la session Supabase Auth et `user.id === OWNER_USER_ID`, puis transmet le `userId` aux repositories. **Chaque requête de repository filtre explicitement sur `user_id`**, et toute référence reçue en entrée est vérifiée comme appartenant au même `user_id` (BR-002).
  2. **Contexte système** : le cron et le webhook du worker n'ont pas de session ; ils appellent `requireSystemContext()`, qui vérifie le secret (`CRON_SECRET` ou `X-Worker-Secret`) par comparaison en temps constant et renvoie `OWNER_USER_ID`.
  3. **Barrière base de données** : RLS activé et forcé sur 100 % des tables, révocation de `anon`, politiques `auth.uid() = user_id` pour `authenticated`. Elle protège les accès directs (clé `anon`, PostgREST, Storage), contrôlée en CI par `scripts/verify-rls.ts`.
  4. **Clé `service_role`** : usage limité à la suppression du compte, à la purge Storage (AUTO-R13), à la lecture des fichiers pour l'export ZIP et au provisionnement (`seed-owner`).
  5. **Worker** : rôle PostgreSQL dédié `acadex_worker` (lecture/suppression des messages de `document_extraction`, mise à jour des seules colonnes d'extraction de `documents` et écriture de `document_pages`, lecture de `subjects`/`chapters`).
  6. **Migrations** : `drizzle-kit` génère des migrations SQL déterministes dans `src/db/migrations/`, complétées par du SQL manuel versionné (RLS, configuration FTS, files PGMQ, triggers `updated_at`, rôle du worker), appliquées via CI/CD ou CLI avant déploiement.

### 2.4 Contrainte Budget IA = 0 $ et Quotas Gratuits
- **Constat technique** : Les offres gratuites d'API LLM (ex. Google AI Studio Gemini Flash Free Tier ou Groq Free Tier) imposent des plafonds stricts (requêtes par minute/jour) et peuvent évoluer.
- **Résolution retenue** :
  - Le cœur de l'Assistant IA fonctionne **100 % hors API payante** : recherche FTS PostgreSQL sur les documents de l'utilisateur + assemblage de prompts structurés prêts à copier vers ChatGPT/Gemini Web + parseur d'import de réponses.
  - Les appels API directs restent **strictement optionnels**, encadrés par un compteur de quota local en base (`ai_quota_usage`) et un fallback automatique immédiat vers le mode manuel en cas d'erreur `429 Too Many Requests` ou de quota atteint.

---

## 3. Exigences Non-Fonctionnelles (NFR)

| Catégorie | Exigence mesurable | Mécanisme de mise en œuvre |
| :--- | :--- | :--- |
| **Performance UI** | First Contentful Paint (FCP) < 1,5 s ; navigation inter-modules < 300 ms | React Server Components, streaming Suspense, cache TanStack Query |
| **Recherche** | Recherche plein texte sur 1 000 pages de cours < 250 ms | Index GIN PostgreSQL sur `document_pages.search_vector` et `notes.search_vector` (configuration `french_unaccent`, ADR-017) |
| **Disponibilité** | Fonctionnement complet des fonctions locales même sans API IA externe | Architecture IA hybride découplée |
| **Sécurité** | Zéro fuite de clé secrète côté client ; 0 accès public non authentifié | Variables serveur sans préfixe `NEXT_PUBLIC_`, RLS strict, inscription désactivée |
| **Responsive & PWA** | Utilisable de 360 px (mobile) à 2560 px (desktop) ; installable sur écran d'accueil | Tailwind breakpoints, manifest PWA, Service Worker minimal (assets statiques) |
| **Intégrité des données** | Sauvegarde automatisée quotidienne + export ZIP complet à la demande | pg_dump automatisé via GitHub Actions + générateur ZIP streaming côté serveur ; sauvegarde des fichiers Storage : OPEN-012 |
