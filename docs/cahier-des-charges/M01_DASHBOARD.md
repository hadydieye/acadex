# M01 — Dashboard (`dashboard`)

> Annexe du [Cahier des charges](../CAHIER_DES_CHARGES.md). Préfixe : `DASH`. Référence : [PRD Module 1](../PRD.md).

---

## 1. Objectifs et utilité

Le Dashboard est la page d'accueil (`/`). Il répond en moins de 10 secondes de lecture à trois questions : **Qu'est-ce que je dois faire aujourd'hui ? Où suis-je en retard ? Où en est ma maîtrise ?** Il n'invente aucune donnée : chaque indicateur est calculé à partir des modules sources, et chaque carte mène à l'écran où l'on agit.

## 2. Structure de l'écran (SCR-DASH-01)

Ordre vertical sur mobile ; grille 12 colonnes à partir de 1024 px.

| Zone | Contenu | Largeur desktop |
| :--- | :--- | :--- |
| Z1 En-tête (halo Aurora) | Salutation « Bonjour {prénom} », date du jour en toutes lettres (fuseau `Africa/Conakry`), libellé du semestre courant, actions rapides | 12 |
| Z2 Priorités du jour | Liste ordonnée (max 7) des éléments à traiter aujourd'hui | 8 |
| Z3 Indicateurs | 4 tuiles chiffrées | 4 |
| Z4 Aujourd'hui | Cours effectifs + sessions approuvées du jour, en chronologie | 6 |
| Z5 Prochaines échéances (J+7) | Devoirs, examens, tickets pro | 6 |
| Z6 Matières à risque | Max 5 matières | 6 |
| Z7 Progression | Jauge semestre + barres par matière | 6 |
| Z8 Propositions en attente | Sessions `proposed` et automatisations `pending_approval` | 6 |
| Z9 Reprendre | 3 derniers éléments modifiés (leçon, note, document) | 6 |
| Z10 Activité récente | 10 derniers événements | 12 |

## 3. Exigences fonctionnelles

| ID | Exigence | Priorité | Réf. existante |
| :--- | :--- | :--- | :--- |
| FR-DASH-001 | Afficher les cours **effectifs** du jour : créneaux récurrents actifs du jour de la semaine, après application des exceptions (annulé → masqué ; reporté → affiché à sa nouvelle date ; changement de groupe/salle → nouvelles valeurs). | P0 | PRD FR-DASH-01 |
| FR-DASH-002 | Afficher les sessions d'étude approuvées du jour avec leur état d'exécution et un bouton « Démarrer » / « Terminer ». | P0 | PRD FR-DASH-01, FR-DASH-02 |
| FR-DASH-003 | Afficher les échéances des 7 prochains jours (tâches `todo`/`in_progress` avec `due_at` ≤ J+7), triées par date, avec badge de catégorie et de priorité. | P0 | PRD FR-DASH-01 |
| FR-DASH-004 | Calculer et afficher la liste « Priorités du jour » selon l'algorithme §4.1. | P0 | — (mission §5.1) |
| FR-DASH-005 | Afficher 4 indicateurs : maîtrise du semestre, chapitres maîtrisés / total, chapitres à réviser, tâches en retard. | P0 | PRD FR-DASH-03 |
| FR-DASH-006 | Afficher les matières à risque selon la règle §4.3. | P0 | — (mission §5.1) |
| FR-DASH-007 | Afficher la jauge de maîtrise du semestre et la maîtrise par matière (barre + objectif `target_mastery_pct`). | P0 | PRD FR-DASH-03 |
| FR-DASH-008 | Afficher le nombre et la liste courte des propositions en attente (sessions `proposed`, `automation_logs.pending_approval`) avec actions Valider / Rejeter en ligne. | P0 | PRD FR-DASH-03 |
| FR-DASH-009 | Afficher « Reprendre » : les 3 leçons, notes ou documents les plus récemment **modifiés** (`updated_at`). | P0 | PRD FR-DASH-04 (adapté, voir ECART-11) |
| FR-DASH-010 | Afficher les documents récents (5 derniers importés) avec leur statut d'extraction. | P0 | — (mission §5.1) |
| FR-DASH-011 | Afficher l'activité récente (10 événements) agrégée à partir des horodatages des entités (§4.5). | P1 | — (mission §5.1) |
| FR-DASH-012 | Actions rapides : « Importer un document », « Nouvelle session d'étude », « Réviser maintenant » (ouvre la file de flashcards dues), « Nouvelle tâche ». | P0 | PRD FR-DASH-02 |
| FR-DASH-013 | Chaque zone se charge indépendamment (streaming) : l'échec d'une zone n'empêche pas l'affichage des autres. | P0 | TRD §3 (Suspense) |

## 4. Règles de calcul

### 4.1 Priorités du jour (FR-DASH-004)
Liste déterministe, recalculée à chaque chargement, composée dans cet ordre de groupes puis triée à l'intérieur de chaque groupe :

| Rang | Groupe | Condition d'inclusion | Tri interne |
| :--- | :--- | :--- | :--- |
| 1 | Examens imminents | Tâche `exam` non `done`, `due_at` ≤ J+3 | `due_at` croissant |
| 2 | Retards | Tâche non `done` avec `due_at` < maintenant | `priority` (urgent > high > medium > low), puis `due_at` |
| 3 | Échéances du jour | Tâche non `done`, `due_at` aujourd'hui | `due_at` |
| 4 | Sessions du jour | Session `approved` et `planned`, `starts_at` aujourd'hui | `starts_at` |
| 5 | Flashcards dues | ≥ 1 flashcard avec `next_review_at` ≤ maintenant | regroupées en une ligne « N cartes à réviser » |
| 6 | Chapitres à réviser | Chapitres en statut « À réviser » | maîtrise croissante |

Troncature à 7 éléments ; lien « Voir tout » vers le Planificateur. Chaque élément porte une action directe (Ouvrir, Démarrer, Réviser).

### 4.2 Indicateurs (FR-DASH-005)
- **Maîtrise du semestre** : voir BR-085 (moyenne des maîtrises matières pondérée par `credits`). Affichée en `%` entier, `tabular-nums`.
- **Chapitres maîtrisés** : nombre de chapitres du semestre courant au statut `mastered` / nombre total de chapitres du semestre courant.
- **Chapitres à réviser** : nombre de chapitres au statut « À réviser » (voir ECART-01).
- **Tâches en retard** : tâches non `done` avec `due_at` < maintenant (toutes catégories).

### 4.3 Matières à risque (FR-DASH-006)
Une matière du semestre courant est « à risque » si au moins une condition est vraie :
1. Un examen de la matière est dans ≤ 14 jours **et** sa maîtrise < `target_mastery_pct`.
2. Plus de 30 % de ses chapitres sont en statut « À réviser » ou « Non commencé » alors que la date du jour a dépassé 50 % de la durée du semestre.
3. Au moins une tâche de la matière est en retard.

Tri : examen le plus proche, puis écart (`target_mastery_pct − maîtrise`) décroissant. Chaque ligne affiche la ou les raisons en clair (ex. « Examen dans 6 j — maîtrise 52 % / objectif 80 % »).

### 4.4 Conditions d'affichage
- Sans semestre courant défini : Z3, Z6, Z7 sont remplacées par une carte « Définissez votre semestre courant » (lien vers Gestion académique).
- Z8 n'apparaît que s'il existe ≥ 1 proposition.
- Z4 affiche « Aucun cours aujourd'hui » si vide (jour sans cours), et non un état d'erreur.

### 4.5 Activité récente (FR-DASH-011)
Union des 10 derniers événements parmi : document importé (`documents.created_at`), note modifiée (`notes.updated_at`), tentative d'évaluation (`assessment_attempts.created_at`, voir ESR-02), session terminée, réponse IA importée (`ai_responses.created_at`). Aucune table d'activité dédiée n'est créée (hypothèse H-10).

## 5. Données manipulées
`schedule_slots`, `schedule_exceptions`, `study_sessions`, `tasks`, `progress_records`, `chapters`, `subjects`, `semesters`, `documents`, `notes`, `lessons`, `flashcards`, `automation_logs`, `notifications`. Lecture seule, à l'exception des actions en ligne qui appellent les Server Actions des modules propriétaires (`respondToStudyProposal`, actions de sessions — voir CAM-07, CAM-08).

**Contrat manquant** : un service de lecture agrégé `getDashboardSnapshot()` n'est pas spécifié (CAM-02). Il doit être un service RSC en lecture seule, sans Server Action.

Règles métier : BR-065, BR-067, BR-068, BR-080, BR-084, BR-085, BR-112.

## 6. États de l'interface

| Zone | Chargement | Vide | Erreur |
| :--- | :--- | :--- | :--- |
| Toutes | Squelette de la forme de la carte (pas de spinner plein écran) | Message spécifique + action (ex. Z5 : « Aucune échéance dans les 7 jours. » + « Ajouter une tâche ») | Carte avec « Impossible de charger cette section. » + Réessayer ; les autres zones restent affichées |
| Premier lancement (aucune année) | — | Écran d'accueil d'onboarding : « Configurez votre année universitaire » (voir parcours P03) | — |

## 7. Erreurs possibles
| Cas | Comportement |
| :--- | :--- |
| Échec d'une requête de zone | Isolée par `ErrorBoundary` de zone, journalisée Sentry |
| Validation d'une proposition déjà traitée ailleurs | Toast « Cette proposition a déjà été traitée. » + rafraîchissement de Z8 |
| Démarrage d'une session alors qu'une autre est `in_progress` | Refus : « Terminez d'abord la session en cours. » (BR-073) |

## 8. Critères d'acceptation

| AC | FR | Étant donné | Quand | Alors | TC | Niveau |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| AC-DASH-001 | FR-DASH-001 | un créneau récurrent le lundi 08:00 et une exception `cancelled` pour ce lundi | il ouvre le Dashboard ce lundi | le cours n'apparaît pas dans Z4 | TC-DASH-001 | U |
| AC-DASH-002 | FR-DASH-001 | une exception `postponed` du lundi vers le mercredi 14:00 | il ouvre le Dashboard le mercredi | le cours apparaît à 14:00 avec le badge « Reporté » | TC-DASH-002 | U |
| AC-DASH-003 | FR-DASH-002 | une session approuvée aujourd'hui 10:00–10:50 | il clique « Démarrer » | `execution_status` passe à `in_progress` et un chronomètre s'affiche | TC-DASH-003 | E2E |
| AC-DASH-004 | FR-DASH-003 | des tâches à J+2, J+7 et J+8 | il ouvre le Dashboard | seules les tâches J+2 et J+7 apparaissent, dans cet ordre | TC-DASH-004 | I |
| AC-DASH-005 | FR-DASH-004 | un examen à J+2, une tâche en retard et 12 flashcards dues | il ouvre le Dashboard | l'ordre est : examen, tâche en retard, « 12 cartes à réviser » | TC-DASH-005 | U |
| AC-DASH-006 | FR-DASH-004 | 10 éléments prioritaires | il ouvre le Dashboard | 7 sont affichés avec un lien « Voir tout » | TC-DASH-006 | U |
| AC-DASH-007 | FR-DASH-005 | 2 tâches en retard dont une `done` | il ouvre le Dashboard | la tuile « Tâches en retard » affiche 1 | TC-DASH-007 | I |
| AC-DASH-008 | FR-DASH-006 | une matière avec examen à J+10, maîtrise 52 %, objectif 80 % | il ouvre le Dashboard | la matière figure dans Z6 avec la raison « Examen dans 10 j — maîtrise 52 % / objectif 80 % » | TC-DASH-008 | U |
| AC-DASH-009 | FR-DASH-007 | matières A (3 crédits, 60 %) et B (6 crédits, 90 %) | il ouvre le Dashboard | la jauge du semestre affiche 80 % | TC-DASH-009 | U |
| AC-DASH-010 | FR-DASH-008 | une session `proposed` | il clique « Valider » dans Z8 | la session devient `approved`, disparaît de Z8 et apparaît dans Z4 si elle est aujourd'hui | TC-DASH-010 | E2E |
| AC-DASH-011 | FR-DASH-009 | 5 notes modifiées à des heures différentes | il ouvre le Dashboard | Z9 affiche les 3 plus récemment modifiées | TC-DASH-011 | I |
| AC-DASH-012 | FR-DASH-010 | un document en `processing` | il ouvre le Dashboard | Z10/« Documents récents » l'affiche avec le badge « En traitement » | TC-DASH-012 | E2E |
| AC-DASH-013 | FR-DASH-011 | un document importé puis une note modifiée | il ouvre le Dashboard | l'activité récente liste la note puis le document | TC-DASH-013 | I |
| AC-DASH-014 | FR-DASH-012 | le Dashboard ouvert | il clique « Importer un document » | la modale d'import du Centre documentaire s'ouvre | TC-DASH-014 | E2E |
| AC-DASH-015 | FR-DASH-013 | la requête de la zone Progression échoue (simulée) | il ouvre le Dashboard | Z7 affiche l'erreur et Réessayer ; Z2 et Z4 sont affichées normalement | TC-DASH-015 | E2E |
| AC-DASH-016 | FR-DASH-005 | aucun semestre courant | il ouvre le Dashboard | la carte « Définissez votre semestre courant » remplace les indicateurs | TC-DASH-016 | E2E |

## 9. Dépendances
M02 (hiérarchie, semestre courant), M03 (documents récents), M05 (cours, sessions, tâches), M06 (maîtrise, statuts), M07 (flashcards dues, tentatives), M08 (propositions d'automatisation).
