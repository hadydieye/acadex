# M00 — Socle transverse : Authentification, Navigation, Recherche globale, Notifications

> Annexe du [Cahier des charges](../CAHIER_DES_CHARGES.md). Préfixes d'identifiants : `AUTH`, `SRCH`, `NOTIF`.
> Références techniques : [SECURITY.md](../SECURITY.md), [ARCHITECTURE.md §4.2](../ARCHITECTURE.md), [API_SPECIFICATION.md](../API_SPECIFICATION.md).

---

## 1. Objectifs et utilité

| Fonction | Problème résolu |
| :--- | :--- |
| Authentification privée | Les cours, notes et tickets professionnels sont personnels : personne d'autre que le propriétaire ne doit pouvoir y accéder. |
| Coquille de navigation | Accéder en un geste aux 9 modules sur ordinateur, tablette et mobile. |
| Recherche globale | Retrouver une notion, un document ou une note sans connaître son emplacement dans la hiérarchie. |
| Centre de notifications | Recevoir les rappels, alertes de retard et propositions du système sans les manquer ni être submergé. |

**Utilisateur** : le propriétaire unique (rôle `OWNER`, voir [§7 du document principal](../CAHIER_DES_CHARGES.md#7-profils-et-droits-daccès)).

---

## 2. Écrans

| ID écran | Route | Objectif |
| :--- | :--- | :--- |
| SCR-AUTH-01 | `/login` | Connexion e-mail + mot de passe |
| SCR-AUTH-02 | `/login/reset` | Demande de réinitialisation du mot de passe |
| SCR-AUTH-03 | `/login/update-password` | Définition d'un nouveau mot de passe (lien reçu par e-mail) |
| SCR-NAV-01 | Coquille `(workspace)/layout.tsx` | Sidebar, Topbar, barre de navigation mobile |
| SCR-SRCH-01 | Palette de recherche (`Ctrl/⌘ + K`) + page `/search?q=` | Recherche globale |
| SCR-NOTIF-01 | Panneau latéral depuis l'icône cloche de la Topbar | Centre de notifications |

---

## 3. Exigences fonctionnelles

| ID | Exigence | Priorité | Réf. existante |
| :--- | :--- | :--- | :--- |
| FR-AUTH-001 | Le système authentifie le propriétaire par e-mail et mot de passe via Supabase Auth ; aucune page ni action d'inscription n'existe. | P0 | SECURITY §2, ADR-002 |
| FR-AUTH-002 | Toute route du groupe `(workspace)` et toute Server Action exigent une session valide dont `user.id = OWNER_USER_ID` ; sinon redirection `/login` (page) ou erreur `UNAUTHORIZED`/`FORBIDDEN` (action). | P0 | SECURITY §2, ARCHITECTURE §4.2 |
| FR-AUTH-003 | Après connexion, l'utilisateur est redirigé vers la page demandée initialement (paramètre `next`, limité aux chemins internes) ou vers le Dashboard. | P0 | — (hypothèse H-03) |
| FR-AUTH-004 | Le propriétaire peut demander un lien de réinitialisation de mot de passe et définir un nouveau mot de passe (≥ 12 caractères). | P0 | — (hypothèse H-02) |
| FR-AUTH-005 | Le propriétaire peut se déconnecter depuis le menu du profil ; la session et les cookies sont invalidés. | P0 | — |
| FR-AUTH-006 | Authentification à deux facteurs TOTP optionnelle. | P2 | — (recommandation) |
| FR-NAV-001 | La coquille affiche une Sidebar (≥ 1024 px), une Sidebar repliée en icônes (768–1023 px) et une barre de navigation inférieure à 5 entrées + tiroir « Plus » (< 768 px). | P0 | DESIGN_SYSTEM §4 |
| FR-NAV-002 | La Topbar affiche : fil d'Ariane de la hiérarchie académique, déclencheur de recherche, cloche avec compteur de notifications non lues, bascule de thème, menu profil. | P0 | — |
| FR-SRCH-001 | La recherche globale interroge en une requête les documents (titre + texte extrait), les notes (titre + Markdown), les matières, chapitres et leçons (titres). | P0 | PRD FR-DOC-07 (étendu) |
| FR-SRCH-002 | Chaque résultat affiche son type, son titre, son rattachement (Matière › Chapitre), un extrait surligné et, pour un document, le numéro de page/diapositive de la meilleure correspondance. | P0 | PRD FR-DOC-07 |
| FR-SRCH-003 | La recherche ignore la casse et les accents (« algebre » trouve « algèbre ») et applique la racinisation française. | P0 | TESTING_STRATEGY §3 |
| FR-SRCH-004 | Les résultats sont filtrables par type, matière et chapitre. | P1 | — |
| FR-NOTIF-001 | Le centre de notifications liste les notifications internes (les plus récentes d'abord, 30 par page), avec type, titre, corps, date relative et lien d'action. | P0 | DATABASE_SCHEMA §3.15 |
| FR-NOTIF-002 | L'utilisateur peut marquer une notification comme lue, tout marquer comme lu, et ouvrir le lien d'action (qui marque la notification lue). | P0 | — |
| FR-NOTIF-003 | Les notifications de plus de 90 jours et lues sont purgées automatiquement. | P1 | — (recommandation) |

---

## 4. Comportement détaillé

### 4.1 Connexion (SCR-AUTH-01)
- Champs : `email` (format e-mail, requis), `password` (requis). Bouton « Se connecter » désactivé pendant la requête (état `pending`).
- Message d'échec **unique** et non discriminant : « Identifiants incorrects. » (ne révèle pas si l'e-mail existe).
- Après 5 échecs consécutifs dans la même session navigateur, le bouton est désactivé 60 s côté interface ; la limitation de débit de Supabase Auth reste la protection serveur (voir NFR-SEC-004).
- Si l'utilisateur est déjà connecté et visite `/login`, il est redirigé vers `/`.
- Lien « Mot de passe oublié ? » vers SCR-AUTH-02.

### 4.2 Utilisateur authentifié mais non propriétaire
Un compte présent dans `auth.users` mais différent de `OWNER_USER_ID` (cas d'erreur de provisionnement) obtient l'écran « Accès refusé » (403) avec bouton « Se déconnecter » ; aucune donnée n'est chargée.

### 4.3 Recherche globale (SCR-SRCH-01)
- Déclenchement : clic sur le champ de la Topbar, raccourci `Ctrl/⌘ + K`, ou `/` hors champ de saisie.
- Saisie : recherche lancée après 250 ms d'inactivité et à partir de 2 caractères ; requête annulée si une nouvelle saisie survient.
- Résultats groupés par type (Documents, Notes, Chapitres/Leçons, Matières), 5 par groupe dans la palette, lien « Voir tous les résultats » vers `/search?q=`.
- Classement : `ts_rank_cd` décroissant ; à rang égal, élément le plus récemment modifié en premier.
- Documents dont `extraction_status ≠ ready` : trouvables par leur titre uniquement, avec badge d'état.
- Navigation clavier : flèches haut/bas, `Entrée` ouvre, `Échap` ferme.
- **Contrat manquant** : aucune action `searchWorkspace` n'existe dans API_SPECIFICATION (voir [Contrats de données et API](./CONTRATS_DONNEES_API.md#3-contrats-api-manquants-cam), CAM-01).

### 4.4 Notifications
Types (`notifications.type`) : `reminder`, `late_alert`, `planner_proposal`, `doc_ready`, `system`. Chaque type a une icône Lucide et une couleur sémantique : `late_alert` = danger, `planner_proposal` = information, `doc_ready` = succès, `reminder` = avertissement, `system` = neutre. Le compteur de la cloche affiche le nombre de non lues (« 99+ » au-delà de 99). Le compteur est rafraîchi à chaque navigation et toutes les 60 s quand l'onglet est visible.

---

## 5. Données manipulées

| Entité | Usage | Source |
| :--- | :--- | :--- |
| `auth.users`, `profiles` | Identité du propriétaire | DATABASE_SCHEMA §3.1 |
| `documents.search_vector`, `notes.search_vector` | Recherche plein texte | DATABASE_SCHEMA §3.7, §3.8 |
| `subjects`, `chapters`, `lessons` | Recherche sur titres | DATABASE_SCHEMA §3.4–3.6 |
| `notifications` | Centre de notifications | DATABASE_SCHEMA §3.15 |

Règles métier applicables : BR-001, BR-002, BR-003, BR-038, BR-112, BR-113.

---

## 6. États de l'interface

| Écran | Chargement | Vide | Erreur |
| :--- | :--- | :--- | :--- |
| Connexion | Bouton en état `pending` + spinner | — | Message sous le formulaire (`role="alert"`) |
| Recherche | 3 lignes squelettes par groupe | « Aucun résultat pour « {q} ». Essayez un terme plus court ou vérifiez l'orthographe. » | « La recherche est momentanément indisponible. » + bouton Réessayer |
| Notifications | 5 lignes squelettes | « Vous êtes à jour. » | Bandeau d'erreur dans le panneau + Réessayer |

## 7. Erreurs

| Code | Cas | Comportement |
| :--- | :--- | :--- |
| `INVALID_CREDENTIALS` | E-mail ou mot de passe faux | Message générique, champ mot de passe vidé |
| `RATE_LIMITED` | Limitation Supabase Auth | « Trop de tentatives. Réessayez dans quelques minutes. » |
| `UNAUTHORIZED` (401) | Session absente/expirée lors d'une action | Redirection `/login?next=…` ; le brouillon de note en cours est conservé localement (voir FR-ACAD-014) |
| `FORBIDDEN` (403) | Utilisateur non propriétaire | Écran « Accès refusé » |
| `NETWORK_ERROR` | Perte de réseau | Toast « Connexion perdue » ; les actions ne sont pas rejouées automatiquement |

---

## 8. Critères d'acceptation

| AC | FR | Étant donné | Quand | Alors | TC | Niveau |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| AC-AUTH-001 | FR-AUTH-001 | le compte propriétaire provisionné | il saisit ses identifiants corrects sur `/login` | il est connecté et redirigé vers `/` ; aucune route `/register` ou `/signup` ne répond autrement qu'en 404 | TC-AUTH-001 | E2E |
| AC-AUTH-002 | FR-AUTH-001 | un visiteur | il appelle l'API Supabase `signUp` avec la clé anon | la requête est refusée (inscription désactivée) | TC-AUTH-002 | I |
| AC-AUTH-003 | FR-AUTH-002 | aucune session | il ouvre `/planner` | il est redirigé vers `/login?next=/planner` | TC-AUTH-003 | E2E |
| AC-AUTH-004 | FR-AUTH-002 | un utilisateur authentifié dont l'id ≠ `OWNER_USER_ID` | il appelle `createSubject` | la réponse est `{ ok:false, error.code:'FORBIDDEN' }` et aucune ligne n'est créée | TC-AUTH-004 | I |
| AC-AUTH-005 | FR-AUTH-003 | redirection vers `/login?next=https://evil.example` | il se connecte | il est redirigé vers `/` (chemin externe ignoré) | TC-AUTH-005 | U |
| AC-AUTH-006 | FR-AUTH-004 | le propriétaire sur SCR-AUTH-03 via un lien valide | il saisit un mot de passe de 8 caractères | le formulaire refuse avec « 12 caractères minimum » | TC-AUTH-006 | E2E |
| AC-AUTH-007 | FR-AUTH-005 | une session active | il clique « Se déconnecter » | il arrive sur `/login` et le bouton « précédent » du navigateur ne réaffiche aucune donnée protégée | TC-AUTH-007 | E2E |
| AC-NAV-001 | FR-NAV-001 | l'application ouverte | la largeur est 390 px, puis 800 px, puis 1440 px | la barre inférieure à 5 entrées, puis la Sidebar en icônes, puis la Sidebar complète sont affichées | TC-NAV-001 | E2E |
| AC-NAV-002 | FR-NAV-002 | 3 notifications non lues | il ouvre n'importe quelle page | la cloche affiche « 3 » et le fil d'Ariane reflète la position | TC-NAV-002 | E2E |
| AC-SRCH-001 | FR-SRCH-001 | un document `ready` contenant « matrice inversible » p. 4 et une note contenant « matrice » | il recherche « matrice » | les deux apparaissent, dans leurs groupes respectifs | TC-SRCH-001 | I |
| AC-SRCH-002 | FR-SRCH-002 | le même document | il recherche « inversible » | le résultat document affiche « p. 4 » et l'extrait avec le terme surligné | TC-SRCH-002 | E2E |
| AC-SRCH-003 | FR-SRCH-003 | une note contenant « Algèbre linéaire » | il recherche « algebre » | la note est trouvée | TC-SRCH-003 | I |
| AC-SRCH-004 | FR-SRCH-004 | des résultats dans 2 matières | il filtre sur une matière | seuls les résultats de cette matière restent | TC-SRCH-004 | E2E |
| AC-NOTIF-001 | FR-NOTIF-001 | 35 notifications | il ouvre le centre | 30 sont affichées, la plus récente en haut, avec « Charger plus » | TC-NOTIF-001 | E2E |
| AC-NOTIF-002 | FR-NOTIF-002 | une notification non lue avec lien | il clique sur la notification | il est redirigé vers le lien et la notification est marquée lue | TC-NOTIF-002 | E2E |
| AC-NOTIF-003 | FR-NOTIF-003 | une notification lue datée de 91 jours | le cron d'automatisation s'exécute | elle est supprimée ; une non lue du même âge est conservée | TC-NOTIF-003 | I |
| AC-AUTH-008 | FR-AUTH-006 | TOTP activé | il se connecte avec le bon mot de passe | un code TOTP est exigé avant l'accès | TC-AUTH-008 | E2E |

## 9. Dépendances

- Toutes les autres annexes dépendent de FR-AUTH-002 (garde d'accès).
- La recherche dépend du module Documents (extraction) et du module Académique (titres).
- Le centre de notifications est alimenté par le Moteur d'automatisation (M08), le Centre documentaire (M03) et le Planificateur (M05).
