# Parcours utilisateurs (P01 – P15)

> Annexe du [Cahier des charges](../CAHIER_DES_CHARGES.md). Chaque parcours est décrit de bout en bout et relié aux exigences (FR) et aux tests E2E qui le vérifient. Acteur unique : le **propriétaire** (étudiant L1 IA & Analyse Prédictive, UGANC).

---

## P01 — Première ouverture d'ACADEX

| Élément | Description |
| :--- | :--- |
| Point de départ | Le propriétaire ouvre l'URL de production pour la première fois ; son compte a été provisionné par `scripts/seed-owner.ts` (e-mail + mot de passe initial transmis hors application). |
| Étapes | 1. Le middleware ne trouve pas de session → redirection `/login`. 2. Écran de connexion (P02). 3. Après connexion, aucune année n'existe → le Dashboard affiche l'écran d'accueil « Bienvenue sur ACADEX » avec 3 étapes : *Votre profil*, *Votre année et semestre*, *Vos matières*. 4. Bouton « Commencer la configuration » → P03. |
| Interactions | Clic sur « Commencer », ou « Plus tard » (l'écran d'accueil reste affiché tant qu'aucune année n'existe). |
| Résultat attendu | L'utilisateur comprend en un écran ce qu'il doit configurer ; aucune donnée fictive n'est créée. |
| Cas alternatifs | Sur mobile, le navigateur propose l'installation PWA (P1) ; l'utilisateur peut ignorer. |
| Erreurs | Compte non provisionné → impossible de se connecter (message générique) ; procédure d'administration décrite dans DEVOPS. |
| Exigences / tests | FR-AUTH-002, FR-DASH-005 (état vide) · TC-AUTH-003, TC-DASH-016 |

## P02 — Authentification

| Élément | Description |
| :--- | :--- |
| Point de départ | Page `/login` (directe ou après redirection avec `next`). |
| Étapes | 1. Saisie e-mail et mot de passe. 2. « Se connecter ». 3. Session créée (cookies HttpOnly). 4. Redirection vers `next` interne ou `/`. |
| Résultat attendu | Accès à l'espace ; la session est rafraîchie silencieusement lors des visites suivantes. |
| Cas alternatifs | Mot de passe oublié : SCR-AUTH-02 → e-mail → lien → SCR-AUTH-03 → nouveau mot de passe → connexion. Déconnexion depuis le menu profil. |
| Erreurs | Identifiants faux (message générique) ; trop de tentatives ; lien de réinitialisation expiré (« Ce lien a expiré, demandez-en un nouveau ») ; compte non propriétaire → 403. |
| Exigences / tests | FR-AUTH-001 à 005 · TC-AUTH-001, 003, 005, 006, 007 |

```mermaid
flowchart TD
    A[Visite d'une page protégée] --> B{Session valide ?}
    B -- Non --> C[/login?next=page/]
    C --> D[Saisie identifiants]
    D --> E{Supabase Auth OK ?}
    E -- Non --> F[« Identifiants incorrects »] --> D
    E -- Oui --> G{user.id = OWNER_USER_ID ?}
    G -- Non --> H[Écran 403 + Se déconnecter]
    G -- Oui --> I[Redirection vers next interne ou /]
    B -- Oui --> G
```

## P03 — Configuration initiale de l'environnement académique

| Élément | Description |
| :--- | :--- |
| Point de départ | Écran d'accueil (P01) ou `/academics` sans année. |
| Étapes | Assistant en 3 étapes avec indicateur de progression : **1. Profil** — nom, université (pré-rempli UGANC), formation (pré-remplie), fuseau (`Africa/Conakry`). **2. Année et semestre** — libellé (suggestion « 2026-2027 »), dates, puis Semestre 1 et ses dates ; tous deux marqués courants. **3. Matières** — ajout rapide en liste (nom, code, crédits, couleur), au moins une. Écran final : « Configuration terminée » avec 3 suggestions : saisir l'emploi du temps type, importer un premier document, créer les chapitres. |
| Résultat attendu | Une année courante, un semestre courant, ≥ 1 matière ; le Dashboard affiche ses indicateurs (à 0). |
| Cas alternatifs | Quitter l'assistant à l'étape 2 : les données déjà validées sont conservées, l'assistant reprend à l'étape suivante. |
| Erreurs | Dates incohérentes (BR-014) ; doublon de nom de matière (BR-016). |
| Exigences / tests | FR-SET-001, FR-ACAD-001 à 004 · TC-ACAD-001, TC-ACAD-004, TC-ACAD-005 |

```mermaid
flowchart LR
    S[Accueil] --> P1[Étape 1 : Profil] --> P2[Étape 2 : Année + Semestre courants] --> P3[Étape 3 : Matières] --> F[Terminé : suggestions]
    F --> T[Emploi du temps type]
    F --> D[Importer un document]
    F --> C[Créer des chapitres]
```

## P04 — Création d'une année universitaire

| Élément | Description |
| :--- | :--- |
| Point de départ | `/academics/years`, bouton « Nouvelle année ». |
| Étapes | 1. Modale : libellé, début, fin, case « Définir comme année courante ». 2. Enregistrer. 3. L'année apparaît dans la liste ; si courante, l'ancienne perd ce statut (même transaction). |
| Résultat attendu | Année créée ; sélecteur d'année mis à jour. |
| Cas alternatifs | Création d'une année future non courante (préparation de la L2). |
| Erreurs | Libellé dupliqué ; fin ≤ début ; durée > 18 mois. |
| Exigences / tests | FR-ACAD-001, FR-ACAD-003 · TC-ACAD-001, 002, 004 |

## P05 — Création d'un semestre et de matières

| Élément | Description |
| :--- | :--- |
| Point de départ | Détail de l'année, « Ajouter un semestre » ; puis `/academics`, « Nouvelle matière ». |
| Étapes | 1. Semestre : nom, ordre, dates, courant ou non. 2. Matière : nom, code UE/ECUE, enseignant, crédits, couleur (palette), objectif de maîtrise (80 % par défaut). 3. La carte de la matière apparaît dans la grille du semestre. |
| Résultat attendu | Semestre et matières visibles, sélectionnables dans tous les formulaires (documents, tâches, créneaux). |
| Cas alternatifs | Création d'une matière depuis le formulaire d'un créneau d'emploi du temps (lien « + Nouvelle matière »). |
| Erreurs | Dates du semestre hors année ; doublon de matière ; couleur hors palette. |
| Exigences / tests | FR-ACAD-002, FR-ACAD-004 · TC-ACAD-003, TC-ACAD-005 |

## P06 — Création de chapitres et de leçons

| Élément | Description |
| :--- | :--- |
| Point de départ | Détail d'une matière (SCR-ACAD-03). |
| Étapes | 1. « Ajouter un chapitre » : titre, description, difficulté, date cible. 2. Réordonner par glisser-déposer. 3. Ouvrir le chapitre, « Ajouter une leçon » : titre, type (CM/TD/TP/Travail perso), date. 4. Ouvrir la leçon : prendre des notes dans l'éditeur (bloc Définition via `/`). 5. Marquer la leçon comme lue. |
| Résultat attendu | Chapitre « En cours » puis « Lu » quand toutes ses leçons sont lues ; maîtrise plafonnée à 40 % ; une proposition de flashcards (AUTO-R07) apparaît au passage suivant du moteur. |
| Cas alternatifs | Ajout de leçons en série (le formulaire reste ouvert, « Enregistrer et ajouter une autre »). |
| Erreurs | Titre dupliqué ; sauvegarde de note en échec (brouillon local, FR-ACAD-014). |
| Exigences / tests | FR-ACAD-005 à 010, FR-PROG-003, FR-AUTO-007 · TC-ACAD-006, 007, 010, 012 ; TC-AUTO-010 |

## P07 — Importation d'un support pédagogique

| Élément | Description |
| :--- | :--- |
| Point de départ | Dashboard (« Importer un document »), `/documents`, ou page d'un chapitre. |
| Étapes | 1. Choix des fichiers (glisser-déposer / sélecteur / caméra). 2. Contrôles format, taille, quota, doublon. 3. Téléversement avec progression. 4. Statut « En file » puis « Extraction… ». 5. Statut « Prêt » + notification. 6. Bandeau de suggestion de classement → Valider ou Modifier. |
| Résultat attendu | Document classé, texte consultable dans l'onglet « Texte extrait », trouvable par la recherche et utilisable par l'assistant. |
| Cas alternatifs | Import depuis un chapitre (rattachement a priori) ; worker en veille → « En attente du service de traitement » puis reprise automatique (≤ 2 min). |
| Erreurs | Format non pris en charge, fichier > 50 Mo, quota, doublon, fichier corrompu, PDF protégé, OCR partiel, échec d'extraction (Relancer) — voir M03 §6. |
| Exigences / tests | FR-DOC-001 à 008, 019 · TC-DOC-001, 002, 005, 007, 011, 012, 025, 026 (E2E-03 de TESTING_STRATEGY) |

```mermaid
sequenceDiagram
    actor E as Étudiant
    participant UI as ACADEX (navigateur)
    participant API as Next.js
    participant ST as Storage
    participant W as Worker Python
    E->>UI: Dépose cours.pdf
    UI->>UI: Contrôles format/taille/quota + SHA-256
    UI->>API: requestDocumentUpload(meta, hash)
    API-->>UI: URL signée (ou alerte doublon)
    UI->>ST: PUT fichier (progression)
    UI->>API: confirmDocumentUpload
    API->>W: réveil + message PGMQ
    W->>ST: télécharge
    W->>API: texte, pages, type, suggestion
    API-->>UI: statut ready (sondage 3 s) + notification
    E->>UI: Valider la suggestion
    UI->>API: confirmDocumentClassification
```

## P08 — Classement et recherche d'un document

| Élément | Description |
| :--- | :--- |
| Point de départ | `/documents` filtre « Non classés », ou palette de recherche. |
| Étapes | **Classement** : 1. Ouvrir un document non classé. 2. Choisir matière, chapitre, leçon (optionnelle), type. 3. Enregistrer → le document quitte « Non classés ». **Recherche** : 1. `Ctrl/⌘+K`, taper « valeurs propres ». 2. Résultats groupés avec extraits surlignés et page. 3. Ouvrir un résultat document → aperçu à la page indiquée. |
| Résultat attendu | Le document est au bon endroit ; un terme est retrouvé avec sa page en moins d'une seconde perçue. |
| Cas alternatifs | Classement groupé (P1) ; recherche sans accent. |
| Erreurs | Chapitre incohérent avec la matière (BR-037) ; aucun résultat (message et conseil). |
| Exigences / tests | FR-DOC-009, FR-DOC-011, FR-SRCH-001 à 003 · TC-DOC-013, 014, 016 ; TC-SRCH-001, 002, 003 |

## P09 — Utilisation du mode Professeur

| Élément | Description |
| :--- | :--- |
| Point de départ | Page d'un chapitre (« Demander à l'assistant ») ou `/assistant`. |
| Étapes | 1. Mode Professeur, contexte *Algèbre linéaire › Matrices*. 2. Question « Pourquoi une matrice non inversible a-t-elle un déterminant nul ? ». 3. « Préparer le prompt » → carte avec extraits [S1]–[S5] et taille. 4. (1er usage) acquitter l'avertissement de transmission. 5. « Copier le prompt » puis « Ouvrir ChatGPT ». 6. Coller le prompt dans ChatGPT, copier la réponse. 7. Revenir, coller dans « Coller la réponse », source ChatGPT, « Importer ». 8. Lecture : section « Selon vos documents » avec citations vérifiées cliquables, section « Compléments hors-support ». 9. Optionnel : « Créer des flashcards ». |
| Résultat attendu | Réponse enregistrée dans l'historique, sources distinguées, citations vérifiables ; 0 $ dépensé. |
| Cas alternatifs | « Voir les extraits » sans LLM ; Gemini au lieu de ChatGPT ; API gratuite (P1) avec bascule sur quota. |
| Erreurs | Aucun extrait trouvé (avertissement) ; presse-papiers indisponible ; réponse non structurée ; citation [S9] inexistante (non vérifiée). |
| Exigences / tests | FR-AI-001 à 011, FR-AI-014 · TC-AI-002, 004, 006, 007, 008, 009, 011, 012, 017, 021 (E2E-04) |

```mermaid
flowchart TD
    Q[Question + mode + chapitre] --> FTS[Recherche FTS locale]
    FTS --> P[Prompt avec extraits S1..Sn]
    P --> C{Canal}
    C -- Pont manuel --> X[Copier + ouvrir ChatGPT/Gemini]
    X --> R[Coller la réponse]
    C -- Extraits seuls --> L[Afficher passages classés]
    C -- API gratuite P1 --> A{Quota OK ?}
    A -- Oui --> R2[Réponse API]
    A -- Non --> X
    R --> PA[Parseur : sections + citations + blocs]
    R2 --> PA
    PA --> S[(ai_responses)]
```

## P10 — Génération et résolution d'un exercice

| Élément | Description |
| :--- | :--- |
| Point de départ | Assistant, mode Exercices, chapitre *Probabilités › Variables aléatoires*. |
| Étapes | 1. Préparer et transférer le prompt (comme P09). 2. Importer la réponse contenant des blocs `:::qcm`. 3. « Créer un quiz » → aperçu éditable (corriger une option) → Enregistrer. 4. `/assessments/[id]/play` : répondre aux questions, soumettre. 5. Correction détaillée avec explications et sources. 6. Le chapitre dépasse le plafond de 40 % si les composantes le permettent. |
| Résultat attendu | Quiz `ai_imported`, tentative immuable dans l'historique, maîtrise recalculée. |
| Cas alternatifs | Création manuelle du quiz ; collage direct d'un texte `:::qcm` ; exercice ouvert auto-évalué au barème. |
| Erreurs | Bloc mal formé ignoré ; quiz sans question non lançable ; perte réseau à la soumission (réponses conservées). |
| Exigences / tests | FR-AI-011, FR-ASSESS-004, 006, 008, 009, 010 · TC-ASSESS-005, 007, 010, 012, 013 (E2E-06) |

## P11 — Création d'une session de révision

| Élément | Description |
| :--- | :--- |
| Point de départ | `/planner`, examen de Probabilités dans 6 jours enregistré. |
| Étapes | 1. « Générer des propositions » (7 jours). 2. Résumé : « 6 sessions proposées, 1 élément non planifiable ». 3. Revue dans le calendrier (blocs pointillés). 4. Modifier l'horaire d'une proposition, rejeter une autre, valider les autres. 5. Le jour J, Dashboard → « Démarrer » la session → révision des flashcards dues du chapitre puis quiz → « Terminer » (minutes réelles). |
| Résultat attendu | Sessions approuvées au calendrier ; minutes d'étude créditées au chapitre. |
| Cas alternatifs | Création manuelle directe d'une session ; « Tout valider ». |
| Erreurs | Conflit avec un cours (refus) ; aucune proposition possible (charge maximale atteinte : message explicite). |
| Exigences / tests | FR-PLAN-008 à 012, FR-ASSESS-013 · TC-PLAN-009, 013, 014, 018 ; TC-ASSESS-018 (E2E-05) |

## P12 — Reprogrammation d'une tâche

| Élément | Description |
| :--- | :--- |
| Point de départ | Notification « Session manquée » (AUTO-R03) ou « Devoir en retard » (AUTO-R02). |
| Étapes | **Session manquée** : 1. Ouvrir la notification → proposition de report déjà calculée. 2. Valider, modifier ou rejeter. **Tâche en retard** : 1. « Reprogrammer » → SCR-PLAN-07 affiche des créneaux proposés avant/après l'échéance. 2. Choisir de garder l'échéance (sessions supplémentaires) ou de la déplacer (statut `deferred`, ancienne échéance journalisée). 3. Confirmer. |
| Résultat attendu | Rien n'est modifié sans confirmation ; l'historique conserve la session manquée et l'ancienne échéance. |
| Cas alternatifs | Marquer la tâche « terminée » directement (elle avait été faite) ; corriger une session marquée manquée en « terminée ». |
| Erreurs | Proposition devenue invalide (créneau pris) → message et recalcul ; aucune plage libre avant l'échéance → avertissement « Temps insuffisant ». |
| Exigences / tests | FR-PLAN-013, FR-PLAN-014, FR-AUTO-004 · TC-PLAN-019, 020, 021 ; TC-AUTO-006, 007 |

```mermaid
stateDiagram-v2
    [*] --> approved
    approved --> in_progress: Démarrer
    in_progress --> completed: Terminer
    approved --> missed: fin + 2 h sans démarrage (constat)
    missed --> completed: correction utilisateur
    missed --> PropositionReport: AUTO-R03
    PropositionReport --> NouvelleSessionApprouvee: Valider
    PropositionReport --> Rejetee: Rejeter
```

## P13 — Consultation des progrès

| Élément | Description |
| :--- | :--- |
| Point de départ | `/progress` ou carte Progression du Dashboard. |
| Étapes | 1. Jauge du semestre et tableau des matières. 2. Ouvrir une matière : chapitres avec états et composantes. 3. Ouvrir un chapitre plafonné : explication « plafonné à 40 % » + bouton « S'entraîner ». 4. Mettre à jour l'auto-évaluation. 5. Marquer un chapitre « À réviser ». |
| Résultat attendu | Compréhension claire de l'écart entre lecture et maîtrise et de l'action suivante. |
| Cas alternatifs | Consultation de l'historique des tentatives ; courbe d'évolution (P1). |
| Erreurs | Tentative de marquer « Maîtrisé » (non proposée / refusée). |
| Exigences / tests | FR-PROG-003 à 009 · TC-PROG-009, 011, 014, 015, 016 |

## P14 — Exportation des données

| Élément | Description |
| :--- | :--- |
| Point de départ | `/settings/data`. |
| Étapes | 1. Lecture de l'usage (stockage, éléments). 2. « Exporter mes données » → choix *Complet (avec documents)* ou *Données et notes seulement*. 3. Téléchargement en flux de `acadex-backup-AAAA-MM-JJ.zip`. 4. Ouverture locale : `README.txt`, `data/`, `notes/`, `documents/`. |
| Résultat attendu | Archive complète, lisible hors ACADEX (JSON + Markdown + originaux), sans secret. |
| Cas alternatifs | Export proposé automatiquement avant une suppression de compte (P15). |
| Erreurs | Dépassement de durée sur un gros volume → message suggérant l'export sans documents (ECART-08). |
| Exigences / tests | FR-SET-007, 008, 009 · TC-SET-008, 009, 011 |

## P15 — Suppression du compte

| Élément | Description |
| :--- | :--- |
| Point de départ | `/settings/danger`. |
| Étapes | 1. Lecture de l'avertissement (irréversible, ce qui sera supprimé). 2. Proposition « Exporter d'abord » (P14). 3. Saisie du mot de passe. 4. Saisie de « SUPPRIMER MON COMPTE ». 5. « Supprimer définitivement ». 6. Purge du dossier Storage, suppression de l'utilisateur (cascade), déconnexion, `/login` avec « Compte supprimé ». |
| Résultat attendu | Plus aucune donnée ni fichier du propriétaire. |
| Cas alternatifs | Annulation à toute étape. |
| Erreurs | Mot de passe faux ; phrase incorrecte (bouton désactivé) ; échec partiel → opération rejouable. |
| Exigences / tests | FR-SET-012 · TC-SET-014, TC-SET-015 |
