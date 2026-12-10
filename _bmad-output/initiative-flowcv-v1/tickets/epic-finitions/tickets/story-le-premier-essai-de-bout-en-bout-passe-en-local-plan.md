---
title: 'Le premier essai de bout en bout passe en local'
type: feature
ticket: '3'
created: '2026-12-10'
status: built
baseline_revision: '000a808fd2937a70ab40bde76a77f19c98b680a8'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [codex-review]
review_loop_iteration: 0
context:
  - docs/PRD.md
  - _bmad-output/initiative-flowcv-v1/initiative-flowcv-v1.md
---

# Le premier essai de bout en bout passe en local

## Intent

La checklist « Premier essai de bout en bout » du PRD suppose le cloud et le Mac éteint. Décision du 10 décembre 2026 : tout reste local jusqu’à la fin de la passe 4. On l’adapte au local (Mac allumé, agents de l’app Claude puis de l’app Codex, téléphone sur le Wi-Fi via `npm run dev:lan`). On automatise dans Playwright tout ce qui ne demande pas de jugement, et Alexandre joue le reste avec les deux agents. Chaque écart devient un ticket.

## Boundaries & Constraints

- Toujours : le parcours automatisé joue le rôle de l’agent par de vrais appels MCP en HTTP avec un jeton créé sur la page Compte (aucun raccourci par la base) ; données fictives ; invariants vérifiés de bout en bout : INV-1 (second compte), INV-2 (restauration sans perte), INV-4 (premier PDF identique octet pour octet après retouche et restauration), INV-5 (aucun jeton écrit sur disque par le test).
- Jamais : de LLM appelé par les tests ; de dépendance nouvelle.
- Hors périmètre : déploiement, sessions cloud, téléphone Mac éteint (reportés après la passe 4).

## I/O & Edge-Case Matrix

| Point de la checklist | Automatisé | Joué par Alexandre |
|---|---|---|
| Brancher l’agent, il lit la bibliothèque | Jeton créé sur Compte, `list_cvs` | Claude puis Codex |
| CV de base depuis une capture | `create_cv` + `save_revision` d’un document deux colonnes, éditable dans l’éditeur | Capture d’un CV fictif, ressemblance jugée à l’œil |
| Brouillon pour une offre | `create_variant` avec l’offre, Docker en avant, Kubernetes absent | Écarts « à confirmer » rendus par l’agent |
| Modification de section dans le chat | `save_revision` qui déplace une section, visible dans l’aperçu | Demande en langage naturel |
| Lien sur téléphone, PDF, texte extrait | Viewport 375 px, page révision, téléchargement, texte extrait dans l’ordre (nom, contacts, sections) | Vrai téléphone sur le Wi-Fi |
| Retouche dans l’éditeur, nouvel export, premier PDF identique | Oui, comparaison des octets, puis restauration et nouvelle comparaison | — |
| Lien ouvert déconnecté | Contexte sans cookie → connexion → retour | Navigation privée |
| Second compte | PDF et révision de Camille → 404 pour Louis | — |

## Code Map

- `e2e/journey.spec.ts` (nouveau) : le parcours complet, en un test séquentiel ; helpers MCP dans `e2e/helpers.ts`.
- `docs/e04-finitions/checklist-locale.md` (nouveau) : checklist locale, deux colonnes Claude / Codex, renvoi au test automatisé, section « Écarts relevés » avec le gabarit d’un ticket.
- `docs/PRD.md` : lien vers la checklist locale sous « Premier essai de bout en bout ».

## Tasks & Acceptance

- [x] `e2e/journey.spec.ts` passe dans `npm run check`.
- [x] Checklist locale rédigée et liée depuis le PRD.
- [ ] Alexandre joue la checklist avec Claude puis Codex ; les écarts deviennent des tickets (après la passe).
- Acceptation : verify du ticket.

## Implementation Notes

- Exécuté par Codex (après une relance : il s’était arrêté pour demander la validation du design).
- Corrigé à la relecture : `toBeGreater` (inexistant) → `toBeGreaterThan` ; téléchargement depuis la fenêtre et non la page ; bouton de section « Profil » ambigu avec le bouton de mise en page ; le contrôle 404 du second compte visait l’URL web (toujours 200, SPA) au lieu de l’API.
- La zone du texte extrait de la page révision reçoit `aria-label="Texte extrait"` (accessibilité, sélecteur stable).
- La troisième tâche (jouer la checklist avec Claude puis Codex) revient à Alexandre.

## Plan Change Log

## Review Triage Log

- Revue Codex (`review --base 546babd --scope branch`) : aucun constat. `npm run check` vert (66 unitaires, 32 e2e).

## Design Notes

## Verification

`npm run check`.
