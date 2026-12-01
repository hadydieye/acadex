# M05 — Planificateur intelligent (`planner`)

> Annexe du [Cahier des charges](../CAHIER_DES_CHARGES.md). Préfixe : `PLAN`. Références : [PRD Module 5](../PRD.md), [DATABASE_SCHEMA §3.9–3.11](../DATABASE_SCHEMA.md), [API_SPECIFICATION §2.4](../API_SPECIFICATION.md), ADR-005, ADR-011.

---

## 1. Objectifs et utilité

Donner une vision **unique et réaliste** du temps disponible : cours UGANC (avec reports, annulations, changements de groupe), devoirs, examens, tickets professionnels et indisponibilités personnelles ; puis **proposer** des sessions de travail que l'étudiant valide. Le système propose, l'utilisateur décide (ADR-005, BR-065).

## 2. Écrans

| ID | Route | Objectif |
| :--- | :--- | :--- |
| SCR-PLAN-01 | `/planner` | Calendrier unifié FullCalendar (vues Jour, Semaine par défaut sur desktop, Mois, Liste par défaut sur mobile) ; panneau « Propositions » ; bouton « Générer des propositions » |
| SCR-PLAN-02 | `/planner/timetable` | Emploi du temps type : grille hebdomadaire des créneaux récurrents (CM/TD/TP), actif/inactif, groupe, salle |
| SCR-PLAN-03 | `/planner/tasks` | Liste des tâches : onglets Toutes / Devoirs / Examens / Tickets pro / Personnelles ; filtres statut, matière, échéance |
| SCR-PLAN-04 | `/planner/availability` | Fenêtre d'étude quotidienne, indisponibilités récurrentes, indisponibilités ponctuelles |
| SCR-PLAN-05 | Modale « Exception de cours » | Reporter / Annuler / Changer de groupe / Changer de salle pour une date |
| SCR-PLAN-06 | Modale « Session » | Créer / modifier / démarrer / terminer une session |
| SCR-PLAN-07 | Modale « Reprogrammer » | Proposer un nouveau créneau à une session manquée ou une tâche inachevée |

### Légende du calendrier
| Élément | Rendu |
| :--- | :--- |
| Cours effectif | Bloc plein couleur matière, icône type (CM/TD/TP), groupe, salle |
| Cours modifié | Badge « Reporté », « Groupe B », « Salle X » ; l'emplacement d'origine d'un cours reporté/annulé affiché barré et estompé |
| Session approuvée | Bloc à bordure champagne ; état d'exécution en icône |
| Session proposée | Bloc pointillé couleur information, actions Valider / Modifier / Rejeter au survol ou à l'appui long |
| Échéance | Marqueur « toute la journée » avec badge catégorie (Devoir, Examen, Ticket) |
| Indisponibilité | Hachures neutres |

## 3. Exigences fonctionnelles

| ID | Exigence | Priorité | Réf. existante |
| :--- | :--- | :--- | :--- |
| FR-PLAN-001 | Créer, modifier, activer/désactiver et supprimer des créneaux récurrents (matière, jour 1–7, début, fin, CM/TD/TP, groupe, salle) ; refuser un chevauchement avec un autre créneau actif (BR-061). | P0 | PRD FR-PLAN-01, API `upsertScheduleSlot` |
| FR-PLAN-002 | Enregistrer pour une date donnée : report (nouvelle date + horaires), annulation, changement de groupe (nouveau groupe, horaires optionnels), changement de salle ; une seule exception par créneau et par date (BR-062). | P0 | PRD FR-PLAN-02, API `recordScheduleException` |
| FR-PLAN-003 | Changement de groupe **définitif** : désactiver l'ancien créneau à partir d'une date et créer le nouveau, en conservant l'historique. | P0 | PRD FR-PLAN-02, ADR-011 |
| FR-PLAN-004 | Annuler ou modifier une exception enregistrée. | P0 | — (CAM-06) |
| FR-PLAN-005 | Calculer les cours effectifs sur une plage de dates (créneaux actifs + exceptions) — calcul partagé par le Dashboard, le calendrier et le générateur. | P0 | ADR-011 |
| FR-PLAN-006 | Créer, modifier, terminer et supprimer des tâches : devoirs, examens (avec matière et chapitre ou toute la matière), tickets pro (référence externe, priorité, estimation, échéance), tâches personnelles. | P0 | PRD FR-PLAN-03, API `upsertTask` |
| FR-PLAN-007 | Définir la fenêtre d'étude quotidienne (heure de début/fin par jour de semaine) et des indisponibilités récurrentes et ponctuelles. | P0 | PRD FR-PLAN-03, FR-SET-02 — ESR-03, ESR-07 |
| FR-PLAN-008 | Générer des propositions de sessions sur une plage (défaut 7 jours, max 14) selon l'algorithme déterministe §4 ; afficher le résumé (N propositions, éléments non planifiables avec raison). | P0 | PRD FR-PLAN-04, API `generateStudyProposals` |
| FR-PLAN-009 | Pour chaque proposition : Valider, Modifier (horaire/durée) puis valider, ou Rejeter ; action « Tout valider » avec confirmation récapitulative. | P0 | PRD FR-PLAN-05, API `respondToStudyProposal` |
| FR-PLAN-010 | Créer manuellement une session (directement `approved`, `source = manual`). | P0 | DATABASE_SCHEMA §3.11 |
| FR-PLAN-011 | Déplacer/redimensionner une session approuvée par glisser-déposer (action utilisateur explicite) avec contrôle de conflit (BR-072). | P0 | — |
| FR-PLAN-012 | Démarrer, terminer (avec minutes réelles, ajustables) et déclarer manquée une session ; une seule session `in_progress` à la fois (BR-073). | P0 | PRD FR-DASH-02 — CAM-07 |
| FR-PLAN-013 | Marquer automatiquement `missed` une session approuvée non démarrée 2 h après sa fin, puis créer une proposition de report (BR-067, AUTO-R03). | P0 | PRD FR-PLAN-05 |
| FR-PLAN-014 | Reprogrammer une tâche inachevée : proposer des sessions de travail avant l'échéance et, sur décision explicite, déplacer l'échéance (statut `deferred`) ; jamais d'application silencieuse (BR-068). | P0 | PRD FR-PLAN-05 |
| FR-PLAN-015 | Afficher le calendrier unifié (cours effectifs, sessions, propositions, échéances, indisponibilités) en vues Jour/Semaine/Mois/Liste. | P0 | IMPLEMENTATION_PLAN Phase 4 |
| FR-PLAN-016 | Signaler la surcharge : une journée dont la charge (sessions approuvées + proposées) dépasse `daily_max_work_minutes` est marquée en avertissement. | P0 | PRD FR-SET-02 |
| FR-PLAN-017 | Examens sur plusieurs chapitres choisis individuellement (table d'association). | P1 | — ESR-10 |
| FR-PLAN-018 | Export iCalendar (.ics) des cours et sessions approuvées. | P2 | — |

## 4. Algorithme de proposition (déterministe)

**Entrées** : plage `[début, fin]` (≤ 14 jours) ; profil : fenêtre d'étude, `default_session_minutes` (L, défaut 50), pause fixe 10 min, `daily_max_work_minutes` (C, défaut 480) ; données du semestre courant non archivé.

**Étape 0 — Nettoyage** : supprimer les sessions `proposed` non traitées dont `starts_at` est dans la plage (BR-066). Les sessions `approved` et `rejected` ne sont jamais touchées.

**Étape 1 — Occupé** : pour chaque jour, union de : cours effectifs (FR-PLAN-005), indisponibilités, sessions approuvées, et pour aujourd'hui l'intervalle `[00:00, maintenant + 30 min]`.

**Étape 2 — Libre** : fenêtre d'étude du jour moins l'occupé ; ne garder que les intervalles ≥ L.

**Étape 3 — Besoins** (une ligne = un besoin de N sessions avant une date limite) :

| Source | Condition | Nombre de sessions N | Date limite |
| :--- | :--- | :--- | :--- |
| Examen | Tâche `exam` non `done`, échéance ≤ fin + 14 j ; pour chaque chapitre du périmètre (BR-070) avec maîtrise M < objectif T | `clamp(ceil((T − M) / 20), 1, 4)` moins les sessions déjà approuvées sur ce chapitre avant l'examen | Veille de l'examen |
| Devoir / Ticket pro | Tâche `homework`/`pro_ticket`/`personal` non `done` avec `estimated_minutes` | `ceil(reste / L)` où reste = estimation − minutes réelles des sessions terminées liées − minutes des sessions approuvées futures liées | `due_at` (ou fin de plage si absente) |
| Chapitre à réviser | Statut « À réviser » | 1 | fin de plage |
| Chapitre non étudié | Leçon passée depuis > 48 h et chapitre « Non commencé » | 1 | fin de plage |

**Étape 4 — Score de priorité** `S = W × (0,6 × U + 0,4 × G)`
- U (urgence) selon jours restants d jusqu'à la date limite : d ≤ 1 → 100 ; ≤ 3 → 80 ; ≤ 7 → 60 ; ≤ 14 → 40 ; sinon 20.
- G (écart) : chapitres → `max(0, T − M)` ; tâches → urgent 100, high 75, medium 50, low 25.
- W (poids) : examen 1,0 ; devoir 0,9 ; ticket pro 0,9 ; personnelle 0,6 ; à réviser 0,7 ; non étudié 0,6.

**Étape 5 — Placement glouton** : trier les besoins par S décroissant, puis date limite croissante, puis identifiant. Pour chaque session requise, choisir le **premier** intervalle libre avant la date limite qui respecte : durée L ; pause de 10 min avec toute session adjacente ; charge du jour + L ≤ C ; au plus 2 sessions par chapitre et par jour. Retirer l'intervalle utilisé de l'espace libre.

**Étape 6 — Résultat** : insérer les sessions `approval_status = proposed`, `source = planner_suggestion`, titrées « Révision — {chapitre} » ou « Travail — {tâche} ». Les besoins non satisfaits sont retournés avec la raison (« Pas de créneau libre avant l'examen du 12/01 : il manque 2 sessions »). Une notification `planner_proposal` résume le résultat.

Propriété exigée : **mêmes entrées ⇒ même sortie** (testable unitairement).

## 5. Données et contrats

- Tables : `schedule_slots`, `schedule_exceptions`, `tasks`, `study_sessions` (existantes). **À ajouter** : `availability_blocks` (ESR-03 : `day_of_week` ou `date_start/date_end`, `start_time`, `end_time`, `label`, `kind` récurrent/ponctuel), fenêtre d'étude par jour dans `profiles` (ESR-07), `task_chapters` (ESR-10, P1). Contrainte unique `(schedule_slot_id, original_date)` sur `schedule_exceptions` (ESR-12).
- Server Actions existantes : `upsertScheduleSlot`, `recordScheduleException`, `upsertTask`, `generateStudyProposals`, `respondToStudyProposal`. **Manquantes** (CAM-06, CAM-07) : `deleteScheduleSlot`, `deactivateSlotFrom` (changement définitif), `deleteScheduleException`, `deleteTask`, `createStudySession`, `updateStudySession`, `startStudySession`, `completeStudySession`, `markSessionMissed`, `deleteStudySession`, `approveAllProposals`, `upsertAvailabilityBlock`, `deleteAvailabilityBlock`, `rescheduleTask`.
- Règles : BR-060 à BR-073, BR-112.

## 6. États de l'interface

| Écran | Vide | Chargement | Erreur |
| :--- | :--- | :--- | :--- |
| Calendrier sans emploi du temps | Carte « Saisissez votre emploi du temps type pour que le planificateur connaisse vos cours. » | Squelette de grille | Bandeau + Réessayer |
| Génération | — | Bouton `pending` « Calcul des créneaux… » | Message ; aucune proposition partielle insérée (transaction) |
| Génération sans besoin | « Rien à planifier sur cette période : aucun examen proche, aucune tâche ouverte, aucun chapitre à réviser. » | — | — |
| Tâches | « Aucune tâche. » + Ajouter | Squelettes | idem |

## 7. Erreurs

| Code | Cas | Message |
| :--- | :--- | :--- |
| `SLOT_OVERLAP` | BR-061 | « Ce créneau chevauche {matière} le {jour} {heures}. » |
| `EXCEPTION_DAY_MISMATCH` | BR-062 | « Le {date} n'est pas un {jour du créneau}. » |
| `EXCEPTION_EXISTS` | Une exception existe déjà pour cette date | « Une modification existe déjà pour ce cours à cette date. Modifiez-la. » |
| `SESSION_CONFLICT` | BR-072 | « Cette session chevauche {élément}. » |
| `SESSION_ALREADY_RUNNING` | BR-073 | « Terminez d'abord la session en cours. » |
| `PROPOSAL_ALREADY_HANDLED` | Proposition déjà traitée | « Cette proposition a déjà été traitée. » |
| `RANGE_TOO_LARGE` | Plage > 14 jours | « La génération est limitée à 14 jours. » |

## 8. Critères d'acceptation

| AC | FR | Étant donné | Quand | Alors | TC | Niveau |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| AC-PLAN-001 | FR-PLAN-001 | un créneau actif lundi 08:00–10:00 | il crée lundi 09:00–11:00 | la création est refusée (`SLOT_OVERLAP`) | TC-PLAN-001 | I |
| AC-PLAN-002 | FR-PLAN-002 | le créneau du lundi | il reporte le cours du lundi 12/01 au mercredi 14/01 14:00–16:00 | le 12/01 n'a plus ce cours (origine barrée) et le 14/01 l'affiche avec « Reporté » ; la grille récurrente est inchangée | TC-PLAN-002 | E2E |
| AC-PLAN-003 | FR-PLAN-002 | le créneau du lundi | il saisit une exception pour le mardi 13/01 | refus `EXCEPTION_DAY_MISMATCH` | TC-PLAN-003 | U |
| AC-PLAN-004 | FR-PLAN-003 | TD Groupe A le jeudi | il passe définitivement au Groupe B (vendredi 10:00) à partir du 15/01 | avant le 15/01 le calendrier affiche le TD A ; à partir du 15/01 le TD B ; l'ancien créneau est inactif mais conservé | TC-PLAN-004 | I |
| AC-PLAN-005 | FR-PLAN-004 | un cours annulé par erreur | il supprime l'exception | le cours réapparaît à son horaire d'origine | TC-PLAN-005 | E2E |
| AC-PLAN-006 | FR-PLAN-005 | un créneau et une exception `room_changed` | le calcul des cours effectifs s'exécute pour la semaine | le cours de cette date porte la nouvelle salle, les autres l'ancienne | TC-PLAN-006 | U |
| AC-PLAN-007 | FR-PLAN-006 | le formulaire de tâche, catégorie Ticket pro | il saisit « JIRA-142 », priorité haute, 120 min, échéance vendredi | la tâche est enregistrée avec `external_ticket_ref = JIRA-142` | TC-PLAN-007 | E2E |
| AC-PLAN-008 | FR-PLAN-007 | une indisponibilité récurrente samedi 08:00–13:00 | il génère des propositions | aucune proposition le samedi entre 08:00 et 13:00 | TC-PLAN-008 | U |
| AC-PLAN-009 | FR-PLAN-008 | un cours reporté libérant lundi 08:00–10:00 et un examen à J+5 avec un chapitre à 30 % (objectif 80 %) | il génère des propositions | au moins une session de révision de ce chapitre est proposée dans un créneau libre avant l'examen, éventuellement lundi 08:00 | TC-PLAN-009 | U |
| AC-PLAN-010 | FR-PLAN-008 | des données identiques | la génération est exécutée deux fois | les deux résultats sont identiques (mêmes créneaux, même ordre) | TC-PLAN-010 | U |
| AC-PLAN-011 | FR-PLAN-008 | un examen imminent (J+1) et un ticket pro priorité moyenne (J+6) et un seul créneau libre | il génère | le créneau est attribué à la révision de l'examen ; le ticket figure dans « non planifiable » avec raison | TC-PLAN-011 | U |
| AC-PLAN-012 | FR-PLAN-008 | une session approuvée et 2 propositions non traitées dans la plage | il régénère | la session approuvée est intacte ; les 2 anciennes propositions sont remplacées | TC-PLAN-012 | I |
| AC-PLAN-013 | FR-PLAN-009 | une proposition 10:00–10:50 | il la modifie en 11:00–12:00 puis valide | la session est `approved` à 11:00–12:00 | TC-PLAN-013 | E2E |
| AC-PLAN-014 | FR-PLAN-009 | 5 propositions | il clique « Tout valider » | une confirmation récapitule les 5 sessions ; après confirmation, les 5 sont `approved` | TC-PLAN-014 | E2E |
| AC-PLAN-015 | FR-PLAN-010 | le calendrier | il crée une session manuelle | elle est `approved`, `source = manual` | TC-PLAN-015 | I |
| AC-PLAN-016 | FR-PLAN-011 | une session approuvée | il la fait glisser sur un cours effectif | le déplacement est refusé (`SESSION_CONFLICT`) et la session revient à sa place | TC-PLAN-016 | E2E |
| AC-PLAN-017 | FR-PLAN-012 | une session `in_progress` | il démarre une autre session | refus `SESSION_ALREADY_RUNNING` | TC-PLAN-017 | I |
| AC-PLAN-018 | FR-PLAN-012 | une session démarrée à 10:00 | il la termine à 10:42 | `execution_status = completed`, `actual_minutes = 42` (modifiable), `progress_records.total_study_minutes` du chapitre augmente de 42 | TC-PLAN-018 | I |
| AC-PLAN-019 | FR-PLAN-013 | une session approuvée 08:00–08:50, jamais démarrée | le cron s'exécute à 11:00 | elle est `missed` et une proposition `automation_reschedule` existe, plus une notification ; aucune session approuvée n'a été créée | TC-PLAN-019 | I |
| AC-PLAN-020 | FR-PLAN-014 | un devoir en retard | il choisit « Reprogrammer » et accepte un nouveau créneau sans changer l'échéance | une session approuvée est créée ; l'échéance et le statut de la tâche sont inchangés | TC-PLAN-020 | E2E |
| AC-PLAN-021 | FR-PLAN-014 | le même devoir | il déplace explicitement l'échéance | `due_at` est mis à jour et `status = deferred` ; une entrée de journal trace l'ancienne échéance | TC-PLAN-021 | I |
| AC-PLAN-022 | FR-PLAN-015 | une semaine avec cours, sessions, propositions et échéances | il passe de la vue Semaine à la vue Liste sur mobile | tous les éléments sont présents dans les deux vues avec leurs légendes | TC-PLAN-022 | E2E |
| AC-PLAN-023 | FR-PLAN-016 | `daily_max_work_minutes = 240` et 5 sessions de 50 min approuvées le même jour | il ouvre le calendrier | ce jour est marqué en surcharge | TC-PLAN-023 | E2E |
| AC-PLAN-024 | FR-PLAN-017 | un examen couvrant les chapitres 2 et 4 | il génère | seules des révisions des chapitres 2 et 4 sont proposées pour cet examen | TC-PLAN-024 | U |
| AC-PLAN-025 | FR-PLAN-018 | des sessions approuvées | il exporte en .ics | le fichier s'importe dans un agenda standard avec les bons horaires (fuseau Africa/Conakry) | TC-PLAN-025 | M |

## 9. Dépendances
M02 (matières/chapitres, semestre courant), M06 (maîtrise et statuts pour les besoins), M08 (sessions manquées, rappels), M01 (affichage du jour), M09 (préférences de planning).
