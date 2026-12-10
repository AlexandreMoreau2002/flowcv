---
title: 'Alexandre parcourt l’historique, compare et restaure une révision'
type: feature
ticket: '4'
created: '2026-12-10'
status: built
baseline_revision: 'e6c4bb0'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [codex-review]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-flowcv-v1/arch-spine-flowcv/arch-spine-flowcv.md
  - docs/DESIGN.md
  - maquette/index.html
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** F5 · INV-1, INV-2, INV-4 · AD-4, AD-5, AD-7, AD-8, AD-10

**Problem:** les révisions existent mais restent invisibles : impossible de retrouver la version envoyée à une entreprise, de voir ce qui a changé ou de revenir en arrière.

**Approach:** une page « Historique » par CV liste les révisions (numéro, libellé, auteur, canal, date, révision actuelle). Deux cases cochées affichent les deux feuilles côte à côte, les réglages de mise en page modifiés et un diff ligne à ligne du texte extrait. « Restaurer » copie le document d’une révision dans une nouvelle révision (rien n’est effacé). Chaque révision garde son bouton « PDF », qui sert le fichier figé.

## Boundaries & Constraints

**Always:** AD-4 — restaurer crée une révision `Restauration de la révision n`, via « Historique », `restoredFromId` renseigné. AD-5 — la restauration part de la révision courante ; base périmée → 409. INV-1 — 404 sur l’historique, une révision ou une restauration d’un autre compte. INV-4 — les PDF déjà exportés se retéléchargent à l’identique.

**Never:** suppression de révision ; diff mot à mot ; lien privé (epic-agents).

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected | Error |
|----|----------|---------------|----------|-------|
| F5 | Restaurer | CV en r2, restaurer r1 | r3 = document de r1, libellé « Restauration de la révision 1 », r1 et r2 intacts | — |
| F5 | Comparer | r1 et r2 cochées | deux feuilles, réglages modifiés « a → b », lignes ajoutées et retirées | — |
| INV-4 | PDF anciens | r1 et r2 exportées, puis restauration | les deux PDF se retéléchargent avec la même empreinte | — |
| AD-5 | Base périmée | une autre session a enregistré entre-temps | 409, rien n’est créé, la liste se recharge | 409 |
| INV-1 | Autre compte | URL de l’historique de A | page « Ce CV est introuvable » ; API 404 | 404 |

</frozen-after-approval>

## Code Map

- `apps/server/src/domain/revisions.ts` — `listRevisions`, `getRevision`, `restoreRevision`.
- Routes `GET /api/cvs/:id/revisions`, `GET /api/cvs/:id/revisions/:revisionId`, `POST /api/cvs/:id/revisions/:revisionId/restore`.
- `apps/web/src/features/history/` — `HistoryPage`, `RevisionCompare`, `diffLines` ; route `/cv/:id/historique` ; bouton « Historique » de l’éditeur (même alerte « Quitter sans enregistrer ? »).
- `ExportDialog` réutilisée depuis l’historique (props `cvId`, `revision`, `fmt`).

## Tasks & Acceptance

**Execution:**
- [x] Domaine et routes de l’historique, Vitest (matrice).
- [x] Page Historique, comparaison, restauration, PDF par révision.
- [x] Playwright `e2e/history.spec.ts`.

**Acceptance Criteria:**
- WHEN Alexandre restaure la révision 1 d’un CV en r2, the system shall créer r3 identique à r1 et garder r1, r2 et leurs PDF.
- WHEN deux révisions sont cochées, the system shall afficher leurs différences de contenu et de mise en page.

## Implementation Notes

- Serveur (Codex, revu) : `listRevisions` (plus récente d’abord, `current`, `exported`, `restoredFromNumber`), `getRevision`, `restoreRevision` dans une transaction, contrôle de base comme `saveRevision` ; insertion factorisée dans `insertRevision`. `history.test.ts` couvre la matrice.
- Web : `HistoryPage`, `RevisionCompare` (deux feuilles via `CvPreview clip`, réglages modifiés, diff), `diffLines` (LCS ligne à ligne, port du `diff()` de la maquette). Bouton « Historique » de l’éditeur, qui passe par l’alerte « Quitter sans enregistrer ? ». `ExportDialog` réutilisée par révision.
- Vérifié : typecheck, Vitest, `e2e/history.spec.ts` (2 tests), captures desktop et mobile relues ; les requêtes 16 à 22 du fichier HTTP jouées contre un serveur réel.

## Plan Change Log

- Le scénario e2e restaure r2 depuis r3 (r4 créée) plutôt que r1 depuis r2 : r1 est un CV vide, r2 et r3 différencient à la fois le contenu et la mise en page, ce qui exerce les deux blocs de la comparaison. La matrice F5 (r1 → r3) est couverte par `history.test.ts`.
- Colonne des révisions élargie à 420 px pour garder « Comparer », « PDF » et « Restaurer » sur une ligne.

## Review Triage Log

Revue Codex `--base 8c5ffff --scope branch` : aucun problème signalé.

## Design Notes

- Comparaison toujours lue « plus ancienne → plus récente », quel que soit l’ordre des cases cochées ; une troisième case remplace la plus ancienne sélection.
- Après restauration, la comparaison s’ouvre sur « source → nouvelle révision », qui doit afficher « Aucun réglage modifié ».

## Verification

**Commands:**
- `npm run typecheck && npm run test` -- expected: vert
- `npx playwright test e2e/history.spec.ts` -- expected: vert
- `npm run check` -- expected: vert
