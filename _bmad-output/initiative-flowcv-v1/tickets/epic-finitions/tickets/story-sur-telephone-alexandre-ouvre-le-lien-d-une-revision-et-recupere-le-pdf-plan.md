---
title: 'Sur téléphone, Alexandre ouvre le lien d’une révision et récupère le PDF'
type: feature
ticket: '2'
created: '2026-12-10'
status: built
baseline_revision: '3e97156d2468cd713dffb2a5b33b2c882c385d2c'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [codex-review]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-flowcv-v1/arch-spine-flowcv/arch-spine-flowcv.md
  - docs/DESIGN.md
  - maquette/index.html
---

# Sur téléphone, Alexandre ouvre le lien d’une révision et récupère le PDF

## Intent

Le lien qu’un agent renvoie ouvre, sur téléphone comme sur ordinateur, une page dédiée à la révision : aperçu A4 ajusté à l’écran, texte extrait, ce qui a changé, et le PDF à télécharger (F7). Ouvert hors session, le lien passe par la connexion puis revient sur la révision. En local, le téléphone joint le Mac sur le réseau Wi-Fi.

## Boundaries & Constraints

- Toujours : le PDF téléchargé est celui figé au premier export de la révision (INV-4, `exportRevision` existant) ; la révision d’un autre compte affiche « introuvable » (INV-1) ; la redirection après connexion n’accepte qu’un chemin interne (commence par `/`, pas par `//`) ; états de chargement, d’erreur et introuvable (INV-6).
- Toujours : l’éditeur, l’historique et la page de révision restent utilisables à 375 px de large, sans défilement horizontal de la page.
- Jamais : de lien public sans session ; de changement du serveur pour écouter hors de 127.0.0.1 (seul Vite s’ouvre au réseau, et seulement avec `npm run dev:lan`).
- Hors périmètre : retouche demandée à l’agent depuis le téléphone, copie du « lien privé » partageable.

## I/O & Edge-Case Matrix

| Cas | Attendu |
|---|---|
| Lien `/cv/:id/revisions/:rid` en session | Page révision : retour vers l’historique, titre, puce `rN` (étincelle si agent), aperçu ajusté à la largeur, bascule « Voir le texte extrait », carte « Ce qui a changé » (libellé, auteur · canal · date), bouton principal « Télécharger le PDF » (fenêtre d’export existante), « Ouvrir dans l’éditeur » |
| Même lien hors session | `/connexion?suite=/cv/:id/revisions/:rid` ; après connexion, retour sur la révision |
| `suite` externe (`//exemple.fr`, `https://…`) | ignoré, retour à la bibliothèque |
| Révision inconnue ou d’un autre compte | état « introuvable » existant (`CvNotFound`) |
| Liens MCP | `links.revision` pointe vers `/cv/:id/revisions/:rid` ; `?revision=` de l’historique reste pris en charge |
| `npm run dev:lan` | Vite écoute sur le réseau ; `FLOWCV_WEB_URL` = `http://<IP locale du Mac>:5173`, affichée au démarrage ; `FLOWCV_MCP_URL` reste `http://localhost:8787/mcp` |

## Code Map

- `apps/web/src/features/revision/RevisionPage.tsx` (nouveau), route dans le routeur de l’app ; réutilise `CvPreview`, `ExportDialog`, l’API d’historique existante.
- `apps/web/src/features/auth/RequireSession.tsx` et `AuthPage.tsx` : paramètre `suite`.
- `apps/server/src/mcp/server.ts` : lien de révision ; tests MCP mis à jour.
- `scripts/dev-lan.mjs` + script `dev:lan` dans `package.json` racine.
- `apps/web/src/styles.css` : règles mobiles de la page révision et corrections relevées à 375 px.
- Tests : `e2e/mobile-revision.spec.ts` (viewport 375×812) ; `e2e/agents.spec.ts` suit le nouveau lien.

## Tasks & Acceptance

- [x] Page révision et route, avec états.
- [x] Redirection `suite` sûre, aller-retour par la connexion.
- [x] Lien MCP vers la page révision, tests mis à jour.
- [x] `npm run dev:lan`.
- [x] Passe mobile 375 px sur éditeur, historique et page révision.
- [x] e2e mobile : lien → aperçu → téléchargement du PDF (événement download, nom de fichier) ; contexte sans cookie → connexion → retour sur la révision.
- Acceptation : verify du ticket.

## Implementation Notes

- Exécuté par Codex ; imports remis en escalier.
- Trois tests corrigés à la relecture : attendre l’URL du CV créé avant d’en lire l’identifiant ; le lien agent ouvre désormais la page révision (vérifier « Ce qui a changé ») ; à 375 px le bouton Historique de l’éditeur est masqué (`hide-s`), le test ouvre l’historique par son URL.
- Écart relevé pour la story 3 : sur téléphone, l’éditeur n’offre pas d’accès à l’historique.

## Plan Change Log

## Review Triage Log

- Revue Codex (`review --base aedb8b0 --scope branch`) : aucun constat. `npm run check` vert (66 unitaires, 31 e2e).

## Design Notes

Écran d’après le parcours téléphone de la maquette (`vTel`) : barre haute (retour, titre, puce `rN`), aperçu sur fond `--sf`, bouton « Voir le texte extrait », carte « Ce qui a changé ». La fenêtre d’export existante sert de feuille de téléchargement.

## Verification

`npm run typecheck && npm run lint && npm run test && npm run e2e`.
