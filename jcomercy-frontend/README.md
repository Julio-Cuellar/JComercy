# JComercy frontend

Aplicación de operación comercial para entrar a una empresa y administrar productos, almacenes, existencias, punto de venta y ventas según los permisos de la sesión.

## Requisitos

- Docker con el script `docker-node.sh` disponible.
- La aplicación JComercy accesible para el contenedor del frontend. Por defecto se espera en el puerto `8080` del host.

Node y npm se ejecutan dentro del contenedor; no hace falta instalarlos en el equipo.

## Desarrollo

Desde esta carpeta:

```bash
PUBLICAR=1 ./docker-node.sh npm run dev -- --host 0.0.0.0
```

Abre `http://localhost:5173`. Si ese puerto está ocupado, puedes publicar otro puerto del equipo; el script publica la interfaz solo en `127.0.0.1`:

```bash
PUERTO_FRONTEND=5174 PUBLICAR=1 ./docker-node.sh npm run dev -- --host 0.0.0.0
```

Vite envía las rutas `/api` a la aplicación única, que por defecto escucha en el puerto `8080`. Para usar otro destino, define `APP_URL` al ejecutar el script. Ejemplo:

```bash
APP_URL=http://host.docker.internal:18080 \
PUBLICAR=1 ./docker-node.sh npm run dev -- --host 0.0.0.0
```

Si usas otro puerto del frontend (por ejemplo, `5174`), asegúrate de que la aplicación permita los orígenes locales `http://localhost:5174` y `http://127.0.0.1:5174`. Puedes configurarlos con `SECURITY_CORS_ALLOWED_ORIGINS` al iniciar la aplicación:

```bash
export SECURITY_CORS_ALLOWED_ORIGINS=http://localhost:5174,http://127.0.0.1:5174
```

## Verificaciones

```bash
./docker-node.sh npm test
./docker-node.sh npm run lint
./docker-node.sh npm run build
```

## Sesión y permisos

Los tokens se mantienen en memoria. La sucursal elegida se conserva como preferencia de pantalla; no es una credencial. El menú y las acciones se muestran según los permisos del token de empresa. Las rutas de empresa se reintentan una vez cuando la sesión necesita volver a entrar.
