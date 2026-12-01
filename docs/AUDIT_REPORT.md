# AUDIT_REPORT — Audit documentaire et préparation technique d'ACADEX

| | |
| :--- | :--- |
| **Date** | 01/12/2026 |
| **Rôle** | Technical Lead — audit préalable au développement |
| **Périmètre audité** | Intégralité de `docs/` : 17 documents techniques racine + 18 annexes `cahier-des-charges/` + `outils/build_matrix.py` (36 fichiers, ≈ 500 Ko) |
| **Statut** | Audit du 01/12/2026. **Suite donnée le même jour** : décisions du propriétaire consignées dans DECISIONS (ADR-012 à ADR-025) et reportées dans les documents (Mission 2). La Partie B (structure du dépôt) reste une proposition. |

> Les chemins et l'état décrits ci-dessous sont ceux de l'audit (avant résolution) ; la documentation se trouve désormais à `docs/` à la racine du dépôt.
>
> Convention : chaque constat porte un identifiant `AUD-C` (critique), `AUD-I` (important) ou `AUD-M` (mineur). Lorsqu'un constat était déjà recensé par le cahier des charges, son identifiant d'origine (`ECART-xx`, `OPEN-xxx`, `ESR-xx`, `CAM-xx`) est cité ; les constats **nouveaux** (non recensés jusqu'ici) sont marqués **[NOUVEAU]**.
>
> Les limites des offres gratuites citées (Supabase, Vercel, GitHub, Render, Hugging Face) reflètent l'état connu des fournisseurs et **doivent être revérifiées sur leurs pages officielles** au moment de la décision : elles évoluent.

---

## Partie A — Rapport d'audit

### 1. État général de la documentation

**Verdict : documentation de très bonne qualité, exploitable, mais pas encore « prête à coder » sans une passe de résolution.**

| Critère | Évaluation |
| :--- | :--- |
| Couverture fonctionnelle | Excellente : 10 annexes modules, 148 FR (124 P0), 55 NFR, 78 BR, 15 parcours, 252 critères d'acceptation et cas de test. |
| Traçabilité | Vérifiée : `build_matrix.py` exécuté sur une **copie** de `docs/` → « OK : aucune incohérence d'identifiants » ; la matrice publiée est à jour (diff nul). |
| Honnêteté des écarts | Remarquable : 23 écarts, 15 hypothèses, 11 recommandations et 11 décisions ouvertes déjà consignés (`ECARTS_ET_DECISIONS_OUVERTES.md`). |
| Statut de validation | **Problème** : le cahier des charges v1.0 est « À valider » ; 11 décisions ouvertes et 16 extensions de schéma (ESR) ne sont pas tranchées ; les documents techniques racine (DATABASE_SCHEMA, API_SPECIFICATION, TRD, DEVOPS) n'intègrent pas encore les corrections que le cahier des charges exige. |
| Cohérence technique | Bonne dans l'ensemble, mais **un point de sécurité structurant est incohérent** (Drizzle/RLS, AUD-C01) et plusieurs contrats/données nécessaires à la migration initiale manquent (AUD-C02). |
| Fraîcheur des versions | À reprendre : Node 20 LTS est arrivé en fin de vie (30/04/2026) ; plusieurs bibliothèques ont publié une nouvelle version majeure depuis la rédaction du TRD (AUD-I05). |
| État du dépôt | Le « dépôt » n'est pas initialisé : pas de Git, et la documentation est imbriquée dans `ACADEX_docs_cahier_des_charges/docs/` au lieu de `acadex/docs/` (AUD-C05). |

### 2. Décisions techniques confirmées

#### 2.1 Décisions validées (figées — DECISIONS §1) — **à ne pas remettre en cause**

| ID | Décision |
| :--- | :--- |
| ADR-001 | Modular Monolith sur Next.js App Router + TypeScript |
| ADR-002 | MVP strictement mono-utilisateur (`OWNER_USER_ID`) |
| ADR-003 | Design System *Obsidian Champagne* (Dark & Light, Manrope + Inter, Lucide) |
| ADR-004 | Budget IA = 0 $ (FTS local + pont manuel ChatGPT/Gemini ; API gratuite strictement optionnelle) |
| ADR-005 | Gouvernance humaine : le système propose, l'utilisateur valide (planning, classement) |
| ADR-006 | « Lu » ≠ « Maîtrisé » : plafond de 40 % sans validation pratique |

#### 2.2 Choix techniques déduits (DECISIONS §2) — adoptés par tous les documents, considérés comme acquis

| ID | Choix |
| :--- | :--- |
| ADR-007 | Worker Python séparé (Docker `python:3.11-slim` + Tesseract `fra`) |
| ADR-008 | Couplage webhook immédiat + cron de rattrapage |
| ADR-009 | Double barrière RLS + garde applicative — **mise en œuvre à clarifier (AUD-C01)** |
| ADR-010 | `structured_pages` JSONB `[{page, text}]` pour les citations |
| ADR-011 | `schedule_slots` (grille récurrente) + `schedule_exceptions` (dérogations datées) |

#### 2.3 Stack confirmée (TRD §1)

Next.js 15 App Router · TypeScript strict (`strict`, `noUncheckedIndexedAccess`) · pnpm 9 · Tailwind 3.4 + shadcn/ui + Lucide · Tiptap 2 · React Hook Form 7 + Zod 3 · TanStack Query 5 · Recharts 2 + FullCalendar 6 · date-fns · Supabase (PostgreSQL 15+, Auth, Storage, Queues/PGMQ) · Drizzle ORM + drizzle-kit · Worker Python 3.11 (`pymupdf`, `python-docx`, `python-pptx`, `pytesseract`) · Resend · Sentry · ESLint + Prettier · Vitest + Playwright · Vercel + GitHub Actions.

#### 2.4 Paramètres métier stables (validés par les documents sources)

50 Mo max par fichier · liste blanche de 8 MIME · URL signées 300 s · budget de contexte IA 6 000 caractères · seuil de suggestion 0,35 · plafond de lecture 40 % · « Maîtrisé » ≥ 80 % · poids 20/35/35/10 · SM-2 simplifié à 4 niveaux · 3 tentatives PGMQ (`vt` 120 s / 60 s) · fuseau `Africa/Conakry`, stockage UTC · interface en français · thème sombre par défaut.

### 3. Incohérences détectées

#### 3.1 Critiques

| ID | Constat | Documents | Réf. existante |
| :--- | :--- | :--- | :--- |
| **AUD-C01** | **La « double barrière » RLS + Drizzle n'est pas exécutable telle que décrite.** (1) TRD §2.3 admet que Drizzle, connecté avec la chaîne propriétaire (`DATABASE_URL`), **contourne RLS** : RLS ne protège donc pas les accès applicatifs, seulement les accès via la clé `anon`/PostgREST. (2) SECURITY §3 impose `FORCE ROW LEVEL SECURITY` : si le rôle de connexion n'a pas l'attribut de contournement, `auth.uid()` vaut `NULL` hors contexte JWT et **toutes les requêtes Drizzle renverraient 0 ligne ou échoueraient au `WITH CHECK`** — le comportement exact dépend du rôle utilisé, que **aucun document ne fixe**. (3) Aucun mécanisme n'injecte le contexte JWT dans la transaction (`SET LOCAL ROLE authenticated` + `request.jwt.claims`). (4) Le cron (`/api/cron/automation`), le webhook du worker et la purge AUTO-R13 s'exécutent **sans session utilisateur**, alors que tout repository « requiert un `userId` validé par la session » : le **contexte système** n'est spécifié nulle part. (5) SECURITY §3 limite la clé `service_role` au worker et à la suppression de compte, mais la purge Storage (R13), la suppression via `DELETE /api/account` (sur Vercel) et l'export des fichiers en ont aussi besoin. (6) Trois noms pour le garde-fou. | TRD §2.3, ARCHITECTURE §4.3, SECURITY §2–3, ADR-009, M08 | ECART-15 (nommage seulement) — **[NOUVEAU]** pour (1)–(5) |
| **AUD-C02** | **Le schéma de données n'est pas prêt pour la migration initiale** alors qu'IMPLEMENTATION_PLAN Phase 1 exige « l'ensemble des tables » dans `0000_init.sql`. Manquent : les ESR P0 (ESR-01 états de chapitre, -02 `assessment_attempts`, -03 `availability_blocks`, -04 hash/avertissements, -07 fenêtre d'étude, -09 FTS insensible aux accents, -12 unicité des exceptions, -15 extraits du prompt, -16 index d'unicité) ; les décisions OPEN-006 (`reviewed` vs `read`), OPEN-007, OPEN-011. **Lacunes nouvelles** : plusieurs tables n'ont pas les colonnes `created_at`/`updated_at` promises par §1 (`schedule_slots`, `schedule_exceptions`, `questions`, `flashcards`, `notifications`…) et le mécanisme de mise à jour de `updated_at` (trigger SQL ou Drizzle) n'est pas choisi ; `study_sessions` n'a ni `started_at` ni `completed_at` (le chronomètre AC-DASH-003 et la correction « manquée → terminée » sont impossibles à persister) ; une proposition de report (R03) n'a pas de lien vers la session d'origine ; « l'ancienne échéance journalisée » (AC-PLAN-021) n'a pas de support défini ; `notifications` et `automation_logs` n'ont pas de types de colonnes ; le segment `{year}` du chemin Storage est ambigu (année civile ou universitaire). | DATABASE_SCHEMA, IMPLEMENTATION_PLAN, CONTRATS_DONNEES_API §2 | ECART-01, -05, -12, -18 ; OPEN-006, -007, -011 — **[NOUVEAU]** pour les lacunes listées |
| **AUD-C03** | **Les contrats d'API des phases 1–2 manquent** : création/modification/suppression des semestres, matières, chapitres, leçons et notes, réordonnancement, calcul d'impact (CAM-03) ; route `/auth/callback` et pages de réinitialisation (CAM-12) ; profil et préférences (CAM-11). Le mode d'emploi du cahier des charges (§22.2) impose leur report dans API_SPECIFICATION **avant** la phase concernée. | API_SPECIFICATION, CONTRATS_DONNEES_API §3 | CAM-03, CAM-11, CAM-12 |
| **AUD-C04** | **Source de vérité ambiguë.** README déclare `docs/` « source de vérité unique », mais le cahier des charges (statut « À valider ») **modifie le périmètre** du PRD et de PROJECT_OVERVIEW : API IA gratuite (PRD FR-AI-06, MVP) → P1 ; e-mails d'examen (PRD FR-AUTO-03) → P1 ; installation PWA (PROJECT_OVERVIEW §4.1 « inclus dans le MVP ») → P1 (NFR-COMP-005) ; Sentry (TRD, stack) → P1 ; « sauvegarde immédiate » (PRD FR-SET-04) → P2 ; et ajoute des exigences P0 (mode Extraits, export sans documents, brouillons locaux). Un agent de développement ne peut pas savoir quel document l'emporte. | README, PRD, PROJECT_OVERVIEW, CAHIER_DES_CHARGES §18 | Partiellement ECART-09/-10 — **[NOUVEAU]** pour la règle de préséance |
| **AUD-C05** | **Dépôt non initialisé et arborescence non conforme.** Pas de dépôt Git ; la documentation est à `ACADEX_docs_cahier_des_charges/docs/` alors que ARCHITECTURE §6 la place à `acadex/docs/` ; le chemin du script de matrice (`docs/cahier-des-charges/outils/…`) suppose `docs/` à la racine. | ARCHITECTURE §6, CAHIER_DES_CHARGES §22.4 | **[NOUVEAU]** |

#### 3.2 Importantes

| ID | Constat | Documents | Réf. existante |
| :--- | :--- | :--- | :--- |
| **AUD-I01** | **Ordre des phases incompatible avec les dépendances réelles.** Phase 4 (planificateur) dépend « de la Phase 2 seulement », mais son algorithme (M05 §4, étapes 3–4) utilise la maîtrise M et l'état « À réviser », calculés par `progress` (Phase 5). Phase 2 appelle déjà le recalcul (`upsertLesson` met à jour `last_studied_at`, AC-ACAD-010 vérifie le plafond). Phase 3 émet des notifications `doc_ready` et a besoin du cron horaire pour réveiller le worker (ECART-17, AUTO-R11), alors que notifications et cron sont en Phase 6. | IMPLEMENTATION_PLAN, M05, M06, M03, M08 | **[NOUVEAU]** |
| **AUD-I02** | **La recherche par page et les extraits IA (P0) reposent sur une structure P1.** FR-SRCH-002 (page de la meilleure correspondance) et FR-AI-002 (Top-K extraits avec page) sont P0, mais l'index est **par document** (`documents.search_vector`) ; retrouver le passage et la page impose de re-vectoriser `structured_pages` à chaque requête (`jsonb_array_elements` + `to_tsvector`), difficilement compatible avec p95 ≤ 250 ms sur 1 000 pages (NFR-PERF-004). La table `document_pages` (ESR-11) qui résout ce point est classée P1. S'y ajoutent la limite de 1 Mo d'un `tsvector` et le double stockage du texte face aux 500 Mo de la base. | M00, M04, DATABASE_SCHEMA §3.7, CONTRATS §2 | ECART-07, ESR-11, OPEN-010 — **[NOUVEAU]** pour l'incompatibilité P0/P1 |
| **AUD-I03** | **La « visionneuse PDF native » ne tient pas les exigences sur mobile.** Chrome Android ne rend pas les PDF en ligne (téléchargement) et Safari iOS les affiche mal dans un cadre ; la navigation `?page=N`, le zoom et le saut de page (FR-DOC-011, AC-DOC-016, `DocumentViewer`) supposent un rendu PDF côté client (PDF.js), **absent de la stack et d'ECART-14**. La CSP (`frame-src`/`img-src` vers le domaine Supabase) n'est pas spécifiée pour l'aperçu. | PRD FR-DOC-06, M03, SPECIFICATIONS_UI_UX §4, SECURITY §5 | **[NOUVEAU]** |
| **AUD-I04** | **Dépendances nécessaires non inscrites.** ECART-14 en liste 6 ; l'audit en relève une vingtaine d'autres indispensables (rendu PDF, Markdown assaini, conversion Tiptap ↔ Markdown, fuseaux horaires date-fns, pilote PostgreSQL de Drizzle, génération ZIP en flux, glisser-déposer, serveur HTTP du worker, etc.). La règle d'or n°1 du README interdit de les ajouter sans inscription dans DECISIONS. Liste complète au §5. | README, TRD §1 | ECART-14, R-07 — **[NOUVEAU]** pour l'extension de la liste |
| **AUD-I05** | **Versions à actualiser et à figer.** Node 20 LTS est **en fin de vie depuis le 30/04/2026** (plus de correctifs de sécurité ; dépréciation progressive chez Vercel). Depuis la rédaction du TRD, de nouvelles versions majeures existent (Next.js 16 — qui renomme `middleware.ts` —, Tailwind 4, Tiptap 3, Zod 4, Recharts 3, Drizzle 0.4x/1.0) : un agent qui installe « la dernière version » sortira de la stack documentée. Next 15 embarque React 19 : la compatibilité de Tiptap 2, Recharts 2 et FullCalendar 6 avec React 19 doit être vérifiée à l'installation. Les limites Vercel citées (10–60 s) sont anciennes. | TRD §1, §2.1 | **[NOUVEAU]** |
| **AUD-I06** | **Infrastructure de planification incomplète.** Cron horaire impossible sur Vercel Hobby (ECART-03) ; le workflow `automation-cron.yml` n'existe pas dans DEVOPS ; **budget de minutes GitHub Actions** non évalué : 24 exécutions/jour × 30 = 720 min/mois (minute facturée arrondie au supérieur par job) + sauvegardes + CI avec Supabase local (images Docker) et Playwright 3 navigateurs × 3 tailles — risque réel de dépasser les 2 000 min/mois d'un dépôt **privé** gratuit. L'appel « fire-and-forget » au worker depuis une fonction serverless (TRD §2.2) peut être interrompu à la fin de la réponse : il faut un mécanisme explicite (`after()` de Next.js ou appel attendu avec délai court). | ARCHITECTURE §4.4, TRD §2.2, DEVOPS | ECART-03, RSK-03 — **[NOUVEAU]** pour minutes et fire-and-forget |
| **AUD-I07** | **Worker Python sous-spécifié.** Hébergeur non choisi (OPEN-001) ; Render Free : 512 Mo de RAM, mise en veille à 15 min — risque de saturation mémoire sur OCR 200 DPI d'un PDF de 50 Mo ; Hugging Face Spaces privé : nécessite un jeton HF en en-tête **en plus** de `X-Worker-Secret` (variable absente d'ENVIRONMENT_VARIABLES). Le framework HTTP de `main.py` n'est pas nommé. Le mode d'accès à PGMQ est contradictoire (« RPC PostgreSQL sécurisé » dans TRD vs `DATABASE_URL` + `service_role` dans ENVIRONMENT_VARIABLES). La matrice des permissions (worker limité à 3 tables, sans droit sur `subject_id`/`chapter_id`) est **inapplicable** avec `service_role` ou le rôle `postgres` : il faut un rôle PostgreSQL dédié. Langues OCR incohérentes (images `fra` dans DOCUMENT_PROCESSING, `fra+eng` dans M03). | TRD §2.1, DOCUMENT_PROCESSING, ENVIRONMENT_VARIABLES, CONTRATS §4 | OPEN-001, ECART-17 — **[NOUVEAU]** pour mémoire, jeton, rôle, framework |
| **AUD-I08** | **Sauvegardes : les fichiers ne sont pas sauvegardés automatiquement.** Le plan gratuit Supabase n'a pas de sauvegarde native (ECART-04). Le `pg_dump` quotidien ne couvre que la base : les documents du bucket (jusqu'à ~1 Go) ne sont sauvegardés que par l'export ZIP **manuel** — la procédure de restauration complète (DEVOPS §5.2) en dépend. Le stockage des dumps comme artefacts GitHub est limité (≈ 500 Mo d'artefacts pour un dépôt privé gratuit) : 30 jours de rétention d'une base pouvant approcher 500 Mo ne tiennent pas. La version de `pg_dump` du runner doit être ≥ celle du serveur. | DEVOPS §5, NFR-REL-004/005 | ECART-04 — **[NOUVEAU]** pour fichiers, artefacts, version |
| **AUD-I09** | **Contrastes du design system non conformes à WCAG AA**, alors que DESIGN_SYSTEM §1 « garantit » 4,5:1 et NFR-A11Y-002 l'exige. Calculs (ratio WCAG) : Light `--muted-foreground` sur fond 4,44 ; Light `--primary` sur fond 4,05 (texte de lien) ; texte blanc sur bouton `--primary` Light 4,42 ; avertissement Light sur blanc 3,77 ; danger Dark sur surface 4,13 ; `--secondary` utilisé en texte : 3,73 (Dark), 3,09 (Light). Par ailleurs, les tokens exigés par shadcn/ui ne sont pas tous définis (`--primary-foreground`, `--secondary-foreground`, `--card-foreground`, `--popover-foreground`, `--accent`, `--destructive`, `--input`, `--ring`, `--muted`) ni les tokens d'état (ECART-13). | DESIGN_SYSTEM §2, NFR-A11Y-002 | ECART-13 — **[NOUVEAU]** pour les contrastes et tokens shadcn |
| **AUD-I10** | **Réinitialisation du mot de passe (P0) dépend d'un service d'e-mail non configuré.** Le service d'e-mail intégré de Supabase est limité (débit très faible, envoi réservé aux adresses des membres de l'organisation Supabase) ; FR-AUTH-004 exige un SMTP personnalisé. Resend (déjà dans la stack, palier gratuit) peut servir de SMTP pour Supabase Auth — décision à prendre. Le script `seed-owner` doit créer l'utilisateur déjà confirmé (confirmation d'e-mail activée) et renseigner `profiles.full_name` (NOT NULL). | SECURITY §2, M00, OPEN-003 | **[NOUVEAU]** |
| **AUD-I11** | **Export ZIP complet incompatible avec la durée d'une fonction Vercel** pour ~1 Go de fichiers. | SECURITY §6, API | ECART-08 |
| **AUD-I12** | **Calcul de la maîtrise non figé** : 4e composante (régularité vs flashcards), renormalisation des composantes absentes, seuil de réussite 60 %, seuil « Maîtrisé » fixe vs objectif par matière. | PRD FR-PROG-01, M06 | ECART-02, -20 ; OPEN-004, -005, -009 ; H-12 |
| **AUD-I13** | **Lectures client et limites des Server Actions.** Le sondage du statut d'extraction toutes les 3 s (FR-DOC-005) et les lectures TanStack Query n'ont pas de contrat de lecture (les Server Actions sont des POST exécutés en série par client — un sondage bloquerait les mutations) ; la limite de corps par défaut des Server Actions (1 Mo) est inférieure à une note Tiptap autorisée (≤ 1 Mo JSON + Markdown). | ARCHITECTURE §4.1, M02 §5, M03 | **[NOUVEAU]** |
| **AUD-I14** | **CSP « stricte » sans `unsafe-inline` impose des nonces**, donc un rendu dynamique de toutes les pages avec Next.js ; la liste des origines autorisées (Supabase REST/Storage, Sentry, fournisseurs IA P1, polices auto-hébergées par `next/font`) n'est pas écrite. | SECURITY §5, NFR-SEC-009 | **[NOUVEAU]** |
| **AUD-I15** | **Environnements Supabase** : le palier gratuit limite le nombre de projets actifs (2) — Production + Staging consomment tout le quota ; le projet Staging, sans cron horaire, sera mis en pause après 7 jours ; le développement local (Supabase CLI) exige Docker. | DEVOPS §3 | **[NOUVEAU]** |

#### 3.3 Mineures

| ID | Constat | Réf. existante |
| :--- | :--- | :--- |
| AUD-M01 | File PGMQ nommée `document_extraction_queue` (TRD) vs `document_extraction` (ARCHITECTURE, DOCUMENT_PROCESSING). | ECART-16 |
| AUD-M02 | Route `/api/documents/upload-url` citée mais redondante avec `requestDocumentUpload`. | ECART-06 |
| AUD-M03 | `user_id` référence `auth.users` (§1) ou `profiles` (§3). | ECART-18 |
| AUD-M04 | Noms de modules divergents : dossiers de routes `assistant`, `automations` vs modules `ai-assistant`, `automation` ; PRD liste `dashboard` et `settings` comme modules, absents de `src/modules/` ; recherche globale et authentification sans module. **[NOUVEAU]** | — |
| AUD-M05 | `AIConversations` (PRD) vs `ai_conversations` (schéma). | ECART-23 |
| AUD-M06 | E2E sans projet tablette. | ECART-19 |
| AUD-M07 | « coefficient/crédits » sur une seule colonne ; exercice ouvert « auto-corrigé » ; dernières consultations ; sauvegarde immédiate. | ECART-10, -11, -21, -22 |
| AUD-M08 | DEVOPS prévoit un « domaine personnalisé » en production : seul poste de coût non nul (≈ 10 $/an) — à rendre optionnel (`*.vercel.app` suffit). **[NOUVEAU]** | — |
| AUD-M09 | Identifiants de modèles IA (`gemini-2.5-flash`, `llama-3.3-70b-versatile`) volatils : à placer en configuration, pas en dur (P1). **[NOUVEAU]** | — |
| AUD-M10 | Le middleware appelle `supabase.auth.getUser()` (aller-retour réseau à chaque requête) : coût de latence face à NFR-PERF-002 ; la vérification locale des jetons (`getClaims()` avec clés de signature asymétriques) est à évaluer. **[NOUVEAU]** | — |
| AUD-M11 | `uploadToSignedUrl` de supabase-js ne fournit pas de progression : la barre (FR-DOC-004) exige un envoi XHR/fetch dédié. **[NOUVEAU]** | — |
| AUD-M12 | ARCHITECTURE §6 annonce « docs/ (16 fichiers) » : il y en a 36. **[NOUVEAU]** | — |

### 4. Risques techniques

| ID | Risque | Probabilité | Impact | Atténuation proposée |
| :--- | :--- | :--- | :--- | :--- |
| RT-01 | Fuite de données entre contextes si la stratégie Drizzle/RLS reste implicite | Moyenne | Critique | Trancher AUD-C01 ; test `verify-rls` + tests d'intégration « 2e utilisateur » dès la Phase 1 |
| RT-02 | Saturation de la base 500 Mo (texte extrait ×2 + `tsvector`) | Moyenne | Élevé | `document_pages` en P0 et suppression de la duplication ; alerte à 80 % |
| RT-03 | Épuisement des minutes GitHub Actions (cron horaire + CI lourde) | Moyenne (dépôt privé) | Élevé | CI à étages (E2E complets sur `develop`/`main` seulement), cache Docker, cron horaire léger ; ou dépôt public si acceptable |
| RT-04 | Latence d'extraction à froid (worker endormi) et saturation mémoire OCR | Élevée | Moyen | Hébergeur à mémoire suffisante, OCR page par page, limite de pages OCR, statut explicite |
| RT-05 | Perte des fichiers originaux (aucune sauvegarde automatique du Storage) | Faible | Élevé | Sauvegarde périodique du bucket hors Supabase (AUD-I08) |
| RT-06 | Dérive de versions par les agents (dernières majeures installées) | Élevée | Moyen | Versions exactes dans `package.json`, `engines`, `packageManager`, lockfile, Dependabot groupé |
| RT-07 | Évolution/suppression des paliers gratuits | Moyenne | Élevé | Revue mensuelle (NFR-COST-002), export complet, pas de verrou fournisseur fort |
| RT-08 | Mise en pause des projets Supabase inactifs | Moyenne | Élevé | Cron horaire sur la production ; Staging local de préférence |
| RT-09 | Non-conformité accessibilité des tokens (AUD-I09) | Certaine en l'état | Moyen | Ajuster les teintes concernées avant de coder les composants |
| RT-10 | Ambiguïtés reproduites par un agent IA | Moyenne | Moyen | Résoudre les écarts avant codage (Mission 2) |

### 5. Dépendances nécessaires

#### 5.1 Comptes et services externes (tous en palier gratuit)

| Service | Usage | Secrets / configuration | Statut |
| :--- | :--- | :--- | :--- |
| GitHub | Dépôt, CI, cron horaire, sauvegardes | `CRON_SECRET`, `DIRECT_URL`, `BACKUP_ENCRYPTION_PASSPHRASE` (absente d'ENVIRONMENT_VARIABLES), `APP_URL` | À créer |
| Supabase (Prod + Staging, ou Prod + local) | PostgreSQL, Auth, Storage, Queues | URL, clés `anon` et `service_role`, `DATABASE_URL`, `DIRECT_URL` ; inscription désactivée ; bucket privé ; SMTP personnalisé | À créer |
| Vercel Hobby | Hébergement Next.js | Variables d'environnement Preview/Production ; cron quotidien de secours | À créer |
| Hébergeur worker (OPEN-001) | Extraction documentaire | `PYTHON_WORKER_URL`, `WORKER_WEBHOOK_SECRET`, jeton HF si Hugging Face | **Décision requise** |
| Resend | E-mails Auth (SMTP) + alertes P1 | `RESEND_API_KEY`, expéditeur | Recommandé dès la Phase 1 (AUD-I10) |
| Sentry | Suivi d'erreurs (P1) | DSN, jeton de build | Optionnel |
| Outils locaux | Développement | Node (version à décider), pnpm, Docker (Supabase CLI), Python 3.11, Tesseract + `fra` | — |

Variables à ajouter au catalogue : `STORAGE_QUOTA_BYTES` (H-15), `BACKUP_ENCRYPTION_PASSPHRASE`, jeton d'accès au worker si hébergeur privé, éventuellement `WORKER_DB_URL` (rôle dédié).

#### 5.2 Bibliothèques Node — dans la stack (TRD)

`next`, `react`, `react-dom`, `typescript`, `tailwindcss` (3.4), shadcn/ui (Radix UI), `lucide-react`, `@tiptap/*` (2.x), `react-hook-form`, `zod` (3.x), `@hookform/resolvers`, `@tanstack/react-query`, `recharts`, `@fullcalendar/*`, `date-fns`, `@supabase/supabase-js`, `@supabase/ssr`, `drizzle-orm`, `drizzle-kit`, `resend`, `@sentry/nextjs`, `eslint`, `prettier`, `vitest`, `@playwright/test`.

#### 5.3 Bibliothèques nécessaires **à inscrire dans DECISIONS avant usage** (règle d'or n°1)

| Besoin (exigence) | Proposition | Déjà dans ECART-14 ? |
| :--- | :--- | :--- |
| Pilote PostgreSQL de Drizzle | `postgres` (postgres.js, `prepare: false` déjà prévu par ARCHITECTURE §4.3) | Non |
| Formules (H-07) | `katex` + extension Tiptap mathématique | Oui (KaTeX) |
| Palette de commandes (SCR-SRCH-01) | `cmdk` | Oui |
| Toasts | `sonner` | Oui |
| Tableaux | `@tanstack/react-table` | Oui |
| PWA (P1) | `@serwist/next` | Oui |
| Rendu PDF (FR-DOC-011, AUD-I03) | `pdfjs-dist` ou `react-pdf` | **Non** |
| Markdown assaini (NFR-SEC-008, réponses IA) | `react-markdown` + `remark-gfm` + `rehype-sanitize` (+ `remark-math`/`rehype-katex`) | **Non** |
| Tiptap → Markdown (`content_markdown`) et Markdown → Tiptap (FR-AI-012) | extension Markdown pour Tiptap ou conversion HTML ↔ Markdown | **Non** |
| Fuseaux horaires (BR-112) — date-fns seul ne gère pas les fuseaux | `@date-fns/tz` (date-fns 4) | **Non** |
| Glisser-déposer accessible (FR-ACAD-006) | `@dnd-kit/core` + `@dnd-kit/sortable` | **Non** |
| Archive ZIP en flux (FR-SET-008) | `archiver` ou `client-zip` | **Non** |
| Isolation serveur | `server-only` (paquet officiel Next.js) | **Non** |
| Thème sans flash (FR-SET-003) | cookie + script maison, ou `next-themes` | **Non** |
| Outillage | `@commitlint/cli` + `@commitlint/config-conventional` (DEVOPS), `@axe-core/playwright` (NFR-A11Y-007), `@lhci/cli` (NFR-PERF-001), `tsx` (scripts TS), `typescript-eslint`, `eslint-config-next`, `@vitest/coverage-v8`, `prettier-plugin-tailwindcss` | **Non** |
| Sécurité CI | `gitleaks` (action GitHub), `pnpm audit`, `pip-audit` | Partiel (cités par NFR-SEC-006/013) |

#### 5.4 Dépendances Python du worker

Listées : `pymupdf`, `python-docx`, `python-pptx`, `pytesseract`, `pillow`, `psycopg`. À ajouter : `charset-normalizer` (ECART-14), **un serveur HTTP** (`fastapi` + `uvicorn` recommandé, ou bibliothèque standard), `pytest`, `pip-audit` (dev). Paquets système : `tesseract-ocr`, `tesseract-ocr-fra` (`eng` installé par défaut avec `tesseract-ocr` sur Debian).

### 6. Points bloquants (empêchent de commencer)

| # | Bloquant | Bloque | Constat |
| :- | :--- | :--- | :--- |
| B1 | Initialiser le dépôt et fixer son emplacement (déplacer `docs/` à la racine ou non) | Tout | AUD-C05 |
| B2 | Trancher la stratégie d'accès aux données (rôle de connexion Drizzle, injection du contexte RLS ou non, contexte système cron/worker, usage de `service_role`) | `src/db/context.ts`, migration RLS (Phase 1) | AUD-C01 |
| B3 | Valider les ESR P0 et OPEN-006/007/011, puis compléter DATABASE_SCHEMA (y compris lacunes AUD-C02 et décision sur `document_pages`) | Migration initiale (Phase 1) | AUD-C02, AUD-I02 |
| B4 | Fixer la règle de préséance documentaire et valider le cahier des charges v1.0 | Toute implémentation par agent | AUD-C04 |
| B5 | Fixer les versions (Node, et confirmation des majeures du TRD) et inscrire les bibliothèques du §5.3 dans DECISIONS | Initialisation du projet | AUD-I04, AUD-I05 |
| B6 | Reporter les contrats CAM-03, CAM-11, CAM-12 dans API_SPECIFICATION | Phases 1–2 | AUD-C03 |

Bloquants **différés** (n'empêchent pas la Phase 1, mais bloquent une phase ultérieure) : hébergeur du worker (OPEN-001, Phase 3), stratégie de sauvegarde des fichiers (AUD-I08, avant 1.0.0), maîtrise (OPEN-004/005, Phase 5), budget CI (AUD-I06, dès la mise en place de la CI), contrastes (AUD-I09, avant les composants UI de la Phase 1).

### 7. Recommandations de résolution

> Chaque recommandation est une **proposition** : elle ne remplace aucune décision validée et doit être acceptée par le propriétaire, puis reportée dans le document source concerné.

| Constat | Recommandation |
| :--- | :--- |
| AUD-C01 | **Option recommandée (A)** — conforme à ADR-009 et réaliste : Drizzle se connecte avec le rôle propriétaire ; la **barrière effective côté application** est `requireOwnerSession()` + filtre `user_id` systématique dans chaque repository (ce que TRD décrit déjà) ; RLS + `FORCE` + révocation `anon` protège les accès directs (clé `anon`, PostgREST, Storage). Documenter explicitement que RLS n'est **pas** une barrière pour Drizzle. Créer un **contexte système** unique (`requireSystemContext()` : vérifie `CRON_SECRET`/`X-Worker-Secret` en temps constant et renvoie `OWNER_USER_ID`). Lister exhaustivement les usages de `service_role`. Rôle PostgreSQL dédié et restreint pour le worker. **Option (B)**, plus stricte mais plus coûteuse : chaque requête Drizzle dans une transaction avec `SET LOCAL ROLE authenticated` et `set_config('request.jwt.claims', …, true)`. Harmoniser le nom `requireOwnerSession()` (ECART-15). |
| AUD-C02 | Intégrer dans DATABASE_SCHEMA, avant tout code : ESR-01 (avec valeur `read`, OPEN-006, puisque aucune migration n'existe), ESR-02, -03, -04, -07, -09, -12, -15, -16 ; colonnes `started_at`/`completed_at` et `rescheduled_from_session_id` sur `study_sessions` ; support de l'historique d'échéance (`automation_logs` ou colonne dédiée) ; colonnes d'horodatage manquantes et trigger `updated_at` en SQL ; types de `notifications` et `automation_logs` ; définition de `{year}` dans le chemin Storage. |
| AUD-I02 | Promouvoir **ESR-11 `document_pages` en P0** (index GIN par page) et ne plus indexer `extracted_text` en entier — résout la page de correspondance, les extraits IA, la limite de 1 Mo et la duplication. Décision OPEN-010 associée. |
| AUD-C03 | Spécifier CAM-03, CAM-11, CAM-12 maintenant ; les autres CAM au début de leur phase. Ajouter des **contrats de lecture** (services RSC + Route Handlers `GET` pour le sondage) — AUD-I13 — et fixer `serverActions.bodySizeLimit` (ex. 2 Mo). |
| AUD-C04 | Inscrire dans README une règle de préséance : **DECISIONS (ADR) > cahier des charges validé > documents techniques > PRD/PROJECT_OVERVIEW**, et consigner les reclassements P0/P1 du cahier des charges comme ADR une fois validés. |
| AUD-C05 | Faire de `/home/hadydieye/Dev/Acadex` la racine du dépôt (`acadex/`), y déplacer `docs/` (déplacement, aucune suppression), `git init`, branches `main`/`develop`, premier commit « docs ». |
| AUD-I01 | Réordonner : livrer le **noyau de calcul `progress`** (service pur + `recomputeChapterProgress`) en Phase 2 ; le module `notifications` et un **cron minimal** (workflow horaire + endpoint + règles R11/R13) en Phase 3 ; le planificateur en Phase 4 après ce noyau. |
| AUD-I03 | Ajouter PDF.js (§5.3) pour l'aperçu ; images en `<img>` ; texte paginé pour DOCX/PPTX/TXT. |
| AUD-I05 | Décider la version de Node : **Node 22 LTS** (maintenance jusqu'à avril 2027) ou Node 24 LTS (plus long). Confirmer les majeures du TRD (Next 15, Tailwind 3.4, Tiptap 2, Zod 3, Recharts 2) et les **figer** en versions exactes ; noter qu'une migration vers les majeures récentes serait une évolution de stack à décider par ADR. |
| AUD-I06 | Ajouter `automation-cron.yml` à DEVOPS ; budgéter les minutes ; CI à étages ; utiliser `after()` pour le réveil du worker. |
| AUD-I07 | Trancher OPEN-001 en tenant compte de la mémoire disponible (Hugging Face Spaces offre nettement plus de RAM que Render Free, au prix d'un jeton d'accès et d'un réveil plus lent) ; choisir FastAPI ; accès PGMQ par SQL direct (`pgmq.read`/`pgmq.delete`) avec rôle dédié ; aligner les langues OCR sur `fra+eng`. |
| AUD-I08 | Ajouter au workflow de sauvegarde une copie chiffrée du bucket, stockée hors GitHub Artifacts (ex. second fournisseur gratuit ou release chiffrée), ou documenter explicitement que l'export ZIP manuel mensuel est la seule sauvegarde des fichiers (décision du propriétaire). |
| AUD-I09 | Compléter DESIGN_SYSTEM : tokens shadcn manquants et tokens d'état ; ajuster d'un cran les teintes non conformes (assombrir `--muted-foreground` et `--primary` Light, avertissement Light ; éclaircir danger Dark ; réserver `--secondary` aux bordures et fonds, jamais au texte). Validation par le propriétaire (ADR-003 porte sur l'identité, pas sur des valeurs non conformes). |
| AUD-I10 | Configurer Resend comme SMTP de Supabase Auth ; `seed-owner` crée l'utilisateur confirmé et le profil complet. |
| AUD-I11 | Garder l'export sans documents (FR-SET-009) ; pour l'export complet, liens signés par fichier ou export par GitHub Actions. |
| AUD-I12 | Valider OPEN-004/005 (renormalisation recommandée), H-12 (60 %) et ECART-20 avant la Phase 2 (noyau `progress`). |
| AUD-I14 | CSP avec nonces générés par le middleware ; liste des origines écrite dans SECURITY. |
| AUD-I15 | Développement et recette sur Supabase local (CLI) ; un seul projet distant de Staging si nécessaire, sinon Production seule. |
| Mineurs | Harmonisation de nommage en une passe (R-11) : file `document_extraction`, `requireOwnerSession()`, noms de modules, suppression de `/api/documents/upload-url`, compte de fichiers ; domaine personnalisé optionnel ; identifiants de modèles IA en configuration. |

### 8. Ordre de priorité des corrections

| Lot | Quand | Contenu |
| :--- | :--- | :--- |
| **Lot 0 — Décisions du propriétaire** | Avant toute modification | B1 (emplacement du dépôt), B2 (option A/B), B4 (préséance + validation du cahier des charges), B5 (version de Node, majeures, bibliothèques §5.3), OPEN-006, OPEN-007, OPEN-011, promotion d'ESR-11, OPEN-004/005, H-12 |
| **Lot 1 — Mise à jour documentaire bloquante** | Avant la Phase 1 | DECISIONS (nouvelles ADR), DATABASE_SCHEMA (ESR P0 + lacunes AUD-C02), API_SPECIFICATION (CAM-03/11/12 + lectures), SECURITY (AUD-C01, CSP, service_role), TRD (versions, bibliothèques), DESIGN_SYSTEM (tokens, contrastes), ENVIRONMENT_VARIABLES (nouvelles variables), IMPLEMENTATION_PLAN (ordre AUD-I01) |
| **Lot 2 — Initialisation du dépôt** | Début de Phase 1 | Git, structure de la Partie B, configuration, CI minimale |
| **Lot 3 — Avant la Phase 3** | Fin de Phase 2 | OPEN-001 (worker), AUD-I07, `automation-cron.yml`, budget CI, ECART-17 |
| **Lot 4 — Avant la Phase 5** | Fin de Phase 4 | CAM-05/08/09, OPEN-002/008 (P1), parseur IA |
| **Lot 5 — Avant 1.0.0** | Phase 6 | Sauvegarde des fichiers (AUD-I08), export (AUD-I11), exercice de restauration, mineurs restants |

### 9. Faisabilité de la stack et respect du budget

**Stack : faisable.** Aucune incompatibilité rédhibitoire entre les technologies retenues. Les incompatibilités réelles, toutes résolubles sans changer de stack, sont : cron horaire / Vercel Hobby (AUD-I06), binaires OCR / Vercel (déjà résolu par ADR-007), RLS / Drizzle (AUD-C01), visionneuse PDF native / mobile (AUD-I03), export complet / durée de fonction (AUD-I11), `tsvector` 1 Mo / gros documents (AUD-I02), `unaccent` / colonne générée (ECART-05, résolu par une configuration FTS dédiée), Node 20 / fin de vie (AUD-I05).

**Budget : le MVP peut fonctionner à 0 $**, sous conditions :

| Poste | Palier | Risque budgétaire | Condition |
| :--- | :--- | :--- | :--- |
| IA | Pont manuel + mode Extraits | Nul | Aucun SDK LLM payant (NFR-COST-001) |
| Vercel Hobby | Gratuit, usage personnel non commercial | Faible | Cron quotidien seulement |
| Supabase Free | 500 Mo base, 1 Go stockage | **Moyen** | `document_pages` sans duplication, quota 950 Mo, alertes |
| Worker | HF Spaces / Render Free | Faible | Accepter la latence à froid |
| GitHub Actions | 2 000 min/mois (privé) | **Moyen** | CI à étages ; ou dépôt public |
| Resend / Sentry | Paliers gratuits | Faible | — |
| Domaine personnalisé | Payant | Seul coût identifié | Rendre optionnel (AUD-M08) |

### 10. Cohérence exigences fonctionnelles ↔ architecture

| Exigence | Support architectural | Verdict |
| :--- | :--- | :--- |
| Mono-utilisateur, propriétaire seul | Middleware + garde + RLS | Cohérent, **à préciser** (AUD-C01) |
| Recherche plein texte avec page (P0) | `tsvector` par document | **Insuffisant** sans `document_pages` (AUD-I02) |
| Citations vérifiées `[Sn]` | `generated_prompt` seul | Insuffisant sans ESR-15 (OPEN-007) |
| Extraction asynchrone fiable | PGMQ + webhook + cron | Cohérent si cron horaire GitHub et `after()` (AUD-I06) |
| Planification déterministe | Services TS purs + `schedule_*` | Cohérent ; dépend du noyau `progress` (AUD-I01) |
| Lu vs Maîtrisé, 5 états | `progress_records` + `chapters.status` | Cohérent après ESR-01/02 |
| Automatisations idempotentes | `automation_logs.dedup_key` + cron | Cohérent ; contexte système à définir (AUD-C01) |
| Export / suppression | Route Handlers + `service_role` | Export complet à risque (AUD-I11) |
| PWA, responsive, accessibilité | Next.js + Tailwind + shadcn | Cohérent ; contrastes à corriger (AUD-I09) |

---

## Partie B — Proposition de structure technique du dépôt

> **Proposition uniquement** — rien n'est créé. Elle suit ARCHITECTURE §6 (Modular Monolith, un seul paquet pnpm + dossier `worker/` Python) et ne change pas de stack. Les écarts par rapport à ARCHITECTURE §6 sont signalés « (ajout) ».

### B.1 Organisation des dossiers

```text
acadex/                                  # = /home/hadydieye/Dev/Acadex (racine Git)
├── .github/
│   ├── dependabot.yml                   # npm (pnpm), pip, github-actions — groupés
│   └── workflows/
│       ├── ci.yml                       # lint, format, typecheck, unit, integration, build, e2e (à étages), pytest
│       ├── automation-cron.yml          # (ajout, ECART-03) appel horaire de /api/cron/automation
│       └── backup.yml                   # pg_dump chiffré quotidien (+ fichiers, AUD-I08)
├── docs/                                # documentation déplacée depuis ACADEX_docs_cahier_des_charges/docs
├── scripts/
│   ├── seed-owner.ts                    # provisionnement du propriétaire (utilisateur confirmé + profil)
│   ├── seed-test.ts                     # (ajout) jeu `seed:test` déterministe
│   ├── seed-perf.ts                     # (ajout) jeu `seed:perf` (EMR)
│   └── verify-rls.ts                    # contrôle RLS de toutes les tables
├── supabase/                            # (ajout) configuration Supabase CLI pour le dev local uniquement
│   └── config.toml                      # inscription désactivée, bucket privé, SMTP local (Inbucket)
├── src/
│   ├── app/
│   │   ├── (auth)/login/…               # page, reset/, update-password/
│   │   ├── auth/callback/route.ts       # (ajout, CAM-12)
│   │   ├── (workspace)/                 # layout + 1 dossier de routes par module
│   │   │   ├── page.tsx                 # Dashboard
│   │   │   ├── academics/ documents/ assistant/ planner/ progress/
│   │   │   ├── assessments/ review/ automations/ search/ settings/
│   │   ├── api/
│   │   │   ├── health/ documents/[id]/preview/ documents/status/   # status : (ajout) lecture pour le sondage
│   │   │   ├── webhooks/worker-callback/ cron/automation/ export/zip/ account/
│   │   ├── globals.css                  # tokens Obsidian Champagne (seul fichier avec des couleurs)
│   │   └── layout.tsx
│   ├── components/
│   │   ├── ui/                          # primitives shadcn/ui
│   │   ├── layout/                      # Sidebar, BottomNav, Topbar, ThemeToggle
│   │   ├── editor/                      # TiptapEditor + extensions (callouts, maths)
│   │   └── shared/                      # PageHeader, StatTile, EmptyState, ErrorState, ConfirmDialog…
│   ├── db/
│   │   ├── index.ts                     # client Drizzle (pooler, prepare:false) — server-only
│   │   ├── context.ts                   # requireOwnerSession(), requireSystemContext()
│   │   ├── schema/                      # 1 fichier par domaine (academics.ts, documents.ts…)
│   │   ├── sql/                         # SQL manuel : RLS, config FTS french_unaccent, pgmq.create, triggers
│   │   └── migrations/                  # générées par drizzle-kit (revue obligatoire)
│   ├── lib/
│   │   ├── env.ts                       # validation Zod des variables (serveur / public séparés)
│   │   ├── supabase/                    # server.ts, browser.ts, admin.ts (service_role, server-only)
│   │   ├── errors.ts                    # AppError + ErrorCode (CONTRATS §5)
│   │   ├── action.ts                    # ActionResult<T>, helper defineAction(schema, handler)
│   │   ├── logger.ts                    # logs JSON (level, module, action, requestId, durationMs)
│   │   ├── clock.ts                     # horloge injectable + fuseau (BR-112)
│   │   └── i18n/fr.ts                   # libellés et messages d'erreur en français
│   ├── modules/                         # voir B.2
│   └── middleware.ts                    # session Supabase + verrou OWNER_USER_ID
├── tests/
│   ├── integration/                     # Vitest + PostgreSQL local (Server Actions, RLS, FTS, PGMQ)
│   ├── e2e/                             # Playwright, fichiers nommés par parcours (p07-import.spec.ts)
│   └── fixtures/                        # documents de test partagés
├── worker/
│   ├── Dockerfile
│   ├── requirements.txt / requirements-dev.txt
│   ├── app/                             # main.py (FastAPI), queue.py, extractors/, classifier.py, security.py
│   └── tests/                           # pytest + fixtures (CRITERES §3)
├── .env.example  .editorconfig  .gitignore  .nvmrc  .prettierrc
├── commitlint.config.mjs  drizzle.config.ts  eslint.config.mjs
├── next.config.ts  playwright.config.ts  vitest.config.ts  postcss.config.mjs  tailwind.config.ts
├── components.json                      # configuration shadcn/ui
├── package.json  pnpm-lock.yaml  tsconfig.json
└── README.md
```

Tests unitaires : **co-localisés** (`*.test.ts` à côté du service) pour mesurer facilement la couverture de `src/modules/*/service.ts` (NFR-MAINT-002) ; intégration et E2E dans `tests/`. Écart assumé avec ARCHITECTURE §6 (`tests/unit/`), à valider.

### B.2 Modules métier

Structure interne identique pour chaque module :

```text
src/modules/<module>/
├── index.ts         # API publique : seuls exports autorisés pour les autres modules (services, types)
├── schema.ts        # schémas Zod partagés client/serveur + types inférés
├── actions.ts       # 'use server' — Server Actions : parse Zod → garde → service → ActionResult
├── service.ts       # règles métier (pures autant que possible, testées unitairement)
├── repository.ts    # accès Drizzle, filtre user_id systématique — privé au module
├── queries.ts       # lectures pour les React Server Components — server-only
├── components/      # composants spécifiques au module
└── *.test.ts        # tests unitaires co-localisés
```

| Module | Code | Responsabilité | API publique principale |
| :--- | :--- | :--- | :--- |
| `auth` (ajout) | AUTH | Garde, session, redirection `next` | `requireOwnerSession`, `safeNextPath` |
| `search` (ajout) | SRCH | Recherche globale | `searchWorkspace` (CAM-01) |
| `notifications` | NOTIF | Centre de notifications, e-mails | `notify`, `markRead` |
| `dashboard` (ajout) | DASH | Lecture agrégée, sans écriture | `getDashboardSnapshot` (CAM-02) |
| `academics` | ACAD | Hiérarchie, notes | `getChapter`, `assertChapterOwnership` |
| `documents` | DOC | Import, extraction, classement, aperçu | `getExcerpts`, `getStorageUsage` |
| `ai-assistant` | AI | Prompts, import, parseur | `buildContextualPrompt`, `parseAIResponse` |
| `planner` | PLAN | Emploi du temps, tâches, sessions, propositions | `computeEffectiveCourses`, `proposeSessions` |
| `progress` | PROG | Maîtrise, états | `recomputeChapterProgress`, `computeMastery` |
| `assessments` | ASSESS | Évaluations, tentatives, flashcards | `gradeAttempt`, `scheduleSm2` |
| `automation` | AUTO | Règles déterministes, approbations | `runAutomation` |
| `settings` (ajout) | SET | Profil, préférences, export, suppression | `getProfile`, `exportArchive` |

Règles de dépendance (vérifiées par ESLint `no-restricted-imports`, NFR-MAINT-003) : un module n'importe d'un autre module **que** son `index.ts` ; `repository.ts` et `src/db/**` sont interdits dans les composants client et hors de leur module ; `actions.ts` ne contient aucune règle métier ; aucune dépendance circulaire (`progress` ne dépend pas de `planner`).

### B.3 Configuration initiale

| Fichier | Contenu proposé |
| :--- | :--- |
| `package.json` | `"packageManager": "pnpm@<version exacte>"`, `"engines": { "node": "<LTS décidée>" }`, versions exactes (sans `^`) pour les dépendances structurantes, `"type": "module"` |
| `.nvmrc` | Version LTS décidée (AUD-I05) |
| `next.config.ts` | En-têtes de sécurité (SECURITY §5.3), `serverActions.bodySizeLimit`, `poweredByHeader: false`, `reactStrictMode: true`, images Supabase autorisées |
| `drizzle.config.ts` | `schema: ./src/db/schema`, `out: ./src/db/migrations`, `dialect: postgresql`, `dbCredentials.url: DIRECT_URL`, `strict: true`, `verbose: true` |
| `tailwind.config.ts` | Mappage des tokens CSS (aucune couleur en dur), polices `heading`/`sans`, `darkMode: 'class'` |
| `components.json` | shadcn/ui configuré pour Tailwind 3 (ne pas utiliser l'initialisation par défaut Tailwind 4) |
| `eslint.config.mjs` | Configuration plate : `next/core-web-vitals`, `typescript-eslint` strict typé, `no-restricted-imports` (frontières), interdiction des couleurs hexadécimales hors `globals.css`, interdiction de `console` hors `logger` |
| `.prettierrc` | `semi: true`, `singleQuote: true`, `trailingComma: all`, `printWidth: 100`, plugin Tailwind |
| `vitest.config.ts` | Projets `unit` (jsdom/node) et `integration` (node, base locale), couverture v8 sur `src/modules/**/service.ts` avec seuils 85 % |
| `playwright.config.ts` | Projets Desktop 1440×900, Tablette 820×1180, Mobile 390×844 ; Chromium, Firefox, WebKit ; `webServer` sur le build de production ; axe-core |
| `.env.example` | Catalogue d'ENVIRONMENT_VARIABLES + variables ajoutées (§5.1) |
| `supabase/config.toml` | Dev local : inscription désactivée, confirmation d'e-mail, bucket privé `acadex-documents` |

### B.4 Configuration TypeScript (`tsconfig.json`)

```jsonc
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "es2023"],
    "module": "esnext",
    "moduleResolution": "bundler",
    "jsx": "preserve",
    "strict": true,                        // TRD §1
    "noUncheckedIndexedAccess": true,      // TRD §1
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "noImplicitReturns": true,
    "useUnknownInCatchVariables": true,
    "forceConsistentCasingInFileNames": true,
    "isolatedModules": true,
    "verbatimModuleSyntax": true,
    "resolveJsonModule": true,
    "allowJs": false,
    "skipLibCheck": true,
    "noEmit": true,
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "baseUrl": ".",
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "src/**/*.ts", "src/**/*.tsx", "scripts/**/*.ts", "tests/**/*.ts", "*.config.ts", ".next/types/**/*.ts"],
  "exclude": ["node_modules", "worker"]
}
```

`exactOptionalPropertyTypes` n'est pas proposé : il entre en conflit fréquent avec les types de React Hook Form et de Drizzle.

### B.5 Outils de développement

| Domaine | Outil | Rôle |
| :--- | :--- | :--- |
| Qualité | ESLint, Prettier, `tsc --noEmit` | NFR-MAINT-001 |
| Tests | Vitest (+ couverture v8), Playwright (+ axe-core), pytest | TESTING_STRATEGY |
| Base locale | Supabase CLI (Docker) | PostgreSQL, Auth, Storage, PGMQ en local |
| Migrations | drizzle-kit (`generate`, `migrate`, `check`) — jamais `push` en distant | DEVOPS §4 |
| Commits | commitlint (en CI ; crochet Git local optionnel) | DEVOPS §1 |
| Sécurité | gitleaks, `pnpm audit`, `pip-audit`, Dependabot | NFR-SEC-006/013 |
| Performance | Lighthouse CI | NFR-PERF-001 |
| Documentation | `build_matrix.py` | Traçabilité |

### B.6 Scripts pnpm

| Script | Commande | Usage |
| :--- | :--- | :--- |
| `dev` | `next dev` | Développement |
| `build` / `start` | `next build` / `next start` | Production |
| `lint` / `lint:fix` | `eslint .` / `eslint . --fix` | Qualité |
| `format` / `format:check` | `prettier --write .` / `prettier --check .` | Formatage |
| `typecheck` | `tsc --noEmit` | Typage |
| `test` | `vitest run --project unit` | Tests unitaires |
| `test:integration` | `vitest run --project integration` | Tests d'intégration (base locale) |
| `test:coverage` | `vitest run --project unit --coverage` | Seuil 85 % |
| `test:e2e` | `playwright test` | Bout en bout |
| `db:generate` | `drizzle-kit generate` | Générer une migration |
| `db:migrate` | `drizzle-kit migrate` | Appliquer les migrations |
| `db:check` | `drizzle-kit check` | Cohérence des migrations |
| `db:studio` | `drizzle-kit studio` | Exploration locale |
| `supabase:start` / `supabase:stop` | `supabase start` / `supabase stop` | Pile locale |
| `seed:owner` / `seed:test` / `seed:perf` | `tsx scripts/<script>.ts` | Jeux de données |
| `verify:rls` | `tsx scripts/verify-rls.ts` | NFR-SEC-003 |
| `worker:test` | `pytest worker/tests` | Worker |
| `docs:matrix` | `python3 -I docs/cahier-des-charges/outils/build_matrix.py docs` | Traçabilité |
| `check` | `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test` | Avant chaque PR |

Aucun script ne réinitialise une base distante ; une éventuelle réinitialisation de la base **locale** (`supabase db reset`) resterait une commande manuelle.

### B.7 Conventions de code

| Sujet | Convention |
| :--- | :--- |
| Langue | Code, identifiants et commentaires techniques en anglais ; libellés UI, messages d'erreur et contenus système en français (BR-113), centralisés dans `src/lib/i18n/fr.ts` |
| Fichiers | `kebab-case.ts(x)` ; composants React en `PascalCase` exportés nommément (pas d'export par défaut, sauf fichiers imposés par Next.js) |
| Nommage | Variables/fonctions `camelCase` ; types `PascalCase` ; constantes métier `SCREAMING_SNAKE_CASE` centralisées (`MASTERY_WEIGHTS`, `CONTEXT_BUDGET_CHARS`, `SUGGESTION_THRESHOLD`) |
| Base de données | Tables et colonnes `snake_case` ; propriétés Drizzle `camelCase` ; énumérations par `CHECK` texte (comme DATABASE_SCHEMA) ; toute table : `id`, `user_id`, `created_at`, `updated_at`, RLS |
| Server Actions | Une action = `schema.safeParse` → `requireOwnerSession()` → service → `ActionResult<T>` ; jamais d'exception vers le client ; `revalidatePath`/`revalidateTag` après mutation |
| Erreurs | Lever des `AppError` typées dans les services ; conversion en `ErrorCode` (CONTRATS §5) à la frontière ; message générique + `requestId` pour les 500 |
| Temps | Stockage UTC ; aucun `new Date()` dans les services : horloge injectée (`clock.ts`) ; calculs de jour dans le fuseau du profil |
| Composants | Server Components par défaut ; `'use client'` uniquement si interaction ; aucune donnée sensible passée au client ; couleurs uniquement via tokens |
| Tests | Nom du cas de test = identifiant du cahier des charges (`it('TC-PROG-001 — plafond 40 %')`) ; un bogue corrigé = un test de non-régression |
| Git | Branches `feat/<module>-<sujet>`, `fix/…`, `docs/…` ; Conventional Commits (portées DEVOPS §1) ; PR vers `develop`, puis `main` |
| Python (worker) | PEP 8, typage, `ruff` + `pytest` (outillage à inscrire dans DECISIONS) ; aucune exécution de contenu actif ; limites de décompression |

---

## Synthèse pour le propriétaire

**1. Problèmes qui empêchent de commencer** : B1 à B6 (§6) — emplacement et initialisation du dépôt ; stratégie Drizzle/RLS et contexte système ; schéma complet pour la migration initiale (ESR P0, OPEN-006/007/011, `document_pages`) ; règle de préséance et validation du cahier des charges ; versions (Node 20 en fin de vie) et bibliothèques à inscrire ; contrats des phases 1–2.

**2. Corrections nécessaires** : §7 (recommandations) dans l'ordre du §8 (Lot 0 → Lot 5).

**3. Structure proposée** : Partie B.

**4. Prochaine mission recommandée** : **« Mission 2 — Résolution des décisions et mise à jour documentaire »** :
1. Le propriétaire tranche les points du Lot 0 (une liste fermée de questions avec recommandation par défaut peut lui être soumise).
2. Report des décisions dans DECISIONS (nouvelles ADR), DATABASE_SCHEMA, API_SPECIFICATION, SECURITY, TRD, DESIGN_SYSTEM, ENVIRONMENT_VARIABLES, IMPLEMENTATION_PLAN, DEVOPS.
3. Régénération et contrôle de la matrice (`build_matrix.py`).
4. Puis **Mission 3 — Initialisation du dépôt (Phase 1)** selon la Partie B validée.
