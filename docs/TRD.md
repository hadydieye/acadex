# TRD — Spécifications Techniques et Contraintes d'Exécution

## 1. Matrice de Compatibilité de la Stack Technique

Toutes les technologies imposées ont été auditées pour vérifier leur interopérabilité sous **Next.js App Router** et **TypeScript strict**.

| Domaine | Technologie retenue | Version cible | Justification & Rôle technique |
| :--- | :--- | :--- | :--- |
| **Runtime & Langage** | Node.js + TypeScript | Node 20 LTS / TS 5.x | Typage strict bout-en-bout (`strict: true`, `noUncheckedIndexedAccess: true`) |
| **Framework Full-Stack** | Next.js (App Router) | Next.js 15.x | Rendu hybride RSC/Client, Server Actions, Route Handlers, PWA |
| **Gestionnaire de paquets** | pnpm | pnpm 9.x | Installation rapide, déterministe (`pnpm-lock.yaml`), économie disque |
| **Styling & UI** | Tailwind CSS + shadcn/ui + Lucide | Tailwind 3.4+ / Radix UI | Tokens CSS *Obsidian Champagne*, composants accessibles et personnalisables |
| **Éditeur riche** | Tiptap | Tiptap 2.x | Éditeur headless extensible (JSON/Markdown), compatible SSR/Client Next.js |
| **Formulaires & Validation** | React Hook Form + Zod | RHF 7.x / Zod 3.x | Schémas de validation partagés entre client et Server Actions |
| **État serveur client** | TanStack Query | v5.x | Cache optimiste, invalidation ciblée, polling léger des statuts d'extraction |
| **Visualisation & Calendrier** | Recharts + FullCalendar | Recharts 2.x / FC 6.x | Graphiques analytiques de maîtrise et vue calendrier hebdomadaire/mensuelle |
| **Dates** | date-fns | v3.x / v4.x | Manipulation immuable des fuseaux horaires (`Africa/Conakry` / UTC) et locales `fr` |
| **Base de données & Auth** | Supabase (PostgreSQL + Auth + Storage) | PostgreSQL 15+ | Stockage relationnel, FTS natif, authentification JWT/Cookies, buckets privés |
| **ORM** | Drizzle ORM + drizzle-kit | Drizzle 0.35+ | Requêtes SQL type-safe sans surcharge runtime, migrations SQL versionnées |
| **Files d'attente** | Supabase Queues (PGMQ) | Extension `pgmq` | File transactionnelle persistante directement dans PostgreSQL |
| **Traitement documentaire** | Worker Python spécialisé | Python 3.11+ | `pymupdf` (fitz), `python-docx`, `python-pptx`, `pytesseract` + `tesseract-ocr-fra` |
| **Architecture IA** | Hybride (FTS + Pont Manuel + API Free Tier) | N/A | Budget 0 $, zéro dépendance bloquante à un LLM externe |
| **Notifications** | Notifications internes + Resend | Resend SDK | Centre de notifications en base + emails transactionnels pour alertes critiques |
| **Observabilité & Qualité** | Sentry + ESLint + Prettier + Vitest + Playwright | Dernières stables | Capture d'erreurs prod, lint strict, tests unitaires et E2E |
| **Hébergement & CI/CD** | Vercel + GitHub Actions | N/A | Déploiement continu frontend/backend Next.js + pipelines de vérification |

---

## 2. Analyse des Contraintes Techniques Critiques

### 2.1 Contrainte Vercel vs Worker Python Documentaire
- **Constat technique** : Les fonctions Serverless et Edge de Vercel sont optimisées pour Node.js/TypeScript avec des limites strictes de taille de bundle (250 Mo décompressé) et de durée d'exécution (10 s à 60 s sur le plan Hobby gratuit), et ne permettent pas d'embarquer les binaires système **Tesseract OCR**, **Poppler** ni un démon Python persistant.
- **Résolution retenue** :
  1. Le frontend et l'API métier résident sur **Vercel** (Next.js).
  2. L'ingestion documentaire dépose le fichier dans **Supabase Storage** et publie un message dans **PGMQ** (`document_extraction_queue`).
  3. Un **Worker Python léger** dédié (hébergé sur un tier gratuit compatible Docker/Python tel que Hugging Face Spaces, Render Free Web Service réveillé par webhook, ou Railway/Fly.io minimal) consomme la file PGMQ via RPC PostgreSQL sécurisé, extrait le texte, écrit le résultat dans PostgreSQL et met à jour le statut du document.

### 2.2 Contrainte PGMQ (File d'attente vs Exécuteur)
- **Constat technique** : `pgmq` stocke et verrouille des messages de manière transactionnelle dans PostgreSQL, mais n'exécute pas de code par lui-même.
- **Résolution retenue** :
  - **Pour les tâches TypeScript rapides** (automatisations déterministes, recalcul de maîtrise, rappels) : déclenchement via **Vercel Cron Jobs** (ou GitHub Actions Schedule toutes les heures) appelant un Route Handler sécurisé `/api/cron/automation` qui dépile et traite les messages PGMQ.
  - **Pour le traitement documentaire Python** : lors de l'enqueue dans PGMQ, Next.js envoie également un appel HTTP asynchrone non-bloquant (*fire-and-forget* avec secret partagé `WORKER_WEBHOOK_SECRET`) au endpoint `/process` du worker Python pour un traitement quasi-immédiat, complété par une boucle de rattrapage PGMQ.

### 2.3 Cohérence Drizzle ORM et Supabase RLS
- **Constat technique** : Par défaut, une connexion directe PostgreSQL via Drizzle avec la chaîne de connexion propriétaire (`postgres` / `service_role`) contourne les politiques Row-Level Security (RLS) de PostgreSQL.
- **Résolution retenue** :
  1. **Defense in Depth (Double barrière)** :
     - **Niveau Base de données** : RLS activé sur 100 % des tables exposées par Supabase (`anon` et `authenticated`), restreignant l'accès au seul `auth.uid() = user_id`. Le rôle `anon` n'a aucun droit d'écriture ni de lecture.
     - **Niveau Applicatif (Drizzle)** : Drizzle s'exécute uniquement côté serveur Next.js (jamais importé dans un composant client). Chaque requête Drizzle passe par un wrapper `withAuthContext()` qui vérifie la session Supabase Auth (`supabase.auth.getUser()`) et injecte systématiquement la clause `eq(table.userId, user.id)`.
  2. **Migrations** : `drizzle-kit` génère des migrations SQL déterministes dans `src/db/migrations/`, appliquées de manière contrôlée via CI/CD ou CLI avant déploiement.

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
| **Recherche** | Recherche plein texte sur 1 000 pages de cours < 250 ms | Index GIN PostgreSQL sur colonne `tsvector` (`french`) |
| **Disponibilité** | Fonctionnement complet des fonctions locales même sans API IA externe | Architecture IA hybride découplée |
| **Sécurité** | Zéro fuite de clé secrète côté client ; 0 accès public non authentifié | Variables serveur sans préfixe `NEXT_PUBLIC_`, RLS strict, inscription désactivée |
| **Responsive & PWA** | Utilisable de 360 px (mobile) à 2560 px (desktop) ; installable sur écran d'accueil | Tailwind breakpoints, manifest PWA, Service Worker minimal (assets statiques) |
| **Intégrité des données** | Sauvegarde automatisée quotidienne + export ZIP complet à la demande | pg_dump automatisé via GitHub Actions + générateur ZIP streaming côté serveur |
