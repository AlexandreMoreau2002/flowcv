# Passe 3 · Les agents (E03)

## L’idée en une phrase

Claude Code ou Codex, sur ton Mac, peuvent lire et retoucher tes CV dans flowcv, avec une clé que tu leur donnes et que tu peux leur reprendre à tout moment.

## Comme si tu avais 8 ans

flowcv est une maison où sont rangés tes CV. Jusqu’ici, seule toi avais la clé (ta session dans le navigateur).

- Sur la page **Compte**, tu fabriques une **clé d’agent** (le jeton). On ne te la montre **qu’une fois** : tu la copies dans Claude Code ou Codex.
- La maison garde seulement l’**empreinte** de la clé, pas la clé elle-même. Même quelqu’un qui fouille la base ne peut pas la refaire.
- L’agent frappe à une porte spéciale, `/mcp`, en montrant sa clé. S’il n’en a pas, ou si tu l’as **révoquée**, la porte reste fermée (401).
- Une fois entré, l’agent n’a que les outils de la boîte : lire, créer, retoucher, exporter. Il ne voit **que tes CV**, jamais ceux de Louis.
- Chaque retouche de l’agent est une **nouvelle page** dans le cahier d’historique, signée « Claude Code » ou « Codex », avec une phrase qui dit ce qui a changé. Rien n’est effacé.
- L’agent te rend un **lien** : il ouvre l’historique sur sa page, surlignée.

## Les flux

### Créer et révoquer une clé

```
 Page Compte                     Serveur (8787)                    Base SQLite
 ───────────                     ──────────────                    ───────────
 « Créer un accès »
   choix : Claude Code ─────►  POST /api/agent-tokens
                                 jeton = fcv_ + 32 octets aléatoires
                                 empreinte = sha256(jeton) ───────► agent_tokens
   ◄──── jeton (une seule fois) + commande prête à copier
 « Révoquer » ────────────►  POST /api/agent-tokens/:id/revoke ──► revokedAt = maintenant
```

### Un agent lit et retouche

```
 Claude Code / Codex                 /mcp                        Domaine (mêmes règles que l’éditeur)
 ───────────────────                 ────                        ────────────────────────────────────
 Authorization: Bearer fcv_… ───►  empreinte connue et non révoquée ?
                                     non ──► 401, aucun outil
                                     oui ──► compte de Camille, client « Claude Code »
 list_cvs / get_cv ───────────────────────────────────────────► listCvs / getCv (ses CV seulement)
 save_revision {cvId, baseRevisionId, document, label} ───────► saveRevision
                                                                  · base périmée → conflit, rien écrit
                                                                  · document hors schéma → refus
                                                                  · sinon révision n+1, auteur agent,
                                                                    via = client du jeton
 ◄── { revision, links.revision = …/cv/<id>/historique?revision=<rid> }
 export_pdf ──────────────────────────────────────────────────► exportRevision ──► links.pdf
```

Une erreur métier (CV introuvable, conflit, document invalide) revient comme un résultat d’outil en erreur, lisible par l’agent ; jamais une 500.

### Le skill de candidature

```
 Capture d’un CV ──► create_cv ──► get_cv ──► save_revision « CV de base depuis la capture »
 Offre ──► list_cvs + get_cv (CV de base = sources)
        ──► chaque exigence : preuve trouvée ?
              oui → mise en avant (ex. Docker)
              non → liste « à confirmer » (ex. Kubernetes), jamais écrite dans le CV
        ──► create_variant (offre liée) ──► save_revision ──► lien de la révision
```

## Les outils MCP

| Outil | Ce qu’il fait |
|---|---|
| `list_cvs` | Liste tes CV : id, titre, type, révision courante, lien éditeur. |
| `get_cv` | Lit un CV : document, révision courante, offre liée, lien. |
| `create_cv` | Crée un CV vide, titré. |
| `create_variant` | Copie un CV et lie une offre. |
| `save_revision` | Enregistre une révision signée par l’agent. |
| `export_pdf` | Fige une révision en PDF et renvoie son lien. |

## Ce qui reste hors du dépôt

Aucun jeton n’est écrit dans le dépôt ni dans le seed : on les crée à la main sur la page Compte. La base ne garde que leur empreinte. Le serveur n’appelle jamais de LLM : c’est l’agent, sur ton Mac, qui réfléchit.

## Fichiers impactés

| Fichier | Rôle |
|---|---|
| `apps/server/src/db/schema.ts`, `apps/server/drizzle/0003_*.sql` | Table `agent_tokens`. |
| `apps/server/src/domain/agentTokens.ts` | Créer, lister, révoquer, authentifier un jeton. |
| `apps/server/src/mcp/server.ts` | Porte `/mcp` : vérifie le jeton, expose les six outils. |
| `apps/server/src/http/app.ts`, `config.ts` | Routes `/api/agent-tokens`, montage de `/mcp`, `FLOWCV_WEB_URL` pour les liens. |
| `apps/web/src/features/account/` | Page Compte, carte « Accès des agents ». |
| `apps/web/src/features/history/HistoryPage.tsx` | Surligne la révision de `?revision=<id>`. |
| `.agents/skills/flowcv-candidature/SKILL.md` | Skill de candidature branché sur le MCP. |
| `e2e/agents.spec.ts`, `apps/server/src/mcp/server.test.ts`, `apps/server/src/domain/agentTokens.test.ts` | Tests. |
| `docs/e03-agents/exemples/offre-kubernetes.md` | Exemple fictif pour vérifier le skill. |
