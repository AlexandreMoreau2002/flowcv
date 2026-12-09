---
title: 'Alexandre gère ses CV et leurs offres depuis la bibliothèque'
type: feature
ticket: '1'
created: '2026-12-09'
status: built
baseline_revision: '95ef0005385a266c55ebbf16279db1cb386326f2'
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

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** F10, F2 · INV-1, INV-3

**Problem:** la bibliothèque ne sait que lister et ouvrir ; on ne peut ni créer, ni dupliquer, ni renommer, ni supprimer un CV, et aucune offre n’est rattachée à une variante.

**Approach:** poser le modèle de données de toute l’épopée (CV → révisions, CV → offre), puis exposer créer, dupliquer avec offre collée, renommer et supprimer comme opérations métier, routes HTTP minces et actions de la bibliothèque (boutons d’icône et modales de la maquette).

## Boundaries & Constraints

**Always:** INV-1 — toute opération filtre sur `ownerId`, une ressource d’un autre compte répond 404 comme un id inconnu. INV-3 — chaque document écrit (CV vide, copie) passe par `parseCvDocument`. Créer ou dupliquer crée la révision 1 (AD-4, AD-10 : `author: user`, `via: Bibliothèque`). La variante copie le document de la révision courante de la source, puis vit seule.

**Never:** sauvegarde depuis l’éditeur, conflit et idempotence (2.2) ; PDF et table d’exports (2.3) ; historique, comparaison, restauration (2.4) ; écriture par agent (epic-agents).

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected | Error |
|----|----------|---------------|----------|-------|
| F10 | Créer un CV vide | bibliothèque vide puis non vide | 1er CV `base` « CV de base », suivants `variant` « Nouveau CV » ; révision 1 ; ouverture du CV | — |
| F10 | Dupliquer | CV source + titre | nouvelle variante, `sourceCvId` = source, révision 1 = copie du document, label « Dupliqué depuis « titre » » | titre vide → 400 |
| F2 | Dupliquer avec offre | texte collé (+ entreprise, poste, lien facultatifs) | offre enregistrée sur la variante ; deux offres au même intitulé chez deux entreprises = deux variantes, deux historiques | texte vide avec autres champs remplis → 400 |
| F10 | Renommer | titre non vide | titre changé, document intact | vide → 400 |
| F10 | Supprimer une variante | confirmation | variante, révisions et offre supprimées ; base et autres variantes intactes | — |
| F10 | Supprimer la base | des variantes en dérivent | refus 409 `CONFLICT`, modale « Garder le CV de base » | — |
| INV-1 | Autre compte | dupliquer / renommer / supprimer l’id d’un CV de A | 404 `NOT_FOUND`, rien n’est modifié | — |

</frozen-after-approval>

## Code Map

- `apps/server/src/db/schema.ts` — ajouter `revisions`, `applications` ; `cvs` perd `document`, gagne `sourceCvId`, `currentRevisionId`, `updatedAt`.
- `apps/server/drizzle/` — migration générée puis complétée à la main : copie `cvs.document` → `revisions` (n° 1) avant de supprimer la colonne (les bases locales d’Alexandre ont des CV).
- `apps/server/src/domain/cvs.ts` — `listCvs`, `getCv` lisent la révision courante ; nouvelles `createCv`, `duplicateCv`, `renameCv`, `deleteCv`. Pas de logique dans les routes (AD-8).
- `apps/server/src/http/app.ts` — `POST /api/cvs`, `POST /api/cvs/:id/duplicate`, `PATCH /api/cvs/:id`, `DELETE /api/cvs/:id` ; Zod à la frontière.
- `apps/server/src/seed/seed.ts` — écrire CV + révision 1 (+ offre pour la variante de Camille).
- `packages/cv/src/schema/` — `createBlankDocument()` (mise en page de `fixture.ts`, aucune section).
- `apps/web/src/features/library/` — `CvCard` (méta `r<n> · Alexandre · date`, ligne offre, boutons Dupliquer, Renommer, Supprimer), `LibraryPage` (« Nouveau CV »), `EmptyLibrary` (« Créer un CV vide » branché).
- `apps/web/src/components/` — `Modal` (`.ov`/`.mod` de la maquette, Échap, focus), `Toast` (succès et erreur, DESIGN.md).
- `apps/web/src/features/cv/CvPage.tsx` — afficher l’offre liée en lecture seule.
- `e2e/library.spec.ts` — parcours de vérification du ticket.

## Tasks & Acceptance

**Execution:**
- [x] Schéma, migration avec reprise des données, `createBlankDocument` — base du reste.
- [x] Domaine + routes + Vitest (matrice entière, dont INV-1 et la base protégée).
- [x] Seed à jour.
- [x] Modal, Toast, actions de la bibliothèque, offre sur la page CV.
- [x] Playwright `e2e/library.spec.ts`.

**Acceptance Criteria:**
- F10, F2 : WHEN Alexandre duplique le CV de base en deux variantes pour deux offres au même intitulé puis supprime l’une après confirmation, the system shall garder intacts le CV de base et l’autre variante, avec son offre.
- INV-6 : WHEN une action échoue, the system shall afficher un toast d’erreur sans casser la vue.

## Implementation Notes

- Serveur délégué à Codex (schéma, migration 0001 avec copie de `cvs.document` en révision 1, domaine, routes, seed, Vitest) ; interface web et e2e écrits en parallèle.
- Relecture : la protection du CV de base ne comptait que les variantes dupliquées (`sourceCvId`) ; un « Nouveau CV » vierge y échappait. Corrigé : la base est protégée tant qu’une variante existe, côté serveur et côté bibliothèque.
- Relecture : supprimer une variante dont une autre a été dupliquée échouait sur la clé étrangère (`source_cv_id` sans `ON DELETE` dans la migration SQLite). Corrigé : le lien des copies est remis à `null` dans la même transaction. Deux tests ajoutés.
- Vérifié : typecheck, lint, 24 tests Vitest, 4 tests Playwright `e2e/library.spec.ts`.

## Plan Change Log

## Review Triage Log

| Lens | Finding | Verdict | Route |
|------|---------|---------|-------|
| codex-review (base 95ef000, branche) | Aucune régression identifiée | — | — |

## Design Notes

- Décisions prises sans Alexandre (à confirmer au test manuel) : l’offre se colle dans la modale de duplication (pas encore d’onglet Offre, qui viendra avec l’éditeur en 2.2) ; un bouton d’icône « Renommer » s’ajoute aux cartes (absent de la maquette, reporté dans la planche et DESIGN.md).
- Le titre proposé pour une variante est « Poste · Entreprise » quand l’offre les donne, sinon « Copie de <titre> ».
- `DELETE` supprime en cascade révisions et offre ; les fichiers PDF seront gérés en 2.3.

## Verification

**Commands:**
- `npm run typecheck && npm run test` -- expected: vert
- `npx playwright test e2e/library.spec.ts` -- expected: vert
- `npm run check` -- expected: vert (serveur de dev arrêté)
