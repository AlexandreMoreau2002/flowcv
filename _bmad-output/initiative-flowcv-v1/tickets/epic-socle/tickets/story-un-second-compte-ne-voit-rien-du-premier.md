---
id: 2
type: story
title: "Un second compte ne voit rien du premier"
parent: "epic-socle"
covers: [E01-REQ-16, E01-REQ-17, E01-REQ-18, E01-REQ-19]
okrs: []
invariants: [INV-1, INV-5, INV-6]
context:
  - _bmad-output/initiative-flowcv-v1/arch-spine-flowcv/arch-spine-flowcv.md
  - docs/DESIGN.md
  - maquette/index.html
after: [1]
refined: true
hitl: true
risk: low
---

# Un second compte ne voit rien du premier

## Description

Des CV fictifs se chargent par une commande, et chaque compte liste et ouvre seulement les siens. Alexandre vérifie à la main qu’une URL copiée depuis un autre compte renvoie une page introuvable.

## Requirements

- **E01-REQ-16 — Données de démonstration:** WHEN le développeur lance `npm run seed`, le serveur shall créer deux comptes fictifs possédant chacun des CV fictifs.
- **E01-REQ-17 — Liste filtrée:** WHEN un utilisateur ouvre la bibliothèque, l’éditeur shall lister uniquement les CV dont il est propriétaire.
- **E01-REQ-18 — Ouverture d’un CV:** WHEN un utilisateur ouvre un de ses CV, l’éditeur shall afficher son titre et son aperçu en lecture seule.
- **E01-REQ-19 — CV d’un autre compte:** IF un utilisateur demande un CV d’un autre compte, THEN le serveur shall répondre 404.

## Invariants & Boundaries

- Binding invariants: `INV-1` (isolation des comptes), `INV-5` (données hors dépôt), `INV-6` (états d’interface : page « CV introuvable » et squelette d’aperçu de la planche)
- Must not change: les routes et sessions de la story 1.
- Hors story: création, duplication et suppression de CV (epic-coeur).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-16 | `npm run seed` deux fois | Deux comptes fictifs, sans doublon ; identifiants affichés dans la console | CLI |
| E01-REQ-17 | Compte A puis compte B | Chacun voit ses seuls CV, au format des cartes de la maquette | Playwright |
| E01-REQ-18 | Clic sur un CV de A | Titre et contenu affichés, sans champ éditable | Playwright |
| E01-REQ-19 | B demande l’id d’un CV de A, par l’API puis par l’URL de l’éditeur | 404 `NOT_FOUND` ; page « CV introuvable » | Vitest + Playwright |
| E01-REQ-19 | Id inexistant | Même réponse 404 qu’un CV d’un autre compte | Vitest |

Verify: `npm run seed`, ouvrir un CV avec le compte A, copier son URL, se connecter avec le compte B dans une autre fenêtre privée, coller l’URL : la page « CV introuvable » s’affiche.

## References

- parent — _bmad-output/initiative-flowcv-v1/tickets/epic-socle/epic-socle.md, section Requirements
- architecture — _bmad-output/initiative-flowcv-v1/arch-spine-flowcv/arch-spine-flowcv.md, sections AD-9, AD-11
- design — docs/DESIGN.md, section États de chargement, d’erreur et vides
- design — https://claude.ai/artifact/LqmBynsvZcFiWfCLfVcpqP, section États
- design — maquette/index.html, vue Bibliothèque remplie

## Notes

- Assumption: les CV fictifs reprennent la structure de la maquette avec des noms et contacts inventés, sans le parcours réel d’Alexandre.
