---
title: 'Alexandre crée son compte et ouvre sa bibliothèque'
type: feature
ticket: '1'
created: '2026-12-09'
status: done
baseline_revision: '9dd82968ffe5e7d011c3592056439d33f66c0d4d'
route: full
route_source: auto
risk: medium
review: quick
review_source: brief
lenses_ran: [codex-review]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-flowcv-v1/arch-spine-flowcv/arch-spine-flowcv.md
  - docs/DESIGN.md
  - maquette/index.html
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-01, E01-REQ-02, E01-REQ-03, E01-REQ-04, E01-REQ-05, E01-REQ-06, E01-REQ-07, E01-REQ-08, E01-REQ-09, E01-REQ-10, E01-REQ-11, E01-REQ-12, E01-REQ-13, E01-REQ-14, E01-REQ-15, E01-REQ-20, E01-REQ-21, E01-REQ-22, E01-REQ-23, E01-REQ-24, E01-REQ-25 · INV-3, INV-5, INV-6

**Problem:** Le dépôt ne contient que du cadrage : aucun code, aucun parcours de connexion sur lequel les passes suivantes puissent s’appuyer.

**Approach:** Monter le monorepo npm à trois paquets, le schéma CV en Zod, un serveur Hono avec comptes et sessions en SQLite, et un éditeur React qui couvre connexion, inscription, déconnexion et bibliothèque vide, avec loader, squelettes, erreurs et états vides. Le tout vérifié par `npm run check`.

## Boundaries & Constraints

**Always:** INV-3 — tout document CV écrit par le serveur passe par le schéma de `packages/cv`. INV-5 — aucune donnée réelle ni secret dans le dépôt ; `data/` et `.env` ignorés. INV-6 — chaque vue qui charge a son chargement, son erreur et, pour une liste, son état vide. Stack et versions de l’architecture, npm workspaces, Node 26 (`.nvmrc`), imports en escalier, code en anglais et interface en français, erreurs API `{ error: { code, message } }`, UUID texte, dates ISO UTC, config lue dans `apps/server/src/config.ts` seulement. Mot de passe accepté dès 5 caractères ; l’indicateur de robustesse n’empêche jamais l’envoi.

**Never:** Seed et données de démonstration, `GET /api/cvs/:id`, cartes de CV remplies et page « CV introuvable » (story 1.2). Création, édition, révisions, PDF (epic-coeur). Profil, changement de mot de passe, récupération d’accès (epic-finitions). Pas de spinner, pas de bibliothèque d’authentification tierce, pas de JWT.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-03 | Document de la maquette | `BASE` de la maquette, données fictives, `schemaVersion: 1` | Accepté, type inféré | — |
| E01-REQ-04 | Document sans `sections` | objet sans `sections` | Refusé | Liste de chemins en erreur contenant `sections` |
| E01-REQ-05/06 | Inscription valide | e-mail neuf, mot de passe ≥ 5 | 201, utilisateur, cookie `HttpOnly; SameSite=Lax` | — |
| E01-REQ-07 | E-mail déjà pris | même e-mail (casse ignorée) | 409 `CONFLICT` | Message en français |
| E01-REQ-08 | Mot de passe court | 4 caractères, puis 5 | 400 `VALIDATION`, puis 201 | — |
| E01-REQ-09/10 | Connexion | bon mot de passe ; mauvais ; e-mail inconnu | 200 + cookie ; 401 `UNAUTHORIZED` | Même message pour les deux 401 |
| E01-REQ-12 | Déconnexion | cookie valide puis rejeu | 204 ; rejeu de l’ancien cookie → 401 | Session supprimée en base |
| E01-REQ-14 | API sans session | `GET /api/me`, `GET /api/cvs` sans cookie ou cookie expiré | 401 `UNAUTHORIZED` | — |
| E01-REQ-21/22 | API lente d’1 s | démarrage puis bibliothèque | Loader général, puis squelettes de cartes | Seuil 300 ms, durée min 400 ms |
| E01-REQ-23 | Serveur injoignable | `/api/me` en échec réseau | Erreur de page « Le serveur ne répond pas », bouton Réessayer | Réessayer relance la requête |
| E01-REQ-24/25 | Mauvais mot de passe, double clic | formulaire de connexion | Bandeau `role="alert"`, e-mail conservé ; une seule requête | Bouton désactivé pendant l’envoi |

</frozen-after-approval>

## Code Map

Greenfield : aucun code existant. À reprendre, pas à réinventer :

- `maquette/index.html` -- tokens CSS (`:root`, `light-dark()`), classes `.btn`, `.in`, `.f`, `.card`, `.login`, `.lpic`, `.lform`, `.top`, `.empty`, `.sheets`, `.choices` ; `vLogin()` l. 355, `vLib()` vide l. 360, `shell()` l. 354 ; objet `LAY` l. 243 et `BASE` l. 244 pour la forme du schéma ; icônes `P` l. 239 ; polices Google l. 8-10.
- `docs/DESIGN.md` -- tokens d’états (`--err`, `--errs`, `--skel`), règles 300/400 ms, loader général, squelette de carte, erreur de page, erreur de formulaire, indicateur de robustesse (calcul exact).
- `_bmad-output/initiative-flowcv-v1/arch-spine-flowcv/arch-spine-flowcv.md` -- versions (Stack), arborescence, AD-2, AD-9, AD-11, AD-12, conventions.
- `.gitignore` -- existe déjà : y garder `data/`, `.env`, ajouter `node_modules/`, `dist/`, `test-results/`, `playwright-report/`.

## Tasks & Acceptance

**Execution:**
- [ ] `package.json`, `.nvmrc`, `tsconfig.base.json`, `.oxlintrc.json`, `.env.example`, `.gitignore` -- workspaces `packages/*` et `apps/*` ; scripts `dev` (concurrently serveur + Vite), `check` (`typecheck && lint && test && e2e`), `typecheck` (`tsc -b`), `lint`, `test` (Vitest), `e2e` (Playwright), `seed` réservé à 1.2 -- socle E01-REQ-01/02.
- [ ] `packages/cv/src/schema/*.ts` + tests -- `cvDocumentSchema` Zod (`schemaVersion: 1`, `header`, `layout`, `sections[].items[]` d’après la maquette), `parseCvDocument()` qui renvoie `{ ok, data } | { ok: false, issues: { path, message }[] }`, fixture fictive -- E01-REQ-03/04, INV-3.
- [ ] `apps/server/src/{config.ts,db/,domain/auth.ts,http/}` + `drizzle/` -- tables `users`, `sessions`, `cvs` (`ownerId`, `title`, `kind`, `document` JSON) ; hachage `scrypt` + `timingSafeEqual` ; sessions 30 jours, cookie `flowcv_session` ; routes `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/me`, `GET /api/cvs` (filtré par `ownerId`) ; middleware de session sur tout `/api` sauf signup et login ; gestionnaire d’erreurs au format commun -- E01-REQ-05 à 10, 12, 14.
- [ ] `apps/server/src/**/*.test.ts` -- Vitest sur une base SQLite temporaire avec `app.request()` : toutes les lignes serveur de la matrice.
- [ ] `apps/web/src/{routes,features/auth,features/library,components}` -- React Router (`/connexion`, `/inscription`, `/bibliotheque`, `/` → bibliothèque), TanStack Query, garde de session, `AppLoader`, `PageError`, `SkeletonCard`, `PasswordStrength`, `useDelayedVisible(300, 400)`, en-tête avec déconnexion, styles de la maquette -- E01-REQ-11, 13, 15, 20 à 25.
- [ ] `e2e/*.spec.ts`, `playwright.config.ts` -- serveur et Vite lancés par Playwright sur un répertoire de données temporaire ; parcours inscription → rechargement → déconnexion → reconnexion ; toutes les lignes éditeur de la matrice (routes interceptées pour lenteur et panne) -- E01-REQ-05/06, 11, 13, 15, 20 à 25.
- [ ] `README.md` -- démarrage en trois commandes (nvm, install, dev).

**Acceptance Criteria:**
- E01-REQ-01: WHEN le développeur lance `npm run dev` après `npm install`, l’espace de travail shall servir l’éditeur par Vite avec un proxy `/api` vers le serveur.
- E01-REQ-02: WHEN le développeur lance `npm run check`, l’espace de travail shall exécuter typecheck, lint, Vitest et Playwright et sortir avec le code 0.
- E01-REQ-11: WHILE la session est valide, l’éditeur shall afficher la bibliothèque après un rechargement.
- E01-REQ-13: IF un visiteur sans session ouvre `/bibliotheque`, THEN l’éditeur shall afficher l’écran de connexion.
- E01-REQ-15: WHEN un compte neuf ouvre la bibliothèque, l’éditeur shall afficher « Commence par ton CV de base ».
- E01-REQ-20: WHILE l’utilisateur saisit « abcde » puis une longue phrase variée, l’éditeur shall afficher faible puis fort, avec « Créer mon compte » actif.
- INV-5: WHEN `npm run dev` et `npm run check` ont tourné, `git status` shall ne montrer ni `data/` ni `.env`.

## Implementation Notes

- Implémentation déléguée à Codex en deux passes, relue et corrigée par Claude. Le bac à sable Codex n’a ni réseau (pas de `npm install`) ni droit d’écoute sur un port (Playwright impossible) : installation des dépendances et lancement de Playwright faits côté Claude.
- Versions alignées sur npm au 2026-12-09 ; `react-router-dom` remplacé par `react-router` 8 (le paquet `-dom` s’arrête en 7).
- TypeScript 7 + oxlint retenus, aucun repli vers TypeScript 6 nécessaire.
- Corrections de relecture : seuil de 300 ms réellement respecté (rien n’est rendu avant), délai de l’AppLoader plus appliqué deux fois, nouvel essai automatique à 30 s ajouté à la page d’erreur, cookie posé et effacé par les helpers Hono, imports en escalier, lignes reformatées.
- Playwright tourne sur le build servi par `vite preview` (le démarrage à froid de `vite` dev rendait le premier test instable) et sur un dossier de données temporaire supprimé à la fin.

## Plan Change Log

## Review Triage Log

- `/codex:review` (base 9dd8296) — [P1] « l’URL d’attente de Playwright renvoie 401 » : rejeté. Playwright considère 2xx, 3xx et 400 à 403 comme disponibles ; la suite e2e démarre et passe (8/8, trois fois de suite).

## Design Notes

- **TypeScript 7 et lint.** Le paquet `typescript@7.0.2` n’expose plus d’API JavaScript (pas de `main`) et `typescript-eslint` exige `typescript < 6.1`. On garde TypeScript 7 pour `tsc -b` et on lint avec **oxlint** (règles TypeScript, React, hooks), qui ne dépend pas de `typescript`. Repli si `tsc` 7 casse : TypeScript 6 + ESLint/typescript-eslint, noté dans les Notes de la story.
- **Table `cvs` dès 1.1.** La liste vide doit venir d’une vraie requête filtrée (squelettes, erreur, état vide). La table reste minimale ; epic-coeur ajoute les révisions par migration.
- **Délais d’affichage.** Un seul hook `useDelayedVisible(pending, 300, 400)` sert au loader général et aux squelettes.
- **Erreur réseau ou 401.** Le client API distingue `NetworkError` (erreur de page) et `ApiError` avec code (401 → connexion, autre → message du formulaire).
- **Hono 5.** API récente : vérifier les signatures dans `node_modules/hono` plutôt que de mémoire (cookies via `hono/cookie`).

## Verification

**Commands:**
- `npm run typecheck` -- expected: code 0
- `npm run lint` -- expected: code 0, aucun avertissement bloquant
- `npm test` -- expected: tests `packages/cv` et `apps/server` verts
- `npm run e2e` -- expected: parcours Playwright verts
- `npm run check` -- expected: code 0
- `git status --porcelain` -- expected: ni `data/` ni `.env`

**Manual checks (if no CLI):**
- `npm run dev`, s’inscrire, recharger, se déconnecter, se reconnecter : la bibliothèque vide s’affiche à chaque fois.
