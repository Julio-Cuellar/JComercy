# Guía de ejecución local

## Frontend

Las instrucciones y comandos de Docker para iniciar Vite y conectarlo con los tres servicios están en [`jcomercy-frontend/README.md`](../jcomercy-frontend/README.md).

## Orígenes del navegador

Inventario y Ventas aceptan por defecto `http://localhost:5173` y `http://127.0.0.1:5173`, además de los orígenes locales que ya tenía cada servicio.

Si Vite usa otro puerto —por ejemplo `5174`—, configura `SECURITY_CORS_ALLOWED_ORIGINS` al iniciar **ambos** servicios. La variable recibe una lista separada por comas:

```bash
export SECURITY_CORS_ALLOWED_ORIGINS=http://localhost:5174,http://127.0.0.1:5174
```

El valor configurado reemplaza la lista predeterminada de cada servicio. Incluye todos los orígenes que deban llamar a Inventory y Sales desde el navegador.
