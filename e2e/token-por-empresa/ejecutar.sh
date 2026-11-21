#!/usr/bin/env bash
# Prueba de punta a punta de ERR-011 (token por empresa): construye la aplicación única, la arranca como proceso real,
# corre verificar.py contra ella (company-management e inventario son la misma dirección) y la detiene al terminar, haya
# pasado o no.
#
# Uso: e2e/token-por-empresa/ejecutar.sh [--sin-construir]
#   --sin-construir  reutiliza el .jar de target/ en vez de volver a construirlo
# Variables: APP_PORT (18080) para el puerto; SECURITY_JWT_SECRET si no se usa el secreto local.
# Necesita Java 21, Maven y python3. No usa RabbitMQ: los avisos de conexión rehusada en los registros son ruido.
set -euo pipefail

AQUI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RAIZ="$(cd "$AQUI/../.." && pwd)"
APP_PORT="${APP_PORT:-18080}"
TMP="$(mktemp -d)"
PIDS=()

limpiar() {
    for pid in "${PIDS[@]:-}"; do
        [ -n "$pid" ] && kill "$pid" 2>/dev/null || true
    done
    wait 2>/dev/null || true
    rm -rf "$TMP"
}
trap limpiar EXIT

if ss -ltn 2>/dev/null | grep -q ":$APP_PORT\b"; then
    echo "El puerto $APP_PORT ya está en uso. Libéralo o elige otro con APP_PORT." >&2
    exit 2
fi

if [ "${1:-}" != "--sin-construir" ]; then
    echo "== Construyendo la aplicación =="
    (cd "$RAIZ" && mvn -B -ntp -q package -DskipTests)
fi

APP_JAR="$RAIZ/jcomercy-app/target/jcomercy-app.jar"

# El cliente de H2 que crea la membresía debe ser la misma versión que usa la aplicación: se saca de su propio .jar.
python3 -I - "$APP_JAR" "$TMP/h2.jar" <<'PY'
import re, sys, zipfile
jar, destino = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(jar) as z:
    nombre = next(n for n in z.namelist() if re.fullmatch(r"BOOT-INF/lib/h2-[\d.]+\.jar", n))
    open(destino, "wb").write(z.read(nombre))
PY

DB_URL="jdbc:h2:file:$TMP/app-db;MODE=PostgreSQL;AUTO_SERVER=TRUE"

echo "== Arrancando la aplicación ($APP_PORT) =="
SERVER_PORT="$APP_PORT" SPRING_DATASOURCE_URL="$DB_URL" java -jar "$APP_JAR" > "$TMP/app.log" 2>&1 &
PIDS+=("$!")

for _ in $(seq 1 60); do
    if grep -q 'Started JcomercyApplication' "$TMP/app.log"; then
        break
    fi
    for pid in "${PIDS[@]}"; do
        if ! kill -0 "$pid" 2>/dev/null; then
            echo "La aplicación se detuvo al arrancar." >&2
            tail -n 30 "$TMP/app.log" >&2
            exit 3
        fi
    done
    sleep 3
done
if ! grep -q 'Started JcomercyApplication' "$TMP/app.log"; then
    echo "La aplicación no arrancó a tiempo." >&2
    tail -n 30 "$TMP/app.log" >&2
    exit 3
fi

echo "== Verificando =="
if python3 -I "$AQUI/verificar.py" "$TMP/h2.jar" "$DB_URL" "http://localhost:$APP_PORT" "http://localhost:$APP_PORT"; then
    exit 0
fi
echo "La verificación falló. Últimas líneas de los registros:" >&2
tail -n 20 "$TMP/app.log" >&2
exit 1
