---
id: 1
type: story
title: "Alexandre crée son compte et ouvre sa bibliothèque"
parent: "epic-socle"
covers: [E01-REQ-01, E01-REQ-02, E01-REQ-03, E01-REQ-04, E01-REQ-05, E01-REQ-06, E01-REQ-07, E01-REQ-08, E01-REQ-09, E01-REQ-10, E01-REQ-11, E01-REQ-12, E01-REQ-13, E01-REQ-14, E01-REQ-15, E01-REQ-20, E01-REQ-21, E01-REQ-22, E01-REQ-23, E01-REQ-24, E01-REQ-25]
okrs: []
invariants: [INV-3, INV-5, INV-6]
context:
  - _bmad-output/initiative-flowcv-v1/arch-spine-flowcv/arch-spine-flowcv.md
  - docs/DESIGN.md
  - maquette/index.html
after: []
refined: true
hitl: true
risk: medium
---

# Alexandre crée son compte et ouvre sa bibliothèque

## Description

Sur un Mac propre, le monorepo démarre en une commande et Alexandre s’inscrit, se reconnecte et voit sa bibliothèque vide. Alexandre relit le plan avant le code, puis joue le guide de test de la passe.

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
- **E01-REQ-20 — Indicateur de robustesse:** WHILE l’utilisateur saisit un mot de passe à l’inscription, l’éditeur shall afficher un niveau faible, moyen ou fort sans bloquer l’envoi.
- **E01-REQ-21 — Loader général:** WHILE l’éditeur vérifie la session au démarrage, l’éditeur shall afficher le loader général.
- **E01-REQ-22 — Squelettes de bibliothèque:** WHILE la liste des CV charge, l’éditeur shall afficher des squelettes de cartes.
- **E01-REQ-23 — Erreur de page:** IF le serveur est injoignable, THEN l’éditeur shall afficher l’état d’erreur de page avec un bouton Réessayer.
- **E01-REQ-24 — Erreur de formulaire:** IF le serveur refuse une inscription ou une connexion, THEN l’éditeur shall afficher son message dans le formulaire.
- **E01-REQ-25 — Envoi en cours:** WHILE un formulaire est envoyé, l’éditeur shall désactiver son bouton d’envoi.

## Invariants & Boundaries

- Binding invariants: `INV-3` (schéma unique), `INV-5` (données hors dépôt), `INV-6` (états d’interface)
- Must not change: la stack et les conventions de l’architecture (AD-1, AD-11, AD-12, conventions d’imports et d’erreurs).
- Hors story: états propres aux écrans des passes suivantes, CRUD des CV, données de démonstration, profil et récupération d’accès.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-01 | `npm install && npm run dev` sur un clone propre, Node 26 | Éditeur servi par Vite, API joignable via le proxy | Manuel |
| E01-REQ-02 | `npm run check` | Les quatre étapes passent, code de sortie 0 | CLI |
| E01-REQ-03/04 | Document de la maquette ; document sans `sections` | Accepté ; erreur citant `sections` | Vitest |
| E01-REQ-05/06 | Inscription valide | 201, cookie `HttpOnly` `SameSite=Lax`, bibliothèque affichée | Vitest + Playwright |
| E01-REQ-07 | Même e-mail deux fois | 409, `{ "error": { "code": "CONFLICT" } }` | Vitest |
| E01-REQ-08 | Mot de passe de 4 puis de 5 caractères | 400, code `VALIDATION` ; puis compte créé | Vitest |
| E01-REQ-09/10 | Bon puis mauvais mot de passe | Session ouverte ; 401 avec le même message que pour un e-mail inconnu | Vitest |
| E01-REQ-11 | Rechargement connecté | Bibliothèque toujours affichée | Playwright |
| E01-REQ-12 | Déconnexion puis rejeu de l’ancien cookie | 401 | Vitest |
| E01-REQ-13/14 | `/bibliotheque` et `GET /api/me` sans cookie | Écran de connexion ; 401 | Playwright + Vitest |
| E01-REQ-15 | Compte neuf | État vide « Commence par ton CV de base » | Playwright |
| E01-REQ-20 | « abcde », puis une longue phrase variée | Niveau faible, puis fort ; envoi possible dans les deux cas | Playwright |
| E01-REQ-21/22 | API ralentie d’une seconde | Loader général au démarrage, puis squelettes de cartes | Playwright (route interceptée) |
| E01-REQ-23 | API arrêtée, relancée, clic sur Réessayer | Erreur de page, puis bibliothèque | Playwright |
| E01-REQ-24 | Mauvais mot de passe | Message dans le formulaire, e-mail conservé | Playwright |
| E01-REQ-25 | Double clic sur « Se connecter » | Une seule requête envoyée | Playwright |

Verify: sur un clone propre, `npm install && npm run dev`, s’inscrire, recharger, se déconnecter, se reconnecter : la bibliothèque vide s’affiche à chaque fois, et `npm run check` passe.

## References

- parent — _bmad-output/initiative-flowcv-v1/tickets/epic-socle/epic-socle.md, section Requirements
- architecture — _bmad-output/initiative-flowcv-v1/arch-spine-flowcv/arch-spine-flowcv.md, sections AD-1, AD-2, AD-11, AD-12, Consistency conventions, Stack, Structural seed and operations
- design — docs/DESIGN.md, section États de chargement, d’erreur et vides
- design — https://claude.ai/artifact/LqmBynsvZcFiWfCLfVcpqP, section États
- design — maquette/index.html, vues Connexion et Bibliothèque vide

## Notes

- Decision: 2026-12-09 — mot de passe accepté dès 5 caractères, indicateur informatif seulement (choix d’Alexandre).
- Decision: 2026-12-09 — risque moyen : la compatibilité de TypeScript 7 avec les outils est vérifiée ici, TypeScript 6 en repli (question ouverte de l’architecture).
- Check beyond criteria: `git status` après `npm run dev` et `npm run check` ne montre ni `data/` ni `.env`.
- Livrables de passe : `docs/e01-socle/fonctionnement.md`, `docs/e01-socle/guide-test.md`, `http/e01-socle.http`.
