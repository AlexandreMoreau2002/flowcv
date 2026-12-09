---
type: epic
title: "Agents locaux par MCP"
parent: "initiative-flowcv-v1"
covers: ["E03"]
okrs: []
invariants: [INV-1, INV-2, INV-3, INV-5, INV-6]
sources:
  - docs/PRD.md
  - _bmad-output/initiative-flowcv-v1/initiative-flowcv-v1.md
companions:
  - _bmad-output/initiative-flowcv-v1/arch-spine-flowcv/arch-spine-flowcv.md
  - docs/DESIGN.md
  - maquette/index.html
after: ["epic-coeur"]
refined: false
risk: high
---

# Agents locaux par MCP

## Description

Claude Code et Codex, sur le Mac, créent le CV de base depuis une capture et des variantes sourcées par MCP, puis renvoient le lien de la révision.

## Outcome

Claude Code et Codex, sur le Mac, créent le CV de base depuis une capture et des variantes sourcées par MCP, puis renvoient le lien de la révision.

## Invariants

Hérités de l’[initiative](../../initiative-flowcv-v1.md#invariants) : INV-1, INV-2, INV-3, INV-5, INV-6.

## Done when

- Alexandre crée puis révoque un jeton agent ; un jeton révoqué reçoit 401.
- Depuis Claude Code puis Codex, une capture de CV fictif devient un CV de base éditable (F1).
- Pour une offre Kubernetes et une expérience Docker seule, le brouillon valorise Docker et signale Kubernetes à confirmer (F3).
- Une retouche demandée dans le chat apparaît dans l’éditeur, avec l’agent comme auteur de la révision (F4, AD-10).

## Boundaries

- Non-goal: sessions cloud, Mac éteint, et Code Mode (F8, après la V1 locale).
- Non-goal: le serveur n’appelle aucun LLM ; l’intelligence reste dans l’agent.
- Touch point: .agents/skills/flowcv-candidature/SKILL.md — procédure mise à jour pour le MCP local ; owner: epic-agents.

## References

- parent — _bmad-output/initiative-flowcv-v1/initiative-flowcv-v1.md, section Capabilities
- prd — docs/PRD.md, section Exigences de la V1
- architecture — _bmad-output/initiative-flowcv-v1/arch-spine-flowcv/arch-spine-flowcv.md
- design — docs/DESIGN.md
- design — maquette/index.html
