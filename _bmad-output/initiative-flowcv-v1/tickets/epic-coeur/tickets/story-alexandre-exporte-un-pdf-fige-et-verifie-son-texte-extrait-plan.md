---
title: 'Alexandre exporte un PDF figé et vérifie son texte extrait'
type: feature
ticket: '3'
created: '2026-12-09'
status: built
baseline_revision: 'efb0b50'
route: full
route_source: auto
risk: high
review: quick
review_source: pinned
lenses_ran: [codex-review]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-flowcv-v1/arch-spine-flowcv/arch-spine-flowcv.md
  - docs/DESIGN.md
  - maquette/index.html
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** F6, F7 (ordinateur) · INV-1, INV-4 · AD-3, AD-7, AD-8

**Problem:** l’aperçu est un composant React propre à l’interface : rien ne garantit que le PDF lui ressemble, aucun PDF n’existe, et rien ne montre l’ordre de lecture qu’un ATS verra.

**Approach:** `packages/cv` produit le HTML et le CSS d’une feuille à partir d’un document. L’éditeur l’affiche dans une iframe à l’échelle ; le serveur imprime ce même HTML en PDF avec Chromium (Playwright), avec les mêmes polices embarquées. Le premier export d’une révision écrit `data/exports/<revision>.pdf` et son SHA-256 ; les téléchargements suivants servent ce fichier. Le texte du PDF est extrait (pdf.js) et montré avant le téléchargement, avec le nombre de pages.

## Boundaries & Constraints

**Always:** AD-3 — un seul gabarit (`renderCvSheet`) pour l’aperçu, les vignettes et le PDF. AD-7 / INV-4 — un PDF exporté n’est jamais régénéré, même si le gabarit change. INV-1 — 404 sur la révision ou le PDF d’un autre compte. Polices servies depuis le dépôt (aucun appel réseau au rendu PDF).

**Never:** lien privé partageable et parcours téléphone (epic-agents) ; historique et comparaison (2.4) ; export d’un brouillon non enregistré.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected | Error |
|----|----------|---------------|----------|-------|
| F6 | Premier export | révision n jamais exportée | PDF écrit, SHA-256, taille, pages et texte extrait enregistrés | — |
| AD-7 | Réexport | révision n déjà exportée, puis retouche (n+1) | le PDF de n se retélécharge à l’identique (même SHA-256) | — |
| F6 | Ordre de lecture | CV à une colonne | le texte extrait suit : nom, titre, coordonnées, puis chaque rubrique, intitulé, dates, texte | — |
| F6 | Débordement | CV trop long | l’aperçu et la fenêtre d’export montrent « Déborde sur 2 pages » | — |
| F6 | Brouillon | modifications non enregistrées | la fenêtre prévient que le PDF ne les contient pas, propose « Enregistrer d’abord » | — |
| INV-1 | Autre compte | export ou PDF d’une révision d’un CV de A | 404 | — |

</frozen-after-approval>

## Code Map

- `packages/cv/src/render/` (nouveau) — `renderCvSheet(document)` (balisage de la feuille, texte échappé), `cvSheetCss`, `renderCvHtml(document, { fontCss })` (document HTML complet, `@page` au format), `exportFileName(cv, revision)`.
- `apps/web/src/components/CvPreview.tsx` — iframe dont le corps reçoit `renderCvSheet` à chaque changement (pas de rechargement) ; `CvSheet.tsx` supprimé.
- `apps/server/src/render/` (nouveau) — `fonts.ts` (CSS `@font-face` en base64 depuis `@fontsource/*`), `pdf.ts` (un Chromium partagé, `page.setContent` → `page.pdf`), `extract.ts` (texte et pages via `pdfjs-dist`).
- `apps/server/src/domain/exports.ts` (nouveau) — `exportRevision(db, user, cvId, revisionId, deps)` : propriété, réutilisation de l’export existant, écriture et empreinte.
- `apps/server/src/db/schema.ts` — table `exports` (revisionId unique, path, sha256, size, pageCount, text, createdAt), migration 0002.
- Routes : `GET /api/render/fonts.css` (public, mis en cache), `POST /api/cvs/:id/revisions/:revisionId/export`, `GET /api/cvs/:id/revisions/:revisionId/pdf`.
- Web : bouton « PDF » de l’en-tête, fenêtre « Télécharger le PDF », bascule « Texte extrait » de l’aperçu.

## Tasks & Acceptance

**Execution:**
- [x] Gabarit partagé dans `packages/cv` + tests (échappement, ordre).
- [x] Polices, Chromium, extraction, domaine `exportRevision`, table, routes, Vitest (matrice).
- [x] Aperçu en iframe, vignettes, fenêtre d’export, texte extrait.
- [x] Playwright `e2e/export.spec.ts`.

**Acceptance Criteria:**
- AD-7 : WHEN Alexandre exporte une révision, retouche, réexporte, the system shall servir le premier PDF avec le même SHA-256.
- F6 : WHEN le CV déborde, the system shall afficher l’alerte de seconde page dans l’aperçu et dans la fenêtre d’export.

## Implementation Notes

- `packages/cv/src/render` (Codex) : `renderCvSheet`, `cvSheetCss`, `renderCvHtml`, `extractCvText`, `exportFileName`. Tout texte est échappé ; police, couleur et valeurs de style sont filtrées par liste blanche avant d’entrer dans l’attribut `style` (le HTML est imprimé par Chromium côté serveur).
- Serveur (Codex, revu) : `render/fonts.ts` (polices @fontsource en base64), `render/pdf.ts` (Chromium partagé), `render/extract.ts` (pdf.js), table `exports` (migration 0002), `domain/exports.ts`. Corrections après relecture : les PDF s’écrivent dans `config.dataDir` (et non `./data` du dossier courant) ; deux premiers exports simultanés ne se heurtent plus à la contrainte d’unicité : chaque export écrit son propre fichier, le premier enregistré gagne, le perdant supprime le sien.
- Web : `CvPreview` injecte le HTML du gabarit partagé ; la feuille garde un minimum d’une page et le cadre porte la hauteur des N pages, ce qui permet au compteur de redescendre (finding de la revue 2.2). Bouton « PDF », fenêtre « Télécharger le PDF » (nom du fichier, révision, alerte des modifications non enregistrées avec « Enregistrer d’abord », puce de pages du PDF figé, texte extrait du PDF, empreinte), bascule « Texte extrait » de l’aperçu.
- Nom du fichier sans nom de personne quand l’en-tête est vide : `CV_base_r1.pdf`.
- Vérifié : 40 Vitest (dont 2 avec Chromium réel, lancés hors bac à sable Codex), 23 Playwright, captures relues.

## Plan Change Log

- AD-3 : l’aperçu n’utilise pas d’iframe. Il injecte le même HTML et la même feuille de style (`renderCvSheet` + `cvSheetCss`) dans la page, ce qui garde un seul gabarit tout en conservant les sélecteurs des tests et l’accessibilité de l’aperçu. Les polices de l’aperçu viennent de Google Fonts (mêmes familles), celles du PDF sont embarquées ; `/api/render/fonts.css` reste disponible.
- Test Chromium réel : 50 éléments au lieu de 90 pour obtenir exactement 2 pages.

## Review Triage Log

Revue Codex `--base efb0b50 --scope branch` :
- [P1] Chromium non provisionné sur une installation propre → **patch** : script `npm run setup:chromium`, étape ajoutée au README ; un lancement raté n’est plus mis en cache (l’export suivant retente).
- [P2] Les fichiers PDF restent sur disque après la suppression d’un CV → **patch** : `deleteCv` lit les chemins avant la suppression et efface les fichiers après la transaction ; test Vitest ajouté, avec un test de la course entre deux premiers exports.

## Design Notes

- Nom du fichier : `CV_<Nom>_<base|entreprise ou titre>_r<n>.pdf`, en ASCII.
- Le texte extrait de l’aperçu (bascule) vient du gabarit, celui de la fenêtre vient du PDF figé.
- Question ouverte AD-7 (PDF ancien après évolution du modèle) : la fenêtre indique « Le même fichier reste disponible même si le modèle évolue », sans alerte supplémentaire.

## Verification

**Commands:**
- `npm run typecheck && npm run test` -- expected: vert
- `npx playwright test e2e/export.spec.ts` -- expected: vert
- `npm run check` -- expected: vert
