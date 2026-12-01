# ACADEX — Cahier des charges fonctionnel et technique

| | |
| :--- | :--- |
| **Produit** | ACADEX — espace de travail académique personnel, privé et intelligent (PWA) |
| **Propriétaire / utilisateur unique** | Étudiant en Licence 1 *Intelligence Artificielle et Analyse Prédictive*, Université Gamal Abdel Nasser de Conakry (UGANC) |
| **Nature du document** | Spécification opérationnelle : ce qu'il faut construire, selon quelles règles, et comment prouver la conformité |
| **Destinataires** | Développeur, équipe technique, agent de développement IA (Claude Code, OpenCode…), testeur |
| **Version** | 1.1 — 01/12/2026 |
| **Statut** | **Validé** par le propriétaire le 01/12/2026 (ADR-012) ; décisions restant ouvertes : [DECISIONS §5](./DECISIONS.md) |
| **Langue** | Français |

Ce fichier est le **point d'entrée**. Les spécifications détaillées sont dans `docs/cahier-des-charges/` ; chaque section ci-dessous en donne la synthèse et le lien.

---

## 2. Historique des versions

| Version | Date | Auteur | Modifications |
| :--- | :--- | :--- | :--- |
| 1.0 | 30/11/2026 | Rédaction PM/BA/PO/Tech Lead | Première version complète, établie à partir des 16 documents de `docs/` ; écarts consignés dans l'annexe dédiée |
| 1.1 | 01/12/2026 | Tech Lead + propriétaire | Validation ; intégration des décisions ADR-012 à ADR-025 issues de l'audit ([AUDIT_REPORT](./AUDIT_REPORT.md)) : préséance documentaire, accès aux données, Node 22, index par page en P0 (FR-DOC-021), 5 états de chapitre, calcul de maîtrise, extraits IA conservés, contrastes, SMTP Resend, ordre des phases |

## 3. Table des matières

1. [Page de présentation](#acadex--cahier-des-charges-fonctionnel-et-technique)
2. [Historique des versions](#2-historique-des-versions)
3. [Table des matières](#3-table-des-matières)
4. [Présentation du projet](#4-présentation-du-projet)
5. [Objectifs](#5-objectifs)
6. [Périmètre](#6-périmètre)
7. [Profils et droits d'accès](#7-profils-et-droits-daccès)
8. [Description détaillée des modules](#8-description-détaillée-des-modules)
9. [Parcours utilisateurs](#9-parcours-utilisateurs)
10. [Règles métier](#10-règles-métier)
11. [Exigences non fonctionnelles](#11-exigences-non-fonctionnelles)
12. [Spécifications UI/UX](#12-spécifications-uiux)
13. [Contraintes techniques](#13-contraintes-techniques)
14. [Exigences de sécurité](#14-exigences-de-sécurité)
15. [Matrice de traçabilité](#15-matrice-de-traçabilité)
16. [Critères d'acceptation](#16-critères-dacceptation)
17. [Stratégie de tests](#17-stratégie-de-tests)
18. [Priorisation](#18-priorisation)
19. [Hors périmètre](#19-hors-périmètre)
20. [Risques et dépendances](#20-risques-et-dépendances)
21. [Glossaire](#21-glossaire)
22. [Annexes et mode d'emploi pour l'implémentation](#22-annexes-et-mode-demploi-pour-limplémentation)

---

## 4. Présentation du projet

ACADEX relie dans un seul espace privé : la **hiérarchie du cursus** (Année → Semestre → Matière → Chapitre → Leçon), les **supports de cours** (PDF, DOCX, PPTX, TXT, images), les **notes** structurées, la **pratique** (exercices, quiz, flashcards), la **planification** (cours UGANC et leurs aléas, devoirs, examens, tickets professionnels) et une **assistance pédagogique IA à coût nul** ancrée dans les documents de l'étudiant.

Contexte de référence : UGANC, Licence 1 IA & Analyse Prédictive, interface en français, fuseau `Africa/Conakry`, usage sur ordinateur, tablette et navigateur mobile (PWA). Le MVP sert **un seul utilisateur, son propriétaire**.

Ordre de préséance (ADR-012) : [DECISIONS](./DECISIONS.md) (ADR-001 à 025) > ce cahier des charges et ses annexes > documents techniques > PRD et PROJECT_OVERVIEW. Sources utilisées : [PRD](./PRD.md), [TRD](./TRD.md), [ARCHITECTURE](./ARCHITECTURE.md), [DATABASE_SCHEMA](./DATABASE_SCHEMA.md), [API_SPECIFICATION](./API_SPECIFICATION.md), [AI_ARCHITECTURE](./AI_ARCHITECTURE.md), [DOCUMENT_PROCESSING](./DOCUMENT_PROCESSING.md), [SECURITY](./SECURITY.md), [DESIGN_SYSTEM](./DESIGN_SYSTEM.md), [DEVOPS](./DEVOPS.md), [TESTING_STRATEGY](./TESTING_STRATEGY.md), [IMPLEMENTATION_PLAN](./IMPLEMENTATION_PLAN.md), [ENVIRONMENT_VARIABLES](./ENVIRONMENT_VARIABLES.md), [PROJECT_OVERVIEW](./PROJECT_OVERVIEW.md).

Le cahier des charges **n'introduit pas de nouvelle architecture ni de second modèle de données**. Lorsqu'une exigence nécessite une donnée ou un contrat absent, il est listé comme extension (ESR) ou contrat manquant (CAM) dans [CONTRATS_DONNEES_API](./cahier-des-charges/CONTRATS_DONNEES_API.md).

## 5. Objectifs

| # | Objectif | Indicateur vérifiable | Exigences principales |
| :- | :--- | :--- | :--- |
| O1 | Centraliser sans friction les supports de cours | Un document importé est classé (suggestion validée ou classement manuel) en ≤ 30 s d'interaction ; texte disponible en ≤ 10 s worker actif | FR-DOC-001 à 010, NFR-PERF-006 |
| O2 | Distinguer lecture et maîtrise | Aucun chapitre sans exercice ni quiz ne dépasse 40 % ; « Maîtrisé » exige une tentative réussie | FR-PROG-001 à 003, BR-080, BR-082 |
| O3 | Planifier de façon réaliste sous contraintes | Propositions uniquement dans des créneaux libres, jamais appliquées sans validation | FR-PLAN-008, 009, BR-063, BR-065 |
| O4 | Assistance pédagogique à 0 $ et transparente | 100 % des fonctions P0 utilisables sans clé API ; sources personnelles et compléments généraux séparés ; citations vérifiables | FR-AI-001 à 011, BR-050, BR-053, BR-054 |
| O5 | Pérennité et souveraineté des données | Export complet restaurable ; sauvegarde chiffrée quotidienne ; suppression totale possible | FR-SET-008, 012, NFR-REL-004, 005 |
| O6 | Utilisable partout | Parcours P01–P15 réussis sur mobile, tablette et ordinateur | NFR-COMP-001 à 004 |

## 6. Périmètre

### 6.1 Modules du MVP

| # | Module | Code | Annexe | Rôle |
| :- | :--- | :--- | :--- | :--- |
| 0 | Socle transverse | `AUTH`, `SRCH`, `NOTIF` | [M00](./cahier-des-charges/M00_SOCLE_TRANSVERSE.md) | Authentification, navigation, recherche globale, notifications |
| 1 | Dashboard | `DASH` | [M01](./cahier-des-charges/M01_DASHBOARD.md) | Cockpit quotidien |
| 2 | Gestion académique | `ACAD` | [M02](./cahier-des-charges/M02_GESTION_ACADEMIQUE.md) | Hiérarchie et notes |
| 3 | Centre documentaire | `DOC` | [M03](./cahier-des-charges/M03_CENTRE_DOCUMENTAIRE.md) | Import, extraction, classement, aperçu |
| 4 | Assistant IA | `AI` | [M04](./cahier-des-charges/M04_ASSISTANT_IA.md) | 4 modes, pont manuel, citations |
| 5 | Planificateur intelligent | `PLAN` | [M05](./cahier-des-charges/M05_PLANIFICATEUR.md) | Emploi du temps, aléas, tâches, propositions |
| 6 | Suivi des progrès | `PROG` | [M06](./cahier-des-charges/M06_SUIVI_PROGRES.md) | Maîtrise, 5 états |
| 7 | Exercices et révisions | `ASSESS` | [M07](./cahier-des-charges/M07_EXERCICES_REVISIONS.md) | Quiz, exercices, flashcards SM-2 |
| 8 | Moteur d'automatisation | `AUTO` | [M08](./cahier-des-charges/M08_MOTEUR_AUTOMATISATION.md) | Règles déterministes, approbations |
| 9 | Paramètres | `SET` | [M09](./cahier-des-charges/M09_PARAMETRES.md) | Profil, préférences, données, sécurité |

### 6.2 Classification des énoncés
Dans tout le cahier des charges : une exigence portant une **Réf. existante** est **validée** (issue des documents de `docs/`) ; une mention **H-xx** est une **hypothèse** nécessaire ; **R-xx** une **recommandation** ; **OPEN-xxx** une **décision ouverte** ; **ECART-xx** une **contradiction** entre documents. Tous sont recensés dans [ECARTS_ET_DECISIONS_OUVERTES](./cahier-des-charges/ECARTS_ET_DECISIONS_OUVERTES.md).

## 7. Profils et droits d'accès

| Acteur | Description | Droits |
| :--- | :--- | :--- |
| **Propriétaire** | L'étudiant, seul compte autorisé (`OWNER_USER_ID`) | Toutes les fonctionnalités, sur ses seules données ; décisions finales sur toute proposition du système |
| **Visiteur anonyme** | Toute personne non connectée | Page de connexion, réinitialisation du mot de passe, sonde `/api/health` |
| **Utilisateur authentifié non propriétaire** | Compte créé par erreur dans Supabase Auth | Aucun accès (403) |
| **Worker Python** (système) | Service d'extraction documentaire | Lire la file d'extraction, le fichier concerné et les titres du semestre courant ; écrire uniquement les résultats d'extraction d'un document |
| **Ordonnanceur** (système) | GitHub Actions / Vercel Cron | Appeler l'endpoint d'automatisation |
| **Workflow de sauvegarde** (système) | GitHub Actions | Lecture de la base pour le dump chiffré |

Garanties : inscription désactivée ; double barrière RLS + garde applicative `requireOwnerSession()` (ADR-009) ; bucket privé et URL signées de 5 min. Matrice complète opération × acteur : [CONTRATS_DONNEES_API §4](./cahier-des-charges/CONTRATS_DONNEES_API.md#4-profils-et-matrice-des-permissions).

## 8. Description détaillée des modules

Chaque annexe module suit la même structure : objectifs et utilité · écrans · exigences fonctionnelles (FR) avec priorité et référence · règles de calcul et comportements · données et contrats · règles métier applicables · états de l'interface · erreurs · critères d'acceptation (Étant donné / Quand / Alors) · dépendances.

| Module | Ce que le module doit faire (synthèse) | Points de spécification clés | Dépend de |
| :--- | :--- | :--- | :--- |
| [M00 Socle](./cahier-des-charges/M00_SOCLE_TRANSVERSE.md) | Connexion e-mail/mot de passe du seul propriétaire, coquille responsive, recherche globale insensible aux accents, centre de notifications | Message d'échec non discriminant ; `next` interne seulement ; résultats avec page ; badge de non lues | — |
| [M01 Dashboard](./cahier-des-charges/M01_DASHBOARD.md) | Priorités du jour, cours effectifs, échéances J+7, indicateurs, matières à risque, progression, propositions, reprise, activité | Algorithme de priorités ordonné ; règle « matière à risque » ; zones indépendantes | M02, M03, M05–M08 |
| [M02 Académique](./cahier-des-charges/M02_GESTION_ACADEMIQUE.md) | CRUD de la hiérarchie, ordre, courant, notes Tiptap à sauvegarde automatique | Tableau de cascade à la suppression ; documents jamais supprimés ; validations par champ | M00 |
| [M03 Documents](./cahier-des-charges/M03_CENTRE_DOCUMENTAIRE.md) | Parcours d'ingestion en 10 étapes, classement assisté validé par l'utilisateur, aperçu, texte extrait | Original / texte extrait / métadonnées distincts ; 12 cas d'erreur traités (corrompu, protégé, OCR partiel, doublon, quota, interruption…) | M02, worker |
| [M04 Assistant IA](./cahier-des-charges/M04_ASSISTANT_IA.md) | Modes Professeur, Exercices, Révision, Résumé ; prompt contextualisé ; pont ChatGPT/Gemini ; import ; mode Extraits | Gabarit de prompt ; citations `[Sn]` vérifiées ; blocs `:::flashcard`/`:::qcm` ; aucune lecture des plateformes externes | M02, M03, M07 |
| [M05 Planificateur](./cahier-des-charges/M05_PLANIFICATEUR.md) | Emploi du temps récurrent + exceptions, tâches et tickets, disponibilités, propositions validées, exécution des sessions, reprogrammation | Algorithme déterministe en 6 étapes avec score de priorité ; rien d'appliqué sans validation | M02, M06 |
| [M06 Progrès](./cahier-des-charges/M06_SUIVI_PROGRES.md) | Maîtrise par chapitre, 5 états, agrégats matière/semestre, auto-évaluation | Formule pondérée, plafond 40 %, transitions d'état ordonnées, exemples chiffrés | M02, M07 |
| [M07 Exercices](./cahier-des-charges/M07_EXERCICES_REVISIONS.md) | Banque d'évaluations, 5 types de questions, passation, correction, historique, flashcards | Correction par type ; tout-ou-rien ; barème auto-évalué ; SM-2 simplifié paramétré | M02, M04, M06 |
| [M08 Automatisation](./cahier-des-charges/M08_MOTEUR_AUTOMATISATION.md) | 15 règles déterministes (alertes, rappels, reports, génération, maintenance) avec approbation | Cron horaire GitHub Actions ; idempotence `dedup_key` ; génération déterministe documentée | M03, M05–M07 |
| [M09 Paramètres](./cahier-des-charges/M09_PARAMETRES.md) | Profil, préférences d'étude, thème, langue, notifications, IA, stockage, export, sécurité, suppression | Contenu exact de l'export ; procédure de suppression en 6 étapes | Tous |

## 9. Parcours utilisateurs

Quinze parcours documentés de bout en bout (point de départ, étapes, interactions, résultats, cas alternatifs, erreurs, exigences et tests liés), avec diagrammes Mermaid pour l'authentification, la configuration initiale, l'import de document, le mode Professeur et la reprogrammation : [PARCOURS_UTILISATEURS](./cahier-des-charges/PARCOURS_UTILISATEURS.md).

P01 Première ouverture · P02 Authentification · P03 Configuration initiale · P04 Année universitaire · P05 Semestre et matières · P06 Chapitres et leçons · P07 Import d'un support · P08 Classement et recherche · P09 Mode Professeur · P10 Exercice généré et résolu · P11 Session de révision · P12 Reprogrammation · P13 Consultation des progrès · P14 Export · P15 Suppression du compte.

## 10. Règles métier

Référentiel central de **78 règles** identifiées `BR-xxx`, réparties en 9 familles (accès, hiérarchie, documents, IA, planification, progression, évaluations, automatisation, paramètres), chacune avec son statut (validée / hypothèse / recommandation), sa source et ses tests : [REGLES_METIER](./cahier-des-charges/REGLES_METIER.md).

Règles structurantes : BR-001 (propriétaire seul), BR-019 (une suppression académique ne supprime jamais un document), BR-035 (aucun classement appliqué sans validation), BR-050 (0 $), BR-054 (citations vérifiées), BR-065 (tout ce que propose le système naît « proposé »), BR-080 (lecture ≠ maîtrise, plafond 40 %), BR-091 (tentatives immuables), BR-101 (approbation des actions automatiques).

## 11. Exigences non fonctionnelles

Exigences mesurables avec méthode de mesure, environnement de référence et seuil : performance (12), sécurité (14), fiabilité (9), accessibilité WCAG 2.1 AA (7), compatibilité (5), maintenabilité, observabilité et conformité visuelle (6), coût (2) — [EXIGENCES_NON_FONCTIONNELLES](./cahier-des-charges/EXIGENCES_NON_FONCTIONNELLES.md). Les seuils non issus du TRD sont explicitement marqués comme hypothèses à confirmer après une première mesure.

## 12. Spécifications UI/UX

Application stricte du design system **Obsidian Champagne — Aurora-inspired — Dark + Light** ([DESIGN_SYSTEM](./DESIGN_SYSTEM.md)) : navigation (Sidebar, barre mobile, Topbar), gabarit de page, 24 composants réutilisables avec leur comportement, règles des cartes, tableaux, formulaires, modales, menus et notifications, états standard, adaptation responsive, inventaire des écrans — [SPECIFICATIONS_UI_UX](./cahier-des-charges/SPECIFICATIONS_UI_UX.md). Le détail par écran (objectif, structure, composants, données, actions, états) est dans chaque annexe module.

## 13. Contraintes techniques

| Domaine | Contrainte | Conséquence pour le produit |
| :--- | :--- | :--- |
| Stack imposée | Next.js App Router + TypeScript strict, Tailwind + shadcn/ui + Lucide, Tiptap, RHF + Zod, TanStack Query, Recharts, FullCalendar, date-fns, Supabase (PostgreSQL, Auth, Storage, PGMQ), Drizzle, worker Python, Resend, Sentry, Vitest, Playwright, Vercel, GitHub Actions (TRD §1) | Toute bibliothèque supplémentaire doit être inscrite dans DECISIONS (ECART-14) |
| Architecture | Modular Monolith, dépendances unidirectionnelles, pas d'import croisé de repository (ADR-001) | Services publics par module (`recomputeChapterProgress`, etc.) |
| Budget IA | 0 $ (ADR-004) | Pont manuel + mode Extraits ; API gratuite optionnelle P1 |
| Vercel Hobby | Crons limités à une exécution par jour ; durée d'exécution des fonctions bornée | Cron horaire via GitHub Actions (ECART-03) ; export sans documents (ECART-08) |
| Supabase Free | Base 500 Mo, stockage 1 Go, fichier ≤ 50 Mo, pas de sauvegarde automatique, pause après 7 jours d'inactivité | Quota applicatif 950 Mo (H-15), surveillance (NFR-COST-002), `pg_dump` quotidien, appels horaires (ECART-04) |
| Worker gratuit | Mise en veille après inactivité (Render Free : 15 min) | Deux seuils de latence d'extraction, réveil par webhook + cron (ECART-17) |
| Recherche | PostgreSQL FTS français ; `tsvector` ≤ 1 Mo | Configuration `french_unaccent` (ESR-09) ; index par page `document_pages` en P0 (ADR-017) |
| Temps | Stockage UTC, calculs de jour en `Africa/Conakry` (BR-112) | Horloge injectable dans les tests |
| Réseau | Connexions mobiles potentiellement lentes | Profil de mesure « Slow 4G » (NFR-PERF-001) ; brouillons locaux (NFR-REL-006) |

## 14. Exigences de sécurité

Synthèse (détail et méthodes de vérification : [EXIGENCES_NON_FONCTIONNELLES §2](./cahier-des-charges/EXIGENCES_NON_FONCTIONNELLES.md#2-sécurité), référence [SECURITY](./SECURITY.md)) :

| Thème | Exigences |
| :--- | :--- |
| Authentification | Inscription désactivée, e-mail + mot de passe ≥ 12 caractères, limitation de débit, cookies HttpOnly/Secure/SameSite=Lax (NFR-SEC-001, 004) |
| Autorisation | Garde `requireOwnerSession()` sur toute action ; identifiants d'autrui → `NOT_FOUND` (NFR-SEC-002, BR-001, BR-002) |
| RLS | Activé et forcé sur toutes les tables, `anon` révoqué, vérification automatique en CI (NFR-SEC-003) |
| Fichiers | Bucket privé, préfixe par utilisateur, URL signées 300 s, liste blanche + signature binaire, protection contre fichiers piégés (NFR-SEC-005, 014) |
| Secrets | Jamais côté client ni dans les logs ou l'export ; scan de secrets en CI (NFR-SEC-006, 012, BR-058) |
| Entrées | Zod sur 100 % des actions ; Markdown assaini ; redirections internes seulement (NFR-SEC-007, 008, 011) |
| Routes système | Webhook et cron authentifiés par secret, comparaison en temps constant (NFR-SEC-010) |
| En-têtes | HSTS, nosniff, X-Frame-Options DENY, CSP stricte (NFR-SEC-009) |
| Données personnelles | Export complet, suppression totale, avertissement avant transmission d'extraits à un tiers (FR-SET-008, FR-SET-012, FR-AI-014) |

## 15. Matrice de traçabilité

Chaque exigence (FR, NFR, BR) est reliée à son ou ses critères d'acceptation (AC) puis à son cas de test (TC) : [MATRICE_TRACABILITE](./cahier-des-charges/MATRICE_TRACABILITE.md). La matrice est **générée** par `docs/cahier-des-charges/outils/build_matrix.py`, qui vérifie aussi qu'aucune exigence n'est sans critère et qu'aucun identifiant référencé n'est indéfini.

<!-- COMPTES:START -->
| Indicateur | Valeur |
| :--- | :--- |
| Exigences fonctionnelles (FR) | 148 (P0 : 125, P1 : 19, P2 : 4) |
| Exigences non fonctionnelles (NFR) | 55 (P0 : 50, P1 : 5) |
| Règles métier (BR) | 78 |
| Critères d'acceptation (AC) | 252 (197 fonctionnels + 55 non fonctionnels) |
| Cas de test (TC) | 252 (U : 46, I : 69, E2E : 78, M : 4, NFR : 55) |
| Exigences FR sans critère | 0 |
<!-- COMPTES:END -->

## 16. Critères d'acceptation

Format **Étant donné / Quand / Alors**, un critère par comportement observable, rédigés dans chaque annexe module ; règles d'écriture, **définition de « terminé »** (une interface sans persistance, règles serveur, états, permissions et responsive n'est pas terminée) et critères d'acceptation de la livraison MVP : [CRITERES_ACCEPTATION_ET_TESTS §1, §2, §4](./cahier-des-charges/CRITERES_ACCEPTATION_ET_TESTS.md).

## 17. Stratégie de tests

Pyramide unitaire (Vitest) → intégration (Vitest + PostgreSQL, pytest pour le worker) → E2E (Playwright, 3 tailles d'écran, axe-core) → manuel (restauration, PWA, lecteurs d'écran). Couverture exigée : cas nominaux, limites, erreurs, permissions, cohérence des données, responsive, régression. Jeux de données `seed:test` et `seed:perf`, fixtures documentaires listées, horloge injectée. Catalogue complet des cas de test : [CRITERES_ACCEPTATION_ET_TESTS §3 et §5](./cahier-des-charges/CRITERES_ACCEPTATION_ET_TESTS.md#3-stratégie-de-tests).

## 18. Priorisation

| Priorité | Définition | Règle de livraison |
| :--- | :--- | :--- |
| **P0** | Indispensable au fonctionnement du MVP | Requis pour la version 1.0.0 |
| **P1** | Important, livrable après le socle initial | Versions 1.1–1.x |
| **P2** | Amélioration ou évolution future | Après stabilisation, selon l'usage |

Correspondance avec [IMPLEMENTATION_PLAN](./IMPLEMENTATION_PLAN.md) (ordre révisé, ADR-025) : Phase 1 → M00 + schéma complet ; Phase 2 → M02 + noyau de calcul M06 ; Phase 3 → M03 + recherche + notifications + cron minimal ; Phase 4 → M05 ; Phase 5 → M06 (écrans), M07, M04 ; Phase 6 → M08, M09, M01 complet, PWA. Le Dashboard (M01) est livré progressivement : chaque zone apparaît avec son module source.

### 18.1 Éléments reportés (P1 et P2)

| ID | Élément | Priorité | Pourquoi reporté | Dépendance | Intérêt futur |
| :--- | :--- | :--- | :--- | :--- | :--- |
| FR-SRCH-004 | Filtres de la recherche | P1 | La recherche groupée par type suffit au départ | CAM-01 | Corpus volumineux |
| FR-NOTIF-003 | Purge des notifications | P1 | Volume faible au début | M08 | Hygiène de la base (500 Mo) |
| FR-DASH-011 | Activité récente | P1 | Information secondaire | ESR-02 | Vue de régularité |
| FR-ACAD-013 | Archivage | P1 | Utile en fin d'année seulement | ESR-05 | Passage en L2 |
| FR-ACAD-015 | Duplication de structure | P2 | Utile au semestre suivant | CAM-03 | Gain de saisie |
| FR-DOC-020 | Actions groupées | P1 | Le traitement unitaire suffit | CAM-04 | Imports massifs |
| FR-AI-012 | Résumé enregistré en note | P1 | Copier-coller possible | M02 | Fiches de synthèse |
| FR-AI-015 | API IA gratuite | P1 | Optionnelle, quotas changeants, pont manuel suffisant | ESR-06, OPEN-002, OPEN-008 | Moins de copier-coller |
| FR-AI-016 | Résumé multi-parties | P1 | Plage de pages suffit | CAM-05 | Synthèse de longs documents |
| FR-PLAN-017 | Examen multi-chapitres | P1 | Chapitre unique ou matière entière couvrent l'essentiel | ESR-10 | Précision des révisions |
| FR-PLAN-018 | Export iCalendar | P2 | Pas de besoin d'agenda externe exprimé | — | Synchronisation téléphone |
| FR-PROG-011 | Courbe de maîtrise | P1 | Nécessite un historique | ESR-13 | Motivation, suivi |
| FR-ASSESS-005 | Quiz depuis les définitions | P1 | Flashcards prioritaires | FR-AUTO-008 | Entraînement automatique |
| FR-ASSESS-007 | Reprise de passation | P1 | Évaluations courtes au départ | CAM-09 | Examens blancs longs |
| FR-ASSESS-015 | Raccourcis clavier en révision | P1 | Confort | — | Rapidité |
| FR-AUTO-008 | Génération de quiz | P1 | Voir FR-ASSESS-005 | ≥ 4 définitions | Idem |
| FR-AUTO-009 | E-mails d'examen | P1 | Notifications internes suffisantes | OPEN-003, ESR-07 | Rappels hors application |
| FR-AUTO-010 | Activation des règles | P1 | Catalogue fixe au départ | ESR-14 | Personnalisation |
| FR-SET-005 | Préférences de notification | P1 | Valeurs par défaut suffisantes | ESR-07 | Personnalisation |
| FR-SET-006 | Configuration IA | P1 | Liée à FR-AI-015 | FR-AI-015 | Idem |
| FR-SET-011 | Déconnexion de toutes les sessions | P1 | Usage mono-appareil fréquent | Supabase Auth | Sécurité en cas de perte d'appareil |
| FR-SET-013 | Sauvegarde serveur à la demande | P2 | Export ZIP équivalent ; jeton GitHub requis | ECART-10 | Confort |
| FR-AUTH-006 | Double authentification | P2 | Compte unique, risque modéré | Supabase MFA | Sécurité renforcée |
| NFR-PERF-012, NFR-SEC-013, NFR-A11Y-005, NFR-COMP-005, NFR-OBS-002 | Poids des pages, audit de dépendances, lecteurs d'écran, PWA installable, Sentry | P1 | Qualité continue après le socle | CI, Sentry | Robustesse |

Le MVP n'est pas élargi : aucune fonctionnalité nouvelle n'a été ajoutée sans rattachement à la mission ou aux documents existants ; les compléments indispensables (mode Extraits, export sans documents, brouillons locaux) sont justifiés par une contrainte (0 $, limites d'hébergement, fiabilité).

## 19. Hors périmètre

| Élément exclu | Motif | Source |
| :--- | :--- | :--- |
| Multi-utilisateurs, partage, groupes d'étude, administration | MVP mono-utilisateur | ADR-002, PROJECT_OVERVIEW §4.2 |
| Lecture automatique ou automatisation des sessions ChatGPT/Gemini | Conditions d'utilisation, instabilité | AI_ARCHITECTURE §1 |
| API LLM payante, LLM local lourd / GPU | Budget 0 $ | ADR-004 |
| Application mobile native | Couverte par la PWA | PROJECT_OVERVIEW §4.2 |
| Intégration au SI de l'UGANC | Saisie manuelle uniquement | PROJECT_OVERVIEW §4.2 |
| Mode hors ligne fonctionnel (écriture hors connexion synchronisée) | Complexité ; seuls des brouillons locaux sont prévus | NFR-COMP-005 |
| Intégrations Jira/Trello/GitHub pour les tickets pro | Saisie manuelle | H-06 |
| Correction automatique de réponses libres ou de code | Impossible sans LLM à 0 $ fiable | ECART-22 |
| Langues autres que le français | Public cible francophone | BR-113 |
| Édition collaborative en temps réel, commentaires | Mono-utilisateur | ADR-002 |

## 20. Risques et dépendances

| ID | Risque | Probabilité | Impact | Atténuation |
| :--- | :--- | :--- | :--- | :--- |
| RSK-01 | Évolution ou suppression des paliers gratuits (Supabase, Vercel, Render/HF, GitHub Actions, Resend) | Moyenne | Élevé | Surveillance (NFR-COST-002), export complet, architecture sans verrou propriétaire fort, sauvegardes hors plateforme |
| RSK-02 | Mise en pause du projet Supabase après 7 jours sans activité | Moyenne | Élevé | Appels horaires (NFR-REL-008) |
| RSK-03 | Désactivation des workflows GitHub planifiés après une longue inactivité du dépôt | Faible | Moyen | Cron Vercel quotidien de secours ; vérification mensuelle |
| RSK-04 | Latence d'extraction élevée (worker endormi) | Élevée | Moyen | Seuils réalistes, statut explicite, réveil par webhook et cron |
| RSK-05 | Qualité OCR insuffisante sur photos de tableau | Élevée | Moyen | Avertissement `OCR_PARTIAL`, texte extrait consultable, note manuelle |
| RSK-06 | Dépassement des 500 Mo de base (texte extrait dupliqué) | Moyenne | Élevé | ECART-07, troncature, `document_pages`, alerte à 80 % |
| RSK-07 | Réponses IA erronées acceptées comme vraies | Moyenne | Élevé | Sections séparées, citations vérifiées, aperçu avant conversion, avertissement « à vérifier » sur les corrigés |
| RSK-08 | Friction du copier-coller décourageant l'usage de l'assistant | Moyenne | Moyen | Mode Extraits, boutons en un clic, API gratuite en P1 |
| RSK-09 | Hypothèses de seuils inadaptées (maîtrise, priorités, 48 h) | Moyenne | Moyen | Constantes centralisées, revue après 4 semaines (OPEN-009) |
| RSK-10 | Ambiguïtés des documents techniques reproduites par un agent IA | Moyenne | Moyen | Écarts listés et à corriger avant développement (R-11) |
| RSK-11 | Perte de données par erreur de manipulation | Faible | Élevé | Confirmations, documents jamais supprimés en cascade, sauvegardes, export |

Dépendances externes : Supabase (base, Auth, Storage, PGMQ), Vercel, hébergeur du worker (OPEN-001), GitHub (code, CI, cron, sauvegardes), ChatGPT/Gemini (usage manuel par l'utilisateur), Resend et Sentry (optionnels), fournisseurs d'API gratuites (optionnels, P1). Dépendances internes entre modules : section « Dépendances » de chaque annexe.

## 21. Glossaire

| Terme | Définition |
| :--- | :--- |
| AC | Critère d'acceptation, formulé « Étant donné / Quand / Alors » |
| ADR | Décision d'architecture enregistrée dans DECISIONS |
| BR | Règle métier |
| CAM | Contrat API manquant, à spécifier dans API_SPECIFICATION |
| Chapitre | Unité d'apprentissage et de mesure de la maîtrise dans une matière |
| Cours effectif | Cours réellement tenu à une date : créneau récurrent actif après application des exceptions |
| ESR | Extension de schéma requise, à intégrer à DATABASE_SCHEMA |
| Exception (de cours) | Modification datée d'un créneau : report, annulation, changement de groupe ou de salle |
| Extrait | Passage d'un document ou d'une note retenu par la recherche plein texte, avec sa page |
| FR / NFR | Exigence fonctionnelle / non fonctionnelle |
| FTS | Recherche plein texte PostgreSQL (`tsvector`, `ts_rank_cd`) |
| Maîtrise (M) | Score 0–100 % par chapitre, calculé selon M06 ; distinct de la lecture |
| Mode Extraits | Affichage des passages pertinents sans recours à un LLM |
| OCR | Reconnaissance optique de caractères (Tesseract) |
| PGMQ | File de messages transactionnelle dans PostgreSQL (Supabase Queues) |
| Plafond de lecture | Limite de 40 % de maîtrise sans validation pratique (ADR-006) |
| Pont manuel | Flux : copier le prompt → ChatGPT/Gemini → coller la réponse dans ACADEX |
| Proposition | Élément préparé par le système (`proposed` / `pending_approval`) qui n'existe pour de bon qu'après validation |
| PWA | Application web installable |
| RLS | Row-Level Security : filtrage des lignes par politique PostgreSQL |
| Session d'étude | Créneau de travail planifié (`study_sessions`), proposé ou approuvé, puis exécuté |
| SM-2 | Algorithme de répétition espacée (version simplifiée en M07 §5) |
| TC | Cas de test |
| Ticket pro | Tâche professionnelle externe (référence, priorité, estimation, échéance) |
| Validation pratique | Tentative soumise d'un quiz, d'une série d'exercices ou d'un examen blanc |
| Worker | Service Python d'extraction documentaire hébergé hors Vercel |

## 22. Annexes et mode d'emploi pour l'implémentation

| Annexe | Contenu |
| :--- | :--- |
| [M00 à M09](./cahier-des-charges/) | Spécifications détaillées par module |
| [PARCOURS_UTILISATEURS](./cahier-des-charges/PARCOURS_UTILISATEURS.md) | 15 parcours |
| [REGLES_METIER](./cahier-des-charges/REGLES_METIER.md) | Référentiel BR |
| [EXIGENCES_NON_FONCTIONNELLES](./cahier-des-charges/EXIGENCES_NON_FONCTIONNELLES.md) | NFR et sécurité |
| [SPECIFICATIONS_UI_UX](./cahier-des-charges/SPECIFICATIONS_UI_UX.md) | Interface |
| [CONTRATS_DONNEES_API](./cahier-des-charges/CONTRATS_DONNEES_API.md) | Entités, ESR, CAM, permissions, codes d'erreur |
| [CRITERES_ACCEPTATION_ET_TESTS](./cahier-des-charges/CRITERES_ACCEPTATION_ET_TESTS.md) | Définition de terminé, stratégie, catalogue des tests |
| [MATRICE_TRACABILITE](./cahier-des-charges/MATRICE_TRACABILITE.md) | FR/NFR/BR → AC → TC (générée) |
| [ECARTS_ET_DECISIONS_OUVERTES](./cahier-des-charges/ECARTS_ET_DECISIONS_OUVERTES.md) | Contradictions, hypothèses, recommandations, décisions |

**Mode d'emploi pour un développeur ou un agent IA**
1. Lire ce fichier, puis [ECARTS_ET_DECISIONS_OUVERTES](./cahier-des-charges/ECARTS_ET_DECISIONS_OUVERTES.md) : ne pas implémenter une zone dont la décision est ouverte et bloquante pour la phase en cours.
2. Les ESR P0 sont intégrées à DATABASE_SCHEMA v1.1 (ADR-023) ; avant chaque phase, vérifier que les CAM de la phase figurent dans API_SPECIFICATION.
3. Pour chaque fonctionnalité : lire l'annexe module, implémenter les FR de la priorité visée, appliquer les BR citées **côté serveur**, écrire les TC correspondants (même numéro que l'AC), puis vérifier la définition de « terminé ».
4. Après toute modification d'une annexe : `python3 docs/cahier-des-charges/outils/build_matrix.py docs` pour régénérer la matrice et contrôler les identifiants.
5. Ne pas commencer le développement d'une fonctionnalité P1/P2 avant la livraison complète des P0 de sa phase.
