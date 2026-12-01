# Matrice de traçabilité

> Annexe du [Cahier des charges](../CAHIER_DES_CHARGES.md). **Document généré** à partir des annexes par `outils/build_matrix.py` : ne pas éditer à la main, modifier les annexes sources puis régénérer.
> Chaîne de traçabilité : **Exigence (FR / NFR / BR) → Critère d'acceptation (AC) → Cas de test (TC)**. Le détail « Étant donné / Quand / Alors » de chaque AC est dans l'annexe du module ; le catalogue des TC dans [CRITERES_ACCEPTATION_ET_TESTS §5](./CRITERES_ACCEPTATION_ET_TESTS.md#5-catalogue-des-cas-de-test).

## 1. Synthèse

| Indicateur | Valeur |
| :--- | :--- |
| Exigences fonctionnelles (FR) | 148 (P0 : 124, P1 : 20, P2 : 4) |
| Exigences non fonctionnelles (NFR) | 55 (P0 : 50, P1 : 5) |
| Règles métier (BR) | 78 |
| Critères d'acceptation (AC) | 252 (197 fonctionnels + 55 non fonctionnels) |
| Cas de test (TC) | 252 (U : 46, I : 69, E2E : 78, M : 4, NFR : 55) |
| Exigences FR sans critère | 0 |

## 2. Exigences fonctionnelles

| ID | Exigence | Module | Priorité | Critère d'acceptation | Test associé |
| :--- | :--- | :--- | :--- | :--- | :--- |
| FR-AUTH-001 | Le système authentifie le propriétaire par e-mail et mot de passe via Supabase Auth ; aucune page ni action d'inscription n'existe. | M00 Socle | P0 | AC-AUTH-001, AC-AUTH-002 | TC-AUTH-001, TC-AUTH-002 |
| FR-AUTH-002 | Toute route du groupe `(workspace)` et toute Server Action exigent une session valide dont `user.id = OWNER_USER_ID` ; sinon redirection `/login` (page) ou erreur `UNAUTHORIZED`/`FORBIDDEN` (action). | M00 Socle | P0 | AC-AUTH-003, AC-AUTH-004 | TC-AUTH-003, TC-AUTH-004 |
| FR-AUTH-003 | Après connexion, l'utilisateur est redirigé vers la page demandée initialement (paramètre `next`, limité aux chemins internes) ou vers le Dashboard. | M00 Socle | P0 | AC-AUTH-005 | TC-AUTH-005 |
| FR-AUTH-004 | Le propriétaire peut demander un lien de réinitialisation de mot de passe et définir un nouveau mot de passe (≥ 12 caractères). | M00 Socle | P0 | AC-AUTH-006 | TC-AUTH-006 |
| FR-AUTH-005 | Le propriétaire peut se déconnecter depuis le menu du profil ; la session et les cookies sont invalidés. | M00 Socle | P0 | AC-AUTH-007 | TC-AUTH-007 |
| FR-AUTH-006 | Authentification à deux facteurs TOTP optionnelle. | M00 Socle | P2 | AC-AUTH-008 | TC-AUTH-008 |
| FR-NAV-001 | La coquille affiche une Sidebar (≥ 1024 px), une Sidebar repliée en icônes (768–1023 px) et une barre de navigation inférieure à 5 entrées + tiroir « Plus » (< 768 px). | M00 Socle | P0 | AC-NAV-001 | TC-NAV-001 |
| FR-NAV-002 | La Topbar affiche : fil d'Ariane de la hiérarchie académique, déclencheur de recherche, cloche avec compteur de notifications non lues, bascule de thème, menu profil. | M00 Socle | P0 | AC-NAV-002 | TC-NAV-002 |
| FR-SRCH-001 | La recherche globale interroge en une requête les documents (titre + texte extrait), les notes (titre + Markdown), les matières, chapitres et leçons (titres). | M00 Socle | P0 | AC-SRCH-001 | TC-SRCH-001 |
| FR-SRCH-002 | Chaque résultat affiche son type, son titre, son rattachement (Matière › Chapitre), un extrait surligné et, pour un document, le numéro de page/diapositive de la meilleure correspondance. | M00 Socle | P0 | AC-SRCH-002 | TC-SRCH-002 |
| FR-SRCH-003 | La recherche ignore la casse et les accents (« algebre » trouve « algèbre ») et applique la racinisation française. | M00 Socle | P0 | AC-SRCH-003 | TC-SRCH-003 |
| FR-SRCH-004 | Les résultats sont filtrables par type, matière et chapitre. | M00 Socle | P1 | AC-SRCH-004 | TC-SRCH-004 |
| FR-NOTIF-001 | Le centre de notifications liste les notifications internes (les plus récentes d'abord, 30 par page), avec type, titre, corps, date relative et lien d'action. | M00 Socle | P0 | AC-NOTIF-001 | TC-NOTIF-001 |
| FR-NOTIF-002 | L'utilisateur peut marquer une notification comme lue, tout marquer comme lu, et ouvrir le lien d'action (qui marque la notification lue). | M00 Socle | P0 | AC-NOTIF-002 | TC-NOTIF-002 |
| FR-NOTIF-003 | Les notifications de plus de 90 jours et lues sont purgées automatiquement. | M00 Socle | P1 | AC-NOTIF-003 | TC-NOTIF-003 |
| FR-DASH-001 | Afficher les cours **effectifs** du jour : créneaux récurrents actifs du jour de la semaine, après application des exceptions (annulé → masqué ; reporté → affiché à sa nouvelle date ; changement de groupe/salle → nouvelles valeurs). | M01 Dashboard | P0 | AC-DASH-001, AC-DASH-002 | TC-DASH-001, TC-DASH-002 |
| FR-DASH-002 | Afficher les sessions d'étude approuvées du jour avec leur état d'exécution et un bouton « Démarrer » / « Terminer ». | M01 Dashboard | P0 | AC-DASH-003 | TC-DASH-003 |
| FR-DASH-003 | Afficher les échéances des 7 prochains jours (tâches `todo`/`in_progress` avec `due_at` ≤ J+7), triées par date, avec badge de catégorie et de priorité. | M01 Dashboard | P0 | AC-DASH-004 | TC-DASH-004 |
| FR-DASH-004 | Calculer et afficher la liste « Priorités du jour » selon l'algorithme §4.1. | M01 Dashboard | P0 | AC-DASH-005, AC-DASH-006 | TC-DASH-005, TC-DASH-006 |
| FR-DASH-005 | Afficher 4 indicateurs : maîtrise du semestre, chapitres maîtrisés / total, chapitres à réviser, tâches en retard. | M01 Dashboard | P0 | AC-DASH-007, AC-DASH-016 | TC-DASH-007, TC-DASH-016 |
| FR-DASH-006 | Afficher les matières à risque selon la règle §4.3. | M01 Dashboard | P0 | AC-DASH-008 | TC-DASH-008 |
| FR-DASH-007 | Afficher la jauge de maîtrise du semestre et la maîtrise par matière (barre + objectif `target_mastery_pct`). | M01 Dashboard | P0 | AC-DASH-009 | TC-DASH-009 |
| FR-DASH-008 | Afficher le nombre et la liste courte des propositions en attente (sessions `proposed`, `automation_logs.pending_approval`) avec actions Valider / Rejeter en ligne. | M01 Dashboard | P0 | AC-DASH-010 | TC-DASH-010 |
| FR-DASH-009 | Afficher « Reprendre » : les 3 leçons, notes ou documents les plus récemment **modifiés** (`updated_at`). | M01 Dashboard | P0 | AC-DASH-011 | TC-DASH-011 |
| FR-DASH-010 | Afficher les documents récents (5 derniers importés) avec leur statut d'extraction. | M01 Dashboard | P0 | AC-DASH-012 | TC-DASH-012 |
| FR-DASH-011 | Afficher l'activité récente (10 événements) agrégée à partir des horodatages des entités (§4.5). | M01 Dashboard | P1 | AC-DASH-013 | TC-DASH-013 |
| FR-DASH-012 | Actions rapides : « Importer un document », « Nouvelle session d'étude », « Réviser maintenant » (ouvre la file de flashcards dues), « Nouvelle tâche ». | M01 Dashboard | P0 | AC-DASH-014 | TC-DASH-014 |
| FR-DASH-013 | Chaque zone se charge indépendamment (streaming) : l'échec d'une zone n'empêche pas l'affichage des autres. | M01 Dashboard | P0 | AC-DASH-015 | TC-DASH-015 |
| FR-ACAD-001 | Créer, modifier et supprimer une année universitaire (`label`, `start_date`, `end_date`, `is_current`). | M02 Académique | P0 | AC-ACAD-001, AC-ACAD-002 | TC-ACAD-001, TC-ACAD-002 |
| FR-ACAD-002 | Créer, modifier et supprimer un semestre (`name`, `order_index`, dates, `is_current`) dans une année. | M02 Académique | P0 | AC-ACAD-003 | TC-ACAD-003 |
| FR-ACAD-003 | Définir l'année courante et le semestre courant ; l'activation d'un nouvel élément courant désactive l'ancien dans la même transaction. | M02 Académique | P0 | AC-ACAD-004 | TC-ACAD-004 |
| FR-ACAD-004 | Créer, modifier et supprimer une matière (`name`, `code`, `professor_name`, `credits`, `color_hex`, `target_mastery_pct`). | M02 Académique | P0 | AC-ACAD-005 | TC-ACAD-005 |
| FR-ACAD-005 | Créer, modifier et supprimer un chapitre (`title`, `description`, `difficulty` 1–5, `target_date`) ; la création initialise une ligne `progress_records` à 0 %. | M02 Académique | P0 | AC-ACAD-006 | TC-ACAD-006 |
| FR-ACAD-006 | Réordonner les chapitres d'une matière et les leçons d'un chapitre par glisser-déposer et par clavier (boutons Monter/Descendre). | M02 Académique | P0 | AC-ACAD-007, AC-ACAD-008 | TC-ACAD-007, TC-ACAD-008 |
| FR-ACAD-007 | Créer, modifier, déplacer (vers un autre chapitre de la même matière) et supprimer une leçon (`title`, `lesson_type` cm/td/tp/self_study, `scheduled_date`). | M02 Académique | P0 | AC-ACAD-009 | TC-ACAD-009 |
| FR-ACAD-008 | Marquer une leçon comme lue / non lue par action explicite ; l'action met à jour `progress_records.last_studied_at` du chapitre. | M02 Académique | P0 | AC-ACAD-010 | TC-ACAD-010 |
| FR-ACAD-009 | Créer et éditer des notes Tiptap rattachées à un chapitre et optionnellement à une leçon, avec titres H1–H3, listes, tableaux, blocs de code, formules (rendu KaTeX, voir H-07), callouts Définition / Théorème / Exemple / Attention, liens internes vers un document (avec page). | M02 Académique | P0 | AC-ACAD-011 | TC-ACAD-011 |
| FR-ACAD-010 | Sauvegarder automatiquement une note 2 s après la dernière frappe, ainsi qu'à la perte de focus et avant navigation ; indicateur « Enregistrement… / Enregistré à HH:MM / Échec ». | M02 Académique | P0 | AC-ACAD-012 | TC-ACAD-012 |
| FR-ACAD-011 | Avant toute suppression d'une entité parente, afficher le récapitulatif chiffré des impacts et exiger une confirmation (BR-018). | M02 Académique | P0 | AC-ACAD-013, AC-ACAD-014, AC-ACAD-015 | TC-ACAD-013, TC-ACAD-014, TC-ACAD-015 |
| FR-ACAD-012 | Afficher pour chaque matière et chapitre : maîtrise, statut, nombre de leçons lues / total, nombre de documents. | M02 Académique | P0 | AC-ACAD-016 | TC-ACAD-016 |
| FR-ACAD-013 | Archiver / désarchiver une année, un semestre ou une matière (lecture seule, exclus du planning, des automatisations et du Dashboard). | M02 Académique | P1 | AC-ACAD-017 | TC-ACAD-017 |
| FR-ACAD-014 | En cas d'échec de sauvegarde d'une note (réseau, session expirée), conserver le brouillon dans le stockage local du navigateur et proposer sa restauration à la réouverture. | M02 Académique | P0 | AC-ACAD-018 | TC-ACAD-018 |
| FR-ACAD-015 | Dupliquer la structure (matières + chapitres, sans contenu ni progression) d'un semestre vers un nouveau semestre. | M02 Académique | P2 | AC-ACAD-019 | TC-ACAD-019 |
| FR-DOC-001 | Importer un ou plusieurs fichiers (≤ 10 par lot) par glisser-déposer, sélecteur de fichiers, caméra ou galerie mobile. | M03 Documents | P0 | AC-DOC-001 | TC-DOC-001 |
| FR-DOC-002 | Refuser avant téléversement tout fichier hors liste blanche, vide, > 50 Mo ou dépassant le quota, avec message spécifique par fichier, sans bloquer les autres fichiers du lot. | M03 Documents | P0 | AC-DOC-002, AC-DOC-003, AC-DOC-004 | TC-DOC-002, TC-DOC-003, TC-DOC-004 |
| FR-DOC-003 | Détecter un doublon (même SHA-256) et proposer : Ouvrir l'existant / Importer quand même / Annuler. | M03 Documents | P0 | AC-DOC-005 | TC-DOC-005 |
| FR-DOC-004 | Téléverser via URL signée avec progression, annulation et nouvelle tentative par fichier. | M03 Documents | P0 | AC-DOC-006 | TC-DOC-006 |
| FR-DOC-005 | Suivre le cycle `uploaded → queued → processing → ready / failed` avec rafraîchissement automatique (toutes les 3 s tant qu'un document du lot est `queued`/`processing`, arrêt ensuite). | M03 Documents | P0 | AC-DOC-007, AC-DOC-027 | TC-DOC-007, TC-DOC-027 |
| FR-DOC-006 | Extraire le texte par page/diapositive pour PDF, DOCX, PPTX, TXT/MD et images, avec OCR automatique des pages PDF scannées. | M03 Documents | P0 | AC-DOC-008, AC-DOC-009, AC-DOC-026 | TC-DOC-008, TC-DOC-009, TC-DOC-026 |
| FR-DOC-007 | Classer automatiquement le type pédagogique (7 valeurs) et le laisser modifiable. | M03 Documents | P0 | AC-DOC-010 | TC-DOC-010 |
| FR-DOC-008 | Proposer un rattachement matière/chapitre avec score de confiance ; aucune application sans validation. | M03 Documents | P0 | AC-DOC-011, AC-DOC-012 | TC-DOC-011, TC-DOC-012 |
| FR-DOC-009 | Classer manuellement (matière, chapitre, leçon optionnelle) à tout moment, y compris un document sans suggestion. | M03 Documents | P0 | AC-DOC-013, AC-DOC-014 | TC-DOC-013, TC-DOC-014 |
| FR-DOC-010 | Permettre un rattachement a priori lors de l'import (le choix utilisateur vaut validation, BR-035). | M03 Documents | P0 | AC-DOC-015 | TC-DOC-015 |
| FR-DOC-011 | Prévisualiser : visionneuse native PDF/image ; rendu paginé du texte extrait pour DOCX/PPTX/TXT ; navigation directe vers une page (`?page=N`). | M03 Documents | P0 | AC-DOC-016 | TC-DOC-016 |
| FR-DOC-012 | Afficher l'onglet « Texte extrait » page par page, pour vérifier la qualité de l'extraction. | M03 Documents | P0 | AC-DOC-017 | TC-DOC-017 |
| FR-DOC-013 | Relancer l'extraction d'un document `failed` ou ré-extraire un document `ready`. | M03 Documents | P0 | AC-DOC-018 | TC-DOC-018 |
| FR-DOC-014 | Renommer le titre affiché sans modifier `original_filename`. | M03 Documents | P0 | AC-DOC-019 | TC-DOC-019 |
| FR-DOC-015 | Télécharger le fichier original. | M03 Documents | P0 | AC-DOC-020 | TC-DOC-020 |
| FR-DOC-016 | Supprimer un document (fichier + ligne) après confirmation. | M03 Documents | P0 | AC-DOC-021 | TC-DOC-021 |
| FR-DOC-017 | Filtrer la bibliothèque (matière, chapitre, type, statut, « Non classés ») et trier (date, titre, taille). | M03 Documents | P0 | AC-DOC-022 | TC-DOC-022 |
| FR-DOC-018 | Afficher l'espace utilisé / quota, avec avertissement à 80 % et blocage des imports au-delà du quota. | M03 Documents | P0 | AC-DOC-023, AC-DOC-024 | TC-DOC-023, TC-DOC-024 |
| FR-DOC-019 | Signaler un OCR partiel (pages sans texte exploitable) par un avertissement listant les pages concernées. | M03 Documents | P0 | AC-DOC-025 | TC-DOC-025 |
| FR-DOC-020 | Actions groupées : classer, changer de type, supprimer plusieurs documents sélectionnés. | M03 Documents | P1 | AC-DOC-028 | TC-DOC-028 |
| FR-DOC-021 | Indexation par page dans une table dédiée `document_pages` pour la recherche paginée à grande échelle. | M03 Documents | P1 | AC-DOC-029 | TC-DOC-029 |
| FR-AI-001 | Proposer les 4 modes avec leurs consignes et structures imposées (§3, §4). | M04 Assistant IA | P0 | AC-AI-001 | TC-AI-001 |
| FR-AI-002 | Rechercher les extraits par FTS sur les documents `ready` et les notes, d'abord dans le chapitre, puis la matière si moins de 3 extraits, avec `{documentId\|noteId, title, page, excerpt}`. | M04 Assistant IA | P0 | AC-AI-002, AC-AI-003 | TC-AI-002, TC-AI-003 |
| FR-AI-003 | Construire le prompt selon le gabarit §4 en respectant le budget de 6 000 caractères sans couper un extrait. | M04 Assistant IA | P0 | AC-AI-004 | TC-AI-004 |
| FR-AI-004 | Afficher le prompt, sa taille (caractères, tokens estimés) et la liste des extraits ; permettre d'exclure un extrait avant copie. | M04 Assistant IA | P0 | AC-AI-005 | TC-AI-005 |
| FR-AI-005 | Copier le prompt dans le presse-papiers en un clic ; en cas d'indisponibilité de l'API Presse-papiers, sélectionner le texte et afficher « Copiez avec Ctrl/⌘+C ». | M04 Assistant IA | P0 | AC-AI-006 | TC-AI-006 |
| FR-AI-006 | Ouvrir ChatGPT (`https://chatgpt.com/`) ou Gemini (`https://gemini.google.com/`) dans un nouvel onglet (`rel="noopener noreferrer"`), sans transmettre de donnée par l'URL. | M04 Assistant IA | P0 | AC-AI-007 | TC-AI-007 |
| FR-AI-007 | Importer une réponse collée (1 à 100 000 caractères) avec choix de la source (ChatGPT / Gemini) et l'enregistrer dans `ai_conversations`/`ai_responses` avec le prompt généré. | M04 Assistant IA | P0 | AC-AI-008, AC-AI-021 | TC-AI-008, TC-AI-021 |
| FR-AI-008 | Séparer à l'affichage et à l'enregistrement les sections « Selon vos documents » et « Compléments hors-support » ; si la section hors-support est absente, `has_general_knowledge_section = false` ; si la structure est absente, marquer la réponse « non structurée » (BR-053). | M04 Assistant IA | P0 | AC-AI-009, AC-AI-010 | TC-AI-009, TC-AI-010 |
| FR-AI-009 | Résoudre les citations `[Sn]` vers le document/la page de l'extrait n°n du prompt (citation **vérifiée**) ; toute autre référence (numéro inexistant, titre libre) est marquée **non vérifiée** (BR-054). | M04 Assistant IA | P0 | AC-AI-011 | TC-AI-011 |
| FR-AI-010 | Mode Extraits (sans LLM) : afficher les extraits classés avec citations et les enregistrer comme réponse `local_fts_extract`. | M04 Assistant IA | P0 | AC-AI-012 | TC-AI-012 |
| FR-AI-011 | Détecter les blocs `:::flashcard` et `:::qcm` et proposer leur conversion, avec écran d'aperçu éditable avant enregistrement (BR-057). | M04 Assistant IA | P0 | AC-AI-013, AC-AI-014 | TC-AI-013, TC-AI-014 |
| FR-AI-012 | Enregistrer une réponse du mode Résumé comme note du chapitre (Markdown converti en Tiptap). | M04 Assistant IA | P1 | AC-AI-015 | TC-AI-015 |
| FR-AI-013 | Lister, rouvrir, renommer et supprimer les conversations ; filtrer par matière et mode. | M04 Assistant IA | P0 | AC-AI-016 | TC-AI-016 |
| FR-AI-014 | Afficher, au premier usage du pont manuel, un avertissement : les extraits copiés seront transmis par l'utilisateur à un service tiers soumis à ses propres conditions. | M04 Assistant IA | P0 | AC-AI-017 | TC-AI-017 |
| FR-AI-015 | Connecteur API gratuite optionnel (Gemini Free Tier / Groq Free Tier) : appel serveur, plafond local par jour, timeout 15 s, bascule automatique vers le pont manuel sur 429/timeout/erreur avec le prompt déjà prêt. | M04 Assistant IA | P1 | AC-AI-018, AC-AI-019 | TC-AI-018, TC-AI-019 |
| FR-AI-016 | Mode Résumé multi-parties : découper un contenu dépassant le budget en prompts successifs par plages de pages, puis un prompt de fusion. | M04 Assistant IA | P1 | AC-AI-020 | TC-AI-020 |
| FR-PLAN-001 | Créer, modifier, activer/désactiver et supprimer des créneaux récurrents (matière, jour 1–7, début, fin, CM/TD/TP, groupe, salle) ; refuser un chevauchement avec un autre créneau actif (BR-061). | M05 Planificateur | P0 | AC-PLAN-001 | TC-PLAN-001 |
| FR-PLAN-002 | Enregistrer pour une date donnée : report (nouvelle date + horaires), annulation, changement de groupe (nouveau groupe, horaires optionnels), changement de salle ; une seule exception par créneau et par date (BR-062). | M05 Planificateur | P0 | AC-PLAN-002, AC-PLAN-003 | TC-PLAN-002, TC-PLAN-003 |
| FR-PLAN-003 | Changement de groupe **définitif** : désactiver l'ancien créneau à partir d'une date et créer le nouveau, en conservant l'historique. | M05 Planificateur | P0 | AC-PLAN-004 | TC-PLAN-004 |
| FR-PLAN-004 | Annuler ou modifier une exception enregistrée. | M05 Planificateur | P0 | AC-PLAN-005 | TC-PLAN-005 |
| FR-PLAN-005 | Calculer les cours effectifs sur une plage de dates (créneaux actifs + exceptions) — calcul partagé par le Dashboard, le calendrier et le générateur. | M05 Planificateur | P0 | AC-PLAN-006 | TC-PLAN-006 |
| FR-PLAN-006 | Créer, modifier, terminer et supprimer des tâches : devoirs, examens (avec matière et chapitre ou toute la matière), tickets pro (référence externe, priorité, estimation, échéance), tâches personnelles. | M05 Planificateur | P0 | AC-PLAN-007 | TC-PLAN-007 |
| FR-PLAN-007 | Définir la fenêtre d'étude quotidienne (heure de début/fin par jour de semaine) et des indisponibilités récurrentes et ponctuelles. | M05 Planificateur | P0 | AC-PLAN-008 | TC-PLAN-008 |
| FR-PLAN-008 | Générer des propositions de sessions sur une plage (défaut 7 jours, max 14) selon l'algorithme déterministe §4 ; afficher le résumé (N propositions, éléments non planifiables avec raison). | M05 Planificateur | P0 | AC-PLAN-009, AC-PLAN-010, AC-PLAN-011, AC-PLAN-012 | TC-PLAN-009, TC-PLAN-010, TC-PLAN-011, TC-PLAN-012 |
| FR-PLAN-009 | Pour chaque proposition : Valider, Modifier (horaire/durée) puis valider, ou Rejeter ; action « Tout valider » avec confirmation récapitulative. | M05 Planificateur | P0 | AC-PLAN-013, AC-PLAN-014 | TC-PLAN-013, TC-PLAN-014 |
| FR-PLAN-010 | Créer manuellement une session (directement `approved`, `source = manual`). | M05 Planificateur | P0 | AC-PLAN-015 | TC-PLAN-015 |
| FR-PLAN-011 | Déplacer/redimensionner une session approuvée par glisser-déposer (action utilisateur explicite) avec contrôle de conflit (BR-072). | M05 Planificateur | P0 | AC-PLAN-016 | TC-PLAN-016 |
| FR-PLAN-012 | Démarrer, terminer (avec minutes réelles, ajustables) et déclarer manquée une session ; une seule session `in_progress` à la fois (BR-073). | M05 Planificateur | P0 | AC-PLAN-017, AC-PLAN-018 | TC-PLAN-017, TC-PLAN-018 |
| FR-PLAN-013 | Marquer automatiquement `missed` une session approuvée non démarrée 2 h après sa fin, puis créer une proposition de report (BR-067, AUTO-R03). | M05 Planificateur | P0 | AC-PLAN-019 | TC-PLAN-019 |
| FR-PLAN-014 | Reprogrammer une tâche inachevée : proposer des sessions de travail avant l'échéance et, sur décision explicite, déplacer l'échéance (statut `deferred`) ; jamais d'application silencieuse (BR-068). | M05 Planificateur | P0 | AC-PLAN-020, AC-PLAN-021 | TC-PLAN-020, TC-PLAN-021 |
| FR-PLAN-015 | Afficher le calendrier unifié (cours effectifs, sessions, propositions, échéances, indisponibilités) en vues Jour/Semaine/Mois/Liste. | M05 Planificateur | P0 | AC-PLAN-022 | TC-PLAN-022 |
| FR-PLAN-016 | Signaler la surcharge : une journée dont la charge (sessions approuvées + proposées) dépasse `daily_max_work_minutes` est marquée en avertissement. | M05 Planificateur | P0 | AC-PLAN-023 | TC-PLAN-023 |
| FR-PLAN-017 | Examens sur plusieurs chapitres choisis individuellement (table d'association). | M05 Planificateur | P1 | AC-PLAN-024 | TC-PLAN-024 |
| FR-PLAN-018 | Export iCalendar (.ics) des cours et sessions approuvées. | M05 Planificateur | P2 | AC-PLAN-025 | TC-PLAN-025 |
| FR-PROG-001 | Calculer M par chapitre selon §4.1–4.2 et le persister dans `progress_records.computed_mastery_pct` à chaque événement déclencheur. | M06 Progrès | P0 | AC-PROG-003, AC-PROG-004 | TC-PROG-003, TC-PROG-004 |
| FR-PROG-002 | Appliquer le plafond de 40 % tant qu'aucune validation pratique n'existe. | M06 Progrès | P0 | AC-PROG-001, AC-PROG-002 | TC-PROG-001, TC-PROG-002 |
| FR-PROG-003 | Dériver et persister l'état du chapitre selon §4.3 (5 états). | M06 Progrès | P0 | AC-PROG-005, AC-PROG-006, AC-PROG-007, AC-PROG-008 | TC-PROG-005, TC-PROG-006, TC-PROG-007, TC-PROG-008 |
| FR-PROG-004 | Permettre l'auto-évaluation sur 5 niveaux libellés, sans lever le plafond. | M06 Progrès | P0 | AC-PROG-009 | TC-PROG-009 |
| FR-PROG-005 | Permettre de marquer manuellement un chapitre « Lu », « En cours » ou « À réviser » ; refuser « Maîtrisé » manuel. | M06 Progrès | P0 | AC-PROG-010, AC-PROG-011 | TC-PROG-010, TC-PROG-011 |
| FR-PROG-006 | Afficher la progression par leçon (§4.4), par chapitre et par matière, et la maîtrise du semestre. | M06 Progrès | P0 | AC-PROG-012, AC-PROG-013 | TC-PROG-012, TC-PROG-013 |
| FR-PROG-007 | Afficher le détail du calcul d'un chapitre en langage clair (« Maîtrise plafonnée à 40 % : aucun exercice ni quiz réalisé »). | M06 Progrès | P0 | AC-PROG-014 | TC-PROG-014 |
| FR-PROG-008 | Afficher les graphiques Recharts : maîtrise par matière vs objectif ; maîtrise par chapitre ; répartition des états. | M06 Progrès | P0 | AC-PROG-015 | TC-PROG-015 |
| FR-PROG-009 | Afficher l'historique des tentatives d'un chapitre (date, évaluation, score, durée). | M06 Progrès | P0 | AC-PROG-016 | TC-PROG-016 |
| FR-PROG-010 | Cumuler les minutes d'étude par chapitre à partir des sessions terminées. | M06 Progrès | P0 | AC-PROG-017 | TC-PROG-017 |
| FR-PROG-011 | Courbe d'évolution de la maîtrise dans le temps (instantanés quotidiens). | M06 Progrès | P1 | AC-PROG-018 | TC-PROG-018 |
| FR-ASSESS-001 | Créer, modifier, dupliquer et supprimer une évaluation (`quiz`, `exercise_set`, `mock_exam`) rattachée à un chapitre. | M07 Exercices | P0 | AC-ASSESS-001 | TC-ASSESS-001 |
| FR-ASSESS-002 | Ajouter, modifier, réordonner et supprimer des questions des 5 types du §3, avec explication et source optionnelle (document + page). | M07 Exercices | P0 | AC-ASSESS-002, AC-ASSESS-003 | TC-ASSESS-002, TC-ASSESS-003 |
| FR-ASSESS-003 | Importer des questions par collage d'un texte au format `:::qcm` (même parseur que M04), avec aperçu éditable. | M07 Exercices | P0 | AC-ASSESS-004 | TC-ASSESS-004 |
| FR-ASSESS-004 | Importer des questions depuis une réponse IA importée (M04 FR-AI-011). | M07 Exercices | P0 | AC-ASSESS-005 | TC-ASSESS-005 |
| FR-ASSESS-005 | Accepter les propositions de quiz générées de manière déterministe depuis les notes (M08 AUTO-R08). | M07 Exercices | P1 | AC-ASSESS-006 | TC-ASSESS-006 |
| FR-ASSESS-006 | Passer une évaluation en mode libre ou chronométré ; à l'expiration du minuteur, soumission automatique des réponses saisies. | M07 Exercices | P0 | AC-ASSESS-007 | TC-ASSESS-007 |
| FR-ASSESS-007 | Sauvegarder la progression d'une passation en cours (réponses) pour reprise après rechargement, pendant 24 h. | M07 Exercices | P1 | AC-ASSESS-008 | TC-ASSESS-008 |
| FR-ASSESS-008 | Corriger automatiquement les questions fermées, conduire l'auto-évaluation par barème des exercices ouverts, calculer le score (BR-090) et afficher la correction détaillée avec explications et sources. | M07 Exercices | P0 | AC-ASSESS-009, AC-ASSESS-010, AC-ASSESS-011 | TC-ASSESS-009, TC-ASSESS-010, TC-ASSESS-011 |
| FR-ASSESS-009 | Enregistrer chaque tentative de façon immuable (date, durée, réponses, points par question, score) et la lister dans l'historique. | M07 Exercices | P0 | AC-ASSESS-012 | TC-ASSESS-012 |
| FR-ASSESS-010 | Mettre à jour `last_score_pct`, `attempts_count`, `last_attempted_at` de l'évaluation et déclencher le recalcul de la maîtrise du chapitre. | M07 Exercices | P0 | AC-ASSESS-013 | TC-ASSESS-013 |
| FR-ASSESS-011 | Créer, modifier et supprimer des flashcards recto/verso rattachées à un chapitre. | M07 Exercices | P0 | AC-ASSESS-014 | TC-ASSESS-014 |
| FR-ASSESS-012 | Réviser les flashcards dues (`next_review_at ≤ maintenant`) dans une file, avec notation À revoir / Difficile / Bien / Facile et planification SM-2 simplifiée (§5). | M07 Exercices | P0 | AC-ASSESS-015, AC-ASSESS-016, AC-ASSESS-017 | TC-ASSESS-015, TC-ASSESS-016, TC-ASSESS-017 |
| FR-ASSESS-013 | Lancer une « révision programmée » depuis une session d'étude : flashcards dues du chapitre puis, si disponible, un quiz du chapitre. | M07 Exercices | P0 | AC-ASSESS-018 | TC-ASSESS-018 |
| FR-ASSESS-014 | Afficher le suivi des résultats : par évaluation (dernier score, meilleur score, nombre de tentatives) et par chapitre (lien vers M06). | M07 Exercices | P0 | AC-ASSESS-019 | TC-ASSESS-019 |
| FR-ASSESS-015 | Raccourcis clavier en révision : `Espace` retourner, `1`–`4` noter. | M07 Exercices | P1 | AC-ASSESS-020 | TC-ASSESS-020 |
| FR-AUTO-001 | Exposer l'endpoint cron sécurisé et l'exécuter toutes les heures via GitHub Actions, avec secours quotidien Vercel. | M08 Automatisation | P0 | AC-AUTO-001, AC-AUTO-002 | TC-AUTO-001, TC-AUTO-002 |
| FR-AUTO-002 | Implémenter les règles P0 du catalogue §3 de façon déterministe, sans appel à un LLM. | M08 Automatisation | P0 | AC-AUTO-003, AC-AUTO-004, AC-AUTO-016 | TC-AUTO-003, TC-AUTO-004, TC-AUTO-016 |
| FR-AUTO-003 | Garantir l'idempotence : deux exécutions successives ne créent ni doublon de notification ni doublon de proposition. | M08 Automatisation | P0 | AC-AUTO-005 | TC-AUTO-005 |
| FR-AUTO-004 | Toute action modifiant le calendrier ou créant du contenu d'étude est créée en `pending_approval` et n'est appliquée qu'après approbation explicite. | M08 Automatisation | P0 | AC-AUTO-006, AC-AUTO-007 | TC-AUTO-006, TC-AUTO-007 |
| FR-AUTO-005 | Journaliser chaque action (règle, cible, statut, charge utile) dans `automation_logs`. | M08 Automatisation | P0 | AC-AUTO-008 | TC-AUTO-008 |
| FR-AUTO-006 | Écran SCR-AUTO-01 avec approbation unitaire et groupée, journal filtrable. | M08 Automatisation | P0 | AC-AUTO-009 | TC-AUTO-009 |
| FR-AUTO-007 | Générer les flashcards depuis les notes selon §4 (AUTO-R07). | M08 Automatisation | P0 | AC-AUTO-010, AC-AUTO-011 | TC-AUTO-010, TC-AUTO-011 |
| FR-AUTO-008 | Générer des quiz depuis les définitions selon §4 (AUTO-R08). | M08 Automatisation | P1 | AC-AUTO-012 | TC-AUTO-012 |
| FR-AUTO-009 | Envoyer un e-mail Resend pour les examens à J-3 et J-1 lorsque Resend est configuré et l'option activée ; l'e-mail ne contient aucun contenu de document (BR-120). | M08 Automatisation | P1 | AC-AUTO-013 | TC-AUTO-013 |
| FR-AUTO-010 | Activer/désactiver individuellement les règles non critiques. | M08 Automatisation | P1 | AC-AUTO-014 | TC-AUTO-014 |
| FR-AUTO-011 | Les tâches de maintenance (R11, R12, R13) ne peuvent pas être désactivées. | M08 Automatisation | P0 | AC-AUTO-015 | TC-AUTO-015 |
| FR-SET-001 | Consulter et modifier le profil (nom, université, formation, fuseau). | M09 Paramètres | P0 | AC-SET-001 | TC-SET-001 |
| FR-SET-002 | Modifier les préférences d'étude utilisées par le planificateur (durée de session, charge maximale, fenêtre d'étude). | M09 Paramètres | P0 | AC-SET-002, AC-SET-003 | TC-SET-002, TC-SET-003 |
| FR-SET-003 | Choisir le thème Sombre / Clair / Système, appliqué immédiatement sans rechargement et sans flash du mauvais thème au chargement. | M09 Paramètres | P0 | AC-SET-004 | TC-SET-004 |
| FR-SET-004 | Afficher la langue (français, non modifiable dans le MVP) et les formats régionaux appliqués. | M09 Paramètres | P0 | AC-SET-005 | TC-SET-005 |
| FR-SET-005 | Configurer les notifications : heure du résumé quotidien ; e-mails d'examen (P1). | M09 Paramètres | P1 | AC-SET-006 | TC-SET-006 |
| FR-SET-006 | Configurer le canal IA et, si l'API gratuite est retenue, afficher l'état de la clé, le plafond local et le compteur du jour. | M09 Paramètres | P1 | AC-SET-007 | TC-SET-007 |
| FR-SET-007 | Afficher l'usage du stockage documents (octets utilisés / quota) et le nombre d'éléments par type. | M09 Paramètres | P0 | AC-SET-008 | TC-SET-008 |
| FR-SET-008 | Exporter toutes les données en ZIP : `data/acadex-export.json` (toutes les entités), `notes/<matière>/<chapitre>/<note>.md`, `documents/<matière>/<fichier original>`, `README.txt` décrivant le format et la version du schéma. | M09 Paramètres | P0 | AC-SET-009, AC-SET-010 | TC-SET-009, TC-SET-010 |
| FR-SET-009 | Exporter uniquement les données et notes (sans fichiers), plus léger. | M09 Paramètres | P0 | AC-SET-011 | TC-SET-011 |
| FR-SET-010 | Changer le mot de passe (ancien mot de passe requis, nouveau ≥ 12 caractères). | M09 Paramètres | P0 | AC-SET-012 | TC-SET-012 |
| FR-SET-011 | Se déconnecter de toutes les sessions (révocation des jetons de rafraîchissement). | M09 Paramètres | P1 | AC-SET-013 | TC-SET-013 |
| FR-SET-012 | Supprimer définitivement le compte : avertissement, proposition d'export préalable, ressaisie du mot de passe, saisie de la phrase « SUPPRIMER MON COMPTE », puis purge Storage et suppression de l'utilisateur (cascade). | M09 Paramètres | P0 | AC-SET-014, AC-SET-015 | TC-SET-014, TC-SET-015 |
| FR-SET-013 | Déclencher une sauvegarde serveur immédiate (dump chiffré). | M09 Paramètres | P2 | AC-SET-016 | TC-SET-016 |

## 3. Exigences non fonctionnelles

| ID | Exigence | Module | Priorité | Critère d'acceptation | Test associé |
| :--- | :--- | :--- | :--- | :--- | :--- |
| NFR-PERF-001 | Affichage initial rapide | Transverse | P0 | AC-NFR-PERF-001 | TC-NFR-PERF-001 |
| NFR-PERF-002 | Navigation entre modules | Transverse | P0 | AC-NFR-PERF-002 | TC-NFR-PERF-002 |
| NFR-PERF-003 | Réactivité des interactions | Transverse | P0 | AC-NFR-PERF-003 | TC-NFR-PERF-003 |
| NFR-PERF-004 | Recherche plein texte | Transverse | P0 | AC-NFR-PERF-004 | TC-NFR-PERF-004 |
| NFR-PERF-005 | Téléversement | Transverse | P0 | AC-NFR-PERF-005 | TC-NFR-PERF-005 |
| NFR-PERF-006 | Extraction documentaire | Transverse | P0 | AC-NFR-PERF-006 | TC-NFR-PERF-006 |
| NFR-PERF-007 | Traitements asynchrones visibles | Transverse | P0 | AC-NFR-PERF-007 | TC-NFR-PERF-007 |
| NFR-PERF-008 | Données du Dashboard | Transverse | P0 | AC-NFR-PERF-008 | TC-NFR-PERF-008 |
| NFR-PERF-009 | Génération de propositions | Transverse | P0 | AC-NFR-PERF-009 | TC-NFR-PERF-009 |
| NFR-PERF-010 | Export ZIP | Transverse | P0 | AC-NFR-PERF-010 | TC-NFR-PERF-010 |
| NFR-PERF-011 | Préparation d'un prompt IA | Transverse | P0 | AC-NFR-PERF-011 | TC-NFR-PERF-011 |
| NFR-PERF-012 | Poids des pages | Transverse | P1 | AC-NFR-PERF-012 | TC-NFR-PERF-012 |
| NFR-SEC-001 | Authentification et protection des routes | Transverse | P0 | AC-NFR-SEC-001 | TC-NFR-SEC-001 |
| NFR-SEC-002 | Autorisation propriétaire (applicatif) | Transverse | P0 | AC-NFR-SEC-002 | TC-NFR-SEC-002 |
| NFR-SEC-003 | RLS PostgreSQL | Transverse | P0 | AC-NFR-SEC-003 | TC-NFR-SEC-003 |
| NFR-SEC-004 | Résistance au bruteforce | Transverse | P0 | AC-NFR-SEC-004 | TC-NFR-SEC-004 |
| NFR-SEC-005 | Protection des fichiers | Transverse | P0 | AC-NFR-SEC-005 | TC-NFR-SEC-005 |
| NFR-SEC-006 | Gestion des secrets | Transverse | P0 | AC-NFR-SEC-006 | TC-NFR-SEC-006 |
| NFR-SEC-007 | Validation des entrées | Transverse | P0 | AC-NFR-SEC-007 | TC-NFR-SEC-007 |
| NFR-SEC-008 | XSS (Markdown, notes, réponses IA, noms de fichiers) | Transverse | P0 | AC-NFR-SEC-008 | TC-NFR-SEC-008 |
| NFR-SEC-009 | En-têtes HTTP | Transverse | P0 | AC-NFR-SEC-009 | TC-NFR-SEC-009 |
| NFR-SEC-010 | Webhooks et cron | Transverse | P0 | AC-NFR-SEC-010 | TC-NFR-SEC-010 |
| NFR-SEC-011 | Redirections ouvertes | Transverse | P0 | AC-NFR-SEC-011 | TC-NFR-SEC-011 |
| NFR-SEC-012 | Journaux sans données sensibles | Transverse | P0 | AC-NFR-SEC-012 | TC-NFR-SEC-012 |
| NFR-SEC-013 | Dépendances | Transverse | P1 | AC-NFR-SEC-013 | TC-NFR-SEC-013 |
| NFR-SEC-014 | Fichiers malveillants | Transverse | P0 | AC-NFR-SEC-014 | TC-NFR-SEC-014 |
| NFR-REL-001 | Gestion des erreurs | Transverse | P0 | AC-NFR-REL-001 | TC-NFR-REL-001 |
| NFR-REL-002 | Reprise des traitements échoués | Transverse | P0 | AC-NFR-REL-002 | TC-NFR-REL-002 |
| NFR-REL-003 | Intégrité des données | Transverse | P0 | AC-NFR-REL-003 | TC-NFR-REL-003 |
| NFR-REL-004 | Sauvegardes | Transverse | P0 | AC-NFR-REL-004 | TC-NFR-REL-004 |
| NFR-REL-005 | Restauration | Transverse | P0 | AC-NFR-REL-005 | TC-NFR-REL-005 |
| NFR-REL-006 | Aucune perte de saisie | Transverse | P0 | AC-NFR-REL-006 | TC-NFR-REL-006 |
| NFR-REL-007 | Disponibilité sans IA | Transverse | P0 | AC-NFR-REL-007 | TC-NFR-REL-007 |
| NFR-REL-008 | Prévention de la mise en pause Supabase | Transverse | P0 | AC-NFR-REL-008 | TC-NFR-REL-008 |
| NFR-REL-009 | Migrations sûres | Transverse | P0 | AC-NFR-REL-009 | TC-NFR-REL-009 |
| NFR-A11Y-001 | Navigation clavier | Transverse | P0 | AC-NFR-A11Y-001 | TC-NFR-A11Y-001 |
| NFR-A11Y-002 | Contraste | Transverse | P0 | AC-NFR-A11Y-002 | TC-NFR-A11Y-002 |
| NFR-A11Y-003 | Labels | Transverse | P0 | AC-NFR-A11Y-003 | TC-NFR-A11Y-003 |
| NFR-A11Y-004 | États de focus | Transverse | P0 | AC-NFR-A11Y-004 | TC-NFR-A11Y-004 |
| NFR-A11Y-005 | Lecteurs d'écran | Transverse | P1 | AC-NFR-A11Y-005 | TC-NFR-A11Y-005 |
| NFR-A11Y-006 | Mouvement et cibles tactiles | Transverse | P0 | AC-NFR-A11Y-006 | TC-NFR-A11Y-006 |
| NFR-A11Y-007 | Audit automatique | Transverse | P0 | AC-NFR-A11Y-007 | TC-NFR-A11Y-007 |
| NFR-COMP-001 | Navigateurs | Transverse | P0 | AC-NFR-COMP-001 | TC-NFR-COMP-001 |
| NFR-COMP-002 | Ordinateur | Transverse | P0 | AC-NFR-COMP-002 | TC-NFR-COMP-002 |
| NFR-COMP-003 | Tablette | Transverse | P0 | AC-NFR-COMP-003 | TC-NFR-COMP-003 |
| NFR-COMP-004 | Mobile | Transverse | P0 | AC-NFR-COMP-004 | TC-NFR-COMP-004 |
| NFR-COMP-005 | PWA | Transverse | P1 | AC-NFR-COMP-005 | TC-NFR-COMP-005 |
| NFR-MAINT-001 | Qualité du code | Transverse | P0 | AC-NFR-MAINT-001 | TC-NFR-MAINT-001 |
| NFR-MAINT-002 | Couverture des règles métier | Transverse | P0 | AC-NFR-MAINT-002 | TC-NFR-MAINT-002 |
| NFR-MAINT-003 | Frontières de modules | Transverse | P0 | AC-NFR-MAINT-003 | TC-NFR-MAINT-003 |
| NFR-UI-001 | Conformité au design system Obsidian Champagne | Transverse | P0 | AC-NFR-UI-001 | TC-UI-001 |
| NFR-OBS-001 | Journalisation structurée | Transverse | P0 | AC-NFR-OBS-001 | TC-NFR-OBS-001 |
| NFR-OBS-002 | Suivi des erreurs | Transverse | P1 | AC-NFR-OBS-002 | TC-NFR-OBS-002 |
| NFR-COST-001 | Budget IA nul | Transverse | P0 | AC-NFR-COST-001 | TC-NFR-COST-001 |
| NFR-COST-002 | Hébergement dans les paliers gratuits | Transverse | P0 | AC-NFR-COST-002 | TC-NFR-COST-002 |

## 4. Règles métier

Le critère d'acceptation d'une règle métier est son énoncé même ; elle est vérifiée par les tests listés.

| ID | Règle | Modules | Statut | Critère d'acceptation | Tests associés |
| :--- | :--- | :--- | :--- | :--- | :--- |
| BR-001 | Seul l'utilisateur authentifié dont l'identifiant est égal à `OWNER_USER_ID` accède à l'espace académique ; toute autre identité reçoit 403 et aucune donnée. | Tous | V | — | TC-AUTH-003, TC-AUTH-004, TC-NFR-SEC-001 |
| BR-002 | Toute ligne métier porte le `user_id` du propriétaire ; toute référence (ex. `chapterId` reçu en entrée) doit appartenir au même `user_id`, sinon `NOT_FOUND`. | Tous | V | — | TC-NFR-SEC-002 |
| BR-003 | L'inscription publique est impossible ; le compte est provisionné par script. | M00 | V | — | TC-AUTH-001, TC-AUTH-002 |
| BR-010 | Un semestre appartient à exactement une année universitaire. | M02 | V | — | TC-ACAD-003 |
| BR-011 | Une matière appartient à exactement un semestre. | M02 | V | — | TC-ACAD-005 |
| BR-012 | Un chapitre appartient à exactement une matière. | M02 | V | — | TC-ACAD-006 |
| BR-013 | Une leçon appartient à exactement un chapitre ; elle ne peut être déplacée que vers un chapitre de la même matière. | M02 | V (déplacement : H) | — | TC-ACAD-009 |
| BR-014 | Les dates d'un semestre sont comprises dans celles de son année ; `end_date > start_date` pour toute période. | M02 | H | — | TC-ACAD-002, TC-ACAD-003 |
| BR-015 | Il existe au plus une année courante et au plus un semestre courant ; le semestre courant appartient à l'année courante. | M02 | V (2e partie : H) | — | TC-ACAD-004 |
| BR-016 | Unicité (insensible à la casse et aux accents) : libellé d'année ; nom de semestre dans l'année ; nom de matière dans le semestre ; titre de chapitre dans la matière. | M02 | H | — | TC-ACAD-005 |
| BR-017 | Les `order_index` d'une fratrie sont contigus à partir de 1 ; un réordonnancement les réécrit dans une seule transaction. | M02 | H | — | TC-ACAD-007 |
| BR-018 | La suppression d'une année, d'un semestre, d'une matière ou d'un chapitre exige l'affichage préalable de l'impact chiffré et une confirmation ; pour année/semestre/matière, la saisie du nom exact. | M02 | H | — | TC-ACAD-013 |
| BR-019 | La suppression d'une entité académique ne supprime jamais un document : il est détaché et rejoint « Non classés ». | M02, M03 | V | — | TC-ACAD-014 |
| BR-020 | Une année ou un semestre marqué courant ne peut pas être supprimé. | M02 | H | — | TC-ACAD-015 |
| BR-021 | Une entité archivée est en lecture seule et exclue du planning, des automatisations, du Dashboard et des agrégats de progression. | M02 | H (P1) | — | TC-ACAD-017 |
| BR-022 | Une date de leçon ou une date cible de chapitre hors des bornes du semestre déclenche un avertissement non bloquant. | M02 | H | — | TC-ACAD-002 |
| BR-030 | Seuls les formats de la liste blanche sont acceptés ; extension, MIME et signature binaire doivent concorder. | M03 | V (signature : R) | — | TC-DOC-002, TC-DOC-004 |
| BR-031 | Taille d'un fichier : > 0 et ≤ 50 Mo. | M03 | V | — | TC-DOC-003 |
| BR-032 | Un import est refusé si `usage actuel + taille > STORAGE_QUOTA_BYTES`. | M03, M09 | H | — | TC-DOC-024 |
| BR-033 | Un fichier dont le SHA-256 existe déjà déclenche un avertissement de doublon ; l'utilisateur décide. | M03 | H | — | TC-DOC-005 |
| BR-034 | Le fichier original n'est jamais modifié ; texte extrait et métadonnées sont stockés séparément. | M03 | V | — | TC-DOC-019, TC-DOC-020 |
| BR-035 | Une suggestion de classement n'est jamais appliquée automatiquement ; `subject_id`/`chapter_id` ne sont renseignés que par une action utilisateur (validation de suggestion, classement manuel ou rattachement choisi à l'import), qui met `classification_confirmed = true`. | M03 | V | — | TC-DOC-011, TC-DOC-012, TC-DOC-015 |
| BR-036 | Une suggestion n'est produite que si son score ≥ 0,35. | M03 | V | — | TC-DOC-011, TC-DOC-013 |
| BR-037 | Cohérence du rattachement : si `chapter_id` est renseigné, `subject_id` = matière du chapitre ; si `lesson_id` est renseigné, `chapter_id` = chapitre de la leçon. | M03 | H | — | TC-DOC-014 |
| BR-038 | Le contenu d'un document n'est utilisé par la recherche et l'assistant qu'au statut `ready` avec un texte non vide ; le titre est cherchable dès la création. | M03, M04, M00 | H | — | TC-AI-003, TC-SRCH-001 |
| BR-039 | L'extraction automatique est tentée au plus 3 fois ; une relance manuelle réinitialise le compteur. | M03 | V | — | TC-DOC-018, TC-DOC-027 |
| BR-040 | Supprimer un document supprime son fichier et sa ligne ; les questions qui le citent sont conservées avec `source_document_id = NULL` ; les citations historiques conservent le titre. | M03 | V | — | TC-DOC-021 |
| BR-041 | Un document resté `uploaded` plus de 24 h est purgé. | M03, M08 | H | — | TC-DOC-006 |
| BR-050 | Aucune fonctionnalité essentielle n'appelle une API payante ; seuls des paliers gratuits documentés peuvent être configurés, et toujours de façon optionnelle. | M04 | V | — | TC-AI-021, TC-AUTO-016 |
| BR-051 | Le contexte est cherché dans le chapitre, puis élargi à la matière si moins de 3 extraits. | M04 | V | — | TC-AI-002 |
| BR-052 | Le total des extraits d'un prompt est ≤ 6 000 caractères ; un extrait est inclus entier ou exclu. | M04 | V | — | TC-AI-004 |
| BR-053 | Une réponse importée est enregistrée en séparant sources personnelles et compléments généraux ; sans structure reconnue, elle est marquée « non structurée ». | M04 | V | — | TC-AI-009, TC-AI-010 |
| BR-054 | Une citation est « vérifiée » uniquement si elle désigne un extrait effectivement fourni dans le prompt. | M04 | R | — | TC-AI-011 |
| BR-055 | ACADEX n'accède jamais automatiquement à ChatGPT, Gemini ou à une conversation externe ; il ouvre un onglet et copie dans le presse-papiers uniquement sur action de l'utilisateur. | M04 | V | — | TC-AI-007 |
| BR-056 | Au-delà du plafond quotidien local (remis à zéro à minuit dans le fuseau du profil) ou sur erreur 429, l'assistant bascule vers le pont manuel. | M04 | V | — | TC-AI-018, TC-AI-019 |
| BR-057 | Les flashcards et questions issues d'une réponse IA sont créées avec `origin = ai_imported` après un aperçu éditable validé par l'utilisateur. | M04, M07 | R | — | TC-AI-013, TC-ASSESS-005 |
| BR-058 | Une clé API n'est jamais renvoyée au navigateur, journalisée ni exportée. | M04, M09 | V | — | TC-SET-007, TC-SET-009 |
| BR-060 | Une exception porte sur une seule date et ne modifie jamais le créneau récurrent. | M05 | V | — | TC-PLAN-002 |
| BR-061 | Deux créneaux récurrents actifs ne peuvent pas se chevaucher le même jour ; un changement de groupe définitif désactive l'ancien créneau et en crée un nouveau. | M05 | V (H pour le changement définitif) | — | TC-PLAN-001, TC-PLAN-004 |
| BR-062 | La date d'origine d'une exception correspond au jour de semaine du créneau et appartient au semestre ; une seule exception par créneau et par date. | M05 | H | — | TC-PLAN-003 |
| BR-063 | Une session proposée n'occupe qu'un intervalle libre : dans la fenêtre d'étude, hors cours effectifs, indisponibilités et sessions approuvées, avec 10 min de pause entre sessions. | M05 | V (pause : H) | — | TC-PLAN-008, TC-PLAN-009 |
| BR-064 | La charge d'un jour proposée par le système ne dépasse pas `daily_max_work_minutes`. | M05 | V | — | TC-PLAN-023 |
| BR-065 | Toute session créée ou déplacée par le système naît `proposed` ; seule une action de l'utilisateur la rend `approved`. | M05, M08 | V | — | TC-AUTO-006, TC-PLAN-019 |
| BR-066 | Régénérer des propositions ne supprime que les propositions non traitées de la plage. | M05 | H | — | TC-PLAN-012 |
| BR-067 | Une session approuvée non démarrée 2 h après sa fin devient `missed` (constat), et une proposition de report est créée. | M05, M08 | H | — | TC-PLAN-019 |
| BR-068 | Une tâche inachevée n'est jamais déplacée ni reportée sans décision explicite ; le statut `deferred` n'est posé que par l'utilisateur. | M05 | V | — | TC-PLAN-020, TC-PLAN-021 |
| BR-069 | Les propositions sont priorisées par le score déterministe de M05 §4 ; mêmes entrées ⇒ même sortie. | M05 | H | — | TC-PLAN-010, TC-PLAN-011 |
| BR-070 | Le périmètre d'un examen est son chapitre s'il est renseigné, sinon tous les chapitres de sa matière. | M05 | H | — | TC-PLAN-009 |
| BR-071 | Le déplacement manuel d'une session approuvée est une décision de l'utilisateur et ne nécessite pas d'approbation supplémentaire. | M05 | H | — | TC-PLAN-016 |
| BR-072 | Une session ne peut pas chevaucher un cours effectif ni une autre session approuvée. | M05 | H | — | TC-PLAN-016 |
| BR-073 | Une seule session peut être `in_progress` à la fois. | M05, M01 | H | — | TC-PLAN-017 |
| BR-080 | La lecture ne vaut pas maîtrise : sans tentative d'exercice ou de quiz, la maîtrise est plafonnée à 40 %. | M06 | V | — | TC-PROG-001, TC-PROG-002 |
| BR-081 | Maîtrise = moyenne pondérée (S 20 %, E 35 %, Q 35 %, F 10 %) des composantes disponibles, renormalisée. | M06 | V (poids) / R (renormalisation) | — | TC-PROG-003, TC-PROG-004 |
| BR-082 | « Maîtrisé » exige M ≥ 80 % et au moins une tentative réussie (score ≥ 60 %). | M06 | V (80 %) / H (60 %) | — | TC-PROG-003, TC-PROG-008 |
| BR-083 | L'utilisateur peut forcer « En cours », « Lu » ou « À réviser », jamais « Maîtrisé ». | M06 | H | — | TC-PROG-010, TC-PROG-011 |
| BR-084 | Un chapitre maîtrisé passe « À réviser » si M < 80, si aucune activité depuis 30 jours, ou si ≥ 5 de ses flashcards ont plus de 7 jours de retard ; il redevient « Maîtrisé » après une tentative réussie remplissant BR-082. | M06, M08 | H | — | TC-PROG-005, TC-PROG-006, TC-PROG-007 |
| BR-085 | Maîtrise d'une matière = moyenne des chapitres ; maîtrise du semestre = moyenne des matières pondérée par les crédits. | M06, M01 | H | — | TC-PROG-012, TC-DASH-009 |
| BR-086 | L'auto-évaluation prend l'une des valeurs 0, 25, 50, 75, 100 et ne lève jamais le plafond de BR-080. | M06 | V (plafond) / H (échelle) | — | TC-PROG-009 |
| BR-087 | Une leçon n'est « lue » que par action explicite ; ouvrir un document ou une note ne marque rien. | M02, M06 | H | — | TC-ACAD-010 |
| BR-090 | Score d'une tentative = points obtenus / points possibles × 100 ; une question fermée vaut 1 point ; un exercice ouvert vaut la somme de son barème. | M07 | H | — | TC-ASSESS-010 |
| BR-091 | Une tentative soumise est immuable. | M07 | H | — | TC-ASSESS-012 |
| BR-092 | Réponse courte : comparaison après normalisation (minuscules, sans accents, espaces multiples réduits, ponctuation finale retirée) ; numérique : \|réponse − attendu\| ≤ tolérance, virgule ou point décimal acceptés. | M07 | H | — | TC-ASSESS-003 |
| BR-093 | QCM à choix multiples : tout-ou-rien. | M07 | H | — | TC-ASSESS-009 |
| BR-094 | Planification des flashcards selon SM-2 simplifié (M07 §5). | M07 | V (principe) / H (paramètres) | — | TC-ASSESS-015, TC-ASSESS-016, TC-ASSESS-017 |
| BR-095 | Une validation pratique est une tentative soumise d'un quiz, d'une série d'exercices ou d'un examen blanc du chapitre. | M07, M06 | V | — | TC-ASSESS-013 |
| BR-096 | Une évaluation sans question ne peut pas être lancée. | M07 | H | — | TC-ASSESS-002 |
| BR-097 | Supprimer une évaluation supprime ses questions et tentatives et déclenche le recalcul de la maîtrise du chapitre. | M07 | H | — | TC-ASSESS-013 |
| BR-100 | Une même règle n'agit qu'une fois par `dedup_key`. | M08 | V | — | TC-AUTO-005 |
| BR-101 | Les actions modifiant le calendrier ou créant du contenu d'étude exigent une approbation ; notifications et constats factuels sont exécutés directement. | M08 | V | — | TC-AUTO-006, TC-AUTO-007 |
| BR-102 | Toute action automatique est journalisée. | M08 | V | — | TC-AUTO-008 |
| BR-103 | Les automatisations fonctionnent sans aucun LLM. | M08 | V | — | TC-AUTO-016 |
| BR-104 | Une notification d'une même règle sur une même cible n'est pas répétée avant 24 h. | M08 | H | — | TC-AUTO-005 |
| BR-110 | L'export contient toutes les données métier et les fichiers originaux, et aucun secret. | M09 | V | — | TC-SET-009 |
| BR-111 | La suppression du compte exige mot de passe et phrase de confirmation ; elle est irréversible et purge Storage puis l'utilisateur. | M09 | V (phrase) / H (mot de passe) | — | TC-SET-014, TC-SET-015 |
| BR-112 | Stockage en UTC ; calculs de jour (aujourd'hui, J-n, 48 h) dans le fuseau du profil (défaut `Africa/Conakry`). | Tous | V | — | TC-DASH-001, TC-ASSESS-015, TC-SET-001 |
| BR-113 | Interface et contenus système en français dans le MVP. | Tous | V | — | TC-SET-005 |
| BR-114 | Thème par défaut : Sombre. | M09 | V | — | TC-SET-004 |
| BR-120 | Un e-mail n'est envoyé que pour un examen à J-3/J-1, si Resend est configuré et l'option activée, et ne contient aucun extrait de document. | M08, M09 | V (déclencheurs) / H (contenu) | — | TC-AUTO-013 |
