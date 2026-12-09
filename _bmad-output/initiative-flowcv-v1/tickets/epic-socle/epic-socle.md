---
type: epic
title: "Socle et comptes"
parent: "initiative-flowcv-v1"
covers: ["E01"]
okrs: []
invariants: [INV-1, INV-3, INV-5]
sources:
  - docs/PRD.md
  - _bmad-output/initiative-flowcv-v1/initiative-flowcv-v1.md
companions:
  - _bmad-output/initiative-flowcv-v1/arch-spine-flowcv/arch-spine-flowcv.md
  - docs/DESIGN.md
  - maquette/index.html
after: []
refined: false
risk: medium
---

# Socle et comptes

## Description

Alexandre s’inscrit, se connecte, se déconnecte et retrouve sa bibliothèque ; un second compte n’accède à aucune de ses données.

## Outcome

Alexandre s’inscrit, se connecte, se déconnecte et retrouve sa bibliothèque ; un second compte n’accède à aucune de ses données.

## Invariants

Hérités de l’[initiative](../../initiative-flowcv-v1.md#invariants) : INV-1, INV-3, INV-5.

## Done when

- `pnpm install` puis `pnpm dev` lancent le serveur et l’éditeur sur un Mac propre, avec Node 26 (`.nvmrc`).
- Inscription, connexion, déconnexion et reconnexion fonctionnent dans le navigateur ; la session survit au rechargement.
- Avec deux comptes et des CV fictifs, le second reçoit 404 sur chaque URL de CV du premier (INV-1).
- `pnpm check` (typecheck, lint, Vitest, Playwright) passe ; Alexandre a joué le guide de test de la passe.

## Boundaries

- Non-goal: édition, révisions et PDF (epic-coeur).
- Non-goal: modification du profil et récupération d’accès (epic-finitions).
- Touch point: maquette/index.html — styles et écrans connexion et bibliothèque repris ; owner: epic-socle.

## References

- parent — _bmad-output/initiative-flowcv-v1/initiative-flowcv-v1.md, section Capabilities
- prd — docs/PRD.md, section Exigences de la V1
- architecture — _bmad-output/initiative-flowcv-v1/arch-spine-flowcv/arch-spine-flowcv.md
- design — docs/DESIGN.md
- design — maquette/index.html
