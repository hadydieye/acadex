# Critères d'acceptation, stratégie de tests et définition de « terminé »

> Annexe du [Cahier des charges](../CAHIER_DES_CHARGES.md). Complète [TESTING_STRATEGY.md](../TESTING_STRATEGY.md) sans le contredire. Les critères d'acceptation détaillés (format **Étant donné / Quand / Alors**) figurent dans chaque annexe module (§ « Critères d'acceptation ») ; ce document en fixe les règles, la stratégie de test et le catalogue complet des cas de test.

---

## 1. Règles d'écriture des critères d'acceptation

1. Un critère (`AC-<MODULE>-NNN`) vérifie **une** exigence (`FR-…`), dans un contexte précis, avec un résultat **observable** (élément affiché, ligne en base, réponse HTTP, fichier produit).
2. Chaque critère est vérifié par **exactement un** cas de test de même numéro (`TC-<MODULE>-NNN`) ; un cas de test peut contenir plusieurs assertions.
3. Les critères des exigences non fonctionnelles (`AC-NFR-…`) indiquent la méthode et le seuil de mesure ([EXIGENCES_NON_FONCTIONNELLES](./EXIGENCES_NON_FONCTIONNELLES.md)).
4. Les règles métier (`BR-…`) sont vérifiées par les cas de test listés dans leur colonne « Vérifiée par » ([REGLES_METIER](./REGLES_METIER.md)).

## 2. Définition de « terminé » (Definition of Done)

Une fonctionnalité n'est **pas** terminée parce que son interface existe. Elle est terminée lorsque **toutes** les conditions suivantes sont réunies :

| # | Condition | Preuve |
| :- | :--- | :--- |
| 1 | Tous les critères d'acceptation de ses FR de priorité égale ou supérieure à la livraison sont vérifiés | Cas de test au vert en CI (ou procès-verbal pour les tests manuels `M`) |
| 2 | Les données sont réellement persistées et relues après rechargement | Assertion de relecture dans le test |
| 3 | Les règles métier associées sont appliquées côté serveur (pas uniquement dans l'interface) | Test d'intégration sur la Server Action |
| 4 | Les états de chargement, vide et erreur décrits dans l'annexe module sont implémentés | Test E2E ou capture de revue |
| 5 | Les permissions sont vérifiées (propriétaire seul) | Inclusion dans TC-NFR-SEC-002 |
| 6 | Fonctionne aux 3 tailles (mobile, tablette, desktop) | Projets Playwright |
| 7 | Accessibilité : 0 violation axe « serious/critical » sur les écrans concernés | TC-NFR-A11Y-007 |
| 8 | Aucune régression : suite complète au vert | CI |
| 9 | Documentation technique mise à jour si un contrat ou une table change (ESR/CAM) | Revue de PR |

## 3. Stratégie de tests

| Niveau | Code | Outil | Périmètre | Environnement |
| :--- | :--- | :--- | :--- | :--- |
| Unitaire | `U` | Vitest | Algorithmes purs : maîtrise, états, planificateur, SM-2, constructeur de prompt, parseur de réponses, génération déterministe, calculs du Dashboard, validations Zod | Node, sans base |
| Intégration | `I` | Vitest + PostgreSQL de test (Supabase CLI local) ; pytest pour le worker | Server Actions, RLS, FTS, transactions, cascade, PGMQ, webhooks, cron, extraction réelle sur fixtures | CI avec base éphémère |
| Bout en bout | `E2E` | Playwright | Parcours P01–P15, responsive, accessibilité (axe), clavier | Build de production + base de test ; projets Desktop 1440×900, Tablette 820×1180, Mobile 390×844 |
| Manuel | `M` | Procès-verbal | Restauration de sauvegarde, installation PWA, lecteurs d'écran, workflows planifiés réels | Preview / Production |

Catégories exigées par la mission et où elles sont couvertes :

| Catégorie | Couverture |
| :--- | :--- |
| Cas nominaux | Premier AC de chaque FR |
| Cas limites | Ex. TC-DOC-003 (51 Mo), TC-AI-004 (budget), TC-ASSESS-016 (plancher EF), TC-DASH-006 (troncature), TC-PLAN-023 (surcharge) |
| Cas d'erreur | Ex. TC-DOC-004, TC-DOC-026, TC-AI-010, TC-PLAN-001, TC-SET-012 |
| Permissions | TC-AUTH-003/004, TC-NFR-SEC-001 à 005, TC-NFR-SEC-010 |
| Cohérence des données | TC-ACAD-004, TC-ACAD-014, TC-DOC-014, TC-DOC-021, TC-NFR-REL-003 |
| Responsive | TC-NAV-001, TC-NFR-COMP-002 à 004, TC-UI-001 |
| Régression | Suite complète à chaque PR ; tout bogue corrigé ajoute un test reproduisant le bogue avant correction ; parcours P01–P15 rejoués avant chaque mise en production (`main`) |

Jeux de données : `seed:test` (minimal, déterministe, utilisé par U/I/E2E) et `seed:perf` (EMR, NFR). Fixtures documentaires du worker : `sample.pdf`, `scanned.pdf`, `partial_scan.pdf`, `encrypted.pdf`, `corrupted.pdf`, `cours.docx`, `slides.pptx`, `notes.txt`, `tableau.png`, `blank.png`, `fake.pdf` (exécutable renommé), `zipbomb.docx`.

Horloge : tous les tests dépendant du temps injectent une horloge (`now`) et le fuseau `Africa/Conakry` ; aucun test ne dépend de l'heure réelle.

Correspondance avec TESTING_STRATEGY : E2E-01 ↔ P02 (TC-AUTH-001/003) ; E2E-02 ↔ P04–P06 ; E2E-03 ↔ P07 ; E2E-04 ↔ P09 ; E2E-05 ↔ P11 ; E2E-06 ↔ P10.

## 4. Critères d'acceptation de la livraison MVP

Le MVP (version 1.0.0) est accepté lorsque :
1. 100 % des cas de test des exigences **P0** (FR, NFR, BR) sont au vert ou validés par procès-verbal.
2. Les 15 parcours P01–P15 sont rejoués avec succès sur les 3 tailles d'écran en Production.
3. Aucune API payante n'est appelée (TC-NFR-COST-001, TC-AI-021).
4. Un exercice de restauration complète a réussi (TC-NFR-REL-005).
5. Les décisions ouvertes bloquantes pour le MVP ([ECARTS §4](./ECARTS_ET_DECISIONS_OUVERTES.md#4-décisions-ouvertes)) sont tranchées et reportées dans DECISIONS.

## 5. Catalogue des cas de test

<!-- CATALOGUE:START -->
| TC | Vérifie | Exigence | Module | Priorité | Niveau | Scénario (Étant donné / Quand / Alors) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-AUTH-001 | AC-AUTH-001 | FR-AUTH-001 | M00 Socle | P0 | E2E | Étant donné le compte propriétaire provisionné ; quand il saisit ses identifiants corrects sur `/login` ; alors il est connecté et redirigé vers `/` ; aucune route `/register` ou `/signup` ne répond autrement qu'en 404 |
| TC-AUTH-002 | AC-AUTH-002 | FR-AUTH-001 | M00 Socle | P0 | I | Étant donné un visiteur ; quand il appelle l'API Supabase `signUp` avec la clé anon ; alors la requête est refusée (inscription désactivée) |
| TC-AUTH-003 | AC-AUTH-003 | FR-AUTH-002 | M00 Socle | P0 | E2E | Étant donné aucune session ; quand il ouvre `/planner` ; alors il est redirigé vers `/login?next=/planner` |
| TC-AUTH-004 | AC-AUTH-004 | FR-AUTH-002 | M00 Socle | P0 | I | Étant donné un utilisateur authentifié dont l'id ≠ `OWNER_USER_ID` ; quand il appelle `createSubject` ; alors la réponse est `{ ok:false, error.code:'FORBIDDEN' }` et aucune ligne n'est créée |
| TC-AUTH-005 | AC-AUTH-005 | FR-AUTH-003 | M00 Socle | P0 | U | Étant donné redirection vers `/login?next=https://evil.example` ; quand il se connecte ; alors il est redirigé vers `/` (chemin externe ignoré) |
| TC-AUTH-006 | AC-AUTH-006 | FR-AUTH-004 | M00 Socle | P0 | E2E | Étant donné le propriétaire sur SCR-AUTH-03 via un lien valide ; quand il saisit un mot de passe de 8 caractères ; alors le formulaire refuse avec « 12 caractères minimum » |
| TC-AUTH-007 | AC-AUTH-007 | FR-AUTH-005 | M00 Socle | P0 | E2E | Étant donné une session active ; quand il clique « Se déconnecter » ; alors il arrive sur `/login` et le bouton « précédent » du navigateur ne réaffiche aucune donnée protégée |
| TC-NAV-001 | AC-NAV-001 | FR-NAV-001 | M00 Socle | P0 | E2E | Étant donné l'application ouverte ; quand la largeur est 390 px, puis 800 px, puis 1440 px ; alors la barre inférieure à 5 entrées, puis la Sidebar en icônes, puis la Sidebar complète sont affichées |
| TC-NAV-002 | AC-NAV-002 | FR-NAV-002 | M00 Socle | P0 | E2E | Étant donné 3 notifications non lues ; quand il ouvre n'importe quelle page ; alors la cloche affiche « 3 » et le fil d'Ariane reflète la position |
| TC-SRCH-001 | AC-SRCH-001 | FR-SRCH-001 | M00 Socle | P0 | I | Étant donné un document `ready` contenant « matrice inversible » p. 4 et une note contenant « matrice » ; quand il recherche « matrice » ; alors les deux apparaissent, dans leurs groupes respectifs |
| TC-SRCH-002 | AC-SRCH-002 | FR-SRCH-002 | M00 Socle | P0 | E2E | Étant donné le même document ; quand il recherche « inversible » ; alors le résultat document affiche « p. 4 » et l'extrait avec le terme surligné |
| TC-SRCH-003 | AC-SRCH-003 | FR-SRCH-003 | M00 Socle | P0 | I | Étant donné une note contenant « Algèbre linéaire » ; quand il recherche « algebre » ; alors la note est trouvée |
| TC-SRCH-004 | AC-SRCH-004 | FR-SRCH-004 | M00 Socle | P1 | E2E | Étant donné des résultats dans 2 matières ; quand il filtre sur une matière ; alors seuls les résultats de cette matière restent |
| TC-NOTIF-001 | AC-NOTIF-001 | FR-NOTIF-001 | M00 Socle | P0 | E2E | Étant donné 35 notifications ; quand il ouvre le centre ; alors 30 sont affichées, la plus récente en haut, avec « Charger plus » |
| TC-NOTIF-002 | AC-NOTIF-002 | FR-NOTIF-002 | M00 Socle | P0 | E2E | Étant donné une notification non lue avec lien ; quand il clique sur la notification ; alors il est redirigé vers le lien et la notification est marquée lue |
| TC-NOTIF-003 | AC-NOTIF-003 | FR-NOTIF-003 | M00 Socle | P1 | I | Étant donné une notification lue datée de 91 jours ; quand le cron d'automatisation s'exécute ; alors elle est supprimée ; une non lue du même âge est conservée |
| TC-AUTH-008 | AC-AUTH-008 | FR-AUTH-006 | M00 Socle | P2 | E2E | Étant donné TOTP activé ; quand il se connecte avec le bon mot de passe ; alors un code TOTP est exigé avant l'accès |
| TC-DASH-001 | AC-DASH-001 | FR-DASH-001 | M01 Dashboard | P0 | U | Étant donné un créneau récurrent le lundi 08:00 et une exception `cancelled` pour ce lundi ; quand il ouvre le Dashboard ce lundi ; alors le cours n'apparaît pas dans Z4 |
| TC-DASH-002 | AC-DASH-002 | FR-DASH-001 | M01 Dashboard | P0 | U | Étant donné une exception `postponed` du lundi vers le mercredi 14:00 ; quand il ouvre le Dashboard le mercredi ; alors le cours apparaît à 14:00 avec le badge « Reporté » |
| TC-DASH-003 | AC-DASH-003 | FR-DASH-002 | M01 Dashboard | P0 | E2E | Étant donné une session approuvée aujourd'hui 10:00–10:50 ; quand il clique « Démarrer » ; alors `execution_status` passe à `in_progress` et un chronomètre s'affiche |
| TC-DASH-004 | AC-DASH-004 | FR-DASH-003 | M01 Dashboard | P0 | I | Étant donné des tâches à J+2, J+7 et J+8 ; quand il ouvre le Dashboard ; alors seules les tâches J+2 et J+7 apparaissent, dans cet ordre |
| TC-DASH-005 | AC-DASH-005 | FR-DASH-004 | M01 Dashboard | P0 | U | Étant donné un examen à J+2, une tâche en retard et 12 flashcards dues ; quand il ouvre le Dashboard ; alors l'ordre est : examen, tâche en retard, « 12 cartes à réviser » |
| TC-DASH-006 | AC-DASH-006 | FR-DASH-004 | M01 Dashboard | P0 | U | Étant donné 10 éléments prioritaires ; quand il ouvre le Dashboard ; alors 7 sont affichés avec un lien « Voir tout » |
| TC-DASH-007 | AC-DASH-007 | FR-DASH-005 | M01 Dashboard | P0 | I | Étant donné 2 tâches en retard dont une `done` ; quand il ouvre le Dashboard ; alors la tuile « Tâches en retard » affiche 1 |
| TC-DASH-008 | AC-DASH-008 | FR-DASH-006 | M01 Dashboard | P0 | U | Étant donné une matière avec examen à J+10, maîtrise 52 %, objectif 80 % ; quand il ouvre le Dashboard ; alors la matière figure dans Z6 avec la raison « Examen dans 10 j — maîtrise 52 % / objectif 80 % » |
| TC-DASH-009 | AC-DASH-009 | FR-DASH-007 | M01 Dashboard | P0 | U | Étant donné matières A (3 crédits, 60 %) et B (6 crédits, 90 %) ; quand il ouvre le Dashboard ; alors la jauge du semestre affiche 80 % |
| TC-DASH-010 | AC-DASH-010 | FR-DASH-008 | M01 Dashboard | P0 | E2E | Étant donné une session `proposed` ; quand il clique « Valider » dans Z8 ; alors la session devient `approved`, disparaît de Z8 et apparaît dans Z4 si elle est aujourd'hui |
| TC-DASH-011 | AC-DASH-011 | FR-DASH-009 | M01 Dashboard | P0 | I | Étant donné 5 notes modifiées à des heures différentes ; quand il ouvre le Dashboard ; alors Z9 affiche les 3 plus récemment modifiées |
| TC-DASH-012 | AC-DASH-012 | FR-DASH-010 | M01 Dashboard | P0 | E2E | Étant donné un document en `processing` ; quand il ouvre le Dashboard ; alors Z10/« Documents récents » l'affiche avec le badge « En traitement » |
| TC-DASH-013 | AC-DASH-013 | FR-DASH-011 | M01 Dashboard | P1 | I | Étant donné un document importé puis une note modifiée ; quand il ouvre le Dashboard ; alors l'activité récente liste la note puis le document |
| TC-DASH-014 | AC-DASH-014 | FR-DASH-012 | M01 Dashboard | P0 | E2E | Étant donné le Dashboard ouvert ; quand il clique « Importer un document » ; alors la modale d'import du Centre documentaire s'ouvre |
| TC-DASH-015 | AC-DASH-015 | FR-DASH-013 | M01 Dashboard | P0 | E2E | Étant donné la requête de la zone Progression échoue (simulée) ; quand il ouvre le Dashboard ; alors Z7 affiche l'erreur et Réessayer ; Z2 et Z4 sont affichées normalement |
| TC-DASH-016 | AC-DASH-016 | FR-DASH-005 | M01 Dashboard | P0 | E2E | Étant donné aucun semestre courant ; quand il ouvre le Dashboard ; alors la carte « Définissez votre semestre courant » remplace les indicateurs |
| TC-ACAD-001 | AC-ACAD-001 | FR-ACAD-001 | M02 Académique | P0 | E2E | Étant donné aucune année ; quand il crée « 2026-2027 » du 01/10/2026 au 31/07/2027 ; alors l'année existe et apparaît dans SCR-ACAD-02 |
| TC-ACAD-002 | AC-ACAD-002 | FR-ACAD-001 | M02 Académique | P0 | U | Étant donné le formulaire d'année ; quand il saisit une date de fin antérieure au début ; alors l'enregistrement est refusé avec un message sur le champ date de fin |
| TC-ACAD-003 | AC-ACAD-003 | FR-ACAD-002 | M02 Académique | P0 | I | Étant donné l'année 2026-2027 ; quand il crée « Semestre 1 » du 01/09/2026 au 31/01/2027 ; alors la création est refusée (`DATE_OUT_OF_RANGE`) |
| TC-ACAD-004 | AC-ACAD-004 | FR-ACAD-003 | M02 Académique | P0 | I | Étant donné S1 courant ; quand il définit S2 comme courant ; alors S2 est courant, S1 ne l'est plus, et il n'existe jamais deux semestres courants (contrainte unique) |
| TC-ACAD-005 | AC-ACAD-005 | FR-ACAD-004 | M02 Académique | P0 | I | Étant donné une matière « Probabilités » dans S1 ; quand il crée « probabilites » dans S1 ; alors la création est refusée (`DUPLICATE_NAME`) ; la même création dans S2 réussit |
| TC-ACAD-006 | AC-ACAD-006 | FR-ACAD-005 | M02 Académique | P0 | I | Étant donné une matière ; quand il crée un chapitre ; alors une ligne `progress_records` à 0 % existe pour ce chapitre et le statut est « Non commencé » |
| TC-ACAD-007 | AC-ACAD-007 | FR-ACAD-006 | M02 Académique | P0 | E2E | Étant donné chapitres C1, C2, C3 ; quand il déplace C3 en première position ; alors l'ordre persistant est C3, C1, C2 (`order_index` 1, 2, 3) après rechargement |
| TC-ACAD-008 | AC-ACAD-008 | FR-ACAD-006 | M02 Académique | P0 | E2E | Étant donné la liste de chapitres au clavier ; quand il sélectionne C2 et active « Monter » ; alors C2 passe en première position |
| TC-ACAD-009 | AC-ACAD-009 | FR-ACAD-007 | M02 Académique | P0 | I | Étant donné une leçon dans le chapitre C1 de la matière M ; quand il la déplace vers un chapitre d'une autre matière ; alors l'action est refusée ; le déplacement vers C2 de M réussit |
| TC-ACAD-010 | AC-ACAD-010 | FR-ACAD-008 | M02 Académique | P0 | I | Étant donné une leçon non lue ; quand il clique « Marquer comme lue » ; alors `is_read = true`, `last_studied_at` du chapitre est mis à jour et la maîtrise du chapitre ne dépasse pas 40 % sans évaluation |
| TC-ACAD-011 | AC-ACAD-011 | FR-ACAD-009 | M02 Académique | P0 | E2E | Étant donné l'éditeur ouvert ; quand il insère un bloc Définition et un lien vers « Cours1.pdf p. 3 » ; alors après rechargement, le bloc et le lien sont présents ; le lien ouvre l'aperçu du document à la page 3 |
| TC-ACAD-012 | AC-ACAD-012 | FR-ACAD-010 | M02 Académique | P0 | E2E | Étant donné une note ouverte ; quand il tape puis attend 2 s ; alors l'indicateur affiche « Enregistré à HH:MM » et `content_markdown` reflète le texte |
| TC-ACAD-013 | AC-ACAD-013 | FR-ACAD-011 | M02 Académique | P0 | E2E | Étant donné une matière avec 6 chapitres et 7 documents ; quand il demande sa suppression ; alors la modale liste les impacts chiffrés et le bouton reste désactivé tant que le nom exact n'est pas saisi |
| TC-ACAD-014 | AC-ACAD-014 | FR-ACAD-011 | M02 Académique | P0 | I | Étant donné la même matière ; quand il confirme la suppression ; alors chapitres, leçons, notes, évaluations et flashcards sont supprimés ; les 7 documents existent avec `subject_id = NULL` et leurs fichiers Storage sont intacts |
| TC-ACAD-015 | AC-ACAD-015 | FR-ACAD-011 | M02 Académique | P0 | I | Étant donné le semestre courant ; quand il tente de le supprimer ; alors la suppression est refusée (`CURRENT_ENTITY_DELETE`) |
| TC-ACAD-016 | AC-ACAD-016 | FR-ACAD-012 | M02 Académique | P0 | E2E | Étant donné un chapitre avec 4 leçons dont 3 lues ; quand il ouvre la matière ; alors le chapitre affiche « 3/4 leçons lues » |
| TC-ACAD-017 | AC-ACAD-017 | FR-ACAD-013 | M02 Académique | P1 | I | Étant donné une matière archivée ; quand il ouvre le Planificateur et lance une génération de propositions ; alors aucune proposition ne concerne cette matière ; la matière est consultable en lecture seule |
| TC-ACAD-018 | AC-ACAD-018 | FR-ACAD-014 | M02 Académique | P0 | E2E | Étant donné une note en cours d'édition et le réseau coupé ; quand il continue de taper puis recharge la page ; alors une bannière propose de restaurer le brouillon local ; « Restaurer » réinjecte le contenu |
| TC-ACAD-019 | AC-ACAD-019 | FR-ACAD-015 | M02 Académique | P2 | I | Étant donné un semestre S1 avec 5 matières ; quand il duplique sa structure vers S2 ; alors S2 contient 5 matières et leurs chapitres, sans notes ni progression |
| TC-DOC-001 | AC-DOC-001 | FR-DOC-001 | M03 Documents | P0 | E2E | Étant donné la modale d'import ; quand il dépose 3 fichiers valides (PDF, DOCX, PPTX) ; alors 3 lignes apparaissent et progressent indépendamment jusqu'à « En file » |
| TC-DOC-002 | AC-DOC-002 | FR-DOC-002 | M03 Documents | P0 | E2E | Étant donné un lot de 2 fichiers dont un `.doc` ; quand il lance l'import ; alors le `.doc` est marqué « Refusé — format non pris en charge » et l'autre fichier est importé |
| TC-DOC-003 | AC-DOC-003 | FR-DOC-002 | M03 Documents | P0 | U | Étant donné un fichier de 51 Mo ; quand il le sélectionne ; alors il est refusé avant tout appel au Storage |
| TC-DOC-004 | AC-DOC-004 | FR-DOC-002 | M03 Documents | P0 | I | Étant donné un fichier `cours.pdf` dont le contenu est un exécutable renommé ; quand il est traité par le worker ; alors le statut final est `failed` avec `UNSUPPORTED_FORMAT` |
| TC-DOC-005 | AC-DOC-005 | FR-DOC-003 | M03 Documents | P0 | E2E | Étant donné `algebre.pdf` déjà importé ; quand il importe le même fichier renommé `copie.pdf` ; alors la boîte de doublon s'affiche avec le titre et la date d'origine |
| TC-DOC-006 | AC-DOC-006 | FR-DOC-004 | M03 Documents | P0 | I | Étant donné un téléversement en cours ; quand il clique Annuler ; alors aucun objet n'est créé dans Storage et la ligne `documents` est supprimée |
| TC-DOC-007 | AC-DOC-007 | FR-DOC-005 | M03 Documents | P0 | E2E | Étant donné un PDF texte de 10 pages, worker actif ; quand il l'importe ; alors le badge passe à « Prêt » sans rechargement manuel et le sondage s'arrête |
| TC-DOC-008 | AC-DOC-008 | FR-DOC-006 | M03 Documents | P0 | I | Étant donné `slides.pptx` de 12 diapositives ; quand l'extraction se termine ; alors `structured_pages` contient 12 entrées numérotées 1 à 12 et `page_count = 12` |
| TC-DOC-009 | AC-DOC-009 | FR-DOC-006 | M03 Documents | P0 | I | Étant donné `scanned.pdf` (2 pages image) ; quand l'extraction se termine ; alors le texte OCR est présent pour les 2 pages |
| TC-DOC-010 | AC-DOC-010 | FR-DOC-007 | M03 Documents | P0 | I | Étant donné un document dont l'en-tête contient « Examen — Durée : 2 h — Barème » ; quand l'extraction se termine ; alors `document_type = annale_examen` ; l'utilisateur peut le changer en `td` |
| TC-DOC-011 | AC-DOC-011 | FR-DOC-008 | M03 Documents | P0 | I | Étant donné un chapitre « Matrices » et un PDF dont les 3 premières pages citent « matrice » 15 fois ; quand l'extraction se termine ; alors le bandeau propose ce chapitre ; `subject_id` et `chapter_id` restent NULL et `classification_confirmed = false` |
| TC-DOC-012 | AC-DOC-012 | FR-DOC-008 | M03 Documents | P0 | E2E | Étant donné le bandeau de suggestion ; quand il clique « Valider » ; alors `subject_id`/`chapter_id` prennent les valeurs suggérées et `classification_confirmed = true` |
| TC-DOC-013 | AC-DOC-013 | FR-DOC-009 | M03 Documents | P0 | E2E | Étant donné un document sans suggestion (score < 0,35) ; quand il choisit manuellement matière et chapitre ; alors le classement est enregistré et le document quitte « Non classés » |
| TC-DOC-014 | AC-DOC-014 | FR-DOC-009 | M03 Documents | P0 | U | Étant donné le formulaire de classement ; quand il choisit un chapitre n'appartenant pas à la matière choisie ; alors l'enregistrement est refusé (BR-037) |
| TC-DOC-015 | AC-DOC-015 | FR-DOC-010 | M03 Documents | P0 | I | Étant donné l'import depuis la page d'un chapitre ; quand il importe un PDF ; alors le document est rattaché à ce chapitre avec `classification_confirmed = true`, même si la suggestion diffère (la divergence est signalée) |
| TC-DOC-016 | AC-DOC-016 | FR-DOC-011 | M03 Documents | P0 | E2E | Étant donné un PDF prêt ; quand il ouvre `/documents/{id}?page=4` ; alors la visionneuse s'ouvre à la page 4 |
| TC-DOC-017 | AC-DOC-017 | FR-DOC-012 | M03 Documents | P0 | E2E | Étant donné un DOCX prêt ; quand il ouvre l'onglet « Texte extrait » ; alors le texte est affiché section par section, titres conservés |
| TC-DOC-018 | AC-DOC-018 | FR-DOC-013 | M03 Documents | P0 | I | Étant donné un document `failed` ; quand il clique « Relancer » ; alors le statut passe à `queued`, `extraction_error` est vidé, et le compteur de tentatives est réinitialisé |
| TC-DOC-019 | AC-DOC-019 | FR-DOC-014 | M03 Documents | P0 | I | Étant donné un document ; quand il renomme son titre ; alors `title` change, `original_filename` et le fichier Storage sont inchangés |
| TC-DOC-020 | AC-DOC-020 | FR-DOC-015 | M03 Documents | P0 | E2E | Étant donné un document ; quand il clique Télécharger ; alors le fichier téléchargé est identique octet pour octet à l'original (même SHA-256) |
| TC-DOC-021 | AC-DOC-021 | FR-DOC-016 | M03 Documents | P0 | I | Étant donné un document cité par une question ; quand il le supprime ; alors l'objet Storage et la ligne sont supprimés ; `questions.source_document_id` passe à NULL ; les citations historiques gardent le titre |
| TC-DOC-022 | AC-DOC-022 | FR-DOC-017 | M03 Documents | P0 | E2E | Étant donné 20 documents dont 4 non classés ; quand il active le filtre « Non classés » ; alors exactement 4 documents sont listés |
| TC-DOC-023 | AC-DOC-023 | FR-DOC-018 | M03 Documents | P0 | E2E | Étant donné un usage à 81 % du quota ; quand il ouvre la bibliothèque ; alors une alerte d'avertissement s'affiche avec l'espace restant |
| TC-DOC-024 | AC-DOC-024 | FR-DOC-018 | M03 Documents | P0 | I | Étant donné 10 Mo restants ; quand il importe un fichier de 12 Mo ; alors le fichier est refusé avec le message de quota |
| TC-DOC-025 | AC-DOC-025 | FR-DOC-019 | M03 Documents | P0 | I | Étant donné un PDF dont les pages 3 et 7 sont des images illisibles ; quand l'extraction se termine ; alors statut `ready`, avertissement `OCR_PARTIAL` listant les pages 3 et 7 |
| TC-DOC-026 | AC-DOC-026 | FR-DOC-006 | M03 Documents | P0 | I | Étant donné un PDF chiffré ; quand l'extraction se termine ; alors statut `failed`, code `PASSWORD_PROTECTED`, message dédié |
| TC-DOC-027 | AC-DOC-027 | FR-DOC-005 | M03 Documents | P0 | I | Étant donné le worker arrêté pendant `processing` ; quand 120 s s'écoulent puis le worker redémarre ; alors le message est relu et le document atteint `ready` sans action utilisateur |
| TC-DOC-028 | AC-DOC-028 | FR-DOC-020 | M03 Documents | P1 | E2E | Étant donné 3 documents sélectionnés ; quand il applique « Classer dans Ch. 2 » ; alors les 3 documents sont rattachés et confirmés |
| TC-DOC-029 | AC-DOC-029 | FR-DOC-021 | M03 Documents | P1 | I | Étant donné un livre de 400 pages ; quand il recherche un terme présent seulement p. 380 ; alors le résultat indique p. 380 |
| TC-AI-001 | AC-AI-001 | FR-AI-001 | M04 Assistant IA | P0 | U | Étant donné le mode Exercices ; quand il prépare un prompt ; alors le prompt contient la structure « ### Exercices / ### Indices / ### Corrigés / ### Compléments hors-support » et la syntaxe `:::qcm` |
| TC-AI-002 | AC-AI-002 | FR-AI-002 | M04 Assistant IA | P0 | I | Étant donné un chapitre avec 2 extraits pertinents et sa matière avec 5 ; quand il prépare un prompt ; alors les 2 extraits du chapitre sont en tête, complétés par des extraits de la matière |
| TC-AI-003 | AC-AI-003 | FR-AI-002 | M04 Assistant IA | P0 | I | Étant donné un document `processing` contenant le terme ; quand il prépare un prompt ; alors aucun extrait de ce document n'est inclus |
| TC-AI-004 | AC-AI-004 | FR-AI-003 | M04 Assistant IA | P0 | U | Étant donné 10 extraits de 900 caractères ; quand il prépare un prompt ; alors la somme des extraits ≤ 6 000 caractères et aucun extrait n'est coupé |
| TC-AI-005 | AC-AI-005 | FR-AI-004 | M04 Assistant IA | P0 | E2E | Étant donné un prompt préparé avec 5 extraits ; quand il décoche l'extrait S3 ; alors le prompt est régénéré sans S3, renumérotation S1–S4, compteur mis à jour |
| TC-AI-006 | AC-AI-006 | FR-AI-005 | M04 Assistant IA | P0 | E2E | Étant donné l'API presse-papiers bloquée ; quand il clique « Copier le prompt » ; alors le texte est sélectionné et l'instruction Ctrl/⌘+C s'affiche |
| TC-AI-007 | AC-AI-007 | FR-AI-006 | M04 Assistant IA | P0 | E2E | Étant donné un prompt préparé ; quand il clique « Ouvrir ChatGPT » ; alors un nouvel onglet s'ouvre sur `https://chatgpt.com/` sans paramètre de requête |
| TC-AI-008 | AC-AI-008 | FR-AI-007 | M04 Assistant IA | P0 | I | Étant donné une réponse Markdown collée ; quand il clique « Importer » ; alors une ligne `ai_responses` est créée avec `response_source = chatgpt_manual_import`, la question et le prompt |
| TC-AI-009 | AC-AI-009 | FR-AI-008 | M04 Assistant IA | P0 | U | Étant donné une réponse contenant la section « ### Compléments hors-support (Connaissances générales) » ; quand elle est importée ; alors le contenu est affiché dans deux sections distinctes et `has_general_knowledge_section = true` |
| TC-AI-010 | AC-AI-010 | FR-AI-008 | M04 Assistant IA | P0 | U | Étant donné une réponse sans aucun titre de section ; quand elle est importée ; alors la réponse est marquée « non structurée » et affichée comme non vérifiée |
| TC-AI-011 | AC-AI-011 | FR-AI-009 | M04 Assistant IA | P0 | U | Étant donné un prompt avec S1 = « Cours1.pdf p. 4 » et une réponse citant [S1] et [S9] ; quand elle est importée ; alors [S1] est vérifiée et ouvre Cours1.pdf p. 4 ; [S9] est non vérifiée |
| TC-AI-012 | AC-AI-012 | FR-AI-010 | M04 Assistant IA | P0 | E2E | Étant donné aucun LLM utilisé ; quand il clique « Voir les extraits » ; alors les extraits classés s'affichent avec titres et pages, et peuvent être enregistrés (`local_fts_extract`) |
| TC-AI-013 | AC-AI-013 | FR-AI-011 | M04 Assistant IA | P0 | E2E | Étant donné une réponse contenant 3 blocs `:::flashcard` et 1 `:::qcm` mal formé ; quand il clique « Créer des flashcards » ; alors l'aperçu montre 3 cartes éditables ; après validation, 3 flashcards `origin = ai_imported` existent dans le chapitre |
| TC-AI-014 | AC-AI-014 | FR-AI-011 | M04 Assistant IA | P0 | U | Étant donné la même réponse ; quand il clique « Créer un quiz » ; alors l'aperçu signale « 1 question n'a pas pu être lue » et aucun quiz vide n'est créé |
| TC-AI-015 | AC-AI-015 | FR-AI-012 | M04 Assistant IA | P1 | I | Étant donné une réponse du mode Résumé ; quand il clique « Enregistrer comme note » ; alors une note du chapitre est créée avec les titres et listes de la réponse |
| TC-AI-016 | AC-AI-016 | FR-AI-013 | M04 Assistant IA | P0 | I | Étant donné 3 conversations ; quand il supprime l'une d'elles ; alors elle et ses réponses disparaissent ; les flashcards déjà créées à partir d'elle sont conservées |
| TC-AI-017 | AC-AI-017 | FR-AI-014 | M04 Assistant IA | P0 | E2E | Étant donné premier usage du pont manuel ; quand il clique « Copier le prompt » ; alors l'avertissement de transmission à un tiers s'affiche une fois et doit être acquitté |
| TC-AI-018 | AC-AI-018 | FR-AI-015 | M04 Assistant IA | P1 | U | Étant donné une clé Gemini gratuite et un plafond local de 20 requêtes atteint ; quand il demande une réponse via l'API ; alors aucun appel réseau n'est émis, `QUOTA_EXCEEDED` est retourné avec le prompt prêt à copier |
| TC-AI-019 | AC-AI-019 | FR-AI-015 | M04 Assistant IA | P1 | I | Étant donné le fournisseur répond 429 ; quand il demande une réponse via l'API ; alors la bascule vers le pont manuel s'affiche sans perte de la question |
| TC-AI-020 | AC-AI-020 | FR-AI-016 | M04 Assistant IA | P1 | U | Étant donné un document de 40 pages dépassant le budget ; quand il lance un Résumé ; alors ACADEX propose N prompts par plages de pages puis un prompt de fusion |
| TC-AI-021 | AC-AI-021 | FR-AI-007 | M04 Assistant IA | P0 | E2E | Étant donné aucune clé API configurée ; quand il utilise les 4 modes de bout en bout ; alors aucune requête n'est émise vers un domaine d'API LLM (vérifié par interception réseau) |
| TC-PLAN-001 | AC-PLAN-001 | FR-PLAN-001 | M05 Planificateur | P0 | I | Étant donné un créneau actif lundi 08:00–10:00 ; quand il crée lundi 09:00–11:00 ; alors la création est refusée (`SLOT_OVERLAP`) |
| TC-PLAN-002 | AC-PLAN-002 | FR-PLAN-002 | M05 Planificateur | P0 | E2E | Étant donné le créneau du lundi ; quand il reporte le cours du lundi 12/01 au mercredi 14/01 14:00–16:00 ; alors le 12/01 n'a plus ce cours (origine barrée) et le 14/01 l'affiche avec « Reporté » ; la grille récurrente est inchangée |
| TC-PLAN-003 | AC-PLAN-003 | FR-PLAN-002 | M05 Planificateur | P0 | U | Étant donné le créneau du lundi ; quand il saisit une exception pour le mardi 13/01 ; alors refus `EXCEPTION_DAY_MISMATCH` |
| TC-PLAN-004 | AC-PLAN-004 | FR-PLAN-003 | M05 Planificateur | P0 | I | Étant donné TD Groupe A le jeudi ; quand il passe définitivement au Groupe B (vendredi 10:00) à partir du 15/01 ; alors avant le 15/01 le calendrier affiche le TD A ; à partir du 15/01 le TD B ; l'ancien créneau est inactif mais conservé |
| TC-PLAN-005 | AC-PLAN-005 | FR-PLAN-004 | M05 Planificateur | P0 | E2E | Étant donné un cours annulé par erreur ; quand il supprime l'exception ; alors le cours réapparaît à son horaire d'origine |
| TC-PLAN-006 | AC-PLAN-006 | FR-PLAN-005 | M05 Planificateur | P0 | U | Étant donné un créneau et une exception `room_changed` ; quand le calcul des cours effectifs s'exécute pour la semaine ; alors le cours de cette date porte la nouvelle salle, les autres l'ancienne |
| TC-PLAN-007 | AC-PLAN-007 | FR-PLAN-006 | M05 Planificateur | P0 | E2E | Étant donné le formulaire de tâche, catégorie Ticket pro ; quand il saisit « JIRA-142 », priorité haute, 120 min, échéance vendredi ; alors la tâche est enregistrée avec `external_ticket_ref = JIRA-142` |
| TC-PLAN-008 | AC-PLAN-008 | FR-PLAN-007 | M05 Planificateur | P0 | U | Étant donné une indisponibilité récurrente samedi 08:00–13:00 ; quand il génère des propositions ; alors aucune proposition le samedi entre 08:00 et 13:00 |
| TC-PLAN-009 | AC-PLAN-009 | FR-PLAN-008 | M05 Planificateur | P0 | U | Étant donné un cours reporté libérant lundi 08:00–10:00 et un examen à J+5 avec un chapitre à 30 % (objectif 80 %) ; quand il génère des propositions ; alors au moins une session de révision de ce chapitre est proposée dans un créneau libre avant l'examen, éventuellement lundi 08:00 |
| TC-PLAN-010 | AC-PLAN-010 | FR-PLAN-008 | M05 Planificateur | P0 | U | Étant donné des données identiques ; quand la génération est exécutée deux fois ; alors les deux résultats sont identiques (mêmes créneaux, même ordre) |
| TC-PLAN-011 | AC-PLAN-011 | FR-PLAN-008 | M05 Planificateur | P0 | U | Étant donné un examen imminent (J+1) et un ticket pro priorité moyenne (J+6) et un seul créneau libre ; quand il génère ; alors le créneau est attribué à la révision de l'examen ; le ticket figure dans « non planifiable » avec raison |
| TC-PLAN-012 | AC-PLAN-012 | FR-PLAN-008 | M05 Planificateur | P0 | I | Étant donné une session approuvée et 2 propositions non traitées dans la plage ; quand il régénère ; alors la session approuvée est intacte ; les 2 anciennes propositions sont remplacées |
| TC-PLAN-013 | AC-PLAN-013 | FR-PLAN-009 | M05 Planificateur | P0 | E2E | Étant donné une proposition 10:00–10:50 ; quand il la modifie en 11:00–12:00 puis valide ; alors la session est `approved` à 11:00–12:00 |
| TC-PLAN-014 | AC-PLAN-014 | FR-PLAN-009 | M05 Planificateur | P0 | E2E | Étant donné 5 propositions ; quand il clique « Tout valider » ; alors une confirmation récapitule les 5 sessions ; après confirmation, les 5 sont `approved` |
| TC-PLAN-015 | AC-PLAN-015 | FR-PLAN-010 | M05 Planificateur | P0 | I | Étant donné le calendrier ; quand il crée une session manuelle ; alors elle est `approved`, `source = manual` |
| TC-PLAN-016 | AC-PLAN-016 | FR-PLAN-011 | M05 Planificateur | P0 | E2E | Étant donné une session approuvée ; quand il la fait glisser sur un cours effectif ; alors le déplacement est refusé (`SESSION_CONFLICT`) et la session revient à sa place |
| TC-PLAN-017 | AC-PLAN-017 | FR-PLAN-012 | M05 Planificateur | P0 | I | Étant donné une session `in_progress` ; quand il démarre une autre session ; alors refus `SESSION_ALREADY_RUNNING` |
| TC-PLAN-018 | AC-PLAN-018 | FR-PLAN-012 | M05 Planificateur | P0 | I | Étant donné une session démarrée à 10:00 ; quand il la termine à 10:42 ; alors `execution_status = completed`, `actual_minutes = 42` (modifiable), `progress_records.total_study_minutes` du chapitre augmente de 42 |
| TC-PLAN-019 | AC-PLAN-019 | FR-PLAN-013 | M05 Planificateur | P0 | I | Étant donné une session approuvée 08:00–08:50, jamais démarrée ; quand le cron s'exécute à 11:00 ; alors elle est `missed` et une proposition `automation_reschedule` existe, plus une notification ; aucune session approuvée n'a été créée |
| TC-PLAN-020 | AC-PLAN-020 | FR-PLAN-014 | M05 Planificateur | P0 | E2E | Étant donné un devoir en retard ; quand il choisit « Reprogrammer » et accepte un nouveau créneau sans changer l'échéance ; alors une session approuvée est créée ; l'échéance et le statut de la tâche sont inchangés |
| TC-PLAN-021 | AC-PLAN-021 | FR-PLAN-014 | M05 Planificateur | P0 | I | Étant donné le même devoir ; quand il déplace explicitement l'échéance ; alors `due_at` est mis à jour et `status = deferred` ; une entrée de journal trace l'ancienne échéance |
| TC-PLAN-022 | AC-PLAN-022 | FR-PLAN-015 | M05 Planificateur | P0 | E2E | Étant donné une semaine avec cours, sessions, propositions et échéances ; quand il passe de la vue Semaine à la vue Liste sur mobile ; alors tous les éléments sont présents dans les deux vues avec leurs légendes |
| TC-PLAN-023 | AC-PLAN-023 | FR-PLAN-016 | M05 Planificateur | P0 | E2E | Étant donné `daily_max_work_minutes = 240` et 5 sessions de 50 min approuvées le même jour ; quand il ouvre le calendrier ; alors ce jour est marqué en surcharge |
| TC-PLAN-024 | AC-PLAN-024 | FR-PLAN-017 | M05 Planificateur | P1 | U | Étant donné un examen couvrant les chapitres 2 et 4 ; quand il génère ; alors seules des révisions des chapitres 2 et 4 sont proposées pour cet examen |
| TC-PLAN-025 | AC-PLAN-025 | FR-PLAN-018 | M05 Planificateur | P2 | M | Étant donné des sessions approuvées ; quand il exporte en .ics ; alors le fichier s'importe dans un agenda standard avec les bons horaires (fuseau Africa/Conakry) |
| TC-PROG-001 | AC-PROG-001 | FR-PROG-002 | M06 Progrès | P0 | U | Étant donné un chapitre avec toutes ses leçons lues et une auto-évaluation à 100 ; quand le recalcul s'exécute ; alors M = 40 et l'état est « Lu » |
| TC-PROG-002 | AC-PROG-002 | FR-PROG-002 | M06 Progrès | P0 | U | Étant donné le même chapitre + 20 flashcards révisées « Facile » ; quand le recalcul s'exécute ; alors M reste 40 |
| TC-PROG-003 | AC-PROG-003 | FR-PROG-001 | M06 Progrès | P0 | U | Étant donné S = 80, une tentative de quiz à 90 %, aucun exercice ; quand le recalcul s'exécute ; alors M = 86,36 et l'état est « Maîtrisé » |
| TC-PROG-004 | AC-PROG-004 | FR-PROG-001 | M06 Progrès | P0 | U | Étant donné S = 50, E = 40, Q = 60, F = 70 ; quand le recalcul s'exécute ; alors M = 52 |
| TC-PROG-005 | AC-PROG-005 | FR-PROG-003 | M06 Progrès | P0 | U | Étant donné un chapitre Maîtrisé ; quand une nouvelle tentative à 30 % fait tomber M à 71 ; alors l'état devient « À réviser » |
| TC-PROG-006 | AC-PROG-006 | FR-PROG-003 | M06 Progrès | P0 | I | Étant donné un chapitre Maîtrisé sans activité depuis 31 jours ; quand le cron quotidien s'exécute ; alors l'état devient « À réviser » |
| TC-PROG-007 | AC-PROG-007 | FR-PROG-003 | M06 Progrès | P0 | U | Étant donné un chapitre « À réviser » ; quand une tentative réussie remonte M à 85 ; alors l'état redevient « Maîtrisé » |
| TC-PROG-008 | AC-PROG-008 | FR-PROG-003 | M06 Progrès | P0 | U | Étant donné M = 85 mais toutes les tentatives < 60 % (cas théorique avec S et F élevés) ; quand le recalcul s'exécute ; alors l'état n'est pas « Maîtrisé » |
| TC-PROG-009 | AC-PROG-009 | FR-PROG-004 | M06 Progrès | P0 | E2E | Étant donné le panneau chapitre ; quand il choisit « Je sais refaire seul » ; alors `self_rating_pct = 75` et M est recalculé dans la limite du plafond |
| TC-PROG-010 | AC-PROG-010 | FR-PROG-005 | M06 Progrès | P0 | I | Étant donné un chapitre « Lu » ; quand il tente de le marquer « Maîtrisé » via l'action ; alors refus `FORBIDDEN_STATUS` ; l'option n'est pas proposée dans l'interface |
| TC-PROG-011 | AC-PROG-011 | FR-PROG-005 | M06 Progrès | P0 | I | Étant donné un chapitre Maîtrisé ; quand il le marque « À réviser » ; alors l'état est « À réviser » jusqu'à la prochaine tentative réussie |
| TC-PROG-012 | AC-PROG-012 | FR-PROG-006 | M06 Progrès | P0 | U | Étant donné 2 matières (3 crédits à 60 %, 6 crédits à 90 %) ; quand il ouvre SCR-PROG-01 ; alors la jauge du semestre affiche 80 % |
| TC-PROG-013 | AC-PROG-013 | FR-PROG-006 | M06 Progrès | P0 | E2E | Étant donné une leçon avec une note et non lue ; quand il ouvre le chapitre ; alors la leçon affiche « En cours » |
| TC-PROG-014 | AC-PROG-014 | FR-PROG-007 | M06 Progrès | P0 | E2E | Étant donné un chapitre plafonné ; quand il ouvre le détail ; alors le texte « Maîtrise plafonnée à 40 % : aucun exercice ni quiz réalisé » est affiché |
| TC-PROG-015 | AC-PROG-015 | FR-PROG-008 | M06 Progrès | P0 | E2E | Étant donné 3 matières ; quand il ouvre SCR-PROG-01 ; alors le graphique affiche 3 barres et la ligne d'objectif ; un tableau équivalent est disponible pour les lecteurs d'écran |
| TC-PROG-016 | AC-PROG-016 | FR-PROG-009 | M06 Progrès | P0 | E2E | Étant donné 3 tentatives sur un chapitre ; quand il ouvre le détail ; alors les 3 tentatives sont listées de la plus récente à la plus ancienne avec score et durée |
| TC-PROG-017 | AC-PROG-017 | FR-PROG-010 | M06 Progrès | P0 | I | Étant donné deux sessions terminées de 30 et 45 min sur un chapitre ; quand il ouvre le détail ; alors le chapitre affiche 75 min d'étude |
| TC-PROG-018 | AC-PROG-018 | FR-PROG-011 | M06 Progrès | P1 | E2E | Étant donné 10 jours d'instantanés ; quand il ouvre la courbe ; alors 10 points sont affichés |
| TC-ASSESS-001 | AC-ASSESS-001 | FR-ASSESS-001 | M07 Exercices | P0 | E2E | Étant donné un chapitre ; quand il crée un quiz « Matrices — bases » ; alors le quiz apparaît dans la banque, filtrable par ce chapitre |
| TC-ASSESS-002 | AC-ASSESS-002 | FR-ASSESS-002 | M07 Exercices | P0 | U | Étant donné l'éditeur ; quand il enregistre un QCM choix unique sans bonne réponse ; alors refus `INVALID_QUESTION` |
| TC-ASSESS-003 | AC-ASSESS-003 | FR-ASSESS-002 | M07 Exercices | P0 | U | Étant donné une question numérique 3,14 tolérance 0,01 ; quand il répond 3,145 ; alors la réponse est correcte ; 3,2 est incorrecte |
| TC-ASSESS-004 | AC-ASSESS-004 | FR-ASSESS-003 | M07 Exercices | P0 | E2E | Étant donné un texte collé contenant 4 blocs `:::qcm` dont 1 mal formé ; quand il valide l'import ; alors l'aperçu montre 3 questions et signale 1 bloc ignoré ; après confirmation 3 questions existent |
| TC-ASSESS-005 | AC-ASSESS-005 | FR-ASSESS-004 | M07 Exercices | P0 | I | Étant donné une réponse IA avec 3 blocs `:::qcm` valides ; quand il clique « Créer un quiz » ; alors un quiz `origin = ai_imported` de 3 questions est créé après aperçu |
| TC-ASSESS-006 | AC-ASSESS-006 | FR-ASSESS-005 | M07 Exercices | P1 | I | Étant donné une proposition AUTO-R08 en attente ; quand il l'accepte ; alors un quiz `origin = deterministic_rule` est créé |
| TC-ASSESS-007 | AC-ASSESS-007 | FR-ASSESS-006 | M07 Exercices | P0 | E2E | Étant donné un quiz chronométré de 5 min ; quand le minuteur expire ; alors les réponses saisies sont soumises automatiquement et la correction s'affiche |
| TC-ASSESS-008 | AC-ASSESS-008 | FR-ASSESS-007 | M07 Exercices | P1 | E2E | Étant donné une passation en cours avec 3 réponses ; quand il recharge la page ; alors les 3 réponses sont restaurées |
| TC-ASSESS-009 | AC-ASSESS-009 | FR-ASSESS-008 | M07 Exercices | P0 | U | Étant donné un QCM multiple attendu {A, C} ; quand il répond {A} ; alors 0 point pour cette question (tout-ou-rien) |
| TC-ASSESS-010 | AC-ASSESS-010 | FR-ASSESS-008 | M07 Exercices | P0 | U | Étant donné un exercice ouvert à barème 3 critères (2+2+1 points) ; quand il coche les critères 1 et 3 ; alors la question vaut 3/5 et le score global l'intègre |
| TC-ASSESS-011 | AC-ASSESS-011 | FR-ASSESS-008 | M07 Exercices | P0 | E2E | Étant donné une question avec source « Cours1.pdf p. 7 » ; quand il consulte la correction ; alors un lien ouvre l'aperçu à la page 7 |
| TC-ASSESS-012 | AC-ASSESS-012 | FR-ASSESS-009 | M07 Exercices | P0 | I | Étant donné 2 tentatives soumises ; quand il consulte l'historique ; alors 2 lignes immuables existent ; aucune action ne permet de modifier une tentative |
| TC-ASSESS-013 | AC-ASSESS-013 | FR-ASSESS-010 | M07 Exercices | P0 | I | Étant donné un chapitre plafonné à 40 % ; quand il soumet une tentative à 80 % ; alors `has_practical_validation = true` et M est recalculé au-delà de 40 % si les composantes le permettent |
| TC-ASSESS-014 | AC-ASSESS-014 | FR-ASSESS-011 | M07 Exercices | P0 | I | Étant donné un chapitre ; quand il crée une flashcard ; alors elle est due immédiatement (`next_review_at = maintenant`) |
| TC-ASSESS-015 | AC-ASSESS-015 | FR-ASSESS-012 | M07 Exercices | P0 | U | Étant donné une carte neuve (EF 2,5, R 0) ; quand il note « Bien » ; alors I = 1, R = 1, due demain 04:00 heure de Conakry |
| TC-ASSESS-016 | AC-ASSESS-016 | FR-ASSESS-012 | M07 Exercices | P0 | U | Étant donné une carte EF 1,35 ; quand il note « À revoir » ; alors EF = 1,30 (plancher), R = 0, due dans 10 min |
| TC-ASSESS-017 | AC-ASSESS-017 | FR-ASSESS-012 | M07 Exercices | P0 | U | Étant donné une carte R = 2, I = 3, EF = 2,5 ; quand il note « Facile » ; alors EF = 2,65, I = round(3 × 2,65 × 1,3) = 10 |
| TC-ASSESS-018 | AC-ASSESS-018 | FR-ASSESS-013 | M07 Exercices | P0 | E2E | Étant donné une session de révision du chapitre C avec 4 cartes dues et un quiz ; quand il lance « Réviser » depuis la session ; alors les 4 cartes sont présentées puis le quiz est proposé |
| TC-ASSESS-019 | AC-ASSESS-019 | FR-ASSESS-014 | M07 Exercices | P0 | E2E | Étant donné 3 tentatives à 40, 70, 60 % ; quand il ouvre la banque ; alors l'évaluation affiche dernier 60 %, meilleur 70 %, 3 tentatives |
| TC-ASSESS-020 | AC-ASSESS-020 | FR-ASSESS-015 | M07 Exercices | P1 | E2E | Étant donné la file de révision ; quand il appuie sur Espace puis 3 ; alors la carte se retourne puis est notée « Bien » |
| TC-AUTO-001 | AC-AUTO-001 | FR-AUTO-001 | M08 Automatisation | P0 | I | Étant donné l'endpoint cron ; quand il est appelé sans en-tête `Authorization` ; alors réponse 401 et aucune entrée de journal |
| TC-AUTO-002 | AC-AUTO-002 | FR-AUTO-001 | M08 Automatisation | P0 | M | Étant donné le workflow planifié ; quand il est exécuté manuellement (`workflow_dispatch`) ; alors l'endpoint répond 200 avec `{ executedRules, generatedNotifications }` |
| TC-AUTO-003 | AC-AUTO-003 | FR-AUTO-002 | M08 Automatisation | P0 | U | Étant donné une leçon du lundi 08:00 sans activité sur son chapitre ; quand le cron s'exécute le mercredi 09:00 ; alors une notification R01 est créée |
| TC-AUTO-004 | AC-AUTO-004 | FR-AUTO-002 | M08 Automatisation | P0 | U | Étant donné la même leçon avec une note créée mardi ; quand le cron s'exécute mercredi ; alors aucune notification R01 |
| TC-AUTO-005 | AC-AUTO-005 | FR-AUTO-003 | M08 Automatisation | P0 | I | Étant donné une tâche en retard ; quand le cron s'exécute deux fois de suite ; alors une seule notification R02 existe |
| TC-AUTO-006 | AC-AUTO-006 | FR-AUTO-004 | M08 Automatisation | P0 | I | Étant donné une session manquée ; quand le cron s'exécute ; alors la nouvelle session est `proposed` et l'entrée de journal est `pending_approval` ; aucune session `approved` nouvelle |
| TC-AUTO-007 | AC-AUTO-007 | FR-AUTO-004 | M08 Automatisation | P0 | E2E | Étant donné l'entrée R03 en attente ; quand il clique Approuver ; alors la session passe `approved` et l'entrée `approved` |
| TC-AUTO-008 | AC-AUTO-008 | FR-AUTO-005 | M08 Automatisation | P0 | E2E | Étant donné une exécution produisant 3 actions ; quand il ouvre le Journal ; alors 3 lignes avec règle, cible, statut et date |
| TC-AUTO-009 | AC-AUTO-009 | FR-AUTO-006 | M08 Automatisation | P0 | E2E | Étant donné 4 propositions de flashcards en attente ; quand il clique « Approuver tout » ; alors un récapitulatif s'affiche puis les 4 sont créées |
| TC-AUTO-010 | AC-AUTO-010 | FR-AUTO-007 | M08 Automatisation | P0 | U | Étant donné une note avec un callout Définition « **Gradient** : vecteur des dérivées partielles » ; quand la règle R07 s'exécute ; alors une proposition « Définir : Gradient » / « vecteur des dérivées partielles » est en attente |
| TC-AUTO-011 | AC-AUTO-011 | FR-AUTO-007 | M08 Automatisation | P0 | U | Étant donné la carte déjà approuvée ; quand la note est réenregistrée sans changement du bloc ; alors aucune nouvelle proposition |
| TC-AUTO-012 | AC-AUTO-012 | FR-AUTO-008 | M08 Automatisation | P1 | U | Étant donné un chapitre avec 5 définitions (A, B, C, D, E) ; quand R08 s'exécute ; alors 5 questions ; la question sur B a pour distracteurs C, D, E ; deux exécutions donnent le même quiz |
| TC-AUTO-013 | AC-AUTO-013 | FR-AUTO-009 | M08 Automatisation | P1 | I | Étant donné un examen à J-3, Resend configuré ; quand le cron s'exécute ; alors un e-mail est envoyé, `email_sent = true`, et son contenu ne contient aucun extrait de document |
| TC-AUTO-014 | AC-AUTO-014 | FR-AUTO-010 | M08 Automatisation | P1 | I | Étant donné la règle R04 désactivée ; quand le cron quotidien s'exécute avec des cartes dues ; alors aucune notification R04 |
| TC-AUTO-015 | AC-AUTO-015 | FR-AUTO-011 | M08 Automatisation | P0 | E2E | Étant donné l'écran Règles ; quand il tente de désactiver R13 ; alors l'interrupteur est absent ou désactivé avec la mention « maintenance obligatoire » |
| TC-AUTO-016 | AC-AUTO-016 | FR-AUTO-002 | M08 Automatisation | P0 | I | Étant donné aucune clé IA et aucune connexion réseau sortante hors Supabase/Resend ; quand toutes les règles P0 s'exécutent ; alors toutes produisent leurs résultats attendus |
| TC-SET-001 | AC-SET-001 | FR-SET-001 | M09 Paramètres | P0 | E2E | Étant donné le profil ; quand il change le fuseau en `Europe/Paris` ; alors les heures des cours dans le calendrier sont affichées dans ce fuseau |
| TC-SET-002 | AC-SET-002 | FR-SET-002 | M09 Paramètres | P0 | I | Étant donné la durée de session à 50 ; quand il la passe à 30 et génère des propositions ; alors les nouvelles propositions durent 30 min |
| TC-SET-003 | AC-SET-003 | FR-SET-002 | M09 Paramètres | P0 | U | Étant donné le formulaire ; quand il saisit une durée de 300 min ; alors refus « 240 min maximum » |
| TC-SET-004 | AC-SET-004 | FR-SET-003 | M09 Paramètres | P0 | E2E | Étant donné le thème Sombre ; quand il choisit Clair puis recharge ; alors le thème Clair est appliqué dès le premier rendu, sans flash sombre |
| TC-SET-005 | AC-SET-005 | FR-SET-004 | M09 Paramètres | P0 | E2E | Étant donné la section Langue ; quand il l'ouvre ; alors « Français » est affiché, sélecteur désactivé, formats JJ/MM/AAAA et 24 h |
| TC-SET-006 | AC-SET-006 | FR-SET-005 | M09 Paramètres | P1 | I | Étant donné l'heure du résumé à 06:00 ; quand il la passe à 07:30 ; alors la notification R04 du lendemain est créée après 07:30 |
| TC-SET-007 | AC-SET-007 | FR-SET-006 | M09 Paramètres | P1 | E2E | Étant donné une clé gratuite configurée et 5 requêtes aujourd'hui ; quand il ouvre la section IA ; alors l'état « Clé configurée » et « 5 / 20 aujourd'hui » s'affichent ; la clé n'apparaît jamais dans le HTML ni le réseau |
| TC-SET-008 | AC-SET-008 | FR-SET-007 | M09 Paramètres | P0 | I | Étant donné 3 documents de 10 Mo ; quand il ouvre Données ; alors l'usage affiche 30 Mo / quota |
| TC-SET-009 | AC-SET-009 | FR-SET-008 | M09 Paramètres | P0 | I | Étant donné des données dans tous les modules ; quand il exporte en ZIP complet ; alors l'archive contient le JSON de toutes les tables métier, une note Markdown par note et chaque fichier original (SHA-256 identique) ; aucun secret |
| TC-SET-010 | AC-SET-010 | FR-SET-008 | M09 Paramètres | P0 | M | Étant donné une archive exportée ; quand elle est restaurée sur une base vierge selon DEVOPS §5.2 ; alors les comptes d'entités et les fichiers correspondent à l'origine |
| TC-SET-011 | AC-SET-011 | FR-SET-009 | M09 Paramètres | P0 | I | Étant donné des données ; quand il exporte sans documents ; alors l'archive contient JSON et notes, aucun dossier `documents/` |
| TC-SET-012 | AC-SET-012 | FR-SET-010 | M09 Paramètres | P0 | E2E | Étant donné la section Sécurité ; quand il saisit un mauvais mot de passe actuel ; alors refus avec message ; le mot de passe n'est pas changé |
| TC-SET-013 | AC-SET-013 | FR-SET-011 | M09 Paramètres | P1 | E2E | Étant donné deux navigateurs connectés ; quand il clique « Se déconnecter de toutes les sessions » sur l'un ; alors l'autre est redirigé vers `/login` à sa requête suivante |
| TC-SET-014 | AC-SET-014 | FR-SET-012 | M09 Paramètres | P0 | E2E | Étant donné la zone de danger ; quand il saisit la phrase avec une faute ; alors le bouton reste désactivé |
| TC-SET-015 | AC-SET-015 | FR-SET-012 | M09 Paramètres | P0 | I | Étant donné un compte avec données et fichiers ; quand il confirme la suppression ; alors le dossier `{user_id}/` du bucket est vide, `auth.users` ne contient plus l'utilisateur, toutes les tables métier sont vides pour cet id, et il est sur `/login` |
| TC-SET-016 | AC-SET-016 | FR-SET-013 | M09 Paramètres | P2 | M | Étant donné la section Données ; quand il clique « Sauvegarde serveur maintenant » ; alors un workflow de sauvegarde est déclenché et son statut s'affiche |
| TC-NFR-PERF-001 | AC-NFR-PERF-001 | NFR-PERF-001 | Transverse | P0 | NFR | Lighthouse CI sur `/`, `/academics`, `/documents`, `/planner` ; médiane de 3 exécutions → FCP ≤ 1,5 s (Desktop, TRD) ; FCP ≤ 3,0 s et LCP ≤ 4,0 s (Mobile, H) |
| TC-NFR-PERF-002 | AC-NFR-PERF-002 | NFR-PERF-002 | Transverse | P0 | NFR | Playwright : marque de performance entre le clic de navigation et l'affichage du titre `h1` de la page cible, cache chaud, 20 navigations → p75 ≤ 300 ms Desktop (TRD) ; ≤ 800 ms Mobile (H) |
| TC-NFR-PERF-003 | AC-NFR-PERF-003 | NFR-PERF-003 | Transverse | P0 | NFR | Playwright : délai entre clic et apparition d'un retour visuel (état `pending`, mise à jour optimiste) ; Lighthouse INP → retour visuel ≤ 100 ms ; INP ≤ 200 ms |
| TC-NFR-PERF-004 | AC-NFR-PERF-004 | NFR-PERF-004 | Transverse | P0 | NFR | Test d'intégration : 50 requêtes représentatives sur l'EMR, temps serveur mesuré (`Server-Timing`) → p95 ≤ 250 ms (TRD) |
| TC-NFR-PERF-005 | AC-NFR-PERF-005 | NFR-PERF-005 | Transverse | P0 | NFR | Mesure des étapes serveur (`requestDocumentUpload` + `confirmDocumentUpload`) hors transfert réseau → ≤ 1 s cumulé p95 ; progression affichée au moins toutes les 500 ms pendant le transfert |
| TC-NFR-PERF-006 | AC-NFR-PERF-006 | NFR-PERF-006 | Transverse | P0 | NFR | Horodatages `queued` → `ready` sur les fixtures pytest (PDF texte 15 p., DOCX 10 p., PPTX 20 diapositives, image 1 page) → ≤ 10 s worker actif (PROJECT_OVERVIEW §5) ; ≤ 120 s worker en veille (démarrage à froid, H) ; OCR ≤ 15 s par page scannée |
| TC-NFR-PERF-007 | AC-NFR-PERF-007 | NFR-PERF-007 | Transverse | P0 | NFR | Test E2E : statut affiché pendant tout le traitement → rafraîchissement du statut ≤ 3 s après changement ; sondage arrêté à l'état final ; traitement > 10 min → `failed TIMEOUT` |
| TC-NFR-PERF-008 | AC-NFR-PERF-008 | NFR-PERF-008 | Transverse | P0 | NFR | `Server-Timing` du service agrégé sur l'EMR → p95 ≤ 500 ms (H) |
| TC-NFR-PERF-009 | AC-NFR-PERF-009 | NFR-PERF-009 | Transverse | P0 | NFR | Test unitaire de performance sur 14 jours de l'EMR → ≤ 2 s (H) |
| TC-NFR-PERF-010 | AC-NFR-PERF-010 | NFR-PERF-010 | Transverse | P0 | NFR | Mesure sur l'EMR (≈ 300 Mo de documents) → export sans documents ≤ 30 s ; export complet aboutit sans dépasser la durée maximale de fonction du plan (sinon voir ECART-08) |
| TC-NFR-PERF-011 | AC-NFR-PERF-011 | NFR-PERF-011 | Transverse | P0 | NFR | `Server-Timing` de `buildContextualPrompt` sur l'EMR → p95 ≤ 2 s (H) |
| TC-NFR-PERF-012 | AC-NFR-PERF-012 | NFR-PERF-012 | Transverse | P1 | NFR | Rapport de build Next.js → JS initial par route ≤ 250 Ko compressé, hors éditeur Tiptap et FullCalendar chargés à la demande (H) |
| TC-NFR-SEC-001 | AC-NFR-SEC-001 | NFR-SEC-001 | Transverse | P0 | NFR | E2E + script de parcours de toutes les routes `(workspace)` et `/api/*` sans session → 100 % des routes protégées redirigent vers `/login` ou répondent 401 ; seule `/api/health` est publique |
| TC-NFR-SEC-002 | AC-NFR-SEC-002 | NFR-SEC-002 | Transverse | P0 | NFR | Tests d'intégration de chaque Server Action avec un 2e utilisateur de test → toute action renvoie `FORBIDDEN` ; aucune ligne lue ni écrite ; identifiants d'autrui en entrée → `NOT_FOUND` |
| TC-NFR-SEC-003 | AC-NFR-SEC-003 | NFR-SEC-003 | Transverse | P0 | NFR | `scripts/verify-rls.ts` en CI : pour chaque table de `public`, RLS activé et forcé, politique `auth.uid() = user_id`, aucun droit `anon` → 0 table non conforme ; requête avec la clé anon → 0 ligne |
| TC-NFR-SEC-004 | AC-NFR-SEC-004 | NFR-SEC-004 | Transverse | P0 | NFR | Revue de configuration Supabase Auth + test de 10 échecs successifs → limitation de débit Auth active ; inscription désactivée ; mot de passe ≥ 12 caractères |
| TC-NFR-SEC-005 | AC-NFR-SEC-005 | NFR-SEC-005 | Transverse | P0 | NFR | Tests d'intégration Storage → bucket privé ; accès sans jeton → refus ; URL signée expirée après 300 s → refus ; accès au préfixe d'un autre `user_id` → refus |
| TC-NFR-SEC-006 | AC-NFR-SEC-006 | NFR-SEC-006 | Transverse | P0 | NFR | Analyse du bundle client (`grep` des valeurs des secrets dans `.next/static`) + revue des variables → aucune variable sensible (ENVIRONMENT_VARIABLES §1, règle 2) dans le bundle ; aucune préfixée `NEXT_PUBLIC_` hors liste autorisée ; scan de secrets (gitleaks) sans alerte en CI |
| TC-NFR-SEC-007 | AC-NFR-SEC-007 | NFR-SEC-007 | Transverse | P0 | NFR | Revue de code automatisée (règle ESLint personnalisée ou test) + tests unitaires des schémas → 100 % des Server Actions et Route Handlers appellent `schema.safeParse` avant tout accès aux données |
| TC-NFR-SEC-008 | AC-NFR-SEC-008 | NFR-SEC-008 | Transverse | P0 | NFR | Tests avec charges utiles connues (`<script>`, `onerror=`, `javascript:`) → aucune exécution ; liens `javascript:` neutralisés |
| TC-NFR-SEC-009 | AC-NFR-SEC-009 | NFR-SEC-009 | Transverse | P0 | NFR | Test d'intégration sur la réponse de `/` → présence des en-têtes de SECURITY §5.3 ; CSP sans `unsafe-eval` en production |
| TC-NFR-SEC-010 | AC-NFR-SEC-010 | NFR-SEC-010 | Transverse | P0 | NFR | Tests d'intégration → `worker-callback` sans `X-Worker-Secret` valide → 401 ; cron sans Bearer valide → 401 ; comparaison en temps constant |
| TC-NFR-SEC-011 | AC-NFR-SEC-011 | NFR-SEC-011 | Transverse | P0 | NFR | Test unitaire du paramètre `next` → seules les URL relatives internes sont suivies |
| TC-NFR-SEC-012 | AC-NFR-SEC-012 | NFR-SEC-012 | Transverse | P0 | NFR | Revue des logs de test → aucun mot de passe, jeton, clé ni contenu de document dans les logs et Sentry (scrubbing activé) |
| TC-NFR-SEC-013 | AC-NFR-SEC-013 | NFR-SEC-013 | Transverse | P1 | NFR | Dependabot + `pnpm audit` / `pip-audit` en CI → aucune vulnérabilité de sévérité haute ou critique non traitée depuis plus de 14 jours |
| TC-NFR-SEC-014 | AC-NFR-SEC-014 | NFR-SEC-014 | Transverse | P0 | NFR | Fixtures : PDF avec JavaScript, DOCX avec macro externe, « zip bomb » OOXML → le worker n'exécute aucun contenu actif, limite la décompression (≤ 200 Mo décompressés) et termine en `failed` sans plantage |
| TC-NFR-REL-001 | AC-NFR-REL-001 | NFR-REL-001 | Transverse | P0 | NFR | Tests unitaires de la hiérarchie `AppError` + E2E d'erreurs simulées → toute erreur produit un code normalisé et un message en français ; aucune page blanche ; erreurs 500 capturées par Sentry avec `requestId` |
| TC-NFR-REL-002 | AC-NFR-REL-002 | NFR-REL-002 | Transverse | P0 | NFR | Arrêt forcé du worker et du cron en test d'intégration → aucun message PGMQ perdu ; reprise automatique (≤ 3 tentatives) puis état `failed` relançable |
| TC-NFR-REL-003 | AC-NFR-REL-003 | NFR-REL-003 | Transverse | P0 | NFR | Tests d'intégration des contraintes (FK, CHECK, uniques) et transactions → opérations multi-tables (changement de courant, réordonnancement, suppression document + fichier) atomiques ; aucune ligne orpheline après les suites de tests |
| TC-NFR-REL-004 | AC-NFR-REL-004 | NFR-REL-004 | Transverse | P0 | NFR | Workflow `backup.yml` quotidien ; contrôle de la présence et de la taille de l'artefact chiffré → une sauvegarde chiffrée par jour, rétention 30 jours ; échec → notification (e-mail GitHub) ; RPO ≤ 24 h |
| TC-NFR-REL-005 | AC-NFR-REL-005 | NFR-REL-005 | Transverse | P0 | NFR | Exercice de restauration documenté (DEVOPS §5.2) sur un projet vierge → restauration complète réussie, chronométrée ≤ 4 h (RTO, H) ; exercice réalisé avant la version 1.0.0 puis chaque trimestre |
| TC-NFR-REL-006 | AC-NFR-REL-006 | NFR-REL-006 | Transverse | P0 | NFR | E2E réseau coupé pendant l'édition d'une note et la passation d'un quiz → contenu conservé localement et récupérable (FR-ACAD-014, FR-ASSESS-007) |
| TC-NFR-REL-007 | AC-NFR-REL-007 | NFR-REL-007 | Transverse | P0 | NFR | E2E avec toutes les clés IA absentes et domaines LLM bloqués → 100 % des parcours P01–P15 réussissent (P09 via pont manuel simulé) |
| TC-NFR-REL-008 | AC-NFR-REL-008 | NFR-REL-008 | Transverse | P0 | NFR | Journal des appels cron horaires → au moins une requête base par 24 h même sans utilisation |
| TC-NFR-REL-009 | AC-NFR-REL-009 | NFR-REL-009 | Transverse | P0 | NFR | Revue CI des migrations générées → aucune migration de production contenant `DROP TABLE`/`DROP COLUMN` sans étiquette d'approbation explicite |
| TC-NFR-A11Y-001 | AC-NFR-A11Y-001 | NFR-A11Y-001 | Transverse | P0 | NFR | Parcours manuel + Playwright clavier sur P02, P05, P07, P10, P11 → toutes les actions réalisables au clavier ; ordre de tabulation logique ; pas de piège au clavier ; lien « Aller au contenu » |
| TC-NFR-A11Y-002 | AC-NFR-A11Y-002 | NFR-A11Y-002 | Transverse | P0 | NFR | axe-core + vérification des tokens DESIGN_SYSTEM → texte ≥ 4,5:1, grands textes et composants d'interface ≥ 3:1, dans les deux thèmes |
| TC-NFR-A11Y-003 | AC-NFR-A11Y-003 | NFR-A11Y-003 | Transverse | P0 | NFR | axe-core → chaque champ a un label associé ; boutons-icônes avec `aria-label` en français |
| TC-NFR-A11Y-004 | AC-NFR-A11Y-004 | NFR-A11Y-004 | Transverse | P0 | NFR | Revue visuelle → anneau de focus visible (2 px, couleur `--primary`, contraste ≥ 3:1) sur tout élément interactif ; focus piégé et restitué dans les modales |
| TC-NFR-A11Y-005 | AC-NFR-A11Y-005 | NFR-A11Y-005 | Transverse | P1 | NFR | Tests manuels NVDA (Windows) et VoiceOver (iOS) sur 5 écrans clés → landmarks, titres hiérarchisés, annonces `aria-live` des toasts et statuts d'extraction ; graphiques accompagnés d'un tableau équivalent |
| TC-NFR-A11Y-006 | AC-NFR-A11Y-006 | NFR-A11Y-006 | Transverse | P0 | NFR | Revue + test `prefers-reduced-motion` → animations désactivées si réduction demandée ; cibles tactiles ≥ 44 × 44 px sur mobile |
| TC-NFR-A11Y-007 | AC-NFR-A11Y-007 | NFR-A11Y-007 | Transverse | P0 | NFR | axe-core intégré à Playwright sur toutes les pages principales → 0 violation « serious » ou « critical » |
| TC-NFR-COMP-001 | AC-NFR-COMP-001 | NFR-COMP-001 | Transverse | P0 | NFR | Projets Playwright Chromium, Firefox, WebKit → suite E2E verte sur les 2 dernières versions majeures de Chrome, Edge, Firefox, Safari ; Chrome Android et Safari iOS ≥ 16 |
| TC-NFR-COMP-002 | AC-NFR-COMP-002 | NFR-COMP-002 | Transverse | P0 | NFR | Playwright 1440 × 900 et 1920 × 1080 → aucune barre de défilement horizontale ; contenu centré `max-w-7xl` |
| TC-NFR-COMP-003 | AC-NFR-COMP-003 | NFR-COMP-003 | Transverse | P0 | NFR | Playwright 820 × 1180 (portrait) et 1180 × 820 (paysage) → Sidebar repliée en icônes ; aperçu PDF et calendrier utilisables |
| TC-NFR-COMP-004 | AC-NFR-COMP-004 | NFR-COMP-004 | Transverse | P0 | NFR | Playwright 360 × 800 et 390 × 844 → barre inférieure ; aucune perte de fonction P0 ; formulaires utilisables avec clavier virtuel |
| TC-NFR-COMP-005 | AC-NFR-COMP-005 | NFR-COMP-005 | Transverse | P1 | NFR | Lighthouse PWA + installation manuelle Android/desktop → manifeste valide, installable, icônes 192/512, mode `standalone` ; hors ligne : page « Vous êtes hors ligne » (pas de mode hors ligne fonctionnel dans le MVP) |
| TC-NFR-MAINT-001 | AC-NFR-MAINT-001 | NFR-MAINT-001 | Transverse | P0 | NFR | CI : `lint`, `format:check`, `typecheck` → 0 erreur ; TypeScript `strict` et `noUncheckedIndexedAccess` |
| TC-NFR-MAINT-002 | AC-NFR-MAINT-002 | NFR-MAINT-002 | Transverse | P0 | NFR | Rapport Vitest sur `src/modules/*/service.ts` et algorithmes → ≥ 85 % de lignes et de branches (TESTING_STRATEGY §2) |
| TC-NFR-MAINT-003 | AC-NFR-MAINT-003 | NFR-MAINT-003 | Transverse | P0 | NFR | Règle ESLint `no-restricted-imports` → aucun import d'un `repository` d'un autre module ; aucun import Drizzle dans un composant client |
| TC-UI-001 | AC-NFR-UI-001 | NFR-UI-001 | Transverse | P0 | NFR | Règle de lint interdisant les couleurs en dur hors `globals.css` + captures Playwright Dark/Light × 3 tailles + revue → 0 couleur en dur ; critères de [SPECIFICATIONS_UI_UX §9](./SPECIFICATIONS_UI_UX.md#9-critères-de-conformité-visuelle) respectés sur tous les écrans P0 |
| TC-NFR-OBS-001 | AC-NFR-OBS-001 | NFR-OBS-001 | Transverse | P0 | NFR | Revue des logs → logs JSON avec `level`, `module`, `action`, `requestId`, `durationMs` |
| TC-NFR-OBS-002 | AC-NFR-OBS-002 | NFR-OBS-002 | Transverse | P1 | NFR | Erreur volontaire en Preview → l'erreur apparaît dans Sentry avec release et `requestId` |
| TC-NFR-COST-001 | AC-NFR-COST-001 | NFR-COST-001 | Transverse | P0 | NFR | Revue des dépendances et des appels réseau sortants → aucun SDK ni endpoint d'API LLM payante ; aucune carte bancaire requise pour faire fonctionner les fonctions P0 |
| TC-NFR-COST-002 | AC-NFR-COST-002 | NFR-COST-002 | Transverse | P0 | NFR | Tableau de bord des fournisseurs, revue mensuelle → base ≤ 500 Mo, stockage ≤ 1 Go (Supabase Free), crons quotidiens seulement sur Vercel Hobby, minutes GitHub Actions dans le quota du dépôt ; alerte à 80 % de chaque limite |
<!-- CATALOGUE:END -->
