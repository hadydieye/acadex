# ACADEX — Documentation Technique de Référence

Bienvenue dans le dossier technique officiel d'**ACADEX**, un espace de travail académique personnel, privé et intelligent conçu comme un **Modular Monolith** moderne sous TypeScript.

Ce dépôt documentaire constitue la **source de vérité unique** destinée aux ingénieurs logiciels et aux agents de développement IA (Claude Code, OpenCode, Cursor, etc.) pour implémenter l'intégralité du produit sans ambiguïté architecturale ni dérive technologique.

---

## Contexte & Périmètre du Projet

- **Produit** : ACADEX (Application Web Progressive — PWA)
- **Cible MVP** : Mono-utilisateur strict (propriétaire unique)
- **Contexte académique initial** : Université Gamal Abdel Nasser de Conakry (**UGANC**) — Licence 1 — Parcours *Intelligence Artificielle et Analyse Prédictive*
- **Langue principale** : Français (interface, données métier, prompts et documentation)
- **Contrainte budgétaire IA** : **0 $** (architecture hybride déterministe + pont manuel/quota gratuit vers ChatGPT/Gemini)

---

## Index de la Documentation (`docs/`)

| Document | Périmètre & Contenu | Public cible |
| :--- | :--- | :--- |
| [PROJECT_OVERVIEW.md](./PROJECT_OVERVIEW.md) | Vision produit, objectifs stratégiques, périmètre MVP et hors-périmètre | Product, Tech Lead, Agents IA |
| [CAHIER_DES_CHARGES.md](./CAHIER_DES_CHARGES.md) | Cahier des charges opérationnel : exigences FR/NFR/BR identifiées, parcours, critères d'acceptation, tests, traçabilité, écarts et décisions ouvertes (annexes dans `cahier-des-charges/`) | Tous, Testeurs, Agents IA |
| [PRD.md](./PRD.md) | Spécifications fonctionnelles détaillées des 9 modules métier et règles de gestion | Product, Frontend, Backend |
| [TRD.md](./TRD.md) | Spécifications techniques, contraintes d'exécution, compatibilité et exigences non-fonctionnelles | Architectes, Full-Stack |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Architecture Modular Monolith, découpage des modules, flux de données, files PGMQ et tâches planifiées | Software Architects, Agents IA |
| [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) | Modèle relationnel PostgreSQL complet, tables, contraintes, index, politiques de suppression et schémas Drizzle | Backend, Data, Agents IA |
| [API_SPECIFICATION.md](./API_SPECIFICATION.md) | Contrats d'interface (Server Actions, Route Handlers REST, Webhooks internes) et validation Zod | Frontend, Backend |
| [AI_ARCHITECTURE.md](./AI_ARCHITECTURE.md) | Architecture IA hybride à budget nul, modes (Professeur, Exercices, Révision, Résumé), citations et gestion des quotas | IA, Backend, Frontend |
| [DOCUMENT_PROCESSING.md](./DOCUMENT_PROCESSING.md) | Pipeline d'ingestion documentaire (PDF, DOCX, PPTX, TXT, Images/OCR), worker Python externe et indexation FTS | Backend, Python Worker |
| [SECURITY.md](./SECURITY.md) | Authentification mono-utilisateur, RLS PostgreSQL, protection Storage, en-têtes HTTP, RGPD/export & suppression | Sécurité, DevOps, Backend |
| [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) | Système visuel *Obsidian Champagne*, palettes Dark/Light, typographie, glassmorphism et règles UI shadcn/ui | Frontend, UI/UX |
| [DEVOPS.md](./DEVOPS.md) | Workflow Git, Conventional Commits, CI/CD GitHub Actions, déploiement Vercel/Worker et sauvegardes/restauration | DevOps, Tech Lead |
| [TESTING_STRATEGY.md](./TESTING_STRATEGY.md) | Stratégie de tests unitaires (Vitest), d'intégration et E2E (Playwright) avec seuils de qualité | QA, Full-Stack, Agents IA |
| [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md) | Roadmap d'implémentation incrémentale en 6 phases avec dépendances, livrables et critères d'acceptation | Tech Lead, Agents IA |
| [DECISIONS.md](./DECISIONS.md) | Registre des décisions d'architecture (ADR), choix déduits et points ouverts nécessitant validation | Tous les intervenants |
| [ENVIRONMENT_VARIABLES.md](./ENVIRONMENT_VARIABLES.md) | Catalogue exhaustif des variables d'environnement, secrets, portées et modèle `.env.example` | DevOps, Full-Stack |
| [AUDIT_REPORT.md](./AUDIT_REPORT.md) | Audit documentaire du 01/12/2026 : incohérences, risques, dépendances, points bloquants et proposition de structure du dépôt | Tech Lead, Agents IA |

---

## Règles d'Or pour les Agents d'Implémentation

0. **Préséance documentaire (ADR-012)** : en cas de contradiction, l'ordre est : [DECISIONS.md](./DECISIONS.md) > [CAHIER_DES_CHARGES.md](./CAHIER_DES_CHARGES.md) et ses annexes > documents techniques > [PRD.md](./PRD.md) et [PROJECT_OVERVIEW.md](./PROJECT_OVERVIEW.md).
1. **Respect strict de la stack** : Aucune bibliothèque non listée dans [TRD.md](./TRD.md) ou dans [DECISIONS.md §4](./DECISIONS.md) ne doit être ajoutée sans inscription préalable dans [DECISIONS.md](./DECISIONS.md). Les versions majeures sont figées (ADR-015).
2. **Séparation des couches** : Les composants React (`src/app` et `src/components`) ne requêtent jamais directement PostgreSQL ou Drizzle ; ils passent exclusivement par les *Server Actions*, *Route Handlers* ou hooks *TanStack Query*.
3. **Sécurité par défaut** : Toute mutation serveur valide ses entrées avec **Zod**, appelle `requireOwnerSession()` (ou `requireSystemContext()` pour le cron et le worker) et filtre chaque requête Drizzle par `user_id` ; RLS protège les accès directs (ADR-014).
4. **Résilience IA & Automatisations** : L'application doit fonctionner à 100 % sans connexion à une API LLM payante. Les automatisations critiques reposent sur des règles déterministes PostgreSQL/TypeScript.
