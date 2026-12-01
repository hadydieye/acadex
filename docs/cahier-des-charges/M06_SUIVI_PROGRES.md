# M06 — Suivi des progrès (`progress`)

> Annexe du [Cahier des charges](../CAHIER_DES_CHARGES.md). Préfixe : `PROG`. Références : [PRD Module 6](../PRD.md), ADR-006, OPEN-004, [DATABASE_SCHEMA §3.13](../DATABASE_SCHEMA.md), [API_SPECIFICATION §2.5](../API_SPECIFICATION.md).

---

## 1. Objectifs et utilité

Mesurer la **maîtrise réelle**, pas l'impression de maîtrise. Avoir lu un chapitre ne prouve pas qu'on sait l'utiliser : la progression distingue donc la **lecture** (activité) de la **maîtrise** (preuve par la pratique), conformément à ADR-006.

## 2. Écrans

| ID | Route | Contenu |
| :--- | :--- | :--- |
| SCR-PROG-01 | `/progress` | Jauge du semestre ; tableau des matières (maîtrise, objectif, écart, % leçons lues, répartition des statuts en barre empilée) ; graphique barres « maîtrise par matière vs objectif » |
| SCR-PROG-02 | `/progress/subjects/[id]` | Liste des chapitres : statut, maîtrise, composantes (auto-éval., exercices, quiz, flashcards), validation pratique oui/non, minutes d'étude, dernière activité ; graphique barres par chapitre avec ligne d'objectif |
| SCR-PROG-03 | Panneau chapitre (tiroir) | Détail du calcul en clair, historique des tentatives, auto-évaluation, actions « Marquer comme lu », « Marquer à réviser », « S'entraîner » |

## 3. Les cinq états d'avancement d'un chapitre

| État affiché | Valeur technique | Définition | Couleur sémantique |
| :--- | :--- | :--- | :--- |
| **Non commencé** | `not_started` | Aucune leçon lue, aucune note, aucune session terminée, aucune tentative | Neutre |
| **En cours** | `in_progress` | Au moins une activité, mais toutes les leçons ne sont pas lues | Information |
| **Lu** | `reviewed` (actuel) → `read` (proposé) | Toutes les leçons du chapitre (≥ 1) sont lues, ou l'utilisateur a marqué le chapitre comme lu ; conditions de maîtrise non remplies | Secondaire (champagne) |
| **À réviser** | `to_review` (**absent du schéma**, ECART-01) | Voir §4.3 | Avertissement |
| **Maîtrisé** | `mastered` | Maîtrise ≥ 80 % **et** au moins une validation pratique réussie (BR-082) | Succès |

## 4. Règles de calcul

### 4.1 Composantes (par chapitre, 0–100)
| Composante | Symbole | Poids | Calcul |
| :--- | :--- | :--- | :--- |
| Auto-évaluation | S | 20 % | Dernière valeur déclarée (0, 25, 50, 75, 100 — BR-086) |
| Exercices | E | 35 % | Moyenne des scores de la **dernière** tentative de chaque évaluation `exercise_set` du chapitre |
| Quiz | Q | 35 % | Moyenne des scores de la dernière tentative de chaque `quiz` et `mock_exam` du chapitre |
| Flashcards | F | 10 % | Rétention lissée : à chaque révision, `F ← round(0,8 × F + 0,2 × (qualité ≥ 2 ? 100 : 0))` |

Les poids proviennent de PRD FR-PROG-01 / OPEN-004 et sont centralisés dans la constante `MASTERY_WEIGHTS`.

### 4.2 Score de maîtrise M (BR-081)
1. Une composante est **disponible** si elle a au moins une donnée (E : ≥ 1 tentative d'exercice ; Q : ≥ 1 tentative de quiz ; F : ≥ 1 révision ; S : toujours disponible).
2. `M_brut = Σ(poids × valeur) / Σ(poids)` sur les composantes disponibles (renormalisation — **recommandation R-03 à valider**, alternative : composantes absentes comptées à 0).
3. **Plafond de lecture** (BR-080) : si aucune tentative d'exercice ou de quiz n'existe (`has_practical_validation = false`), `M = min(M_brut, 40)`.
4. Arrondi à 2 décimales en base, affichage en entier.

Exemples de référence (servent de cas de test TC-PROG-001 à 004) :
| S | E | Q | F | Validation | M |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 100 | — | — | — | non | 40 |
| 100 | — | — | 100 | non | 40 |
| 80 | — | 90 | — | oui | (16 + 31,5) / 0,55 = 86,36 |
| 50 | 40 | 60 | 70 | oui | (10 + 14 + 21 + 7) / 1 = 52 |

### 4.3 Transitions d'état (recalcul déclenché par : lecture de leçon, note enregistrée, session terminée, tentative soumise, révision de flashcard, auto-évaluation, cron quotidien)
Ordre d'évaluation :
1. Si le chapitre est marqué **À réviser** (manuellement ou automatiquement) et qu'aucune tentative réussie (≥ 60 %) n'a eu lieu depuis le marquage → reste **À réviser**.
2. Si M ≥ 80 et ≥ 1 tentative réussie (score ≥ 60 %, H-12) → **Maîtrisé**.
   - Sinon, si l'utilisateur a forcé **En cours** ou **Lu** (`status_override`, ESR-01) → l'état forcé s'applique jusqu'à ce que la condition « Maîtrisé » soit remplie ou que l'utilisateur retire le forçage.
3. Si le chapitre était **Maîtrisé** et que l'une des conditions suivantes est vraie → **À réviser** : M < 80 ; dernière activité > 30 jours ; ≥ 5 flashcards du chapitre en retard de plus de 7 jours.
4. Si toutes les leçons (≥ 1) sont lues ou si l'utilisateur a marqué « Lu » → **Lu**.
5. Si au moins une activité → **En cours**.
6. Sinon → **Non commencé**.

L'utilisateur peut forcer **En cours**, **Lu** ou **À réviser**, jamais **Maîtrisé** (BR-083).

### 4.4 Progression par leçon
| État | Condition |
| :--- | :--- |
| Non commencée | `is_read = false` et aucune note rattachée |
| En cours | au moins une note rattachée, `is_read = false` |
| Lue | `is_read = true` (action explicite, BR-087) |

La maîtrise n'est pas calculée par leçon (unité de maîtrise = chapitre, DATABASE_SCHEMA §3.13).

### 4.5 Agrégations (BR-085)
- **Matière** : maîtrise = moyenne arithmétique des M de ses chapitres ; avancement de lecture = leçons lues / leçons.
- **Semestre** : moyenne des maîtrises matières pondérée par `credits`.
- Une matière sans chapitre est exclue de l'agrégation (affichée « — »).

## 5. Exigences fonctionnelles

| ID | Exigence | Priorité | Réf. existante |
| :--- | :--- | :--- | :--- |
| FR-PROG-001 | Calculer M par chapitre selon §4.1–4.2 et le persister dans `progress_records.computed_mastery_pct` à chaque événement déclencheur. | P0 | PRD FR-PROG-01 |
| FR-PROG-002 | Appliquer le plafond de 40 % tant qu'aucune validation pratique n'existe. | P0 | PRD FR-PROG-02, ADR-006 |
| FR-PROG-003 | Dériver et persister l'état du chapitre selon §4.3 (5 états). | P0 | PRD FR-PROG-02 — ECART-01 |
| FR-PROG-004 | Permettre l'auto-évaluation sur 5 niveaux libellés, sans lever le plafond. | P0 | API `updateSelfRating` |
| FR-PROG-005 | Permettre de marquer manuellement un chapitre « Lu », « En cours » ou « À réviser » ; refuser « Maîtrisé » manuel. | P0 | — (BR-083) |
| FR-PROG-006 | Afficher la progression par leçon (§4.4), par chapitre et par matière, et la maîtrise du semestre. | P0 | PRD FR-PROG-03 |
| FR-PROG-007 | Afficher le détail du calcul d'un chapitre en langage clair (« Maîtrise plafonnée à 40 % : aucun exercice ni quiz réalisé »). | P0 | — (transparence) |
| FR-PROG-008 | Afficher les graphiques Recharts : maîtrise par matière vs objectif ; maîtrise par chapitre ; répartition des états. | P0 | PRD FR-PROG-03 |
| FR-PROG-009 | Afficher l'historique des tentatives d'un chapitre (date, évaluation, score, durée). | P0 | — (mission §5.6) — ESR-02 |
| FR-PROG-010 | Cumuler les minutes d'étude par chapitre à partir des sessions terminées. | P0 | DATABASE_SCHEMA `total_study_minutes` |
| FR-PROG-011 | Courbe d'évolution de la maîtrise dans le temps (instantanés quotidiens). | P1 | — ESR-13 |

## 6. Données et contrats
- `progress_records` (existant) ; `chapters.status` (valeurs à étendre, ECART-01) ; `assessment_attempts` (ESR-02) ; marqueur « à réviser manuel » et date de marquage (ESR-01 : `chapters.status_override` + `status_override_at`).
- Actions : `updateSelfRating` (existant). **Manquantes** : `setChapterStatusOverride`, service `recomputeChapterProgress(chapterId)` appelé par les autres modules (interface publique du module, ARCHITECTURE §1) — CAM-08.
- Règles : BR-080 à BR-087.

## 7. États de l'interface
| Situation | Rendu |
| :--- | :--- |
| Aucun chapitre | « La progression apparaîtra quand vous aurez créé des chapitres. » + lien Gestion académique |
| Chapitre plafonné | Jauge avec repère à 40 % et info-bulle « Faites un quiz ou un exercice pour dépasser 40 % » + bouton « S'entraîner » |
| Chargement | Squelettes de jauge et de graphiques |
| Erreur | Carte d'erreur par graphique ; les tableaux restent affichés |

## 8. Erreurs
| Code | Cas | Comportement |
| :--- | :--- | :--- |
| `INVALID_SELF_RATING` | Valeur hors {0,25,50,75,100} | Refus |
| `FORBIDDEN_STATUS` | Tentative de forcer « Maîtrisé » | Refus « La maîtrise se prouve par un exercice ou un quiz réussi. » |
| `RECOMPUTE_FAILED` | Échec du recalcul après un événement | L'événement source est conservé ; recalcul rejoué par le cron (AUTO-R12) |

## 9. Critères d'acceptation

| AC | FR | Étant donné | Quand | Alors | TC | Niveau |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| AC-PROG-001 | FR-PROG-002 | un chapitre avec toutes ses leçons lues et une auto-évaluation à 100 | le recalcul s'exécute | M = 40 et l'état est « Lu » | TC-PROG-001 | U |
| AC-PROG-002 | FR-PROG-002 | le même chapitre + 20 flashcards révisées « Facile » | le recalcul s'exécute | M reste 40 | TC-PROG-002 | U |
| AC-PROG-003 | FR-PROG-001 | S = 80, une tentative de quiz à 90 %, aucun exercice | le recalcul s'exécute | M = 86,36 et l'état est « Maîtrisé » | TC-PROG-003 | U |
| AC-PROG-004 | FR-PROG-001 | S = 50, E = 40, Q = 60, F = 70 | le recalcul s'exécute | M = 52 | TC-PROG-004 | U |
| AC-PROG-005 | FR-PROG-003 | un chapitre Maîtrisé | une nouvelle tentative à 30 % fait tomber M à 71 | l'état devient « À réviser » | TC-PROG-005 | U |
| AC-PROG-006 | FR-PROG-003 | un chapitre Maîtrisé sans activité depuis 31 jours | le cron quotidien s'exécute | l'état devient « À réviser » | TC-PROG-006 | I |
| AC-PROG-007 | FR-PROG-003 | un chapitre « À réviser » | une tentative réussie remonte M à 85 | l'état redevient « Maîtrisé » | TC-PROG-007 | U |
| AC-PROG-008 | FR-PROG-003 | M = 85 mais toutes les tentatives < 60 % (cas théorique avec S et F élevés) | le recalcul s'exécute | l'état n'est pas « Maîtrisé » | TC-PROG-008 | U |
| AC-PROG-009 | FR-PROG-004 | le panneau chapitre | il choisit « Je sais refaire seul » | `self_rating_pct = 75` et M est recalculé dans la limite du plafond | TC-PROG-009 | E2E |
| AC-PROG-010 | FR-PROG-005 | un chapitre « Lu » | il tente de le marquer « Maîtrisé » via l'action | refus `FORBIDDEN_STATUS` ; l'option n'est pas proposée dans l'interface | TC-PROG-010 | I |
| AC-PROG-011 | FR-PROG-005 | un chapitre Maîtrisé | il le marque « À réviser » | l'état est « À réviser » jusqu'à la prochaine tentative réussie | TC-PROG-011 | I |
| AC-PROG-012 | FR-PROG-006 | 2 matières (3 crédits à 60 %, 6 crédits à 90 %) | il ouvre SCR-PROG-01 | la jauge du semestre affiche 80 % | TC-PROG-012 | U |
| AC-PROG-013 | FR-PROG-006 | une leçon avec une note et non lue | il ouvre le chapitre | la leçon affiche « En cours » | TC-PROG-013 | E2E |
| AC-PROG-014 | FR-PROG-007 | un chapitre plafonné | il ouvre le détail | le texte « Maîtrise plafonnée à 40 % : aucun exercice ni quiz réalisé » est affiché | TC-PROG-014 | E2E |
| AC-PROG-015 | FR-PROG-008 | 3 matières | il ouvre SCR-PROG-01 | le graphique affiche 3 barres et la ligne d'objectif ; un tableau équivalent est disponible pour les lecteurs d'écran | TC-PROG-015 | E2E |
| AC-PROG-016 | FR-PROG-009 | 3 tentatives sur un chapitre | il ouvre le détail | les 3 tentatives sont listées de la plus récente à la plus ancienne avec score et durée | TC-PROG-016 | E2E |
| AC-PROG-017 | FR-PROG-010 | deux sessions terminées de 30 et 45 min sur un chapitre | il ouvre le détail | le chapitre affiche 75 min d'étude | TC-PROG-017 | I |
| AC-PROG-018 | FR-PROG-011 | 10 jours d'instantanés | il ouvre la courbe | 10 points sont affichés | TC-PROG-018 | E2E |

## 10. Dépendances
M02 (leçons lues, chapitres), M05 (minutes d'étude), M07 (tentatives, flashcards), M08 (recalcul quotidien, passage « À réviser »), M01 (affichage).
