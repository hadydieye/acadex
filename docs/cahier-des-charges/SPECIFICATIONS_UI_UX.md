# Spécifications UI/UX — Obsidian Champagne (Aurora-inspired, Dark + Light)

> Annexe du [Cahier des charges](../CAHIER_DES_CHARGES.md). Ce document **applique** [DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md) (source de vérité des tokens, polices, effets) ; il n'en redéfinit aucune valeur. Toute couleur citée ci-dessous renvoie à un token (`--primary`, `--surface`, etc.).

---

## 1. Principes d'interaction

1. **Chaque écran mène à une action** : un indicateur ou une alerte est toujours cliquable vers l'écran où l'on agit.
2. **Le système propose, l'utilisateur dispose** : toute proposition (classement, session, flashcard) est visuellement distincte (bordure pointillée, couleur *information*) et dispose des actions Valider / Modifier / Rejeter.
3. **Aucune attente muette** : tout traitement > 300 ms affiche un état (`pending`, squelette, progression).
4. **Lisibilité académique d'abord** : les effets Aurora et le verre dépoli sont limités aux zones prévues par DESIGN_SYSTEM §4 ; jamais derrière du texte de cours, des formules ou des tableaux.
5. **Langue** : tout libellé est en français, vouvoiement, phrases courtes ; dates `JJ/MM/AAAA`, heures `HH:MM`, nombres avec virgule décimale et espace insécable comme séparateur de milliers.

## 2. Coquille de navigation

### 2.1 Sidebar (≥ 1024 px : 240 px ; 768–1023 px : 64 px icônes avec info-bulles)
Ordre des entrées (icône Lucide 20 px, `strokeWidth 1.75`) :

| # | Libellé | Route | Icône | Badge |
| :- | :--- | :--- | :--- | :--- |
| 1 | Tableau de bord | `/` | `LayoutDashboard` | — |
| 2 | Cursus | `/academics` | `GraduationCap` | — |
| 3 | Documents | `/documents` | `FileText` | nb « non classés » |
| 4 | Assistant | `/assistant` | `Sparkles` | — |
| 5 | Planning | `/planner` | `CalendarDays` | nb propositions |
| 6 | Progrès | `/progress` | `TrendingUp` | — |
| 7 | Exercices | `/assessments` | `ListChecks` | nb cartes dues |
| 8 | Automatisations | `/automations` | `Workflow` | nb en attente |
| — | (séparateur bas) | | | |
| 9 | Paramètres | `/settings` | `Settings` | — |

Élément actif : fond `--surface-elevated`, barre verticale 3 px `--primary`, texte `--foreground`, `aria-current="page"`. En-tête de la Sidebar : wordmark « ACADEX » (Manrope 700) et libellé du semestre courant (Inter 500, `--muted-foreground`).

### 2.2 Barre inférieure mobile (< 768 px)
5 entrées : Tableau de bord, Cursus, Documents, Planning, Assistant (DESIGN_SYSTEM §4) + bouton « Plus » ouvrant un tiroir avec les 4 autres entrées. Hauteur 64 px + zone de sécurité iOS ; verre dépoli `bg-surface/80 backdrop-blur-md`. Cibles ≥ 44 × 44 px.

### 2.3 Topbar (sticky, 56 px, verre dépoli)
Gauche : bouton menu (mobile/tablette) et fil d'Ariane (`Cursus › Algèbre linéaire › Ch. 2 Matrices`, tronqué au milieu sur mobile). Centre/droite : champ de recherche (desktop) ou icône loupe (mobile) ; cloche avec compteur ; bascule de thème ; avatar (initiales) avec menu *Profil*, *Paramètres*, *Se déconnecter*.

## 3. Structure des pages

Gabarit commun :
```text
┌ Topbar ───────────────────────────────────────────────┐
│ En-tête de page : Titre H1 (Manrope 600) · sous-titre   │
│                   · actions principales (droite)        │
│ Barre d'outils : filtres · tri · recherche locale       │
│ Contenu : grille 12 colonnes, gouttière 24 px (16 mobile)│
└────────────────────────────────────────────────────────┘
```
Une seule action primaire (bouton `--primary`) par en-tête ; actions secondaires en bouton contour ; actions destructives dans un menu « ⋯ » ou une zone de danger.

## 4. Composants réutilisables

| Composant | Base | Spécification de comportement |
| :--- | :--- | :--- |
| `PageHeader` | — | Titre, sous-titre, actions, fil d'Ariane optionnel |
| `StatTile` | Card | Libellé, valeur `tabular-nums` (Manrope 700, 28 px), variation optionnelle, lien ; état squelette |
| `MasteryGauge` | SVG | Arc 0–100 %, repère d'objectif, repère « plafond 40 % » si applicable, valeur centrale ; `role="img"` + `aria-label` « Maîtrise 62 %, objectif 80 % » |
| `ProgressBar` | Radix Progress | Hauteur 6 px, couleur selon l'état (succès/avertissement/danger), valeur annoncée |
| `StatusBadge` | Badge | 5 états de chapitre, 5 statuts de document, statuts de tâche et de session ; couleur sémantique + icône + texte (jamais la couleur seule) |
| `SubjectChip` | Badge | Pastille couleur de matière + code ou nom |
| `EntityCard` | Card | Carte cliquable (matière, document, évaluation) avec menu « ⋯ » |
| `DataTable` | TanStack Table + shadcn Table | Tri par colonne (`aria-sort`), pagination 25/50/100, sélection multiple (P1), ligne vide explicite, en-tête collant ; en mobile : bascule en liste de cartes |
| `FormField` | RHF + Zod + shadcn Form | Label visible, aide, message d'erreur sous le champ (`aria-describedby`), indicateur « (facultatif) » |
| `ConfirmDialog` | AlertDialog | Titre, conséquences, bouton destructif ; variante « saisie du nom » |
| `ImpactSummary` | — | Liste des impacts de suppression avec compteurs |
| `ProposalCard` | Card | Bordure pointillée `--info`, source (« Proposé par le planificateur »), Valider / Modifier / Rejeter |
| `UploadQueue` | — | Liste des fichiers d'un lot avec progression et état (M03 §8) |
| `DocumentViewer` | PDF natif / image / texte paginé | Navigation par page, zoom, saut de page, lien profond `?page=` |
| `TiptapEditor` | Tiptap | Barre d'outils fixe (desktop) ou flottante (mobile), commande `/`, callouts, indicateur d'enregistrement |
| `CitationPill` | Badge | `[S2] Cours1.pdf p. 4` ; vérifiée (succès) / non vérifiée (avertissement) ; ouvre l'aperçu |
| `CalendarView` | FullCalendar | Thème tokens ; légende M05 §2 ; glisser-déposer pour les sessions approuvées uniquement |
| `Flashcard` | — | Recto/verso, retournement (animation 200 ms, désactivée si mouvement réduit), 4 boutons de notation |
| `EmptyState` | — | Icône 24 px, titre, explication en une phrase, action principale |
| `ErrorState` | — | Icône danger, message non technique, « Réessayer », identifiant de corrélation affichable |
| `Skeleton` | shadcn Skeleton | Forme du contenu final ; animation pulsée désactivée si mouvement réduit |
| `Toast` | Sonner (shadcn) | Bas-droite desktop, haut mobile ; 4 s (succès/info), 8 s ou persistant (erreur) ; `aria-live="polite"` (erreurs : `assertive`) |
| `NotificationPanel` | Sheet | Liste, « Tout marquer comme lu », pagination |
| `CommandPalette` | cmdk | Recherche globale + commandes rapides (« Nouvelle tâche », « Importer ») |

## 5. Règles par famille de composants

**Cartes** : fond `--surface`, bordure 1 px `--border`, rayon 12 px, padding 20 px (16 mobile) ; survol : `--surface-elevated` (150 ms). Une carte cliquable entière a un seul lien principal (pas de liens imbriqués).

**Tableaux** : chiffres alignés à droite en `tabular-nums` ; dates relatives (« il y a 2 h ») avec date absolue en info-bulle ; au-delà de 100 lignes, pagination serveur.

**Formulaires** : validation à la perte de focus puis à la saisie après la première erreur ; bouton de soumission jamais désactivé pour cause d'erreur (il déclenche l'affichage des erreurs), sauf pendant `pending` ; focus sur le premier champ en erreur ; `Entrée` soumet ; fermeture d'une modale avec modifications non enregistrées → confirmation.

**Modales** : largeur 480 px (formulaires simples), 720 px (aperçus) ; plein écran sur mobile (feuille du bas) ; `Échap` ferme ; focus piégé et restitué au déclencheur.

**Menus** : menu « ⋯ » ouvrable au clavier (`Entrée`/`Espace`, flèches) ; éléments destructifs en dernier, texte `--danger`.

**Notifications** : voir M00 §4.4 (types, couleurs, compteur).

**Indicateurs de progression** : barres pour une valeur bornée (maîtrise, quota, téléversement) ; spinner uniquement dans les boutons `pending` ; progression indéterminée (barre animée) pour l'extraction.

## 6. États standard

| État | Règle |
| :--- | :--- |
| Chargement | Squelettes à la forme du contenu ; jamais de spinner plein écran après le premier rendu ; streaming par zone (React Suspense) |
| Vide | `EmptyState` avec action ; texte spécifique au contexte (pas de « Aucune donnée ») |
| Erreur | `ErrorState` local à la zone ; les autres zones restent utilisables ; toast pour les erreurs d'action |
| Succès | Toast court pour les actions sans changement visible ; sinon mise à jour visible sans toast |
| Hors ligne | Bandeau haut « Vous êtes hors ligne — les modifications ne seront pas enregistrées » |
| Accès refusé | Page 403 dédiée |
| Introuvable | Page 404 avec retour au parent |

## 7. Adaptation responsive

| Élément | Mobile < 768 | Tablette 768–1023 | Desktop ≥ 1024 |
| :--- | :--- | :--- | :--- |
| Navigation | Barre inférieure + tiroir | Sidebar icônes | Sidebar 240 px |
| Dashboard | 1 colonne, ordre Z1→Z10 | 2 colonnes | Grille M01 §2 |
| Calendrier | Vue Liste par défaut, Jour disponible | Semaine | Semaine |
| Tableaux | Cartes empilées | Tableau avec colonnes secondaires masquées | Tableau complet |
| Aperçu document | Plein écran, métadonnées en onglet | Aperçu + panneau repliable | Aperçu + panneau latéral 360 px |
| Assistant | Historique en tiroir | Historique en tiroir | Historique en colonne 280 px |
| Éditeur | Barre d'outils flottante au-dessus du clavier | Fixe | Fixe |
| Modales | Feuille du bas plein écran | Centrées | Centrées |

## 8. Inventaire des écrans

| ID | Module | Route | Spécification |
| :--- | :--- | :--- | :--- |
| SCR-AUTH-01/02/03 | Socle | `/login`, `/login/reset`, `/login/update-password` | [M00 §2](./M00_SOCLE_TRANSVERSE.md) |
| SCR-NAV-01, SCR-SRCH-01, SCR-NOTIF-01 | Socle | coquille, palette, panneau | [M00](./M00_SOCLE_TRANSVERSE.md) |
| SCR-DASH-01 | Dashboard | `/` | [M01 §2](./M01_DASHBOARD.md) |
| SCR-ACAD-01 à 07 | Académique | `/academics/**` | [M02 §2](./M02_GESTION_ACADEMIQUE.md) |
| SCR-DOC-01 à 04 | Documents | `/documents/**` | [M03 §2](./M03_CENTRE_DOCUMENTAIRE.md) |
| SCR-AI-01 | Assistant | `/assistant` | [M04 §2](./M04_ASSISTANT_IA.md) |
| SCR-PLAN-01 à 07 | Planning | `/planner/**` | [M05 §2](./M05_PLANIFICATEUR.md) |
| SCR-PROG-01 à 03 | Progrès | `/progress/**` | [M06 §2](./M06_SUIVI_PROGRES.md) |
| SCR-ASSESS-01 à 06 | Exercices | `/assessments/**`, `/review` | [M07 §2](./M07_EXERCICES_REVISIONS.md) |
| SCR-AUTO-01 | Automatisations | `/automations` | [M08 §5](./M08_MOTEUR_AUTOMATISATION.md) |
| SCR-SET-01 | Paramètres | `/settings/**` | [M09 §2](./M09_PARAMETRES.md) |

Chaque fiche module précise pour ses écrans : objectif, structure, composants, données, actions et états.

## 9. Critères de conformité visuelle

Vérifiés par revue manuelle et captures Playwright (comparaison visuelle sur les écrans P0 en Dark et Light, 3 tailles) — TC-UI-001 :
- Couleurs exclusivement issues des tokens (aucune valeur hexadécimale en dur hors `globals.css`, contrôle par règle de lint).
- Polices : Manrope (titres), Inter (interface) ; `tabular-nums` sur toute valeur chiffrée.
- Halo Aurora uniquement sur l'en-tête du Dashboard ; verre dépoli uniquement Topbar et barre mobile.
- Icônes Lucide uniquement, 16/20/24 px.

> Remarque : DESIGN_SYSTEM ne définit pas de token pour la couleur *information* en variable CSS (`--info`) ni pour les états *succès/avertissement/danger* ; ils sont donnés en hexadécimal. Leur déclaration en variables (`--success`, `--warning`, `--danger`, `--info`) est requise pour appliquer la règle « tokens uniquement » (ECART-13).
