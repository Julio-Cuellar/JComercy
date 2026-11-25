# Evidencia TDD: almacenes, contabilidad y punto de venta

Fecha: 2026-11-25  
Rama: `refactor/monolito-modular`  
Alcance: ejecución del plan conversacional aprobado de experiencia de almacenes, operación contable y punto de venta. Se mantuvieron los contratos backend existentes; no se agregó PAC ni timbrado CFDI.

## Resultado por fase

| Fase | Cambio | RED | GREEN |
|---|---|---|---|
| Detalle y rutas | Página por almacén, filtros de producto/ubicación y navegación por secciones contables | `2d9ae02` — ruta `/almacenes/warehouse-7` resolvía a la lista | `45c4df2` — pruebas de rutas, almacenes y contabilidad 10/10; build correcto |
| Plano personal opcional | Vista superior opcional con acomodo privado por usuario y almacén | `c83358e` — faltaba la preferencia accesible | `bfa3a03` — almacenes 6/6; build correcto |
| Varios tickets POS | Abrir, alternar y recuperar carritos locales separados por cuenta, empresa y sucursal | `f2e9799` — no existía la acción de abrir otro ticket | `c9566dc` — POS 4/4; POS + almacenes 10/10; build y lint correctos |
| Libro mayor y gráficas | Consulta por cuenta/fechas, saldo acumulado y gráficas con alternativa textual | `7c6f020` — faltaban consulta y gráfica accesible | `7a03e4c` — contabilidad 3/3; build y lint correctos |
| Cierre de período | Cierre usando el endpoint existente | `f39ec85` — no aparecía la acción de cerrar | `9d24e1d` — contabilidad 4/4; build y lint correctos |
| Reversa de asiento | Confirmación y reversa idempotente, preservando historial | `d618ad4` — no existía la acción | `35a764e` — contabilidad 5/5; build y lint correctos |
| Títulos de sección | Título y descripción propios por ruta contable | `2d9ae02` — el encabezado repetía “Contabilidad” | `c88142c` — contabilidad 5/5; build y lint correctos |

Las entradas BIT-260 a BIT-273 de `documentacion/bitacora.md` contienen el detalle de pruebas y archivos tocados en cada checkpoint.

## Investigación de productos del mercado

Se revisaron fuentes oficiales de Odoo, Shopify, Lightspeed, Square, Alegra, CONTPAQi y Zoho. Estas referencias sirvieron para contrastar patrones de uso, no para copiar interfaces:

- POS con órdenes activas, cobro y gestión de ventas: [Odoo POS](https://www.odoo.com/documentation/19.0/applications/sales/point_of_sale/use.html), [Shopify: carritos recientes](https://help.shopify.com/en/manual/sell-in-person/shopify-pos/order-management/manage-recent-carts), [Lightspeed: historial de ventas](https://x-series-support.lightspeedhq.com/hc/en-us/articles/25534095402907-Understanding-and-managing-the-Sales-history-page).
- Ubicaciones y control de inventario: [Odoo: ubicaciones](https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/inventory/warehouses_storage/inventory_management/use_locations.html), [Square Retail](https://squareup.com/us/en/point-of-sale/retail).
- Catálogo, reportes y libro mayor: [Alegra México](https://mexico.alegra.com/mexico/contabilidad/), [reportes de Alegra](https://www.alegra.com/mexico/contabilidad/reportes/), [detalle de cuentas de Alegra](https://ayuda.alegra.com/int/observar-detalle-cuentas-contables-alegra), [CONTPAQi Contabilidad](https://www.contpaqi.com/Fichas/Ficha_Producto_CONTPAQi_Contabilidad_2023.pdf), [Zoho ERP: reportes contables](https://www.zoho.com/en-in/erp/help/analytic-reports/accounting.html).

Decisiones aplicadas: mantener a la vista las tareas y valores que ayudan a operar; separar las secciones contables en rutas; dar un libro mayor filtrable y visualizaciones con cifras legibles; permitir más de un ticket abierto. El plano del almacén es voluntario y personal, mientras las ubicaciones e inventario siguen siendo compartidos.

## Verificación final

- Frontend: `./docker-node.sh npm run test:coverage` → 24 archivos, 316 pruebas; 97.29% sentencias, 90.9% ramas, 98.46% funciones, 99.48% líneas.
- Frontend: `./docker-node.sh npm run build` → correcto.
- Frontend: `./docker-node.sh npm run lint` → cero advertencias y errores.
- Backend: `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp test` → `BUILD SUCCESS`, 644 pruebas, 0 fallas, 0 errores, 14 omitidas.
- Desarrollo local: `http://localhost:5173/` respondió HTTP 200. El proceso backend existente se dejó intacto porque mantiene la base H2 demo en memoria.

## Límites y siguientes decisiones

- Los borradores POS y la preferencia/posición del plano se guardan en el navegador; no se sincronizan entre dispositivos.
- El backend de ventas publica eventos de venta, pero no aporta todavía pagos/costo de mercancía suficientes para contabilizar automáticamente con reglas seguras. No se generaron pólizas automáticas ni equivalencias contables predeterminadas.
- No se encontró API persistente para conciliación bancaria ni corte de caja. Esas funciones requieren contrato y reglas de negocio antes de conectarse; no se simularon en la interfaz.
- No se agregó exportación bancaria/contable porque no existe formato contractual definido.
- PAC, CFDI y timbrado quedan fuera hasta contar con el proveedor y sus credenciales.
