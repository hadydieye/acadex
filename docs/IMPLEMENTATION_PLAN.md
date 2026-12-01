# IMPLEMENTATION_PLAN — Roadmap de Développement Incrémentale

Cette feuille de route structure l'implémentation d'ACADEX en **6 phases séquentielles vérifiables**, en priorisant un socle fonctionnel robuste avant les couches avancées.

> **Version 1.1 (01/12/2026)** — ordre révisé selon les dépendances réelles entre modules (ADR-025) : le noyau de calcul `progress` est livré en Phase 2, les notifications et le cron minimal en Phase 3. Les tables de toutes les phases sont créées dès la migration initiale (DATABASE_SCHEMA v1.1, ADR-023). Avant chaque phase, vérifier que les contrats (CAM) de la phase figurent dans API_SPECIFICATION et que ses décisions ouvertes sont tranchées ([DECISIONS §5](./DECISIONS.md)).

---

## Phase 1 : Socle Technique, Base de Données & Authentification
- **Objectif** : Mettre en place l'ossature du Modular Monolith, le design system *Obsidian Champagne*, PostgreSQL/Drizzle et l'authentification mono-utilisateur verrouillée.
- **Dépendances** : Aucune (phase initiale). Décisions requises : prises (ADR-012 à ADR-025).
- **Tâches techniques** :
  1. Initialiser Next.js 15 (App Router, TypeScript strict, pnpm 9, Node 22 LTS — ADR-015), Tailwind CSS 3.4, shadcn/ui, Lucide, polices `Manrope` et `Inter` ; versions exactes ; ESLint (frontières de modules), Prettier, Vitest, Playwright.
  2. Implémenter les tokens CSS Dark/Light *Obsidian Champagne* (DESIGN_SYSTEM v1.1, y compris tokens d'état et shadcn) et le layout responsive (Sidebar Desktop, Sidebar icônes Tablette, Bottom Nav Mobile).
  3. Configurer Drizzle ORM (`src/db/schema/`) avec **l'ensemble des tables de DATABASE_SCHEMA v1.1** et générer la migration initiale `0000_init.sql`, complétée par le SQL manuel versionné : configuration FTS `french_unaccent`, `immutable_unaccent`, triggers `updated_at`, files PGMQ, RLS forcé, rôle `acadex_worker`.
  4. Implémenter `requireOwnerSession()` et `requireSystemContext()` (ADR-014), la hiérarchie `AppError`/`ActionResult`, le logger JSON, l'horloge injectable et la validation des variables d'environnement.
  5. Créer `scripts/seed-owner.ts` (utilisateur confirmé + profil), `scripts/verify-rls.ts` et le jeu `seed:test`.
  6. Implémenter le middleware Next.js d'authentification Supabase Auth (`@supabase/ssr`), la page `/login`, la réinitialisation du mot de passe (`/login/reset`, `/login/update-password`, `/auth/callback` — CAM-12) avec SMTP Resend (ADR-022), la déconnexion et l'écran 403.
  7. CI minimale (`ci.yml`) : lint, format, typecheck, tests unitaires, build, `verify-rls`, gitleaks.
- **Critères d'acceptation** : Connexion fonctionnelle du propriétaire unique, bascule Dark/Light opérationnelle, accès bloqué aux routes protégées sans session, utilisateur non propriétaire rejeté (403), pipeline CI vert.
- **Tests requis** : Tests unitaires du contexte d'authentification (`safeNextPath`, gardes) + TC-AUTH-001 à 007 + TC-NFR-SEC-001/003/010 + E2E-01.

---

## Phase 2 : Gestion Académique, Éditeur Structuré & Noyau de Progression
- **Objectif** : Permettre la structuration complète du cursus UGANC (Année → Semestre → Matière → Chapitre → Leçon), la prise de notes, et calculer la maîtrise dès la première leçon lue.
- **Dépendances** : Phase 1.
- **Tâches techniques** :
  1. Développer les services et Server Actions du module `academics` avec validation Zod (contrats existants + CAM-03), y compris réordonnancement, calcul d'impact et suppression contrôlée.
  2. Construire les vues hiérarchiques (arborescence des matières/chapitres, fiches leçons) et l'assistant de configuration initiale (P03), avec le profil (CAM-11 : `updateProfile`).
  3. Intégrer l'éditeur **Tiptap** avec sauvegarde automatique débouncée (`content_json` + `content_markdown`), brouillon local, formules KaTeX et blocs sémantiques (*Définition*, *Théorème*, *Code*).
  4. **Noyau `progress`** (ADR-019) : fonctions pures de calcul de la maîtrise et des 5 états, service public `recomputeChapterProgress(chapterId)` appelé par les autres modules, initialisation de `progress_records` à la création d'un chapitre.
- **Critères d'acceptation** : Création et navigation fluide dans l'arborescence L1 IA & Analyse Prédictive ; persistance fiable des notes Tiptap sur desktop et mobile ; un chapitre lu reste plafonné à 40 %.
- **Tests requis** : Tests d'intégration Drizzle sur la hiérarchie + tests unitaires TC-PROG-001 à 008 + E2E-02.

---

## Phase 3 : Centre Documentaire, Worker Python, Notifications & Cron Minimal
- **Objectif** : Assurer l'ingestion, l'extraction de texte multi-formats, le classement assisté et la recherche plein texte par page, avec notifications et rattrapage automatique.
- **Dépendances** : Phase 2. Décisions requises : OPEN-001 (hébergeur du worker), OPEN-010 (quota).
- **Tâches techniques** :
  1. Configurer le bucket privé Supabase Storage et les Server Actions d'upload par URL signée (doublon SHA-256, quota).
  2. Développer le Worker Python (`worker/`, FastAPI) avec `pymupdf`, `python-docx`, `python-pptx`, `pytesseract` et le classifieur heuristique de matière/chapitre ; écriture dans `document_pages` avec le rôle `acadex_worker`.
  3. Connecter la file PGMQ `document_extraction`, le réveil du worker via `after()` et le webhook de rappel `/api/webhooks/worker-callback`.
  4. Module `notifications` (centre de notifications, compteur) et **cron minimal** : `automation-cron.yml`, endpoint `/api/cron/automation` avec `requireSystemContext()`, règles de maintenance AUTO-R11 (extraction bloquée) et AUTO-R13 (purge des imports abandonnés).
  5. Implémenter la prévisualisation (PDF.js, images, texte paginé) et la recherche globale PostgreSQL FTS par page avec surbrillance et numéro de page (CAM-01).
- **Critères d'acceptation** : Upload d'un PDF, DOCX, PPTX et image lisible ; extraction complète en arrière-plan ; suggestion de classement validable/modifiable ; recherche FTS < 250 ms avec numéro de page ; reprise automatique après mise en veille du worker.
- **Tests requis** : Suite `pytest` complète sur les fixtures + test d'intégration FTS + TC-DOC-027 + E2E-03.

---

## Phase 4 : Planificateur Intelligent & Gestion des Aléas
- **Objectif** : Unifier l'emploi du temps UGANC (y compris reports et changements de groupes), les tâches académiques, les indisponibilités et les tickets professionnels.
- **Dépendances** : Phases 2 (dont noyau `progress`) et 3 (notifications, cron).
- **Tâches techniques** :
  1. Intégrer **FullCalendar** avec thème personnalisé *Obsidian Champagne*.
  2. Implémenter `schedule_slots` (grille hebdomadaire, changement de groupe définitif) et `schedule_exceptions` (cours reporté, annulé, changement de groupe ou de salle).
  3. Implémenter le gestionnaire de `tasks` (devoirs, examens, tickets pro), les `availability_blocks` et la fenêtre d'étude (CAM-06, CAM-07).
  4. Développer l'algorithme déterministe de proposition de `study_sessions` (M05 §4), l'interface d'approbation/modification humaine et l'exécution des sessions (démarrer, terminer, manquée) ; règle AUTO-R03.
- **Critères d'acceptation** : Un cours reporté libère automatiquement sa plage et permet de valider une session de révision proposée sans jamais modifier le planning sans accord.
- **Tests requis** : Tests unitaires exhaustifs du moteur de créneaux libres + E2E-05.

---

## Phase 5 : Évaluations, Suivi de Maîtrise & Assistant IA Hybride (0 $)
- **Objectif** : Déployer le centre d'exercices/quiz/flashcards, les écrans de suivi de la maîtrise et l'Assistant IA à budget nul.
- **Dépendances** : Phases 2, 3 et 4.
- **Tâches techniques** :
  1. Implémenter le module `assessments` (QCM, exercices, flashcards SM-2, tentatives immuables) branché sur `recomputeChapterProgress`.
  2. Construire les écrans `progress` et intégrer les graphiques **Recharts** dans les vues *Suivi des progrès* et *Dashboard*.
  3. Développer le module `ai-assistant` : recherche de contexte FTS par page, 4 modes (*Professeur*, *Exercices*, *Révision*, *Résumé*), mode Extraits, générateur de prompts ChatGPT/Gemini avec extraits `[Sn]` conservés (ADR-020), importeur de réponses avec citations vérifiées ; connecteur API gratuite optionnel (P1, OPEN-002).
- **Critères d'acceptation** : Distinction visible entre lecture et maîtrise ; génération et réimportation fluide d'une session ChatGPT/Gemini avec citations de pages ; 0 $ dépensé.
- **Tests requis** : Tests unitaires sur SM-2 et le parseur IA + E2E-04 et E2E-06.

---

## Phase 6 : Moteur d'Automatisation Complet, PWA, Exports & Production
- **Objectif** : Finaliser les règles déterministes d'automatisation, le Dashboard complet, les sauvegardes, la PWA (P1) et le durcissement production.
- **Dépendances** : Phases 1 à 5. Décisions requises : OPEN-012 (sauvegarde des fichiers), OPEN-003 (e-mails P1).
- **Tâches techniques** :
  1. Compléter le moteur `automation` (règles P0 restantes de M08 §3 : chapitres non étudiés 48 h, retards, rappels, génération déterministe de flashcards depuis Tiptap) et l'écran d'approbation.
  2. Compléter le Dashboard (toutes les zones P0) et les Paramètres (préférences, export ZIP, suppression de compte).
  3. Implémenter l'export ZIP (`/api/export/zip`, avec et sans documents), la suppression de compte (`/api/account`) et le workflow GitHub Actions de sauvegarde chiffrée quotidienne (+ fichiers selon OPEN-012).
  4. P1 : manifeste et Service Worker (`@serwist/next`), Sentry, e-mails d'examen Resend.
- **Critères d'acceptation** : Export ZIP complet restaurable, exercice de restauration réussi, passage complet de la suite CI/CD ; parcours P01–P15 rejoués sur les 3 tailles d'écran.
- **Tests requis** : Tests d'intégration sur l'idempotence des règles d'automatisation, test de restauration d'archive ZIP et exécution complète de la suite Playwright.
