# Plan: llevar al frontend el inventario, los almacenes, los productos, las ventas y el punto de venta

Plan para que el agente de ChatGPT (Codex) lo implemente. Lo revisa y lo acepta quien dirige el proyecto antes de empezar.
Escrito el 2026-11-19 a partir de lo que **hay hoy**, leído en la rama `codex/pantalla-venta` (commit `0a78051`) y en `origin/main`.

## 1. Punto de partida (lo que se encontró, no lo que se supone)

**Backend: todo lo necesario existe**, salvo un hueco serio y algunos menores (sección 3).

| Área | Servicio y puerto por defecto | Rutas que usará el frontend |
|---|---|---|
| Entrar, empresas, sucursales | company-management, 8080 | `POST /auth/login`, `GET /accounts/{id}/company-accesses` (ya trae `logoUrl`, BIT-090), `POST …/{empresa}/session`, `GET /companies/{id}/branches` |
| Productos y unidades | inventario, 8081 | `GET/POST /companies/{id}/products`, `GET /units-of-measure`, `GET /companies/{id}/units-of-measure` |
| Almacenes | inventario | `GET/POST /companies/{id}/warehouses`, `GET /branches/{id}/warehouses`, `POST /warehouses/{id}/activate`, `POST /companies/{id}/branches/{id}/warehouses` |
| Existencias | inventario | `GET /companies/{id}/stock/availability`, `…/stock/balances`, `…/stock/movements` (kárdex) |
| Mover mercancía | inventario | `POST /companies/{id}/branches/{id}/stock/receipts`, `…/issues`, `…/adjustments` |
| Precios y ventas | ventas, 8082 | `GET /companies/{id}/prices`, `PUT …/products/{id}/price`, `POST/GET …/branches/{id}/sales`, `GET …/sales/{id}`, `POST …/sales/{id}/cancellation` |

Contratos: `documentacion/openapi-inventory-v1.yaml`, `openapi-sales-v1.yaml`, `openapi-company-management-v1.yaml`. Los cuerpos exactos se leen de ahí, no de este plan.

**Frontend: la capa de datos está lista, la pantalla no.**
- Existe y tiene pruebas: cliente HTTP de los tres servicios (`src/api/`), sesión en memoria y lectura del token (`src/auth/session.ts`, `token.ts`), pantallas de entrar y de elegir empresa (`SignInView`, `CompanyPickerView`), y la lógica del punto de venta sin pantalla: catálogo (`src/ventas/catalog.ts`), ticket (`ticket.ts`), dinero en centavos (`money.ts`) y la máquina de intentos de cobro con `Idempotency-Key` (`attempt.ts`).
- **`src/App.tsx` es una maqueta**: «Café Laurel», «Mariana», movimientos y personas escritos a mano, sin llamadas al backend, sin sesión y con tres opciones de menú (Inicio, Empresas, Permisos). `SignInView` y `CompanyPickerView` **no están montadas** en ella. El menú no tiene Inventario, Almacenes, Productos, Ventas ni Punto de venta.
- La API de inventario del frontend solo **lee** (`listProducts`, `listCompanyWarehouses`, `listBranchWarehouses`, `getStockAvailability`); no hay funciones para crear productos o almacenes, ni para mover mercancía, ni para los saldos y el kárdex. La de ventas ya cubre listar, crear, consultar y cancelar.

Consecuencia: el trabajo es **montar la sesión en la aplicación, ampliar la capa de datos y construir cinco pantallas**. Casi no hay reglas de negocio nuevas.

## 2. Reglas para el agente (valen para todas las etapas)

1. Lee `AGENTS.md` completo antes de tocar interfaz: lenguaje de comercio (sin jerga de base de datos), azul solo para la acción principal, verde solo para estados positivos, rojo solo para error o bloqueo, Baloo 2 / Nunito Sans, IBM Plex Mono **solo** para códigos y folios, sin tarjetas de más, estados vacío / cargando / error / éxito en cada pantalla, accesible y usable en móvil. Los textos de botones, cargas, éxitos y errores usan el mismo verbo.
2. **Pruebas primero, con RED y GREEN reales** (Vitest + Testing Library). No anotes en la bitácora una prueba que no corriste.
3. **Node y React solo en Docker**: `jcomercy-frontend/docker-node.sh npm test`, `npm run lint`, `npm run build`. Nunca `npm` en el equipo.
4. Una etapa = un commit pequeño con su entrada en `documentacion/bitacora.md` (§39 de `AGENTS.md`: Qué se hizo, Cómo se hizo con RED y GREEN, Afectaciones). Numeración propuesta, para no chocar con las ramas en curso: **BIT-100 en adelante y ERR-060 en adelante** (los rangos 071–079, 080–089 y 090–099 ya están tomados).
5. Los permisos se leen del token de la empresa con `can(session, 'permiso')` (acepta comodines como `inventory.*`). **Nunca** se esconde algo «por rol»: se esconde por permiso. Si la persona no puede, la opción no aparece; si llega por la dirección, ve «No tienes acceso a esto. Pide acceso a quien administra la cuenta.»
6. Ninguna llamada va con el token de cuenta a una ruta de empresa: se usa `companyToken`, y si venció (`needsReentry`) se vuelve a entrar con `reenterCompany` y se repite la petición una vez.
7. No se agrega ninguna biblioteca (router, estado, componentes) sin explicar por qué en la bitácora. Las rutas por `history.pushState` que ya usa `App.tsx` alcanzan si se aíslan en un helper probado.
8. No se toca el backend. Si falta algo, se detiene la etapa y se anota como `ERR-06x` (ver sección 3).
9. Ventas es dinero: dinero en centavos con `money.ts`, nunca flotantes; el cobro se manda con la misma `Idempotency-Key` hasta tener respuesta (`attempt.ts`); un cobro dudoso nunca se reintenta con otra clave.

## 3. Huecos del backend que hay que decidir antes (los resuelve quien dirige, no Codex)

| # | Hueco | Efecto en el frontend | Propuesta |
|---|---|---|---|
| H1 | **No hay forma de listar las ubicaciones de un almacén.** `POST /warehouses/{id}/locations` existe, `GET` no, y entradas, salidas y ajustes **exigen** `locationId`. | Sin él, la pantalla «Recibir mercancía» no puede ofrecer dónde guardarla. | Agregar `GET /api/v1/warehouses/{warehouseId}/locations` en inventario (permiso `inventory.warehouses.read`), con su prueba y su contrato. Alternativa: que crear un almacén cree una ubicación «Principal» y que `locationId` sea opcional. Recomendado lo primero: es aditivo. |
| H2 | **El rol `STAFF` no tiene `branches.read`**, así que no puede pedir los nombres de sucursal. | El selector de sucursal no podría mostrar «Centro» o «Norte» para esa persona. | Usar el nombre del almacén propio de la sucursal (`branchLabel` ya lo hace) como respaldo, y dar `branches.read` a `STAFF` solo si se quiere nombre real. Decisión de producto. |
| H3 | **No se sabe cómo se llama la persona**: ni el login ni el token traen su nombre. | La maqueta saluda a «Mariana»; la pantalla real no puede. | Mostrar el nombre comercial de la empresa y la relación («Dueña» / «Tu acceso»); saludar sin nombre. Si se quiere nombre, es un campo nuevo en el perfil de la cuenta. |
| H4 | `logoUrl` en `company-accesses` está en la rama `feat/company-accesses-logo` (BIT-090), **sin fusionar**. | El selector de empresas muestra iniciales hasta que se fusione. | Fusionar esa rama antes de la etapa F0 y borrar el comentario «todavía no lo incluye» de `src/api/types.ts`. |
| H5 | Puertos de esta máquina: **8080 lo ocupa otro proyecto** (`odyssey-web`) y el servicio de empresas también usa 8080. | El proxy de Vite apunta a 8080 por defecto. | Levantar company-management con `SERVER_PORT=18080` y arrancar el front con `CM_URL=http://host.docker.internal:18080` (el script ya acepta `CM_URL`, `INV_URL`, `SALES_URL`). |

## 4. Etapas

El orden es deliberado: primero se puede **entrar**, luego se puede **cargar** el negocio (productos, almacenes, existencias) y solo entonces **vender**, porque sin catálogo y sin existencias el punto de venta no tiene qué mostrar.

### F0 · La aplicación real: entrar, elegir empresa, menú por permisos

Trabajo del dueño: *«entro a mi negocio y veo solo lo que me toca»*.
- Montar `SignInView` → `CompanyPickerView` → la aplicación, con la sesión de `session.ts` en memoria (sin `localStorage` para tokens). Cerrar sesión y cambiar de empresa desde el menú.
- Quitar de `App.tsx` los datos escritos a mano (Café Laurel, movimientos, personas). `Empresas` y `Permisos` de la maqueta: **conservarlos con su aspecto pero marcados como «Muy pronto»**, o sacarlos del menú; no dejar pantallas que simulan datos reales. Decidir con quien dirige.
- Contexto activo: empresa (nombre y logo del `CompanyAccess`), sucursal activa elegida entre `session.branchIds`, guardada solo como preferencia de pantalla (no es un secreto).
- Menú real con **Inicio, Productos, Almacenes, Inventario, Punto de venta, Ventas**, cada uno visible solo con su permiso (tabla de la sección 5). Inicio muestra accesos directos a lo que la persona sí puede hacer, sin cifras inventadas.
- Ruteo por dirección aislado en un helper (`/productos`, `/almacenes`, `/inventario`, `/vender`, `/ventas`), con atrás/adelante del navegador funcionando.
- Añadir `listBranches` (company-management) a `src/api/companyManagement.ts` si H2 se resuelve así.

Pruebas primero: menú por permisos (dueña con `*`, encargado de sucursal, `STAFF`), ruta sin permiso, token vencido que se renueva una vez, cierre de sesión que borra todo, empresa que pide contraseña.
Hecho cuando: con el backend real una persona entra, elige empresa y ve el menú que sus permisos permiten; ninguna cifra de la pantalla es inventada.

### F1 · Productos

Trabajo: *«doy de alta lo que vendo y le pongo precio»*.
- Lista con búsqueda por nombre o código (SKU), estado `Activo`/`Inactivo` con la píldora estándar, precio y existencia disponible junto a cada producto.
- «Agregar producto»: nombre, SKU, unidad de venta y de existencias (de `GET …/units-of-measure`), cómo se controla (`trackingMode`); «permitir existencia negativa» **escondido en una sección avanzada**.
- Fijar precio (`PUT …/price`, ventas) como acción propia del producto, con permiso `sales.prices.write`.
- Ficha del producto con su kárdex corto (se completa en F3).
- API nueva: `createProduct`, `listUnits`, `setPrice`, con sus pruebas contra el `Fetcher` simulado, como las que ya hay.

Permisos: ver `inventory.products.read`; crear `inventory.products.manage`; precio `sales.prices.write`.
Estados a cubrir: sin productos aún («Aún no tienes productos registrados» + «Agregar producto»), SKU repetido (conflicto del backend traducido a «Ya tienes un producto con ese código…»), sin permiso para crear (solo lectura, con la píldora «Solo lectura»).

### F2 · Almacenes

Trabajo: *«digo dónde guardo la mercancía»*.
- Lista de almacenes de la empresa con su alcance (de la empresa o de una sucursal), sucursal a la que sirven y estado.
- «Agregar almacén» (empresa o sucursal), activarlo (`POST …/activate`), ver y crear **ubicaciones** del almacén (pasillo, estante), que dependen de H1.
- Almacén compartido: autorizar sucursales (`POST /warehouses/{id}/branches`) detrás de «Más opciones».
- API nueva: `createWarehouse`, `createBranchWarehouse`, `activateWarehouse`, `createLocation`, `listLocations` (H1), `authorizeBranch`.

Permisos: ver `inventory.warehouses.read`; crear, activar y ubicaciones `inventory.warehouses.manage`.
Texto: en la pantalla se dice «almacén», «sucursal», «ubicación»; nunca `scope`, `BRANCH_OWNED` ni `type`.

### F3 · Inventario (existencias y movimientos)

Trabajo: *«qué tengo, dónde, y qué le pasó»*.
- Existencias: por producto y almacén, con **existe / apartado / disponible**; un producto sin existencia se dice con palabras, no con un cero en rojo (rojo solo si hay un bloqueo real).
- Kárdex: historial de movimientos por producto (entrada, salida, ajuste, devolución, apartado), con fecha, quién lo hizo y el folio o referencia en IBM Plex Mono.
- Tres acciones, cada una con su verbo: **Recibir mercancía** (`receipts`), **Dar salida** (`issues`) y **Ajustar existencias** (`adjustments`, pide motivo y dirección entrada/salida), con la sucursal activa.
- Éxito concreto («Listo, entraron 12 piezas a Almacén Centro») y errores traducidos al negocio (por ejemplo, salida mayor que la existencia: «No hay suficiente existencia; faltan 3 piezas»).
- API nueva: `getBalances`, `getMovements`, `receiveStock`, `issueStock`, `adjustStock`.

Permisos: ver `inventory.stock.read`; recibir y dar salida `inventory.stock.write`; ajustar `inventory.stock.adjust` (el encargado de sucursal **no** la tiene, V024: la acción no aparece).
Depende de H1 para elegir la ubicación. Antes de escribir los formularios, leer en el OpenAPI qué rutas de movimiento aceptan `Idempotency-Key`.

### F4 · Punto de venta

Trabajo: *«le cobro a quien tengo enfrente, rápido y sin equivocarme»*. Es la pantalla que más importa; **la lógica ya está hecha**, falta montarla.
- Pantalla de una sola tarea: buscar o tocar un producto, ver el ticket a un lado, cobrar. Nada más en pantalla (sin filtros, sin cifras).
- Catálogo con `loadCatalog` y sus estados (`sellable`, `inactive`, `tracked`, `no-price`): lo que no se puede vender se muestra apagado **con el motivo escrito**, no solo gris. Refrescar si pasó más de un minuto (`isStale`).
- Ticket con `addItem`, `setQuantity`, `removeLine`, `ticketTotalOf` y `stockWarnings` (aviso de existencias, no bloqueo).
- Cobro: efectivo, tarjeta y transferencia (`PaymentMethod`), pago mixto, cambio calculado con `settle`, referencia para tarjeta y transferencia **sin aceptar un número de tarjeta** (`looksLikeCardNumber` lo detecta y se rechaza con una explicación).
- Envío con `createAttempt` / `beginSubmit` / `applyOutcome`: mientras hay un cobro en vuelo el ticket no se edita (`canEditTicket`); si la red falla, el cobro queda «por confirmar» y se reintenta **con la misma clave**; solo «Nueva venta» (`startNewAttempt`) usa una clave nueva.
- Venta lista: folio (en IBM Plex Mono), total, recibido, cambio, y «Nueva venta» como acción principal. Imprimir el ticket queda **fuera** de esta etapa.
- La sucursal sale de F0; el almacén, de `chooseWarehouse`. Si la persona no tiene sucursal asignada o la sucursal no tiene almacén activo, se explica y se lleva a Almacenes: «Esta sucursal no tiene almacén activo todavía. Actívalo aquí.»

Permisos: vender `sales.create`; ver el catálogo `inventory.products.read` y existencias `inventory.stock.read`.
Móvil: el ticket pasa a un panel inferior con el total siempre visible.

### F5 · Ventas (historial y cancelación)

Trabajo: *«reviso lo vendido y deshago un error»*.
- Lista de ventas de la sucursal activa (más recientes primero), con folio, hora, total, forma de pago y píldora de estado (`Completada`, `Cancelada`, `Pendiente`, `Confirmando`), con texto además del color.
- Detalle como ticket: líneas, pagos, cambio, quién la hizo, y si se canceló, cuándo y por qué.
- «Cancelar venta» (pide el motivo, avisa que la mercancía vuelve al inventario, `POST …/cancellation`) con permiso `sales.cancel`; el encargado de sucursal la tiene, `STAFF` no.
- Una venta en `PENDING` o `CONFIRMING` se muestra como «Confirmando…» con «Actualizar», nunca se oculta.

Permisos: `sales.read`, `sales.cancel`.
Móvil: filas con folio, total y estado; el resto, en el detalle.

### F6 · Cierre y prueba con el sistema real

- Levantar las tres aplicaciones (H5) y recorrer **a mano** el camino completo: crear empresa y sucursal → almacén y ubicación → producto y precio → recibir mercancía → vender → ver la venta → cancelarla → ver que la existencia volvió. Anotar en la bitácora lo que se vio y lo que no.
- Una prueba de punta a punta con Playwright o equivalente **solo si** se corre dentro de Docker y no obliga a instalar nada en el equipo; si no, se deja explícito como no verificado.
- Revisión final de `AGENTS.md` §36 sobre cada pantalla (¿parece SaaS genérico?, ¿se puede quitar algo?), contraste, teclado, foco visible y ancho de 375 px.
- Actualizar `jcomercy-frontend/README.md` (hoy es la plantilla de Vite) con cómo correrlo.
- `npm test`, `npm run lint` y `npm run build` en verde dentro de Docker; los conteos de pruebas no bajan.

## 5. Permisos que gobiernan cada opción del menú

| Opción | Se ve con | Acciones y su permiso |
|---|---|---|
| Productos | `inventory.products.read` | crear: `inventory.products.manage`; precio: `sales.prices.write` |
| Almacenes | `inventory.warehouses.read` | crear, activar, ubicaciones: `inventory.warehouses.manage` |
| Inventario | `inventory.stock.read` | recibir y dar salida: `inventory.stock.write`; ajustar: `inventory.stock.adjust` |
| Punto de venta | `sales.create` | además lee productos y existencias |
| Ventas | `sales.read` | cancelar: `sales.cancel` |

Roles del sistema hoy (migración V031): la dueña/administrador recibe `inventory.*` y `sales.*`; el encargado de sucursal lee y escribe existencias, vende, cancela y fija precios, pero no crea productos ni almacenes ni ajusta; `STAFF` solo vende y consulta.

## 6. Qué queda fuera (a propósito)

Clientes, devoluciones parciales, descuentos, crédito, turnos de caja, facturación, impresión de tickets, reportes y gráficas, lectura de códigos de barras con cámara, y las pantallas de Empresas y Permisos de la maqueta (siguen siendo datos de muestra). Los reportes y los «movimientos» de dinero de Inicio no tienen servicio detrás: no se inventan.

## 7. Preguntas abiertas para quien dirige

1. **H1**: ¿se agrega `GET …/locations` en inventario (recomendado) o se cambia la regla de `locationId`? Bloquea F2 y F3.
2. **H2 y H3**: ¿se da `branches.read` a `STAFF` y se agrega el nombre de la persona al perfil, o se vive con el respaldo?
3. Las pantallas de **Empresas** y **Permisos** de la maqueta: ¿«Muy pronto», o fuera del menú hasta que tengan servicio?
4. ¿Se fusiona `feat/company-accesses-logo` (H4) antes de F0? Se recomienda que sí.
5. ¿Se acepta la numeración **BIT-100 / ERR-060** para el trabajo del frontend?

## 8. Mensaje para pegarle a Codex

> Lee `AGENTS.md` y `documentacion/plan-frontend-operacion-comercial.md`. Implementa **solo la etapa F0** en `jcomercy-frontend/`. Pruebas primero con RED y GREEN reales; Node solo con `jcomercy-frontend/docker-node.sh`; no toques el backend; registra la etapa en `documentacion/bitacora.md` (BIT-100 en adelante). Al terminar, para y entrega: qué hiciste, qué pruebas corriste y qué no verificaste. No empieces F1.
