# SECURITY — Sécurité, Confidentialité et Contrôle d'Accès

## 1. Modèle de Menace et Posture de Sécurité

ACADEX est un **espace académique privé mono-utilisateur** contenant des supports de cours, des notes personnelles, des évaluations et des tickets professionnels. La posture de sécurité repose sur le principe du **moindre privilège** et de la **défense en profondeur**.

---

## 2. Authentification et Contrôle d'Accès Mono-Utilisateur

1. **Inscription publique désactivée** :
   - Dans Supabase Auth : `Site URL` configurée, `Enable email confirmations` activé, **`Allow new users to sign up` désactivé (`false`)**.
   - Le compte du propriétaire unique est provisionné initialement via script d'administration sécurisé (`scripts/seed-owner.ts`), qui crée l'utilisateur **déjà confirmé** et la ligne `profiles` complète.
   - **E-mails d'authentification** (réinitialisation du mot de passe) : envoyés par un SMTP personnalisé configuré dans Supabase Auth — **Resend** (ADR-022) ; le service e-mail intégré de Supabase n'est pas utilisé.
   - Mot de passe d'au moins 12 caractères (H-02) ; limitation de débit de Supabase Auth active.
2. **Verrouillage applicatif par identifiant propriétaire (`OWNER_USER_ID`)** :
   - Même si un second utilisateur venait à être créé par erreur dans `auth.users`, le middleware Next.js et le helper serveur `requireOwnerSession()` rejettent immédiatement tout `user.id !== process.env.OWNER_USER_ID` avec une erreur `403 Forbidden`.
   - **Contexte système** (ADR-014) : le cron (`Authorization: Bearer CRON_SECRET`) et le webhook du worker (`X-Worker-Secret`) passent par `requireSystemContext()`, qui compare le secret en temps constant et renvoie `OWNER_USER_ID` ; aucune autre route n'accepte ces secrets.
3. **Gestion sécurisée des cookies de session** :
   - Cookies gérés par `@supabase/ssr` avec attributs `HttpOnly`, `Secure` (en production HTTPS) et `SameSite=Lax`.
   - Aucun jeton JWT n'est stocké dans `localStorage`.

---

## 3. Sécurité de la Base de Données (Row-Level Security)

Toutes les tables du schéma `public` ont **RLS activé (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`)** et forcé (`FORCE ROW LEVEL SECURITY`).

> **Portée de RLS (ADR-014)** : RLS protège les accès directs à la base (clé `anon`, PostgREST, Storage). Les requêtes Drizzle de l'application, exécutées avec le rôle propriétaire, **ne sont pas filtrées par RLS** : la barrière effective pour ces requêtes est `requireOwnerSession()` / `requireSystemContext()` + le filtre `user_id` obligatoire dans chaque repository, vérifié par les tests d'intégration « second utilisateur » (NFR-SEC-002).

### Politiques SQL appliquées systématiquement
- Révocation explicite de tous les privilèges pour le rôle `anon` (`REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon`).
- Politique unique stricte pour le rôle `authenticated` sur chaque table métier :
  - `USING (auth.uid() = user_id)`
  - `WITH CHECK (auth.uid() = user_id)`
- Isolation des clés secrètes :
  - `SUPABASE_SERVICE_ROLE_KEY` est utilisée **uniquement** côté serveur pour : la suppression du compte (`DELETE /api/account`), la purge Storage des imports abandonnés (AUTO-R13), la lecture des fichiers pour l'export ZIP et le provisionnement (`scripts/seed-owner.ts`) — ainsi que, le cas échéant, le téléchargement des fichiers par le worker. Elle n'est jamais exposée au navigateur ni présente dans les variables `NEXT_PUBLIC_*`.
  - Le worker se connecte à PostgreSQL avec le rôle dédié `acadex_worker` (`WORKER_DATABASE_URL`), limité à la file `document_extraction`, aux colonnes d'extraction de `documents` et à `document_pages` (DATABASE_SCHEMA §5).

---

## 4. Protection des Fichiers (Supabase Storage)

- **Bucket privé exclusif** : `acadex-documents` configuré avec `public = false`.
- **Convention de chemin** : `{user_id}/{year}/{document_id}/{sanitized_filename}` — `{year}` = année civile (UTC, `AAAA`) de l'import.
- **Politiques Storage RLS** : L'utilisateur authentifié ne peut lire/écrire que dans le préfixe correspondant à son propre `auth.uid()`.
- **Accès par URL signée éphémère** : La prévisualisation d'un document génère une URL signée valide **300 secondes (5 minutes)** maximum.
- **Validation des uploads** :
  - Vérification de la liste blanche MIME (`application/pdf`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`, `application/vnd.openxmlformats-officedocument.presentationml.presentation`, `text/plain`, `text/markdown`, `image/png`, `image/jpeg`, `image/webp`).
  - Taille maximale stricte : **50 Mo** par fichier.
  - Nettoyage du nom de fichier (suppression des caractères spéciaux et traversées de chemin `../`).

---

## 5. Sécurité Applicative Next.js & En-têtes HTTP

1. **Validation serveur systématique** : Toutes les entrées des Server Actions et Route Handlers passent par `schema.safeParse(input)` via **Zod** avant tout appel base de données.
2. **Protection XSS sur l'éditeur et le Markdown** :
   - Le rendu Markdown des notes et réponses IA importées passe par une sanitisation stricte (aucun HTML brut non filtré exécuté).
3. **En-têtes de sécurité HTTP (`next.config.ts`)** :
   - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
   - `X-Content-Type-Options: nosniff`
   - `X-Frame-Options: DENY`
   - `Referrer-Policy: strict-origin-when-cross-origin`
   - `Permissions-Policy: camera=(self), microphone=(), geolocation=()` (caméra autorisée uniquement sur `self` pour la capture mobile de polycopiés)
   - `Content-Security-Policy` stricte, générée avec un **nonce par requête** dans le middleware (scripts sans `unsafe-inline` ni `unsafe-eval` en production ; rendu dynamique des pages en conséquence) : `default-src 'self'` ; `script-src 'self' 'nonce-…'` ; `connect-src 'self'` + domaine Supabase (REST, Auth, Storage) + Sentry (P1) + endpoints API gratuits optionnels (P1) ; `img-src 'self' data: blob:` + domaine Supabase Storage ; `worker-src 'self' blob:` (PDF.js, Service Worker) ; `frame-ancestors 'none'` ; polices auto-hébergées par `next/font`.
4. **Gestion des erreurs sans fuite d'information** : En production, les stack traces PostgreSQL/Drizzle sont interceptées, envoyées à Sentry et remplacées côté client par des codes d'erreur normalisés.

---

## 6. Portabilité, Export et Suppression des Données

- **Export complet (`GET /api/export/zip`)** : Génère une archive contenant :
  - `data/acadex-export.json` (toutes les entités relationnelles)
  - `notes/<matiere>/<chapitre>/<note>.md` (toutes les notes en Markdown standard)
  - `documents/<matiere>/<fichier_original>` (tous les supports pédagogiques originaux)
- **Suppression définitive (`DELETE /api/account`)** : Exige la saisie d'une phrase de confirmation, vide intégralement le dossier `{user_id}/` dans Supabase Storage, puis supprime le compte via `supabase.auth.admin.deleteUser(userId)`, purgeant toutes les données relationnelles en cascade.
