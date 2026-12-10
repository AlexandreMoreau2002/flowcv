---
title: 'Alexandre retouche un CV avec l’aperçu A4 et chaque sauvegarde devient une révision'
type: feature
ticket: '2'
created: '2026-12-09'
status: built
baseline_revision: '23f97e0'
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

**Traces:** F4, F5 · INV-1, INV-2, INV-3 · AD-4, AD-5, AD-6, AD-10

**Problem:** la page d’un CV est en lecture seule : aucune retouche, aucune révision n’est possible, et rien ne protège d’une écriture concurrente ou d’une sauvegarde rejouée.

**Approach:** remplacer la page CV par l’éditeur de la maquette (panneau à onglets Contenu, Mise en page, Offre ; aperçu A4 à droite). Une opération métier `saveRevision` crée la révision n+1 à partir d’une base déclarée ; elle refuse une base périmée (409 avec la révision courante) et rend la révision déjà créée pour une clé d’idempotence connue.

## Boundaries & Constraints

**Always:** INV-2 — une sauvegarde ajoute une révision, n’en modifie jamais une. INV-3 — le document est validé par `parseCvDocument`, refus 400 lisible sinon. INV-1 — filtre `ownerId`, 404 sinon. AD-10 — révision de l’éditeur : `author: user`, `via: Éditeur web`. L’aperçu se met à jour à chaque frappe, sans sauvegarder.

**Never:** export PDF, gabarit partagé et texte extrait (2.3) ; historique, comparaison, restauration (2.4) ; écriture par agent (epic-agents) ; sauvegarde automatique.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected | Error |
|----|----------|---------------|----------|-------|
| F4 | Retouche | modifier une date, déplacer une section | l’aperçu suit aussitôt ; « Modifications non enregistrées » | — |
| F5 | Sauvegarde | base = révision courante n | révision n+1, CV pointe dessus, révision n intacte | — |
| AD-5 | Conflit | base = n alors que la courante est n+1 (autre onglet) | 409 `CONFLICT` + CV courant ; bandeau « Une autre session a enregistré la révision n+1… » avec « Recharger » et « Enregistrer quand même » | aucune révision créée |
| AD-6 | Reprise | même clé d’idempotence rejouée | la même révision est renvoyée, une seule existe | — |
| INV-3 | Document invalide | champ hors schéma | 400 `VALIDATION`, rien n’est créé | message lisible |
| F2 | Lier une offre | variante sans offre, texte collé | offre enregistrée, onglet « Offre » la montre | texte vide → 400 |
| INV-1 | Autre compte | sauvegarde sur l’id d’un CV de A | 404 | — |

</frozen-after-approval>

## Code Map

- `apps/server/src/domain/revisions.ts` (nouveau) — `saveRevision(db, user, cvId, { baseRevisionId, document, idempotencyKey?, author, via, label })`, réutilisable par le MCP (AD-8).
- `apps/server/src/domain/cvs.ts` — `setApplication` ; `getCv` inchangé.
- `apps/server/src/http/app.ts` — `POST /api/cvs/:id/revisions`, `PUT /api/cvs/:id/application` ; le 409 renvoie aussi `cv` dans le corps d’erreur.
- `apps/web/src/features/editor/` (nouveau) — `EditorPage`, `ContentPanel`, `LayoutPanel`, `OfferPanel`, `useDraft` (brouillon local, dirty, clé d’idempotence réutilisée sur une erreur réseau).
- `apps/web/src/features/cv/CvPage.tsx` — devient l’entrée de l’éditeur (chargement, 404, erreur).
- Maquette : `vEditor`, `pContent`, `pLayout`, `pOffer`, `save()` (bandeau de conflit) ; DESIGN.md : squelette « Panneau de l’éditeur », toast d’erreur.
- `e2e/editor.spec.ts` — vérification du ticket, deux onglets via deux pages du même contexte.

## Tasks & Acceptance

**Execution:**
- [x] Domaine `saveRevision`, `setApplication`, routes, Vitest (matrice).
- [x] Éditeur : en-tête d’édition, onglets, panneaux, aperçu en direct, bandeau de conflit, toasts.
- [x] Squelette du panneau de l’éditeur, alerte avant de quitter avec des modifications.
- [x] Playwright `e2e/editor.spec.ts`.

**Acceptance Criteria:**
- F4 : WHEN Alexandre modifie une date et déplace une section puis enregistre, the system shall afficher l’aperçu à jour et la révision n+1 dans l’en-tête.
- AD-5 : WHEN deux onglets partent de la même révision et enregistrent l’un après l’autre, the system shall montrer au second le bandeau de conflit sans rien écraser.

## Implementation Notes

- Serveur (Codex) : `domain/revisions.ts` — `saveRevision` en transaction ; la clé d’idempotence est vérifiée avant la base (une reprise après coupure renvoie la révision déjà créée, 200) ; base périmée → `DomainError('CONFLICT', …, { cv })`, le corps du 409 porte le CV courant. `setApplication` en upsert dans `domain/cvs.ts`. Routes `POST /api/cvs/:id/revisions` (via « Éditeur web ») et `PUT /api/cvs/:id/application`. 9 scénarios Vitest.
- Web : `EditorPage` garde la révision enregistrée et le brouillon ; « Enregistrer » n’est actif qu’avec des modifications ; la clé d’idempotence est réutilisée tant que le brouillon et sa base ne changent pas. Le conflit affiche une bande « Recharger » / « Enregistrer quand même » (cette dernière repart de la révision courante renvoyée par le 409).
- Aperçu : `CvPreview` remonte le nombre de pages ; la puce « Déborde sur N pages » s’affiche au-dessus de la feuille.
- Les curseurs « Taille du nom » et « Taille des titres » sont des écarts par rapport au texte, affichés « +N pt » comme dans la maquette.
- Vérifié : typecheck, lint, 33 Vitest, 20 Playwright ; capture de l’éditeur relue.

## Plan Change Log

- `e2e/library.spec.ts` : l’offre d’une variante se lit désormais dans l’onglet « Offre » de l’éditeur (région « Offre liée »).

## Review Triage Log

Codex review (`--base ff3464b --scope branch`) :

- [P2] Le nombre de pages ne redescend pas : la feuille reçoit `minHeight = pages × hauteur`, donc `scrollHeight` reste à deux pages après raccourcissement. — **patch** : mesurer le contenu sans le minimum courant (corrigé avec la réécriture de `CvPreview` de la story 3).
- [P2] Polices proposées non chargées dans le navigateur. — **rejeté** : `apps/web/index.html` charge Inter, Josefin Sans, Lora et Source Sans 3 depuis Google Fonts. La story 3 sert en plus les mêmes polices embarquées (`/api/render/fonts.css`) pour l’aperçu et le PDF.

## Design Notes

- Clé d’idempotence : générée au premier clic sur « Enregistrer » pour un brouillon donné, réutilisée tant que ce brouillon n’a pas changé ; nouvelle clé après succès ou modification.
- Un enregistrement identique à la révision courante est évité côté éditeur (bouton désactivé sans modification).
- « Enregistrer quand même » renvoie le brouillon avec la révision courante pour base : la révision de l’autre session reste dans l’historique.
- Les boutons « Historique » et « PDF » de l’en-tête arrivent avec 2.3 et 2.4.

## Verification

**Commands:**
- `npm run typecheck && npm run test` -- expected: vert
- `npx playwright test e2e/editor.spec.ts` -- expected: vert
- `npm run check` -- expected: vert
