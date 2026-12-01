# ARCHITECTURE — Architecture Logicielle Détaillée

## 1. Style Architectural : Modular Monolith

ACADEX adopte une architecture **Modular Monolith** au sein d'une application unique **Next.js (App Router)**. Ce choix élimine la complexité opérationnelle des microservices tout en imposant une frontière stricte entre les domaines fonctionnels.

### Principes structurants
1. **Isolation par domaine métier** : Chaque module métier (`src/modules/<domaine>`) encapsule ses propres schémas Zod, règles métier (*services*), requêtes Drizzle (*repositories*) et composants spécifiques.
2. **Dépendances unidirectionnelles** :
   `UI (App Router / Components)` → `API / Server Actions` → `Domain Services` → `Repositories (Drizzle)` → `PostgreSQL / Supabase`
3. **Interdiction des imports croisés anarchiques** : Un module A ne peut pas importer directement le *repository* d'un module B ; il passe par l'interface publique (`index.ts`) du service du module B.

---

## 2. Diagramme d'Architecture Globale

```mermaid
flowchart TB
    subgraph Client["Client (Desktop / Tablette / Mobile PWA)"]
        UI["Next.js UI (RSC + Client Components)<br/>Design System Obsidian Champagne"]
        TQ["TanStack Query Cache"]
        TIP["Éditeur Tiptap & FullCalendar"]
        UI <--> TQ
        UI <--> TIP
    end

    subgraph Vercel["Plateforme Vercel (Next.js Server)"]
        MW["Middleware Auth & Sécurité HTTP"]
        SA["Server Actions & Route Handlers (/api/*)"]
        subgraph Domain["Modules Métier (Modular Monolith)"]
            M_ACAD["Academics"]
            M_DOC["Documents"]
            M_AI["AI Assistant (Hybride 0$)"]
            M_PLAN["Planner"]
            M_PROG["Progress & Assessments"]
            M_AUTO["Automation Engine"]
        end
        DRZ["Drizzle ORM (Data Access Layer)"]
        CRON["Vercel Cron / Webhook Trigger"]

        MW --> SA
        SA --> Domain
        Domain --> DRZ
        CRON --> M_AUTO
    end

    subgraph Supabase["Plateforme Supabase"]
        AUTH["Supabase Auth (Mono-utilisateur)"]
        PG[("PostgreSQL 15 + RLS + FTS (tsvector)")]
        PGMQ["Supabase Queues (PGMQ)"]
        STOR["Supabase Storage (Bucket privé)"]
    end

    subgraph External["Services Externes & Worker"]
        PY["Worker Python Documentaire<br/>(PyMuPDF, python-docx, python-pptx, Tesseract)"]
        RES["Resend (Emails critiques)"]
        SEN["Sentry (Monitoring erreurs)"]
        LLM_WEB["ChatGPT / Gemini Web (Pont manuel)<br/>ou API Free Tier optionnelle"]
    end

    Client <-->|HTTPS / JSON| MW
    Client <-->|URL signée temporaire| STOR
    MW <--> AUTH
    DRZ <-->|TLS / Pooler| PG
    M_DOC -->|Enqueue job| PGMQ
    M_DOC -.->|Webhook wake-up| PY
    PGMQ <-->|Read / Ack / Write text| PY
    STOR <-->|Download fichier brut| PY
    M_AUTO --> RES
    Vercel --> SEN
    M_AI <-.->|Copier-coller ou API gratuite| LLM_WEB
```

---

## 3. Découpage et Relations entre Modules Métier

```mermaid
flowchart LR
    ACAD["academics<br/>(Année, Semestre, Matière,<br/>Chapitre, Leçon, Notes)"]
    DOC["documents<br/>(Upload, Extraction,<br/>Classement, FTS)"]
    AI["ai-assistant<br/>(4 Modes, Citations,<br/>Prompts, Import réponses)"]
    PLAN["planner<br/>(Emploi du temps, Aléas,<br/>Tâches, Tickets Pro)"]
    ASSESS["assessments<br/>(Quiz, Exercices,<br/>Flashcards SM-2)"]
    PROG["progress<br/>(Calcul Maîtrise,<br/>Lu vs Maîtrisé)"]
    AUTO["automation<br/>(Règles déterministes,<br/>Rappels, Génération)"]
    NOTIF["notifications<br/>(Centre interne + Resend)"]

    DOC -->|Rattachement & Suggestions| ACAD
    AI -->|Contexte FTS & Notes| DOC
    AI -->|Contexte Leçons| ACAD
    AI -->|Conversion Quiz/Cards| ASSESS
    PLAN -->|Liens Matières/Chapitres| ACAD
    ASSESS -->|Évaluation par Chapitre| ACAD
    ASSESS -->|Scores & Tentatives| PROG
    ACAD -->|Auto-évaluation & Lectures| PROG
    AUTO -->|Analyse retards & maîtrise| PROG
    AUTO -->|Propose créneaux| PLAN
    AUTO -->|Génère fiches/quiz| ASSESS
    AUTO -->|Déclenche alertes| NOTIF
```

---

## 4. Flux Techniques Clés

### 4.1 Flux entre Frontend et Backend
1. **Lecture initiale des pages** : Effectuée dans les **React Server Components (RSC)** via les services métier pour un rendu immédiat sans cascade de requêtes côté client.
2. **Mutations utilisateur** (création d'un chapitre, validation d'une session d'étude, import d'une réponse IA) : Exécutées via **Next.js Server Actions** typées, validées par **Zod**, suivies d'un `revalidatePath` / `revalidateTag` et d'une mise à jour du cache **TanStack Query**.
3. **Endpoints REST (`src/app/api/**`)** : Réservés aux cas nécessitant un protocole HTTP explicite :
   - `/api/documents/[id]/preview` et `/api/documents/status` (lecture des statuts d'extraction pour le sondage TanStack Query ; l'URL signée d'upload est fournie par la Server Action `requestDocumentUpload`)
   - `/api/cron/automation` (tâches planifiées, appelée toutes les heures par GitHub Actions et une fois par jour par Vercel Cron — ADR-024)
   - `/api/webhooks/worker-callback` (notification de fin d'extraction Python)
   - `/api/export/zip` (streaming d'archive ZIP complète)

### 4.2 Gestion des Sessions et de l'Authentification
- **Mécanisme** : `@supabase/ssr` gère les jetons d'accès et de rafraîchissement via des cookies `HttpOnly`, `Secure`, `SameSite=Lax`.
- **Middleware Next.js (`src/middleware.ts`)** :
  1. Rafraîchit silencieusement la session expirée à chaque requête.
  2. Vérifie que l'utilisateur authentifié correspond bien au propriétaire unique (`OWNER_USER_ID` ou vérification de profil unique).
  3. Redirige toute requête non authentifiée vers `/login` (hors assets statiques et routes publiques de santé).
- **Inscription désactivée** : `enable_signup = false` dans la configuration Supabase Auth ; aucun endpoint `/register` n'existe dans l'interface.

### 4.3 Accès PostgreSQL avec Drizzle ORM
- Connexion via le pooler transactionnel Supabase (`DATABASE_URL`, port `6543`, `prepare: false` pour compatibilité PgBouncer) pour le runtime serverless Vercel.
- Connexion directe (`DIRECT_URL`, port `5432`) utilisée exclusivement par `drizzle-kit` lors des migrations.
- **Helpers de sécurité obligatoires (`src/db/context.ts`, ADR-014)** : Toute méthode de repository requiert un `userId` validé en amont par `requireOwnerSession()` (requêtes utilisateur) ou `requireSystemContext()` (cron et webhook du worker, secret vérifié en temps constant, renvoie `OWNER_USER_ID`), et filtre chaque requête sur `user_id`. Drizzle se connectant avec le rôle propriétaire, **RLS ne filtre pas ces requêtes** : ce filtrage applicatif est la barrière effective ; RLS protège les accès directs (clé `anon`, PostgREST, Storage).

### 4.4 Gestion des Files d'Attente (PGMQ) et Tâches Planifiées
ACADEX utilise deux files PGMQ distinctes dans PostgreSQL :

| Nom de la file PGMQ | Producteur | Consommateur | Fréquence / Déclenchement | Politique d'échec |
| :--- | :--- | :--- | :--- | :--- |
| `document_extraction` | Module `documents` lors de la confirmation d'upload | Worker Python externe (rôle `acadex_worker`) | Immédiat via webhook HTTP envoyé par `after()` + rattrapage par le cron horaire (AUTO-R11) | 3 tentatives max (`vt = 120s`), puis déplacement vers `failed` avec journal d'erreur |
| `automation_jobs` | Événements métier & Cron horaire | Route Handler `/api/cron/automation` | Toutes les heures (GitHub Actions) + secours quotidien (Vercel Cron) | 3 tentatives max (`vt = 60s`), idempotence garantie par clé de déduplication |

---

## 5. Gestion des Erreurs, Journalisation et Monitoring

- **Hiérarchie d'erreurs applicatives (`AppError`)** :
  - `ValidationError` (400) — Erreurs de schéma Zod détaillées par champ.
  - `UnauthorizedError` / `ForbiddenError` (401/403) — Session invalide ou tentative d'accès hors propriétaire.
  - `NotFoundError` (404) — Ressource académique inexistante.
  - `ExternalQuotaError` (429) — Quota API IA gratuite atteint (déclenche la bascule gracieuse vers le mode manuel sans planter l'UI).
  - `InternalError` (500) — Erreur technique masquée à l'utilisateur (message générique) et capturée par **Sentry** avec identifiant de corrélation (`requestId`).
- **Journalisation structurée** : Logs JSON horodatés côté serveur (`level`, `module`, `action`, `requestId`, `durationMs`), exempts de toute donnée sensible (mots de passe, clés API, contenu brut des documents privés).

---

## 6. Structure du Dépôt (Modular Monolith)

```text
acadex/
├── .github/
│   ├── dependabot.yml                 # Mises à jour automatiques pnpm, pip et GitHub Actions
│   └── workflows/
│       ├── ci.yml                     # Lint, typecheck, tests unitaires, build, E2E
│       ├── automation-cron.yml        # Appel horaire de /api/cron/automation (ADR-024)
│       └── backup.yml                 # Sauvegarde PostgreSQL chiffrée quotidienne
├── docs/                              # Documentation technique de référence (documents racine + annexes cahier-des-charges/)
├── scripts/
│   ├── seed-owner.ts                  # Provisionnement initial du propriétaire unique
│   └── verify-rls.ts                  # Vérification automatisée des politiques RLS
├── src/
│   ├── app/                           # Next.js App Router (Routes, Layouts, API)
│   │   ├── (auth)/
│   │   │   └── login/                 # Connexion privée (inscription désactivée), reset/, update-password/
│   │   ├── auth/callback/route.ts     # Échange du code des liens de réinitialisation (CAM-12)
│   │   ├── (workspace)/               # Routes protégées par session propriétaire
│   │   │   ├── layout.tsx             # Shell Obsidian Champagne (Sidebar + BottomNav)
│   │   │   ├── page.tsx               # Module 1 : Dashboard
│   │   │   ├── academics/             # Module 2 : Année -> Semestre -> Matière -> Chapitre -> Leçon
│   │   │   ├── documents/             # Module 3 : Centre documentaire & recherche FTS
│   │   │   ├── assistant/             # Module 4 : Assistant IA hybride (0 $)
│   │   │   ├── planner/               # Module 5 : Planificateur intelligent & emploi du temps
│   │   │   ├── progress/              # Module 6 : Suivi des progrès & maîtrise
│   │   │   ├── assessments/           # Module 7 : Exercices, quiz & flashcards SM-2
│   │   │   ├── automations/           # Module 8 : Règles déterministes & approbations
│   │   │   └── settings/              # Module 9 : Préférences, quotas IA, export ZIP, compte
│   │   ├── api/
│   │   │   ├── health/route.ts
│   │   │   ├── documents/[id]/preview/route.ts
│   │   │   ├── documents/status/route.ts
│   │   │   ├── webhooks/worker-callback/route.ts
│   │   │   ├── cron/automation/route.ts
│   │   │   ├── export/zip/route.ts
│   │   │   └── account/route.ts
│   │   ├── globals.css                # Tokens CSS Obsidian Champagne (Dark & Light)
│   │   └── layout.tsx                 # RootLayout (Manrope, Inter, ThemeProvider, QueryProvider)
│   ├── components/                    # Composants UI partagés
│   │   ├── ui/                        # Primitives shadcn/ui personnalisées
│   │   ├── editor/                    # Wrapper Tiptap et extensions sémantiques
│   │   └── layout/                    # Navigation responsive, bandeaux d'alerte, thème
│   ├── db/
│   │   ├── index.ts                   # Client Drizzle (Pooler transactionnel)
│   │   ├── context.ts                 # Garde-fous requireOwnerSession() et requireSystemContext() (ADR-014)
│   │   ├── schema/                    # Définitions des tables Drizzle par domaine
│   │   ├── sql/                       # SQL manuel versionné : RLS, FTS french_unaccent, PGMQ, triggers, rôle worker
│   │   └── migrations/                # Migrations SQL générées par drizzle-kit
│   ├── lib/                           # Utilitaires transverses (Supabase SSR, erreurs, logger, dates)
│   ├── modules/                       # Domaines métier isolés (Modular Monolith)
│   │   ├── academics/                 # actions.ts, service.ts, repository.ts, schema.ts, index.ts
│   │   ├── documents/
│   │   ├── ai-assistant/
│   │   ├── planner/
│   │   ├── progress/
│   │   ├── assessments/
│   │   ├── automation/
│   │   └── notifications/
│   └── middleware.ts                  # Rafraîchissement session Supabase + verrouillage OWNER_USER_ID
├── worker/                            # Service Python dédié à l'extraction documentaire
│   ├── Dockerfile
│   ├── requirements.txt               # fastapi, uvicorn, pymupdf, python-docx, python-pptx, pytesseract, pillow, psycopg, charset-normalizer
│   ├── main.py                        # Endpoint HTTP sécurisé + boucle consommateur PGMQ
│   ├── extractors.py                  # Extracteurs spécialisés PDF/OCR, DOCX, PPTX, TXT, Images
│   ├── classifier.py                  # Détection du type de document & suggestion de chapitre
│   └── tests/                         # Suite de tests pytest
├── tests/
│   ├── unit/                          # Tests Vitest des règles métier et algorithmes
│   ├── integration/                   # Tests Vitest Drizzle / FTS / Server Actions
│   └── e2e/                           # Scénarios Playwright Desktop & Mobile
├── .env.example
├── drizzle.config.ts
├── next.config.ts
├── package.json
├── pnpm-lock.yaml
└── tsconfig.json
```
