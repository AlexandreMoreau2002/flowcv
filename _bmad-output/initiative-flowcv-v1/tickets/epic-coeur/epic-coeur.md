---
type: epic
title: "Configurateur, révisions et PDF"
parent: "initiative-flowcv-v1"
covers: ["E02"]
okrs: []
invariants: [INV-1, INV-2, INV-3, INV-4, INV-6]
sources:
  - docs/PRD.md
  - _bmad-output/initiative-flowcv-v1/initiative-flowcv-v1.md
companions:
  - _bmad-output/initiative-flowcv-v1/arch-spine-flowcv/arch-spine-flowcv.md
  - docs/DESIGN.md
  - maquette/index.html
after: ["epic-socle"]
refined: false
risk: high
---

# Configurateur, révisions et PDF

## Description

Alexandre gère ses CV depuis la bibliothèque, les édite avec un aperçu A4, retrouve et restaure chaque révision, et télécharge un PDF figé avec son texte extrait.

## Outcome

Alexandre gère ses CV depuis la bibliothèque, les édite avec un aperçu A4, retrouve et restaure chaque révision, et télécharge un PDF figé avec son texte extrait.

## Invariants

Hérités de l’[initiative](../../initiative-flowcv-v1.md#invariants) : INV-1, INV-2, INV-3, INV-4, INV-6.

## Done when

- Dupliquer un CV crée une variante indépendante ; la supprimer après confirmation préserve le CV de base (F10).
- Deux offres au même intitulé chez deux entreprises ont chacune leur historique (F2).
- Une correction manuelle figure dans l’export suivant ; une modification concurrente est signalée avant écrasement (F4, AD-5).
- Après une retouche puis une restauration, les deux révisions se comparent et le premier PDF se retélécharge à l’identique (F5, INV-2, INV-4).
- Le texte extrait lit coordonnées, dates et rubriques dans l’ordre ; un débordement sur une seconde page est visible avant téléchargement (F6).

## Boundaries

- Non-goal: écritures par agent et MCP (epic-agents) ; les opérations du domaine restent toutefois appelables sans HTTP (AD-8).
- Non-goal: comparaison visuelle fine et trajet mobile (epic-finitions).

## References

- parent — _bmad-output/initiative-flowcv-v1/initiative-flowcv-v1.md, section Capabilities
- prd — docs/PRD.md, section Exigences de la V1
- architecture — _bmad-output/initiative-flowcv-v1/arch-spine-flowcv/arch-spine-flowcv.md
- design — docs/DESIGN.md
- design — maquette/index.html
