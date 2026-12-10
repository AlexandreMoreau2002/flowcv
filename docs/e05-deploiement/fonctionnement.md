# Passe 5 · Déploiement

flowcv tourne sur le VPS OVH partagé, piloté par Dokploy, à l’adresse **https://flowcv.51.178.37.35.nip.io**. Le téléphone, l’app Claude, l’app Codex et leurs environnements cloud y accèdent tous par cette même adresse.

## L’idée en une image

Imagine un immeuble avec un seul guichet à l’entrée. Le guichet (nginx) distribue lui-même les pages de l’app. Les demandes de données (`/api/…`) et celles des agents (`/mcp`) partent vers le bureau du fond (le serveur Node), qui range tout dans un classeur (SQLite) et imprime les PDF avec Chromium.

```
téléphone / navigateur / agent
            │  HTTPS (Traefik, certificat Let's Encrypt)
            ▼
   ┌──────────────────┐      /api/*  et  /mcp      ┌───────────────────────────┐
   │ web  (nginx)     │ ─────────────────────────▶ │ server (Node 26 + tsx)    │
   │ app React (dist) │                            │ Hono · MCP · Chromium PDF │
   └──────────────────┘                            └─────────────┬─────────────┘
                                                                 ▼
                                                 volume flowcv-data : flowcv.sqlite + PDF
```

## Mettre en ligne une nouvelle version

```
Mac : scripts/deploy-prod.sh
  1. refuse de partir si apps/, packages/ ou deploy/ ont des modifications non commitées
  2. construit l’app web (Vite) sur le Mac
  3. archive : sources du serveur (git archive HEAD) + web-dist + Dockerfiles
  4. scp vers le VPS → /etc/dokploy/releases/flowcv/
  5. API Dokploy : compose.update (deploy/docker-compose.prod.yml) puis compose.deploy
VPS : build des deux images (~3 min pour le serveur : npm ci + Chromium), redémarrage
```

Suivre le build : `ssh vps-ovh-projets 'ls -t /etc/dokploy/logs/compose-program-redundant-alarm-eg8nnx/ | head -1'`.

## Réglages

| Variable | Valeur en prod | Où |
|---|---|---|
| `FLOWCV_WEB_URL` | `https://flowcv.51.178.37.35.nip.io` | compose |
| `FLOWCV_MCP_URL` | `https://flowcv.51.178.37.35.nip.io/mcp` | compose |
| `FLOWCV_HOST` | `0.0.0.0` (le serveur écoute dans le conteneur) | Dockerfile.server |
| `FLOWCV_DATA_DIR` | `/data` (volume) | Dockerfile.server |

Le cookie de session porte l’attribut `Secure` dès que `FLOWCV_WEB_URL` commence par `https://`.

## Limites connues

- **Sauvegarde** : depuis le 2026-12-10, le backup nocturne du VPS (03:00 UTC) copie la base SQLite et les PDF, puis les envoie chiffrés hors site. La procédure de restauration est dans le repo cloudbreak, `docs/sauvegardes/guide-test.md`.
- **Inscription ouverte** : n’importe qui connaissant l’adresse peut créer un compte.
- **Mot de passe oublié** : pas d’e-mail. Le lien est écrit dans les logs du conteneur `server`.

## Fichiers

- `deploy/Dockerfile.server`, `deploy/Dockerfile.web`, `deploy/nginx.conf`, `deploy/docker-compose.prod.yml`
- `scripts/deploy-prod.sh`
- `apps/server/src/config.ts`, `apps/server/src/index.ts` (écoute sur `FLOWCV_HOST`), `apps/server/src/http/app.ts` (cookie `Secure`)
