# PROJECT_OVERVIEW — Vision, Objectifs et Périmètre d'ACADEX

## 1. Vision du Produit

**ACADEX** est un environnement numérique de travail académique personnel, souverain et intelligent. Contrairement aux outils généralistes de prise de notes (Notion, Obsidian) ou aux portails universitaires passifs, ACADEX relie structurellement :

1. **La hiérarchie universitaire officielle** (Année → Semestre → Matière → Chapitre → Leçon).
2. **Le corpus documentaire brut** (cours magistraux PDF, diapositives PPTX, polycopiés DOCX, photos de tableaux).
3. **La synthèse active et la pratique** (éditeur structuré, exercices, quiz, répétition espacée).
4. **La planification adaptative** (articulation entre contraintes universitaires UGANC, révisions et tâches professionnelles par tickets).
5. **Une assistance pédagogique hybride** à coût nul, ancrée prioritairement dans les supports réels de l'étudiant.

L'ambition d'ACADEX est de transformer des ressources pédagogiques dispersées en un système d'apprentissage mesurable, où chaque heure d'étude produit une preuve vérifiable de maîtrise.

---

## 2. Contexte Académique Initial

| Paramètre | Valeur de référence | Impact sur la conception |
| :--- | :--- | :--- |
| **Institution** | Université Gamal Abdel Nasser de Conakry (**UGANC**) | Calendrier universitaire semestriel, gestion des reports de cours et changements de groupes de TD/TP |
| **Niveau & Filière** | Licence 1 — *Intelligence Artificielle et Analyse Prédictive* | Forte densité en mathématiques, algorithmique, programmation et statistiques ; besoin de rendu clair des formules et supports structurés |
| **Utilisateur cible** | Propriétaire unique (MVP mono-utilisateur) | Pas de fonctionnalités sociales, de partage public ou de facturation multi-tenant ; priorité à la confidentialité et à la rapidité d'exécution |
| **Langue** | Français (principal) | Libellés UI, analyse lexicale PostgreSQL (`french`), extraction documentaire et prompts IA configurés en français |
| **Terminaux** | Desktop, Tablette, Mobile (PWA) | Interface responsive *mobile-first* adaptable, consultation rapide des fiches et révisions en mobilité |

---

## 3. Objectifs Stratégiques du MVP

1. **Centralisation sans friction** : Importer un support de cours (PDF, DOCX, PPTX, TXT, image) et l'associer en moins de 30 secondes à la bonne matière et au bon chapitre grâce à l'extraction automatique et au classement suggéré.
2. **Distinction lecture vs maîtrise** : Éliminer l'illusion de compétence en croisant le temps de lecture, l'auto-évaluation et les scores réels aux exercices et quiz par chapitre.
3. **Planification réaliste sous contraintes** : Générer des propositions de créneaux de révision qui respectent l'emploi du temps universitaire (y compris les imprévus : cours reportés, changements de groupe) ainsi que les engagements professionnels gérés sous forme de tickets.
4. **Souveraineté et budget IA nul (0 $)** : Garantir l'indépendance vis-à-vis des abonnements API LLM grâce à une recherche plein texte locale performante, des automatisations déterministes et un flux structuré d'export/import de prompts contextualisés vers les interfaces web gratuites de ChatGPT et Gemini (avec support optionnel des tiers gratuits API documentés).
5. **Pérennité des données** : Assurer l'export intégral des données (ZIP structuré + Markdown/JSON) et des sauvegardes automatisées.

---

## 4. Périmètre Fonctionnel (In-Scope vs Out-of-Scope)

### 4.1 Inclus dans le MVP (In-Scope)

- **Authentification privée** : Connexion sécurisée du propriétaire unique, inscription publique désactivée.
- **Référentiel académique complet** : CRUD complet sur `AcademicYear`, `Semester`, `Subject`, `Chapter`, `Lesson`.
- **Centre documentaire intelligent** : Upload vers Supabase Storage, extraction asynchrone via worker Python, détection de type de document, suggestion de rattachement académique, prévisualisation et recherche Full-Text PostgreSQL.
- **Prise de notes enrichie** : Éditeur Tiptap relié aux leçons, chapitres et documents sources.
- **Assistant IA Hybride** : 4 modes pédagogiques (*Professeur*, *Exercices*, *Révision*, *Résumé*), citations des documents/pages, génération de prompts prêts à copier pour ChatGPT/Gemini et réimportation structurée des réponses.
- **Planificateur intelligent** : Gestion des emplois du temps, exceptions (report, changement de groupe), devoirs, examens, disponibilités personnelles et tickets professionnels ; génération de sessions d'étude soumises à validation.
- **Suivi des progrès & Évaluations** : Quiz, exercices, flashcards, calcul de score de maîtrise par chapitre et par matière.
- **Moteur d'automatisation déterministe** : Détection des retards et chapitres non étudiés, rappels, génération de cartes/quiz à partir des notes/documents structurés, reprogrammation proposée.
- **PWA & Exports** : Installation PWA, mode consultation optimisé, export ZIP complet et suppression de compte.

### 4.2 Exclus du MVP (Out-of-Scope)

- **Multi-utilisateurs / Collaboration** : Pas de partage de cours entre étudiants, pas de groupes d'étude, pas d'administration multi-comptes.
- **Scraping ou automatisation navigateur non officielle** : Aucune lecture automatique des sessions privées ChatGPT ou Gemini (violation des CGU et instabilité technique).
- **Hébergement de modèles LLM locaux lourds** : Aucun serveur GPU requis.
- **Application mobile native (App Store / Google Play)** : Couvert par la PWA Next.js responsive.
- **Intégration directe aux systèmes d'information internes de l'UGANC** : Saisie et import manuels/documentaires uniquement.

---

## 5. Indicateurs de Succès du MVP

- **Temps d'ingestion d'un document (< 15 pages)** : < 10 secondes entre l'upload et la disponibilité du texte indexé et de la suggestion de classement.
- **Disponibilité hors-API IA** : 100 % des fonctionnalités de gestion, planification, révision et recherche opérationnelles avec 0 crédit API externe.
- **Fiabilité des données** : 0 perte de données lors des migrations, sauvegardes quotidiennes vérifiées et export ZIP fonctionnel en un clic.
