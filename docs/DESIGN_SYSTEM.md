# DESIGN_SYSTEM — Obsidian Champagne

## 1. Identité Visuelle et Direction Artistique

Le système de design **Obsidian Champagne** confère à ACADEX une atmosphère éditoriale, sobre et lumineuse, inspirée de l'esthétique **Aurora** :
- **Contraste maîtrisé** : Surfaces minérales profondes en mode sombre et papier chaud en mode clair, rehaussées par des accents or champagne (`#C5A66D` / `#927343`).
- **Effets Aurora & Glassmorphism modéré** : Halos lumineux radiaux très subtils en arrière-plan des en-têtes et cartes vedettes, panneaux translucides (`backdrop-blur-md`) réservés aux barres de navigation flottantes et modales.
- **Lisibilité académique prioritaire** : Aucun effet décoratif ne doit nuire au contraste du texte des cours, des formules ou des tableaux de suivi. Cible WCAG 2.1 AA : texte ≥ 4,5:1, composants d'interface ≥ 3:1 — valeurs ci-dessous vérifiées par calcul (ADR-021, v1.1 du 01/12/2026).

---

## 2. Tokens de Couleurs (CSS Custom Properties)

Les tokens sont définis dans `src/app/globals.css` et mappés dans `tailwind.config.ts` pour piloter nativement **shadcn/ui**.

### Palette Dark Mode (Mode par défaut)
| Token sémantique | Variable CSS | Valeur Hex | Usage principal |
| :--- | :--- | :--- | :--- |
| **Background** | `--background` | `#101010` | Fond principal de l'application |
| **Surface** | `--card` / `--surface` | `#1C1B19` | Cartes de contenu, panneaux latéraux, éditeur |
| **Surface Elevated** | `--popover` / `--surface-elevated` | `#282622` | Modales, menus déroulants, états survolés |
| **Primary** | `--primary` | `#C5A66D` | Boutons principaux, indicateurs actifs, liens clés |
| **Secondary** | `--secondary` | `#806B48` | Fonds de badges secondaires, accents tertiaires, bordures actives — **jamais comme couleur de texte** (3,73:1) |
| **Text** | `--foreground` | `#F1EDE5` | Texte principal et titres |
| **Muted** | `--muted-foreground` | `#A49D91` | Métadonnées, légendes, textes secondaires |
| **Border** | `--border` | `#38342D` | Séparateurs fins (`1px`), contours de cartes |

### Palette Light Mode
| Token sémantique | Variable CSS | Valeur Hex | Usage principal |
| :--- | :--- | :--- | :--- |
| **Background** | `--background` | `#F7F5F0` | Fond principal papier chaud |
| **Surface** | `--card` / `--surface` | `#FFFFFF` | Cartes de contenu et zones de lecture |
| **Surface Elevated** | `--popover` / `--surface-elevated` | `#EFEBE3` | Panneaux surélevés, états actifs légers |
| **Primary** | `--primary` | `#7F643A` | Actions principales, repères de navigation (ajusté depuis `#927343`, ADR-021) |
| **Secondary** | `--secondary` | `#B08D55` | Accents secondaires, fonds de tags — **jamais comme couleur de texte** (3,09:1) |
| **Text** | `--foreground` | `#24221E` | Texte principal haute lisibilité |
| **Muted** | `--muted-foreground` | `#706A60` | Textes secondaires et horodatages (ajusté depuis `#777166`, ADR-021) |
| **Border** | `--border` | `#E4DED2` | Bordures subtiles |

### Couleurs sémantiques d'état (tokens CSS, ECART-13 / ADR-021)
| Rôle | Variable CSS | Dark | Light |
| :--- | :--- | :--- | :--- |
| Succès / Maîtrisé | `--success` | `#4F9C6F` (ajusté depuis `#4E9A6E`) | `#2D754D` (ajusté depuis `#2F7A50`) |
| Avertissement / À réviser | `--warning` | `#D4943A` | `#9A6419` (ajusté depuis `#B5761E`) |
| Danger / Retard critique | `--danger` (= `--destructive`) | `#D0736D` (ajusté depuis `#C85A53`) | `#B03E37` |
| Information / Proposition IA | `--info` | `#5F92BB` (ajusté depuis `#5B8FB9`) | `#3B6E96` |

Chaque couleur d'état atteint ≥ 4,5:1 sur `--background`, `--card` et `--popover` de son thème ; elle s'accompagne toujours d'une icône et d'un texte (jamais la couleur seule).

### Tokens complémentaires requis par shadcn/ui
| Variable CSS | Dark | Light | Usage |
| :--- | :--- | :--- | :--- |
| `--primary-foreground` | `#101010` (8,2:1) | `#FFFFFF` (5,55:1) | Texte des boutons principaux |
| `--secondary-foreground` | `#FFFFFF` | `#24221E` | Texte sur fond `--secondary` |
| `--card-foreground`, `--popover-foreground` | `#F1EDE5` | `#24221E` | Texte des cartes et menus |
| `--muted` | `#282622` | `#EFEBE3` | Fonds atténués |
| `--accent` / `--accent-foreground` | `#282622` / `#F1EDE5` | `#EFEBE3` / `#24221E` | Survols, éléments actifs |
| `--destructive` / `--destructive-foreground` | `#D0736D` / `#101010` | `#B03E37` / `#FFFFFF` | Actions destructives |
| `--input` | `#706A5E` | `#8A8376` | Contour des champs de formulaire (≥ 3:1, WCAG 1.4.11) |
| `--ring` | `#C5A66D` | `#7F643A` | Anneau de focus (2 px) |

`--border` (`#38342D` / `#E4DED2`) reste réservé aux séparateurs décoratifs et contours de cartes ; les champs de formulaire utilisent `--input`.

---

## 3. Typographie et Iconographie

- **Titres (`font-heading`)** : **Manrope** (graisses `600 SemiBold` et `700 Bold`, tracking `-0.02em`), chargée via `next/font/google`.
- **Interface & Corps (`font-sans`)** : **Inter** (graisses `400 Regular`, `500 Medium`, `600 SemiBold`), chargée via `next/font/google`.
- **Données chiffrées** : Classe utilitaire `tabular-nums` (`font-variant-numeric: tabular-nums`) obligatoire sur tous les pourcentages de maîtrise, horaires de cours, compteurs de quotas, durées de sessions et notes d'examens.
- **Iconographie** : **Lucide React** uniquement, trait homogène `strokeWidth={1.75}`, tailles standardisées (`16px` dans les boutons/badges, `20px` dans la navigation, `24px` dans les en-têtes de section).

---

## 4. Règles d'Effets Visuels et Ergonomie Responsive

1. **Halo Aurora discret** : Appliqué uniquement en arrière-plan du header du Dashboard via un gradient radial CSS `radial-gradient(circle at 15% 0%, rgba(197, 166, 109, 0.10), transparent 55%)` (sans animation lourde GPU).
2. **Glassmorphism modéré** : Uniquement sur la barre de navigation mobile inférieure et la barre supérieure sticky (`bg-surface/80 backdrop-blur-md border-b border-border`).
3. **Micro-animations** : Transitions CSS courtes (`150ms` à `200ms`, `ease-out`) sur les survols, ouvertures de tiroirs et barres de progression. Respect automatique de `@media (prefers-reduced-motion: reduce)`.
4. **Adaptabilité multi-écrans** :
   - **Desktop (`≥ 1024px`)** : Sidebar latérale fixe (`240px`) + zone de contenu fluide (`max-w-7xl`).
   - **Tablette (`768px – 1023px`)** : Sidebar rétractable en icônes (`64px`) pour maximiser l'espace de lecture des PDF et du calendrier.
   - **Mobile (`< 768px`)** : Barre de navigation inférieure à 5 accès directs (*Dashboard*, *Cours*, *Documents*, *Planning*, *Assistant IA*) + tiroir complet.
