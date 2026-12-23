# E07 : plan du lot 2

Spec : [design.md](design.md). Aucun commit sans l'accord d'Alexandre. Données fictives, pas de tiret cadratin ni demi-cadratin.

- [x] **1. Socle.** `packages/cv/src/schema/links.ts` (`cvLinkSchema`, `linkHref`, `shortAddress`, `linkText`, `linkIssue`, `linkWarnings`), champ `links` dans `schema/document.ts`. Tests : `links.test.ts`.
- [x] **2. Rendu et éditeur.** `render/index.ts` (option `links`), `CvPreview.tsx`, `LinksField` dans l'éditeur (en-tête et éléments), i18n fr et en, comparaison des révisions. Tests : `render.test.ts`, e2e éditeur.
- [x] **3. Opérations.** `packages/cv/src/schema/operations.ts` (`cvOperationsSchema`, `applyCvOperations`), `domain/revisions.ts` accepte `operations` à la place de `document`, outil `edit_cv`. Tests : `operations.test.ts`, `server.test.ts`.
- [x] **4. Relecture du PDF.** `render/pages.ts` (`renderPdfPages`), outil `review_pdf`, dépendance `@napi-rs/canvas` déclarée. Tests : `pdf.real.test.ts`, `server.test.ts`.
- [x] **5. Skill et docs.** `SKILL.md`, `instructions.ts`, `docs/todo.md`, CHANGELOG, `fonctionnement.md`, `guide-test.md`, `http/e07-retours-premier-test.http`.
- [x] **6. Recette.** Un agent déroule une offre fictive de bout en bout sur un serveur local jetable, puis `npm run check`.
