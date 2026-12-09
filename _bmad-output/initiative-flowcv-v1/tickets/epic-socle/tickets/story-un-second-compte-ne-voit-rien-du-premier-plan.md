---
title: 'Un second compte ne voit rien du premier'
type: feature
ticket: '2'
created: '2026-12-09'
status: in-progress
baseline_revision: '84feed97f0d60a19977c8a1e3fadb92bcfb87993'
route: full
route_source: auto
risk: low
review: quick
review_source: brief
lenses_ran: []
review_loop_iteration: 0
context:
  - _bmad-output/initiative-flowcv-v1/arch-spine-flowcv/arch-spine-flowcv.md
  - docs/DESIGN.md
  - maquette/index.html
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-16, E01-REQ-17, E01-REQ-18, E01-REQ-19 · INV-1, INV-5, INV-6

**Problem:** la bibliothèque ne sait afficher qu’un état vide, et rien ne prouve que deux comptes sont isolés.

**Approach:** une commande `npm run seed` crée deux comptes fictifs et leurs CV, de façon idempotente. Le serveur expose `GET /api/cvs/:id`, filtré par propriétaire, avec la même réponse 404 pour un CV d’un autre compte ou inexistant. L’éditeur affiche les cartes de la maquette et une page CV en lecture seule (titre + aperçu A4), ou la page « CV introuvable ».

## Boundaries & Constraints

**Always:** filtre `ownerId` dans le domaine ; 404 `NOT_FOUND` identique pour « autre compte » et « inexistant » ; données fictives ; seed hors dépôt (`data/`).

**Never:** changer les routes et sessions de la story 1 ; création, duplication, suppression de CV (epic-coeur) ; champ éditable sur la page CV.

## I/O & Edge-Case Matrix

| Case / ID | Input / Condition | Expected | Check |
| --- | --- | --- | --- |
| E01-REQ-16 | `npm run seed` deux fois | deux comptes, pas de doublon, identifiants en console | Vitest (fonction de seed) + CLI |
| E01-REQ-17 | A puis B listent | chacun ses seuls CV, cartes de la maquette | Vitest + Playwright |
| E01-REQ-18 | A clique sur un de ses CV | titre et aperçu, aucun champ éditable | Playwright |
| E01-REQ-19 | B demande l’id d’un CV de A (API, URL) | 404 `NOT_FOUND` ; page « CV introuvable » | Vitest + Playwright |
| E01-REQ-19 | id inexistant | même 404 | Vitest |

</frozen-after-approval>

## Code Map

- `apps/server/src/domain/cvs.ts` — `listCvs`, `getCv` filtrés par propriétaire.
- `apps/server/src/http/app.ts` — route `GET /api/cvs/:id`.
- `apps/server/src/seed/` — données fictives et commande idempotente.
- `apps/web/src/features/library/` — cartes de CV.
- `apps/web/src/features/cv/` — page CV en lecture seule, « CV introuvable ».
- `apps/web/src/components/CvPreview.tsx` — rendu A4 mis à l’échelle, repris de `page()` de la maquette.
- `e2e/isolation.spec.ts` — parcours deux comptes.

## Tasks & Acceptance

- [ ] Domaine et route `GET /api/cvs/:id` + tests Vitest (propriétaire, autre compte, inexistant).
- [ ] Seed idempotent + test Vitest (deux exécutions, pas de doublon).
- [ ] Cartes, page CV, page introuvable, squelette d’aperçu au ratio A4.
- [ ] Playwright : A liste et ouvre, B liste, B colle l’URL de A.

## Implementation Notes

## Plan Change Log

## Review Triage Log

## Design Notes

- Le rendu vit côté web pour la passe 1 (composant React) ; il migrera vers `packages/cv/src/render` quand le PDF en aura besoin (epic finitions).

## Verification

- `npm run seed` deux fois
- `npm run check`
- `git status --porcelain` sans `data/` ni `.env`
