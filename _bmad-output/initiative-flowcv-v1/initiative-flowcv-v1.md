---
type: initiative
title: "Alexandre adapte et retrouve ses CV dans flowcv, en local"
okrs: []
sources:
  - docs/PRD.md
companions:
  - _bmad-output/initiative-flowcv-v1/arch-spine-flowcv/arch-spine-flowcv.md
  - docs/DESIGN.md
  - maquette/index.html
after: []
risk: medium
---

# Alexandre adapte et retrouve ses CV dans flowcv, en local

## Description

La V1 locale de flowcv, livrée en quatre passes sur la [stack et les décisions de l’architecture](arch-spine-flowcv/arch-spine-flowcv.md). Le parcours de référence et les critères de recette viennent du [PRD](../../docs/PRD.md). Le déploiement et l’accès depuis les sessions cloud viennent ensuite.

## Outcome

Alexandre crée son CV de base, en dérive une variante par candidature avec l’aide d’un agent local, et retrouve plus tard le PDF exact envoyé.

## OKRs

Projet personnel sans indicateur chiffré. La preuve de réussite est la checklist « Premier essai de bout en bout » du PRD, jouée en local (voir Done when).

## Capabilities

| ID | Capability / Workstream | Owning Children | OKRs Moved |
| --- | --- | --- | --- |
| E01 | Socle : espace de travail, schéma CV, comptes avec connexion réelle et isolation (F9 partiel) | epic-socle | — |
| E02 | Cœur : bibliothèque (F10), offre (F2), configurateur et aperçu A4 (F4), révisions et historique (F5), PDF et téléchargement (F6, F7) | epic-coeur | — |
| E03 | Agents : jetons, MCP local, skill de candidature, CV de base depuis une capture (F1), rapprochement sourcé (F3) | epic-agents | — |
| E04 | Finitions : profil et récupération d’accès (F9), trajet mobile (F7), recette de bout en bout | epic-finitions | — |

## Invariants

- **INV-1 — Isolation des comptes:** IF un utilisateur demande une ressource d’un autre compte, THEN le serveur shall répondre 404.
- **INV-2 — Révisions immuables:** Le serveur shall créer une nouvelle révision à chaque sauvegarde, sans modifier une révision existante.
- **INV-3 — Schéma unique:** IF un document ne respecte pas le schéma de `packages/cv`, THEN le serveur shall refuser l’écriture.
- **INV-4 — PDF figé:** Le serveur shall servir le fichier PDF enregistré au premier export d’une révision, sans le régénérer.
- **INV-5 — Données hors dépôt:** Le dépôt shall contenir uniquement des données de démonstration et de test fictives, sans secret.
- **INV-6 — États d’interface:** Chaque vue qui charge des données shall afficher un état de chargement, un état d’erreur et, pour une liste, un état vide.

## Done when

- Les points de la checklist « Premier essai de bout en bout » du PRD passent en local, avec Claude Code puis Codex sur le Mac.
- Un second compte ne peut ouvrir aucun CV, révision ou PDF du premier, même par URL (INV-1).
- Le premier PDF d’une candidature se retélécharge à l’identique après une retouche et une restauration (INV-2, INV-4).
- Typecheck, tests Vitest et parcours Playwright passent sur la branche principale.

## Boundaries

- Non-goal: déploiement, domaine, HTTPS et accès depuis les sessions cloud avec le Mac éteint (F8), après la V1 locale.
- Non-goal: chat intégré, modèles de mise en page supplémentaires, synchronisation directe des sources (décisions reportées par le PRD).
- Non-goal: consigne cachée destinée à influencer un ATS.

## References

- prd — docs/PRD.md, section Exigences de la V1
- architecture — _bmad-output/initiative-flowcv-v1/arch-spine-flowcv/arch-spine-flowcv.md, section Capability map
- design — docs/DESIGN.md
- design — maquette/index.html

## Notes

- Decision: 2026-12-09 — quatre passes E01 à E04 fixées par Alexandre ; Codex implémente, Alexandre teste à la fin de chaque passe et fait une revue finale.
- Decision: 2026-12-09 — npm workspaces au lieu de pnpm.
- Decision: 2026-12-09 — connexion réelle dès E01 (AD-12).
- Decision: 2026-12-09 — projet personnel : pas de PRD par épopée ni de passage par Sally ; la maquette et DESIGN.md font foi pour l’interface.
