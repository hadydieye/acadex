# DECISIONS — Registre des Décisions Techniques (ADR)

Ce document distingue explicitement :
1. **Les décisions validées** issues du cadrage initial.
2. **Les choix techniques déduits** nécessaires pour rendre l'architecture cohérente et exécutable.
3. **Les points ouverts** nécessitant une validation humaine avant ou pendant l'implémentation.

---

## 1. Décisions Validées (Figées)

| ID | Décision | Justification & Impact |
| :--- | :--- | :--- |
| **ADR-001** | **Architecture Modular Monolith sur Next.js App Router + TypeScript** | Évite la complexité des microservices tout en isolant les 9 modules métier. |
| **ADR-002** | **Périmètre MVP strictement mono-utilisateur** | Simplifie l'UX, verrouille la sécurité autour d'un seul propriétaire (`OWNER_USER_ID`) et élimine toute gestion multi-tenant. |
| **ADR-003** | **Design System Obsidian Champagne (Dark & Light, Manrope + Inter, Lucide)** | Identité visuelle cohérente et lisible pour des sessions d'étude prolongées. |
| **ADR-004** | **Budget IA = 0 $ (Architecture hybride)** | Aucune dépendance à une API LLM payante ; priorité au FTS local + pont manuel structuré vers ChatGPT/Gemini + API gratuite strictement optionnelle. |
| **ADR-005** | **Gouvernance humaine sur le planning et le classement** | Le planificateur et le classifieur documentaire proposent des actions, mais n'imposent aucune modification majeure sans approbation. |
| **ADR-006** | **Distinction stricte « Lu » vs « Maîtrisé »** | Un contenu uniquement consulté est plafonné à 40 % de maîtrise tant qu'aucun exercice ou quiz n'a validé l'acquisition. |

---

## 2. Choix Techniques Déduits (Résolution des Contraintes)

| ID | Problème identifié | Choix technique déduit | Justification |
| :--- | :--- | :--- | :--- |
| **ADR-007** | Vercel ne supporte pas les binaires Tesseract OCR ni un worker Python persistant | **Déploiement d'un Worker Python léger séparé** (Docker `python:3.11-slim` + Tesseract `fra`) couplé via PGMQ et webhook HTTP | Permet d'exécuter `pymupdf`, `python-docx`, `python-pptx` et `pytesseract` gratuitement sans alourdir le bundle Next.js. |
| **ADR-008** | PGMQ stocke des messages mais ne déclenche pas de code seul | **Couplage Webhook immédiat + Cron horaire** (`/api/cron/automation`) | Garantit à la fois la réactivité lors de l'upload d'un document et la fiabilité de rattrapage en cas de redémarrage du worker. |
| **ADR-009** | Drizzle contourne RLS si connecté avec le rôle propriétaire PostgreSQL | **Double barrière** : RLS activé pour les rôles Supabase (`anon` révoqué, `authenticated` filtré sur `auth.uid()`) + wrapper serveur obligatoire `requireOwnerSession()` dans Drizzle | Garantit l'étanchéité totale des données même en cas d'erreur sur une couche. |
| **ADR-010** | Besoin de citer les numéros de pages/slides dans l'Assistant IA | Stockage d'un tableau JSONB `structured_pages` (`[{ page, text }]`) lors de l'extraction Python | Permet d'associer chaque extrait FTS à sa page exacte dans le document source. |
| **ADR-011** | Gestion des reports de cours UGANC et changements de groupes sans perdre l'emploi du temps type | Séparation en deux tables : `schedule_slots` (grille hebdomadaire récurrente) et `schedule_exceptions` (dérogations datées) | Préserve l'historique réel des cours tenus tout en permettant le recalcul dynamique des créneaux libres. |

---

## 3. Points Ouverts Nécessitant une Validation

Ces éléments n'affectent pas la structure du code mais doivent être arbitrés par le propriétaire avant le déploiement en production :

| ID | Point ouvert | Options envisageables | Impact |
| :--- | :--- | :--- | :--- |
| **OPEN-001** | **Choix de l'hébergeur gratuit pour le Worker Python** | Option A : Hugging Face Spaces (SDK Docker privé gratuit)<br>Option B : Render Free Web Service (réveillé par le webhook Next.js) | Détermine uniquement l'URL `PYTHON_WORKER_URL` ; le code du conteneur Docker reste identique. |
| **OPEN-002** | **Activation d'une clé API IA gratuite optionnelle** | Option A : Rester 100 % en mode *Pont Manuel ChatGPT/Gemini*<br>Option B : Ajouter une clé Google AI Studio (Gemini Flash Free Tier) ou Groq | Optionnel ; configurable à chaud dans l'écran *Paramètres* sans redéploiement. |
| **OPEN-003** | **Domaine d'envoi pour les emails Resend** | Option A : Utiliser le domaine sandbox Resend (`onboarding@resend.dev`) vers l'adresse personnelle du propriétaire<br>Option B : Configurer un domaine personnalisé DNS | L'option A suffit largement pour un usage mono-utilisateur à budget nul. |
| **OPEN-004** | **Barème exact de pondération de maîtrise** | Répartition proposée : 20 % auto-évaluation, 35 % exercices, 35 % quiz, 10 % flashcards | Paramétrable dans une constante unique `MASTERY_WEIGHTS` du module `progress`. |
