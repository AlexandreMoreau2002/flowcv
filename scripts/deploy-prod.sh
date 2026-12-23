#!/usr/bin/env bash
# Met en ligne la version commitée sur le VPS (Dokploy, service compose « flowcv-web »).
# Prérequis : accès `ssh vps-ovh-projets` et ~/.dokploy-api.header (600) sur le VPS.
# Usage : scripts/deploy-prod.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
COMPOSE_ID="${FLOWCV_COMPOSE_ID:-OBuzkXj8O3-Im85NFZ6jU}"
RELEASE_DIR="/etc/dokploy/releases/flowcv"
URL="https://flowcv.51.178.37.35.nip.io"

if [ -n "$(git -C "$ROOT" status --porcelain -- apps packages deploy package.json package-lock.json .agents/skills/flowcv-candidature)" ]; then
  echo "Modifications non commitées dans apps/, packages/, deploy/ ou le skill flowcv-candidature : commite avant de déployer." >&2
  exit 1
fi

cd "$ROOT"
SHA="$(git rev-parse --short HEAD)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# Build de l'app web sur la machine qui publie, pour ne pas charger le VPS partagé.
[ -d node_modules ] || npm ci --no-audit --no-fund
npm run build -w apps/web

# Contenu de la release : sources du serveur (versionnées) + app web construite.
mkdir "$TMP/release"
git archive HEAD package.json package-lock.json tsconfig.base.json tsconfig.json \
  packages/cv apps/server apps/web/package.json deploy .agents/skills/flowcv-candidature | tar -x -C "$TMP/release"
cp deploy/Dockerfile.web deploy/nginx.conf "$TMP/release/"
cp -R apps/web/dist "$TMP/release/web-dist"
echo "$SHA" > "$TMP/release/RELEASE"
COPYFILE_DISABLE=1 tar --no-xattrs -czf "$TMP/flowcv.tgz" -C "$TMP/release" .

# Charge utile compose.update : le compose de prod versionné, envoyé en « raw ».
python3 - "$ROOT/deploy/docker-compose.prod.yml" "$COMPOSE_ID" > "$TMP/compose-update.json" <<'PY'
import json, sys
print(json.dumps({"composeId": sys.argv[2], "composeFile": open(sys.argv[1]).read(), "sourceType": "raw"}))
PY

scp -q "$TMP/flowcv.tgz" vps-ovh-projets:/tmp/flowcv.tgz
scp -q "$TMP/compose-update.json" vps-ovh-projets:/tmp/flowcv-compose.json
ssh vps-ovh-projets "set -e
  sudo rm -rf $RELEASE_DIR.new && sudo mkdir -p $RELEASE_DIR.new
  sudo tar -xzf /tmp/flowcv.tgz -C $RELEASE_DIR.new
  sudo rm -rf $RELEASE_DIR && sudo mv $RELEASE_DIR.new $RELEASE_DIR
  rm -f /tmp/flowcv.tgz
  curl -sf -o /dev/null -H @\$HOME/.dokploy-api.header -H 'Content-Type: application/json' \
    -X POST http://localhost:3000/api/compose.update -d @/tmp/flowcv-compose.json
  rm -f /tmp/flowcv-compose.json
  curl -sf -H @\$HOME/.dokploy-api.header -H 'Content-Type: application/json' \
    -X POST http://localhost:3000/api/compose.deploy -d '{\"composeId\":\"$COMPOSE_ID\"}'
  echo"

echo "Déploiement $SHA lancé → $URL"
