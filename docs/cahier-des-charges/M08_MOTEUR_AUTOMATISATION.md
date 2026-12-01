# M08 — Moteur d'automatisation (`automation`)

> Annexe du [Cahier des charges](../CAHIER_DES_CHARGES.md). Préfixe : `AUTO`. Références : [PRD Module 8](../PRD.md), [ARCHITECTURE §4.4](../ARCHITECTURE.md), [TRD §2.2](../TRD.md), [DATABASE_SCHEMA §3.15](../DATABASE_SCHEMA.md).

---

## 1. Objectifs et utilité

Repérer ce que l'étudiant risque d'oublier (chapitre non travaillé, session manquée, examen proche, cartes en retard) et **préparer** les actions utiles (rappel, proposition de report, flashcards tirées des notes) — sans IA payante et sans jamais modifier le planning ou le contenu sans accord (BR-101, BR-103).

## 2. Infrastructure d'exécution

| Élément | Spécification |
| :--- | :--- |
| Point d'entrée | `POST /api/cron/automation` protégé par `Authorization: Bearer <CRON_SECRET>` (existant) |
| Déclencheur principal | **Workflow GitHub Actions planifié toutes les heures** (`schedule: '7 * * * *'`) appelant l'endpoint. Motif : le plan Vercel Hobby n'autorise qu'une exécution quotidienne des crons (ECART-03). |
| Déclencheur de secours | Cron Vercel quotidien (02:30 UTC) vers le même endpoint |
| Événements | Les modules publient dans la file PGMQ `automation_jobs` (ex. `note_saved`, `attempt_submitted`) ; les messages sont consommés au passage du cron (latence maximale ≈ 1 h, acceptée — H-13) |
| Idempotence | Chaque exécution d'une règle sur une cible produit une clé `dedup_key` unique dans `automation_logs` ; une clé déjà présente n'est pas ré-exécutée (BR-100) |
| Durée | Une exécution traite les règles par lots et s'arrête proprement avant la limite de durée de la fonction ; le reste est repris au passage suivant |
| Effet de bord utile | L'appel horaire maintient l'activité de la base Supabase (le plan gratuit met en pause un projet inactif 7 jours — ECART-04) |

## 3. Catalogue des règles

Légende « Approbation » : **Non** = action exécutée directement (notification, marquage factuel) ; **Oui** = l'action est préparée avec `status = pending_approval` et n'est appliquée qu'après clic de l'utilisateur.

| Code | `rule_code` | Déclencheur | Condition | Action | Approbation | `dedup_key` | Priorité |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| AUTO-R01 | `UNSTUDIED_CHAPTER_48H` | Cron horaire | Leçon avec `scheduled_date` passée depuis > 48 h, dont le chapitre n'a ni note, ni session terminée, ni leçon lue | Notification `late_alert` « Le cours du {date} sur {chapitre} n'a pas encore été travaillé » + lien « Planifier une session » | Non | `R01:{chapterId}:{lessonId}` | P0 |
| AUTO-R02 | `OVERDUE_TASK` | Cron horaire | Tâche non `done`, `due_at` < maintenant | Notification `late_alert` + action « Reprogrammer » (ouvre SCR-PLAN-07) | Non (la reprogrammation elle-même est validée par l'utilisateur) | `R02:{taskId}:{due_at}` | P0 |
| AUTO-R03 | `MISSED_SESSION` | Cron horaire | Session `approved`, `planned`, `ends_at` + 2 h < maintenant | Marquer `missed` (fait constaté) ; créer une session `proposed` `source = automation_reschedule` au prochain créneau libre (algorithme M05 §4, étapes 1–2 et 5) ; notification `planner_proposal` | Oui (pour la nouvelle session) | `R03:{sessionId}` | P0 |
| AUTO-R04 | `FLASHCARDS_DUE` | Cron quotidien 06:00 Conakry | ≥ 1 carte due | Notification `reminder` « {N} cartes à réviser aujourd'hui » | Non | `R04:{date}` | P0 |
| AUTO-R05 | `CHAPTER_TO_REVIEW` | Cron quotidien | Conditions M06 §4.3 point 3 | Passage du chapitre à « À réviser » + notification | Non (changement d'état dérivé, réversible) | `R05:{chapterId}:{date}` | P0 |
| AUTO-R06 | `EXAM_REMINDER` | Cron horaire | Examen à J-7, J-3, J-1 (jours locaux) | Notification `reminder` avec maîtrise des chapitres du périmètre ; e-mail Resend à J-3 et J-1 si configuré (P1) | Non | `R06:{taskId}:{J-n}` | P0 (e-mail P1) |
| AUTO-R07 | `FLASHCARDS_FROM_NOTES` | Message `note_saved` | Note contenant des blocs Définition/Théorème ou des lignes « terme : définition » sous un titre « Définitions »/« Vocabulaire », non encore convertis | Préparer les flashcards (§4) | Oui (aperçu éditable) | `R07:{noteId}:{hash du bloc}` | P0 |
| AUTO-R08 | `QUIZ_FROM_DEFINITIONS` | Cron quotidien | Chapitre avec ≥ 4 définitions extraites et aucun quiz `deterministic_rule` à jour | Préparer un quiz de choix uniques (§4) | Oui | `R08:{chapterId}:{hash des définitions}` | P1 |
| AUTO-R09 | `UNCLASSIFIED_DOCUMENT` | Cron quotidien | Document `ready`, `classification_confirmed = false` depuis > 72 h | Notification `reminder` « {N} documents à classer » | Non | `R09:{date}` | P0 |
| AUTO-R10 | `STORAGE_QUOTA` | Cron quotidien + après chaque import | Usage ≥ 80 % puis ≥ 95 % du quota | Notification `system` | Non | `R10:{seuil}:{mois}` | P0 |
| AUTO-R11 | `STUCK_EXTRACTION` | Cron horaire | Documents `queued`/`processing` depuis > 10 min | Réveil du worker (`POST /process`) ; au-delà de 3 tentatives → `failed` `TIMEOUT` | Non | `R11:{documentId}:{tentative}` | P0 |
| AUTO-R12 | `PROGRESS_RECOMPUTE` | Cron quotidien + messages `attempt_submitted`/`lesson_read` en échec | Chapitres dont le recalcul a échoué ou dont la dernière activité date d'hier | `recomputeChapterProgress` | Non | `R12:{chapterId}:{date}` | P0 |
| AUTO-R13 | `ABANDONED_UPLOAD_PURGE` | Cron quotidien | Document `uploaded` depuis > 24 h | Supprimer la ligne et l'objet Storage éventuel | Non | `R13:{documentId}` | P0 |
| AUTO-R14 | `NOTIFICATION_PURGE` | Cron quotidien | Notifications lues > 90 jours | Suppression | Non | `R14:{date}` | P1 |
| AUTO-R15 | `TASK_DUE_REMINDER` | Cron horaire | Devoir ou ticket pro dû dans 24 h, non `done` | Notification `reminder` | Non | `R15:{taskId}` | P0 |

## 4. Génération déterministe de flashcards et de quiz

**Flashcards (AUTO-R07)** à partir de l'arbre Tiptap :
| Source | Recto | Verso |
| :--- | :--- | :--- |
| Callout `Définition` dont la 1re ligne contient un terme en gras ou « Terme : … » | « Définir : {terme} » | Texte de la définition (Markdown) |
| Callout `Théorème` avec titre | « Énoncer : {titre} » | Énoncé |
| Élément de liste « terme : définition » sous un titre contenant « Définitions » ou « Vocabulaire » | « Définir : {terme} » | définition |

Une carte identique (même recto normalisé dans le même chapitre) n'est jamais proposée deux fois.

**Quiz (AUTO-R08)** : pour un chapitre ayant n ≥ 4 définitions, une question de choix unique par définition : « Quel terme correspond à la définition suivante : {définition} ? » ; bonne réponse = terme ; 3 distracteurs = les 3 termes suivants dans l'ordre alphabétique (circulaire) ; ordre des options trié alphabétiquement. Résultat identique pour des notes identiques.

## 5. Écran (SCR-AUTO-01 `/automations`)

| Onglet | Contenu | Actions |
| :--- | :--- | :--- |
| En attente | Actions `pending_approval` groupées par type, avec aperçu (sessions proposées, flashcards, quiz) | Approuver, Modifier puis approuver, Ignorer ; Approuver tout (avec récapitulatif) |
| Journal | 100 dernières entrées `automation_logs` : date, règle, cible, statut, détail | Filtre par règle et statut |
| Règles | Catalogue en lecture : description, fréquence, dernière exécution, nombre d'actions sur 7 jours | Activer/désactiver une règle (P1, ESR-14) |

## 6. Exigences fonctionnelles

| ID | Exigence | Priorité | Réf. existante |
| :--- | :--- | :--- | :--- |
| FR-AUTO-001 | Exposer l'endpoint cron sécurisé et l'exécuter toutes les heures via GitHub Actions, avec secours quotidien Vercel. | P0 | TRD §2.2 — ECART-03 |
| FR-AUTO-002 | Implémenter les règles P0 du catalogue §3 de façon déterministe, sans appel à un LLM. | P0 | PRD FR-AUTO-01 à 04 |
| FR-AUTO-003 | Garantir l'idempotence : deux exécutions successives ne créent ni doublon de notification ni doublon de proposition. | P0 | ARCHITECTURE §4.4 |
| FR-AUTO-004 | Toute action modifiant le calendrier ou créant du contenu d'étude est créée en `pending_approval` et n'est appliquée qu'après approbation explicite. | P0 | PRD FR-AUTO-05, ADR-005 |
| FR-AUTO-005 | Journaliser chaque action (règle, cible, statut, charge utile) dans `automation_logs`. | P0 | PRD FR-AUTO-05 |
| FR-AUTO-006 | Écran SCR-AUTO-01 avec approbation unitaire et groupée, journal filtrable. | P0 | — |
| FR-AUTO-007 | Générer les flashcards depuis les notes selon §4 (AUTO-R07). | P0 | PRD FR-AUTO-04 |
| FR-AUTO-008 | Générer des quiz depuis les définitions selon §4 (AUTO-R08). | P1 | PRD FR-AUTO-04 |
| FR-AUTO-009 | Envoyer un e-mail Resend pour les examens à J-3 et J-1 lorsque Resend est configuré et l'option activée ; l'e-mail ne contient aucun contenu de document (BR-120). | P1 | PRD FR-AUTO-03, OPEN-003 |
| FR-AUTO-010 | Activer/désactiver individuellement les règles non critiques. | P1 | — ESR-14 |
| FR-AUTO-011 | Les tâches de maintenance (R11, R12, R13) ne peuvent pas être désactivées. | P0 | — |

## 7. Données et contrats
- `automation_logs`, `notifications` (existants), file PGMQ `automation_jobs` (existante). `automation_settings` (ESR-14, P1).
- **Manquants** (CAM-10) : `approveAutomationAction(logId, edits?)`, `dismissAutomationAction(logId)`, `approveAllPending(ruleCode?)`, `markNotificationRead`, `markAllNotificationsRead`, `listAutomationLogs`.
- Workflow `.github/workflows/automation-cron.yml` (absent de DEVOPS — ECART-03).
- Règles : BR-100 à BR-104, BR-065, BR-067.

## 8. États et erreurs
| Situation | Comportement |
| :--- | :--- |
| Aucune action en attente | « Rien à valider. » |
| Proposition devenue invalide (créneau désormais occupé) | À l'approbation : refus `SESSION_CONFLICT`, l'entrée passe à `dismissed` avec motif, une nouvelle proposition est calculée au passage suivant |
| Échec d'une règle | Les autres règles continuent ; erreur journalisée (Sentry) ; message rejoué jusqu'à 3 fois (PGMQ `vt = 60 s`) |
| Appel cron sans secret / mauvais secret | `401`, aucune exécution |
| Resend indisponible | Notification interne conservée ; `email_sent = false` ; pas de nouvelle tentative au-delà de 3 |

## 9. Critères d'acceptation

| AC | FR | Étant donné | Quand | Alors | TC | Niveau |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| AC-AUTO-001 | FR-AUTO-001 | l'endpoint cron | il est appelé sans en-tête `Authorization` | réponse 401 et aucune entrée de journal | TC-AUTO-001 | I |
| AC-AUTO-002 | FR-AUTO-001 | le workflow planifié | il est exécuté manuellement (`workflow_dispatch`) | l'endpoint répond 200 avec `{ executedRules, generatedNotifications }` | TC-AUTO-002 | M |
| AC-AUTO-003 | FR-AUTO-002 | une leçon du lundi 08:00 sans activité sur son chapitre | le cron s'exécute le mercredi 09:00 | une notification R01 est créée | TC-AUTO-003 | U |
| AC-AUTO-004 | FR-AUTO-002 | la même leçon avec une note créée mardi | le cron s'exécute mercredi | aucune notification R01 | TC-AUTO-004 | U |
| AC-AUTO-005 | FR-AUTO-003 | une tâche en retard | le cron s'exécute deux fois de suite | une seule notification R02 existe | TC-AUTO-005 | I |
| AC-AUTO-006 | FR-AUTO-004 | une session manquée | le cron s'exécute | la nouvelle session est `proposed` et l'entrée de journal est `pending_approval` ; aucune session `approved` nouvelle | TC-AUTO-006 | I |
| AC-AUTO-007 | FR-AUTO-004 | l'entrée R03 en attente | il clique Approuver | la session passe `approved` et l'entrée `approved` | TC-AUTO-007 | E2E |
| AC-AUTO-008 | FR-AUTO-005 | une exécution produisant 3 actions | il ouvre le Journal | 3 lignes avec règle, cible, statut et date | TC-AUTO-008 | E2E |
| AC-AUTO-009 | FR-AUTO-006 | 4 propositions de flashcards en attente | il clique « Approuver tout » | un récapitulatif s'affiche puis les 4 sont créées | TC-AUTO-009 | E2E |
| AC-AUTO-010 | FR-AUTO-007 | une note avec un callout Définition « **Gradient** : vecteur des dérivées partielles » | la règle R07 s'exécute | une proposition « Définir : Gradient » / « vecteur des dérivées partielles » est en attente | TC-AUTO-010 | U |
| AC-AUTO-011 | FR-AUTO-007 | la carte déjà approuvée | la note est réenregistrée sans changement du bloc | aucune nouvelle proposition | TC-AUTO-011 | U |
| AC-AUTO-012 | FR-AUTO-008 | un chapitre avec 5 définitions (A, B, C, D, E) | R08 s'exécute | 5 questions ; la question sur B a pour distracteurs C, D, E ; deux exécutions donnent le même quiz | TC-AUTO-012 | U |
| AC-AUTO-013 | FR-AUTO-009 | un examen à J-3, Resend configuré | le cron s'exécute | un e-mail est envoyé, `email_sent = true`, et son contenu ne contient aucun extrait de document | TC-AUTO-013 | I |
| AC-AUTO-014 | FR-AUTO-010 | la règle R04 désactivée | le cron quotidien s'exécute avec des cartes dues | aucune notification R04 | TC-AUTO-014 | I |
| AC-AUTO-015 | FR-AUTO-011 | l'écran Règles | il tente de désactiver R13 | l'interrupteur est absent ou désactivé avec la mention « maintenance obligatoire » | TC-AUTO-015 | E2E |
| AC-AUTO-016 | FR-AUTO-002 | aucune clé IA et aucune connexion réseau sortante hors Supabase/Resend | toutes les règles P0 s'exécutent | toutes produisent leurs résultats attendus | TC-AUTO-016 | I |

## 10. Dépendances
M05 (sessions, tâches, algorithme de créneaux), M06 (recalcul et statuts), M07 (création des flashcards/quiz), M03 (documents à classer, extraction bloquée), M00 (notifications), GitHub Actions, PGMQ, Resend (optionnel).
