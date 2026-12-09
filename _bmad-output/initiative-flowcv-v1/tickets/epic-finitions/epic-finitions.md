---
type: epic
title: "Finitions et recette"
parent: "initiative-flowcv-v1"
covers: ["E04"]
okrs: []
invariants: [INV-1, INV-2, INV-4, INV-5, INV-6]
sources:
  - docs/PRD.md
  - _bmad-output/initiative-flowcv-v1/initiative-flowcv-v1.md
companions:
  - _bmad-output/initiative-flowcv-v1/arch-spine-flowcv/arch-spine-flowcv.md
  - docs/DESIGN.md
  - maquette/index.html
after: ["epic-agents"]
refined: false
risk: medium
---

# Finitions et recette

## Description

Le compte est complet, le trajet mobile fonctionne et le premier essai de bout en bout passe en local avec les deux agents.

## Outcome

Le compte est complet, le trajet mobile fonctionne et le premier essai de bout en bout passe en local avec les deux agents.

## Invariants

Hérités de l’[initiative](../../initiative-flowcv-v1.md#invariants) : INV-1, INV-2, INV-4, INV-5, INV-6.

## Done when

- Alexandre modifie son profil, change son mot de passe et récupère son accès par un lien affiché dans la console (F9).
- Sur un téléphone du réseau local, le lien d’une révision ouvre l’aperçu et télécharge le PDF (F7).
- Un lien privé ouvert hors session exige une authentification.
- La checklist « Premier essai de bout en bout », adaptée au local, passe avec Claude Code puis Codex.

## Boundaries

- Non-goal: envoi réel d’e-mails de récupération (console en local).
- Non-goal: déploiement et accès Mac éteint (F8).

## References

- parent — _bmad-output/initiative-flowcv-v1/initiative-flowcv-v1.md, section Capabilities
- prd — docs/PRD.md, section Exigences de la V1
- architecture — _bmad-output/initiative-flowcv-v1/arch-spine-flowcv/arch-spine-flowcv.md
- design — docs/DESIGN.md
- design — maquette/index.html
