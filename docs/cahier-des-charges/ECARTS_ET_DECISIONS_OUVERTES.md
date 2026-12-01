# Écarts, hypothèses, recommandations et décisions ouvertes

> Annexe du [Cahier des charges](../CAHIER_DES_CHARGES.md). Conformément à la consigne, **aucune contradiction n'a été tranchée silencieusement** : chaque écart est décrit avec la position retenue *provisoirement* par le cahier des charges et la décision attendue.
>
> Typologie : **Exigence validée** (issue des documents existants, colonne « Source » des annexes) · **Hypothèse (H)** nécessaire pour spécifier un comportement non décrit · **Recommandation (R)** · **Décision ouverte (OPEN)**.

---

## 1. Écarts et contradictions détectés

> Les colonnes « Position provisoire » et « Décision requise » reflètent l'état initial (v1.0). L'état de résolution au 01/12/2026 figure au §5.

| ID | Documents concernés | Constat | Position provisoire du cahier des charges | Décision requise |
| :--- | :--- | :--- | :--- | :--- |
| ECART-01 | Mission §5.6, PRD FR-ACAD-03 / FR-PROG-02, DATABASE_SCHEMA §3.5 | La mission exige 5 états (Non commencé, En cours, Lu, À réviser, Maîtrisé) ; le schéma n'en autorise que 4 (`not_started`, `in_progress`, `reviewed`, `mastered`). | `reviewed` est affiché « Lu » ; ajout de `to_review` (ESR-01). | OPEN-006 : garder `reviewed` ou renommer en `read` |
| ECART-02 | PRD FR-PROG-01, DECISIONS OPEN-004, DATABASE_SCHEMA §3.13 | 4e composante de maîtrise : « régularité des révisions espacées » (PRD) vs « flashcards » (OPEN-004) vs `flashcards_retention_pct` (schéma). | Rétention des flashcards (schéma), lissée (M06 §4.1). | Confirmer dans OPEN-004 |
| ECART-03 | ARCHITECTURE §4.4, TRD §2.2, DEVOPS | Cron horaire via Vercel Cron, or le plan Hobby n'autorise que des crons quotidiens (une expression plus fréquente fait échouer le déploiement). Aucun workflow GitHub Actions d'automatisation n'est décrit dans DEVOPS. | Cron horaire par GitHub Actions (`automation-cron.yml`) + secours quotidien Vercel (M08 §2, R-01). | Ajouter le workflow à DEVOPS |
| ECART-04 | DEVOPS §5.1, plan Supabase Free | DEVOPS cite des « sauvegardes quotidiennes natives Supabase » : le plan gratuit n'inclut pas de sauvegardes automatiques ; de plus un projet gratuit est mis en pause après une semaine d'inactivité. | Seules les sauvegardes `pg_dump` GitHub Actions et l'export ZIP comptent ; le cron horaire maintient l'activité (NFR-REL-004, NFR-REL-008). | Corriger DEVOPS §5.1 |
| ECART-05 | DATABASE_SCHEMA §3.7–3.8, TESTING_STRATEGY §3 | Le test exige que « algèbre » trouve « algebre », mais `search_vector` utilise `to_tsvector('french', …)` sans `unaccent` ; et `unaccent()` n'étant pas immuable, il ne peut pas être appelé directement dans une colonne générée. | Configuration de recherche dédiée `french_unaccent` (ESR-09). | Valider la migration |
| ECART-06 | ARCHITECTURE §4.1 vs API_SPECIFICATION §2.2 et ARCHITECTURE §6 | Route REST `/api/documents/upload-url` citée, mais l'URL signée est fournie par la Server Action `requestDocumentUpload` et la route n'existe pas dans l'arborescence. | La Server Action fait foi ; la mention de la route est à retirer. | Corriger ARCHITECTURE §4.1 |
| ECART-07 | DATABASE_SCHEMA §3.7, budget Supabase Free (500 Mo) | Un `tsvector` est limité à 1 Mo : un très gros document (livre de référence) peut faire échouer l'écriture de la colonne générée. Le texte est en outre stocké deux fois (`extracted_text` + `structured_pages`), ce qui pèse sur les 500 Mo de base. | Troncature de l'indexation avec avertissement `INDEX_TRUNCATED` (M03 §6) ; table `document_pages` en P1 (ESR-11, R-04) ; surveillance de la taille de base (NFR-COST-002). | OPEN-010 |
| ECART-08 | SECURITY §6, API `GET /api/export/zip` | L'export complet des documents (jusqu'à ≈ 1 Go) en flux depuis une fonction Vercel peut dépasser la durée maximale d'exécution du plan. | Export sans documents ajouté (FR-SET-009) ; test de durée (NFR-PERF-010) ; repli possible : liens signés par fichier ou export via GitHub Actions. | À arbitrer après mesure |
| ECART-09 | ENVIRONMENT_VARIABLES (`GEMINI_FREE_API_KEY`, `GROQ_FREE_API_KEY`) vs PRD FR-SET-03 et DECISIONS OPEN-002 | Les clés sont des variables d'environnement serveur, mais le PRD prévoit leur « saisie sécurisée » dans Paramètres et OPEN-002 une configuration « à chaud sans redéploiement ». Aucune table ni chiffrement n'est prévu pour stocker une clé en base. | MVP : clés en variables d'environnement uniquement ; Paramètres affiche l'état et le plafond (R-08). | OPEN-008 |
| ECART-10 | PRD FR-SET-04 (« sauvegarde immédiate ») | Aucun mécanisme décrit pour déclencher un `pg_dump` depuis l'application (nécessiterait un jeton GitHub côté serveur). | Reclassé P2 (FR-SET-013) ; l'export ZIP tient lieu de sauvegarde à la demande. | Confirmer |
| ECART-11 | PRD FR-DASH-04 | « Éléments consultés » suppose un suivi des consultations, absent du schéma. | MVP : derniers éléments **modifiés** ; consultation stricte en P2 (ESR-08). | Confirmer |
| ECART-12 | AI_ARCHITECTURE §4, DATABASE_SCHEMA §3.14 | Vérifier qu'une citation correspond à un extrait fourni exige de connaître les extraits ; seul `generated_prompt` est stocké. | Citations numérotées `[Sn]` (R-05) ; extraits conservés dans `context_excerpts_json` (ESR-15) ou reconstruits depuis le prompt. | OPEN-007 |
| ECART-13 | DESIGN_SYSTEM §2 | Les couleurs d'état (succès, avertissement, danger, information) sont données en hexadécimal, pas en variables CSS, ce qui empêche la règle « tokens uniquement ». | Déclarer `--success`, `--warning`, `--danger`, `--info` (Dark/Light). | Compléter DESIGN_SYSTEM |
| ECART-14 | README (règle d'or n°1), TRD §1, ARCHITECTURE §6 | Bibliothèques nécessaires non listées dans TRD : KaTeX (formules — public L1 IA très mathématique), `cmdk` (palette), `sonner` (toasts), `@tanstack/react-table` (tableaux), `@serwist/next` ou équivalent (PWA, non nommé), `charset-normalizer` (cité par DOCUMENT_PROCESSING mais absent des `requirements` du worker). | Usage prévu par le cahier des charges, **sous réserve d'inscription dans DECISIONS** (R-07). | Valider et inscrire |
| ECART-15 | TRD §2.3, ARCHITECTURE §4.3 et §6, SECURITY §2, ADR-009 | Trois noms pour le garde-fou serveur : `withAuthContext()`, `requireAuthenticatedUser()`, `requireOwnerSession()`. | Nom unique `requireOwnerSession()` (majoritaire, dans l'arborescence). | Harmoniser TRD et ARCHITECTURE §4.3 |
| ECART-16 | TRD §2.1 vs ARCHITECTURE §4.4, DOCUMENT_PROCESSING §1 | File PGMQ nommée `document_extraction_queue` d'un côté, `document_extraction` de l'autre. | `document_extraction`. | Corriger TRD |
| ECART-17 | PROJECT_OVERVIEW §5, DOCUMENT_PROCESSING §4, ARCHITECTURE §4.4 | Objectif « < 10 s » d'ingestion incompatible avec un worker gratuit endormi (Render Free : arrêt après 15 min sans trafic, redémarrage de l'ordre de 30 à 60 s ou plus). La « boucle de rattrapage toutes les 5 min » ne peut pas tourner pendant que le worker dort. | Deux seuils : ≤ 10 s worker actif, ≤ 120 s à froid (NFR-PERF-006) ; rattrapage déclenché par le cron horaire (AUTO-R11). | OPEN-001 |
| ECART-18 | DATABASE_SCHEMA §1 vs §3 | La convention indique `user_id REFERENCES auth.users(id)`, les tables référencent `profiles.id`. Effet identique (cascade), mais ambigu pour l'implémentation. | Référencer `profiles.id` (qui référence `auth.users`). | Harmoniser §1 |
| ECART-19 | TESTING_STRATEGY §4, mission §8 | Les E2E couvrent Desktop et Mobile, pas la tablette. | Ajout d'un projet Playwright tablette (NFR-COMP-003). | Mettre à jour TESTING_STRATEGY |
| ECART-20 | PRD FR-PROG-02, DATABASE_SCHEMA `subjects.target_mastery_pct` | Seuil « Maîtrisé » fixe à 80 % alors que l'objectif est configurable par matière (défaut 80). | Seuil d'état fixe 80 % ; l'objectif par matière sert aux alertes et au planificateur. | Confirmer |
| ECART-21 | PRD FR-ACAD-02 | « coefficient/crédits » : une seule colonne `credits`. | `credits` sert de coefficient de pondération. | Confirmer |
| ECART-22 | PRD FR-ASSESS-02 | « Exercice ouvert auto-corrigé avec barème » : une correction automatique de réponse libre est impossible sans LLM. | Auto-évaluation guidée par barème (M07 §3). | Confirmer |
| ECART-23 | PRD FR-AI-05 | Le PRD parle d'une table `AIConversations` ; le schéma la nomme `ai_conversations`/`ai_responses`. | Noms du schéma. | Mineur |

## 2. Hypothèses (H) retenues pour lever les ambiguïtés

| ID | Hypothèse | Utilisée par |
| :--- | :--- | :--- |
| H-01 | Authentification par e-mail + mot de passe (pas de lien magique ni de fournisseur externe). | FR-AUTH-001 |
| H-02 | Mot de passe d'au moins 12 caractères. | FR-AUTH-004, FR-SET-010 |
| H-03 | Le paramètre `next` de redirection n'accepte que des chemins internes. | FR-AUTH-003 |
| H-04 | La charge maximale quotidienne compte les sessions d'étude et de tickets, pas les cours. | BR-064 |
| H-05 | Pause fixe de 10 min entre deux sessions proposées. | BR-063 |
| H-06 | Les tickets professionnels sont saisis manuellement ; aucune intégration Jira/Trello/GitHub dans le MVP. | FR-PLAN-006 |
| H-07 | Les formules mathématiques sont rendues avec KaTeX dans les notes, questions et flashcards. | FR-ACAD-009, M07 §3 (ECART-14) |
| H-08 | Brouillon local des notes en cas d'échec d'enregistrement. | FR-ACAD-014 |
| H-09 | Modifications concurrentes : le dernier enregistrement l'emporte (usage mono-utilisateur). | M02 §9 |
| H-10 | Pas de table d'activité dédiée : l'activité récente est dérivée des horodatages. | FR-DASH-011 |
| H-11 | Au plus 10 fichiers par lot d'import. | FR-DOC-001 |
| H-12 | Une tentative est « réussie » si son score ≥ 60 %. | BR-082 |
| H-13 | Une latence d'au plus 1 h pour les automatisations événementielles est acceptable. | M08 §2 |
| H-14 | Après suppression du compte, un nouveau provisionnement (script + `OWNER_USER_ID`) est nécessaire. | FR-SET-012 |
| H-15 | Quota de stockage applicatif par défaut : 950 Mo (`STORAGE_QUOTA_BYTES`), sous la limite de 1 Go du plan gratuit. | BR-032, FR-DOC-018 |

Les seuils marqués « H » dans [EXIGENCES_NON_FONCTIONNELLES](./EXIGENCES_NON_FONCTIONNELLES.md) et les paramètres de BR-084 (30 jours, 5 cartes, 7 jours), BR-067 (2 h) et M05 §4 (coefficients du score) sont également des hypothèses à confirmer après usage réel.

## 3. Recommandations (R)

| ID | Recommandation | Bénéfice |
| :--- | :--- | :--- |
| R-01 | Déclencher l'automatisation par GitHub Actions toutes les heures, Vercel Cron en secours quotidien. | Respect du plan gratuit, maintien de l'activité Supabase |
| R-02 | Surveiller les limites gratuites (base 500 Mo, stockage 1 Go, minutes GitHub Actions) et alerter à 80 %. | Éviter une coupure silencieuse |
| R-03 | Renormaliser la maîtrise sur les composantes disponibles (au lieu de compter 0). | Un chapitre sans exercices peut atteindre « Maîtrisé » via les quiz |
| R-04 | Indexer par page (`document_pages`) en P1. | Citations exactes et gros documents |
| R-05 | Numéroter les extraits `[S1]…[Sn]` dans le prompt et exiger cette forme de citation. | Vérification déterministe des citations |
| R-06 | Mode « Extraits » sans LLM. | Valeur immédiate à 0 $ et sans copier-coller |
| R-07 | Inscrire dans DECISIONS les bibliothèques d'ECART-14 avant implémentation. | Respect de la règle d'or n°1 |
| R-08 | Garder les clés IA gratuites en variables d'environnement serveur dans le MVP. | Pas de stockage de secret en base |
| R-09 | Proposer un export « sans documents ». | Fiabilité de l'export malgré les limites de durée |
| R-10 | TOTP en P2. | Sécurité renforcée sans complexifier le MVP |
| R-11 | Harmoniser les noms (garde-fou, file PGMQ, statuts) dans tous les documents techniques. | Moins d'ambiguïté pour les agents de développement |

## 4. Décisions ouvertes

| ID | Décision | Options | Recommandation | Bloquant pour |
| :--- | :--- | :--- | :--- | :--- |
| OPEN-001 (existante) | Hébergeur du worker Python | Hugging Face Spaces Docker / Render Free | Choisir selon le temps de réveil mesuré ; dans les deux cas, prévoir le réveil par webhook et par le cron horaire (ECART-17) | Phase 3 (déploiement) |
| OPEN-002 (existante) | Activer une API IA gratuite | Pont manuel seul / + Gemini Free Tier / + Groq | Pont manuel + mode Extraits en P0 ; API gratuite en P1 | Phase 5 (P1 seulement) |
| OPEN-003 (existante) | Domaine d'envoi Resend | Sandbox / domaine personnalisé | Sandbox (envoi vers l'adresse du propriétaire) | P1 |
| OPEN-004 (existante) | Barème de maîtrise | 20/35/35/10 | Confirmer, avec ECART-02 et OPEN-005 | Phase 5 |
| OPEN-005 | Composantes absentes dans le calcul de maîtrise | Renormaliser (R-03) / compter 0 | Renormaliser | Phase 5 |
| OPEN-006 | Valeur technique de l'état « Lu » | Garder `reviewed` / renommer `read` | Renommer `read` (lisibilité) si la migration initiale n'est pas encore appliquée | Phase 1 (migration initiale) |
| OPEN-007 | Conservation des extraits d'un prompt | Colonne `context_excerpts_json` / reconstruction depuis `generated_prompt` | Colonne dédiée | Phase 5 |
| OPEN-008 | Emplacement des clés IA gratuites | Variables d'environnement / base chiffrée | Variables d'environnement (MVP) | P1 |
| OPEN-009 | Validation des hypothèses de seuils (H-12, BR-067, BR-084, M05 §4) | Valeurs proposées / autres | Valeurs proposées, révisables après 4 semaines d'usage | Phases 4–6 |
| OPEN-010 | Quota de stockage et politique pour les gros documents | 950 Mo + troncature d'index / autre | Valeurs proposées | Phase 3 |
| OPEN-011 | Extensions de schéma ESR-01 à ESR-16 | Accepter / reporter | Accepter les ESR P0 avant la migration initiale | Phase 1 |
| OPEN-012 (audit) | Sauvegarde automatique des fichiers Storage | Copie chiffrée périodique du bucket hors GitHub Artifacts / export ZIP manuel assumé | Copie chiffrée périodique | Avant 1.0.0 |
| OPEN-013 (audit) | Visibilité du dépôt GitHub | Privé (2 000 min/mois d'Actions) / public | Selon la confidentialité souhaitée du code ; budgéter les minutes si privé | Mise en place de la CI |

## 5. Résolutions du 01/12/2026

Décisions du propriétaire consignées dans [DECISIONS §3](../DECISIONS.md) (ADR-012 à ADR-025), à la suite de l'audit [AUDIT_REPORT](../AUDIT_REPORT.md).

| Élément | Résolution | Référence |
| :--- | :--- | :--- |
| ECART-01, OPEN-006 | 5 états ; valeur `read` (« Lu ») et `to_review` | ADR-018 |
| ECART-02, ECART-20, OPEN-004, OPEN-005, H-12 | Poids 20/35/35/10 (F = rétention des flashcards), renormalisation, réussite ≥ 60 %, « Maîtrisé » ≥ 80 % fixe | ADR-019 |
| ECART-03 | Cron horaire GitHub Actions + secours quotidien Vercel ; `automation-cron.yml` ajouté à DEVOPS | ADR-024 |
| ECART-04 | DEVOPS corrigé : pas de sauvegarde native sur le plan gratuit ; sauvegarde des fichiers → OPEN-012 | DEVOPS §5 |
| ECART-05 | Configuration FTS `french_unaccent` | ADR-017, ESR-09 |
| ECART-06 | Route `/api/documents/upload-url` retirée d'ARCHITECTURE | ARCHITECTURE §4.1 |
| ECART-07, OPEN-010 (index) | `document_pages` en P0, stockage unique du texte ; quota 950 Mo reste à confirmer (OPEN-010) | ADR-017 |
| ECART-08 | Inchangé : export sans documents P0, export complet à mesurer | FR-SET-009 |
| ECART-09, OPEN-008 | Inchangé (P1) | — |
| ECART-12, OPEN-007 | Colonne `context_excerpts_json` | ADR-020, ESR-15 |
| ECART-13 | Tokens d'état et tokens shadcn ajoutés, contrastes corrigés | ADR-021 |
| ECART-14 | Bibliothèques inscrites (liste étendue) | ADR-016, DECISIONS §4 |
| ECART-15 | Nom unique `requireOwnerSession()` + `requireSystemContext()` | ADR-014 |
| ECART-16 | File `document_extraction` (TRD corrigé) | TRD §2.1 |
| ECART-17 | Inchangé : deux seuils de latence ; hébergeur → OPEN-001 | NFR-PERF-006 |
| ECART-18 | `user_id` référence `profiles.id` | DATABASE_SCHEMA §1 |
| ECART-19 | Projet Playwright tablette ajouté | TESTING_STRATEGY §4 |
| ECART-10, -11, -21, -22, -23 | Positions provisoires du cahier des charges validées (ADR-012) | ADR-012 |
| OPEN-011 | ESR P0 intégrées à DATABASE_SCHEMA v1.1 | ADR-023 |
| Ordre des phases | Noyau `progress` en Phase 2 ; notifications et cron minimal en Phase 3 | ADR-025 |

Restent ouverts : OPEN-001, OPEN-002, OPEN-003, OPEN-008, OPEN-009, OPEN-010 (quota), ainsi que les nouveaux OPEN-012 (sauvegarde des fichiers) et OPEN-013 (visibilité du dépôt) — voir [DECISIONS §5](../DECISIONS.md).
