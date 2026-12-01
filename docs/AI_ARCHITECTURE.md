# AI_ARCHITECTURE — Architecture IA Hybride à Budget Nul (0 $)

## 1. Philosophie et Contraintes

ACADEX repose sur une architecture **IA Hybride souveraine à budget 0 $** :
1. **Zéro dépendance financière** : Aucun abonnement payant (OpenAI API, Anthropic API, etc.) n'est requis pour déployer ou utiliser quotidiennement l'application.
2. **Résilience totale aux quotas** : Si l'utilisateur configure une clé API gratuite (Google AI Studio / Groq Free Tier) et que son quota journalier est épuisé, l'application bascule instantanément et sans perte de contexte vers le **Pont Manuel ChatGPT / Gemini**.
3. **Transparence épistémique** : L'utilisateur doit toujours savoir si une affirmation provient de **son propre cours UGANC** (avec numéro de page) ou de **la culture générale du modèle**.
4. **Respect strict des limites techniques** : ACADEX n'effectue aucune automatisation intrusive ni lecture cachée des sessions web privées de ChatGPT ou Gemini ; l'échange repose sur un flux explicite de copie de prompt contextualisé et d'import structuré de réponse.

---

## 2. Diagramme du Flux IA Hybride

```mermaid
flowchart TD
    U["Utilisateur sélectionne un Mode<br/>(Professeur | Exercices | Révision | Résumé)<br/>+ Matière / Chapitre + Question"]
    FTS["Moteur de Recherche Local PostgreSQL FTS<br/>(Documents indexés + Notes Tiptap du chapitre)"]
    CTX["Constructeur de Contexte & Citations<br/>Sélection des Top-K extraits + Numéros de page"]
    PROMPT["Générateur de Prompt Structuré<br/>(Rôle pédagogique + Extraits sourcés + Consignes de séparation)"]
    
    DEC{"Mode configuré ?"}
    API_FREE["Connecteur API Gratuite Optionnelle<br/>(Vérification compteur quota local)"]
    QUOTA_OK{"Quota OK & Réponse 200 ?"}
    BRIDGE["Pont Manuel ChatGPT / Gemini<br/>1. Copie du prompt en 1 clic<br/>2. Ouverture ChatGPT / Gemini Web<br/>3. Collage de la réponse dans ACADEX"]
    PARSER["Parseur & Normaliseur Markdown<br/>Extraction blocs [Sources] vs [Général]<br/>+ Détection Quiz / Flashcards"]
    DB[("Sauvegarde PostgreSQL<br/>ai_conversations & ai_responses")]

    U --> FTS --> CTX --> PROMPT --> DEC
    DEC -->| API gratuite active | API_FREE --> QUOTA_OK
    QUOTA_OK -->| Oui | PARSER
    QUOTA_OK -->| Non (429 / Quota épuisé) | BRIDGE
    DEC -->| Pont Manuel 0$ (Défaut) | BRIDGE
    BRIDGE --> PARSER --> DB
```

---

## 3. Les Quatre Modes Pédagogiques

Chaque mode applique un gabarit de prompt déterministe optimisé pour un étudiant de **Licence 1 en Intelligence Artificielle et Analyse Prédictive** :

| Mode | Objectif pédagogique | Structure imposée à la réponse |
| :--- | :--- | :--- |
| **Professeur** (`professor`) | Expliquer un concept difficile du cours avec clarté, rigueur mathématique/informatique et exemples concrets | 1. *Ce que dit votre cours* (citations exactes)<br>2. *Explication intuitive et pas-à-pas*<br>3. *Exemple d'application résolu*<br>4. *Point de vigilance examen* |
| **Exercices** (`exercises`) | Générer une série d'entraînement progressive directement calée sur le programme du chapitre | 1. *3 exercices gradués* (Application directe, Approfondissement, Synthèse)<br>2. *Indices sans dévoiler la solution*<br>3. *Corrigé détaillé étape par étape* |
| **Révision** (`revision`) | Tester la mémorisation active (*active recall*) et débusquer les confusions fréquentes | 1. *5 questions flash de rappel actif*<br>2. *3 idées reçues / pièges classiques*<br>3. *Synthèse des formules et définitions à retenir* |
| **Résumé** (`summary`) | Condenser un document volumineux ou un chapitre complet en fiche de synthèse exploitable | 1. *Plan structuré du chapitre*<br>2. *Définitions et théorèmes clés (sourcés)*<br>3. *Tableau récapitulatif des notions essentielles* |

---

## 4. Mécanisme de Priorisation Documentaire et Citations

1. **Recherche ciblée (`FTS Ranking`)** :
   - Requête PostgreSQL `ts_rank_cd` exécutée en priorité sur les `documents` et `notes` rattachés au `chapter_id` actif, puis élargie au `subject_id` si moins de 3 extraits sont trouvés.
   - Chaque extrait retenu conserve ses métadonnées : `{ documentId, title, page, excerpt }`.
2. **Budget de contexte maîtrisé** :
   - Les extraits sont plafonnés à **6 000 caractères** au total afin de tenir confortablement dans les fenêtres de contexte gratuites de ChatGPT et Gemini Web sans troncature silencieuse.
3. **Règle de séparation explicite** :
   - Chaque prompt généré inclut l'instruction impérative suivante :
     > *« Base ta réponse en priorité sur les EXTRAITS DE COURS fournis ci-dessous en citant systématiquement [Nom du document, p. X]. Si une notion nécessaire à la compréhension ne figure pas dans les extraits, place-la impérativement dans une section distincte intitulée `### Compléments hors-support (Connaissances générales)`. »*

---

## 5. Gestion Documentée des API Gratuites Optionnelles

L'utilisateur peut, s'il le souhaite, renseigner une clé personnelle issue d'un palier gratuit public :

| Fournisseur optionnel | Modèle cible | Limites indicatives du palier gratuit | Garde-fou ACADEX |
| :--- | :--- | :--- | :--- |
| **Google AI Studio** | `gemini-2.5-flash` (Free Tier) | Limites RPM/RPD soumises aux conditions Google AI Studio (susceptibles d'évoluer ; données potentiellement utilisées par Google sur le tier gratuit) | Plafond local configurable (ex. 20 req/jour), avertissement confidentialité affiché dans Paramètres, bascule auto vers Pont Manuel si `429` |
| **Groq Cloud** | `llama-3.3-70b-versatile` (Free Tier) | Quotas tokens/minute et requêtes/jour limités | Plafond local configurable, timeout strict 15 s, bascule auto vers Pont Manuel |

**Garantie de continuité** : Aucune fonctionnalité d'ACADEX n'est bloquée si `GEMINI_FREE_API_KEY` et `GROQ_FREE_API_KEY` sont absentes.

**Identifiants de modèles** : les identifiants cités ci-dessus évoluent chez les fournisseurs ; ils sont lus depuis la configuration (constante ou variable d'environnement), jamais codés en dur dans la logique (P1, OPEN-002).

**Stockage des extraits (ADR-020)** : les extraits `[S1]…[Sn]` insérés dans le prompt proviennent de `document_pages` et `notes` ; ils sont enregistrés dans `ai_responses.context_excerpts_json` pour vérifier les citations après import.
