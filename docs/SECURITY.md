# SECURITY — Sécurité, Confidentialité et Contrôle d'Accès

## 1. Modèle de Menace et Posture de Sécurité

ACADEX est un **espace académique privé mono-utilisateur** contenant des supports de cours, des notes personnelles, des évaluations et des tickets professionnels. La posture de sécurité repose sur le principe du **moindre privilège** et de la **défense en profondeur**.

---

## 2. Authentification et Contrôle d'Accès Mono-Utilisateur

1. **Inscription publique désactivée** :
   - Dans Supabase Auth : `Site URL` configurée, `Enable email confirmations` activé, **`Allow new users to sign up` désactivé (`false`)**.
   - Le compte du propriétaire unique est provisionné initialement via script d'administration sécurisé (`scripts/seed-owner.ts`).
2. **Verrouillage applicatif par identifiant propriétaire (`OWNER_USER_ID`)** :
   - Même si un second utilisateur venait à être créé par erreur dans `auth.users`, le middleware Next.js et le helper serveur `requireOwnerSession()` rejettent immédiatement tout `user.id !== process.env.OWNER_USER_ID` avec une erreur `403 Forbidden`.
3. **Gestion sécurisée des cookies de session** :
   - Cookies gérés par `@supabase/ssr` avec attributs `HttpOnly`, `Secure` (en production HTTPS) et `SameSite=Lax`.
   - Aucun jeton JWT n'est stocké dans `localStorage`.

---

## 3. Sécurité de la Base de Données (Row-Level Security)

Toutes les tables du schéma `public` ont **RLS activé (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`)** et forcé (`FORCE ROW LEVEL SECURITY`).

### Politiques SQL appliquées systématiquement
- Révocation explicite de tous les privilèges pour le rôle `anon` (`REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon`).
- Politique unique stricte pour le rôle `authenticated` sur chaque table métier :
  - `USING (auth.uid() = user_id)`
  - `WITH CHECK (auth.uid() = user_id)`
- Isolation des clés secrètes :
  - `SUPABASE_SERVICE_ROLE_KEY` est utilisée **uniquement** par le Worker Python backend et le script de suppression de compte. Elle n'est jamais exposée au navigateur ni présente dans les variables `NEXT_PUBLIC_*`.

---

## 4. Protection des Fichiers (Supabase Storage)

- **Bucket privé exclusif** : `acadex-documents` configuré avec `public = false`.
- **Convention de chemin** : `{user_id}/{year}/{document_id}/{sanitized_filename}`.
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
   - `Content-Security-Policy` stricte limitant `connect-src` à `'self'`, Supabase, Sentry et aux endpoints API gratuits optionnels configurés.
4. **Gestion des erreurs sans fuite d'information** : En production, les stack traces PostgreSQL/Drizzle sont interceptées, envoyées à Sentry et remplacées côté client par des codes d'erreur normalisés.

---

## 6. Portabilité, Export et Suppression des Données

- **Export complet (`GET /api/export/zip`)** : Génère une archive contenant :
  - `data/acadex-export.json` (toutes les entités relationnelles)
  - `notes/<matiere>/<chapitre>/<note>.md` (toutes les notes en Markdown standard)
  - `documents/<matiere>/<fichier_original>` (tous les supports pédagogiques originaux)
- **Suppression définitive (`DELETE /api/account`)** : Exige la saisie d'une phrase de confirmation, vide intégralement le dossier `{user_id}/` dans Supabase Storage, puis supprime le compte via `supabase.auth.admin.deleteUser(userId)`, purgeant toutes les données relationnelles en cascade.
