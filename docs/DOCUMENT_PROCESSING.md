# DOCUMENT_PROCESSING — Extraction et Traitement Documentaire

## 1. Architecture du Pipeline d'Ingestion

Le traitement documentaire est découplé du serveur web Next.js afin de respecter les limites mémoire/CPU de Vercel et de supporter l'OCR sur des supports scannés ou photographiés.

```mermaid
sequenceDiagram
    actor User as Étudiant (Navigateur)
    participant Next as Next.js Server (Vercel)
    participant Storage as Supabase Storage
    participant PGMQ as PostgreSQL (PGMQ)
    participant Worker as Worker Python Documentaire

    User->>Next: 1. requestDocumentUpload(meta)
    Next-->>User: Signed Upload URL + documentId
    User->>Storage: 2. PUT fichier binaire (bucket privé)
    User->>Next: 3. confirmDocumentUpload(documentId)
    Next->>PGMQ: 4. pgmq.send('document_extraction', { documentId })
    Next-->>Worker: 5. POST /process (réveil via after(), après la réponse)
    Worker->>PGMQ: 6. pgmq.read('document_extraction', vt=120)
    Worker->>Storage: 7. Télécharge fichier via Service Role
    Worker->>Worker: 8. Extraction texte / OCR + Classification heuristique
    Worker->>PGMQ: 9. INSERT document_pages + UPDATE documents (statut, type, suggestions)
    Worker->>PGMQ: 10. pgmq.delete(msg_id)
    Worker->>Next: 11. POST /api/webhooks/worker-callback
    Next-->>User: Notification "Document prêt et classé"
```

---

## 2. Bibliothèques Python Spécialisées par Format

Le Worker Python (`worker/`) s'appuie exclusivement sur des bibliothèques éprouvées et open source :

| Format | Extensions | Bibliothèque Python | Stratégie d'extraction |
| :--- | :--- | :--- | :--- |
| **PDF** | `.pdf` | `pymupdf` (`fitz`) + `pytesseract` | Extraction page par page (`page.get_text("text")`). Si une page contient < 30 caractères mais comporte des images (PDF scanné), rendu raster à 200 DPI et exécution OCR `pytesseract` (`lang='fra+eng'`). |
| **Word** | `.docx` | `python-docx` | Parcours ordonné des paragraphes (préservation des niveaux `Heading 1..3`) et extraction des cellules de tableaux au format Markdown. |
| **PowerPoint** | `.pptx` | `python-pptx` | Extraction diapositive par diapositive (titre, zones de texte, tableaux et notes du présentateur) avec indexation `page = numero_slide`. |
| **Texte / Markdown** | `.txt`, `.md` | Python natif (`charset-normalizer`) | Détection automatique d'encodage (UTF-8 / Latin-1) et découpage logique par sections de 2 500 caractères pour simulation de pages. |
| **Images** | `.png`, `.jpg`, `.jpeg`, `.webp` | `Pillow` + `pytesseract` | Prétraitement léger (conversion niveaux de gris, contraste adaptatif) puis OCR `tesseract-ocr` (`lang='fra+eng'`, comme pour les PDF). Si le texte extrait est vide ou illisible (< 15 caractères valides), statut `ready` avec mention *« Image sans texte exploitable (support visuel uniquement) »*. |

---

## 3. Classification Automatique et Suggestion de Rattachement

Après extraction du texte brut, le worker exécute deux analyses déterministes rapides (sans coût API) :

### 3.1 Détection du type de document (`document_type`)
Analyse des 1 500 premiers caractères et du nom de fichier via règles pondérées :
- `annale_examen` : présence de *« examen »*, *« session »*, *« durée : »*, *« barème »*, *« sujet »*.
- `td` : présence de *« travaux dirigés »*, *« fiche de td »*, *« exercice 1 »*.
- `tp` : présence de *« travaux pratiques »*, *« manipulation »*, *« notebook »*, *« implémentation »*.
- `fiche_revision` : document court (< 5 pages) avec forte densité de listes/définitions ou titre *« résumé »* / *« fiche »*.
- `cours_magistral` : présence de *« chapitre »*, *« cours magistral »*, *« plan du cours »*, *« professeur »*.
- `livre_reference` : volume > 40 pages avec table des matières / ISBN.

### 3.2 Suggestion de Matière et de Chapitre
1. Le worker interroge les matières et chapitres du semestre actif de l'utilisateur.
2. Il calcule un score de similarité lexicale (correspondance exacte du code matière, occurrences pondérées des mots-clés du titre de matière et des titres de chapitres dans les 3 premières pages).
3. Si le meilleur score dépasse le seuil `0.35`, `suggested_subject_id`, `suggested_chapter_id` et `suggestion_confidence` sont renseignés.
4. Dans l'interface, un bandeau affiche la suggestion avec deux boutons : **Valider le classement** ou **Modifier**.

---

## 4. Hébergement Économique du Worker Python

- **Conteneurisation** : `worker/Dockerfile` léger basé sur `python:3.11-slim` + `tesseract-ocr` (inclut `eng`) + `tesseract-ocr-fra` (~180 Mo) ; serveur HTTP FastAPI + uvicorn.
- **Stockage du résultat (ADR-017)** : une ligne `document_pages` par page/diapositive/section ; les numéros de page sont ceux du document source.
- **Accès base (ADR-014)** : rôle PostgreSQL dédié `acadex_worker` (file `document_extraction`, colonnes d'extraction de `documents`, `document_pages`) ; le fichier est téléchargé depuis Storage avec une URL signée ou la clé de service limitée au bucket.
- **Mémoire** : traitement page par page (rendu raster et OCR libérés après chaque page) pour rester compatible avec un hébergeur gratuit à mémoire réduite (OPEN-001).
- **Déploiement compatible budget 0 $** : Déployable sur un service conteneurisé gratuit (ex. Hugging Face Spaces Docker privé ou Render Free Web Service) exposé uniquement sur HTTPS avec authentification obligatoire par en-tête `X-Worker-Secret`.
- **Mode dégradé garanti** : Si le worker externe est temporairement endormi ou indisponible, les fichiers restent stockés en sécurité dans Supabase Storage et la file PGMQ conserve les tâches en attente sans aucune perte.
