# DECISIONS — Registre des Décisions Techniques (ADR)

Ce document distingue explicitement :
1. **Les décisions validées** issues du cadrage initial.
2. **Les choix techniques déduits** nécessaires pour rendre l'architecture cohérente et exécutable.
3. **Les points ouverts** nécessitant une validation humaine avant ou pendant l'implémentation.

---

## 1. Décisions Validées (Figées)

| ID | Décision | Justification & Impact |
| :--- | :--- | :--- |
| **ADR-001** | **Architecture Modular Monolith sur Next.js App Router + TypeScript** | Évite la complexité des microservices tout en isolant les 9 modules métier. |
| **ADR-002** | **Périmètre MVP strictement mono-utilisateur** | Simplifie l'UX, verrouille la sécurité autour d'un seul propriétaire (`OWNER_USER_ID`) et élimine toute gestion multi-tenant. |
| **ADR-003** | **Design System Obsidian Champagne (Dark & Light, Manrope + Inter, Lucide)** | Identité visuelle cohérente et lisible pour des sessions d'étude prolongées. |
| **ADR-004** | **Budget IA = 0 $ (Architecture hybride)** | Aucune dépendance à une API LLM payante ; priorité au FTS local + pont manuel structuré vers ChatGPT/Gemini + API gratuite strictement optionnelle. |
| **ADR-005** | **Gouvernance humaine sur le planning et le classement** | Le planificateur et le classifieur documentaire proposent des actions, mais n'imposent aucune modification majeure sans approbation. |
| **ADR-006** | **Distinction stricte « Lu » vs « Maîtrisé »** | Un contenu uniquement consulté est plafonné à 40 % de maîtrise tant qu'aucun exercice ou quiz n'a validé l'acquisition. |

---

## 2. Choix Techniques Déduits (Résolution des Contraintes)

| ID | Problème identifié | Choix technique déduit | Justification |
| :--- | :--- | :--- | :--- |
| **ADR-007** | Vercel ne supporte pas les binaires Tesseract OCR ni un worker Python persistant | **Déploiement d'un Worker Python léger séparé** (Docker `python:3.11-slim` + Tesseract `fra`) couplé via PGMQ et webhook HTTP | Permet d'exécuter `pymupdf`, `python-docx`, `python-pptx` et `pytesseract` gratuitement sans alourdir le bundle Next.js. |
| **ADR-008** | PGMQ stocke des messages mais ne déclenche pas de code seul | **Couplage Webhook immédiat + Cron horaire** (`/api/cron/automation`) | Garantit à la fois la réactivité lors de l'upload d'un document et la fiabilité de rattrapage en cas de redémarrage du worker. |
| **ADR-009** | Drizzle contourne RLS si connecté avec le rôle propriétaire PostgreSQL | **Double barrière** : RLS activé pour les rôles Supabase (`anon` révoqué, `authenticated` filtré sur `auth.uid()`) + wrapper serveur obligatoire `requireOwnerSession()` dans Drizzle — **mise en œuvre précisée par ADR-014** | Garantit l'étanchéité totale des données même en cas d'erreur sur une couche. |
| **ADR-010** | Besoin de citer les numéros de pages/slides dans l'Assistant IA | Stockage d'un tableau JSONB `structured_pages` (`[{ page, text }]`) lors de l'extraction Python | Permet d'associer chaque extrait FTS à sa page exacte dans le document source. |
| **ADR-011** | Gestion des reports de cours UGANC et changements de groupes sans perdre l'emploi du temps type | Séparation en deux tables : `schedule_slots` (grille hebdomadaire récurrente) et `schedule_exceptions` (dérogations datées) | Préserve l'historique réel des cours tenus tout en permettant le recalcul dynamique des créneaux libres. |

---

## 3. Décisions du propriétaire du 01/12/2026 (issues de l'audit — `AUDIT_REPORT.md`)

Décisions prises par le propriétaire après l'audit documentaire. Elles sont **figées** au même titre que le §1 et ne remplacent aucune décision antérieure : elles précisent leur mise en œuvre ou tranchent des points ouverts.

| ID | Décision | Justification & Impact | Constats résolus |
| :--- | :--- | :--- | :--- |
| **ADR-012** | **Ordre de préséance documentaire** : (1) DECISIONS (ADR) > (2) Cahier des charges v1.1 validé et ses annexes > (3) documents techniques (`TRD`, `ARCHITECTURE`, `DATABASE_SCHEMA`, `API_SPECIFICATION`, `SECURITY`, `DEVOPS`, etc.) > (4) `PRD`, `PROJECT_OVERVIEW`. | Un agent sait quel document l'emporte. Les reclassements de priorité du cahier des charges sont validés : API IA gratuite (P1), e-mails d'examen (P1), installation PWA (P1), Sentry (P1), sauvegarde serveur immédiate (P2) ; mode Extraits, export sans documents et brouillons locaux sont P0. | AUD-C04 |
| **ADR-013** | **Racine du dépôt** : le dépôt Git `acadex/` contient `docs/` à sa racine ; branches `main` (production) et `develop` (intégration). | Conforme à ARCHITECTURE §6 ; les chemins des scripts (`docs/cahier-des-charges/outils/…`) fonctionnent depuis la racine. | AUD-C05 |
| **ADR-014** | **Stratégie d'accès aux données (option A)**. (1) Drizzle se connecte côté serveur avec le rôle propriétaire de la base (`DATABASE_URL`) : **RLS ne filtre pas ces requêtes**. (2) La barrière applicative effective est `requireOwnerSession()` (nom unique) + filtre `user_id` obligatoire dans chaque repository. (3) RLS activé et forcé sur toutes les tables, `anon` révoqué, politiques `auth.uid() = user_id` : protège les accès directs (clé `anon`, PostgREST, Storage). (4) Les traitements sans session (cron, webhook du worker) passent par un **contexte système** unique `requireSystemContext()` qui vérifie le secret en temps constant et renvoie `OWNER_USER_ID`. (5) La clé `service_role` n'est utilisée que par : suppression du compte, purge Storage (AUTO-R13), lecture des fichiers pour l'export ZIP, provisionnement (`seed-owner`). (6) Le worker utilise un **rôle PostgreSQL dédié** (`acadex_worker`) limité à la file `document_extraction` et aux colonnes d'extraction de `documents`, + lecture de `subjects`/`chapters`. | Rend ADR-009 exécutable et vérifiable ; le contrôle d'accès ne dépend plus d'un comportement implicite de RLS. | AUD-C01, ECART-15 |
| **ADR-015** | **Runtime et versions figées** : Node.js **22 LTS** (remplace Node 20, en fin de vie depuis le 30/04/2026) ; versions majeures du TRD confirmées et figées en versions exactes : Next.js 15, React 19, TypeScript 5, pnpm 9, Tailwind CSS 3.4, Tiptap 2, Zod 3, React Hook Form 7, TanStack Query 5, Recharts 2, FullCalendar 6, date-fns 4, Drizzle ORM (version 0.x figée à l'installation). Python 3.11. | Évite la dérive vers des majeures non documentées (Next 16, Tailwind 4, Tiptap 3, Zod 4, Recharts 3) ; toute montée de version majeure exige une nouvelle ADR. | AUD-I05 |
| **ADR-016** | **Bibliothèques complémentaires autorisées** (règle d'or n°1) : voir §4. | Besoins avérés par des exigences P0/P1. | AUD-I04, ECART-14 |
| **ADR-017** | **Index plein texte par page en P0** : table `document_pages` (ESR-11) avec `search_vector` par page, **stockage unique du texte extrait** (réalise ADR-010 sous forme de table : les colonnes `documents.extracted_text` et `documents.structured_pages` ne sont pas créées) ; `documents.search_vector` n'indexe plus que le titre. Configuration FTS `french_unaccent` (ESR-09). | Recherche avec numéro de page, extraits IA paginés, contournement de la limite de 1 Mo d'un `tsvector`, économie de la base de 500 Mo. | AUD-I02, ECART-05, ECART-07 |
| **ADR-018** | **Cinq états de chapitre** : `not_started`, `in_progress`, `read` (affiché « Lu », remplace `reviewed`), `to_review` (« À réviser »), `mastered` (« Maîtrisé ») ; forçage manuel via `status_override` (jamais `mastered`). | Lisibilité ; aucune migration existante à reprendre. | ECART-01, OPEN-006 |
| **ADR-019** | **Calcul de la maîtrise** : poids 20 % auto-évaluation / 35 % exercices / 35 % quiz / 10 % rétention des flashcards (`MASTERY_WEIGHTS`) ; moyenne **renormalisée sur les composantes disponibles** ; plafond de 40 % sans validation pratique (ADR-006) ; tentative réussie = score ≥ 60 % ; « Maîtrisé » = M ≥ 80 % (seuil fixe) et ≥ 1 tentative réussie ; l'objectif par matière sert aux alertes et au planificateur. | Règle unique, testable (M06 §4). | ECART-02, ECART-20, OPEN-004, OPEN-005, H-12 |
| **ADR-020** | **Citations vérifiables** : extraits numérotés `[S1]…[Sn]` dans le prompt ; les extraits fournis sont conservés dans `ai_responses.context_excerpts_json` (ESR-15). | Vérification déterministe des citations après coup. | ECART-12, OPEN-007 |
| **ADR-021** | **Accessibilité du design system** : teintes ajustées pour atteindre WCAG 2.1 AA et jeu complet de tokens shadcn/ui + tokens d'état (voir DESIGN_SYSTEM §2). L'identité *Obsidian Champagne* (ADR-003) est conservée. | Conformité NFR-A11Y-002. | AUD-I09, ECART-13 |
| **ADR-022** | **E-mails d'authentification via Resend en SMTP** de Supabase Auth (palier gratuit, expéditeur sandbox au départ, cf. OPEN-003). | La réinitialisation du mot de passe (P0) n'est pas fiable avec le service e-mail intégré de Supabase. | AUD-I10 |
| **ADR-023** | **Extensions de schéma P0 acceptées** : ESR-01, -02, -03, -04, -07 (fenêtre d'étude), -09, -11, -12, -15, -16, intégrées à DATABASE_SCHEMA avant la migration initiale ; ESR P1/P2 restent différées. | Migration initiale complète. | OPEN-011, AUD-C02 |
| **ADR-024** | **Ordonnancement** : cron horaire par GitHub Actions (`automation-cron.yml`) + cron Vercel quotidien de secours ; réveil du worker après réponse via `after()` de Next.js (jamais un appel non attendu). | Respect du plan Vercel Hobby ; maintien de l'activité Supabase. | ECART-03, AUD-I06 |
| **ADR-025** | **Ordre d'implémentation révisé** : le noyau de calcul `progress` est livré en Phase 2 ; `notifications` et le cron minimal (règles de maintenance) en Phase 3 (voir IMPLEMENTATION_PLAN). | Dépendances réelles entre modules. | AUD-I01 |
| **ADR-026** | **Palette des matières** : 12 teintes fixes (`SUBJECT_COLORS`, module academics), dont `#C5A66D` par défaut ; la couleur est une donnée, jamais un jeton du thème. | M02 §5 exigeait une palette absente du DESIGN_SYSTEM. | M02 §5 |
| **ADR-027** | **Stockage de « À réviser »** : manuel ou automatique (BR-084), il est porté par `chapters.status_override = 'to_review'` daté par `status_override_at` ; levé par une tentative réussie postérieure. | Règle 1 de M06 §4.3 évaluable sans colonne supplémentaire. | M06 §4.3, ESR-01 |
| **ADR-028** | **Semestre courant** : refus (`UNPROCESSABLE` / `NOT_IN_CURRENT_YEAR`) de rendre courant un semestre hors de l'année courante ; changer d'année courante retire le semestre courant de l'ancienne. | BR-015 (2e partie) sans état incohérent. | BR-015 |
| **ADR-029** | **Assistant P03 sur une route dédiée** `/academics/setup` ; `/academics` et le Dashboard y renvoient tant que le cursus n'est pas configuré. | Les Server Actions revalident la page courante : l'assistant doit survivre à ces rendus jusqu'à l'écran final. | P03 |
| **ADR-030** | **Worker Python sur Hugging Face Spaces** (Docker privé, jeton d'accès `PYTHON_WORKER_ACCESS_TOKEN`). | Mémoire suffisante pour l'OCR, gratuit ; réveil lent accepté (traitement asynchrone). | OPEN-001 |
| **ADR-031** | **Quota de stockage : 950 Mo** (`STORAGE_QUOTA_BYTES = 996147200`). | Marge sous la limite gratuite de 1 Go de Supabase Storage. | OPEN-010 |
| **ADR-032** | **Tout dans le cloud** : un seul projet Supabase (`ykoymomdnqltsgcvgcyo`, eu-west-1) pour le développement et la production, application déployée sur Vercel. La CI garde un Supabase local jetable sur le runner pour l'intégration et les E2E (aucune donnée de test dans le projet réel). Migrations appliquées sur le projet cloud et journalisées dans `drizzle.__drizzle_migrations`. | Budget nul, propriétaire unique ; isolation des tests préservée. | Chantier cloud |
| **ADR-033** | **Connexion à la base par le pooler Supavisor** (`aws-1-eu-west-1`) : port 6543 (transaction) pour l'application, 5432 (session) pour migrations et scripts ; la connexion directe est IPv6 uniquement. Client postgres.js : `idle_timeout` 20 s, `max_lifetime` 5 min. | Réseau sans IPv6 ; connexions mortes coupées par le pooler. | Chantier cloud |
| **ADR-034** | **Pas de confirmation d'e-mail** dans Supabase Auth : inscriptions désactivées, compte unique créé confirmé par `seed:owner`. | Aucune inscription publique : la confirmation n'apporte rien. | M00, ADR-022 |
| **ADR-035** | **Travail direct sur `main`** (développeur unique) : pas de branche ni de pull request ; la CI reste un contrôle automatique à chaque push. | Simplicité. | DEVOPS |
| **ADR-036** | **Auto-évaluation** : 0 « Pas encore abordé », 25 « J'en ai une idée », 50 « Je comprends avec mes notes », 75 « Je sais refaire seul », 100 « Je pourrais l'expliquer ». Lecture d'une leçon par l'action dédiée `setLessonRead` (au lieu de `upsertLesson` avec `isRead`). | FR-PROG-004 ; une coche ne renvoie pas tout le formulaire de leçon. | M06, API §2.1 |

---

## 4. Bibliothèques complémentaires autorisées (ADR-016)

Versions exactes figées dans `package.json` / `requirements.txt` à l'installation, compatibles avec ADR-015.

| Domaine | Bibliothèque | Besoin couvert |
| :--- | :--- | :--- |
| Accès base | `postgres` (postgres.js) | Pilote de Drizzle (`prepare: false` pour le pooler) |
| Formules | `katex` + extension mathématique Tiptap | H-07 (notes, questions, flashcards) |
| Recherche / commandes | `cmdk` | Palette de recherche (SCR-SRCH-01) |
| Notifications UI | `sonner` | Toasts |
| Tableaux | `@tanstack/react-table` | `DataTable` |
| PWA (P1) | `@serwist/next` | Manifeste et Service Worker |
| Aperçu PDF | `pdfjs-dist` (ou `react-pdf`) | FR-DOC-011 sur mobile, navigation par page |
| Markdown | `react-markdown`, `remark-gfm`, `remark-math`, `rehype-katex`, `rehype-sanitize` | Rendu assaini des notes et réponses IA (NFR-SEC-008) |
| Conversion Tiptap ↔ Markdown | Extension Markdown pour Tiptap 2 | `content_markdown`, FR-AI-012 |
| Fuseaux horaires | `@date-fns/tz` | BR-112 |
| Glisser-déposer | `@dnd-kit/core`, `@dnd-kit/sortable` | Réordonnancement accessible (FR-ACAD-006) |
| Archive ZIP | `archiver` | Export en flux (FR-SET-008) |
| Isolation serveur | `server-only` | Interdire l'import du code serveur côté client |
| Thème | `next-themes` | Thème sans flash (FR-SET-003) |
| Outillage | `@commitlint/cli`, `@commitlint/config-conventional`, `typescript-eslint`, `eslint-config-next`, `prettier-plugin-tailwindcss`, `@vitest/coverage-v8`, `@axe-core/playwright`, `@lhci/cli`, `tsx` | Qualité, tests, accessibilité, performance, scripts |
| Sécurité CI | `gitleaks` (action), `pnpm audit`, `pip-audit` | NFR-SEC-006, NFR-SEC-013 |
| Worker Python | `fastapi`, `uvicorn`, `charset-normalizer` ; dev : `pytest`, `ruff`, `pip-audit` | Serveur HTTP, détection d'encodage, tests |

---

## 5. Points Ouverts Nécessitant une Validation

Points restant ouverts après le 01/12/2026. Ils ne bloquent pas la Phase 1.

| ID | Point ouvert | Options envisageables | Impact | Bloquant pour |
| :--- | :--- | :--- | :--- | :--- |
| **OPEN-002** | **Activation d'une clé API IA gratuite optionnelle** | Option A : Rester 100 % en mode *Pont Manuel ChatGPT/Gemini*<br>Option B : Ajouter une clé Google AI Studio (Gemini Free Tier) ou Groq | Optionnel (P1, ADR-012). | P1 |
| **OPEN-003** | **Domaine d'envoi pour les emails Resend** | Option A : Domaine sandbox Resend (`onboarding@resend.dev`) vers l'adresse personnelle du propriétaire<br>Option B : Domaine personnalisé DNS (payant) | L'option A suffit pour un usage mono-utilisateur à budget nul ; utilisée aussi par ADR-022. | P1 |
| **OPEN-008** | **Emplacement des clés IA gratuites** | Variables d'environnement serveur (recommandé) / base chiffrée | Lié à OPEN-002. | P1 |
| **OPEN-009** | **Validation des seuils hypothétiques** (BR-067, BR-084, coefficients M05 §4) | Valeurs proposées, révisables après 4 semaines d'usage | Constantes centralisées. | Phases 4–6 |
| **OPEN-012** | **Sauvegarde automatique des fichiers Storage** (non couverte par `pg_dump`) | Copie chiffrée périodique du bucket hors GitHub Artifacts / export ZIP manuel mensuel assumé comme seule sauvegarde des fichiers | Plan de reprise après sinistre (AUD-I08). | Avant 1.0.0 |
