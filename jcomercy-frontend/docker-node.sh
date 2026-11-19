#!/usr/bin/env bash
# Corre un comando de Node dentro del contenedor del frontend.
#   ./docker-node.sh npm ci --ignore-scripts
#   ./docker-node.sh npm test
#   PUBLICAR=1 ./docker-node.sh npm run dev -- --host 0.0.0.0   (abre http://localhost:5173)
#   PUERTO_FRONTEND=5174 PUBLICAR=1 ./docker-node.sh npm run dev -- --host 0.0.0.0
# Solo se monta esta carpeta; node_modules vive en un volumen de Docker, no en el equipo.
set -euo pipefail
cd "$(dirname "$0")"

IMAGEN=jcomercy-frontend-dev
docker image inspect "$IMAGEN" >/dev/null 2>&1 || docker build -f Dockerfile.dev -t "$IMAGEN" .

opciones=(--rm -i --cap-drop=ALL --security-opt=no-new-privileges
  --add-host=host.docker.internal:host-gateway
  -e "CM_URL=${CM_URL:-http://host.docker.internal:8080}"
  -e "INV_URL=${INV_URL:-http://host.docker.internal:8081}"
  -e "SALES_URL=${SALES_URL:-http://host.docker.internal:8082}"
  -v "$PWD":/app -v jcomercy-frontend-node_modules:/app/node_modules)
[ -t 0 ] && opciones+=(-t)
[ "${PUBLICAR:-}" = 1 ] && opciones+=(-p "127.0.0.1:${PUERTO_FRONTEND:-5173}:5173")

exec docker run "${opciones[@]}" "$IMAGEN" "$@"
