# IMPLEMENTATION_PLAN — Roadmap de Développement Incrémentale

Cette feuille de route structure l'implémentation d'ACADEX en **6 phases séquentielles vérifiables**, en priorisant un socle fonctionnel robuste avant les couches avancées.

---

## Phase 1 : Socle Technique, Base de Données & Authentification
- **Objectif** : Mettre en place l'ossature du Modular Monolith, le design system *Obsidian Champagne*, PostgreSQL/Drizzle et l'authentification mono-utilisateur verrouillée.
- **Dépendances** : Aucune (phase initiale).
- **Tâches techniques** :
  1. Initialiser Next.js (App Router, TypeScript strict, pnpm), Tailwind CSS, shadcn/ui, Lucide, polices `Manrope` et `Inter`.
  2. Implémenter les tokens CSS Dark/Light *Obsidian Champagne* et le layout responsive (Sidebar Desktop + Bottom Nav Mobile).
  3. Configurer Drizzle ORM (`src/db/schema/`) avec l'ensemble des tables et générer la migration initiale `0000_init.sql`.
  4. Activer les politiques RLS PostgreSQL, l'extension `pgmq` et créer le script de provisionnement du propriétaire unique (`scripts/seed-owner.ts`).
  5. Implémenter le middleware Next.js d'authentification Supabase Auth (`@supabase/ssr`) et la page `/login`.
- **Critères d'acceptation** : Connexion fonctionnelle du propriétaire unique, bascule Dark/Light opérationnelle, accès bloqué aux routes protégées sans session, pipeline CI lint/typecheck vert.
- **Tests requis** : Tests unitaires sur le contexte d'authentification + E2E-01 (login & protection des routes).

---

## Phase 2 : Gestion Académique & Éditeur Structuré
- **Objectif** : Permettre la structuration complète du cursus UGANC (Année → Semestre → Matière → Chapitre → Leçon) et la prise de notes.
- **Dépendances** : Phase 1.
- **Tâches techniques** :
  1. Développer les services et Server Actions du module `academics` avec validation Zod.
  2. Construire les vues hiérarchiques (arborescence des matières/chapitres, fiches leçons).
  3. Intégrer l'éditeur **Tiptap** avec sauvegarde automatique débouncée (`content_json` + `content_markdown`) et blocs sémantiques (*Définition*, *Théorème*, *Code*).
- **Critères d'acceptation** : Création et navigation fluide dans l'arborescence L1 IA & Analyse Prédictive ; persistance fiable des notes Tiptap sur desktop et mobile.
- **Tests requis** : Tests d'intégration Drizzle sur la hiérarchie + E2E-02.

---

## Phase 3 : Centre Documentaire & Worker Python
- **Objectif** : Assurer l'ingestion, l'extraction de texte multi-formats, le classement assisté et la recherche plein texte.
- **Dépendances** : Phase 2.
- **Tâches techniques** :
  1. Configurer le bucket privé Supabase Storage et les Server Actions d'upload par URL signée.
  2. Développer le Worker Python (`worker/`) avec `pymupdf`, `python-docx`, `python-pptx`, `pytesseract` et le classifieur heuristique de matière/chapitre.
  3. Connecter la file PGMQ `document_extraction` et le webhook de rappel `/api/webhooks/worker-callback`.
  4. Implémenter la prévisualisation de documents et la barre de recherche globale PostgreSQL FTS avec surbrillance et numéro de page.
- **Critères d'acceptation** : Upload d'un PDF, DOCX, PPTX et image lisible ; extraction complète en arrière-plan ; suggestion de classement validable/modifiable ; recherche FTS < 250 ms.
- **Tests requis** : Suite `pytest` complète sur les 5 formats + test d'intégration FTS + E2E-03.

---

## Phase 4 : Planificateur Intelligent & Gestion des Aléas
- **Objectif** : Unifier l'emploi du temps UGANC (y compris reports et changements de groupes), les tâches académiques et les tickets professionnels.
- **Dépendances** : Phase 2.
- **Tâches techniques** :
  1. Intégrer **FullCalendar** avec thème personnalisé *Obsidian Champagne*.
  2. Implémenter `schedule_slots` (grille hebdomadaire) et `schedule_exceptions` (cours reporté, annulé, changement de groupe).
  3. Implémenter le gestionnaire de `tasks` (devoirs, examens, tickets pro).
  4. Développer l'algorithme déterministe de proposition de `study_sessions` et l'interface d'approbation/modification humaine.
- **Critères d'acceptation** : Un cours reporté libère automatiquement sa plage et permet de valider une session de révision proposée sans jamais modifier le planning sans accord.
- **Tests requis** : Tests unitaires exhaustifs du moteur de créneaux libres + E2E-05.

---

## Phase 5 : Évaluations, Suivi de Maîtrise & Assistant IA Hybride (0 $)
- **Objectif** : Déployer le centre d'exercices/quiz/flashcards, le calcul objectif de maîtrise et l'Assistant IA à budget nul.
- **Dépendances** : Phases 2 et 3.
- **Tâches techniques** :
  1. Implémenter le module `assessments` (QCM, exercices, flashcards SM-2) et le moteur de calcul `progress` (règle stricte *Lu ≤ 40 %* vs *Maîtrisé ≥ 80 %*).
  2. Intégrer les graphiques **Recharts** dans les vues *Suivi des progrès* et *Dashboard*.
  3. Développer le module `ai-assistant` : recherche de contexte FTS, 4 modes (*Professeur*, *Exercices*, *Révision*, *Résumé*), générateur de prompts ChatGPT/Gemini, importeur de réponses avec citations et connecteur API gratuite optionnel avec fallback quota.
- **Critères d'acceptation** : Distinction visible entre lecture et maîtrise ; génération et réimportation fluide d'une session ChatGPT/Gemini avec citations de pages ; 0 $ dépensé.
- **Tests requis** : Tests unitaires sur le score de maîtrise, SM-2 et parseur IA + E2E-04 et E2E-06.

---

## Phase 6 : Moteur d'Automatisation, PWA, Exports & Production
- **Objectif** : Finaliser les règles déterministes d'automatisation, la PWA, les sauvegardes ZIP et le durcissement production.
- **Dépendances** : Phases 1 à 5.
- **Tâches techniques** :
  1. Implémenter le moteur `automation` (détection chapitres non étudiés 48 h, retards, génération déterministe de flashcards/quiz depuis Tiptap, rappels) et le Cron `/api/cron/automation`.
  2. Configurer les notifications internes et l'envoi d'emails critiques via **Resend**.
  3. Activer le manifeste et le Service Worker **Next.js PWA**.
  4. Implémenter l'export ZIP complet (`/api/export/zip`), la suppression de compte (`/api/account`), Sentry et le workflow GitHub Actions de sauvegarde chiffrée quotidienne.
- **Critères d'acceptation** : Application installable en PWA sur mobile/desktop, export ZIP complet restaurable, monitoring Sentry actif, passage complet de la suite CI/CD.
- **Tests requis** : Tests d'intégration sur l'idempotence des règles d'automatisation, test de restauration d'archive ZIP et exécution complète de la suite Playwright.
