# Exigences non fonctionnelles (NFR) et exigences de sécurité

> Annexe du [Cahier des charges](../CAHIER_DES_CHARGES.md). Chaque exigence indique **comment** elle est mesurée. Les seuils repris de [TRD §3](../TRD.md) sont marqués « TRD » ; les autres sont des hypothèses (H) à confirmer après une première mesure sur l'environnement Preview.
>
> **Environnement de mesure de référence (EMR)** : build de production déployé sur Vercel Preview, base Supabase de recette peuplée par le jeu de données `seed:perf` (1 année, 2 semestres, 8 matières, 60 chapitres, 240 leçons, 300 notes, 120 documents totalisant ≈ 1 000 pages extraites, 40 évaluations, 800 flashcards, 300 sessions). Profils : *Desktop* (Lighthouse preset desktop) et *Mobile* (Lighthouse preset mobile, réseau « Slow 4G », CPU ×4) — choix motivé par les conditions de réseau mobile à Conakry.

---

## 1. Performance

| ID | Exigence | Méthode de mesure | Critère d'acceptation | Priorité | TC |
| :--- | :--- | :--- | :--- | :--- | :--- |
| NFR-PERF-001 | Affichage initial rapide | Lighthouse CI sur `/`, `/academics`, `/documents`, `/planner` ; médiane de 3 exécutions | AC-NFR-PERF-001 : FCP ≤ 1,5 s (Desktop, TRD) ; FCP ≤ 3,0 s et LCP ≤ 4,0 s (Mobile, H) | P0 | TC-NFR-PERF-001 |
| NFR-PERF-002 | Navigation entre modules | Playwright : marque de performance entre le clic de navigation et l'affichage du titre `h1` de la page cible, cache chaud, 20 navigations | AC-NFR-PERF-002 : p75 ≤ 300 ms Desktop (TRD) ; ≤ 800 ms Mobile (H) | P0 | TC-NFR-PERF-002 |
| NFR-PERF-003 | Réactivité des interactions | Playwright : délai entre clic et apparition d'un retour visuel (état `pending`, mise à jour optimiste) ; Lighthouse INP | AC-NFR-PERF-003 : retour visuel ≤ 100 ms ; INP ≤ 200 ms | P0 | TC-NFR-PERF-003 |
| NFR-PERF-004 | Recherche plein texte | Test d'intégration : 50 requêtes représentatives sur l'EMR, temps serveur mesuré (`Server-Timing`) | AC-NFR-PERF-004 : p95 ≤ 250 ms (TRD) | P0 | TC-NFR-PERF-004 |
| NFR-PERF-005 | Téléversement | Mesure des étapes serveur (`requestDocumentUpload` + `confirmDocumentUpload`) hors transfert réseau | AC-NFR-PERF-005 : ≤ 1 s cumulé p95 ; progression affichée au moins toutes les 500 ms pendant le transfert | P0 | TC-NFR-PERF-005 |
| NFR-PERF-006 | Extraction documentaire | Horodatages `queued` → `ready` sur les fixtures pytest (PDF texte 15 p., DOCX 10 p., PPTX 20 diapositives, image 1 page) | AC-NFR-PERF-006 : ≤ 10 s worker actif (PROJECT_OVERVIEW §5) ; ≤ 120 s worker en veille (démarrage à froid, H) ; OCR ≤ 15 s par page scannée | P0 | TC-NFR-PERF-006 |
| NFR-PERF-007 | Traitements asynchrones visibles | Test E2E : statut affiché pendant tout le traitement | AC-NFR-PERF-007 : rafraîchissement du statut ≤ 3 s après changement ; sondage arrêté à l'état final ; traitement > 10 min → `failed TIMEOUT` | P0 | TC-NFR-PERF-007 |
| NFR-PERF-008 | Données du Dashboard | `Server-Timing` du service agrégé sur l'EMR | AC-NFR-PERF-008 : p95 ≤ 500 ms (H) | P0 | TC-NFR-PERF-008 |
| NFR-PERF-009 | Génération de propositions | Test unitaire de performance sur 14 jours de l'EMR | AC-NFR-PERF-009 : ≤ 2 s (H) | P0 | TC-NFR-PERF-009 |
| NFR-PERF-010 | Export ZIP | Mesure sur l'EMR (≈ 300 Mo de documents) | AC-NFR-PERF-010 : export sans documents ≤ 30 s ; export complet aboutit sans dépasser la durée maximale de fonction du plan (sinon voir ECART-08) | P0 | TC-NFR-PERF-010 |
| NFR-PERF-011 | Préparation d'un prompt IA | `Server-Timing` de `buildContextualPrompt` sur l'EMR | AC-NFR-PERF-011 : p95 ≤ 2 s (H) | P0 | TC-NFR-PERF-011 |
| NFR-PERF-012 | Poids des pages | Rapport de build Next.js | AC-NFR-PERF-012 : JS initial par route ≤ 250 Ko compressé, hors éditeur Tiptap et FullCalendar chargés à la demande (H) | P1 | TC-NFR-PERF-012 |

## 2. Sécurité

| ID | Exigence | Méthode de mesure | Critère d'acceptation | Priorité | TC |
| :--- | :--- | :--- | :--- | :--- | :--- |
| NFR-SEC-001 | Authentification et protection des routes | E2E + script de parcours de toutes les routes `(workspace)` et `/api/*` sans session | AC-NFR-SEC-001 : 100 % des routes protégées redirigent vers `/login` ou répondent 401 ; seule `/api/health` est publique | P0 | TC-NFR-SEC-001 |
| NFR-SEC-002 | Autorisation propriétaire (applicatif) | Tests d'intégration de chaque Server Action avec un 2e utilisateur de test | AC-NFR-SEC-002 : toute action renvoie `FORBIDDEN` ; aucune ligne lue ni écrite ; identifiants d'autrui en entrée → `NOT_FOUND` | P0 | TC-NFR-SEC-002 |
| NFR-SEC-003 | RLS PostgreSQL | `scripts/verify-rls.ts` en CI : pour chaque table de `public`, RLS activé et forcé, politique `auth.uid() = user_id`, aucun droit `anon` | AC-NFR-SEC-003 : 0 table non conforme ; requête avec la clé anon → 0 ligne | P0 | TC-NFR-SEC-003 |
| NFR-SEC-004 | Résistance au bruteforce | Revue de configuration Supabase Auth + test de 10 échecs successifs | AC-NFR-SEC-004 : limitation de débit Auth active ; inscription désactivée ; mot de passe ≥ 12 caractères | P0 | TC-NFR-SEC-004 |
| NFR-SEC-005 | Protection des fichiers | Tests d'intégration Storage | AC-NFR-SEC-005 : bucket privé ; accès sans jeton → refus ; URL signée expirée après 300 s → refus ; accès au préfixe d'un autre `user_id` → refus | P0 | TC-NFR-SEC-005 |
| NFR-SEC-006 | Gestion des secrets | Analyse du bundle client (`grep` des valeurs des secrets dans `.next/static`) + revue des variables | AC-NFR-SEC-006 : aucune variable sensible (ENVIRONMENT_VARIABLES §1, règle 2) dans le bundle ; aucune préfixée `NEXT_PUBLIC_` hors liste autorisée ; scan de secrets (gitleaks) sans alerte en CI | P0 | TC-NFR-SEC-006 |
| NFR-SEC-007 | Validation des entrées | Revue de code automatisée (règle ESLint personnalisée ou test) + tests unitaires des schémas | AC-NFR-SEC-007 : 100 % des Server Actions et Route Handlers appellent `schema.safeParse` avant tout accès aux données | P0 | TC-NFR-SEC-007 |
| NFR-SEC-008 | XSS (Markdown, notes, réponses IA, noms de fichiers) | Tests avec charges utiles connues (`<script>`, `onerror=`, `javascript:`) | AC-NFR-SEC-008 : aucune exécution ; liens `javascript:` neutralisés | P0 | TC-NFR-SEC-008 |
| NFR-SEC-009 | En-têtes HTTP | Test d'intégration sur la réponse de `/` | AC-NFR-SEC-009 : présence des en-têtes de SECURITY §5.3 ; CSP sans `unsafe-eval` en production | P0 | TC-NFR-SEC-009 |
| NFR-SEC-010 | Webhooks et cron | Tests d'intégration | AC-NFR-SEC-010 : `worker-callback` sans `X-Worker-Secret` valide → 401 ; cron sans Bearer valide → 401 ; comparaison en temps constant | P0 | TC-NFR-SEC-010 |
| NFR-SEC-011 | Redirections ouvertes | Test unitaire du paramètre `next` | AC-NFR-SEC-011 : seules les URL relatives internes sont suivies | P0 | TC-NFR-SEC-011 |
| NFR-SEC-012 | Journaux sans données sensibles | Revue des logs de test | AC-NFR-SEC-012 : aucun mot de passe, jeton, clé ni contenu de document dans les logs et Sentry (scrubbing activé) | P0 | TC-NFR-SEC-012 |
| NFR-SEC-013 | Dépendances | Dependabot + `pnpm audit` / `pip-audit` en CI | AC-NFR-SEC-013 : aucune vulnérabilité de sévérité haute ou critique non traitée depuis plus de 14 jours | P1 | TC-NFR-SEC-013 |
| NFR-SEC-014 | Fichiers malveillants | Fixtures : PDF avec JavaScript, DOCX avec macro externe, « zip bomb » OOXML | AC-NFR-SEC-014 : le worker n'exécute aucun contenu actif, limite la décompression (≤ 200 Mo décompressés) et termine en `failed` sans plantage | P0 | TC-NFR-SEC-014 |

## 3. Fiabilité

| ID | Exigence | Méthode de mesure | Critère d'acceptation | Priorité | TC |
| :--- | :--- | :--- | :--- | :--- | :--- |
| NFR-REL-001 | Gestion des erreurs | Tests unitaires de la hiérarchie `AppError` + E2E d'erreurs simulées | AC-NFR-REL-001 : toute erreur produit un code normalisé et un message en français ; aucune page blanche ; erreurs 500 capturées par Sentry avec `requestId` | P0 | TC-NFR-REL-001 |
| NFR-REL-002 | Reprise des traitements échoués | Arrêt forcé du worker et du cron en test d'intégration | AC-NFR-REL-002 : aucun message PGMQ perdu ; reprise automatique (≤ 3 tentatives) puis état `failed` relançable | P0 | TC-NFR-REL-002 |
| NFR-REL-003 | Intégrité des données | Tests d'intégration des contraintes (FK, CHECK, uniques) et transactions | AC-NFR-REL-003 : opérations multi-tables (changement de courant, réordonnancement, suppression document + fichier) atomiques ; aucune ligne orpheline après les suites de tests | P0 | TC-NFR-REL-003 |
| NFR-REL-004 | Sauvegardes | Workflow `backup.yml` quotidien ; contrôle de la présence et de la taille de l'artefact chiffré | AC-NFR-REL-004 : une sauvegarde chiffrée par jour, rétention 30 jours ; échec → notification (e-mail GitHub) ; RPO ≤ 24 h | P0 | TC-NFR-REL-004 |
| NFR-REL-005 | Restauration | Exercice de restauration documenté (DEVOPS §5.2) sur un projet vierge | AC-NFR-REL-005 : restauration complète réussie, chronométrée ≤ 4 h (RTO, H) ; exercice réalisé avant la version 1.0.0 puis chaque trimestre | P0 | TC-NFR-REL-005 |
| NFR-REL-006 | Aucune perte de saisie | E2E réseau coupé pendant l'édition d'une note et la passation d'un quiz | AC-NFR-REL-006 : contenu conservé localement et récupérable (FR-ACAD-014, FR-ASSESS-007) | P0 | TC-NFR-REL-006 |
| NFR-REL-007 | Disponibilité sans IA | E2E avec toutes les clés IA absentes et domaines LLM bloqués | AC-NFR-REL-007 : 100 % des parcours P01–P15 réussissent (P09 via pont manuel simulé) | P0 | TC-NFR-REL-007 |
| NFR-REL-008 | Prévention de la mise en pause Supabase | Journal des appels cron horaires | AC-NFR-REL-008 : au moins une requête base par 24 h même sans utilisation | P0 | TC-NFR-REL-008 |
| NFR-REL-009 | Migrations sûres | Revue CI des migrations générées | AC-NFR-REL-009 : aucune migration de production contenant `DROP TABLE`/`DROP COLUMN` sans étiquette d'approbation explicite | P0 | TC-NFR-REL-009 |

## 4. Accessibilité (cible : WCAG 2.1 niveau AA)

| ID | Exigence | Méthode de mesure | Critère d'acceptation | Priorité | TC |
| :--- | :--- | :--- | :--- | :--- | :--- |
| NFR-A11Y-001 | Navigation clavier | Parcours manuel + Playwright clavier sur P02, P05, P07, P10, P11 | AC-NFR-A11Y-001 : toutes les actions réalisables au clavier ; ordre de tabulation logique ; pas de piège au clavier ; lien « Aller au contenu » | P0 | TC-NFR-A11Y-001 |
| NFR-A11Y-002 | Contraste | axe-core + vérification des tokens DESIGN_SYSTEM | AC-NFR-A11Y-002 : texte ≥ 4,5:1, grands textes et composants d'interface ≥ 3:1, dans les deux thèmes | P0 | TC-NFR-A11Y-002 |
| NFR-A11Y-003 | Labels | axe-core | AC-NFR-A11Y-003 : chaque champ a un label associé ; boutons-icônes avec `aria-label` en français | P0 | TC-NFR-A11Y-003 |
| NFR-A11Y-004 | États de focus | Revue visuelle | AC-NFR-A11Y-004 : anneau de focus visible (2 px, couleur `--primary`, contraste ≥ 3:1) sur tout élément interactif ; focus piégé et restitué dans les modales | P0 | TC-NFR-A11Y-004 |
| NFR-A11Y-005 | Lecteurs d'écran | Tests manuels NVDA (Windows) et VoiceOver (iOS) sur 5 écrans clés | AC-NFR-A11Y-005 : landmarks, titres hiérarchisés, annonces `aria-live` des toasts et statuts d'extraction ; graphiques accompagnés d'un tableau équivalent | P1 | TC-NFR-A11Y-005 |
| NFR-A11Y-006 | Mouvement et cibles tactiles | Revue + test `prefers-reduced-motion` | AC-NFR-A11Y-006 : animations désactivées si réduction demandée ; cibles tactiles ≥ 44 × 44 px sur mobile | P0 | TC-NFR-A11Y-006 |
| NFR-A11Y-007 | Audit automatique | axe-core intégré à Playwright sur toutes les pages principales | AC-NFR-A11Y-007 : 0 violation « serious » ou « critical » | P0 | TC-NFR-A11Y-007 |

## 5. Compatibilité

| ID | Exigence | Méthode de mesure | Critère d'acceptation | Priorité | TC |
| :--- | :--- | :--- | :--- | :--- | :--- |
| NFR-COMP-001 | Navigateurs | Projets Playwright Chromium, Firefox, WebKit | AC-NFR-COMP-001 : suite E2E verte sur les 2 dernières versions majeures de Chrome, Edge, Firefox, Safari ; Chrome Android et Safari iOS ≥ 16 | P0 | TC-NFR-COMP-001 |
| NFR-COMP-002 | Ordinateur | Playwright 1440 × 900 et 1920 × 1080 | AC-NFR-COMP-002 : aucune barre de défilement horizontale ; contenu centré `max-w-7xl` | P0 | TC-NFR-COMP-002 |
| NFR-COMP-003 | Tablette | Playwright 820 × 1180 (portrait) et 1180 × 820 (paysage) | AC-NFR-COMP-003 : Sidebar repliée en icônes ; aperçu PDF et calendrier utilisables | P0 | TC-NFR-COMP-003 |
| NFR-COMP-004 | Mobile | Playwright 360 × 800 et 390 × 844 | AC-NFR-COMP-004 : barre inférieure ; aucune perte de fonction P0 ; formulaires utilisables avec clavier virtuel | P0 | TC-NFR-COMP-004 |
| NFR-COMP-005 | PWA | Lighthouse PWA + installation manuelle Android/desktop | AC-NFR-COMP-005 : manifeste valide, installable, icônes 192/512, mode `standalone` ; hors ligne : page « Vous êtes hors ligne » (pas de mode hors ligne fonctionnel dans le MVP) | P1 | TC-NFR-COMP-005 |

## 6. Maintenabilité et observabilité

| ID | Exigence | Méthode de mesure | Critère d'acceptation | Priorité | TC |
| :--- | :--- | :--- | :--- | :--- | :--- |
| NFR-MAINT-001 | Qualité du code | CI : `lint`, `format:check`, `typecheck` | AC-NFR-MAINT-001 : 0 erreur ; TypeScript `strict` et `noUncheckedIndexedAccess` | P0 | TC-NFR-MAINT-001 |
| NFR-MAINT-002 | Couverture des règles métier | Rapport Vitest sur `src/modules/*/service.ts` et algorithmes | AC-NFR-MAINT-002 : ≥ 85 % de lignes et de branches (TESTING_STRATEGY §2) | P0 | TC-NFR-MAINT-002 |
| NFR-MAINT-003 | Frontières de modules | Règle ESLint `no-restricted-imports` | AC-NFR-MAINT-003 : aucun import d'un `repository` d'un autre module ; aucun import Drizzle dans un composant client | P0 | TC-NFR-MAINT-003 |
| NFR-UI-001 | Conformité au design system Obsidian Champagne | Règle de lint interdisant les couleurs en dur hors `globals.css` + captures Playwright Dark/Light × 3 tailles + revue | AC-NFR-UI-001 : 0 couleur en dur ; critères de [SPECIFICATIONS_UI_UX §9](./SPECIFICATIONS_UI_UX.md#9-critères-de-conformité-visuelle) respectés sur tous les écrans P0 | P0 | TC-UI-001 |
| NFR-OBS-001 | Journalisation structurée | Revue des logs | AC-NFR-OBS-001 : logs JSON avec `level`, `module`, `action`, `requestId`, `durationMs` | P0 | TC-NFR-OBS-001 |
| NFR-OBS-002 | Suivi des erreurs | Erreur volontaire en Preview | AC-NFR-OBS-002 : l'erreur apparaît dans Sentry avec release et `requestId` | P1 | TC-NFR-OBS-002 |

## 7. Coût

| ID | Exigence | Méthode de mesure | Critère d'acceptation | Priorité | TC |
| :--- | :--- | :--- | :--- | :--- | :--- |
| NFR-COST-001 | Budget IA nul | Revue des dépendances et des appels réseau sortants | AC-NFR-COST-001 : aucun SDK ni endpoint d'API LLM payante ; aucune carte bancaire requise pour faire fonctionner les fonctions P0 | P0 | TC-NFR-COST-001 |
| NFR-COST-002 | Hébergement dans les paliers gratuits | Tableau de bord des fournisseurs, revue mensuelle | AC-NFR-COST-002 : base ≤ 500 Mo, stockage ≤ 1 Go (Supabase Free), crons quotidiens seulement sur Vercel Hobby, minutes GitHub Actions dans le quota du dépôt ; alerte à 80 % de chaque limite | P0 | TC-NFR-COST-002 |
