---
title: 'Le skill de candidature produit un CV de base et une variante sourcée'
type: feature
ticket: '3'
created: '2026-12-10'
status: built
baseline_revision: 'a1300a2'
route: oneshot
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [claude-inspection]
review_loop_iteration: 0
context:
  - .agents/skills/flowcv-candidature/SKILL.md
  - _bmad-output/initiative-flowcv-v1/tickets/epic-agents/tickets/story-l-agent-cree-retouche-et-exporte-des-cv-par-mcp-en-renvoyant-le-lien-plan.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** F1, F3 · INV-5

**Problem:** Le skill `flowcv-candidature` parle d’« opérations disponibles » sans nommer le MCP local ni ses outils ; il ne dit pas comment traiter une exigence sans preuve.

**Approach:** Réécrire le skill autour du serveur MCP `flowcv` (branchement Claude Code et Codex, outils, format du document), avec deux parcours (capture → CV de base, offre → variante sourcée) et la règle « exigence sans preuve = à confirmer, jamais écrite ». Fournir un exemple fictif Kubernetes / Docker pour la vérification.

</frozen-after-approval>

## Implementation Notes

Route oneshot : un fichier de consignes et un exemple de données fictives, aucun code. Le skill reprend les noms d’outils, les champs du document (`packages/cv/src/schema/document.ts`, `col` = `main` | `side`) et les commandes d’installation affichées par la page Compte. INV-5 : le skill interdit d’écrire le jeton hors de la configuration du client ; l’exemple ne contient que des données inventées.

Vérification : relecture croisée avec `apps/server/src/mcp/server.ts` (noms et entrées des outils) ; la vérification réelle avec Claude Code puis Codex est dans le guide de test (hitl).

## Review Triage Log

**Passe 1 (relecture Claude)** — aucun écart entre les outils nommés et ceux exposés par le serveur.
