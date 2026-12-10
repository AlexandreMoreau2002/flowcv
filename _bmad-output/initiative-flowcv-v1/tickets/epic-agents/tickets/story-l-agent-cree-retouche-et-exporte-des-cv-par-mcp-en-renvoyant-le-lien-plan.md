---
title: 'L’agent crée, retouche et exporte des CV par MCP en renvoyant le lien'
type: feature
ticket: '2'
created: '2026-12-10'
status: built
baseline_revision: 'ed0a80e62dfe712641964b26baa443c2dcb3b9fe'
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
  - _bmad-output/initiative-flowcv-v1/tickets/epic-agents/tickets/story-un-agent-local-lit-la-bibliotheque-par-mcp-avec-un-jeton-rev-plan.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** F4 · INV-1, INV-2, INV-3 · AD-8, AD-10

**Problem:** Le serveur MCP de la story 3.1 ne sait que lire : un agent ne peut ni créer un CV, ni le retoucher, ni l’exporter, et Alexandre ne peut pas ouvrir ce que l’agent a fait.

**Approach:** Ajouter des outils MCP d’écriture qui appellent les mêmes opérations métier que l’éditeur web. Chaque révision écrite par un agent est signée `author: 'agent'`, `via` = client du jeton, avec un libellé fourni par l’agent. Chaque outil renvoie le lien qui ouvre la révision produite dans l’historique (et, pour l’export, le lien du PDF).

## Boundaries & Constraints

**Always:**
- INV-1 : un jeton n’écrit que dans les CV de son propriétaire ; un CV d’un autre compte est introuvable.
- INV-2 : chaque sauvegarde crée une révision nouvelle ; aucune révision existante n’est modifiée. Base périmée → conflit, rien n’est écrit.
- INV-3 : un document hors schéma `packages/cv` est refusé, sans écriture.
- AD-8 : aucune règle dans `apps/server/src/mcp` ; les outils appellent `createCv`, `renameCv`, `duplicateCv`, `saveRevisionWithStatus`, `exportRevision`.
- AD-10 : `via` vient du client enregistré sur le jeton (« Claude Code » ou « Codex »), jamais d’une entrée de l’agent.
- Les erreurs métier (`VALIDATION`, `NOT_FOUND`, `CONFLICT`) deviennent des résultats d’outil `isError: true` avec le message français et, pour un conflit, l’id de la révision courante ; jamais une 500.

**Never:**
- Suppression de CV, restauration ou renommage hors création par MCP (non demandés).
- Mise à jour du skill de candidature (story 3.3).
- Appel d’un LLM par le serveur.
- Envoi du PDF en binaire dans la réponse MCP : on renvoie un lien.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| F4 | Créer un CV | `create_cv { title }` | CV créé et titré, révision 1, liens éditeur et révision | No error expected |
| F4 | Créer une variante avec offre | `create_variant { sourceCvId, title, application }` | Variante copiée du CV source, offre liée, liens | No error expected |
| F4 | Retoucher un CV | `save_revision { cvId, baseRevisionId, document, label }` | Nouvelle révision, auteur agent, via « Claude Code », libellé donné ; lien `…/cv/<id>/historique?revision=<rid>` | No error expected |
| F4 | Exporter | `export_pdf { cvId, revisionId? }` (défaut : révision courante) | PDF créé ou réutilisé ; lien du PDF et lien de la révision | No error expected |
| INV-2 | Base périmée | `baseRevisionId` qui n’est plus la courante | Aucune révision créée | `isError`, message de conflit + id de la révision courante |
| INV-3 | Document invalide | `document` hors schéma | Aucune révision créée | `isError`, message de validation |
| INV-1 | CV d’un autre compte | Écriture ou export sur un CV de Louis avec le jeton de Camille | Rien n’est écrit | `isError`, « Ce CV est introuvable » |
| AD-10 | Signature | Jeton Codex | Révision `via: 'Codex'` | No error expected |

</frozen-after-approval>

## Code Map

- `apps/server/src/mcp/server.ts` -- serveur de la story 3.1 : y ajouter les outils ; passer l’accès authentifié (`authenticateAgentToken(...).access.client`) à `createServer` ; factoriser la conversion `DomainError` → résultat `isError`.
- `apps/server/src/domain/cvs.ts` -- `createCv(db, user)` (titre par défaut), `renameCv`, `duplicateCv(db, user, sourceId, { title, application })`, `getCv`.
- `apps/server/src/domain/revisions.ts` -- `saveRevisionWithStatus(db, user, cvId, { baseRevisionId, document, idempotencyKey?, author, via, label })` ; conflit = `DomainError('CONFLICT', …, { cv })`.
- `apps/server/src/domain/exports.ts` -- `exportRevision(db, user, cvId, revisionId, deps)` (async) ; `createApp` construit `exportDependencies` : les passer à `createMcpHandler`.
- `apps/server/src/http/app.ts` l. 155-175 -- routes équivalentes de l’éditeur : forme des entrées Zod (`duplicateInput`, `revisionInput`) à reprendre ; route PDF `/api/cvs/:id/revisions/:revisionId/pdf`.
- `apps/web/vite.config.ts` -- `/api` est proxifié sur 5173 : le lien PDF `${webUrl}/api/…/pdf` marche avec la session du navigateur.
- `apps/web/src/features/history/HistoryPage.tsx` -- liste des révisions ; `authorName` affiche déjà l’agent. Y lire `?revision=<id>` pour mettre la révision en évidence.
- `apps/server/src/mcp/server.test.ts`, `e2e/agents.spec.ts` -- tests de la story 3.1 à étendre.

## Tasks & Acceptance

**Execution:**
- [x] `apps/server/src/mcp/server.ts` + `apps/server/src/http/app.ts` -- outils `create_cv`, `create_variant`, `save_revision` (avec `idempotencyKey` optionnel), `export_pdf` ; descriptions d’outil en français claires pour l’agent (ce que fait l’outil, qu’il faut relire `get_cv` pour obtenir `baseRevisionId`) ; sorties texte JSON avec `cv` résumé, `revision { id, number }`, `links { editor, revision, pdf? }` -- surface d’écriture mince.
- [x] `apps/server/src/mcp/server.test.ts` -- une preuve par ligne de la matrice, dont « aucune révision créée » vérifié par `listRevisions` -- preuves des invariants.
- [x] `apps/web/src/features/history/HistoryPage.tsx` + `styles.css` -- avec `?revision=<id>`, la ligne de cette révision est mise en évidence (classe et `aria-current="true"`) et défile dans la vue ; id inconnu → page normale -- le lien renvoyé ouvre la révision.
- [x] `e2e/agents.spec.ts` -- créer un accès, `save_revision` qui déplace une section, ouvrir le lien renvoyé : la révision est mise en évidence avec « Claude Code » comme auteur et le libellé donné -- vérification du ticket.

**Acceptance Criteria:**
- WHEN un agent sauvegarde une révision, the system shall afficher cette révision dans l’historique avec le client du jeton comme auteur et le libellé fourni.
- WHEN Alexandre ouvre le lien renvoyé par un outil d’écriture, the system shall afficher l’historique du CV avec cette révision mise en évidence.
- IF une écriture MCP échoue pour une raison métier, THEN the system shall renvoyer un résultat d’outil en erreur lisible, sans 500.

## Implementation Notes

- Codex a implémenté le plan (8 min). Claude a lancé Playwright hors bac à sable et corrigé trois points :
  - `HistoryPage.tsx` : le `useEffect` de défilement était placé après les retours anticipés (ordre des hooks rompu, page Historique blanche) ; déplacé avant.
  - `playwright.config.ts` : `FLOWCV_WEB_URL` aligné sur l’origine des tests (`127.0.0.1`), sinon le lien renvoyé ouvrait une autre origine sans cookie de session.
  - `e2e/agents.spec.ts` : retour à `/compte` avant de révoquer.
- Le test e2e retouche le nom plutôt que l’ordre des sections ; la vérification « déplacer une section » est faite à la main avec Claude Code (guide).

## Plan Change Log

## Review Triage Log

**Passe 1 (codex-review, base ed0a80e)** — high 0 · medium 0 · low 0 · false 0 · maybe-false 0. Aucun défaut signalé ; suite e2e complète verte (26).

## Design Notes

Sortie type de `save_revision` (bloc `text`, JSON indenté) :

```json
{
  "cv": { "id": "…", "title": "CV de base", "kind": "base" },
  "revision": { "id": "…", "number": 4, "author": "agent", "via": "Claude Code", "label": "Expériences avant la formation" },
  "links": { "editor": "http://localhost:5173/cv/…", "revision": "http://localhost:5173/cv/…/historique?revision=…" }
}
```

`export_pdf` ajoute `links.pdf = ${webUrl}/api/cvs/<id>/revisions/<rid>/pdf`. Conflit : `isError`, texte = message métier + `Révision courante : <id> (n° <number>)`.

## Verification

**Commands:**
- `npm run test -w apps/server -- mcp` -- expected: tous verts
- `npm run typecheck && npm run lint` -- expected: verts
- `npx playwright test e2e/agents.spec.ts e2e/history.spec.ts` -- expected: verts (lancé par Claude, hors bac à sable)

**Manual checks (if no CLI):**
- Depuis Claude Code branché sur flowcv, demander de déplacer une section : la révision apparaît dans l’historique avec « Claude Code » comme auteur, et le lien renvoyé l’ouvre mise en évidence.
