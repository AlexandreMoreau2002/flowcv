---
type: epic
title: "Socle et comptes"
parent: "initiative-flowcv-v1"
covers: ["E01"]
okrs: []
invariants: [INV-1, INV-3, INV-5, INV-6]
sources:
  - docs/PRD.md
  - _bmad-output/initiative-flowcv-v1/initiative-flowcv-v1.md
companions:
  - _bmad-output/initiative-flowcv-v1/arch-spine-flowcv/arch-spine-flowcv.md
  - docs/DESIGN.md
  - maquette/index.html
after: []
refined: true
risk: medium
---

# Socle et comptes

## Description

Alexandre s’inscrit, se connecte, se déconnecte et retrouve sa bibliothèque ; un second compte n’accède à aucune de ses données.

## Outcome

Alexandre teste à la fin de la passe 1 un parcours de connexion réel, sur lequel les passes suivantes s’appuient sans revenir sur l’isolation.

## Invariants

Hérités de l’[initiative](../../initiative-flowcv-v1.md#invariants) : INV-1, INV-3, INV-5, INV-6.

## Requirements

- **E01-REQ-01 — Démarrage local:** WHEN le développeur lance `npm run dev`, l’espace de travail shall démarrer le serveur et l’éditeur.
- **E01-REQ-02 — Contrôle complet:** WHEN le développeur lance `npm run check`, l’espace de travail shall exécuter typecheck, lint, Vitest et Playwright.
- **E01-REQ-03 — Schéma CV:** Le paquet `cv` shall accepter un document conforme au schéma de la maquette.
- **E01-REQ-04 — Schéma refusé:** IF un document ne respecte pas le schéma, THEN le paquet `cv` shall renvoyer les champs en erreur.
- **E01-REQ-05 — Inscription:** WHEN un visiteur soumet un e-mail et un mot de passe valides, le serveur shall créer le compte.
- **E01-REQ-06 — Session à l’inscription:** WHEN le serveur crée un compte, le serveur shall ouvrir une session pour ce compte.
- **E01-REQ-07 — E-mail déjà pris:** IF l’e-mail est déjà inscrit, THEN le serveur shall refuser l’inscription avec le code `CONFLICT`.
- **E01-REQ-08 — Mot de passe trop court:** IF le mot de passe compte moins de 5 caractères, THEN le serveur shall refuser l’inscription avec le code `VALIDATION`.
- **E01-REQ-09 — Connexion:** WHEN un utilisateur soumet des identifiants corrects, le serveur shall ouvrir une session.
- **E01-REQ-10 — Identifiants faux:** IF les identifiants sont incorrects, THEN le serveur shall répondre 401 avec un message unique pour l’e-mail et le mot de passe.
- **E01-REQ-11 — Session persistante:** WHILE la session est valide, l’éditeur shall afficher la bibliothèque après un rechargement de page.
- **E01-REQ-12 — Déconnexion:** WHEN l’utilisateur se déconnecte, le serveur shall invalider la session en base.
- **E01-REQ-13 — Page sans session:** IF un visiteur sans session ouvre une page de l’éditeur, THEN l’éditeur shall afficher l’écran de connexion.
- **E01-REQ-14 — API sans session:** IF une requête API hors inscription et connexion arrive sans session valide, THEN le serveur shall répondre 401.
- **E01-REQ-15 — Bibliothèque vide:** WHEN un utilisateur sans CV ouvre la bibliothèque, l’éditeur shall afficher l’état vide de la maquette.
- **E01-REQ-16 — Données de démonstration:** WHEN le développeur lance `npm run seed`, le serveur shall créer deux comptes fictifs possédant chacun des CV fictifs.
- **E01-REQ-17 — Liste filtrée:** WHEN un utilisateur ouvre la bibliothèque, l’éditeur shall lister uniquement les CV dont il est propriétaire.
- **E01-REQ-18 — Ouverture d’un CV:** WHEN un utilisateur ouvre un de ses CV, l’éditeur shall afficher son titre et son aperçu en lecture seule.
- **E01-REQ-19 — CV d’un autre compte:** IF un utilisateur demande un CV d’un autre compte, THEN le serveur shall répondre 404.
- **E01-REQ-20 — Indicateur de robustesse:** WHILE l’utilisateur saisit un mot de passe à l’inscription, l’éditeur shall afficher un niveau faible, moyen ou fort sans bloquer l’envoi.
- **E01-REQ-21 — Loader général:** WHILE l’éditeur vérifie la session au démarrage, l’éditeur shall afficher le loader général.
- **E01-REQ-22 — Squelettes de bibliothèque:** WHILE la liste des CV charge, l’éditeur shall afficher des squelettes de cartes.
- **E01-REQ-23 — Erreur de page:** IF le serveur est injoignable, THEN l’éditeur shall afficher l’état d’erreur de page avec un bouton Réessayer.
- **E01-REQ-24 — Erreur de formulaire:** IF le serveur refuse une inscription ou une connexion, THEN l’éditeur shall afficher son message dans le formulaire.
- **E01-REQ-25 — Envoi en cours:** WHILE un formulaire est envoyé, l’éditeur shall désactiver son bouton d’envoi.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **1** | Socle, inscription, connexion, déconnexion, bibliothèque vide | E01-REQ-01 à E01-REQ-15, E01-REQ-20 à E01-REQ-25 | INV-3, INV-5, INV-6 | — |
| **2** | Données fictives, liste et ouverture filtrées, 404 entre comptes | E01-REQ-16 à E01-REQ-19 | INV-1, INV-5, INV-6 | — |

## Done when

- `npm install` puis `npm run dev` lancent le serveur et l’éditeur sur un Mac propre, avec Node 26 (`.nvmrc`).
- Inscription, connexion, déconnexion et reconnexion fonctionnent dans le navigateur ; la session survit au rechargement.
- Avec deux comptes et des CV fictifs, le second reçoit 404 sur chaque URL de CV du premier (INV-1).
- `npm run check` (typecheck, lint, Vitest, Playwright) passe ; Alexandre a joué le guide de test de la passe.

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

## Notes

- Decision: 2026-12-09 — npm workspaces au lieu de pnpm (choix d’Alexandre).
- Decision: 2026-12-09 — pas de PRD d’épopée : le PRD, l’architecture (AD-9, AD-12) et la maquette suffisent pour un projet personnel.
- Decision: 2026-12-09 — mot de passe accepté dès 5 caractères ; l’indicateur de robustesse informe sans bloquer (choix d’Alexandre).
- Decision: 2026-12-09 — loader général, squelettes, erreurs et états vides dès la passe 1 (INV-6), dessinés dans la planche et documentés dans docs/DESIGN.md.
- Assumption: « aperçu en lecture seule » de E01-REQ-18 est un rendu HTML simple ; l’aperçu A4 fidèle arrive avec epic-coeur.
