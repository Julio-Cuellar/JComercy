# JComercy

JComercy es un ecosistema modular de productos de software para PyMEs mexicanas y latinoamericanas.

## Estado actual

JComercy ya cuenta con backend y frontend en desarrollo. El backend arranca como una sola aplicación (`jcomercy-app`) con cuentas y empresas, inventario y ventas.

## Documentación

La documentación aprobada se encuentra en [`documentacion/`](documentacion/), incluyendo:

- Arquitectura del núcleo.
- SDD de JComercy Core y Company Management.
- Modelo relacional de `company_management`.
- Contratos síncronos y asíncronos.
- Plan de migraciones Flyway.
- Estrategia de separación entre JComercy y Clinerya.
- [Bitácora de desarrollo](documentacion/bitacora.md): qué se hizo, cómo, qué afectó y el catálogo de errores con su solución.

## Regla de separación

Clinerya conserva su repositorio y operación independiente. Sus módulos se incorporarán posteriormente de manera individual, mediante contratos de JComercy y sin compartir tablas directamente.

## Cómo arrancar

Backend, desde la raíz del repositorio:

```bash
mvn -B -ntp clean package -DskipTests && java -jar jcomercy-app/target/jcomercy-app.jar
```

Frontend, desde la raíz:

```bash
cd jcomercy-frontend && ./docker-node.sh npm ci --ignore-scripts && PUBLICAR=1 ./docker-node.sh npm run dev -- --host 0.0.0.0
```

La guía de [ejecución local](documentacion/guia-ejecucion-local.md) explica la base de datos, RabbitMQ, correo, configuración del navegador y pruebas.
