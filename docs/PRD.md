# PRD — Spécifications Fonctionnelles Détaillées

Ce document définit les exigences fonctionnelles des **9 modules** composant le MVP d'ACADEX.

---

## Vue d'Ensemble des Modules

| # | Module | Code interne | Rôle principal |
| :- | :--- | :--- | :--- |
| 1 | Dashboard | `dashboard` | Cockpit quotidien : priorités du jour, sessions planifiées, alertes de retard et jauge de maîtrise |
| 2 | Gestion académique | `academics` | Structuration hiérarchique du cursus (Année → Semestre → Matière → Chapitre → Leçon) |
| 3 | Centre documentaire | `documents` | Ingestion, extraction de texte, classification assistée, prévisualisation et recherche |
| 4 | Assistant IA | `ai-assistant` | Exploitation pédagogique des supports personnels, citations et pont ChatGPT/Gemini à 0 $ |
| 5 | Planificateur intelligent | `planner` | Calendrier unifié (cours UGANC, imprévus, examens, tickets pro) et génération de créneaux |
| 6 | Suivi des progrès | `progress` | Mesure objective de la maîtrise réelle vs simple lecture par matière et chapitre |
| 7 | Centre d'exercices et révisions | `assessments` | Quiz, exercices pratiques, flashcards et validation des acquis |
| 8 | Moteur d'automatisation | `automation` | Règles déterministes de détection d'oublis, rappels, suggestions et génération de supports |
| 9 | Paramètres | `settings` | Préférences système, thème, gestion des quotas IA gratuits, sauvegarde ZIP et suppression |

---

## Module 1 : Dashboard (`dashboard`)

### Objectif
Offrir dès l'ouverture une synthèse actionnable de la journée universitaire et du niveau de préparation global.

### Exigences fonctionnelles
- **FR-DASH-01 — Vue du jour** : Afficher les cours du jour (en tenant compte des reports et changements de groupe actifs), les sessions de travail validées et les échéances à J-7 (devoirs, examens, tickets pro).
- **FR-DASH-02 — Actions rapides** : Permettre l'importation rapide d'un document, le démarrage d'une session d'étude chronométrée et l'accès direct à une session de révision urgente.
- **FR-DASH-03 — Indicateurs de santé académique** : Afficher le taux global de maîtrise du semestre actif, les chapitres en retard de révision et les propositions d'automatisation en attente d'approbation.
- **FR-DASH-04 — Reprendre le travail** : Afficher les 3 dernières leçons, notes ou documents consultés.

---

## Module 2 : Gestion Académique (`academics`)

### Hiérarchie stricte
`AcademicYear` (Année universitaire) → `Semester` (Semestre) → `Subject` (Matière) → `Chapter` (Chapitre) → `Lesson` (Leçon / Séance).

### Exigences fonctionnelles
- **FR-ACAD-01 — Gestion des années et semestres** : Créer, modifier, archiver et définir une année universitaire et un semestre courants (ex. *2026-2027 — Semestre 1 — L1 IA & Analyse Prédictive*).
- **FR-ACAD-02 — Gestion des matières (`Subject`)** : Définir le nom, le code UE/ECUE, le coefficient/crédits, l'enseignant, la couleur d'identification et l'objectif de maîtrise cible (%).
- **FR-ACAD-03 — Gestion des chapitres (`Chapter`)** : Ordonner les chapitres d'une matière, définir leur statut (`not_started`, `in_progress`, `read`, `to_review`, `mastered` — ADR-018), leur niveau de difficulté estimé et leur date cible d'achèvement.
- **FR-ACAD-04 — Gestion des leçons (`Lesson`)** : Créer des leçons rattachées à un chapitre, indiquer le type (`cm` Cours Magistral, `td` Travaux Dirigés, `tp` Travaux Pratiques, `self_study`), la date de séance et l'éditeur de notes Tiptap associé.
- **FR-ACAD-05 — Éditeur de notes structurées** : Chaque leçon ou chapitre dispose d'un espace de rédaction Tiptap supportant titres, listes, tableaux, blocs de code, callouts (définition, théorème, exemple) et liens vers les documents importés.

---

## Module 3 : Centre Documentaire (`documents`)

### Formats supportés
- **PDF** (`.pdf`) : Extraction texte natif + bascule OCR si PDF scanné.
- **Word** (`.docx`) : Extraction structurée des paragraphes, titres et tableaux.
- **PowerPoint** (`.pptx`) : Extraction slide par slide (numéro de diapositive conservé pour citation).
- **Texte brut / Markdown** (`.txt`, `.md`) : Lecture directe UTF-8.
- **Images** (`.png`, `.jpg`, `.jpeg`, `.webp`) : Extraction OCR via Tesseract lorsque le texte est lisible (photos de tableau, polycopiés photographiés).

### Exigences fonctionnelles
- **FR-DOC-01 — Importation multi-fichiers** : Upload par glisser-déposer ou sélection mobile (caméra/galerie incluse) jusqu'à 50 Mo par fichier.
- **FR-DOC-02 — Extraction asynchrone avec suivi d'état** : Suivi visuel du cycle de vie (`uploaded` → `queued` → `processing` → `ready` ou `failed` avec motif explicite et bouton de relance).
- **FR-DOC-03 — Identification automatique du type pédagogique** : Classification heuristique du document parmi : `cours_magistral`, `td`, `tp`, `annale_examen`, `fiche_revision`, `livre_reference`, `autre`.
- **FR-DOC-04 — Suggestion de classement académique** : Proposition automatique d'association (`Subject` et `Chapter`) calculée par correspondance lexicale (mots-clés, titres de chapitres, code matière) avec score de confiance.
- **FR-DOC-05 — Validation et correction humaine** : L'utilisateur valide en un clic la suggestion ou sélectionne manuellement la matière, le chapitre et la leçon cibles.
- **FR-DOC-06 — Prévisualisation intégrée** : Visionneuse native pour PDF et images ; rendu structuré par pages/sections du texte extrait pour DOCX, PPTX et TXT.
- **FR-DOC-07 — Recherche plein texte (FTS)** : Recherche instantanée dans les titres, métadonnées et contenu intégral extrait avec mise en surbrillance des extraits pertinents et numéro de page/slide.

---

## Module 4 : Assistant IA (`ai-assistant`)

### Contrainte fondamentale
**Budget 0 $ obligatoire.** L'assistant doit fonctionner sans aucune clé API payante, tout en restant exploitable même si un fournisseur gratuit externe atteint son plafond de requêtes.

### Exigences fonctionnelles
- **FR-AI-01 — Quatre modes pédagogiques dédiés** :
  1. **Professeur** : Explication pédagogique pas-à-pas, reformulation de concepts complexes et analogies adaptées au niveau Licence 1 IA.
  2. **Exercices** : Génération d'énoncés d'entraînement gradués avec indices progressifs puis correction détaillée.
  3. **Révision** : Synthèse active, questions de rappel actif (*active recall*) et identification des pièges fréquents.
  4. **Résumé** : Condensation structurée d'un chapitre ou d'un document en points clés, définitions et formules essentielles.
- **FR-AI-02 — Ancrage prioritaire sur les documents personnels** : Avant toute génération ou préparation de prompt, le système recherche les passages les plus pertinents dans les documents et notes du chapitre/matière sélectionnés via PostgreSQL FTS.
- **FR-AI-03 — Traçabilité et citations strictes** : Chaque réponse structurée sépare visuellement :
  - **[Sources personnelles]** : Extraits cités avec nom du document et numéro de page/diapositive.
  - **[Compléments généraux]** : Apports théoriques externes ne figurant pas dans le support du cours.
- **FR-AI-04 — Générateur de prompts contextualisés (Pont ChatGPT / Gemini)** :
  - Assemble automatiquement un prompt système + contexte documentaire tronqué proprement + consignes du mode choisi + demande utilisateur.
  - Propose un bouton *« Copier le prompt pour ChatGPT / Gemini »* avec indicateur de taille (caractères/tokens estimés).
- **FR-AI-05 — Importation manuelle structurée des réponses** :
  - Formulaire permettant de coller la réponse obtenue depuis ChatGPT ou Gemini.
  - Parseur Markdown conservant les sections, extraits de code, questions de quiz ou flashcards détectées afin de les sauvegarder dans l'historique `AIConversations` ou de les convertir en exercices/fiches.
- **FR-AI-06 — Connecteur API gratuit optionnel** :
  - Support optionnel d'une clé API gratuite fournie par l'utilisateur (ex. Google AI Studio / Gemini Free Tier ou Groq Free Tier) avec compteur local de requêtes/jour et bascule automatique transparente vers le mode *Pont Manuel* dès épuisement du quota ou en l'absence de clé.

---

## Module 5 : Planificateur Intelligent (`planner`)

### Exigences fonctionnelles
- **FR-PLAN-01 — Emploi du temps universitaire récurrent** : Définition des créneaux hebdomadaires de cours (CM, TD, TP), salles, groupes et enseignants.
- **FR-PLAN-02 — Gestion des aléas universitaires** :
  - Marquer une séance comme **reportée**, **annulée** ou **déplacée**.
  - Gérer les **changements de groupes** de TD/TP (bascule d'un créneau récurrent sans perdre l'historique).
- **FR-PLAN-03 — Gestion unifiée des tâches et engagements** :
  - Devoirs et projets universitaires (avec date limite et matière liée).
  - Examens et contrôles continus (avec périmètre de chapitres à réviser).
  - Disponibilités personnelles et indisponibilités récurrentes.
  - **Travail professionnel par tickets** : Tickets externes/clients avec priorité, estimation de durée et deadline, afin d'éviter la surcharge cognitive.
- **FR-PLAN-04 — Génération de propositions de planning** :
  - Algorithme déterministe calculant les plages libres disponibles et proposant des sessions d'étude (`StudySessions` en statut `proposed`) priorisées selon : proximité des examens, retard de maîtrise des chapitres et charge des tickets pro.
- **FR-PLAN-05 — Gouvernance humaine stricte** :
  - Aucune session proposée ni reprogrammation massive n'est imposée silencieusement.
  - L'utilisateur peut **valider**, **modifier l'horaire/la durée** ou **rejeter** chaque proposition.
  - Les tâches non terminées en fin de journée génèrent une *suggestion* de report au prochain créneau libre, soumise à validation.

---

## Module 6 : Suivi des Progrès (`progress`)

### Exigences fonctionnelles
- **FR-PROG-01 — Modèle de maîtrise multi-critères** : Calcul d'un score de maîtrise (`0 à 100 %`) par chapitre combinant :
  - Auto-évaluation déclarative de l'étudiant (pondération 20 %).
  - Taux de réussite aux exercices pratiqués (pondération 35 %).
  - Taux de réussite aux quiz et évaluations (pondération 35 %).
  - Rétention des flashcards en répétition espacée (pondération 10 %, ADR-019 ; composantes sans donnée exclues du calcul par renormalisation).
- **FR-PROG-02 — Distinction explicite « Lu » vs « Maîtrisé »** :
  - Un chapitre dont les documents ont uniquement été ouverts ou lus plafonne au statut `read` « Lu » (score max plafonné à 40 % tant qu'aucun exercice ou quiz n'a été validé).
  - Le statut `mastered` exige un score global ≥ 80 % et au moins une validation pratique réussie.
- **FR-PROG-03 — Agrégation hiérarchique et analytique** : Visualisation via Recharts de la progression par chapitre, par matière et sur l'ensemble du semestre.

---

## Module 7 : Centre d'Exercices et de Révisions (`assessments`)

### Exigences fonctionnelles
- **FR-ASSESS-01 — Banque d'exercices et quiz** : Création manuelle, génération déterministe à partir des notes structurées ou import depuis les réponses IA.
- **FR-ASSESS-02 — Types de questions supportés** : QCM à choix unique, QCM à choix multiples, vrai/faux, réponse courte/numérique et exercice ouvert auto-corrigé avec barème.
- **FR-ASSESS-03 — Sessions d'évaluation chronométrées ou libres** : Enregistrement des tentatives, calcul automatique du score, affichage des corrections détaillées et mise à jour immédiate des `ProgressRecords`.
- **FR-ASSESS-04 — Flashcards avec répétition espacée (SM-2 simplifié)** : Cartes recto/verso liées à un chapitre ; notation de rappel (`À revoir`, `Difficile`, `Bien`, `Facile`) ajustant la prochaine date de révision.

---

## Module 8 : Moteur d'Automatisation (`automation`)

### Principe directeur
Toutes les règles cœur fonctionnent **sans API IA externe**, via des déclencheurs événementiels et des tâches planifiées déterministes.

### Exigences fonctionnelles
- **FR-AUTO-01 — Détection des chapitres non étudiés** : Alerte lorsqu'un chapitre associé à un cours passé depuis plus de 48 h n'a aucune note ni session d'étude enregistrée.
- **FR-AUTO-02 — Détection des retards et érosion mémorielle** : Identification des tâches dépassées et des chapitres maîtrisés dont la date de révision espacée est échue.
- **FR-AUTO-03 — Rappels intelligents** : Notifications internes (et email Resend optionnel pour les échéances critiques d'examen à J-3 et J-1).
- **FR-AUTO-04 — Génération déterministe de flashcards et quiz** : Extraction automatique depuis les blocs structurés Tiptap (ex. titres `Définition : ...`, listes clé-valeur, blocs `Théorème`) et les réponses IA importées.
- **FR-AUTO-05 — Journal d'audit et validation** : Chaque action automatique crée une entrée traçable ; toute action modifiant le calendrier requiert une approbation explicite en un clic.

---

## Module 9 : Paramètres (`settings`)

### Exigences fonctionnelles
- **FR-SET-01 — Apparence** : Bascule Dark Mode / Light Mode / Système (*Obsidian Champagne*).
- **FR-SET-02 — Configuration académique & planning** : Heures préférées d'étude, durée standard d'une session (ex. 50 min), charge maximale quotidienne (études + tickets pro).
- **FR-SET-03 — Configuration IA hybride** : Choix du mode par défaut (*Pont Manuel 0 $* ou *API Gratuite Optionnelle*), saisie sécurisée de clé API gratuite et visualisation des quotas journaliers.
- **FR-SET-04 — Portabilité et souveraineté** :
  - Export manuel complet au format **ZIP** (base de données JSON, notes en Markdown, arborescence des documents originaux).
  - Déclenchement d'une sauvegarde immédiate.
  - Procédure sécurisée de suppression définitive du compte et de toutes les données associées.
