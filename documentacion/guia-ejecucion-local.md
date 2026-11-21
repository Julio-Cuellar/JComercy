# Guía de ejecución local

JComercy se ejecuta como una sola aplicación: `jcomercy-app` levanta cuentas y empresas, inventario y ventas en el puerto `8080`. Para cambiarlo, define `SERVER_PORT`. La base de datos predeterminada es H2 en memoria. RabbitMQ es opcional para arrancar.

## Backend

Desde la raíz del repositorio, construye y arranca la aplicación:

```bash
mvn -B -ntp clean package -DskipTests
java -jar jcomercy-app/target/jcomercy-app.jar
```

El backend queda disponible en `http://localhost:8080`. Con H2 en memoria, los datos se pierden al detener la aplicación.

### PostgreSQL

Para usar PostgreSQL, configura estas variables antes de arrancar:

```bash
export SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/jcomercy
export SPRING_DATASOURCE_USERNAME=jcomercy
export SPRING_DATASOURCE_PASSWORD=tu-clave
export SPRING_DATASOURCE_DRIVER_CLASS_NAME=org.postgresql.Driver
export SPRING_JPA_DATABASE_PLATFORM=org.hibernate.dialect.PostgreSQLDialect
```

Ajusta la dirección, el nombre de la base, el usuario y la clave a tu instalación. El perfil Maven `postgres` se usa para las pruebas con PostgreSQL.

## Frontend

En otra terminal, desde la raíz del repositorio:

```bash
cd jcomercy-frontend
./docker-node.sh npm ci --ignore-scripts
PUBLICAR=1 ./docker-node.sh npm run dev -- --host 0.0.0.0
```

Abre [http://localhost:5173](http://localhost:5173). Durante el desarrollo, el frontend envía `/api` al backend en el puerto `8080`. Define `APP_URL` si el backend está en otra dirección.

## Orígenes del navegador

La aplicación usa una sola configuración CORS para cuentas y empresas, inventario y ventas. Por defecto acepta `http://localhost:3000`, `http://localhost:5173` y `http://127.0.0.1:5173`.

Si el frontend usa otro origen, configura `SECURITY_CORS_ALLOWED_ORIGINS` al iniciar el backend. Acepta una lista separada por comas:

```bash
export SECURITY_CORS_ALLOWED_ORIGINS=http://localhost:5174,http://127.0.0.1:5174
```

Incluye en esa lista todos los orígenes desde los que abrirás el frontend.

## Opciones útiles

- `SECURITY_JWT_SECRET`: clave para validar tokens.
- `RABBITMQ_HOST` y `RABBITMQ_PORT`: dirección de RabbitMQ. Sin RabbitMQ, la aplicación arranca igual; los eventos quedan pendientes en la Outbox del módulo correspondiente hasta que se pueda publicar.
- `JCOMERCY_MAIL_MODE=console`: muestra los correos en la consola para desarrollo local.

Cada módulo conserva su Outbox y publica en su cola: `jcomercy.events.pending`, `jcomercy.events.inventory.pending` y `jcomercy.events.sales.pending`.

## Pruebas y recorridos

Desde la raíz, las pruebas normales usan H2:

```bash
mvn -B -ntp test
```

Las pruebas con PostgreSQL y RabbitMQ requieren Docker:

```bash
mvn -B -ntp -Ppostgres,rabbitmq test
```

Las pruebas del frontend se ejecutan desde `jcomercy-frontend`:

```bash
./docker-node.sh npm test
```

Para recorrer el jar con PostgreSQL y RabbitMQ reales, usa `e2e/recorrido-jar/ejecutar.sh` (requiere Docker). El recorrido de token por empresa está en `e2e/token-por-empresa/ejecutar.sh`.
