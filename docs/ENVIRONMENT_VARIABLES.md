# ENVIRONMENT_VARIABLES — Variables d'Environnement et Secrets

## 1. Règles de Gestion des Secrets

1. **Préfixe `NEXT_PUBLIC_`** : Réservé exclusivement aux clés publiques conçues pour le navigateur (URL Supabase et clé `anon` protégée par RLS).
2. **Interdiction absolue** : Ne jamais exposer `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `WORKER_WEBHOOK_SECRET`, `CRON_SECRET` ou `RESEND_API_KEY` côté client.
3. **Configuration par plateforme** :
   - **Vercel** : Variables déclarées dans *Project Settings → Environment Variables* (séparées entre *Preview* et *Production*).
   - **Worker Python** : Variables injectées dans les secrets du conteneur (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` limitée à la lecture du bucket, `WORKER_DATABASE_URL` — rôle dédié `acadex_worker`, ADR-014 —, `WORKER_WEBHOOK_SECRET`, `NEXT_APP_CALLBACK_URL`).
   - **GitHub Actions** : Secrets déclarés dans *Repository Settings → Secrets and variables → Actions*.

---

## 2. Catalogue Exhaustif des Variables

| Variable | Portée | Obligatoire | Description & Usage |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_APP_URL` | Client & Serveur | Oui | URL publique de l'application (ex. `http://localhost:3000` ou `https://acadex.vercel.app`) |
| `NEXT_PUBLIC_SUPABASE_URL` | Client & Serveur | Oui | URL du projet Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client & Serveur | Oui | Clé publique anonyme Supabase (droits restreints par RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | Serveur / Worker | Oui | Clé administrateur Supabase (usage restreint : Worker Python et suppression de compte) |
| `DATABASE_URL` | Serveur / Worker | Oui | Chaîne de connexion PostgreSQL via Pooler Supabase (port `6543`, `?pgbouncer=true`) |
| `DIRECT_URL` | CI / Migrations | Oui | Chaîne de connexion directe PostgreSQL (port `5432`) pour `drizzle-kit migrate` |
| `OWNER_USER_ID` | Serveur | Oui | UUID unique du propriétaire dans `auth.users` (verrouillage mono-utilisateur) |
| `WORKER_WEBHOOK_SECRET` | Serveur & Worker | Oui | Secret partagé (32+ octets aléatoires) authentifiant les échanges entre Next.js et le Worker Python |
| `PYTHON_WORKER_URL` | Serveur | Oui | URL HTTPS du service Worker Python documentaire |
| `PYTHON_WORKER_ACCESS_TOKEN` | Serveur | Non | Jeton d'accès de l'hébergeur si le worker est privé (ex. Hugging Face Spaces privé, OPEN-001), envoyé en plus de `X-Worker-Secret` |
| `WORKER_DATABASE_URL` | Worker | Oui | Chaîne de connexion PostgreSQL du rôle restreint `acadex_worker` (ADR-014) |
| `NEXT_APP_CALLBACK_URL` | Worker | Oui | URL de `POST /api/webhooks/worker-callback` |
| `STORAGE_QUOTA_BYTES` | Serveur | Non | Quota applicatif de stockage des documents (défaut `996147200` = 950 Mo, H-15, OPEN-010) |
| `CRON_SECRET` | Serveur & CI | Oui | Jeton Bearer protégeant `/api/cron/automation` |
| `RESEND_API_KEY` | Serveur | Non | Clé API Resend (tier gratuit) pour l'envoi d'alertes critiques par email (P1). Le SMTP de Supabase Auth (ADR-022) est configuré dans le tableau de bord Supabase avec une clé Resend, pas par cette variable |
| `RESEND_FROM_EMAIL` | Serveur | Non | Adresse d'expédition vérifiée (ex. `ACADEX <onboarding@resend.dev>`) |
| `NEXT_PUBLIC_SENTRY_DSN` | Client & Serveur | Non | DSN du projet Sentry pour le suivi des erreurs |
| `SENTRY_AUTH_TOKEN` | CI / Build | Non | Jeton de téléversement des source maps Sentry lors du build Vercel |
| `GEMINI_FREE_API_KEY` | Serveur | Non | Clé optionnelle Google AI Studio (tier gratuit) |
| `GROQ_FREE_API_KEY` | Serveur | Non | Clé optionnelle Groq Cloud (tier gratuit) |
| `BACKUP_ENCRYPTION_PASSPHRASE` | CI (GitHub Actions) | Oui | Phrase de chiffrement GPG des sauvegardes (`backup.yml`) |
| `APP_URL` | CI (GitHub Actions) | Oui | URL de production appelée par `automation-cron.yml` |

---

## 3. Modèle `.env.example`

```env
# --- Application ---
NEXT_PUBLIC_APP_URL=http://localhost:3000
OWNER_USER_ID=00000000-0000-0000-0000-000000000000

# --- Supabase ---
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# --- PostgreSQL (Drizzle ORM) ---
DATABASE_URL=postgresql://postgres.your-project-ref:password@aws-0-eu-west-1.pooler.supabase.com:6543/postgres?pgbouncer=true
DIRECT_URL=postgresql://postgres:password@db.your-project-ref.supabase.co:5432/postgres

# --- Worker Documentaire Python & Sécurité Interne ---
PYTHON_WORKER_URL=http://localhost:8000
PYTHON_WORKER_ACCESS_TOKEN=
WORKER_WEBHOOK_SECRET=replace-with-32-byte-random-hex-secret
CRON_SECRET=replace-with-32-byte-random-hex-secret

# --- Stockage ---
STORAGE_QUOTA_BYTES=996147200

# --- Notifications Email (Optionnel - Tier Gratuit Resend) ---
RESEND_API_KEY=
RESEND_FROM_EMAIL=ACADEX <onboarding@resend.dev>

# --- Monitoring (Optionnel - Tier Gratuit Sentry) ---
NEXT_PUBLIC_SENTRY_DSN=
SENTRY_AUTH_TOKEN=

# --- Assistant IA Hybride (Strictement Optionnel - Budget 0$) ---
GEMINI_FREE_API_KEY=
GROQ_FREE_API_KEY=
```
