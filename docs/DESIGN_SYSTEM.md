# DESIGN_SYSTEM — Obsidian Champagne

## 1. Identité Visuelle et Direction Artistique

Le système de design **Obsidian Champagne** confère à ACADEX une atmosphère éditoriale, sobre et lumineuse, inspirée de l'esthétique **Aurora** :
- **Contraste maîtrisé** : Surfaces minérales profondes en mode sombre et papier chaud en mode clair, rehaussées par des accents or champagne (`#C5A66D` / `#927343`).
- **Effets Aurora & Glassmorphism modéré** : Halos lumineux radiaux très subtils en arrière-plan des en-têtes et cartes vedettes, panneaux translucides (`backdrop-blur-md`) réservés aux barres de navigation flottantes et modales.
- **Lisibilité académique prioritaire** : Aucun effet décoratif ne doit nuire au contraste du texte des cours, des formules ou des tableaux de suivi (ratio WCAG AA ≥ 4.5:1 garanti).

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
| **Secondary** | `--secondary` | `#806B48` | Badges secondaires, accents tertiaires, bordures actives |
| **Text** | `--foreground` | `#F1EDE5` | Texte principal et titres |
| **Muted** | `--muted-foreground` | `#A49D91` | Métadonnées, légendes, textes secondaires |
| **Border** | `--border` | `#38342D` | Séparateurs fins (`1px`), contours de cartes |

### Palette Light Mode
| Token sémantique | Variable CSS | Valeur Hex | Usage principal |
| :--- | :--- | :--- | :--- |
| **Background** | `--background` | `#F7F5F0` | Fond principal papier chaud |
| **Surface** | `--card` / `--surface` | `#FFFFFF` | Cartes de contenu et zones de lecture |
| **Surface Elevated** | `--popover` / `--surface-elevated` | `#EFEBE3` | Panneaux surélevés, états actifs légers |
| **Primary** | `--primary` | `#927343` | Actions principales, repères de navigation |
| **Secondary** | `--secondary` | `#B08D55` | Accents secondaires, tags |
| **Text** | `--foreground` | `#24221E` | Texte principal haute lisibilité |
| **Muted** | `--muted-foreground` | `#777166` | Textes secondaires et horodatages |
| **Border** | `--border` | `#E4DED2` | Bordures subtiles |

### Couleurs sémantiques d'état (harmonisées)
- **Succès / Maîtrisé** : `#4E9A6E` (Dark) / `#2F7A50` (Light)
- **Avertissement / À réviser** : `#D4943A` (Dark) / `#B5761E` (Light)
- **Danger / Retard critique** : `#C85A53` (Dark) / `#B03E37` (Light)
- **Information / Proposition IA** : `#5B8FB9` (Dark) / `#3B6E96` (Light)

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
