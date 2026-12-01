# M09 — Paramètres (`settings`)

> Annexe du [Cahier des charges](../CAHIER_DES_CHARGES.md). Préfixe : `SET`. Références : [PRD Module 9](../PRD.md), [SECURITY §6](../SECURITY.md), [DEVOPS §5](../DEVOPS.md), [DATABASE_SCHEMA §3.1](../DATABASE_SCHEMA.md).

---

## 1. Objectifs et utilité
Adapter ACADEX à l'étudiant (profil, rythme, apparence), lui donner la **maîtrise de ses données** (quotas, export, suppression) et de la sécurité de son compte.

## 2. Écran (SCR-SET-01 `/settings`) — sections

| Section | Route | Contenu |
| :--- | :--- | :--- |
| Profil | `/settings/profile` | Nom complet, université (défaut UGANC), formation (défaut L1 IA & Analyse Prédictive), fuseau horaire (défaut `Africa/Conakry`), e-mail (lecture seule) |
| Préférences d'étude | `/settings/study` | Durée standard de session (15–240 min, défaut 50), charge maximale quotidienne (60–960 min, défaut 480), fenêtre d'étude par jour de semaine (ESR-07) |
| Apparence | `/settings/appearance` | Thème Sombre / Clair / Système (défaut Sombre), réduction des animations (suit le système par défaut) |
| Langue et formats | `/settings/language` | Langue : Français (seule valeur MVP, sélecteur désactivé avec mention « D'autres langues pourront être ajoutées ») ; format de date JJ/MM/AAAA ; semaine commençant le lundi ; heure sur 24 h |
| Notifications | `/settings/notifications` | Notifications internes (toujours actives) ; e-mails d'examen J-3/J-1 (P1, nécessite Resend) ; heure du résumé des flashcards (défaut 06:00) |
| Assistant IA | `/settings/ai` | Canal par défaut : Pont manuel (défaut) ; API gratuite (P1) : fournisseur, état de la clé (configurée / absente — jamais affichée), plafond local par jour, compteur du jour, avertissement de confidentialité |
| Données et stockage | `/settings/data` | Espace documents utilisé / quota (barre), taille estimée de la base, nombre d'éléments par type ; Exporter mes données ; état de la dernière sauvegarde automatique (si disponible) |
| Sécurité | `/settings/security` | Changer le mot de passe (ancien + nouveau) ; Se déconnecter de toutes les sessions ; date de dernière connexion |
| Zone de danger | `/settings/danger` | Supprimer définitivement le compte |

## 3. Exigences fonctionnelles

| ID | Exigence | Priorité | Réf. existante |
| :--- | :--- | :--- | :--- |
| FR-SET-001 | Consulter et modifier le profil (nom, université, formation, fuseau). | P0 | DATABASE_SCHEMA §3.1 |
| FR-SET-002 | Modifier les préférences d'étude utilisées par le planificateur (durée de session, charge maximale, fenêtre d'étude). | P0 | PRD FR-SET-02 — ESR-07 |
| FR-SET-003 | Choisir le thème Sombre / Clair / Système, appliqué immédiatement sans rechargement et sans flash du mauvais thème au chargement. | P0 | PRD FR-SET-01 |
| FR-SET-004 | Afficher la langue (français, non modifiable dans le MVP) et les formats régionaux appliqués. | P0 | — (mission §5.9) |
| FR-SET-005 | Configurer les notifications : heure du résumé quotidien ; e-mails d'examen (P1). | P1 | PRD FR-AUTO-03 — ESR-07 |
| FR-SET-006 | Configurer le canal IA et, si l'API gratuite est retenue, afficher l'état de la clé, le plafond local et le compteur du jour. | P1 | PRD FR-SET-03, OPEN-002 — ECART-09 |
| FR-SET-007 | Afficher l'usage du stockage documents (octets utilisés / quota) et le nombre d'éléments par type. | P0 | — (mission §5.9) |
| FR-SET-008 | Exporter toutes les données en ZIP : `data/acadex-export.json` (toutes les entités), `notes/<matière>/<chapitre>/<note>.md`, `documents/<matière>/<fichier original>`, `README.txt` décrivant le format et la version du schéma. | P0 | PRD FR-SET-04, SECURITY §6 |
| FR-SET-009 | Exporter uniquement les données et notes (sans fichiers), plus léger. | P0 | — (recommandation, voir ECART-08) |
| FR-SET-010 | Changer le mot de passe (ancien mot de passe requis, nouveau ≥ 12 caractères). | P0 | — |
| FR-SET-011 | Se déconnecter de toutes les sessions (révocation des jetons de rafraîchissement). | P1 | — |
| FR-SET-012 | Supprimer définitivement le compte : avertissement, proposition d'export préalable, ressaisie du mot de passe, saisie de la phrase « SUPPRIMER MON COMPTE », puis purge Storage et suppression de l'utilisateur (cascade). | P0 | PRD FR-SET-04, SECURITY §6 |
| FR-SET-013 | Déclencher une sauvegarde serveur immédiate (dump chiffré). | P2 | PRD FR-SET-04 (« sauvegarde immédiate ») — ECART-10 |

## 4. Règles et comportements
- Fuseau horaire : toutes les dates sont stockées en UTC et affichées dans le fuseau du profil ; les notions de « jour », « J-3 », « aujourd'hui » utilisent ce fuseau (BR-112).
- Thème : stocké dans `profiles.theme_preference` et dans un cookie pour le rendu serveur (évite le flash) ; « Système » suit `prefers-color-scheme`.
- Export (BR-110) : n'inclut ni secret, ni clé API, ni jeton ; inclut le texte extrait page par page (`document_pages`). Nom : `acadex-backup-AAAA-MM-JJ.zip`. Les noms de dossiers sont assainis (caractères interdits remplacés par `_`). Documents non classés : `documents/_non_classes/`.
- Suppression du compte (BR-111) : irréversible ; après succès, déconnexion et page `/login` avec message « Compte supprimé ». ACADEX ne peut plus être utilisé tant qu'un nouveau propriétaire n'est pas provisionné via `scripts/seed-owner.ts` et `OWNER_USER_ID` mis à jour (H-14).

## 5. Données et contrats
- `profiles` (existant) ; colonnes à ajouter : fenêtre d'étude par jour (`study_window_json`), `notification_prefs_json` (ESR-07).
- Routes existantes : `GET /api/export/zip`, `DELETE /api/account`. **Manquants** (CAM-11) : `updateProfile`, `updateStudyPreferences`, `updateThemePreference`, `updateNotificationPreferences`, `updateAiPreferences`, `getStorageUsage` (partagé avec CAM-04), `changePassword` (via Supabase Auth côté serveur), paramètre `?include=documents|data` sur l'export.
- Variable d'environnement à ajouter : `STORAGE_QUOTA_BYTES` (défaut 950 Mo, H-15).
- Règles : BR-110 à BR-114, BR-032, BR-058.

## 6. États et erreurs
| Situation | Comportement |
| :--- | :--- |
| Enregistrement d'une section | Bouton `pending` puis toast « Paramètres enregistrés » ; erreurs par champ |
| Export en préparation | Bouton `pending` « Préparation de l'archive… » ; le téléchargement démarre en flux ; en cas d'échec : « L'export a échoué. Essayez l'export sans documents. » |
| Ancien mot de passe faux | « Mot de passe actuel incorrect. » |
| Phrase de suppression incorrecte | Bouton Supprimer désactivé |
| Échec partiel de suppression (Storage purgé, utilisateur non supprimé) | Message d'erreur, journalisation Sentry, nouvelle tentative possible ; l'opération est rejouable sans effet de bord (idempotente) |

## 7. Critères d'acceptation

| AC | FR | Étant donné | Quand | Alors | TC | Niveau |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| AC-SET-001 | FR-SET-001 | le profil | il change le fuseau en `Europe/Paris` | les heures des cours dans le calendrier sont affichées dans ce fuseau | TC-SET-001 | E2E |
| AC-SET-002 | FR-SET-002 | la durée de session à 50 | il la passe à 30 et génère des propositions | les nouvelles propositions durent 30 min | TC-SET-002 | I |
| AC-SET-003 | FR-SET-002 | le formulaire | il saisit une durée de 300 min | refus « 240 min maximum » | TC-SET-003 | U |
| AC-SET-004 | FR-SET-003 | le thème Sombre | il choisit Clair puis recharge | le thème Clair est appliqué dès le premier rendu, sans flash sombre | TC-SET-004 | E2E |
| AC-SET-005 | FR-SET-004 | la section Langue | il l'ouvre | « Français » est affiché, sélecteur désactivé, formats JJ/MM/AAAA et 24 h | TC-SET-005 | E2E |
| AC-SET-006 | FR-SET-005 | l'heure du résumé à 06:00 | il la passe à 07:30 | la notification R04 du lendemain est créée après 07:30 | TC-SET-006 | I |
| AC-SET-007 | FR-SET-006 | une clé gratuite configurée et 5 requêtes aujourd'hui | il ouvre la section IA | l'état « Clé configurée » et « 5 / 20 aujourd'hui » s'affichent ; la clé n'apparaît jamais dans le HTML ni le réseau | TC-SET-007 | E2E |
| AC-SET-008 | FR-SET-007 | 3 documents de 10 Mo | il ouvre Données | l'usage affiche 30 Mo / quota | TC-SET-008 | I |
| AC-SET-009 | FR-SET-008 | des données dans tous les modules | il exporte en ZIP complet | l'archive contient le JSON de toutes les tables métier, une note Markdown par note et chaque fichier original (SHA-256 identique) ; aucun secret | TC-SET-009 | I |
| AC-SET-010 | FR-SET-008 | une archive exportée | elle est restaurée sur une base vierge selon DEVOPS §5.2 | les comptes d'entités et les fichiers correspondent à l'origine | TC-SET-010 | M |
| AC-SET-011 | FR-SET-009 | des données | il exporte sans documents | l'archive contient JSON et notes, aucun dossier `documents/` | TC-SET-011 | I |
| AC-SET-012 | FR-SET-010 | la section Sécurité | il saisit un mauvais mot de passe actuel | refus avec message ; le mot de passe n'est pas changé | TC-SET-012 | E2E |
| AC-SET-013 | FR-SET-011 | deux navigateurs connectés | il clique « Se déconnecter de toutes les sessions » sur l'un | l'autre est redirigé vers `/login` à sa requête suivante | TC-SET-013 | E2E |
| AC-SET-014 | FR-SET-012 | la zone de danger | il saisit la phrase avec une faute | le bouton reste désactivé | TC-SET-014 | E2E |
| AC-SET-015 | FR-SET-012 | un compte avec données et fichiers | il confirme la suppression | le dossier `{user_id}/` du bucket est vide, `auth.users` ne contient plus l'utilisateur, toutes les tables métier sont vides pour cet id, et il est sur `/login` | TC-SET-015 | I |
| AC-SET-016 | FR-SET-013 | la section Données | il clique « Sauvegarde serveur maintenant » | un workflow de sauvegarde est déclenché et son statut s'affiche | TC-SET-016 | M |

## 8. Dépendances
M00 (authentification), M03 (quota, fichiers), M04 (canal IA), M05 (préférences de planning), M08 (heures de notifications), DEVOPS (sauvegardes).
