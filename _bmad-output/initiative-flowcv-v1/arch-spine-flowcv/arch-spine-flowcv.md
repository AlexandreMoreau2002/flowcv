---
title: "flowcv · Architecture de la V1"
template: arch-spine
version: 1.0.0
status: final
created: "2026-12-09"
updated: "2026-12-09"
sources:
  - docs/PRD.md
  - docs/DESIGN.md
  - maquette/index.html
  - AGENTS.md
  - .agents/skills/flowcv-candidature/SKILL.md
---

# flowcv · Architecture de la V1

## Table of Contents

- [Contexte](#context-and-inherited-invariants) · [Paradigme et frontières](#design-paradigm-and-boundaries) · [IA](#ai-and-probabilistic-boundaries) · [Décisions AD-1 à AD-12](#invariants-and-decisions) · [Conventions](#consistency-conventions) · [Stack](#stack) · [Socle et exploitation](#structural-seed-and-operations) · [Contrats](#contract-index) · [Passes](#capability-map) · [Reporté](#explicitly-deferred-decisions) · [Questions](#open-questions)

## Context and inherited invariants
- Produit : [PRD](../../../docs/PRD.md), besoins F1 à F10 et leurs critères de recette.
- Référence d’écrans et d’interactions : [maquette](../../../maquette/index.html). Design system : [DESIGN.md](../../../docs/DESIGN.md).
- Contraintes du dépôt ([AGENTS.md](../../../AGENTS.md)) : pas de secret, de CV réel ni de source personnelle dans le dépôt ; données fictives dans les maquettes et les tests.
- Livraison en quatre passes : 1 · socle et architecture, 2 · cœur (configurateur, aperçu A4, PDF serveur, sauvegarde et révisions), 3 · connectivité agents (API, MCP, skill de candidature), 4 · finitions.
- V1 entièrement locale. Le déploiement sur le serveur d’Alexandre et l’accès depuis les sessions cloud (F8, Mac éteint) viennent après.
- Greenfield : aucun code existant.

## Design paradigm and boundaries
Monolithe modulaire en TypeScript, dans un seul dépôt. Trois paquets :

- **`packages/cv`** — le cœur pur, sans entrée-sortie : schéma du document CV, validation, rendu HTML/CSS d’une page A4, diff entre deux documents.
- **`apps/server`** — un seul processus Node : API HTTP, opérations métier, base SQLite, génération PDF, et en passe 3 le serveur MCP.
- **`apps/web`** — l’éditeur (SPA React) : bibliothèque, configurateur, aperçu A4, historique, téléchargement, compte.

```mermaid
flowchart LR
    web["apps/web · éditeur React"] -->|HTTP JSON| api["Routes HTTP"]
    agent["Claude Code · Codex"] -->|MCP| mcp["Outils MCP"]
    api --> dom["Opérations métier"]
    mcp --> dom
    dom --> db[("SQLite")]
    dom --> pdf["Export PDF · Chromium"]
    pdf --> files[("data/exports")]
    web --> cv["packages/cv · schéma et rendu"]
    dom --> cv
    pdf --> cv
```

Les flèches vont toujours vers `packages/cv`, qui ne dépend de rien. Les routes HTTP et les outils MCP sont deux façades minces sur les mêmes opérations métier.

Propriété des entités : `apps/server` est le seul à écrire en base et sur disque. L’éditeur et les agents passent par l’API ou le MCP.


## AI and probabilistic boundaries
Le serveur n’appelle aucun modèle. Le raisonnement (lecture de l’offre, rapprochement, reformulation) a lieu dans la session de l’agent, hors de flowcv.

- Le serveur reste déterministe : il valide chaque document reçu contre le schéma et refuse un document invalide avec une erreur lisible par l’agent.
- Toute écriture d’un agent crée une révision marquée « agent ». Elle ne modifie jamais une révision existante. Alexandre peut donc toujours revenir en arrière.
- Les outils exposés aux agents ne couvrent que les CV, candidatures, révisions et exports d’Alexandre. Aucun outil n’envoie de message ni ne supprime de CV de base.
- La provenance des faits (F3) est fournie par l’agent et stockée avec la candidature. Son format est décidé dans l’épopée 3.


## Invariants and decisions
### AD-1 — TypeScript de bout en bout, un seul dépôt `[ADOPTED]`
- **Binds:** all
- **Prevents:** deux définitions du CV qui divergent entre l’éditeur, l’API, le PDF et le MCP.
- **Rule:** Le code de flowcv est en TypeScript strict, dans un espace de travail npm (workspaces) à trois paquets (`packages/cv`, `apps/server`, `apps/web`).
- **Why:** choix d’Alexandre ; un seul écosystème pour Codex.

### AD-2 — Un schéma de document unique
- **Binds:** all
- **Prevents:** un champ ajouté dans l’éditeur et ignoré par le PDF ou le MCP.
- **Rule:** Le document CV (en-tête, sections, éléments, réglages de mise en page) est défini une seule fois en Zod dans `packages/cv`. Il porte un `schemaVersion`. Chaque écriture côté serveur valide le document contre ce schéma.

### AD-3 — Un seul moteur de rendu pour l’aperçu et le PDF
- **Binds:** E02, E03
- **Prevents:** un aperçu qui ne correspond pas au fichier téléchargé (F4, F6).
- **Rule:** `packages/cv` produit le HTML et le CSS d’une page A4 à partir d’un document. L’éditeur l’affiche dans une iframe à l’échelle. Le serveur imprime ce même HTML en PDF avec Chromium (Playwright).
- **Why:** texte sélectionnable, polices embarquées, ordre de lecture identique au DOM.

### AD-4 — Révisions immuables
- **Binds:** E02, E03
- **Prevents:** perdre le contenu exact d’une candidature envoyée (F5).
- **Rule:** Une sauvegarde crée une nouvelle révision et ne modifie jamais une révision existante. Le CV pointe vers sa révision courante. Restaurer une révision copie son contenu dans une nouvelle révision.

### AD-5 — Détection des modifications concurrentes
- **Binds:** E02, E03
- **Prevents:** un agent et l’éditeur qui s’écrasent sans le savoir (F4).
- **Rule:** Chaque sauvegarde envoie l’identifiant de la révision dont elle part. IF cette révision n’est plus la révision courante, THEN le serveur refuse la sauvegarde avec un conflit (409) et renvoie la révision courante.

### AD-6 — Sauvegarde idempotente
- **Binds:** E02, E03
- **Prevents:** deux révisions identiques après une coupure et une reprise (F5).
- **Rule:** Une sauvegarde peut porter une clé d’idempotence. WHEN le serveur reçoit une clé déjà vue pour ce CV, the server shall renvoyer la révision déjà créée.

### AD-7 — PDF figé par révision
- **Binds:** E02
- **Prevents:** un PDF retéléchargé différent de celui envoyé, après une évolution du modèle (F5).
- **Rule:** Le premier export d’une révision écrit le fichier PDF dans `data/exports` et enregistre son empreinte SHA-256. Les téléchargements suivants servent ce fichier, sans le régénérer.

### AD-8 — Les mêmes opérations métier pour l’éditeur et les agents
- **Binds:** E02, E03
- **Prevents:** une règle (propriété, conflit, validation) appliquée dans l’API mais oubliée dans le MCP.
- **Rule:** Les règles métier vivent dans `apps/server/src/domain`. Les routes HTTP et les outils MCP appellent ces fonctions et ne contiennent aucune règle.

### AD-9 — Chaque donnée a un propriétaire
- **Binds:** all
- **Prevents:** un second compte qui ouvre les CV d’Alexandre par leur URL (F9).
- **Rule:** Chaque ligne porte un `ownerId`. Chaque opération métier reçoit l’utilisateur courant et filtre sur `ownerId`. IF la ressource appartient à un autre utilisateur, THEN le serveur répond 404.

### AD-10 — Auteur de chaque révision
- **Binds:** E02, E03
- **Prevents:** un historique qui ne distingue pas Alexandre de l’agent.
- **Rule:** Chaque révision enregistre `author` (`user` ou `agent`), `via` (« Éditeur web », « Claude Code », « Codex ») et un libellé court.

### AD-11 — Données locales hors du dépôt
- **Binds:** all
- **Prevents:** un CV réel ou un secret committé.
- **Rule:** La base SQLite et les PDF vivent dans `data/` (ignoré par git), chemin réglable par variable d’environnement. Les données de démonstration et de test sont fictives.


### AD-12 — Connexion réelle dès E01 `[ADOPTED]`
- **Binds:** all
- **Prevents:** une isolation entre comptes (F9) ajoutée tard et jamais testée sur les vraies routes.
- **Rule:** L’éditeur s’authentifie par email et mot de passe. Le serveur hache le mot de passe avec `scrypt` (`node:crypto`) et ouvre une session en base, portée par un cookie `HttpOnly`, `SameSite=Lax`. Chaque route, sauf l’inscription et la connexion, exige une session.
- **Why:** choix d’Alexandre ; la séparation entre comptes se teste dès la première passe.

## Consistency conventions
| Concern | Convention |
|---|---|
| Langue | Code, noms et commits techniques en anglais. Textes de l’interface en français. Documentation en français. |
| Imports | Groupés et classés en escalier, du plus court au plus long. |
| Fichiers | `kebab-case.ts`, composants React en `PascalCase.tsx`. |
| Identifiants | UUID (`crypto.randomUUID()`), en texte. |
| Dates | ISO 8601 en UTC en base et dans l’API. Affichage localisé en français dans l’éditeur. |
| Erreurs API | `{ "error": { "code": "CONFLICT", "message": "…" } }`, avec le statut HTTP correspondant. |
| Validation | Zod aux frontières (API, MCP). Les types sont dérivés des schémas, jamais écrits deux fois. |
| Écritures | Uniquement par les opérations métier de `apps/server/src/domain` (AD-8). |
| Authentification | Session en base et cookie `HttpOnly` pour l’éditeur (AD-12). Jeton porteur révocable pour les agents (E03). |
| Configuration | Variables d’environnement lues à un seul endroit (`apps/server/src/config.ts`), modèle dans `.env.example`. |
| Tests | Vitest pour `packages/cv` et les opérations métier. Playwright pour les parcours de recette. |
| Interface | Tokens et règles de [DESIGN.md](../../../docs/DESIGN.md). |


## Stack
Versions relevées sur npm et nodejs.org le 9 décembre 2026.

| Name | Version |
|---|---|
| Node.js (LTS « Lithium ») | 26.15 |
| npm (workspaces) | fourni avec Node 26 |
| TypeScript | 7.0 |
| React | 19.3 |
| Vite | 8.4 |
| React Router | 8.5 |
| TanStack Query | 5.108 |
| Hono · `@hono/node-server` | 5.0 · 2.1 |
| Zod | 4.6 |
| Drizzle ORM · drizzle-kit | 0.45 · 0.31 |
| better-sqlite3 | 13.2 |
| Playwright (Chromium pour le PDF et les tests) | 1.65 |
| `@modelcontextprotocol/sdk` | 1.32 |
| Vitest | 5.1 |

Node 22.13 est installé sur le Mac : passer en 26 LTS via nvm, avec un `.nvmrc`.


## Structural seed and operations
- **Environnement** : uniquement local en V1. `npm run dev` lance le serveur et Vite (avec un proxy vers l’API). `npm run build && npm run start` sert l’éditeur compilé depuis le serveur, sur un seul port.
- **Données** : `data/flowcv.sqlite` et `data/exports/`. La sauvegarde consiste à copier `data/`. Migrations Drizzle versionnées dans `apps/server/drizzle/`.
- **Coûts** : aucun service payant.
- **Vérification avant chaque passe** : typecheck, tests Vitest, et le parcours Playwright de la passe au vert. Ensuite, test manuel d’Alexandre.

```text
flowcv/
├── apps/
│   ├── server/   src/{domain,http,mcp,pdf,db}  drizzle/
│   └── web/      src/{routes,features,components}
├── packages/
│   └── cv/       src/{schema,render,diff}
├── data/         (ignoré par git)
├── docs/
└── maquette/
```

```mermaid
erDiagram
    USER ||--o{ CV : possede
    CV ||--o{ REVISION : historise
    CV |o--o| CV : "derive de"
    CV ||--o| APPLICATION : "cible"
    REVISION ||--o| EXPORT : "produit"
    USER ||--o{ AGENT_TOKEN : autorise
    USER ||--o{ SESSION : ouvre
```

`CV` est le CV de base ou une variante. `APPLICATION` porte l’offre (F2) et le rapprochement. `EXPORT` est le PDF figé d’une révision.


## Contract index
| Contract | Status | Owning epic | Canonical path |
|---|---|---|---|
| Schéma du document CV | À créer | E01 | `packages/cv/src/schema` |
| API HTTP de l’éditeur | À créer | E02 | `apps/server/src/http` |
| Outils MCP | À créer | E03 | `apps/server/src/mcp` |


## Capability map
| Passe | Contenu | Emplacement | Décisions |
|---|---|---|---|
| E01 · Socle | Espace de travail, schéma CV, base et migrations, squelette serveur et éditeur, inscription, connexion, déconnexion et isolation des comptes, données fictives, CI locale | tous | AD-1, AD-2, AD-9, AD-11, AD-12 |
| E02 · Cœur | Bibliothèque (F10), configurateur et aperçu A4 (F4), révisions et historique (F5), export PDF et texte extrait (F6, F7), offre (F2) | `packages/cv`, `apps/server`, `apps/web` | AD-3 à AD-8, AD-10 |
| E03 · Agents | Jetons agent, serveur MCP, skill de candidature, provenance (F1, F3) | `apps/server/src/mcp`, `.agents/skills` | AD-5, AD-6, AD-8, AD-10 |
| E04 · Finitions | Profil et récupération d’accès (F9), comparaison visuelle, mobile, accessibilité, recette de bout en bout | tous | AD-9 |


## Explicitly deferred decisions
- **Déploiement, domaine, HTTPS et accès depuis les sessions cloud (F8)** — après E04, quand le serveur est choisi. En E03, Claude Code et Codex tournent sur le Mac et se branchent au MCP en localhost avec un jeton.
- **Format de la provenance et du rapprochement (F3)** — E03.
- **Modèles de mise en page supplémentaires et deux colonnes** — E02 pour le modèle initial ; la suite après le premier essai, comme le prévoit le PRD.
- **Lecture des sources (LinkedIn, Malt, GitHub, notes)** — E03 ; synchronisation directe reportée après le premier essai.
- **Code Mode** — après E03, en exploration.
- **Envoi d’emails de récupération d’accès** — E04. En local, le lien de réinitialisation s’affiche dans les logs du serveur.


## Open questions
- TypeScript 7 et les outils (Vite, Vitest, Drizzle, typescript-eslint) fonctionnent-ils ensemble ? — vérifié en E01. Repli : TypeScript 6 pour le typecheck.
- L’interface doit-elle signaler qu’un PDF figé peut différer de l’aperçu après une évolution du modèle (AD-7) ? — Alexandre, en E02.

