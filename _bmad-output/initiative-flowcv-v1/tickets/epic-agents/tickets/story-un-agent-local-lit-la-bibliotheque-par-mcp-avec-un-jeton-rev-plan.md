---
title: 'Un agent local lit la bibliothèque par MCP avec un jeton révocable'
type: feature
ticket: '1'
created: '2026-12-10'
status: built
baseline_revision: 'a744cd5d5b8bf7272ae0f2d8cf914335985ef6b7'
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

**Traces:** E03 · INV-1, INV-5, INV-6 · AD-8, AD-9, AD-10

**Problem:** Claude Code et Codex, sur le Mac, n’ont aucun moyen de lire les CV d’Alexandre : il n’existe ni jeton agent ni serveur MCP.

**Approach:** Alexandre crée un accès agent sur une page Compte ; le serveur lui montre une seule fois un jeton porteur, qu’il colle dans Claude Code. Un point MCP en HTTP (`/mcp`, transport Streamable HTTP sans état) expose deux outils de lecture, `list_cvs` et `get_cv`, qui appellent les opérations métier existantes. Un jeton révoqué ou inconnu reçoit 401.

## Boundaries & Constraints

**Always:**
- INV-1 : un jeton ne lit que les CV de son propriétaire ; un CV d’un autre compte est introuvable (même erreur qu’un id inconnu).
- INV-5 : aucun jeton dans le dépôt ni dans les données de démonstration ; seule l’empreinte SHA-256 du jeton est stockée.
- INV-6 : la liste des accès a un état de chargement, d’erreur et vide.
- AD-8 : les outils MCP et les routes appellent `apps/server/src/domain` et ne contiennent aucune règle.
- Chaque accès porte un client, « Claude Code » ou « Codex » (valeurs `via` d’AD-10), réutilisé en story 3.2 pour signer les révisions.

**Never:**
- Outils d’écriture ou d’export MCP (story 3.2) ; mise à jour du skill de candidature (story 3.3).
- Reste de la page Compte (profil, mot de passe, sources autorisées : E04).
- Jeton en clair en base, dans les logs ou dans une URL ; jeton relisible après sa création.
- Session cookie acceptée sur `/mcp`, ou jeton agent accepté sur `/api/*`.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E03 | Créer un accès | Session, client « Claude Code » | 201, jeton `fcv_…` renvoyé une fois, ligne listée sans le jeton | No error expected |
| E03 | Lister les CV | `POST /mcp` `tools/call list_cvs`, jeton valide | Les CV du propriétaire : id, titre, type, révision courante, date, lien éditeur | No error expected |
| E03 | Lire un CV | `get_cv { cvId }`, jeton valide | Document, révision courante (id, numéro), offre liée, lien | No error expected |
| E03 | Jeton révoqué | Jeton révoqué depuis la page Compte | 401, aucun outil exécuté | Corps JSON `{ error }` |
| E03 | Sans jeton ou jeton inconnu | En-tête absent ou faux | 401 | Corps JSON `{ error }` |
| INV-1 | CV d’un autre compte | `get_cv` sur l’id d’un CV de Louis avec le jeton de Camille | Résultat d’outil en erreur « Ce CV est introuvable » | `isError: true`, rien d’autre ne fuit |
| INV-1 | Révoquer l’accès d’un autre | `POST /api/agent-tokens/:id/revoke` d’un autre compte | 404 | Message habituel |

</frozen-after-approval>

## Code Map

- `apps/server/src/db/schema.ts` -- ajouter la table `agentTokens` (id, ownerId → users cascade, client, tokenHash unique, createdAt, lastUsedAt, revokedAt) et l’exporter dans `schema`.
- `apps/server/drizzle/` -- migration `0003_*` générée par `npx drizzle-kit generate` (config `apps/server/drizzle.config.ts`) ; ne pas modifier les migrations 0000–0002.
- `apps/server/src/domain/auth.ts` -- `AuthUser`, `getSessionUser` : modèle de résolution d’utilisateur à suivre ; ne pas changer.
- `apps/server/src/domain/errors.ts` -- `DomainError` (`VALIDATION`, `UNAUTHORIZED`, `NOT_FOUND`, `CONFLICT`) à réutiliser.
- `apps/server/src/domain/cvs.ts` -- `listCvs`, `getCv` : opérations appelées telles quelles par les outils MCP.
- `apps/server/src/http/app.ts` -- garde de session sur `/api/*` (l. 94), table `errorStatuses`, `createApp(database, options)` : ajouter les routes `/api/agent-tokens` et monter `/mcp` hors de la garde de session.
- `apps/server/src/config.ts` -- ajouter `webUrl` (`FLOWCV_WEB_URL`, défaut `http://localhost:5173`) pour construire les liens.
- `node_modules/@modelcontextprotocol/sdk` -- installé (1.32.2, dépendance de `apps/server`) : `McpServer` (`server/mcp.js`) et `WebStandardStreamableHTTPServerTransport` (`server/webStandardStreamableHttp.js`), qui prend une `Request` et renvoie une `Response`.
- `apps/web/src/routes/App.tsx` -- ajouter `/compte` sous `RequireSession`.
- `apps/web/src/components/Shell.tsx` -- en-tête commun : y ajouter le lien « Compte ».
- `apps/web/src/components/Modal.tsx`, `Toast.tsx`, `PageError.tsx`, `SkeletonCard.tsx`, `lib/api.ts` -- briques réutilisées pour la page Compte.
- `maquette/index.html` l. 418-420 -- carte « Accès des agents » de la page Compte : forme de référence.

## Tasks & Acceptance

**Execution:**
- [x] `apps/server/src/db/schema.ts` + `apps/server/drizzle/0003_*` -- table `agent_tokens` et migration -- stockage des accès.
- [x] `apps/server/src/domain/agentTokens.ts` -- `createAgentToken(db, user, client)` → `{ token, access }` ; `listAgentTokens(db, user)` ; `revokeAgentToken(db, user, id)` (404 hors propriétaire, idempotent) ; `authenticateAgentToken(db, bearer)` → `{ user, access }` ou `UNAUTHORIZED`, met à jour `lastUsedAt` -- règles des jetons dans le domaine (AD-8).
- [x] `apps/server/src/mcp/server.ts` -- `createMcpHandler(db)` : lit `Authorization: Bearer`, authentifie, crée un `McpServer` par requête avec `list_cvs` et `get_cv` (entrées Zod, sorties texte JSON), transport sans état ; 401 JSON avant tout traitement MCP -- façade MCP mince.
- [x] `apps/server/src/http/app.ts` + `config.ts` -- `GET/POST /api/agent-tokens`, `POST /api/agent-tokens/:id/revoke` ; `app.all('/mcp', …)` ; `webUrl` -- câblage.
- [x] `apps/server/src/mcp/server.test.ts` + `apps/server/src/domain/agentTokens.test.ts` -- chaque ligne de la matrice, via `app.request('/mcp')` en JSON-RPC (`initialize`, `tools/list`, `tools/call`) -- preuve des règles.
- [x] `apps/web/src/features/account/AccountPage.tsx` + `AgentAccess.tsx` + `App.tsx` + `Shell.tsx` + `styles.css` -- page « Compte », carte « Accès des agents » : liste (client, créé le, dernière utilisation ou « Jamais utilisé », « Accès révoqué »), « Créer un accès » (fenêtre : choix Claude Code ou Codex), puis fenêtre « Copie ton jeton maintenant » avec le jeton, la commande `claude mcp add` prête à copier et « Il ne sera plus affiché » ; « Révoquer » avec confirmation -- interface.
- [x] `e2e/agents.spec.ts` -- créer un accès, appeler `/mcp` avec le jeton (`list_cvs` répond), révoquer, l’appel suivant reçoit 401 -- vérification du ticket de bout en bout.

**Acceptance Criteria:**
- WHEN Alexandre crée un accès, the system shall afficher le jeton une seule fois et ne plus jamais le renvoyer par l’API.
- WHEN un accès est révoqué, the system shall refuser en 401 l’appel MCP suivant fait avec son jeton.
- WHILE la liste des accès charge, échoue ou est vide, the system shall afficher l’état correspondant (INV-6).
- The system shall stocker uniquement l’empreinte SHA-256 du jeton (INV-5).

## Implementation Notes

- Codex a implémenté le plan (11 min) ; Playwright lancé hors bac à sable par Claude. Le test e2e ciblait « Accès révoqué » ambigu (ligne et toast) : localisateur resserré sur la ligne.
- Imports remis en escalier dans 8 fichiers.
- Docs de Codex déplacées vers `docs/e03-agents/` et `http/e03-agents.http`, livrables de la passe 3.

## Plan Change Log

## Review Triage Log

**Passe 1 (codex-review, base a744cd5)** — high 0 · medium 1 · low 0 · false 0 · maybe-false 0

| Verdict | Route | Constat | Preuve / action |
|---|---|---|---|
| medium | patch | `AgentAccess.tsx:77` : la commande affichée reste `claude mcp add` même pour un accès Codex. | Confirmé à la lecture. Commande selon le client : `codex mcp add flowcv --url … --bearer-token-env-var FLOWCV_TOKEN` précédée de l’export du jeton, plus une consigne dans la fenêtre. Typecheck, lint et e2e verts. |

## Design Notes

Jeton : `fcv_` + 32 octets aléatoires en base64url ; recherche par `sha256(token)` (pas de sel : le jeton est déjà aléatoire et long).

Commande affichée après création, prête à copier :

```
claude mcp add --transport http flowcv http://localhost:8787/mcp --header "Authorization: Bearer fcv_…"
```

L’adresse du MCP vient de l’origine du serveur (`http://localhost:8787`), pas du proxy Vite. Les sorties d’outil sont un bloc `text` contenant du JSON indenté, lisible par l’agent. `get_cv` renvoie un lien `${webUrl}/cv/<id>`.

## Verification

**Commands:**
- `npm run test -w apps/server -- agentTokens mcp` -- expected: tous verts
- `npx playwright test e2e/agents.spec.ts` -- expected: vert
- `npm run check` (serveur de dev arrêté) -- expected: vert

**Manual checks (if no CLI):**
- Lancer `claude mcp add …` avec un jeton créé sur `/compte`, demander « liste mes CV flowcv » : la liste s’affiche ; révoquer, redemander : échec 401.
