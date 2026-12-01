# Règles métier (BR)

> Annexe du [Cahier des charges](../CAHIER_DES_CHARGES.md). Référentiel **unique** des règles métier. Chaque module y renvoie par identifiant. Une règle modifiée ici s'applique partout.
>
> Colonne « Statut » : **V** = validée par les documents existants ; **H** = hypothèse nécessaire (à confirmer) ; **R** = recommandation. Colonne « Vérifiée par » : cas de test associés.

---

## 1. Accès et propriété des données

| ID | Règle | Modules | Statut | Source | Vérifiée par |
| :--- | :--- | :--- | :--- | :--- | :--- |
| BR-001 | Seul l'utilisateur authentifié dont l'identifiant est égal à `OWNER_USER_ID` accède à l'espace académique ; toute autre identité reçoit 403 et aucune donnée. | Tous | V | SECURITY §2 | TC-AUTH-003, TC-AUTH-004, TC-NFR-SEC-001 |
| BR-002 | Toute ligne métier porte le `user_id` du propriétaire ; toute référence (ex. `chapterId` reçu en entrée) doit appartenir au même `user_id`, sinon `NOT_FOUND`. | Tous | V | ADR-009, SECURITY §3 | TC-NFR-SEC-002 |
| BR-003 | L'inscription publique est impossible ; le compte est provisionné par script. | M00 | V | SECURITY §2 | TC-AUTH-001, TC-AUTH-002 |

## 2. Hiérarchie académique

| ID | Règle | Modules | Statut | Source | Vérifiée par |
| :--- | :--- | :--- | :--- | :--- | :--- |
| BR-010 | Un semestre appartient à exactement une année universitaire. | M02 | V | DATABASE_SCHEMA §3.3 | TC-ACAD-003 |
| BR-011 | Une matière appartient à exactement un semestre. | M02 | V | DATABASE_SCHEMA §3.4 | TC-ACAD-005 |
| BR-012 | Un chapitre appartient à exactement une matière. | M02 | V | DATABASE_SCHEMA §3.5 | TC-ACAD-006 |
| BR-013 | Une leçon appartient à exactement un chapitre ; elle ne peut être déplacée que vers un chapitre de la même matière. | M02 | V (déplacement : H) | DATABASE_SCHEMA §3.6 | TC-ACAD-009 |
| BR-014 | Les dates d'un semestre sont comprises dans celles de son année ; `end_date > start_date` pour toute période. | M02 | H | — | TC-ACAD-002, TC-ACAD-003 |
| BR-015 | Il existe au plus une année courante et au plus un semestre courant ; le semestre courant appartient à l'année courante. | M02 | V (2e partie : H) | DATABASE_SCHEMA §3.2–3.3 | TC-ACAD-004 |
| BR-016 | Unicité (insensible à la casse et aux accents) : libellé d'année ; nom de semestre dans l'année ; nom de matière dans le semestre ; titre de chapitre dans la matière. | M02 | V | ESR-16, ADR-023 | TC-ACAD-005 |
| BR-017 | Les `order_index` d'une fratrie sont contigus à partir de 1 ; un réordonnancement les réécrit dans une seule transaction. | M02 | H | — | TC-ACAD-007 |
| BR-018 | La suppression d'une année, d'un semestre, d'une matière ou d'un chapitre exige l'affichage préalable de l'impact chiffré et une confirmation ; pour année/semestre/matière, la saisie du nom exact. | M02 | H | DATABASE_SCHEMA §4 | TC-ACAD-013 |
| BR-019 | La suppression d'une entité académique ne supprime jamais un document : il est détaché et rejoint « Non classés ». | M02, M03 | V | DATABASE_SCHEMA §4 | TC-ACAD-014 |
| BR-020 | Une année ou un semestre marqué courant ne peut pas être supprimé. | M02 | H | — | TC-ACAD-015 |
| BR-021 | Une entité archivée est en lecture seule et exclue du planning, des automatisations, du Dashboard et des agrégats de progression. | M02 | H (P1) | PRD FR-ACAD-01 | TC-ACAD-017 |
| BR-022 | Une date de leçon ou une date cible de chapitre hors des bornes du semestre déclenche un avertissement non bloquant. | M02 | H | — | TC-ACAD-002 |

## 3. Documents

| ID | Règle | Modules | Statut | Source | Vérifiée par |
| :--- | :--- | :--- | :--- | :--- | :--- |
| BR-030 | Seuls les formats de la liste blanche sont acceptés ; extension, MIME et signature binaire doivent concorder. | M03 | V (signature : R) | SECURITY §4 | TC-DOC-002, TC-DOC-004 |
| BR-031 | Taille d'un fichier : > 0 et ≤ 50 Mo. | M03 | V | SECURITY §4 | TC-DOC-003 |
| BR-032 | Un import est refusé si `usage actuel + taille > STORAGE_QUOTA_BYTES`. | M03, M09 | H | — | TC-DOC-024 |
| BR-033 | Un fichier dont le SHA-256 existe déjà déclenche un avertissement de doublon ; l'utilisateur décide. | M03 | H | — | TC-DOC-005 |
| BR-034 | Le fichier original n'est jamais modifié ; texte extrait et métadonnées sont stockés séparément. | M03 | V | DATABASE_SCHEMA §3.7 | TC-DOC-019, TC-DOC-020 |
| BR-035 | Une suggestion de classement n'est jamais appliquée automatiquement ; `subject_id`/`chapter_id` ne sont renseignés que par une action utilisateur (validation de suggestion, classement manuel ou rattachement choisi à l'import), qui met `classification_confirmed = true`. | M03 | V | ADR-005, PRD FR-DOC-05 | TC-DOC-011, TC-DOC-012, TC-DOC-015 |
| BR-036 | Une suggestion n'est produite que si son score ≥ 0,35. | M03 | V | DOCUMENT_PROCESSING §3.2 | TC-DOC-011, TC-DOC-013 |
| BR-037 | Cohérence du rattachement : si `chapter_id` est renseigné, `subject_id` = matière du chapitre ; si `lesson_id` est renseigné, `chapter_id` = chapitre de la leçon. | M03 | H | — | TC-DOC-014 |
| BR-038 | Le contenu d'un document n'est utilisé par la recherche et l'assistant qu'au statut `ready` avec un texte non vide ; le titre est cherchable dès la création. | M03, M04, M00 | H | — | TC-AI-003, TC-SRCH-001 |
| BR-039 | L'extraction automatique est tentée au plus 3 fois ; une relance manuelle réinitialise le compteur. | M03 | V | ARCHITECTURE §4.4 | TC-DOC-018, TC-DOC-027 |
| BR-040 | Supprimer un document supprime son fichier et sa ligne ; les questions qui le citent sont conservées avec `source_document_id = NULL` ; les citations historiques conservent le titre. | M03 | V | DATABASE_SCHEMA §3.12, §4 | TC-DOC-021 |
| BR-041 | Un document resté `uploaded` plus de 24 h est purgé. | M03, M08 | H | — | TC-DOC-006 |

## 4. Assistant IA

| ID | Règle | Modules | Statut | Source | Vérifiée par |
| :--- | :--- | :--- | :--- | :--- | :--- |
| BR-050 | Aucune fonctionnalité essentielle n'appelle une API payante ; seuls des paliers gratuits documentés peuvent être configurés, et toujours de façon optionnelle. | M04 | V | ADR-004 | TC-AI-021, TC-AUTO-016 |
| BR-051 | Le contexte est cherché dans le chapitre, puis élargi à la matière si moins de 3 extraits. | M04 | V | AI_ARCHITECTURE §4 | TC-AI-002 |
| BR-052 | Le total des extraits d'un prompt est ≤ 6 000 caractères ; un extrait est inclus entier ou exclu. | M04 | V | AI_ARCHITECTURE §4 | TC-AI-004 |
| BR-053 | Une réponse importée est enregistrée en séparant sources personnelles et compléments généraux ; sans structure reconnue, elle est marquée « non structurée ». | M04 | V | PRD FR-AI-03 | TC-AI-009, TC-AI-010 |
| BR-054 | Une citation est « vérifiée » uniquement si elle désigne un extrait effectivement fourni dans le prompt. | M04 | V | ADR-020 | TC-AI-011 |
| BR-055 | ACADEX n'accède jamais automatiquement à ChatGPT, Gemini ou à une conversation externe ; il ouvre un onglet et copie dans le presse-papiers uniquement sur action de l'utilisateur. | M04 | V | AI_ARCHITECTURE §1 | TC-AI-007 |
| BR-056 | Au-delà du plafond quotidien local (remis à zéro à minuit dans le fuseau du profil) ou sur erreur 429, l'assistant bascule vers le pont manuel. | M04 | V | TRD §2.4 | TC-AI-018, TC-AI-019 |
| BR-057 | Les flashcards et questions issues d'une réponse IA sont créées avec `origin = ai_imported` après un aperçu éditable validé par l'utilisateur. | M04, M07 | R | — | TC-AI-013, TC-ASSESS-005 |
| BR-058 | Une clé API n'est jamais renvoyée au navigateur, journalisée ni exportée. | M04, M09 | V | SECURITY §3 | TC-SET-007, TC-SET-009 |

## 5. Planification

| ID | Règle | Modules | Statut | Source | Vérifiée par |
| :--- | :--- | :--- | :--- | :--- | :--- |
| BR-060 | Une exception porte sur une seule date et ne modifie jamais le créneau récurrent. | M05 | V | ADR-011 | TC-PLAN-002 |
| BR-061 | Deux créneaux récurrents actifs ne peuvent pas se chevaucher le même jour ; un changement de groupe définitif désactive l'ancien créneau et en crée un nouveau. | M05 | V (H pour le changement définitif) | API `upsertScheduleSlot` | TC-PLAN-001, TC-PLAN-004 |
| BR-062 | La date d'origine d'une exception correspond au jour de semaine du créneau et appartient au semestre ; une seule exception par créneau et par date. | M05 | V (unicité : ESR-12) / H (jour) | ADR-023 | TC-PLAN-003 |
| BR-063 | Une session proposée n'occupe qu'un intervalle libre : dans la fenêtre d'étude, hors cours effectifs, indisponibilités et sessions approuvées, avec 10 min de pause entre sessions. | M05 | V (pause : H) | PRD FR-PLAN-04 | TC-PLAN-008, TC-PLAN-009 |
| BR-064 | La charge d'un jour proposée par le système ne dépasse pas `daily_max_work_minutes`. | M05 | V | PRD FR-SET-02 | TC-PLAN-023 |
| BR-065 | Toute session créée ou déplacée par le système naît `proposed` ; seule une action de l'utilisateur la rend `approved`. | M05, M08 | V | ADR-005, PRD FR-PLAN-05 | TC-AUTO-006, TC-PLAN-019 |
| BR-066 | Régénérer des propositions ne supprime que les propositions non traitées de la plage. | M05 | H | — | TC-PLAN-012 |
| BR-067 | Une session approuvée non démarrée 2 h après sa fin devient `missed` (constat), et une proposition de report est créée. | M05, M08 | H | PRD FR-PLAN-05 | TC-PLAN-019 |
| BR-068 | Une tâche inachevée n'est jamais déplacée ni reportée sans décision explicite ; le statut `deferred` n'est posé que par l'utilisateur. | M05 | V | PRD FR-PLAN-05 | TC-PLAN-020, TC-PLAN-021 |
| BR-069 | Les propositions sont priorisées par le score déterministe de M05 §4 ; mêmes entrées ⇒ même sortie. | M05 | H | PRD FR-PLAN-04 | TC-PLAN-010, TC-PLAN-011 |
| BR-070 | Le périmètre d'un examen est son chapitre s'il est renseigné, sinon tous les chapitres de sa matière. | M05 | H | — | TC-PLAN-009 |
| BR-071 | Le déplacement manuel d'une session approuvée est une décision de l'utilisateur et ne nécessite pas d'approbation supplémentaire. | M05 | H | — | TC-PLAN-016 |
| BR-072 | Une session ne peut pas chevaucher un cours effectif ni une autre session approuvée. | M05 | H | — | TC-PLAN-016 |
| BR-073 | Une seule session peut être `in_progress` à la fois. | M05, M01 | H | — | TC-PLAN-017 |

## 6. Progression

| ID | Règle | Modules | Statut | Source | Vérifiée par |
| :--- | :--- | :--- | :--- | :--- | :--- |
| BR-080 | La lecture ne vaut pas maîtrise : sans tentative d'exercice ou de quiz, la maîtrise est plafonnée à 40 %. | M06 | V | ADR-006 | TC-PROG-001, TC-PROG-002 |
| BR-081 | Maîtrise = moyenne pondérée (S 20 %, E 35 %, Q 35 %, F 10 %) des composantes disponibles, renormalisée. | M06 | V | ADR-019 | TC-PROG-003, TC-PROG-004 |
| BR-082 | « Maîtrisé » exige M ≥ 80 % et au moins une tentative réussie (score ≥ 60 %). | M06 | V | PRD FR-PROG-02, ADR-019 | TC-PROG-003, TC-PROG-008 |
| BR-083 | L'utilisateur peut forcer « En cours », « Lu » ou « À réviser », jamais « Maîtrisé ». | M06 | H | — | TC-PROG-010, TC-PROG-011 |
| BR-084 | Un chapitre maîtrisé passe « À réviser » si M < 80, si aucune activité depuis 30 jours, ou si ≥ 5 de ses flashcards ont plus de 7 jours de retard ; il redevient « Maîtrisé » après une tentative réussie remplissant BR-082. | M06, M08 | H | — | TC-PROG-005, TC-PROG-006, TC-PROG-007 |
| BR-085 | Maîtrise d'une matière = moyenne des chapitres ; maîtrise du semestre = moyenne des matières pondérée par les crédits. | M06, M01 | H | — | TC-PROG-012, TC-DASH-009 |
| BR-086 | L'auto-évaluation prend l'une des valeurs 0, 25, 50, 75, 100 et ne lève jamais le plafond de BR-080. | M06 | V (plafond) / H (échelle) | API `updateSelfRating` | TC-PROG-009 |
| BR-087 | Une leçon n'est « lue » que par action explicite ; ouvrir un document ou une note ne marque rien. | M02, M06 | H | ADR-006 | TC-ACAD-010 |

## 7. Évaluations

| ID | Règle | Modules | Statut | Source | Vérifiée par |
| :--- | :--- | :--- | :--- | :--- | :--- |
| BR-090 | Score d'une tentative = points obtenus / points possibles × 100 ; une question fermée vaut 1 point ; un exercice ouvert vaut la somme de son barème. | M07 | H | — | TC-ASSESS-010 |
| BR-091 | Une tentative soumise est immuable. | M07 | H | — | TC-ASSESS-012 |
| BR-092 | Réponse courte : comparaison après normalisation (minuscules, sans accents, espaces multiples réduits, ponctuation finale retirée) ; numérique : |réponse − attendu| ≤ tolérance, virgule ou point décimal acceptés. | M07 | H | — | TC-ASSESS-003 |
| BR-093 | QCM à choix multiples : tout-ou-rien. | M07 | H | — | TC-ASSESS-009 |
| BR-094 | Planification des flashcards selon SM-2 simplifié (M07 §5). | M07 | V (principe) / H (paramètres) | PRD FR-ASSESS-04 | TC-ASSESS-015, TC-ASSESS-016, TC-ASSESS-017 |
| BR-095 | Une validation pratique est une tentative soumise d'un quiz, d'une série d'exercices ou d'un examen blanc du chapitre. | M07, M06 | V | DATABASE_SCHEMA §3.13 | TC-ASSESS-013 |
| BR-096 | Une évaluation sans question ne peut pas être lancée. | M07 | H | — | TC-ASSESS-002 |
| BR-097 | Supprimer une évaluation supprime ses questions et tentatives et déclenche le recalcul de la maîtrise du chapitre. | M07 | H | DATABASE_SCHEMA §3.12 | TC-ASSESS-013 |

## 8. Automatisation

| ID | Règle | Modules | Statut | Source | Vérifiée par |
| :--- | :--- | :--- | :--- | :--- | :--- |
| BR-100 | Une même règle n'agit qu'une fois par `dedup_key`. | M08 | V | DATABASE_SCHEMA §3.15 | TC-AUTO-005 |
| BR-101 | Les actions modifiant le calendrier ou créant du contenu d'étude exigent une approbation ; notifications et constats factuels sont exécutés directement. | M08 | V | PRD FR-AUTO-05 | TC-AUTO-006, TC-AUTO-007 |
| BR-102 | Toute action automatique est journalisée. | M08 | V | PRD FR-AUTO-05 | TC-AUTO-008 |
| BR-103 | Les automatisations fonctionnent sans aucun LLM. | M08 | V | PRD Module 8 | TC-AUTO-016 |
| BR-104 | Une notification d'une même règle sur une même cible n'est pas répétée avant 24 h. | M08 | H | — | TC-AUTO-005 |

## 9. Paramètres, données et notifications

| ID | Règle | Modules | Statut | Source | Vérifiée par |
| :--- | :--- | :--- | :--- | :--- | :--- |
| BR-110 | L'export contient toutes les données métier et les fichiers originaux, et aucun secret. | M09 | V | SECURITY §6 | TC-SET-009 |
| BR-111 | La suppression du compte exige mot de passe et phrase de confirmation ; elle est irréversible et purge Storage puis l'utilisateur. | M09 | V (phrase) / H (mot de passe) | SECURITY §6 | TC-SET-014, TC-SET-015 |
| BR-112 | Stockage en UTC ; calculs de jour (aujourd'hui, J-n, 48 h) dans le fuseau du profil (défaut `Africa/Conakry`). | Tous | V | TRD §1 | TC-DASH-001, TC-ASSESS-015, TC-SET-001 |
| BR-113 | Interface et contenus système en français dans le MVP. | Tous | V | README | TC-SET-005 |
| BR-114 | Thème par défaut : Sombre. | M09 | V | DATABASE_SCHEMA §3.1 | TC-SET-004 |
| BR-120 | Un e-mail n'est envoyé que pour un examen à J-3/J-1, si Resend est configuré et l'option activée, et ne contient aucun extrait de document. | M08, M09 | V (déclencheurs) / H (contenu) | PRD FR-AUTO-03 | TC-AUTO-013 |
