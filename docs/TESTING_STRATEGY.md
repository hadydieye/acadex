# TESTING_STRATEGY — Stratégie de Tests et Qualité

## 1. Pyramide de Tests

```mermaid
flowchart TB
    E2E["Tests End-to-End (Playwright)<br/>Parcours critiques complets & Responsive Mobile/Desktop"]
    INT["Tests d'Intégration (Vitest + PostgreSQL test)<br/>Server Actions, RLS, FTS, Drizzle Repositories, Worker Python (pytest)"]
    UNIT["Tests Unitaires (Vitest)<br/>Algorithmes purs : Calcul maîtrise, Planificateur, SM-2, Parseur IA"]

    UNIT --> INT --> E2E
```

---

## 2. Périmètre des Tests Unitaires (Vitest)

Les règles métier déterministes doivent atteindre **≥ 85 % de couverture** :
1. **Calcul de maîtrise (`progress`)** :
   - Vérification du plafonnement strict à `40 %` lorsqu'un chapitre a uniquement été lu (`has_practical_validation = false`) même avec une auto-évaluation à `100 %`.
   - Vérification de l'atteinte du statut `mastered` uniquement au-delà de `80 %` avec évaluation pratique validée.
2. **Algorithme du Planificateur (`planner`)** :
   - Exclusion des créneaux de cours UGANC actifs.
   - Prise en compte d'un cours reporté (`postponed`) libérant le créneau initial et occupant la nouvelle plage.
   - Prise en compte d'un changement de groupe (`group_changed`).
   - Arbitrage de priorité entre un examen imminent et un ticket professionnel.
3. **Répétition espacée SM-2 (`assessments`)** : Calcul des intervalles et facteurs de facilité selon les notes `0` à `3`.
4. **Constructeur de prompts & Parseur IA (`ai-assistant`)** :
   - Troncature propre du contexte à 6 000 caractères sans couper au milieu d'une citation.
   - Extraction fidèle des blocs `[Sources personnelles]` vs `[Compléments hors-support]`.
5. **Moteur d'automatisation (`automation`)** : Détection déterministe des chapitres non étudiés après 48 h et génération de flashcards depuis des blocs Markdown structurés (`Définition :`, `Théorème :`).

---

## 3. Tests d'Intégration et Worker Python

- **Couche Drizzle & RLS (`Vitest`)** :
  - Vérification qu'un appel non authentifié échoue systématiquement.
  - Vérification de l'indexation `search_vector` en français (gestion des accents : *« algèbre »* trouve *« algebre »*).
- **Worker Python (`pytest`)** :
  - Fixtures de test réelles : `sample.pdf` (texte), `scanned.pdf` (image OCR), `cours.docx`, `slides.pptx`, `tableau.png`.
  - Vérification de la conservation exacte des numéros de pages/slides dans `document_pages`.
  - Vérification du score de suggestion de matière/chapitre.

---

## 4. Tests End-to-End (Playwright)

Scénarios exécutés automatiquement sur Desktop (`1440x900`), Tablette (`820x1180`, ECART-19) et Mobile (`390x844`), navigateurs Chromium, Firefox et WebKit (la matrice complète tourne sur `develop`/`main`, un sous-ensemble Chromium sur les autres branches pour maîtriser le budget de minutes CI) :
1. **E2E-01 — Authentification & Protection** : Redirection vers `/login` si non connecté ; connexion propriétaire réussie ; rejet d'inscription.
2. **E2E-02 — Hiérarchie Académique** : Création Année → Semestre → Matière → Chapitre → Leçon et sauvegarde d'une note Tiptap.
3. **E2E-03 — Cycle Documentaire** : Upload d'un fichier TXT/PDF, attente du statut `ready`, validation de la suggestion de classement et recherche plein texte retrouvant un mot-clé interne.
4. **E2E-04 — Pont IA 0 $** : Génération d'un prompt contextualisé en mode *Professeur*, copie, collage simulé d'une réponse ChatGPT/Gemini et vérification des citations affichées.
5. **E2E-05 — Planification & Validation** : Déclaration d'un cours reporté, génération d'une proposition de session d'étude et approbation manuelle par l'utilisateur.
6. **E2E-06 — Parcours d'évaluation & Maîtrise** : Passage d'un quiz sur un chapitre et vérification du passage du score de maîtrise au-dessus du plafond de lecture.
