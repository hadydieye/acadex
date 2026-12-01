# M04 — Assistant IA hybride à budget nul (`ai-assistant`)

> Annexe du [Cahier des charges](../CAHIER_DES_CHARGES.md). Préfixe : `AI`. Références : [AI_ARCHITECTURE.md](../AI_ARCHITECTURE.md), [PRD Module 4](../PRD.md), [API_SPECIFICATION §2.3](../API_SPECIFICATION.md), [DATABASE_SCHEMA §3.14](../DATABASE_SCHEMA.md).

---

## 1. Objectifs, utilité et limites assumées

L'assistant aide l'étudiant à **comprendre, s'exercer, réviser et synthétiser à partir de ses propres supports**. Budget obligatoire : **0 $**.

Ce que l'assistant **fait** :
1. Recherche localement (PostgreSQL FTS) les passages pertinents des documents et notes de l'étudiant.
2. Construit un prompt contextualisé, numérotant les extraits sources, selon l'un des 4 modes.
3. Permet de copier ce prompt et d'ouvrir ChatGPT ou Gemini dans un nouvel onglet ; l'étudiant colle la réponse obtenue dans ACADEX.
4. Analyse la réponse importée : sépare *sources personnelles* et *compléments généraux*, vérifie les citations, détecte les flashcards et questions.
5. Propose, sans aucun appel externe, un **mode Extraits** qui affiche directement les passages pertinents classés et cités.

Ce que l'assistant **ne fait pas** (BR-055) : il n'accède à aucune conversation ChatGPT/Gemini, ne lit pas le contenu d'un autre onglet, n'automatise pas de navigateur et ne prétend pas avoir obtenu une réponse qu'il n'a pas reçue. Il ne génère pas lui-même de texte pédagogique sans LLM : en mode pont manuel, toute « réponse » provient de ce que l'étudiant a collé.

## 2. Écran (SCR-AI-01 `/assistant`)

| Zone | Contenu |
| :--- | :--- |
| Panneau gauche (desktop) / tiroir (mobile) | Historique des conversations (titre, mode, matière, date), recherche par titre, « Nouvelle conversation » |
| En-tête de conversation | Sélecteur de **mode** (Professeur, Exercices, Révision, Résumé), sélecteur de **contexte** (Matière › Chapitre, ou document précis + plage de pages pour Résumé), indicateur de canal (Pont manuel / API gratuite — P1) |
| Fil | Messages : question de l'étudiant, carte « Prompt préparé », carte « Réponse importée » rendue en Markdown sécurisé avec sections colorées et pastilles de citation |
| Composeur | Zone de question (≤ 2 000 caractères), bouton « Préparer le prompt », bouton secondaire « Voir les extraits » (mode Extraits) |
| Carte « Prompt préparé » | Aperçu repliable, compteur « N caractères ≈ M tokens » (tokens estimés = caractères / 4), liste des extraits inclus (cochables pour retirer un extrait), boutons **Copier le prompt**, **Ouvrir ChatGPT**, **Ouvrir Gemini**, puis zone **Coller la réponse** + bouton **Importer** |
| Carte « Réponse importée » | Sections « Selon vos documents » (bordure champagne) et « Compléments hors-support » (bordure information), citations vérifiées (pastille succès cliquable → aperçu document à la page) et non vérifiées (pastille avertissement), actions **Créer des flashcards**, **Créer un quiz**, **Copier**, **Supprimer** |

## 3. Les quatre modes

| | Professeur (`professor`) | Exercices (`exercises`) | Révision (`revision`) | Résumé (`summary`) |
| :--- | :--- | :--- | :--- | :--- |
| **Objectif** | Expliquer une notion du cours, pas à pas, au niveau L1 IA | Fournir un entraînement gradué calé sur le chapitre | Tester le rappel actif et débusquer les confusions | Condenser un chapitre ou un document en fiche |
| **Entrée attendue** | Question ou notion (requis) | Notion ciblée (optionnelle), difficulté 1–3 | Optionnelle | Chapitre ou document + plage de pages |
| **Données contextuelles** | Profil (niveau, filière), titre matière/chapitre, maîtrise du chapitre | idem + types de questions souhaités | idem + titres des questions échouées lors des 3 dernières tentatives (ESR-02) | idem |
| **Documents consultés** | Top-K extraits FTS (K = 8) sur la question, chapitre puis matière (BR-051) | Top-K extraits sur la notion ; à défaut, premières pages des documents `cours_magistral` du chapitre | Notes du chapitre en priorité (blocs Définition/Théorème), puis extraits documents | Texte de la plage de pages du document choisi, ou notes + extraits du chapitre |
| **Instructions spécifiques** | Citer [Sn] ; expliquer intuitivement puis formellement ; un exemple résolu ; un point de vigilance examen | 3 exercices (application, approfondissement, synthèse) ; indices séparés ; corrigé détaillé ; bloc `:::qcm` pour au moins 3 questions fermées | 5 questions de rappel actif ; 3 pièges classiques ; formules/définitions à retenir ; blocs `:::flashcard` | Plan ; définitions et théorèmes sourcés ; tableau récapitulatif ; blocs `:::flashcard` pour les définitions |
| **Structure de réponse imposée** | `### Ce que dit votre cours` · `### Explication pas à pas` · `### Exemple résolu` · `### Point de vigilance examen` · `### Compléments hors-support (Connaissances générales)` | `### Exercices` · `### Indices` · `### Corrigés` · `### Compléments hors-support (Connaissances générales)` | `### Questions de rappel` · `### Pièges fréquents` · `### À retenir` · `### Compléments hors-support (Connaissances générales)` | `### Plan` · `### Définitions et théorèmes` · `### Tableau récapitulatif` · `### Compléments hors-support (Connaissances générales)` |
| **Actions disponibles** | Copier, Créer des flashcards (si blocs détectés) | Créer un quiz, Créer des flashcards | Créer des flashcards, Créer un quiz | Enregistrer comme note du chapitre (P1), Créer des flashcards |
| **Limites** | Ne remplace pas le cours ; une notion absente des documents est marquée hors-support | Les corrigés peuvent être faux : l'étudiant doit vérifier ; les exercices ouverts importés sont auto-corrigés par barème (M07) | Dépend de la qualité des notes | Plage limitée par le budget de contexte (multi-parties en P1) |

## 4. Gabarit de prompt (déterministe)

```text
[RÔLE]  Tu es un professeur universitaire qui accompagne un étudiant de {program} ({university}).
        Réponds en français, avec rigueur et pédagogie.
[MODE]  {consignes du mode}
[RÈGLES DE SOURCES]
  - Base ta réponse en priorité sur les EXTRAITS numérotés ci-dessous et cite-les sous la forme [S1], [S2]…
  - Toute information absente des extraits doit figurer uniquement dans la section
    « ### Compléments hors-support (Connaissances générales) ».
  - N'invente pas de numéro d'extrait.
[FORMAT]  {structure imposée du mode} {+ syntaxe des blocs :::flashcard / :::qcm si applicable}
[CONTEXTE]  Matière : {subject} — Chapitre : {chapter}
[EXTRAITS]
  [S1] « {excerpt} » — {document_title}, p. {page}
  [S2] …
[QUESTION]  {userQuery}
```

Budget : la somme des extraits ≤ 6 000 caractères (BR-052) ; un extrait est inclus entier ou exclu ; un extrait individuel est tronqué à la dernière fin de phrase avant 1 200 caractères.

### Syntaxe des blocs structurés reconnus par le parseur

```text
:::flashcard
Recto: Qu'est-ce qu'une matrice inversible ?
Verso: Une matrice carrée A telle qu'il existe B avec AB = BA = I. [S2]
:::

:::qcm
Question: Quel est le déterminant de la matrice identité d'ordre 3 ?
A) 0
B) 1
C) 3
Réponse: B
Explication: det(I) = 1 quel que soit l'ordre. [S1]
:::
```
`Réponse:` accepte une lettre (choix unique), plusieurs lettres séparées par des virgules (choix multiples), `Vrai`/`Faux`, ou une valeur courte (réponse courte).

## 5. Exigences fonctionnelles

| ID | Exigence | Priorité | Réf. existante |
| :--- | :--- | :--- | :--- |
| FR-AI-001 | Proposer les 4 modes avec leurs consignes et structures imposées (§3, §4). | P0 | PRD FR-AI-01 |
| FR-AI-002 | Rechercher les extraits par FTS sur les documents `ready` et les notes, d'abord dans le chapitre, puis la matière si moins de 3 extraits, avec `{documentId|noteId, title, page, excerpt}`. | P0 | PRD FR-AI-02, AI_ARCHITECTURE §4 |
| FR-AI-003 | Construire le prompt selon le gabarit §4 en respectant le budget de 6 000 caractères sans couper un extrait. | P0 | PRD FR-AI-04, BR-052 |
| FR-AI-004 | Afficher le prompt, sa taille (caractères, tokens estimés) et la liste des extraits ; permettre d'exclure un extrait avant copie. | P0 | PRD FR-AI-04 |
| FR-AI-005 | Copier le prompt dans le presse-papiers en un clic ; en cas d'indisponibilité de l'API Presse-papiers, sélectionner le texte et afficher « Copiez avec Ctrl/⌘+C ». | P0 | PRD FR-AI-04 |
| FR-AI-006 | Ouvrir ChatGPT (`https://chatgpt.com/`) ou Gemini (`https://gemini.google.com/`) dans un nouvel onglet (`rel="noopener noreferrer"`), sans transmettre de donnée par l'URL. | P0 | AI_ARCHITECTURE §2 |
| FR-AI-007 | Importer une réponse collée (1 à 100 000 caractères) avec choix de la source (ChatGPT / Gemini) et l'enregistrer dans `ai_conversations`/`ai_responses` avec le prompt généré. | P0 | PRD FR-AI-05 |
| FR-AI-008 | Séparer à l'affichage et à l'enregistrement les sections « Selon vos documents » et « Compléments hors-support » ; si la section hors-support est absente, `has_general_knowledge_section = false` ; si la structure est absente, marquer la réponse « non structurée » (BR-053). | P0 | PRD FR-AI-03 |
| FR-AI-009 | Résoudre les citations `[Sn]` vers le document/la page de l'extrait n°n du prompt (citation **vérifiée**) ; toute autre référence (numéro inexistant, titre libre) est marquée **non vérifiée** (BR-054). | P0 | PRD FR-AI-03 |
| FR-AI-010 | Mode Extraits (sans LLM) : afficher les extraits classés avec citations et les enregistrer comme réponse `local_fts_extract`. | P0 | DATABASE_SCHEMA `response_source` |
| FR-AI-011 | Détecter les blocs `:::flashcard` et `:::qcm` et proposer leur conversion, avec écran d'aperçu éditable avant enregistrement (BR-057). | P0 | PRD FR-AI-05, API `convertAIResponseToStudyItems` |
| FR-AI-012 | Enregistrer une réponse du mode Résumé comme note du chapitre (Markdown converti en Tiptap). | P1 | — |
| FR-AI-013 | Lister, rouvrir, renommer et supprimer les conversations ; filtrer par matière et mode. | P0 | — |
| FR-AI-014 | Afficher, au premier usage du pont manuel, un avertissement : les extraits copiés seront transmis par l'utilisateur à un service tiers soumis à ses propres conditions. | P0 | DATABASE_SCHEMA §4.3 |
| FR-AI-015 | Connecteur API gratuite optionnel (Gemini Free Tier / Groq Free Tier) : appel serveur, plafond local par jour, timeout 15 s, bascule automatique vers le pont manuel sur 429/timeout/erreur avec le prompt déjà prêt. | P1 | PRD FR-AI-06, OPEN-002 — ESR-06 |
| FR-AI-016 | Mode Résumé multi-parties : découper un contenu dépassant le budget en prompts successifs par plages de pages, puis un prompt de fusion. | P1 | — (recommandation) |

## 6. Données et contrats

- Tables : `ai_conversations`, `ai_responses` (existantes) ; `ai_quota_usage` (citée par TRD §2.4, **absente** du schéma — ESR-06, P1).
- `citations_json` : `[{ "ref": "S2", "documentId": "…", "noteId": null, "title": "…", "page": 4, "excerpt": "…", "verified": true }]` (ajout des clés `ref`, `noteId`, `verified` — compatibles JSONB, à documenter dans DATABASE_SCHEMA).
- Les extraits fournis au prompt doivent être conservés avec la réponse pour vérifier les citations après coup : ajout de `ai_responses.context_excerpts_json` **ou** reconstruction depuis `generated_prompt` (ECART-12, décision ouverte).
- Server Actions : `buildContextualPrompt`, `importExternalAIResponse`, `convertAIResponseToStudyItems` (existantes) ; `generateViaFreeTierAPI` (P1). **Manquantes** : `listConversations`, `renameConversation`, `deleteConversation`, `getContextExcerpts` (mode Extraits) — CAM-05.
- Règles : BR-050 à BR-058.

## 7. États de l'interface

| État | Rendu |
| :--- | :--- |
| Aucune conversation | « Choisissez un mode et un chapitre, puis posez votre question. » + 4 cartes de mode avec exemple |
| Aucun extrait trouvé | Bandeau avertissement : « Aucun passage de vos documents ne correspond. La réponse reposera uniquement sur des connaissances générales. » (le prompt reste préparable) |
| Préparation | Bouton en `pending` ; ≤ 2 s attendu (NFR-PERF-011) |
| Prompt copié | Toast « Prompt copié — collez-le dans ChatGPT ou Gemini » ; la zone « Coller la réponse » reçoit le focus |
| Import en cours | Bouton `pending` |
| Réponse non structurée | Bandeau avertissement + tout le contenu affiché dans une seule section « Non vérifié » |
| Quota API gratuit épuisé (P1) | Bandeau information « Quota gratuit du jour atteint — passage au pont manuel » + carte prompt prête |

## 8. Erreurs

| Code | Cas | Comportement |
| :--- | :--- | :--- |
| `EMPTY_QUERY` | Question vide en Professeur | Champ en erreur |
| `NO_CONTEXT_SELECTED` | Aucun chapitre/matière/document choisi | Invitation à choisir un contexte |
| `CLIPBOARD_UNAVAILABLE` | API presse-papiers refusée | Repli sélection manuelle (FR-AI-005) |
| `EMPTY_RESPONSE` / `RESPONSE_TOO_LARGE` | Collage vide ou > 100 000 car. | Refus avec message |
| `UNSAFE_CONTENT` | HTML/script dans la réponse collée | Contenu assaini (aucun HTML exécuté), import autorisé |
| `PARSE_WARNING` | Bloc `:::qcm` mal formé | Bloc ignoré pour la conversion, signalé dans l'aperçu (« 1 question n'a pas pu être lue ») |
| `QUOTA_EXCEEDED` (P1) | Plafond local ou 429 fournisseur | Bascule pont manuel (BR-056) |
| `PROVIDER_TIMEOUT` / `PROVIDER_ERROR` / `INVALID_API_KEY` (P1) | Erreurs fournisseur | Bascule pont manuel + message ; clé invalide signalée dans Paramètres |

## 9. Critères d'acceptation

| AC | FR | Étant donné | Quand | Alors | TC | Niveau |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| AC-AI-001 | FR-AI-001 | le mode Exercices | il prépare un prompt | le prompt contient la structure « ### Exercices / ### Indices / ### Corrigés / ### Compléments hors-support » et la syntaxe `:::qcm` | TC-AI-001 | U |
| AC-AI-002 | FR-AI-002 | un chapitre avec 2 extraits pertinents et sa matière avec 5 | il prépare un prompt | les 2 extraits du chapitre sont en tête, complétés par des extraits de la matière | TC-AI-002 | I |
| AC-AI-003 | FR-AI-002 | un document `processing` contenant le terme | il prépare un prompt | aucun extrait de ce document n'est inclus | TC-AI-003 | I |
| AC-AI-004 | FR-AI-003 | 10 extraits de 900 caractères | il prépare un prompt | la somme des extraits ≤ 6 000 caractères et aucun extrait n'est coupé | TC-AI-004 | U |
| AC-AI-005 | FR-AI-004 | un prompt préparé avec 5 extraits | il décoche l'extrait S3 | le prompt est régénéré sans S3, renumérotation S1–S4, compteur mis à jour | TC-AI-005 | E2E |
| AC-AI-006 | FR-AI-005 | l'API presse-papiers bloquée | il clique « Copier le prompt » | le texte est sélectionné et l'instruction Ctrl/⌘+C s'affiche | TC-AI-006 | E2E |
| AC-AI-007 | FR-AI-006 | un prompt préparé | il clique « Ouvrir ChatGPT » | un nouvel onglet s'ouvre sur `https://chatgpt.com/` sans paramètre de requête | TC-AI-007 | E2E |
| AC-AI-008 | FR-AI-007 | une réponse Markdown collée | il clique « Importer » | une ligne `ai_responses` est créée avec `response_source = chatgpt_manual_import`, la question et le prompt | TC-AI-008 | I |
| AC-AI-009 | FR-AI-008 | une réponse contenant la section « ### Compléments hors-support (Connaissances générales) » | elle est importée | le contenu est affiché dans deux sections distinctes et `has_general_knowledge_section = true` | TC-AI-009 | U |
| AC-AI-010 | FR-AI-008 | une réponse sans aucun titre de section | elle est importée | la réponse est marquée « non structurée » et affichée comme non vérifiée | TC-AI-010 | U |
| AC-AI-011 | FR-AI-009 | un prompt avec S1 = « Cours1.pdf p. 4 » et une réponse citant [S1] et [S9] | elle est importée | [S1] est vérifiée et ouvre Cours1.pdf p. 4 ; [S9] est non vérifiée | TC-AI-011 | U |
| AC-AI-012 | FR-AI-010 | aucun LLM utilisé | il clique « Voir les extraits » | les extraits classés s'affichent avec titres et pages, et peuvent être enregistrés (`local_fts_extract`) | TC-AI-012 | E2E |
| AC-AI-013 | FR-AI-011 | une réponse contenant 3 blocs `:::flashcard` et 1 `:::qcm` mal formé | il clique « Créer des flashcards » | l'aperçu montre 3 cartes éditables ; après validation, 3 flashcards `origin = ai_imported` existent dans le chapitre | TC-AI-013 | E2E |
| AC-AI-014 | FR-AI-011 | la même réponse | il clique « Créer un quiz » | l'aperçu signale « 1 question n'a pas pu être lue » et aucun quiz vide n'est créé | TC-AI-014 | U |
| AC-AI-015 | FR-AI-012 | une réponse du mode Résumé | il clique « Enregistrer comme note » | une note du chapitre est créée avec les titres et listes de la réponse | TC-AI-015 | I |
| AC-AI-016 | FR-AI-013 | 3 conversations | il supprime l'une d'elles | elle et ses réponses disparaissent ; les flashcards déjà créées à partir d'elle sont conservées | TC-AI-016 | I |
| AC-AI-017 | FR-AI-014 | premier usage du pont manuel | il clique « Copier le prompt » | l'avertissement de transmission à un tiers s'affiche une fois et doit être acquitté | TC-AI-017 | E2E |
| AC-AI-018 | FR-AI-015 | une clé Gemini gratuite et un plafond local de 20 requêtes atteint | il demande une réponse via l'API | aucun appel réseau n'est émis, `QUOTA_EXCEEDED` est retourné avec le prompt prêt à copier | TC-AI-018 | U |
| AC-AI-019 | FR-AI-015 | le fournisseur répond 429 | il demande une réponse via l'API | la bascule vers le pont manuel s'affiche sans perte de la question | TC-AI-019 | I |
| AC-AI-020 | FR-AI-016 | un document de 40 pages dépassant le budget | il lance un Résumé | ACADEX propose N prompts par plages de pages puis un prompt de fusion | TC-AI-020 | U |
| AC-AI-021 | FR-AI-007 | aucune clé API configurée | il utilise les 4 modes de bout en bout | aucune requête n'est émise vers un domaine d'API LLM (vérifié par interception réseau) | TC-AI-021 | E2E |

## 10. Dépendances
M03 (extraits, pages), M02 (notes, chapitres), M07 (conversion en quiz/flashcards), M06 (maîtrise pour le contexte Révision), M09 (configuration du canal, P1).
