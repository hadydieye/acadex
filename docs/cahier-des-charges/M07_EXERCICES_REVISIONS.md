# M07 — Centre d'exercices et de révisions (`assessments`)

> Annexe du [Cahier des charges](../CAHIER_DES_CHARGES.md). Préfixe : `ASSESS`. Références : [PRD Module 7](../PRD.md), [DATABASE_SCHEMA §3.12](../DATABASE_SCHEMA.md), [API_SPECIFICATION §2.5](../API_SPECIFICATION.md).

---

## 1. Objectifs et utilité

Fournir la **preuve de maîtrise** exigée par le module Progrès : s'entraîner (exercices, quiz, examens blancs), être corrigé avec explications, conserver l'historique, et mémoriser durablement grâce aux flashcards à répétition espacée.

## 2. Écrans

| ID | Route | Objectif |
| :--- | :--- | :--- |
| SCR-ASSESS-01 | `/assessments` | Banque : liste filtrable (matière, chapitre, type, origine), dernier score, nombre de tentatives, bouton Lancer |
| SCR-ASSESS-02 | `/assessments/new`, `/assessments/[id]/edit` | Éditeur : titre, chapitre, type, durée optionnelle, liste ordonnable de questions, aperçu |
| SCR-ASSESS-03 | `/assessments/[id]/play` | Passation : une question par écran sur mobile, liste sur desktop ; navigation, minuteur si chronométré, indicateur de progression |
| SCR-ASSESS-04 | `/assessments/[id]/attempts/[attemptId]` | Correction : score, par question réponse donnée / attendue, explication, source (document + page) |
| SCR-ASSESS-05 | `/review` | File de révision des flashcards dues (toutes matières ou filtrée), carte recto → retourner → 4 boutons de notation |
| SCR-ASSESS-06 | `/academics/chapters/[id]?tab=flashcards` | Gestion des flashcards d'un chapitre (créer, modifier, supprimer, voir l'échéance) |

## 3. Types de questions réellement pris en charge dans le MVP

| Type | Valeur | Saisie (édition) | Réponse attendue (`correct_answer_json`) | Correction |
| :--- | :--- | :--- | :--- | :--- |
| QCM choix unique | `single_choice` | 2 à 6 options | `{ "choice": "B" }` | Automatique, 1 ou 0 point |
| QCM choix multiples | `multiple_choice` | 2 à 8 options, ≥ 1 correcte | `{ "choices": ["A","C"] }` | Automatique, tout-ou-rien (BR-093) |
| Vrai / Faux | `true_false` | — | `{ "value": true }` | Automatique |
| Réponse courte | `short_answer` | Liste de réponses acceptées **ou** valeur numérique + tolérance | `{ "accepted": ["gradient","le gradient"] }` ou `{ "number": 3.14, "tolerance": 0.01 }` | Automatique après normalisation (BR-092) |
| Exercice ouvert | `open_exercise` | Énoncé, corrigé modèle, barème (1 à 10 critères avec points) | `{ "model": "…", "rubric": [{ "label": "…", "points": 2 }] }` | **Auto-évaluation guidée** : après soumission, l'étudiant voit le corrigé et coche les critères atteints ; points = somme des critères cochés |

Non pris en charge dans le MVP (P2) : appariement, texte à trous multiples, correction automatique de texte libre ou de code, questions avec image téléversée.

Le Markdown des énoncés, options, explications et flashcards supporte les formules KaTeX (`$…$`) et les blocs de code (H-07).

## 4. Exigences fonctionnelles

| ID | Exigence | Priorité | Réf. existante |
| :--- | :--- | :--- | :--- |
| FR-ASSESS-001 | Créer, modifier, dupliquer et supprimer une évaluation (`quiz`, `exercise_set`, `mock_exam`) rattachée à un chapitre. | P0 | PRD FR-ASSESS-01 |
| FR-ASSESS-002 | Ajouter, modifier, réordonner et supprimer des questions des 5 types du §3, avec explication et source optionnelle (document + page). | P0 | PRD FR-ASSESS-02 |
| FR-ASSESS-003 | Importer des questions par collage d'un texte au format `:::qcm` (même parseur que M04), avec aperçu éditable. | P0 | — (mission « importation ») |
| FR-ASSESS-004 | Importer des questions depuis une réponse IA importée (M04 FR-AI-011). | P0 | API `convertAIResponseToStudyItems` |
| FR-ASSESS-005 | Accepter les propositions de quiz générées de manière déterministe depuis les notes (M08 AUTO-R08). | P1 | PRD FR-AUTO-04 |
| FR-ASSESS-006 | Passer une évaluation en mode libre ou chronométré ; à l'expiration du minuteur, soumission automatique des réponses saisies. | P0 | PRD FR-ASSESS-03 |
| FR-ASSESS-007 | Sauvegarder la progression d'une passation en cours (réponses) pour reprise après rechargement, pendant 24 h. | P1 | — |
| FR-ASSESS-008 | Corriger automatiquement les questions fermées, conduire l'auto-évaluation par barème des exercices ouverts, calculer le score (BR-090) et afficher la correction détaillée avec explications et sources. | P0 | PRD FR-ASSESS-03 |
| FR-ASSESS-009 | Enregistrer chaque tentative de façon immuable (date, durée, réponses, points par question, score) et la lister dans l'historique. | P0 | — (mission « historique des tentatives ») — ESR-02 |
| FR-ASSESS-010 | Mettre à jour `last_score_pct`, `attempts_count`, `last_attempted_at` de l'évaluation et déclencher le recalcul de la maîtrise du chapitre. | P0 | API `submitAssessmentAttempt` |
| FR-ASSESS-011 | Créer, modifier et supprimer des flashcards recto/verso rattachées à un chapitre. | P0 | PRD FR-ASSESS-04 |
| FR-ASSESS-012 | Réviser les flashcards dues (`next_review_at ≤ maintenant`) dans une file, avec notation À revoir / Difficile / Bien / Facile et planification SM-2 simplifiée (§5). | P0 | PRD FR-ASSESS-04, API `reviewFlashcard` |
| FR-ASSESS-013 | Lancer une « révision programmée » depuis une session d'étude : flashcards dues du chapitre puis, si disponible, un quiz du chapitre. | P0 | — (mission « révisions programmées ») |
| FR-ASSESS-014 | Afficher le suivi des résultats : par évaluation (dernier score, meilleur score, nombre de tentatives) et par chapitre (lien vers M06). | P0 | — |
| FR-ASSESS-015 | Raccourcis clavier en révision : `Espace` retourner, `1`–`4` noter. | P1 | — |

## 5. Répétition espacée — SM-2 simplifié (BR-094)

Qualité `q` : 0 = À revoir, 1 = Difficile, 2 = Bien, 3 = Facile. État : `ease_factor` (EF, défaut 2,50, minimum 1,30), `interval_days` (I), `repetitions` (R).

| q | EF | R | I | `next_review_at` |
| :--- | :--- | :--- | :--- | :--- |
| 0 | EF − 0,20 | 0 | 0 | maintenant + 10 min |
| 1 | EF − 0,15 | R (inchangé) | max(1, round(I × 1,2)) | maintenant + I jours |
| 2 | EF | R + 1 | R = 0 → 1 ; R = 1 → 3 ; sinon round(I × EF) | maintenant + I jours |
| 3 | EF + 0,15 | R + 1 | R = 0 → 4 ; sinon round(I × EF × 1,3) | maintenant + I jours |

EF est mis à jour **en premier**, puis I est calculé avec le nouvel EF. EF est toujours borné à [1,30 ; 3,00]. I est borné à 365 jours. Les échéances en jours sont calculées en date locale `Africa/Conakry` à 04:00 pour qu'une carte due « demain » soit disponible dès le matin. La rétention F du chapitre est mise à jour selon M06 §4.1.

## 6. Données et contrats
- Tables : `assessments`, `questions`, `flashcards` (existantes). **À ajouter** : `assessment_attempts` (ESR-02 : `id`, `user_id`, `assessment_id` ON DELETE CASCADE, `chapter_id`, `started_at`, `submitted_at`, `duration_seconds`, `answers_json`, `points_json`, `score_pct`, `created_at`).
- Actions existantes : `submitAssessmentAttempt`, `reviewFlashcard`, `convertAIResponseToStudyItems`. **Manquantes** (CAM-09) : `createAssessment`, `updateAssessment`, `deleteAssessment`, `duplicateAssessment`, `upsertQuestion`, `deleteQuestion`, `reorderQuestions`, `importQuestionsFromText`, `upsertFlashcard`, `deleteFlashcard`, `getDueFlashcards`, `saveAttemptDraft` (P1), `submitOpenExerciseSelfGrading` (ou extension de `submitAssessmentAttempt`).
- Règles : BR-090 à BR-097.

## 7. États de l'interface
| Situation | Rendu |
| :--- | :--- |
| Banque vide | « Aucune évaluation. Créez un quiz, collez des questions ou générez-en depuis l'assistant. » + 3 boutons |
| Évaluation sans question | Bouton Lancer désactivé avec info-bulle (BR-096) |
| Aucune carte due | « Aucune carte à réviser maintenant. Prochaine échéance : {date}. » |
| Minuteur | Affichage `mm:ss` `tabular-nums` ; avertissement visuel à 1 min ; annonce `aria-live` à 1 min |
| Soumission | Bouton `pending` ; double soumission impossible |

## 8. Erreurs
| Code | Cas | Comportement |
| :--- | :--- | :--- |
| `INVALID_QUESTION` | QCM sans bonne réponse, < 2 options, barème vide | Refus avec message par champ |
| `EMPTY_ASSESSMENT` | Lancement sans question | Refus (BR-096) |
| `ATTEMPT_ALREADY_SUBMITTED` | Double soumission | Retour à la correction existante |
| `PARSE_WARNING` | Import texte partiellement lisible | Aperçu signale les blocs ignorés |
| `NETWORK_ERROR` à la soumission | Perte réseau | Réponses conservées localement ; bouton Réessayer ; aucune perte |

## 9. Critères d'acceptation

| AC | FR | Étant donné | Quand | Alors | TC | Niveau |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| AC-ASSESS-001 | FR-ASSESS-001 | un chapitre | il crée un quiz « Matrices — bases » | le quiz apparaît dans la banque, filtrable par ce chapitre | TC-ASSESS-001 | E2E |
| AC-ASSESS-002 | FR-ASSESS-002 | l'éditeur | il enregistre un QCM choix unique sans bonne réponse | refus `INVALID_QUESTION` | TC-ASSESS-002 | U |
| AC-ASSESS-003 | FR-ASSESS-002 | une question numérique 3,14 tolérance 0,01 | il répond 3,145 | la réponse est correcte ; 3,2 est incorrecte | TC-ASSESS-003 | U |
| AC-ASSESS-004 | FR-ASSESS-003 | un texte collé contenant 4 blocs `:::qcm` dont 1 mal formé | il valide l'import | l'aperçu montre 3 questions et signale 1 bloc ignoré ; après confirmation 3 questions existent | TC-ASSESS-004 | E2E |
| AC-ASSESS-005 | FR-ASSESS-004 | une réponse IA avec 3 blocs `:::qcm` valides | il clique « Créer un quiz » | un quiz `origin = ai_imported` de 3 questions est créé après aperçu | TC-ASSESS-005 | I |
| AC-ASSESS-006 | FR-ASSESS-005 | une proposition AUTO-R08 en attente | il l'accepte | un quiz `origin = deterministic_rule` est créé | TC-ASSESS-006 | I |
| AC-ASSESS-007 | FR-ASSESS-006 | un quiz chronométré de 5 min | le minuteur expire | les réponses saisies sont soumises automatiquement et la correction s'affiche | TC-ASSESS-007 | E2E |
| AC-ASSESS-008 | FR-ASSESS-007 | une passation en cours avec 3 réponses | il recharge la page | les 3 réponses sont restaurées | TC-ASSESS-008 | E2E |
| AC-ASSESS-009 | FR-ASSESS-008 | un QCM multiple attendu {A, C} | il répond {A} | 0 point pour cette question (tout-ou-rien) | TC-ASSESS-009 | U |
| AC-ASSESS-010 | FR-ASSESS-008 | un exercice ouvert à barème 3 critères (2+2+1 points) | il coche les critères 1 et 3 | la question vaut 3/5 et le score global l'intègre | TC-ASSESS-010 | U |
| AC-ASSESS-011 | FR-ASSESS-008 | une question avec source « Cours1.pdf p. 7 » | il consulte la correction | un lien ouvre l'aperçu à la page 7 | TC-ASSESS-011 | E2E |
| AC-ASSESS-012 | FR-ASSESS-009 | 2 tentatives soumises | il consulte l'historique | 2 lignes immuables existent ; aucune action ne permet de modifier une tentative | TC-ASSESS-012 | I |
| AC-ASSESS-013 | FR-ASSESS-010 | un chapitre plafonné à 40 % | il soumet une tentative à 80 % | `has_practical_validation = true` et M est recalculé au-delà de 40 % si les composantes le permettent | TC-ASSESS-013 | I |
| AC-ASSESS-014 | FR-ASSESS-011 | un chapitre | il crée une flashcard | elle est due immédiatement (`next_review_at = maintenant`) | TC-ASSESS-014 | I |
| AC-ASSESS-015 | FR-ASSESS-012 | une carte neuve (EF 2,5, R 0) | il note « Bien » | I = 1, R = 1, due demain 04:00 heure de Conakry | TC-ASSESS-015 | U |
| AC-ASSESS-016 | FR-ASSESS-012 | une carte EF 1,35 | il note « À revoir » | EF = 1,30 (plancher), R = 0, due dans 10 min | TC-ASSESS-016 | U |
| AC-ASSESS-017 | FR-ASSESS-012 | une carte R = 2, I = 3, EF = 2,5 | il note « Facile » | EF = 2,65, I = round(3 × 2,65 × 1,3) = 10 | TC-ASSESS-017 | U |
| AC-ASSESS-018 | FR-ASSESS-013 | une session de révision du chapitre C avec 4 cartes dues et un quiz | il lance « Réviser » depuis la session | les 4 cartes sont présentées puis le quiz est proposé | TC-ASSESS-018 | E2E |
| AC-ASSESS-019 | FR-ASSESS-014 | 3 tentatives à 40, 70, 60 % | il ouvre la banque | l'évaluation affiche dernier 60 %, meilleur 70 %, 3 tentatives | TC-ASSESS-019 | E2E |
| AC-ASSESS-020 | FR-ASSESS-015 | la file de révision | il appuie sur Espace puis 3 | la carte se retourne puis est notée « Bien » | TC-ASSESS-020 | E2E |

## 10. Dépendances
M02 (chapitres), M03 (sources des questions), M04 (import IA), M06 (recalcul de la maîtrise), M05 (sessions de révision), M08 (propositions déterministes).
