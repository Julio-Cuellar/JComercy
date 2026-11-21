#!/usr/bin/env bash
# El jar de la aplicación única contra un PostgreSQL y un RabbitMQ reales (contenedores de Docker): lo arranca, recorre
# entrar → producto → almacén → entrada → venta → cancelación (recorrido.py) y comprueba que los eventos llegaron a las
# colas de company-management, de inventario y de ventas. Lo detiene todo al terminar, haya pasado o no.
#
# Uso: e2e/recorrido-jar/ejecutar.sh [--sin-construir]
#   --sin-construir  reutiliza jcomercy-app/target/jcomercy-app.jar en vez de volver a construirlo
# Variables: APP_PORT (18080), PG_PORT (15432), RABBIT_PORT (15673), PG_IMAGE (postgres:16-alpine) y
#   RABBIT_IMAGE (rabbitmq:3.13-alpine). Necesita Java 21, Maven, Docker y python3.
set -euo pipefail

AQUI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RAIZ="$(cd "$AQUI/../.." && pwd)"
APP_PORT="${APP_PORT:-18080}"
PG_PORT="${PG_PORT:-15432}"
RABBIT_PORT="${RABBIT_PORT:-15673}"
PG_IMAGE="${PG_IMAGE:-postgres:16-alpine}"
RABBIT_IMAGE="${RABBIT_IMAGE:-rabbitmq:3.13-alpine}"
TMP="$(mktemp -d)"
PG="jcomercy-recorrido-pg-$$"
RABBIT="jcomercy-recorrido-rabbit-$$"
APP_PID=""

limpiar() {
    if [ -n "$APP_PID" ]; then kill "$APP_PID" 2>/dev/null || true; fi
    wait 2>/dev/null || true
    docker rm -f "$PG" "$RABBIT" >/dev/null 2>&1 || true
    rm -rf "$TMP"
}
trap limpiar EXIT

for puerto in "$APP_PORT" "$PG_PORT" "$RABBIT_PORT"; do
    if ss -ltn 2>/dev/null | grep -q ":$puerto\b"; then
        echo "El puerto $puerto ya está en uso. Cambia APP_PORT, PG_PORT o RABBIT_PORT." >&2
        exit 2
    fi
done

if [ "${1:-}" != "--sin-construir" ]; then
    echo "== Construyendo la aplicación =="
    (cd "$RAIZ" && mvn -B -ntp -q package -DskipTests)
fi
APP_JAR="$RAIZ/jcomercy-app/target/jcomercy-app.jar"

echo "== Arrancando PostgreSQL ($PG_PORT) y RabbitMQ ($RABBIT_PORT) =="
docker run -d --name "$PG" -e POSTGRES_PASSWORD=jcomercy -e POSTGRES_USER=jcomercy -e POSTGRES_DB=jcomercy \
    -p "127.0.0.1:$PG_PORT:5432" "$PG_IMAGE" >/dev/null
docker run -d --name "$RABBIT" -p "127.0.0.1:$RABBIT_PORT:5672" "$RABBIT_IMAGE" >/dev/null
for _ in $(seq 1 40); do
    if docker exec "$PG" pg_isready -U jcomercy >/dev/null 2>&1 && docker exec "$RABBIT" rabbitmq-diagnostics -q ping >/dev/null 2>&1; then
        break
    fi
    sleep 2
done

echo "== Arrancando el jar contra ellos =="
SERVER_PORT="$APP_PORT" \
SPRING_DATASOURCE_URL="jdbc:postgresql://127.0.0.1:$PG_PORT/jcomercy" \
SPRING_DATASOURCE_DRIVER_CLASS_NAME=org.postgresql.Driver \
SPRING_DATASOURCE_USERNAME=jcomercy SPRING_DATASOURCE_PASSWORD=jcomercy \
SPRING_JPA_DATABASE_PLATFORM=org.hibernate.dialect.PostgreSQLDialect \
RABBITMQ_HOST=127.0.0.1 RABBITMQ_PORT="$RABBIT_PORT" \
OUTBOX_PUBLISHER_FIXED_DELAY_MS=1000 \
    java -jar "$APP_JAR" > "$TMP/app.log" 2>&1 &
APP_PID=$!
for _ in $(seq 1 60); do
    if grep -q 'Started JcomercyApplication' "$TMP/app.log"; then break; fi
    if ! kill -0 "$APP_PID" 2>/dev/null; then
        echo "La aplicación se detuvo al arrancar." >&2
        tail -n 40 "$TMP/app.log" >&2
        exit 3
    fi
    sleep 2
done
if ! grep -q 'Started JcomercyApplication' "$TMP/app.log"; then
    echo "La aplicación no arrancó a tiempo." >&2
    tail -n 40 "$TMP/app.log" >&2
    exit 3
fi
grep 'Started JcomercyApplication' "$TMP/app.log" | sed 's/.*Started/Started/'

echo "== Recorrido =="
if ! python3 -I "$AQUI/recorrido.py" "http://127.0.0.1:$APP_PORT"; then
    echo "El recorrido falló. Registro de la aplicación:" >&2
    tail -n 40 "$TMP/app.log" >&2
    exit 1
fi

echo "== Eventos en las colas =="
sleep 6
docker exec "$RABBIT" rabbitmqctl -q list_queues name messages | tee "$TMP/colas.txt"
for cola in jcomercy.events.pending jcomercy.events.inventory.pending jcomercy.events.sales.pending; do
    mensajes="$(awk -v c="$cola" '$1 == c {print $2}' "$TMP/colas.txt")"
    if [ -z "$mensajes" ] || [ "$mensajes" -lt 1 ]; then
        echo "La cola $cola no recibió ningún evento." >&2
        exit 1
    fi
done

echo "== Esquemas migrados en PostgreSQL =="
docker exec "$PG" psql -U jcomercy -d jcomercy -tAc "select schema_name from information_schema.schemata where schema_name in ('company_management','inventory','sales') order by 1"
echo "TODO BIEN"
