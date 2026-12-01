# M02 — Gestion académique (`academics`)

> Annexe du [Cahier des charges](../CAHIER_DES_CHARGES.md). Préfixe : `ACAD`. Références : [PRD Module 2](../PRD.md), [DATABASE_SCHEMA §3.2–3.8](../DATABASE_SCHEMA.md), [API_SPECIFICATION §2.1](../API_SPECIFICATION.md).

---

## 1. Objectifs et utilité

Structurer le cursus selon la hiérarchie **Année universitaire → Semestre → Matière → Chapitre → Leçon** et y rattacher des notes structurées. Cette hiérarchie est l'ossature de tous les autres modules : un document se classe dans un chapitre, une session de révision vise un chapitre, la maîtrise se calcule par chapitre.

## 2. Écrans

| ID | Route | Objectif | Composants principaux |
| :--- | :--- | :--- | :--- |
| SCR-ACAD-01 | `/academics` | Vue d'ensemble : sélecteur d'année/semestre, grille des matières du semestre | Sélecteur, cartes Matière (couleur, code, crédits, maîtrise, nb chapitres), bouton « Nouvelle matière » |
| SCR-ACAD-02 | `/academics/years` | Gestion des années et semestres | Tableau des années, semestres imbriqués, actions Définir comme courant / Modifier / Supprimer |
| SCR-ACAD-03 | `/academics/subjects/[subjectId]` | Détail matière | En-tête (code, enseignant, crédits, objectif), liste ordonnable des chapitres avec statut et maîtrise, onglets Documents / Évaluations / Planning |
| SCR-ACAD-04 | `/academics/chapters/[chapterId]` | Détail chapitre | Statut, maîtrise, difficulté, date cible, liste ordonnable des leçons, notes du chapitre, documents rattachés, bouton « Demander à l'assistant » |
| SCR-ACAD-05 | `/academics/lessons/[lessonId]` | Détail leçon + éditeur de note | Métadonnées (type, date), bouton « Marquer comme lue », éditeur Tiptap, documents liés |
| SCR-ACAD-06 | Modales de formulaire | Création/modification de chaque entité | Formulaires React Hook Form + Zod |
| SCR-ACAD-07 | Modale de suppression | Récapitulatif d'impact et confirmation | Liste des impacts chiffrés, champ de confirmation |

## 3. Opérations par entité

| Entité | Créer | Consulter | Modifier | Supprimer | Archiver | Rechercher | Organiser |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Année | ✔ | ✔ | ✔ | ✔ (BR-018, BR-020) | P1 (ESR-05) | Liste | Tri par date de début |
| Semestre | ✔ | ✔ | ✔ | ✔ (BR-018, BR-020) | P1 (ESR-05) | Liste | `order_index` |
| Matière | ✔ | ✔ | ✔ | ✔ (BR-018) | P1 (ESR-05) | Titre (recherche globale) | Ordre alphabétique ou par code |
| Chapitre | ✔ | ✔ | ✔ | ✔ (BR-018) | — | Titre | Glisser-déposer `order_index` (BR-017) |
| Leçon | ✔ | ✔ | ✔ | ✔ | — | Titre | Glisser-déposer `order_index` ; déplacement vers un autre chapitre de la même matière |
| Note | ✔ | ✔ | ✔ (autosave) | ✔ | — | Plein texte | Rattachement chapitre et/ou leçon |

## 4. Exigences fonctionnelles

| ID | Exigence | Priorité | Réf. existante |
| :--- | :--- | :--- | :--- |
| FR-ACAD-001 | Créer, modifier et supprimer une année universitaire (`label`, `start_date`, `end_date`, `is_current`). | P0 | PRD FR-ACAD-01 |
| FR-ACAD-002 | Créer, modifier et supprimer un semestre (`name`, `order_index`, dates, `is_current`) dans une année. | P0 | PRD FR-ACAD-01 |
| FR-ACAD-003 | Définir l'année courante et le semestre courant ; l'activation d'un nouvel élément courant désactive l'ancien dans la même transaction. | P0 | PRD FR-ACAD-01, API `createAcademicYear` |
| FR-ACAD-004 | Créer, modifier et supprimer une matière (`name`, `code`, `professor_name`, `credits`, `color_hex`, `target_mastery_pct`). | P0 | PRD FR-ACAD-02 |
| FR-ACAD-005 | Créer, modifier et supprimer un chapitre (`title`, `description`, `difficulty` 1–5, `target_date`) ; la création initialise une ligne `progress_records` à 0 %. | P0 | PRD FR-ACAD-03, API `createChapter` |
| FR-ACAD-006 | Réordonner les chapitres d'une matière et les leçons d'un chapitre par glisser-déposer et par clavier (boutons Monter/Descendre). | P0 | PRD FR-ACAD-03 |
| FR-ACAD-007 | Créer, modifier, déplacer (vers un autre chapitre de la même matière) et supprimer une leçon (`title`, `lesson_type` cm/td/tp/self_study, `scheduled_date`). | P0 | PRD FR-ACAD-04 |
| FR-ACAD-008 | Marquer une leçon comme lue / non lue par action explicite ; l'action met à jour `progress_records.last_studied_at` du chapitre. | P0 | API `upsertLesson`, ADR-006 |
| FR-ACAD-009 | Créer et éditer des notes Tiptap rattachées à un chapitre et optionnellement à une leçon, avec titres H1–H3, listes, tableaux, blocs de code, formules (rendu KaTeX, voir H-07), callouts Définition / Théorème / Exemple / Attention, liens internes vers un document (avec page). | P0 | PRD FR-ACAD-05 |
| FR-ACAD-010 | Sauvegarder automatiquement une note 2 s après la dernière frappe, ainsi qu'à la perte de focus et avant navigation ; indicateur « Enregistrement… / Enregistré à HH:MM / Échec ». | P0 | IMPLEMENTATION_PLAN Phase 2 |
| FR-ACAD-011 | Avant toute suppression d'une entité parente, afficher le récapitulatif chiffré des impacts et exiger une confirmation (BR-018). | P0 | DATABASE_SCHEMA §4 |
| FR-ACAD-012 | Afficher pour chaque matière et chapitre : maîtrise, statut, nombre de leçons lues / total, nombre de documents. | P0 | — |
| FR-ACAD-013 | Archiver / désarchiver une année, un semestre ou une matière (lecture seule, exclus du planning, des automatisations et du Dashboard). | P1 | PRD FR-ACAD-01 (« archiver ») — ESR-05 |
| FR-ACAD-014 | En cas d'échec de sauvegarde d'une note (réseau, session expirée), conserver le brouillon dans le stockage local du navigateur et proposer sa restauration à la réouverture. | P0 | — (hypothèse H-08) |
| FR-ACAD-015 | Dupliquer la structure (matières + chapitres, sans contenu ni progression) d'un semestre vers un nouveau semestre. | P2 | — (recommandation) |

## 5. Champs et validations

| Entité | Champ | Validation |
| :--- | :--- | :--- |
| Année | `label` | requis, 4–20 car., unique (BR-016), format recommandé `AAAA-AAAA` |
| Année | `start_date`, `end_date` | requis, `end_date > start_date`, durée ≤ 18 mois |
| Semestre | `name` | requis, 1–60 car., unique dans l'année |
| Semestre | dates | requis, `end_date > start_date`, incluses dans l'année (BR-014) |
| Matière | `name` | requis, 2–120 car., unique dans le semestre (insensible casse/accents) |
| Matière | `code` | optionnel, ≤ 20 car., majuscules/chiffres/tirets |
| Matière | `credits` | 0,5 à 30 par pas de 0,5 ; défaut 3 |
| Matière | `color_hex` | `#RRGGBB` choisi dans une palette de 12 teintes conformes au contraste (DESIGN_SYSTEM) ; défaut `#C5A66D` |
| Matière | `target_mastery_pct` | entier 0–100 ; défaut 80 |
| Chapitre | `title` | requis, 2–200 car., unique dans la matière |
| Chapitre | `difficulty` | entier 1–5 ; défaut 3 |
| Chapitre | `target_date` | optionnelle, dans les bornes du semestre (avertissement sinon, BR-022) |
| Leçon | `title` | requis, 2–200 car. |
| Leçon | `lesson_type` | `cm`, `td`, `tp`, `self_study` |
| Leçon | `scheduled_date` | optionnelle ; hors bornes du semestre → avertissement non bloquant (BR-022) |
| Note | `title` | requis, 1–200 car. ; défaut « Note du JJ/MM/AAAA » |
| Note | `content_json` | arbre Tiptap valide ; taille ≤ 1 Mo sérialisé |

## 6. Règles de cohérence et suppression

Règles : BR-010 à BR-022, BR-087. Comportement en cascade (conforme à DATABASE_SCHEMA §4) :

| Suppression de | Supprimé en cascade | Détaché (`SET NULL`) | Conservé intact |
| :--- | :--- | :--- | :--- |
| Année | semestres, matières, chapitres, leçons, notes, évaluations, questions, flashcards, `progress_records`, créneaux d'emploi du temps et exceptions | `documents.subject_id/chapter_id/lesson_id`, `tasks.subject_id/chapter_id`, `study_sessions.subject_id/chapter_id`, `ai_conversations.subject_id/chapter_id` | fichiers des documents (retournent dans « Non classés ») |
| Semestre | idem à partir du semestre | idem | idem |
| Matière | chapitres, leçons, notes, évaluations, flashcards, progression, créneaux | documents, tâches, sessions, conversations IA | fichiers |
| Chapitre | leçons, notes, évaluations, flashcards, progression | documents, tâches, sessions, conversations IA | fichiers |
| Leçon | — | `notes.lesson_id`, `documents.lesson_id` | notes (restent au niveau chapitre) |

Le récapitulatif (SCR-ACAD-07) affiche chaque compteur non nul, ex. : « Supprimer la matière *Probabilités* supprimera 6 chapitres, 18 leçons, 11 notes, 4 évaluations (9 tentatives), 52 flashcards et 3 créneaux d'emploi du temps. 7 documents seront conservés et déplacés dans *Non classés*. » Pour une année, un semestre ou une matière, l'utilisateur doit saisir le nom exact de l'élément.

## 7. Données et contrats

| Opération | Contrat existant | Statut |
| :--- | :--- | :--- |
| Créer une année | `createAcademicYear` | Existant |
| Créer un semestre | — | **Manquant** (CAM-03) |
| Modifier / supprimer année, semestre, matière, chapitre | — | **Manquant** (CAM-03) |
| Définir courant | intégré à `createAcademicYear` uniquement | **Manquant** pour la modification et les semestres (CAM-03) |
| Créer une matière | `createSubject` | Existant |
| Créer un chapitre | `createChapter` | Existant |
| Réordonner | — | **Manquant** (CAM-03) |
| Créer/modifier une leçon | `upsertLesson` | Existant (déplacement : ajouter le changement de `chapterId` avec contrôle BR-013) |
| Supprimer une leçon | — | **Manquant** (CAM-03) |
| Sauvegarder une note | `saveNote` | Existant |
| Supprimer une note | — | **Manquant** (CAM-03) |
| Calcul d'impact de suppression | — | **Manquant** (CAM-03 : `getDeletionImpact(entity, id)`) |

## 8. États de l'interface

| Écran | Vide | Chargement | Erreur |
| :--- | :--- | :--- | :--- |
| SCR-ACAD-01 sans année | Assistant de configuration (parcours P03) | Squelettes de cartes | Bandeau + Réessayer |
| SCR-ACAD-01 sans matière | « Aucune matière dans ce semestre. » + « Ajouter une matière » | idem | idem |
| SCR-ACAD-03 sans chapitre | « Ajoutez le premier chapitre de cette matière. » | Squelettes de lignes | idem |
| SCR-ACAD-05 éditeur | Gabarit vide avec astuce « Tapez / pour insérer un bloc Définition, Théorème… » | Squelette de l'éditeur | Indicateur « Échec de l'enregistrement — brouillon conservé localement » |

## 9. Erreurs

| Code | Cas | Message |
| :--- | :--- | :--- |
| `VALIDATION_ERROR` | Champ invalide | Message par champ sous l'input |
| `DUPLICATE_NAME` | Violation BR-016 | « Une matière portant ce nom existe déjà dans ce semestre. » |
| `DATE_OUT_OF_RANGE` | BR-014 | « Les dates du semestre doivent être comprises dans l'année {label}. » |
| `CURRENT_ENTITY_DELETE` | BR-020 | « Désignez d'abord un autre semestre courant. » |
| `CONFIRMATION_MISMATCH` | Nom saisi différent | Bouton Supprimer reste désactivé |
| `NOT_FOUND` | Entité supprimée entre-temps | « Cet élément n'existe plus. » + retour au parent |
| `CONFLICT` | Modification concurrente (deux onglets) | Le dernier enregistrement gagne ; toast d'information (hypothèse H-09) |

## 10. Critères d'acceptation

| AC | FR | Étant donné | Quand | Alors | TC | Niveau |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| AC-ACAD-001 | FR-ACAD-001 | aucune année | il crée « 2026-2027 » du 01/10/2026 au 31/07/2027 | l'année existe et apparaît dans SCR-ACAD-02 | TC-ACAD-001 | E2E |
| AC-ACAD-002 | FR-ACAD-001 | le formulaire d'année | il saisit une date de fin antérieure au début | l'enregistrement est refusé avec un message sur le champ date de fin | TC-ACAD-002 | U |
| AC-ACAD-003 | FR-ACAD-002 | l'année 2026-2027 | il crée « Semestre 1 » du 01/09/2026 au 31/01/2027 | la création est refusée (`DATE_OUT_OF_RANGE`) | TC-ACAD-003 | I |
| AC-ACAD-004 | FR-ACAD-003 | S1 courant | il définit S2 comme courant | S2 est courant, S1 ne l'est plus, et il n'existe jamais deux semestres courants (contrainte unique) | TC-ACAD-004 | I |
| AC-ACAD-005 | FR-ACAD-004 | une matière « Probabilités » dans S1 | il crée « probabilites » dans S1 | la création est refusée (`DUPLICATE_NAME`) ; la même création dans S2 réussit | TC-ACAD-005 | I |
| AC-ACAD-006 | FR-ACAD-005 | une matière | il crée un chapitre | une ligne `progress_records` à 0 % existe pour ce chapitre et le statut est « Non commencé » | TC-ACAD-006 | I |
| AC-ACAD-007 | FR-ACAD-006 | chapitres C1, C2, C3 | il déplace C3 en première position | l'ordre persistant est C3, C1, C2 (`order_index` 1, 2, 3) après rechargement | TC-ACAD-007 | E2E |
| AC-ACAD-008 | FR-ACAD-006 | la liste de chapitres au clavier | il sélectionne C2 et active « Monter » | C2 passe en première position | TC-ACAD-008 | E2E |
| AC-ACAD-009 | FR-ACAD-007 | une leçon dans le chapitre C1 de la matière M | il la déplace vers un chapitre d'une autre matière | l'action est refusée ; le déplacement vers C2 de M réussit | TC-ACAD-009 | I |
| AC-ACAD-010 | FR-ACAD-008 | une leçon non lue | il clique « Marquer comme lue » | `is_read = true`, `last_studied_at` du chapitre est mis à jour et la maîtrise du chapitre ne dépasse pas 40 % sans évaluation | TC-ACAD-010 | I |
| AC-ACAD-011 | FR-ACAD-009 | l'éditeur ouvert | il insère un bloc Définition et un lien vers « Cours1.pdf p. 3 » | après rechargement, le bloc et le lien sont présents ; le lien ouvre l'aperçu du document à la page 3 | TC-ACAD-011 | E2E |
| AC-ACAD-012 | FR-ACAD-010 | une note ouverte | il tape puis attend 2 s | l'indicateur affiche « Enregistré à HH:MM » et `content_markdown` reflète le texte | TC-ACAD-012 | E2E |
| AC-ACAD-013 | FR-ACAD-011 | une matière avec 6 chapitres et 7 documents | il demande sa suppression | la modale liste les impacts chiffrés et le bouton reste désactivé tant que le nom exact n'est pas saisi | TC-ACAD-013 | E2E |
| AC-ACAD-014 | FR-ACAD-011 | la même matière | il confirme la suppression | chapitres, leçons, notes, évaluations et flashcards sont supprimés ; les 7 documents existent avec `subject_id = NULL` et leurs fichiers Storage sont intacts | TC-ACAD-014 | I |
| AC-ACAD-015 | FR-ACAD-011 | le semestre courant | il tente de le supprimer | la suppression est refusée (`CURRENT_ENTITY_DELETE`) | TC-ACAD-015 | I |
| AC-ACAD-016 | FR-ACAD-012 | un chapitre avec 4 leçons dont 3 lues | il ouvre la matière | le chapitre affiche « 3/4 leçons lues » | TC-ACAD-016 | E2E |
| AC-ACAD-017 | FR-ACAD-013 | une matière archivée | il ouvre le Planificateur et lance une génération de propositions | aucune proposition ne concerne cette matière ; la matière est consultable en lecture seule | TC-ACAD-017 | I |
| AC-ACAD-018 | FR-ACAD-014 | une note en cours d'édition et le réseau coupé | il continue de taper puis recharge la page | une bannière propose de restaurer le brouillon local ; « Restaurer » réinjecte le contenu | TC-ACAD-018 | E2E |
| AC-ACAD-019 | FR-ACAD-015 | un semestre S1 avec 5 matières | il duplique sa structure vers S2 | S2 contient 5 matières et leurs chapitres, sans notes ni progression | TC-ACAD-019 | I |

## 11. Dépendances
M00 (auth), M03 (documents détachés en cas de suppression), M05 (créneaux supprimés en cascade), M06 (initialisation de `progress_records`), M08 (génération de flashcards depuis les blocs Définition/Théorème).
