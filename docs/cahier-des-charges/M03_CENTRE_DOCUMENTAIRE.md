# M03 — Centre documentaire (`documents`)

> Annexe du [Cahier des charges](../CAHIER_DES_CHARGES.md). Préfixe : `DOC`. Références : [PRD Module 3](../PRD.md), [DOCUMENT_PROCESSING.md](../DOCUMENT_PROCESSING.md), [DATABASE_SCHEMA §3.7](../DATABASE_SCHEMA.md), [SECURITY §4](../SECURITY.md).

---

## 1. Objectifs et utilité

Transformer des supports dispersés (PDF du professeur, diapositives, photos de tableau) en un corpus **classé, consultable et interrogeable**, sur lequel s'appuient la recherche, l'assistant IA, les citations et la génération d'exercices.

Trois objets distincts sont manipulés et ne doivent jamais être confondus :

| Objet | Stockage | Modifiable ? | Rôle |
| :--- | :--- | :--- | :--- |
| **Fichier original** | Supabase Storage, bucket privé `acadex-documents`, chemin `{user_id}/{year}/{document_id}/{sanitized_filename}` | Jamais (BR-034) | Preuve et source ; téléchargeable et prévisualisable |
| **Texte extrait** | Table `document_pages` (une ligne par page/diapositive, ADR-017) | Uniquement par une nouvelle extraction | Recherche, citations, contexte IA |
| **Métadonnées** | Colonnes de `documents` (titre, type, rattachement, statut, suggestion, tailles) | Titre, type et rattachement par l'utilisateur ; statut par le système | Classement, filtrage, suivi |

## 2. Écrans

| ID | Route | Objectif |
| :--- | :--- | :--- |
| SCR-DOC-01 | `/documents` | Bibliothèque : filtres (matière, chapitre, type, statut, « Non classés »), tri (date, titre, taille), vue liste/grille, recherche dans les documents, jauge de quota |
| SCR-DOC-02 | Modale / tiroir d'import | Sélection (glisser-déposer, sélecteur, caméra/galerie mobile), file des fichiers avec progression et état, rattachement optionnel a priori |
| SCR-DOC-03 | `/documents/[id]` | Détail : aperçu (PDF/image natif, texte paginé pour DOCX/PPTX/TXT), panneau métadonnées, bandeau de suggestion de classement, onglet « Texte extrait », actions |
| SCR-DOC-04 | Bandeau de suggestion (dans SCR-DOC-03 et dans la file d'import) | Valider / Modifier le classement proposé |

## 3. Formats

| Format | Extensions | MIME acceptés | Prise en charge MVP |
| :--- | :--- | :--- | :--- |
| PDF | `.pdf` | `application/pdf` | Texte natif + OCR des pages scannées (P0) |
| Word | `.docx` | `application/vnd.openxmlformats-officedocument.wordprocessingml.document` | P0 |
| PowerPoint | `.pptx` | `application/vnd.openxmlformats-officedocument.presentationml.presentation` | P0, une « page » = une diapositive |
| Texte | `.txt`, `.md` | `text/plain`, `text/markdown` | P0, pages simulées de 2 500 caractères |
| Images | `.png`, `.jpg`, `.jpeg`, `.webp` | `image/png`, `image/jpeg`, `image/webp` | P0 (OCR `fra+eng`) ; qualité dépendante de la photo |
| Non pris en charge | `.doc`, `.ppt`, `.odt`, `.heic`, `.zip`, etc. | — | Refus explicite avec conseil de conversion (BR-030) |

## 4. Parcours d'ingestion (10 étapes)

```mermaid
stateDiagram-v2
    [*] --> Selection
    Selection --> ControleClient: fichier choisi
    ControleClient --> Refuse: format/taille/quota invalide
    ControleClient --> Doublon: hash déjà connu
    Doublon --> Selection: Annuler / Ouvrir l'existant
    Doublon --> uploaded: Importer quand même
    ControleClient --> uploaded: requestDocumentUpload OK
    uploaded --> queued: PUT Storage OK + confirmDocumentUpload
    uploaded --> abandonne: aucun fichier après 24 h (purge)
    queued --> processing: worker lit le message
    processing --> ready: extraction OK
    processing --> failed: erreur définitive ou 3 tentatives
    processing --> queued: interruption (visibilité expirée)
    failed --> queued: Relancer (utilisateur)
    ready --> Classe: suggestion validée / classement manuel
    ready --> queued: Ré-extraire (utilisateur)
```

| # | Étape | Où | Règle / comportement |
| :--- | :--- | :--- | :--- |
| 1 | Sélection | Navigateur | Jusqu'à 10 fichiers par lot (H-11). Sur mobile, l'input accepte `capture` (caméra) et la galerie. |
| 2 | Vérification du format | Navigateur puis serveur | Extension **et** MIME doivent appartenir à la liste blanche et concorder (BR-030). Le serveur revérifie dans `requestDocumentUpload`. Le worker vérifie la signature binaire (magic bytes). |
| 3 | Vérification de la taille et du quota | Navigateur puis serveur | 0 < taille ≤ 50 Mo (BR-031) ; `usage + taille ≤ quota` (BR-032). Contrôle du doublon par SHA-256 calculé côté navigateur (BR-033, ESR-04). |
| 4 | Téléversement | Navigateur → Storage | URL signée d'upload ; barre de progression par fichier ; annulation possible ; en cas d'échec réseau, bouton « Réessayer » pour ce fichier seulement. |
| 5 | Extraction du contenu | Worker Python | `confirmDocumentUpload` → statut `queued`, message PGMQ, réveil du worker. Extraction selon DOCUMENT_PROCESSING §2 ; le texte est normalisé (espaces, césures de fin de ligne). |
| 6 | Identification du type | Worker | Règles pondérées DOCUMENT_PROCESSING §3.1 → `document_type` ; `autre` par défaut. |
| 7 | Suggestion de classement | Worker | Similarité lexicale DOCUMENT_PROCESSING §3.2 sur le **semestre courant** ; si score ≥ 0,35 : `suggested_subject_id`, `suggested_chapter_id`, `suggestion_confidence` (BR-036). |
| 8 | Validation ou modification | Utilisateur | Bandeau : « Classement suggéré : *Algèbre linéaire › Ch. 2 Matrices* (confiance 72 %) — **Valider** / **Modifier** ». Rien n'est appliqué sans action (BR-035). Le type de document est aussi modifiable. |
| 9 | Indexation | PostgreSQL | `document_pages.search_vector` (colonne générée par page) mise à jour dès l'écriture des pages. |
| 10 | Disponibilité | Recherche + IA | Contenu disponible dans la recherche et le contexte IA uniquement au statut `ready` avec texte non vide (BR-038). Notification `doc_ready` créée. |

## 5. Exigences fonctionnelles

| ID | Exigence | Priorité | Réf. existante |
| :--- | :--- | :--- | :--- |
| FR-DOC-001 | Importer un ou plusieurs fichiers (≤ 10 par lot) par glisser-déposer, sélecteur de fichiers, caméra ou galerie mobile. | P0 | PRD FR-DOC-01 |
| FR-DOC-002 | Refuser avant téléversement tout fichier hors liste blanche, vide, > 50 Mo ou dépassant le quota, avec message spécifique par fichier, sans bloquer les autres fichiers du lot. | P0 | SECURITY §4 |
| FR-DOC-003 | Détecter un doublon (même SHA-256) et proposer : Ouvrir l'existant / Importer quand même / Annuler. | P0 | — (mission §5.3) — ESR-04 |
| FR-DOC-004 | Téléverser via URL signée avec progression, annulation et nouvelle tentative par fichier. | P0 | API `requestDocumentUpload` |
| FR-DOC-005 | Suivre le cycle `uploaded → queued → processing → ready / failed` avec rafraîchissement automatique (toutes les 3 s tant qu'un document du lot est `queued`/`processing`, arrêt ensuite). | P0 | PRD FR-DOC-02 |
| FR-DOC-006 | Extraire le texte par page/diapositive pour PDF, DOCX, PPTX, TXT/MD et images, avec OCR automatique des pages PDF scannées. | P0 | DOCUMENT_PROCESSING §2 |
| FR-DOC-007 | Classer automatiquement le type pédagogique (7 valeurs) et le laisser modifiable. | P0 | PRD FR-DOC-03 |
| FR-DOC-008 | Proposer un rattachement matière/chapitre avec score de confiance ; aucune application sans validation. | P0 | PRD FR-DOC-04, FR-DOC-05 |
| FR-DOC-009 | Classer manuellement (matière, chapitre, leçon optionnelle) à tout moment, y compris un document sans suggestion. | P0 | PRD FR-DOC-05 |
| FR-DOC-010 | Permettre un rattachement a priori lors de l'import (le choix utilisateur vaut validation, BR-035). | P0 | API `requestDocumentUpload` |
| FR-DOC-011 | Prévisualiser : visionneuse native PDF/image ; rendu paginé du texte extrait pour DOCX/PPTX/TXT ; navigation directe vers une page (`?page=N`). | P0 | PRD FR-DOC-06 |
| FR-DOC-012 | Afficher l'onglet « Texte extrait » page par page, pour vérifier la qualité de l'extraction. | P0 | — (mission : distinguer original et texte extrait) |
| FR-DOC-013 | Relancer l'extraction d'un document `failed` ou ré-extraire un document `ready`. | P0 | API `retryDocumentExtraction` |
| FR-DOC-014 | Renommer le titre affiché sans modifier `original_filename`. | P0 | — |
| FR-DOC-015 | Télécharger le fichier original. | P0 | — |
| FR-DOC-016 | Supprimer un document (fichier + ligne) après confirmation. | P0 | API `deleteDocument` |
| FR-DOC-017 | Filtrer la bibliothèque (matière, chapitre, type, statut, « Non classés ») et trier (date, titre, taille). | P0 | — |
| FR-DOC-018 | Afficher l'espace utilisé / quota, avec avertissement à 80 % et blocage des imports au-delà du quota. | P0 | — (mission §5.3, §5.9) |
| FR-DOC-019 | Signaler un OCR partiel (pages sans texte exploitable) par un avertissement listant les pages concernées. | P0 | — (mission §5.3) — ESR-04 |
| FR-DOC-020 | Actions groupées : classer, changer de type, supprimer plusieurs documents sélectionnés. | P1 | — |
| FR-DOC-021 | Indexation par page dans une table dédiée `document_pages` pour la recherche paginée à grande échelle. | P0 | ADR-017 — ESR-11 |

## 6. Comportements en cas d'erreur

Le worker écrit dans `extraction_error` un code normalisé suivi d'un message lisible : `CODE: message`.

| Cas | Détection | Statut final | Message utilisateur | Action proposée |
| :--- | :--- | :--- | :--- | :--- |
| Format non pris en charge | Navigateur/serveur (extension, MIME) ou worker (magic bytes ≠ extension) | Refus avant upload / `failed` `UNSUPPORTED_FORMAT` | « Format non pris en charge. Convertissez le fichier en PDF, DOCX ou PPTX. » | — |
| Fichier corrompu | Échec d'ouverture `fitz`/`python-docx`/`python-pptx`/Pillow | `failed` `CORRUPTED_FILE` | « Le fichier semble endommagé et ne peut pas être lu. » | Supprimer / Remplacer |
| Document protégé | PDF chiffré (`doc.needs_pass`) ou Office chiffré | `failed` `PASSWORD_PROTECTED` | « Ce document est protégé par mot de passe. Retirez la protection puis réimportez-le. » | Supprimer |
| Échec d'extraction (exception inattendue) | Exception non classée | 3 tentatives (vt 120 s) puis `failed` `EXTRACTION_ERROR` | « L'extraction a échoué. » | Relancer |
| Aucun texte (image sans texte, PDF vide) | < 15 caractères valides sur tout le document | `ready` + avertissement `NO_TEXT` | « Aucun texte exploitable : le document reste consultable mais n'est pas utilisé par la recherche ni l'assistant. » | — |
| OCR incomplet | Au moins une page < 15 caractères valides, mais pas toutes | `ready` + avertissement `OCR_PARTIAL` (liste des pages) | « Texte non reconnu sur les pages 3, 7. » | Ré-extraire / Ajouter une note manuelle |
| Doublon | Hash identique (ESR-04) | Pas d'upload sauf choix contraire | « Ce fichier a déjà été importé le {date} sous le titre {titre}. » | Ouvrir / Importer quand même / Annuler |
| Dépassement de quota | `usage + taille > quota` | Refus avant upload | « Espace insuffisant : {libre} disponibles, fichier de {taille}. » | Lien vers la bibliothèque triée par taille |
| Interruption du téléversement | Erreur réseau pendant le PUT | Reste `uploaded` | « Le téléversement a été interrompu. » | Réessayer ; purge automatique après 24 h (BR-041) |
| Interruption du traitement | Worker arrêté/endormi pendant `processing` | Message PGMQ redevient visible ; repasse `queued` | Badge « En attente du service de traitement » | Automatique (rattrapage cron, AUTO-R11) |
| Dépassement de durée | Traitement > 10 min | `failed` `TIMEOUT` | « Le traitement a pris trop de temps (document très volumineux ?). » | Relancer |
| Page trop volumineuse pour l'index | Texte d'une page > 900 000 caractères (limite `tsvector`, cas exceptionnel avec l'index par page) | `ready` + avertissement `INDEX_TRUNCATED` (pages concernées) | « Le texte de la page {N} est trop long : seule sa première partie est indexée. » | — (ADR-017) |

## 7. Données et contrats

- Tables `documents` (DATABASE_SCHEMA §3.7, avec `content_hash` et `extraction_warnings` — ESR-04) et `document_pages` (§3.16, ADR-017).
- Server Actions : `requestDocumentUpload`, `confirmDocumentUpload`, `confirmDocumentClassification`, `retryDocumentExtraction`, `deleteDocument` (existants). **Manquants** : `updateDocumentMetadata` (titre, type), `getStorageUsage`, `checkDuplicate` (peut être fusionné dans `requestDocumentUpload` avec un paramètre `contentHash` et `allowDuplicate`) — CAM-04.
- Route Handlers : `GET /api/documents/[id]/preview`, `GET /api/documents/status` (sondage), `POST /api/webhooks/worker-callback`. L'URL signée d'upload est fournie par `requestDocumentUpload` (ECART-06 résolu).
- Règles métier : BR-030 à BR-041, BR-001, BR-002.

## 8. États de l'interface

| Élément | États |
| :--- | :--- |
| Ligne de la file d'import | `En attente` → `Envoi 0–100 %` → `En file` → `Extraction en cours` → `Prêt` / `Échec` (+ motif) / `Refusé` (+ motif) |
| Badge statut document | `uploaded` « Envoi incomplet » (gris), `queued` « En file » (info), `processing` « Extraction… » (info, animé sauf `prefers-reduced-motion`), `ready` « Prêt » (succès), `failed` « Échec » (danger) ; avertissement superposé (icône triangle) si `extraction_warnings` non vide |
| Bibliothèque vide | « Aucun document. Importez votre premier support de cours. » + bouton Importer |
| Filtre sans résultat | « Aucun document ne correspond à ces filtres. » + Réinitialiser |
| Aperçu indisponible (URL signée expirée) | Renouvellement automatique transparent de l'URL (5 min) |

## 9. Critères d'acceptation

| AC | FR | Étant donné | Quand | Alors | TC | Niveau |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| AC-DOC-001 | FR-DOC-001 | la modale d'import | il dépose 3 fichiers valides (PDF, DOCX, PPTX) | 3 lignes apparaissent et progressent indépendamment jusqu'à « En file » | TC-DOC-001 | E2E |
| AC-DOC-002 | FR-DOC-002 | un lot de 2 fichiers dont un `.doc` | il lance l'import | le `.doc` est marqué « Refusé — format non pris en charge » et l'autre fichier est importé | TC-DOC-002 | E2E |
| AC-DOC-003 | FR-DOC-002 | un fichier de 51 Mo | il le sélectionne | il est refusé avant tout appel au Storage | TC-DOC-003 | U |
| AC-DOC-004 | FR-DOC-002 | un fichier `cours.pdf` dont le contenu est un exécutable renommé | il est traité par le worker | le statut final est `failed` avec `UNSUPPORTED_FORMAT` | TC-DOC-004 | I |
| AC-DOC-005 | FR-DOC-003 | `algebre.pdf` déjà importé | il importe le même fichier renommé `copie.pdf` | la boîte de doublon s'affiche avec le titre et la date d'origine | TC-DOC-005 | E2E |
| AC-DOC-006 | FR-DOC-004 | un téléversement en cours | il clique Annuler | aucun objet n'est créé dans Storage et la ligne `documents` est supprimée | TC-DOC-006 | I |
| AC-DOC-007 | FR-DOC-005 | un PDF texte de 10 pages, worker actif | il l'importe | le badge passe à « Prêt » sans rechargement manuel et le sondage s'arrête | TC-DOC-007 | E2E |
| AC-DOC-008 | FR-DOC-006 | `slides.pptx` de 12 diapositives | l'extraction se termine | `document_pages` contient 12 lignes numérotées 1 à 12 et `page_count = 12` | TC-DOC-008 | I |
| AC-DOC-009 | FR-DOC-006 | `scanned.pdf` (2 pages image) | l'extraction se termine | le texte OCR est présent pour les 2 pages | TC-DOC-009 | I |
| AC-DOC-010 | FR-DOC-007 | un document dont l'en-tête contient « Examen — Durée : 2 h — Barème » | l'extraction se termine | `document_type = annale_examen` ; l'utilisateur peut le changer en `td` | TC-DOC-010 | I |
| AC-DOC-011 | FR-DOC-008 | un chapitre « Matrices » et un PDF dont les 3 premières pages citent « matrice » 15 fois | l'extraction se termine | le bandeau propose ce chapitre ; `subject_id` et `chapter_id` restent NULL et `classification_confirmed = false` | TC-DOC-011 | I |
| AC-DOC-012 | FR-DOC-008 | le bandeau de suggestion | il clique « Valider » | `subject_id`/`chapter_id` prennent les valeurs suggérées et `classification_confirmed = true` | TC-DOC-012 | E2E |
| AC-DOC-013 | FR-DOC-009 | un document sans suggestion (score < 0,35) | il choisit manuellement matière et chapitre | le classement est enregistré et le document quitte « Non classés » | TC-DOC-013 | E2E |
| AC-DOC-014 | FR-DOC-009 | le formulaire de classement | il choisit un chapitre n'appartenant pas à la matière choisie | l'enregistrement est refusé (BR-037) | TC-DOC-014 | U |
| AC-DOC-015 | FR-DOC-010 | l'import depuis la page d'un chapitre | il importe un PDF | le document est rattaché à ce chapitre avec `classification_confirmed = true`, même si la suggestion diffère (la divergence est signalée) | TC-DOC-015 | I |
| AC-DOC-016 | FR-DOC-011 | un PDF prêt | il ouvre `/documents/{id}?page=4` | la visionneuse s'ouvre à la page 4 | TC-DOC-016 | E2E |
| AC-DOC-017 | FR-DOC-012 | un DOCX prêt | il ouvre l'onglet « Texte extrait » | le texte est affiché section par section, titres conservés | TC-DOC-017 | E2E |
| AC-DOC-018 | FR-DOC-013 | un document `failed` | il clique « Relancer » | le statut passe à `queued`, `extraction_error` est vidé, et le compteur de tentatives est réinitialisé | TC-DOC-018 | I |
| AC-DOC-019 | FR-DOC-014 | un document | il renomme son titre | `title` change, `original_filename` et le fichier Storage sont inchangés | TC-DOC-019 | I |
| AC-DOC-020 | FR-DOC-015 | un document | il clique Télécharger | le fichier téléchargé est identique octet pour octet à l'original (même SHA-256) | TC-DOC-020 | E2E |
| AC-DOC-021 | FR-DOC-016 | un document cité par une question | il le supprime | l'objet Storage et la ligne sont supprimés ; `questions.source_document_id` passe à NULL ; les citations historiques gardent le titre | TC-DOC-021 | I |
| AC-DOC-022 | FR-DOC-017 | 20 documents dont 4 non classés | il active le filtre « Non classés » | exactement 4 documents sont listés | TC-DOC-022 | E2E |
| AC-DOC-023 | FR-DOC-018 | un usage à 81 % du quota | il ouvre la bibliothèque | une alerte d'avertissement s'affiche avec l'espace restant | TC-DOC-023 | E2E |
| AC-DOC-024 | FR-DOC-018 | 10 Mo restants | il importe un fichier de 12 Mo | le fichier est refusé avec le message de quota | TC-DOC-024 | I |
| AC-DOC-025 | FR-DOC-019 | un PDF dont les pages 3 et 7 sont des images illisibles | l'extraction se termine | statut `ready`, avertissement `OCR_PARTIAL` listant les pages 3 et 7 | TC-DOC-025 | I |
| AC-DOC-026 | FR-DOC-006 | un PDF chiffré | l'extraction se termine | statut `failed`, code `PASSWORD_PROTECTED`, message dédié | TC-DOC-026 | I |
| AC-DOC-027 | FR-DOC-005 | le worker arrêté pendant `processing` | 120 s s'écoulent puis le worker redémarre | le message est relu et le document atteint `ready` sans action utilisateur | TC-DOC-027 | I |
| AC-DOC-028 | FR-DOC-020 | 3 documents sélectionnés | il applique « Classer dans Ch. 2 » | les 3 documents sont rattachés et confirmés | TC-DOC-028 | E2E |
| AC-DOC-029 | FR-DOC-021 | un livre de 400 pages | il recherche un terme présent seulement p. 380 | le résultat indique p. 380 | TC-DOC-029 | I |

## 10. Dépendances
M02 (cible du classement), M00 (recherche), M04 (contexte IA), M07 (source des questions), M08 (rattrapage, purge, rappel « document non classé »), Worker Python, PGMQ.
