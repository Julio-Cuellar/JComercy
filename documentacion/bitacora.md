# Bitácora de desarrollo de JComercy

Registro cronológico de lo que se hace en el proyecto. Se actualiza **en cada cambio**, sin que nadie lo pida.

## Cómo se llena

**Cada entrada de trabajo** lleva:

- **Qué se hizo:** el cambio, en una o dos líneas.
- **Cómo se hizo:** enfoque y archivos tocados. En cambios de código, la evidencia RED (la prueba falla) y GREEN (la prueba pasa).
- **Afectaciones:** qué otra parte del sistema cambia o podría cambiar (contratos, datos, eventos, pruebas).

**Cada error** lleva:

- **De qué trata:** descripción del problema.
- **Cuándo se manifiesta:** condiciones exactas en que aparece.
- **Cómo mitigarlo:** qué hacer mientras no esté resuelto.
- **Estado:** `ABIERTO` o `RESUELTO`. Si está resuelto, **cómo se resolvió**.

Los errores se numeran `ERR-001`, `ERR-002`… y las entradas de trabajo, `BIT-001`, `BIT-002`…

---

## Índice de errores

| ID | Resumen | Estado |
|---|---|---|
| ERR-001 | `AccountIntegrationTest` depende del orden de ejecución de las pruebas | RESUELTO (BIT-002) |
| ERR-002 | Prueba de reintentos del Outbox falla de forma intermitente por competir con el despachador real | RESUELTO (BIT-006) |
| ERR-003 | Rutas inexistentes y métodos no permitidos responden 500 en vez de 404/405 | RESUELTO (BIT-012 inventario, BIT-013 company-management) |
| ERR-004 | La prueba de concurrencia de reservas falla al repetirse por usar referencias fijas | RESUELTO (BIT-009) |
| ERR-005 | El 500 de company-management devuelve el mensaje interno de la excepción y no la registra | RESUELTO (BIT-014) |
| ERR-006 | Una `Idempotency-Key` vacía responde 500 en company-management | RESUELTO (BIT-016) |
| ERR-007 | Repetir una `Idempotency-Key` ya reclamada por el almacén (proceso nuevo) lanza una excepción sin manejar, que termina en 500, en company-management | RESUELTO (BIT-017 reproducción, BIT-018 solución) |
| ERR-008 | Los endpoints REST de company-management solo exigen un JWT válido: no comprueban que la cuenta o empresa del token sea la que se consulta o modifica | RESUELTO (BIT-022) |
| ERR-009 | GraphQL ejecutaba cualquier consulta aunque `persisted-only` estuviera activo, y la introspección del esquema estaba abierta | RESUELTO (BIT-020) |
| ERR-010 | Los permisos no se exigen en ninguna ruta REST de company-management, el token de un inicio de sesión real no trae los permisos que inventario exige, y los comodines de los roles no los interpreta ningún módulo | RESUELTO (BIT-023 reproducción, BIT-024 solución) |
| ERR-011 | El token lleva juntos los permisos de todas las empresas de la persona: quien es dueña de una y miembro de otra lleva `*` también para la ajena | RESUELTO (BIT-026 a BIT-031) |
| ERR-012 | El repositorio git quedó con archivos de objeto vacíos y la rama `feat/token-por-empresa` apuntando a un commit ilegible; se perdió el commit de BIT-027, no su trabajo | RESUELTO (2026-11-03) |
| ERR-013 | Las dos aplicaciones no arrancan sobre PostgreSQL: Flyway 10 rechaza la base de datos porque falta su módulo | RESUELTO (BIT-033) |
| ERR-014 | `InventoryMigrationTest` solo valía en H2: consultaba los nombres de esquema y de tabla en mayúsculas | RESUELTO (BIT-034) |
| ERR-015 | Company-management se queda sin conexiones con 10 peticiones simultáneas: cada petición retiene una y pide otra | RESUELTO (BIT-035) |
| ERR-016 | Una ráfaga de intentos de contraseña de empresa verifica muchas más de cinco contraseñas antes de bloquear | RESUELTO (BIT-035) |
| ERR-017 | Varias primeras entradas simultáneas de un producto crean un saldo cada una, y después toda operación sobre ese producto y lugar responde 500 | RESUELTO (BIT-035) |
| ERR-018 | Los seriales de una empresa nueva, pedidos a la vez, fallan con 500 salvo una petición | RESUELTO (BIT-035) |
| ERR-019 | El despachador del Outbox espera al broker dentro de una sola transacción: retiene una conexión de la base de datos y los eventos ya confirmados no se ven como publicados hasta el final del ciclo | RESUELTO (BIT-039) |
| ERR-020 | El error guardado de un evento que el broker no confirma es nulo, y nadie sabe por qué sigue pendiente | RESUELTO (BIT-039) |
| ERR-021 | Con un broker colgado, un ciclo del despachador se bloquea minutos y el evento puede publicarse dos veces | RESUELTO (BIT-043; los duplicados son inherentes) |
| ERR-022 | Inventario reintenta siempre los 50 eventos pendientes más antiguos: si fallan, los nuevos no se intentan | RESUELTO (BIT-043) |
| ERR-023 | Company-management publicaba solo el `data` de cada evento, no el sobre (`EventEnvelope`) que exige el AsyncAPI | RESUELTO (BIT-040) |
| ERR-024 | Valores del sobre que no significan lo que el contrato dice: `accountId` o `companyId` vacíos y `sequence` constante | RESUELTO (BIT-042) |
| ERR-025 | El `data` de tres eventos no usa los nombres que declara el contrato (`ownerPersonId`, `rfc`, falta `isHeadOffice`) | RESUELTO (BIT-042) |
| ERR-026 | Inventario publica sin AsyncAPI, con un sobre distinto al de company-management y con eventos que no llegan a su cola | RESUELTO (BIT-041 el punto 3; BIT-044 los puntos 1 y 2) |
| ERR-027 | La cola de company-management, unida con `#`, recibía también los eventos de inventario | RESUELTO (BIT-041) |
| ERR-028 | La primera ejecución del despachador programado resucita filas del Outbox que una prueba acaba de borrar | RESUELTO (BIT-043) |
| ERR-029 | La recuperación de contraseña genera su código pero no lo entrega por ningún medio | RESUELTO (BIT-053) |
| ERR-030 | Con PostgreSQL real, la suite de company-management se queda sin conexiones («too many clients already») | RESUELTO (BIT-057) |
| ERR-050 | La entidad de empresa declara `logo_url` como no nulo, pero la columna de la migración V015 admite nulos | ABIERTO |
| ERR-060 | Una ruta directa se perdía antes de revisar los permisos al entrar a una empresa | RESUELTO (BIT-100) |
| ERR-061 | El puerto 5173 ya está ocupado y no se pudo iniciar otra vista local | RESUELTO (BIT-107) |
| ERR-062 | El campo para fijar precio no estaba asociado a su etiqueta | RESUELTO (BIT-101) |
| ERR-063 | El backend no permite consultar las ubicaciones de un almacén | RESUELTO (BIT-104) |
| ERR-064 | Escrituras de operación desde la interfaz devuelven 403 en la prueba local | RESUELTO (BIT-110, BIT-111) |
| ERR-065 | Maven toma Java 25 y Byte Buddy no puede instrumentar algunas pruebas | ABIERTO (BIT-108) |
| ERR-066 | La activación de un almacén compartido muestra un error genérico si no tiene sucursales autorizadas | ABIERTO (BIT-111) |
| ERR-067 | La existencia disponible aparece como `NaN` después de registrar una entrada | ABIERTO (BIT-111) |
| ERR-068 | La navegación principal requiere desplazamiento horizontal a 375 px | ABIERTO (BIT-115) |
| ERR-100 | Un manejador de errores acotado a su módulo deja sin atender las rutas inexistentes y los métodos no permitidos | RESUELTO (BIT-205) |
| ERR-101 | Con un origen de navegador que la aplicación no conoce, entrar muestra un aviso que no dice el motivo | ABIERTO (BIT-210) |
| ERR-102 | La cuenta dueña no podía activar su propia empresa desde la sesión de cuenta | RESUELTO (BIT-211, BIT-212) |
| ERR-103 | El enlace de invitación de personal no tiene una pantalla frontend para aceptarse | ABIERTO (BIT-214) |
| ERR-104 | La ruta de activación por cuenta no figura en OpenAPI ni en la línea base de contratos | RESUELTO (BIT-215) |
| ERR-105 | El smoke de la aplicación única esperaba el conteo contractual anterior | RESUELTO (BIT-216, BIT-218) |
| ERR-106 | Dependencias de desarrollo del frontend con dos avisos de severidad alta | ABIERTO (BIT-218) |
| ERR-107 | El OpenAPI describía una respuesta de ciclo de vida distinta a la empresa que devuelve la activación | RESUELTO (BIT-219) |
| ERR-108 | El alta de empresa no crea una matriz y la dueña entra sin sucursal operativa | RESUELTO (BIT-221) |
| ERR-109 | No hay configuración visible de empresa ni de sucursales | RESUELTO (BIT-228) |
| ERR-110 | El registro no pregunta si la matriz tiene almacén propio | RESUELTO (BIT-223) |
| ERR-111 | Los informes contables omitían el asiento original tras revertirlo | RESUELTO (BIT-249) |
| ERR-112 | La empresa podía crear períodos contables que se solapan en fechas | RESUELTO (BIT-253) |
| ERR-113 | El nuevo API contable no estaba declarado en OpenAPI | RESUELTO (BIT-256) |
| ERR-114 | El proxy del frontend apuntaba al puerto anterior del backend y bloqueaba el inicio de sesión | RESUELTO (BIT-259) |

### BIT-260 · RED de navegación de almacenes y contabilidad

- **Qué se hizo:** se agregó la navegación a una página independiente de detalle de almacén, filtros de nombre y sección, lista de existencias, y rutas para las secciones contables.
- **Cómo se hizo:** RED: el test `abre detalles de almacén por identificador y páginas contables por sección` falló porque `/almacenes/warehouse-7` resolvía como lista. GREEN: `./docker-node.sh npm test -- --run src/app/routes.test.ts src/warehouses/WarehousesView.test.tsx src/accounting/AccountingView.test.tsx` → 3 archivos y 10 pruebas pasan; `./docker-node.sh npm run build` → compilación exitosa. Se actualizaron `routes.ts`, `App.tsx`, `WarehousesView.tsx`, `AccountingView.tsx`, estilos y pruebas.
- **Afectaciones:** la estructura y existencias siguen siendo compartidas por almacén; el dueño de la cuenta debe tener `inventory.stock.read` para ver las existencias. El plano dibujado opcional por usuario queda en la siguiente fase.

### BIT-261 · Secciones independientes de contabilidad

- **Qué se hizo:** el módulo contable ahora permite navegar por catálogo, períodos, asientos, libro mayor, balanza, estados financieros y equivalencias.
- **Cómo se hizo:** utiliza los contratos existentes del backend y agrega navegación de sección en `AccountingView`; el test contable previo sigue pasando en la verificación dirigida de BIT-260.
- **Afectaciones:** las secciones muestran datos manuales y reportes disponibles. Automatización de pólizas, cierres, conciliación bancaria y gráficos comparativos aún no se agregan.

### BIT-264 · RED para tickets abiertos de punto de venta

- **Qué se hizo:** se añadió una prueba para abrir y alternar entre tickets, conservar cada carrito y guardar los borradores asociados a cuenta, empresa y sucursal.
- **Cómo se hizo:** `./docker-node.sh npm test -- --run src/pos/PointOfSaleView.test.tsx` → 3 pruebas pasan y 1 falla en la ausencia de «Abrir otro ticket», reproduciendo que hoy solo existe un carrito.
- **Afectaciones:** el test no cambia la API de cobros; el diseño previsto persiste borradores localmente y sigue validando existencias al cobrar, sin reservarlas al estacionar un ticket.

### BIT-265 · Tickets abiertos y borradores del punto de venta

- **Qué se hizo:** el punto de venta ahora abre tickets adicionales, cambia entre ellos y restaura sus productos y pagos al volver. Los borradores se separan por cuenta, empresa y sucursal, y el cobro final limpia el ticket activo.
- **Cómo se hizo:** RED en BIT-264. GREEN: `./docker-node.sh npm test -- --run src/pos/PointOfSaleView.test.tsx` → 4/4; con almacenes se repitió junto a su suite → 10/10. `./docker-node.sh npm run build` terminó correctamente y `./docker-node.sh npm run lint` reportó 0 advertencias y 0 errores.
- **Afectaciones:** persistencia local del navegador, no se comparte con otra caja ni dispositivo. Los borradores estacionados no apartan mercancía; el backend valida disponibilidad al cobrar. `/ventas` sigue siendo la consulta del historial.

### BIT-266 · RED del libro mayor y gráficas contables

- **Qué se hizo:** se añadieron pruebas para consultar el mayor con saldo acumulado por cuenta y mostrar una gráfica accesible con valores reportados por el backend.
- **Cómo se hizo:** `./docker-node.sh npm test -- --run src/accounting/AccountingView.test.tsx` → 1 prueba pasa y 2 fallan; no se carga `/reports/general-ledger` y falta la gráfica «Composición del balance general».
- **Afectaciones:** no cambia código de producción; establece que ambas funciones consuman datos contables reales y mantengan representación textual accesible.

### BIT-267 · Libro mayor y gráficas de estados financieros

- **Qué se hizo:** el Libro mayor ya consulta el endpoint existente por cuenta y rango de fechas, mostrando debe, haber y saldo progresivo. Estados financieros añade gráficas comparativas con etiquetas y cifras como alternativa textual accesible.
- **Cómo se hizo:** RED en BIT-266; GREEN: `./docker-node.sh npm test -- --run src/accounting/AccountingView.test.tsx` → 3/3 pasan; `./docker-node.sh npm run build` exitoso; `./docker-node.sh npm run lint` → 0 advertencias y 0 errores.
- **Afectaciones:** se consume `GET /reports/general-ledger`; no se agregaron dependencias ni cambió el contrato backend. Las gráficas representan los mismos valores contables del período consultado.

### BIT-268 · RED de cierre de períodos contables

- **Qué se hizo:** se agregó una prueba que espera que personal autorizado cierre un período abierto desde la pantalla de períodos.
- **Cómo se hizo:** `./docker-node.sh npm test -- --run src/accounting/AccountingView.test.tsx` → 3 pruebas pasan y 1 falla por no encontrar la acción «Cerrar período Noviembre 2026».
- **Afectaciones:** prueba únicamente; el backend ya tiene el endpoint de cierre y bloquea asientos del período cerrado. La vista aún no lo exponía.

### BIT-269 · Cierre de períodos desde contabilidad

- **Qué se hizo:** quien administra la contabilidad puede cerrar un período abierto desde la sección Períodos; la lista se actualiza y ya no presenta la acción para períodos cerrados.
- **Cómo se hizo:** RED en BIT-268; GREEN: `./docker-node.sh npm test -- --run src/accounting/AccountingView.test.tsx` → 4/4; build de frontend exitoso; lint → 0 advertencias y 0 errores. Se conectó a `POST /periods/{periodId}/close` ya existente.
- **Afectaciones:** conserva las reglas del backend que impiden registrar asientos dentro de un período cerrado. No modifica entradas ya contabilizadas.

### BIT-270 · RED de reversa de asientos

- **Qué se hizo:** se añadió una prueba para revertir un asiento desde la lista de asientos y enviar la fecha junto con una clave de idempotencia.
- **Cómo se hizo:** `./docker-node.sh npm test -- --run src/accounting/AccountingView.test.tsx` → 4 pruebas pasan y 1 falla porque no existe el control «Revertir asiento ASI-0001».
- **Afectaciones:** test solamente; el backend ya crea el asiento de reversa e impide borrar el historial contable.

### BIT-271 · Reversa trazable de asientos

- **Qué se hizo:** personal autorizado puede iniciar y confirmar la reversa de un asiento; la interfaz explica que conservará el original y generará un contraasiento.
- **Cómo se hizo:** RED en BIT-270; GREEN: prueba contable dirigida → 5/5; build exitoso; lint → 0 advertencias y 0 errores. La operación usa una clave de idempotencia estable durante reintentos y `POST /entries/{entryId}/reverse`.
- **Afectaciones:** aprovecha la API existente que mantiene historial y revierte en el backend; no borra movimientos ni afecta otras cuentas.

### BIT-272 · RED de títulos propios por sección contable

- **Qué se hizo:** se añadió una comprobación para que la página de Libro mayor se identifique en el título principal con el nombre de esa sección.
- **Cómo se hizo:** `./docker-node.sh npm test -- --run src/accounting/AccountingView.test.tsx` → 4 pruebas pasan y 1 falla porque el encabezado principal aún dice «Contabilidad».
- **Afectaciones:** test solamente; verifica que cada ruta contable sea una página reconocible y no repita el título general del módulo.

### BIT-276 · Conectar navegación al detalle del almacén

- **Qué se hizo:** se conectó `onNavigate` desde `App` a la lista de almacenes; el nombre y «Ver almacén» abren el detalle y cargan la organización y existencias del almacén.
- **Cómo se hizo:** RED en BIT-275: ambas pruebas de `App.test.tsx` fallaban al no cambiar la ruta. GREEN: `./docker-node.sh npm test -- --run src/App.test.tsx src/warehouses/WarehousesView.test.tsx` → 2 archivos y 20 pruebas pasan; `npm run build` correcto; `npm run lint` → cero advertencias/errores. También se verificó en navegador que el clic cambió a `/almacenes/155808ab-cba6-4611-b992-63b84cf94cb7` y mostró secciones y productos.
- **Afectaciones:** se corrige la navegación del frontend; no cambia API ni datos. La sesión demo actual queda en la página de detalle del almacén.

### BIT-281 · Preparar publicación sin el dibujo opcional del almacén

- **Qué se hizo:** se preparó una rama basada en `origin/main` que conserva el detalle y la organización funcional de almacenes, POS y contabilidad, excluyendo la vista superior personal y el editor gráfico con herramientas de arrastre/modelado.
- **Cómo se hizo:** se filtró la historia de seis commits dedicados al plano/editor durante el rebase y se reconciliaron la evidencia TDD y esta bitácora. La corrección de estabilidad de la navegación del detalle se conserva. Frontend: `./docker-node.sh npm run test:coverage` → 24 archivos, 317 pruebas; 97.29% sentencias, 90.9% ramas, 98.46% funciones, 99.48% líneas. Build y lint se verifican para esta rama antes de publicar.
- **Afectaciones:** el dibujo y editor no estarán en `main`; siguen disponibles en la rama original de trabajo. El detalle del almacén, ubicaciones, existencias y filtros permanecen en `main`.

### BIT-275 · RED de navegación desde la lista de almacenes

- **Qué se hizo:** se añadieron pruebas de integración para abrir el detalle desde el nombre del almacén y desde «Ver almacén» dentro de la aplicación completa.
- **Cómo se hizo:** `./docker-node.sh npm test -- --run src/App.test.tsx -t 'abre el detalle al pulsar'` → 2 pruebas fallan: los controles aparecen, pero no se muestra «Estructura del almacén» porque la ruta no cambia. La vista aislada ya cubría el callback; faltaba probar que `App` lo conectara.
- **Afectaciones:** solo pruebas de navegación; reproduce el clic sin efecto reportado y deja producción sin cambios en este checkpoint RED.

### BIT-274 · Evidencia integral de TDD para experiencia comercial

- **Qué se hizo:** se consolidó el resultado de las etapas de almacenes, punto de venta y navegación contable, junto con investigación de productos del mercado, verificaciones y límites de alcance.
- **Cómo se hizo:** se creó `documentacion/tdd/plan-ui-ux-comercio.tdd.md`; frontend en la rama original `./docker-node.sh npm run test:coverage` → 24 archivos y 316 pruebas; `./docker-node.sh npm run build` correcto; `./docker-node.sh npm run lint` sin advertencias ni errores; backend `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp test` → `BUILD SUCCESS`, 644 pruebas, 0 fallas, 0 errores, 14 omitidas. `curl http://localhost:5173/` respondió HTTP 200. La evidencia de la rama filtrada se actualiza en BIT-281.
- **Afectaciones:** automatización de pólizas, corte de caja, conciliación bancaria y exportación requieren contratos y reglas aún inexistentes; PAC/CFDI no forma parte del alcance. Se conservó sin reiniciar el backend con H2 en memoria.

### BIT-273 · Encabezados por sección contable

- **Qué se hizo:** cada página contable ahora nombra la tarea principal en su título y describe su objetivo con lenguaje de negocio.
- **Cómo se hizo:** RED en BIT-272; GREEN: la suite contable dirigida → 5/5; `npm run build` exitoso; `npm run lint` → 0 advertencias y 0 errores.
- **Afectaciones:** mejora títulos en Libro mayor, cuentas, períodos, asientos, balanza, estados y equivalencias; no cambia rutas ni API.

---

## 2026-11-02

### BIT-001 · Creación de la bitácora

- **Qué se hizo:** se creó este archivo y se definió el formato de registro.
- **Cómo se hizo:** archivo nuevo en `documentacion/bitacora.md`. Contexto: se ejecuta la fase 0 (saneamiento) del plan del MVP de venta en línea.
- **Afectaciones:** ninguna sobre el código. A partir de aquí toda tarea termina con su entrada.

### BIT-002 · Prueba de registro de cuenta aislada del resto de la suite (fase 0)

- **Qué se hizo:** `AccountIntegrationTest.shouldRegisterAccountAndPublishOutboxEvent` ahora busca el evento Outbox de **su** cuenta y no el primero que encuentre. Resuelve ERR-001.
- **Cómo se hizo:** en [AccountIntegrationTest.java](../company-management/company-management-infra/src/test/java/com/jcode/jcomercy/companymanagement/infra/AccountIntegrationTest.java) se lee `publicAccountId` de la respuesta HTTP y se filtra `account.created` por los eventos cuyo `payloadJson` contiene ese ID.
  - **RED:** `mvn test` completo del 2026-11-02 → `AccountIntegrationTest` falla con `"name":"Holding Test"` (14 de 15 pruebas en `company-management-infra`).
  - **GREEN:** `mvn -B test -pl company-management/company-management-infra -am` → 15 de 15, `BUILD SUCCESS`, con `CompanyIntegrationTest` ejecutándose antes (el mismo orden que provocaba el fallo).
- **Afectaciones:** solo código de prueba. No cambia el comportamiento de producción ni los contratos. El informe de validación `informe-validacion-implementacion-company-management.md` ya afirmaba que todas las pruebas pasaban; con este cambio vuelve a ser cierto.

### BIT-003 · Los eventos de almacén registran al usuario real (fase 0)

- **Qué se hizo:** `warehouse.created` y `warehouse.activated` dejaron de publicarse con actor `"SYSTEM"`; ahora llevan el `sub` del JWT del usuario que ejecutó la acción.
- **Cómo se hizo:**
  - Prueba nueva: [WarehouseEventActorIntegrationTest.java](../inventory/inventory-infra/src/test/java/com/jcode/jcomercy/inventory/infra/WarehouseEventActorIntegrationTest.java). Crea y activa un almacén por REST con un JWT y revisa el `actorUserId` de los eventos Outbox de su propia empresa.
  - Código: en [WarehouseApplicationService.java](../inventory/inventory-application/src/main/java/com/jcode/jcomercy/inventory/application/service/WarehouseApplicationService.java), `CreateWarehouseCommand` y `CreateBranchWarehouseCommand` ganan el campo `actorUserId`, y `activate(UUID)` pasa a `activate(UUID, String actorUserId)`. En [WarehouseController.java](../inventory/inventory-infra/src/main/java/com/jcode/jcomercy/inventory/infra/web/controller/WarehouseController.java) los tres endpoints pasan `actor(authentication)`.
  - **RED:** `mvn -B test -pl inventory/inventory-infra -am -Dtest=WarehouseEventActorIntegrationTest` → falla con `["SYSTEM", "SYSTEM"]` en lugar del usuario.
  - **GREEN:** misma prueba dentro de la suite completa de `inventory-infra` → 20 de 20, `BUILD SUCCESS`.
- **Afectaciones:**
  - **Eventos:** `actorUserId` cambia de `"SYSTEM"` a un ID de usuario. Cualquier consumidor que filtre por `"SYSTEM"` verá otro valor. Hoy no existe ninguno.
  - **API pública:** no cambia (rutas, cuerpos y códigos HTTP iguales).
  - **API interna:** cambian las firmas de `activate` y de los dos comandos de creación. Los únicos llamadores eran el controlador y el propio servicio.
  - **Pendiente menor:** estos eventos siguen sin `correlationId` propio (el adaptador genera uno aleatorio). Los de stock sí lo reciben de la cabecera `X-Correlation-Id`.

### BIT-004 · El código HTTP de inventario depende del tipo de error, no del texto (fase 0)

- **Qué se hizo:** `InventoryExceptionHandler` dejó de decidir el 404 con `message.contains("not found")`. Ahora lo decide un tipo de error explícito.
- **Cómo se hizo:**
  - [InventoryApplicationException.java](../inventory/inventory-application/src/main/java/com/jcode/jcomercy/inventory/application/exception/InventoryApplicationException.java) gana `enum Kind { NOT_FOUND, CONFLICT }`, el método `kind()` y la fábrica `notFound(String)`. El constructor existente `new InventoryApplicationException(String)` sigue significando "conflicto" (409), así que los ~30 puntos que lo usan no cambian.
  - Los 10 puntos que lanzaban "…not found" por constructor pasan a `InventoryApplicationException.notFound(...)`: `ProductApplicationService` (3), `WarehouseApplicationService` (3) y `StockApplicationService` (4), con `sed` y verificación por `grep`.
  - [InventoryExceptionHandler.java](../inventory/inventory-infra/src/main/java/com/jcode/jcomercy/inventory/infra/web/exception/InventoryExceptionHandler.java) usa `exception.kind()`.
  - Pruebas nuevas en [InventoryExceptionHandlerTest.java](../inventory/inventory-infra/src/test/java/com/jcode/jcomercy/inventory/infra/web/exception/InventoryExceptionHandlerTest.java): un conflicto con "not found" en el texto responde 409, y `notFound(...)` responde 404 conservando `code` y `message`.
  - **RED:** `-Dtest=InventoryExceptionHandlerTest` → `expected: 409 CONFLICT but was: 404 NOT_FOUND`.
  - **GREEN:** suite completa de `inventory-infra` → 22 de 22, `BUILD SUCCESS`.
- **Afectaciones:**
  - **API pública:** ninguna. Mismos códigos HTTP para los casos existentes, mismo cuerpo (`code` y `message`).
  - **Riesgo evitado:** reformular o traducir un mensaje ya no cambia el código HTTP por accidente.
  - **Regla nueva para el equipo:** todo recurso inexistente debe lanzarse con `InventoryApplicationException.notFound(...)`; si se usa el constructor, responderá 409.

### BIT-005 · Se retira `.audit-medicloud-inventory/` del repositorio (fase 0)

- **Qué se hizo:** se eliminó la carpeta `.audit-medicloud-inventory/` (115 archivos, 792 KB), una copia de código de Clinerya (`clinerya-core`, `clinerya-app`, `clinerya-inventory`) que había entrado en el primer commit.
- **Cómo se hizo:** antes de borrar se comprobó que no tenía cambios sin guardar, que ningún archivo fuera de ella la referenciaba, que no formaba parte del `pom.xml` raíz y que no estaba en `.gitignore`. Luego `git rm -r -q .audit-medicloud-inventory`. El borrado queda en el índice, **sin commit**.
- **Afectaciones:**
  - **Compilación y pruebas:** ninguna, la carpeta nunca fue un módulo Maven.
  - **Regla de separación:** el árbol de trabajo vuelve a cumplir "Clinerya conserva su repositorio" (`README.md`).
  - **Historial:** el commit `1550609` **sigue conteniendo** ese código. Quitarlo del historial exigiría reescribirlo (`git filter-repo`), que no se hizo porque cambia los hashes de la rama compartida; decisión pendiente del equipo.
  - **Reversión:** `git restore --source=HEAD --staged --worktree .audit-medicloud-inventory`.

### BIT-006 · El despachador del Outbox de inventario se puede apagar; las pruebas lo apagan (fase 0)

- **Qué se hizo:** `InventoryOutboxDispatcher` ahora se activa con la propiedad `outbox.publisher.enabled` (por defecto `true`) y las pruebas de `inventory-infra` la ponen en `false`. Resuelve ERR-002.
- **Cómo se hizo:**
  - [InventoryOutboxDispatcher.java](../inventory/inventory-infra/src/main/java/com/jcode/jcomercy/inventory/infra/outbox/InventoryOutboxDispatcher.java): se agrega `@ConditionalOnProperty(name = "outbox.publisher.enabled", havingValue = "true", matchIfMissing = true)`.
  - Archivo nuevo [application.properties](../inventory/inventory-infra/src/test/resources/application.properties) en los recursos de prueba, con `outbox.publisher.enabled=false`.
  - **RED (reproducción determinista):** `mvn … -Dtest=InventoryOutboxIntegrationTest -Doutbox.publisher.fixed-delay-ms=20` → falla 3 de 3 corridas con `retryCount` de 21, 18 y 20 en lugar de 1.
  - **GREEN:** la misma orden → 3 de 3 corridas con `Tests run: 3, Failures: 0`.
  - **Comprobación inversa:** con `-Doutbox.publisher.enabled=true` el despachador vuelve a girar (30 ticks) y la prueba vuelve a fallar con `but was: 15`, así que el interruptor funciona en ambos sentidos.
  - **Verificación final:** `mvn -B test` en la raíz → `BUILD SUCCESS`, 70 pruebas (core 3, company-management 8 + 7 + 15, inventory 15 + 22).
- **Afectaciones:**
  - **Producción:** ninguna por defecto. Sin la propiedad, el despachador se comporta igual que antes.
  - **Pruebas de inventario:** ya no se publican eventos al Outbox en segundo plano; quien necesite publicar debe llamar a `publishPending()` explícitamente, como ya hace `InventoryOutboxIntegrationTest`.
  - **Para el monolito (fase 0b):** el interruptor `outbox.publisher.enabled` queda disponible para decidir qué despachador corre en cada despliegue.
  - **No revisado:** `OutboxDispatcher` de `company-management` podría tener el mismo riesgo si algún día se prueba con el planificador activo; hoy sus pruebas no lo ejercitan.

### BIT-007 · Cierre de la fase 0 (saneamiento)

- **Qué se hizo:** se completó la fase 0 del plan del MVP: BIT-002 a BIT-006 más la bitácora (BIT-001) y su regla permanente.
- **Cómo se hizo:** la regla de registrar cada cambio se agregó como sección 39 de [AGENTS.md](../AGENTS.md), y la bitácora se enlazó desde [README.md](../README.md).
- **Estado verificado:** `mvn -B test` en la raíz → `BUILD SUCCESS`, 70 de 70 pruebas.
- **Pendiente de la fase 0 (no se hizo en esta tanda; queda por confirmar el orden con el equipo):**
  - Datos logísticos y de costo del producto (`V008__inventory_add_product_logistics_and_cost.sql`).
  - Reglas de OT-INV-002: un solo almacén predeterminado por sucursal verificado a fondo, permisos específicos y stock negativo.
  - Colección Postman de la carpeta `4. Stock`.
- **Sin commit:** todos los cambios están en el árbol de trabajo (incluido el borrado de BIT-005, que está en el índice). Nada se ha subido ni confirmado.

## Fase 1: reservas de stock

Contexto: las ventas en línea necesitan apartar stock al recibir el pedido, descontarlo al despachar y liberarlo si se cancela. Antes de esto el saldo ya tenía la columna `reserved` y `StockBalance.reserve()`, pero nada registraba *quién* reservó ni permitía confirmar o expirar.

### BIT-008 · Dominio de reservas (fase 1)

- **Qué se hizo:** se agregó el modelo de reserva y la confirmación de reservas sobre el saldo.
- **Cómo se hizo:**
  - [ReservationStatus.java](../inventory/inventory-domain/src/main/java/com/jcode/jcomercy/inventory/domain/model/stock/ReservationStatus.java): `ACTIVE`, `COMMITTED`, `RELEASED`, `EXPIRED`.
  - [StockReservation.java](../inventory/inventory-domain/src/main/java/com/jcode/jcomercy/inventory/domain/model/stock/StockReservation.java): una reserva apunta a **un saldo concreto** y a una **referencia de negocio** (por ejemplo una línea de pedido). Sale de `ACTIVE` una sola vez (`commit`, `release` o `expire`). Las referencias se normalizan a mayúsculas para que la búsqueda no distinga mayúsculas. `expire` solo procede si ya pasó el plazo.
  - [StockBalance.java](../inventory/inventory-domain/src/main/java/com/jcode/jcomercy/inventory/domain/model/stock/StockBalance.java): nuevo `commitReservation(qty)`, que descuenta existencias y reservado a la vez. No se reutilizó `issue()` porque ese método resta lo reservado de la disponibilidad y rechazaría el despacho.
  - **RED:** `mvn test -pl inventory/inventory-domain` → error de compilación por `StockReservation`, `ReservationStatus` y `commitReservation` inexistentes (RED de compilación; las pruebas nuevas son `StockReservationTest` y 4 casos en `StockBalanceTest`).
  - **GREEN:** 27 de 27 pruebas del dominio (15 anteriores + 12 nuevas).
- **Afectaciones:** solo se agregan tipos y un método; nada existente cambia de comportamiento. También se agregaron pruebas de `releaseReservation`, que no tenía ninguna.

### BIT-009 · Persistencia, servicio y REST de reservas (fase 1)

- **Qué se hizo:** reservar, liberar y confirmar por referencia, más la consulta de disponibilidad, con eventos en el Outbox.
- **Cómo se hizo:**
  - **Migración** [V008__inventory_create_stock_reservation.sql](../inventory/inventory-infra/src/main/resources/db/migration/V008__inventory_create_stock_reservation.sql): tabla `inventory.stock_reservation` con claves foráneas, restricciones de cantidad y estado, e índices por referencia, por vencimiento y por saldo. El plan decía `V009`, pero `V008` (datos logísticos del producto) no se ha hecho, así que ésta tomó el siguiente número libre.
  - **Puertos y adaptadores:** `StockReservationRepositoryPort` (nuevo) y dos métodos nuevos en `StockBalanceRepositoryPort` (`findAllocatableForUpdate`, `findByIdForUpdate`) con bloqueo pesimista ordenado por id.
  - **Servicio** [ReservationApplicationService.java](../inventory/inventory-application/src/main/java/com/jcode/jcomercy/inventory/application/service/ReservationApplicationService.java):
    - `reserve` reparte la cantidad entre los saldos del producto en el almacén si ninguno alcanza solo; opcionalmente se limita a una ubicación.
    - `release` y `commit` operan sobre **toda la referencia**. `commit` descuenta el saldo y crea el movimiento `ISSUE` en el kárdex con la referencia.
    - **Orden de bloqueo:** primero se bloquean los saldos y recién después se comprueba la referencia duplicada y se leen las reservas. Así dos reservas simultáneas se serializan y la segunda ve lo que la primera confirmó.
    - **Regla:** una referencia cubre un producto en un almacén. Un pedido con varios productos usa una referencia por línea (por ejemplo `ML-123-1`, `ML-123-2`).
  - **REST** [ReservationController.java](../inventory/inventory-infra/src/main/java/com/jcode/jcomercy/inventory/infra/web/controller/ReservationController.java), bajo `/api/v1/companies/{companyId}`:
    - `POST /branches/{branchId}/stock/reservations`, `…/release`, `…/commit`: permiso `inventory.stock.write`, `Idempotency-Key` obligatorio.
    - `GET /stock/availability?productId=`: permiso `inventory.stock.read`.
    - Códigos: 201 reserva creada, 422 stock insuficiente, 409 referencia duplicada, 404 si no hay reservas activas, 403 sin permiso o sin acceso a la empresa o sucursal.
  - **Eventos (Outbox):** `inventory.reservation.created|released|committed`, y `inventory.stock.issued` al confirmar. Todos llevan el usuario real y el `available` resultante.
  - **RED:** `ReservationIntegrationTest` (9 pruebas) + `InventoryMigrationTest` → 10 de 10 fallan: la migración con `expected: 13 but was: 12` y las reservas con `Status expected:<201> but was:<500>` (ver ERR-003 sobre ese 500).
  - **GREEN:** 10 de 10 al primer intento. Luego la prueba de concurrencia se convirtió en `@RepeatedTest(10)`; con referencias fijas fallaron 9 de 10 repeticiones (ERR-004). Corregida, **18 de 18**.
  - **Comprobación de que la prueba detecta el defecto (mutación):** se quitó temporalmente el `@Lock` de `findAllocatableForUpdate` → la prueba concurrente **falla**: una de las dos peticiones responde 500 por `ObjectOptimisticLockingFailureException`. Se restauró el archivo y se verificó con `cmp` que quedó idéntico al respaldo.
- **Afectaciones:**
  - **Sobre-reserva:** imposible incluso sin el bloqueo, porque `@Version` en `stock_balance` rechaza la segunda escritura; pero sin el bloqueo el cliente recibiría un 500. El bloqueo convierte ese caso en un 422 limpio.
  - **Datos:** tabla nueva; `stock_balance.reserved` ahora se mueve también por estas operaciones.
  - **Contratos:** **no** se actualizó `openapi-inventory-v1.yaml` ni el esquema GraphQL (pendiente). Los endpoints existen pero no están documentados en el contrato.
  - **Duplicación consciente:** las validaciones de almacén (empresa, activo, sucursal) se copiaron de `StockApplicationService` en vez de extraerlas, para no tocar ese servicio en esta fase. Conviene unificarlas después.

### BIT-010 · Expiración de reservas (fase 1)

- **Qué se hizo:** las reservas pueden llevar un plazo (`expiresAt`); al vencer se libera el stock y se publica `inventory.reservation.expired` con actor `SYSTEM`.
- **Cómo se hizo:**
  - `ReservationApplicationService.expireDue(now, limit)` y el trabajo [ReservationExpirationJob.java](../inventory/inventory-infra/src/main/java/com/jcode/jcomercy/inventory/infra/reservation/ReservationExpirationJob.java), que corre cada 60 s por defecto (`inventory.reservations.expiration.fixed-delay-ms`).
  - Se puede apagar con `inventory.reservations.expiration.enabled=false`; las pruebas lo apagan en [application.properties](../inventory/inventory-infra/src/test/resources/application.properties) para evitar la carrera de ERR-002.
  - Un plazo ya vencido al reservar se rechaza (422).
  - **Honestidad sobre el proceso:** `expireDue` se escribió junto con el servicio, **antes** que su prueba, así que no hay RED real. Para compensarlo, tras escribir las 2 pruebas (`expiredReservationGivesTheStockBackAndCannotBeCommitted`, `deadlineInThePastIsRejected`) se hizo una **mutación**: `expireDue` marcando vencida sin devolver el stock → la prueba falla con `expected: 7 but was: 3.0` y las otras 19 siguen pasando. Se restauró el archivo y se verificó con `cmp`.
  - **GREEN:** 20 de 20 en `ReservationIntegrationTest`.
- **Afectaciones:** en producción el trabajo está **activo por defecto**. Si una reserva se confirma justo mientras el trabajo la procesa, `@Version` en la reserva hace fallar una de las dos transacciones y se revierte; el trabajo reintenta en el siguiente ciclo.

### BIT-011 · Verificación de la fase 1

- **Estado verificado:** `mvn -B test` en la raíz → `BUILD SUCCESS`, **102 pruebas**: core 3, company-management 8 + 7 + 15, inventory dominio 27 e infraestructura 42.
- **Desviaciones respecto al plan (decididas por mí al diseñar; quedan por confirmar):**
  - No hay evento `inventory.stock.available_changed`: el `available` viaja dentro de cada evento de reserva.
  - No hay `inventory.reservation.failed`: por REST el rechazo es síncrono (422). Hará falta cuando el canal de venta reserve de forma asíncrona.
  - Solo se puede liberar o confirmar una referencia completa, no parcialmente.
  - Los saldos con lote o serie se reparten sin criterio de caducidad (no hay FEFO).
- **Pendiente:** contrato OpenAPI y GraphQL, y los pendientes de la fase 0 (datos logísticos del producto, reglas de OT-INV-002, colección Postman). ERR-003 se atendió en BIT-012.
- **Commits (sin push):** `787dd67` dominio, `1de6118` persistencia (V008), `05d0694` servicio, REST y trabajo de expiración, `ef19401` esta bitácora.

### BIT-012 · Rutas inexistentes y métodos no permitidos dejan de responder 500 (resuelve ERR-003 en inventario)

- **Qué se hizo:** en inventario, una URL que no existe responde ahora `404 NOT_FOUND` y un método HTTP no permitido responde `405 METHOD_NOT_ALLOWED`, en lugar de `500 INTERNAL_SERVER_ERROR`.
- **Cómo se hizo:**
  - Prueba nueva: [InventoryRoutingErrorsIntegrationTest.java](../inventory/inventory-infra/src/test/java/com/jcode/jcomercy/inventory/infra/web/exception/InventoryRoutingErrorsIntegrationTest.java), con un JWT válido: `GET …/stock/reservaciones` (no existe) → 404 y `DELETE …/stock/availability` (solo existe como GET) → 405.
  - **RED:** `mvn -B -pl inventory/inventory-infra -am test -Dtest=InventoryRoutingErrorsIntegrationTest` → fallan `Status expected:<404> but was:<500>` y `Status expected:<405> but was:<500>`.
  - **Una prueba descartada:** la tercera que escribí (consultar disponibilidad sin `productId` → 400) dio 200, no 500. El parámetro es opcional a propósito (sin él devuelve todos los productos); mi suposición estaba mal, no el código. Se eliminó en lugar de forzar un comportamiento que no corresponde.
  - Código: dos manejadores en [InventoryExceptionHandler.java](../inventory/inventory-infra/src/main/java/com/jcode/jcomercy/inventory/infra/web/exception/InventoryExceptionHandler.java), para `NoResourceFoundException` y `HttpRequestMethodNotSupportedException`. El 405 conserva la cabecera `Allow` que indica qué métodos sí acepta la ruta. Los mensajes dicen qué hacer ("Revisa que esté bien escrita").
  - **GREEN:** las 2 pruebas nuevas y `InventoryExceptionHandlerTest` (2) pasan; `mvn -B test` en la raíz → `BUILD SUCCESS`, **104 pruebas** (inventory infra pasa de 42 a 44).
- **Afectaciones:**
  - **API:** esas respuestas cambian de 500 a 404/405 con el mismo formato `{code, message}`. Ningún flujo conocido dependía del 500.
  - **Registros:** una URL mal escrita ahora deja un `WARN` de una línea y no un `ERROR` con traza completa. Cualquier alerta basada en nivel `ERROR` ya no se dispara por un tecleo.
  - **Clientes con reintentos:** un 404/405 es definitivo; un cliente bien hecho ya no reintentará como lo haría ante un 500.
  - **`company-management` sigue igual** (ver ERR-003).

### BIT-013 · Rutas inexistentes y métodos no permitidos también en company-management (cierra ERR-003)

- **Qué se hizo:** en `company-management`, una URL que no existe responde ahora `404` (código `NOT_FOUND`) y un método no permitido responde `405` (código `METHOD_NOT_ALLOWED`, con la cabecera `Allow`), en el formato `ProblemDetails` que ya usa ese módulo.
- **Cómo se hizo:**
  - Prueba nueva: [CompanyRoutingErrorsIntegrationTest.java](../company-management/company-management-infra/src/test/java/com/jcode/jcomercy/companymanagement/infra/web/exception/CompanyRoutingErrorsIntegrationTest.java), con un JWT válido: `GET /api/v1/ruta-que-no-existe` → 404 y `GET /api/v1/auth/login` (solo acepta POST) → 405 con `Allow: POST`.
  - **Corrección de mi prueba antes del RED válido:** la primera versión usaba `GET /api/v1/accounts/registration` para el 405 y respondió 404. No era un defecto: esa URL coincide con `GET /accounts/{publicAccountId}` (con el id "registration") y la cuenta no existe. Se cambió a `/api/v1/auth/login`.
  - **RED:** `mvn -B -pl company-management/company-management-infra -am test -Dtest=CompanyRoutingErrorsIntegrationTest` → `Status expected:<404> but was:<500>` y `expected:<405> but was:<500>`. Con esto el defecto queda **reproducido** y no solo leído en el código.
  - Código: dos manejadores en [GlobalExceptionHandler.java](../company-management/company-management-infra/src/main/java/com/jcode/jcomercy/companymanagement/infra/web/exception/GlobalExceptionHandler.java). Los códigos y mensajes son los mismos que en inventario, para que un cliente trate igual el error en ambos módulos.
  - **GREEN:** las 2 pruebas nuevas pasan; `mvn -B test` en la raíz → `BUILD SUCCESS`, **106 pruebas** (company-management infra pasa de 15 a 17).
- **Afectaciones:**
  - **API:** esas respuestas cambian de 500 a 404/405 con el cuerpo `ProblemDetails`. Ningún flujo conocido dependía del 500.
  - **Mensajes:** el 404/405 usa un mensaje fijo en español; no depende del texto de la excepción.
  - **Sin cambios en este paso:** el manejador general de `Exception` seguía igual; se corrigió después en BIT-014 (ERR-005).

### BIT-014 · El 500 de company-management ya no muestra el mensaje interno y deja registro (resuelve ERR-005)

- **Qué se hizo:** `GlobalExceptionHandler.handleGeneral` de `company-management` responde ahora un mensaje fijo ("No pudimos completar la operación por un problema nuestro. Intenta de nuevo en unos minutos.") y registra la excepción completa con `log.error`, incluyendo la ruta pedida.
- **Cómo se hizo:**
  - Prueba nueva: [GlobalExceptionHandlerTest.java](../company-management/company-management-infra/src/test/java/com/jcode/jcomercy/companymanagement/infra/web/exception/GlobalExceptionHandlerTest.java), unitaria (sin Spring). Pasa una excepción con un texto que simula un fallo de base de datos y comprueba (1) que el `detail` de la respuesta no contiene ese texto y (2) que queda un evento `ERROR` con la ruta y la traza de la excepción, capturado con un `ListAppender` de logback.
  - **RED:** `mvn -B -pl company-management/company-management-infra -am test -Dtest=GlobalExceptionHandlerTest` → las 2 fallan: `expected: "No pudimos completar…" but was: "could not execute statement [insert into account_credential …]"` y `Expected size: 1 but was: 0` (cero eventos de log). Con esto los dos defectos de ERR-005 quedan **reproducidos**, no solo leídos en el código.
  - Código: en [GlobalExceptionHandler.java](../company-management/company-management-infra/src/main/java/com/jcode/jcomercy/companymanagement/infra/web/exception/GlobalExceptionHandler.java), `handleGeneral` llama a `log.error(…, ex)` y usa un texto fijo en `detail`. El mensaje dice qué pasó y qué hacer, sin pedir disculpas (AGENTS.md §23).
  - **GREEN:** las 2 pruebas nuevas pasan; `mvn -B test` en la raíz → `BUILD SUCCESS`, **108 pruebas** (company-management infra pasa de 17 a 19).
- **Afectaciones:**
  - **API:** solo cambia el campo `detail` del 500; `type`, `title`, `status` y `code` siguen igual. Ningún flujo conocido leía ese texto.
  - **Registros:** cada excepción inesperada de `company-management` deja ahora un `ERROR` con traza, algo que antes no pasaba en este manejador. Es lo buscado, pero sube el ruido si hay peticiones que hoy caen aquí sin deber (ver siguiente punto).
  - **Posible ruido (no verificado en este paso):** las peticiones con JSON mal formado o que fallan la validación de campos probablemente también llegan a este manejador general y responden 500 (inventario las trata aparte con 400). Si es así, ahora además dejarán un `ERROR`. **Verificado y corregido en BIT-015:** era cierto, las 6 pruebas de reproducción respondían 500.
  - **Mensajes distintos entre módulos:** inventario sigue respondiendo "Error interno del servidor"; no se unificó.
  - **Sin cambios:** los demás manejadores de `company-management` siguen devolviendo el mensaje de su excepción, porque son reglas de negocio pensadas para mostrarse.

### BIT-015 · Las solicitudes mal hechas dejan de responder 500 en company-management

- **Qué se hizo:** en `company-management`, una solicitud mal hecha por quien llama responde ahora un error 4xx con `ProblemDetails` y un mensaje que dice qué revisar, en vez de un 500: JSON ilegible, cuerpo ausente o dato con formato inválido → 400 `MALFORMED_REQUEST`; encabezado obligatorio ausente → 400 `MISSING_HEADER`; dueño ausente en el registro de cuenta → 400 `VALIDATION_ERROR`; tipo de contenido que no es JSON → 415 `UNSUPPORTED_MEDIA_TYPE` (con la cabecera `Accept`); contraseña de menos de 8 caracteres → 422 `DOMAIN_RULE_VIOLATION`.
- **Cómo se hizo:**
  - Prueba nueva: [CompanyMalformedRequestsIntegrationTest.java](../company-management/company-management-infra/src/test/java/com/jcode/jcomercy/companymanagement/infra/web/exception/CompanyMalformedRequestsIntegrationTest.java), 7 pruebas con `MockMvc` sobre rutas públicas (`/auth/login` y `/accounts/registration`), sin token.
  - **RED:** `mvn -B -pl company-management/company-management-infra -am test -Dtest=CompanyMalformedRequestsIntegrationTest` → las 6 primeras fallan con `Status expected:<400> but was:<500>` (`<415>` en la de tipo de contenido). Revisé el log de cada 500 para confirmar que la causa era la prevista y no un problema de la prueba: `HttpMessageNotReadableException` ×3 (JSON ilegible, cuerpo ausente, fecha `"ayer"`), `MissingRequestHeaderException` (`Idempotency-Key`), `HttpMediaTypeNotSupportedException` y un `NullPointerException` en `request.owner().firstName()` cuando el registro no trae `owner`. La séptima (contraseña corta) se agregó después y también falló en RED: `Status expected:<422> but was:<500>` por `IllegalArgumentException: La contraseña debe tener al menos 8 caracteres.`
  - Ajustes a las pruebas entre RED y GREEN (no a la lógica): (1) el prefijo del mensaje de validación quedó neutro ("Revisa estos datos de la solicitud: …") porque el manejador también servirá para errores de formato, no solo para faltantes; (2) la prueba del encabezado ausente mandaba además un cuerpo sin `owner`, es decir dos defectos a la vez, y Spring resuelve los parámetros en orden y reportó primero el cuerpo (`VALIDATION_ERROR`); se le dio un `owner` para que el encabezado sea lo único que falta.
  - Código: en [GlobalExceptionHandler.java](../company-management/company-management-infra/src/main/java/com/jcode/jcomercy/companymanagement/infra/web/exception/GlobalExceptionHandler.java) cuatro manejadores nuevos (`HttpMessageNotReadableException`, `MissingRequestHeaderException`, `MethodArgumentNotValidException`, `HttpMediaTypeNotSupportedException`); en [AccountController.java](../company-management/company-management-infra/src/main/java/com/jcode/jcomercy/companymanagement/infra/web/controller/AccountController.java) `@Valid` en el cuerpo del registro y `@NotNull` en `owner` (la dependencia `spring-boot-starter-validation` ya estaba en el módulo); en [AccountApplicationService.java](../company-management/company-management-application/src/main/java/com/jcode/jcomercy/companymanagement/application/service/AccountApplicationService.java) la regla de la contraseña lanza `DomainRuleViolationException` (que ya se traducía a 422) en lugar de `IllegalArgumentException`, con el mismo mensaje.
  - **GREEN:** las 7 pruebas pasan; `mvn -B test` en la raíz → `BUILD SUCCESS`, **115 pruebas** (company-management infra pasa de 19 a 26).
  - Sondeo con una prueba temporal (ya eliminada, no queda en el código): un registro con `name` ausente respondió 422 con "El nombre de la cuenta no puede estar vacío." (esa ruta no se tocó; no se probó antes del cambio); `{}` respondió 400; `"owner": {}` seguía en 500 por la regla de la contraseña (el motivo de agregar la séptima prueba); una `Idempotency-Key` vacía respondía 500 → ERR-006, **no corregido en este paso** (resuelto en BIT-016).
- **Afectaciones:**
  - **API:** esas respuestas pasan de 500 a 400/415/422. Ningún flujo conocido dependía del 500.
  - **Registros:** estos casos quedan en nivel `WARN` con la ruta, no como `ERROR` con traza. Para el cuerpo ilegible se registra solo la clase de la excepción, **no su mensaje**: el lector de JSON puede citar fragmentos de lo enviado y estas rutas reciben contraseñas.
  - **Mensajes:** el `detail` no incluye el texto interno del lector de JSON (nombres de clases, posiciones).
  - **Contrato:** `openapi-company-management-v1.yaml` no se actualizó. Una búsqueda en el archivo encontró `'400'` solo en la línea 148 y ningún `'415'`; las demás respuestas de error nuevas tampoco están declaradas por operación.
  - **Cobertura parcial de campos:** solo el registro de cuenta usa `@Valid`, y solo `owner` es obligatorio por anotación. No se verificó qué pasa si `owner` viene pero sin otros campos (por ejemplo `firstName` nulo con una contraseña válida) ni si los cuerpos de `CompanyController`, `BranchController` y `AuthController` (login, refresh, recuperación) fallan con un puntero nulo ante campos ausentes; el login sí compara contra nulos a mano.
  - **Orden de los errores:** si una solicitud trae un cuerpo inválido y además le falta un encabezado, se reporta primero el cuerpo.
  - **Excepción por tipo:** una búsqueda en `company-management` no encontró código de producción que capture `IllegalArgumentException` por tipo; la única prueba que la menciona es `IdempotencyRegistryTest`, que no cambió.
  - **Inventario:** no se tocó; sus manejadores de 400 ya existían (ver ERR-003 sobre lo que sigue sin verificar allí).

## 2026-11-03

### BIT-016 · La `Idempotency-Key` vacía responde 400 y no 500 (resuelve ERR-006)

- **Qué se hizo:** en `company-management`, un encabezado `Idempotency-Key` presente pero vacío o en blanco responde 400 `MISSING_HEADER` con "El encabezado Idempotency-Key está vacío. Envía un valor único para cada operación e intenta de nuevo.", en vez de 500.
- **Cómo se hizo:**
  - Pruebas: `IdempotencyRegistryTest` cambia `rejectsBlankKeys` por `rejectsMissingEmptyAndBlankKeysWithTheirOwnException` (ahora cubre `null`, `""` y `" "`, y exige el tipo de excepción propio); `CompanyMalformedRequestsIntegrationTest` suma `blankIdempotencyKeyRespondsBadRequest` (`POST /api/v1/accounts/registration` con el encabezado vacío).
  - **RED (compilación):** `mvn -B -pl company-management/company-management-application -am test -Dtest=IdempotencyRegistryTest` → `cannot find symbol … class IdempotencyKeyRequiredException`.
  - **RED (ejecución):** se creó la clase sin conectarla al registro y se corrieron ambas pruebas: la del registro falla con `Expecting actual throwable to be an instance of` (con la clave `null`, la primera del arreglo) y la de integración con `Status expected:<400> but was:<500>`, con `IllegalArgumentException: Idempotency-Key es obligatorio` en el log.
  - Código: [IdempotencyKeyRequiredException.java](../company-management/company-management-application/src/main/java/com/jcode/jcomercy/companymanagement/application/service/IdempotencyKeyRequiredException.java) (nueva, extiende `IllegalArgumentException` con el mismo mensaje); [IdempotencyRegistry.java](../company-management/company-management-application/src/main/java/com/jcode/jcomercy/companymanagement/application/service/IdempotencyRegistry.java) la lanza; [GlobalExceptionHandler.java](../company-management/company-management-infra/src/main/java/com/jcode/jcomercy/companymanagement/infra/web/exception/GlobalExceptionHandler.java) suma `handleBlankIdempotencyKey`.
  - **GREEN:** `mvn -B test` en la raíz → `BUILD SUCCESS`, **116 pruebas** (company-management infra pasa de 26 a 27; `IdempotencyRegistryTest` sigue en 3).
- **Afectaciones:**
  - **API:** esa respuesta pasa de 500 a 400. Reutiliza el código `MISSING_HEADER` del encabezado ausente (BIT-015) porque la recuperación es la misma: mandar la clave con un valor.
  - **Alcance:** la excepción sale del registro, así que cubre todas las operaciones que lo usan (registro de cuenta, compañías, sucursales). Solo se probó por HTTP el registro de cuenta; el resto se apoya en que comparten el registro y el manejador.
  - **Compatibilidad:** la excepción nueva es subclase de `IllegalArgumentException` con el mismo mensaje; una búsqueda previa (BIT-015) no encontró código que capture ese tipo.
  - **Registros:** queda en `WARN` con la ruta, sin traza.
  - **Contrato:** `openapi-company-management-v1.yaml` sigue sin declarar estas respuestas 400 por operación.
  - **Sin cambios:** la repetición de una clave ya reclamada (ERR-007) no se tocó.

### BIT-017 · Prueba que reproduce ERR-007 con un almacén falso

- **Qué se hizo:** `IdempotencyRegistryTest` suma `err007RepeatedKeyAlreadyClaimedByTheStoreFailsWithIllegalStateAfterARestart`, que reproduce a nivel del registro lo que antes solo estaba leído en el código. **No corrige nada:** documenta el comportamiento actual.
- **Cómo se hizo:**
  - Un `FakeIdempotencyStore` (clase interna de la prueba) imita el contrato de `JpaIdempotencyStore`: `claim` solo funciona una vez por pareja operación-clave y `release` la libera. Dos `IdempotencyRegistry` comparten ese almacén; el segundo representa el proceso reiniciado.
  - La prueba comprueba que (1) el primer registro ejecuta la operación, (2) repetida en ese mismo proceso devuelve el resultado anterior, (3) el registro nuevo lanza `IllegalStateException("La solicitud con Idempotency-Key ya fue procesada")` y (4) la operación se ejecutó una sola vez.
  - **Esta prueba pasa a la primera, a propósito** (describe lo que el código ya hace). Para comprobar que no es vacía se hizo una mutación temporal: se desactivó la comprobación `store.claim` en `IdempotencyRegistry` y la prueba cayó con `Expecting code to raise a throwable`; se restauró y `git status` confirmó que `IdempotencyRegistry.java` quedó sin diferencias.
  - `mvn -B test` en la raíz → `BUILD SUCCESS`, **117 pruebas** (`IdempotencyRegistryTest` pasa de 3 a 4).
- **Afectaciones:**
  - **Pruebas:** al resolver ERR-007 esta prueba debe cambiar, porque fija la excepción actual. Es deliberado; el comentario de la prueba lo dice.
  - **Alcance:** no se probó por HTTP ni con el almacén real (`JpaIdempotencyStore`); el falso replica su contrato leído en el código, no su comportamiento bajo transacciones.
  - **Sin cambios de código de producción.**

### BIT-018 · Repetir una `Idempotency-Key` ya reclamada responde 409 y no 500 (resuelve ERR-007)

- **Qué se hizo:** en `company-management`, repetir una `Idempotency-Key` que el almacén durable ya reclamó, cuando la memoria del proceso no recuerda el resultado, responde 409 `IDEMPOTENCY_KEY_ALREADY_USED` con "Esta operación ya se procesó. Consulta el recurso para ver el resultado.", en vez de 500.
- **Cómo se hizo:**
  - Decisión: el usuario eligió el camino 1 de ERR-007 (responder 409) tras ver cómo funcionaría; el camino 2 (guardar y devolver el resultado) queda sin hacer.
  - Pruebas: `IdempotencyRegistryTest` cambia `err007…FailsWithIllegalStateAfterARestart` por `err007…FailsWithItsOwnExceptionAfterARestart` (exige `IdempotencyKeyAlreadyUsedException` con el mismo mensaje y una sola ejecución). `CompanyRepeatedKeyIntegrationTest` (nueva, 1 prueba) reclama `account.register` con una clave en el almacén real (H2 en memoria con Flyway) usando `IdempotencyStore.claim` y luego hace `POST /api/v1/accounts/registration` con esa clave: la memoria del registro no la conoce, igual que en un proceso nuevo.
  - **RED (ejecución, registro):** se creó la clase sin conectarla al registro y `mvn -B -pl company-management/company-management-application -am test -Dtest=IdempotencyRegistryTest` dio 3 de 4 en verde y la de ERR-007 cayó con `Expecting actual throwable to be an instance of … IdempotencyKeyAlreadyUsedException but was: java.lang.IllegalStateException: La solicitud con Idempotency-Key ya fue procesada`. Tras el cambio en `IdempotencyRegistry`: 4 de 4.
  - **RED (ejecución, HTTP):** `mvn -B -pl company-management/company-management-infra -am test -Dtest=CompanyRepeatedKeyIntegrationTest` → `Status expected:<409> but was:<500>`. Con esto se observó por primera vez el 500 de ERR-007 de extremo a extremo con el almacén real. Matiz: se vio con la excepción nueva ya lanzada por el registro pero sin manejador propio (la misma ruta que tenía la `IllegalStateException` original hacia el manejador general); no se corrió con la excepción original.
  - Código: [IdempotencyKeyAlreadyUsedException.java](../company-management/company-management-application/src/main/java/com/jcode/jcomercy/companymanagement/application/service/IdempotencyKeyAlreadyUsedException.java) (nueva, extiende `IllegalStateException` con el mismo mensaje); [IdempotencyRegistry.java](../company-management/company-management-application/src/main/java/com/jcode/jcomercy/companymanagement/application/service/IdempotencyRegistry.java) la lanza donde antes lanzaba `IllegalStateException`; [GlobalExceptionHandler.java](../company-management/company-management-infra/src/main/java/com/jcode/jcomercy/companymanagement/infra/web/exception/GlobalExceptionHandler.java) suma `handleRepeatedIdempotencyKey` (409, tipo `…/idempotency-key-already-used`, título "Operación Ya Procesada", registra `WARN` con la ruta, sin traza).
  - **GREEN:** `mvn -B test` en la raíz → `BUILD SUCCESS`, **118 pruebas** (3 + 8 + 8 + 28 + 27 + 44; company-management infra pasa de 27 a 28, el resto igual).
- **Afectaciones:**
  - **API:** esa respuesta pasa de 500 a 409, con un código propio distinto de `RESOURCE_ALREADY_EXISTS` (el de `DuplicateResourceException`). La excepción sale del registro, así que cubre todas las operaciones que lo usan (registro de cuenta, compañías, sucursales, suspensión y activaciones); solo se probó por HTTP el registro de cuenta.
  - **Compatibilidad:** la excepción nueva extiende `IllegalStateException`. Una búsqueda de `catch (…IllegalStateException` en `company-management` no encontró código que la capture (la única coincidencia es un `catch (Exception e)` de `AuthController` que lanza una, no que la capture).
  - **Contrato:** `openapi-company-management-v1.yaml` no declara este 409 ni los 400/415 de BIT-015; sigue pendiente.
  - **Lo que no cambia:** repetir la clave en el mismo proceso sigue devolviendo el resultado anterior. Por eso el mismo reintento da el resultado anterior o un 409 según si la memoria del proceso lo conserva, y el cliente no recibe el recurso creado en el 409. La clave tampoco está atada al contenido de la solicitud.
  - **Sin verificar:** que `claim` se una a la transacción del servicio (se leyó en las anotaciones `@Transactional`; la prueba reclama la clave fuera de toda transacción y no lo demuestra), y la carrera entre instancias (la prueba usa un solo proceso con H2 en memoria).

### BIT-019 · Contratos OpenAPI al día y una prueba que los vigila (fase 1)

- **Qué se hizo:** `openapi-inventory-v1.yaml` documenta las 4 operaciones de reservas y `openapi-company-management-v1.yaml` documenta la suspensión de cuenta y las respuestas 400 y 415 de las operaciones con cuerpo. Dos pruebas nuevas, `OpenApiContractTest` (una por módulo), fallan si una ruta implementada no está en el contrato.
- **Cómo se hizo:**
  - **Prueba:** compara `GET /v3/api-docs` (springdoc: lo que el código expone) con `static/openapi-*.yaml` del classpath (copiado de `documentacion/` en `process-resources`), con las variables de ruta unificadas como `{}`. Lee el YAML con SnakeYAML, sin dependencias nuevas. Solo exige código → contrato: el YAML de company-management documenta 85 rutas y el código implementa 15, el resto son anticipadas. company-management suma una segunda prueba: toda operación implementada con cuerpo declara `400` y `415`.
  - **RED (ejecución):** `mvn -B -pl inventory/inventory-infra,company-management/company-management-infra -am test -Dtest=OpenApiContractTest` → inventario: faltaban `GET …/stock/availability` y `POST …/stock/reservations`, `…/commit` y `…/release`. Company-management: faltaba `POST /api/v1/accounts/{}/suspension`, y la segunda prueba listó 13 respuestas ausentes (el registro sin 415; y sin 400 ni 415 crear empresa, login, refresh, password-recovery, password-recovery/confirm y crear sucursal).
  - **Contrato de inventario:** las 4 rutas, respuestas comunes `BadRequest`, `Forbidden`, `NotFound`, `UnprocessableEntity` (y `Conflict` ahora con cuerpo) y los esquemas `ErrorResponse`, `ReserveStockRequest`, `ReservationReferenceRequest`, `StockReservation`, `InventoryMovement`, `ReservationResult`, `CommitResult` y `Availability`. Los códigos salen de BIT-009 y de `InventoryExceptionHandler`; no se ejecutó cada ruta para confirmar su respuesta.
  - **Contrato de company-management:** `POST /accounts/{id}/suspension` con un esquema propio `AccountSuspensionRequest` (`reason`), porque el `SuspensionRequest` anticipado exige `reasonCode` y `confirmation` y el controlador recibe `{reason}`; respuesta común `UnsupportedMediaType` nueva; `BadRequest` y `Conflict` describen sus códigos (`MALFORMED_REQUEST`, `VALIDATION_ERROR`, `MISSING_HEADER`, `IDEMPOTENCY_KEY_ALREADY_USED`); 400 y 415 en las operaciones con cuerpo. A la suspensión no se le puso `x-required-permission`: `accounts.suspend` no existe en el seed V009.
  - **GREEN:** `OpenApiContractTest` 2 de 2 en company-management y 1 de 1 en inventario; `mvn -B test` en la raíz → `BUILD SUCCESS`, **121 pruebas** (3 + 8 + 8 + 30 + 27 + 45; company-management infra +2, inventario infra +1).
- **Afectaciones:**
  - **Contratos:** cierra el pendiente de OpenAPI de reservas (BIT-009) y el de los 400, 409 y 415 (BIT-015, BIT-018). GraphQL sigue pendiente (fases 2 y 3).
  - **Pruebas:** toda ruta REST nueva deberá documentarse para que la suite pase.
  - **Límites:** la prueba compara método y ruta (y 400/415 en company-management); no valida cuerpos, códigos de respuesta ni la forma de los esquemas. Inventario no declara 415 porque no se verificó (ERR-003 sigue sin verificar allí). Los 400, 403 y 404 de las operaciones de inventario anteriores a las reservas siguen sin documentarse.
  - **Discrepancia contrato ↔ código:** el `SuspensionRequest` anticipado para empresas, sucursales y membresías no coincide con lo que acepta hoy la cuenta.
  - **Hallazgo:** ERR-008.

### BIT-020 · GraphQL cerrado por defecto: solo se ejecutan las operaciones registradas (fase 2, resuelve ERR-009)

- **Qué se hizo:** en `inventory` y en `company-management`, `/graphql/v1` ejecuta solo las operaciones que viven como archivos `.graphql` en `src/main/resources/graphql/operations/` de cada módulo. Cualquier otra consulta, la introspección o una consulta con su propio hash se rechaza con `errors[0].extensions.code = OPERATION_NOT_ALLOWED` y "Esta consulta no está permitida. Actualiza la aplicación e intenta de nuevo.". La introspección queda apagada.
- **Cómo se hizo:**
  - **RED del hueco (ejecución):** `PersistedQueryInterceptorTest#rejectsAnUnlistedOperationEvenWithItsOwnValidHash`, contra el interceptor anterior (`new PersistedQueryInterceptor(true, "")`), dio 3 de 4 en verde y esta cayó con `Expecting actual not to be empty`, en inventario y en company-management: con `persisted-only=true` y sin lista, una consulta con el SHA-256 de su propio texto pasaba.
  - **RED por HTTP (ejecución):** `GraphQlClosedByDefaultIntegrationTest` (nueva) y `GraphQlOpenModeIntegrationTest` (nueva) contra el código abierto: en cerrado fallaron 4 de 5 (la consulta no registrada, la del hash propio y la introspección se ejecutaron sin errores: `Missing property in path $['errors']`; la operación registrada falló con `FileNotFoundException` porque el archivo no existía; sin token responde 401, y esa ya pasaba); en abierto 1 de 2 (la introspección devolvía datos). Igual en ambos módulos.
  - **RED de compilación:** las pruebas nuevas del registro y del interceptor reescrito fallaron con `cannot find symbol class PersistedOperationRegistry`.
  - **Código (uno por módulo, copiado):** `PersistedOperationRegistry` (nuevo) normaliza el documento con el analizador de graphql-java en forma compacta, calcula su SHA-256 y lo busca entre los registrados; `PersistedOperationConfig` (nuevo) carga `classpath:graphql/operations/*.graphql` al arrancar; `PersistedQueryInterceptor` reescrito (ya no usa el encabezado `X-GraphQL-Operation-Hash`; registra en `WARN` el hash y no el documento). `application.yml`: `graphql.security.persisted-only` pasa a `true` por defecto, se retira `allowed-operation-hashes` y se agrega `spring.graphql.schema.introspection.enabled: false`.
  - **Operaciones iniciales:** inventario 9 (`Warehouse`, `Locations`, `Product`, `Products`, `UnitsOfMeasure`, `ProductUnitConversions`, `StockBalances`, `InventoryMovements`, `CompanyUnits`); company-management 2 (`Company`, `CompaniesByAccount`). Cada una pide los campos escalares de su tipo (`Warehouse` sin `locations` anidadas).
  - **Prueba de consistencia** (`GraphQlOperationsConsistencyTest`, una por módulo): cada operación valida contra el esquema y cada consulta del esquema tiene al menos una operación.
  - **GREEN:** las clases GraphQL de cada módulo pasaron al primer intento (inventario 17 de 17 en las cuatro primeras clases, company-management 19 de 19 en las cinco); `mvn -B test` en la raíz con solo esta fase → `BUILD SUCCESS`, **153 pruebas** (3 + 8 + 8 + 46 + 27 + 61; infra de company-management e inventario suben 16 cada una).
  - **Mutaciones para comprobar que las pruebas pueden fallar** (todas temporales; ninguna dejó archivos): (1) registro vacío con `-Dgraphql.security.operations-location='classpath:graphql/*.nomatch'` → cae exactamente `registeredOperationRunsAndReturnsData` en ambos módulos (con una carpeta inexistente el contexto de Spring no arranca); (2) solo las operaciones `Product*` → la prueba de consistencia lista las consultas sin operación; (3) una operación inválida temporal en `target/classes` → `FieldUndefined` señalando su archivo, borrada después.
  - **Un tropiezo de la verificación:** con la fase 3 apartada, la suite cayó una vez porque `StockAvailability.graphql` seguía en `target/classes` (Maven no borra recursos quitados). Se borró ese archivo de la salida de compilación y la suite pasó. Es un resto de compilación; con `clean` no ocurre.
- **Afectaciones:**
  - **Comportamiento:** por defecto, cualquier cliente que mande otro texto recibe `OPERATION_NOT_ALLOWED` (HTTP 200 con `errors`, como es convención en GraphQL). `GRAPHQL_PERSISTED_ONLY=false` abre las consultas en local; la introspección sigue apagada, así que GraphiQL y Postman que dependen de ella dejan de funcionar.
  - **Configuración:** desaparece `GRAPHQL_ALLOWED_OPERATION_HASHES`. El encabezado `X-GraphQL-Operation-Hash` ya no se usa (inventario aún lo permite en CORS; es inofensivo).
  - **Producto:** una pantalla nueva que necesite otros campos exige una operación nueva (archivo) y despliegue; el cliente lleva copia de los `.graphql`. Los documentos `diseno-interfaces-company-management.md` (§9) y `catalogo-endpoints-company-management.md` (§15) lo recogen.
  - **Duplicación consciente:** registro, configuración e interceptor están copiados en los dos módulos; el Core no puede depender de spring-graphql por su SDD.
  - **Lo que no cambia:** profundidad máxima 8, complejidad 100, 60 peticiones por minuto por dirección y la autorización de cada resolver.
  - **Sin verificar:** solo se ejecutó por HTTP `UnitsOfMeasure` (inventario) y `CompaniesByAccount` (company-management); las demás operaciones se validaron contra el esquema pero no se corrieron. No existe todavía un cliente real que las use.

### BIT-021 · Consulta GraphQL de disponibilidad en inventario (fase 3)

- **Qué se hizo:** inventario suma la consulta GraphQL `stockAvailability(companyId, productId)`, que devuelve por almacén y producto la existencia (`onHand`), lo reservado (`reserved`) y lo disponible (`available`). Reservar, liberar y confirmar siguen solo en REST, porque el diseño deja los comandos críticos en REST.
- **Cómo se hizo:**
  - **Prueba:** `GraphQlAvailabilityIntegrationTest` (nueva, 3 pruebas). Crea por REST un almacén, una ubicación y un producto, recibe 10 y reserva 4; consulta por GraphQL con JWT, en modo cerrado y leyendo la operación de `StockAvailability.graphql`. Comprueba `onHand 10.0`, `reserved 4.0` y `available 6.0`; otra empresa, y quien no tiene el permiso de lectura de stock, reciben una lista vacía.
  - **RED (ejecución):** (1) sin el archivo de operación, 3 de 3 con `FileNotFoundException`; (2) con el archivo y sin la consulta en el esquema, 3 de 3 con `Validation error (FieldUndefined@[stockAvailability])`, y `GraphQlOperationsConsistencyTest#everyRegisteredOperationIsValidAgainstTheSchema` cayó con el mismo error.
  - **Código:** [inventory.graphqls](../inventory/inventory-infra/src/main/resources/graphql/inventory.graphqls) (consulta y tipo `Availability`), `InventoryGraphQlController#stockAvailability` (el mismo control que el REST, `canAccessCompany` y `inventory.stock.read`, con lista vacía si no cumple; delega en `ReservationApplicationService.availability`) y `StockAvailability.graphql`.
  - **GREEN:** esas tres pruebas más la de consistencia y la de modo cerrado → 10 de 10 al primer intento; `mvn -B test` en la raíz → `BUILD SUCCESS`, **156 pruebas** (3 + 8 + 8 + 46 + 27 + 64; infra de inventario +3).
  - **Mutación (temporal):** reemplazar en `stockAvailability` la condición `canAccessCompany && hasPermission` por `true` hizo caer exactamente `anotherCompanyGetsAnEmptyList` y `withoutReadPermissionGetsAnEmptyList`, y la de datos siguió pasando. Se restauró y se comprobó que no quedó ningún `return true`.
- **Afectaciones:**
  - **API:** el GraphQL de inventario pasa de 9 a 10 consultas. El contrato OpenAPI no cambia: la ruta REST equivalente ya se documentó en BIT-019.
  - **Alcance:** solo lectura. Las mutaciones de reservas por GraphQL quedan fuera.
  - **Datos expuestos:** los mismos cinco campos que el REST de disponibilidad, sin identificadores de reserva.
  - **Sin verificar:** el comportamiento con muchos almacenes o productos; la prueba usa un almacén y un producto.

### BIT-022 · Las rutas REST de cuentas, empresas y sucursales comprueban a quién pertenecen (resuelve ERR-008)

- **Qué se hizo:** las 10 rutas REST de company-management bajo `/api/v1/accounts/{publicAccountId}` y `/api/v1/companies/{publicCompanyId}` responden 403 `INSUFFICIENT_PERMISSIONS` a quien trae un token válido de otra cuenta o sin acceso a esa empresa, y no modifican nada. Los mensajes son "No tienes acceso a esta cuenta. Inicia sesión con la cuenta que corresponde." y "No tienes acceso a esta empresa. Pide acceso a quien administra la cuenta."
- **Cómo se hizo:**
  - **Regla:** para una cuenta, el sujeto del token debe ser esa cuenta (`JwtAuthorizationService.canAccessAccount`). Para una empresa entra quien trae su id en el claim `companyIds` (miembros) o la cuenta dueña de la empresa, aunque la haya creado después de iniciar sesión (consulta con `CompanyRepositoryPort.findByPublicCompanyId`). Sin esa segunda cláusula, el dueño no podría activar la empresa que acaba de crear hasta renovar el token. Una empresa que no existe responde 403 a quien no es miembro, para no revelar si existe.
  - **Implementación:** un interceptor MVC y no un `if` por controlador, porque el bug nació justo por olvidar el control en cada ruta. `RestOwnershipInterceptor` y `RestOwnershipConfig` (nuevos) lo registran para `/api/v1/accounts/{publicAccountId}/**` y `/api/v1/companies/{publicCompanyId}/**`, excluyendo `/api/v1/accounts/registration`. Una ruta nueva en esos prefijos nace protegida. Reutiliza `UnauthorizedAccessException`, que `GlobalExceptionHandler` ya traduce a 403, y registra un `WARN` con actor, método y ruta, sin el token.
  - **RED (ejecución):** `RestOwnershipIntegrationTest` (nueva) → 12 de 14 fallan y 2 pasan (las del dueño). Con el token de otra cuenta se leyeron la cuenta, su lista de empresas, la empresa, sus sucursales y una sucursal (200); se suspendió la cuenta, se activó la empresa y se activó la sucursal (200); se creó una empresa en la cuenta ajena y una sucursal en la empresa ajena (201); una empresa inexistente respondió 404; y un miembro con solo el claim de la empresa entró a la cuenta del dueño (200).
  - **GREEN:** 14 de 14 al primer intento. La suite de company-management mostró entonces 2 fallos esperados en pruebas existentes que fijaban el comportamiento defectuoso, porque usaban un token de sujeto inventado: `AccountIntegrationTest#shouldReturn404ForNonExistentAccount` (403 en vez de 404) y `CompanyIntegrationTest#shouldCreateAndActivateCompany` (403 en vez de 201). Se ajustaron para usar el token de la cuenta correspondiente, sin debilitar ninguna aserción.
  - **Pruebas añadidas después:** el guardia `everyRestRouteIsPublicOrCoveredByTheOwnershipCheck` (lee `/v3/api-docs`: toda ruta es pública o cuelga de las variables que el interceptor comprueba) y `tokenFromLoginWorksForTheOwnAccountOnly` (usa el `accessToken` real de `/auth/login`). Ambas pasaron a la primera, por diseño.
  - **Mutaciones temporales, todas revertidas:** (1) quitar la cláusula del dueño → caen las 15 pruebas de pertenencia (su fixture usa el flujo de alta) y `shouldCreateAndActivateCompany` (403 al activar); (2) quitar el acceso por claim → cae solo `memberWithTheCompanyClaimReadsTheCompanyButNotTheAccount`; (3) un controlador temporal en `/api/v1/zz-temporal/{id}` → el guardia lo nombra (`Expecting empty but was: ["/api/v1/zz-temporal/{id}"]`); el archivo y su clase compilada se borraron.
  - **Contrato:** la respuesta común `Forbidden` de [openapi-company-management-v1.yaml](openapi-company-management-v1.yaml) explica ahora cuándo ocurre. Las 10 operaciones ya declaraban 403 (comprobado con un script, no con una prueba).
  - **GREEN final:** `mvn -B test` en la raíz → `BUILD SUCCESS`, **172 pruebas** (3 + 8 + 8 + 62 + 27 + 64; company-management infra +16).
- **Afectaciones:**
  - **API:** quien usaba un token de otra cuenta, o de un sujeto inventado, recibe 403. Hoy solo afecta a las pruebas, porque no hay clientes.
  - **Rendimiento:** una lectura de la empresa por petición cuando el claim no la incluye.
  - **Sin cambios:** GraphQL, el registro, `/auth/*` y las rutas inexistentes (404). GraphQL sigue comprobando la empresa solo por claim, así que una empresa creada después de iniciar sesión no se ve por GraphQL hasta renovar el token.
  - **Decisiones tomadas:** suspender una cuenta queda para la propia cuenta, porque no existe un rol de administración de la plataforma; y el control es a nivel de empresa, sin limitar por sucursal asignada (`branchIds`).
  - **Sin verificar:** el comportamiento con Postgres (las pruebas usan H2) y el caso de un miembro con acceso a una sola sucursal.
  - **Pendiente:** ERR-010.

### BIT-023 · ERR-010 reproducido y comodines de permisos en el núcleo y en inventario (fases 1 y 2)

- **Qué se hizo:** (1) se reprodujo ERR-010 con pruebas por HTTP y se descubrió que es más amplio de lo que decía la entrada; (2) `jcomercy-core` tiene ahora `Permissions`, la regla única para decidir si un permiso concedido cubre el que pide una operación (`*`, `familia.*` y exacto), e inventario la usa en `hasPermission`. Esto último es la base del resto de la corrección; ERR-010 sigue ABIERTO.
- **Cómo se hizo:**
  - **Fase 1, reproducción.** `PermissionEnforcementIntegrationTest` (nueva, company-management, 8 pruebas): registra cuentas reales, crea empresa y sucursal, mete membresías por SQL (no hay API que las cree) e inicia sesión de verdad. **RED (ejecución):** 7 de 8 fallan y 1 pasa (la del administrador de empresa, que protege lo que debe seguir permitido). Con un rol que no lo permite: el rol `STAFF` leyó la empresa (200 en vez de 403); `BRANCH_MANAGER` creó una sucursal (201, sin tener `branches.create`); una membresía suspendida siguió leyendo con el mismo token (200); un rol con el mismo nombre de otra empresa y `["*"]` dio acceso (200). Del token: el del dueño no llevaba `*`, y el de una cuenta sin empresas ni membresías llevaba los cinco permisos fijos (`accounts.read`, `companies.create`, `companies.activate`, `branches.create`, `branches.activate`).
  - **Fase 2, núcleo.** `PermissionsTest` (nueva, 10 pruebas). **RED:** error de compilación, `cannot find symbol: variable Permissions`. **GREEN:** 10 de 10 con `Permissions` (nueva): `*` concede todo, `familia.*` concede lo que cuelga de esa familia (no otras familias, no el nombre pelado, no un prefijo parecido como `inventoryx.read`), y el comodín solo cuenta al final (`inventory.*.read` y `*.read` no son comodines).
  - **Fase 2, inventario.** `JwtAuthorizationServiceTest` (nueva, 8 pruebas). **RED (ejecución):** 3 de 6 fallan, las de `*`, `inventory.*` y `inventory.stock.*`; pasaban las de permiso exacto, heredados y sin permisos. Se añadieron después 2 pruebas (forma `PERM_INVENTORY_STOCK_WRITE` y autoridad sin prefijo `PERM_`). **GREEN:** 8 de 8 con `JwtAuthorizationService.hasPermission`, que ahora quita el prefijo `PERM_` de cada autoridad y la compara con `Permissions.matches`, manteniendo la forma normalizada y la rama de compatibilidad con `INVENTORY_WRITE` e `INVENTORY_READ`. `inventory-infra/pom.xml` declara ahora la dependencia de `jcomercy-core`, que ya llegaba por transitividad.
  - **Mutaciones temporales, revertidas:** (A) quitar la forma normalizada → cae `theNormalizedFormStillWorks`; (B) quitar el filtro del prefijo `PERM_` → cae `anAuthorityWithoutThePermissionPrefixGrantsNothing` (como error de índice). El archivo quedó idéntico a antes de mutar.
  - **GREEN de los módulos tocados:** `mvn -B -pl inventory/inventory-infra -am test` → `BUILD SUCCESS`: núcleo 13 (3 + 10), inventory dominio 27, inventory infraestructura 72 (64 + 8). La suite de company-management no se ejecutó en esta fase (solo se añadió la prueba roja, sin commitear).
- **Afectaciones:**
  - **Inventario:** un token con `PERM_*` o `PERM_inventory.*` ahora pasa los chequeos de permiso de unas 25 rutas REST y de GraphQL. Hasta que el login los emita (fase 5) ninguna cuenta real lo trae, así que en la práctica no cambia el acceso.
  - **Dependencias:** `inventory-infra` declara `jcomercy-core`. `company-management-infra` la declarará en la fase 3.
  - **Prueba roja pendiente:** `PermissionEnforcementIntegrationTest` queda sin commitear con 7 pruebas en rojo hasta que se completen las fases 3 a 5.

### BIT-024 · Cada rol hace solo lo que su permiso permite en REST y GraphQL de company-management, y el login emite los permisos que inventario necesita (resuelve ERR-010; fases 3 a 5)

- **Qué se hizo:** las 10 rutas REST de cuentas, empresas y sucursales exigen el permiso que el rol de la persona le da en esa empresa; si no, 403 `INSUFFICIENT_PERMISSIONS` con "Tu rol no permite <acción>. Pide acceso a quien administra la cuenta." Las 2 consultas GraphQL exigen `companies.read` y `accounts.companies.read`. El token de un inicio de sesión lleva `*` para quien es dueña de una empresa y los permisos de su rol para un miembro, con los de inventario incluidos, e inventario acepta esos comodines.
- **Cómo se hizo:**
  - **Regla.** `EffectivePermissions` (nueva) decide en cada petición, desde la base de datos: la dueña de la cuenta tiene `*`; quien entra por una membresía ACTIVA recibe los permisos de sus roles, del sistema o de esa empresa y nunca de otra. Se leen de la base y no del token para que una membresía suspendida o un rol cambiado surtan efecto en la siguiente petición.
  - **Rutas.** `@RequiresPermission(value, action)` (nueva) en las 10 rutas; `RestPermissionInterceptor` (nuevo) la comprueba después del de pertenencia. Una ruta bajo una cuenta o empresa sin anotación se rechaza con un `ERROR` en el registro, para que olvidarla no la deje abierta. `RestOwnershipConfig` pasó a `RestAccessConfig` (con `git mv`) y registra ambos interceptores en orden.
  - **Token.** `PermissionResolver.resolve` es ahora la unión de `EffectivePermissions.inCompany` sobre las empresas de la persona; dejó de conceder los cinco permisos fijos. Una cuenta sin empresas ni membresías ya no lleva permisos.
  - **GraphQL.** `CompanyGraphQlController` usa `EffectivePermissions`; ya no depende del claim `companyIds`.
  - **Datos.** V022 siembra permisos de inventario en los roles del sistema: `COMPANY_ADMIN` +`inventory.*`; `BRANCH_MANAGER` +`inventory.stock.*`, `inventory.warehouses.read`, `inventory.products.read`; `STAFF` +`inventory.stock.read`. No se editó V009 (Flyway guarda su checksum).
  - **Contrato.** `suspendAccount` declara `x-required-permission: accounts.suspend`, que ningún rol del sistema concede: solo lo cubre el `*` de la dueña. `company-management-infra/pom.xml` declara `jcomercy-core`.
  - **RED (ejecución).** El de BIT-023 (7 de 8). Además `RequiredPermissionsContractTest` (nueva, 2 pruebas) listó las 10 rutas sin anotación; tras anotarlas, la segunda falló solo por `POST /accounts/{}/suspension` (el contrato no declaraba permiso), y se corrigió en el YAML. Se endureció esa prueba para que no pase por vacío (exige comparar al menos 10 rutas).
  - **GREEN.** `PermissionEnforcementIntegrationTest` 11 de 11 (las 8 de BIT-023 y 3 de GraphQL añadidas), `RequiredPermissionsContractTest` 2 de 2. Una de las 8 originales, `ownerTokenCarriesEveryPermission`, estaba mal escrita (pedía el token emitido antes de crear la empresa) y se corrigió para iniciar sesión después; se validó con la mutación M5.
  - **Prueba existente ajustada.** `RestOwnershipIntegrationTest#memberWithTheCompanyClaimReadsTheCompanyButNotTheAccount` usaba un miembro solo con claim, sin membresía; ahora tiene una con el rol `COMPANY_ADMIN`. Fijaba una regla más laxa: el claim abre la puerta de la empresa y el rol permite actuar.
  - **Inventario por HTTP.** `WildcardTokenIntegrationTest` (nueva, 3): un token con `*` crea un almacén (201); uno con `inventory.stock.*` consulta el stock (200) y no crea almacenes (403); uno sin permisos no consulta el stock (403). Con `hasPermission` revertido a comparación exacta fallan 2 de 3 (403 en vez de 201 y 200); la tercera pasa con y sin la mutación porque protege contra el exceso de permisos, no contra su falta.
  - **Mutaciones temporales (script, 7), todas revertidas; las huellas de los archivos coinciden con las de antes:** M1 sin el interceptor de permisos → fallan 4; M2 la membresía suspendida cuenta → falla la de suspensión; M3 los roles de otra empresa cuentan → falla la del rol ajeno; M4 GraphQL pide otro permiso → falla la de ocultar la empresa; M5 el token no lleva permisos → fallan las 2 del token; M6 una ruta declara otro permiso que el contrato → falla la prueba de contrato (y 3 de rol); M7 un controlador temporal sin anotación → el guardia lo nombra y una prueba temporal confirmó que el interceptor lo rechaza con 403 aunque la persona pertenezca a la empresa. Los archivos temporales de M7 se borraron.
  - **GREEN final:** `mvn -B test` en la raíz → `BUILD SUCCESS`, **206 pruebas** (13 + 8 + 8 + 75 + 27 + 75; +34 respecto a BIT-022).
  - **Verificación temporal que no se conserva:** el token de quien es dueña de una empresa y `STAFF` en otra llevó `[inventory.stock.read, operational_context.select, *]` y los ids de ambas empresas. Es el origen de ERR-011.
- **Afectaciones:**
  - **API:** quien tiene un rol que no permite la acción recibe 403 con un mensaje de negocio; antes pasaba. Una ruta nueva bajo `/accounts/{…}` o `/companies/{…}` sin `@RequiresPermission` se rechaza, y `RequiredPermissionsContractTest` falla antes de llegar a ejecutarse.
  - **Token:** ya no trae los cinco permisos fijos. Company-management no lo lee para decidir (calcula por petición); lo leen otros módulos.
  - **GraphQL:** una empresa creada después de iniciar sesión ya se ve sin renovar el token, lo que cierra el límite anotado en BIT-022.
  - **Rendimiento:** por petición, una lectura de la empresa y, para un miembro, de su membresía y de sus roles.
  - **Documentación:** `modelo-autorizacion-jcomercy.md` tiene una sección 11 con cómo se aplica hoy. `openapi-company-management-v1.yaml`, el permiso de `suspendAccount`.
  - **Decisiones:** (1) `BRANCH_MANAGER` no puede consultar la empresa, porque el seed V009 le da `branches.read` pero no `companies.read`. **Confirmada por el usuario el 2026-11-03:** el encargado de sucursal no ve la empresa a menos que se le otorgue ese permiso. (2) `inventory.stock.*` incluye `inventory.stock.adjust` e `inventory.stock.negative.enable`; sigue lo aprobado en el plan y **está por confirmar con el negocio**.
  - **Sin verificar:** el comportamiento con Postgres (las pruebas usan H2 y V022 es un `UPDATE` simple); un recorrido real entre las dos aplicaciones (en pruebas, la mitad de company-management y la mitad de inventario se encuentran en el claim `permissions`, no en una llamada de punta a punta); y los miembros se crearon por SQL, porque ninguna ruta crea membresías.
  - **Pendiente:** ERR-011.

### BIT-025 · Workflow de GitHub Actions que corre las pruebas en cada PR (parte A del plan)

- **Qué se hizo:** `.github/workflows/ci.yml` corre `mvn -B -ntp test` en cada PR hacia `main` y en cada push a `main`. Java 21 (Temurin) con caché de Maven, permisos de solo lectura, límite de 15 minutos, cancelación de la corrida anterior del mismo PR, y subida de los reportes de pruebas si algo falla.
- **Cómo se hizo:**
  - **Versiones.** `actions/checkout@v7`, `actions/setup-java@v6` y `actions/upload-artifact@v7`, las últimas mayores según la API de GitHub (v7.0.1, v6.1.0 y v7.0.2). Se leyó el `action.yml` de cada una y existen las entradas que se usan (`distribution`, `java-version`, `cache`, `name`, `path`, `if-no-files-found`). Las tres corren sobre Node 24. El borrador que se mostró en el artefacto decía v4; se cambió por estas.
  - **Medición.** `mvn -B -q test` en local con las dependencias en caché: 1 min 5 s. Por eso el límite de 15 minutos, que deja margen para una descarga completa.
  - **Validación local.** PyYAML cargó el archivo y se comprobaron 9 puntos: disparadores, permisos mínimos, cancelación de corridas viejas, límite de tiempo, Java 21 con caché, el comando de pruebas, la subida solo si falla, y que no hay secretos. No hay `actionlint` instalado. **Un workflow no se puede ejecutar en local, así que no hay un rojo previo.**
  - **Incidente.** El plan decía que la primera corrida sería la del PR #1, pero ese PR se fusionó (`4ff598b`, 2026-11-03 20:00:38 UTC) con la cabeza `bae22a3`, antes de que subiera el commit `fdcef9a` del workflow. `main` no lo tiene, y `gh run list` está vacío: **nunca corrió**. Se abrió el PR #2, de `contracts-v1` hacia `main`, que contiene solo `ci.yml` (45 líneas), para que sea su primera ejecución real.
- **Afectaciones:** cada PR y cada push a `main` muestran verde o rojo, una vez que el workflow esté en `main`. No cambia ningún código ni contrato.
- **Sin verificar:** la corrida real en GitHub (pendiente del PR #2), la versión de Maven del runner, el tiempo en frío, y que el camino rojo funcione (subir los reportes). Exigir el chequeo antes de fusionar es un ajuste de protección de ramas en GitHub, que no se tocó.

### BIT-026 · El login entrega un token de cuenta y la pertenencia a la empresa sale de la base de datos (parte B, fase B1 de ERR-011)

- **Qué se hizo:** `POST /auth/login` y `/auth/refresh` entregan un token de cuenta, que lleva solo la identidad: sin empresas, sucursales ni permisos. `JwtTokenService` sabe emitir también un token de empresa (`issueCompanyToken`), con el claim nuevo `ctx`, que aún no usa ninguna ruta. El control de pertenencia a una empresa deja de leer el claim `companyIds` del token y consulta la base de datos: dueña de la cuenta o membresía activa.
- **Cómo se hizo:**
  - **RED (ejecución).** `PermissionEnforcementIntegrationTest` y `RestOwnershipIntegrationTest`, 3 de 25 fallan: el token del login aún nombraba empresas y permisos; una membresía suspendida se rechazaba por el control de permisos y no por el de pertenencia; y un miembro sin claim recibía 403. **RED (compilación):** `JwtTokenServiceTest` (nueva, 3 pruebas), porque faltaban `issueAccountToken` e `issueCompanyToken`.
  - **GREEN.** Infraestructura de company-management: 76 de 76 (eran 75: se reemplazaron 3 pruebas del token del login por 1, y se añadieron 3 de `JwtTokenServiceTest`). `BUILD SUCCESS` de los módulos de company-management. Un error de compilación de mi prueba (`containsExactly` sobre `List<?>`) se corrigió con un `List<String>` explícito.
  - **Código.** `JwtTokenService`: `issueAccountToken`, `issueCompanyToken` y un método privado común. `AuthController`: login y renovación emiten el token de cuenta y el controlador ya no depende de `PermissionResolver`. `EffectivePermissions.belongsToCompany` (nuevo): dueña o membresía activa, desde la base. `RestOwnershipInterceptor` lo usa en lugar del claim y ya no depende de `CompanyRepositoryPort`.
  - **Pruebas cambiadas.** Las 3 pruebas del token de login por una (`loginTokenIsAnAccountTokenWithoutCompaniesOrPermissions`); las equivalentes del token de empresa llegan en B2. El miembro de ERR-008 ya no lleva claim. La membresía suspendida ahora espera el mensaje de pertenencia, "No tienes acceso a esta empresa…", que es más correcto: una persona suspendida ya no pertenece.
- **Afectaciones:**
  - **API:** el `accessToken` del login ya no nombra empresas ni permisos. Las rutas de empresa siguen aceptando el token de cuenta hasta B3.
  - **Regresión temporal:** entre B1 y B2, un token de login real **no abre inventario**, porque ya no nombra empresas. Hoy no hay clientes. Se recupera en B2, con el token de empresa.
  - **Código que queda sin uso:** `PermissionResolver` (lo retoma B2) y `JwtAuthorizationService.canAccessCompany` con el claim de `JwtContext` (solo lo ejercita `JwtContextTest`); se limpian en B3.
  - **Sin verificar:** no se ejecutó la suite de inventario en esta fase, porque no cambió; se ejecuta completa en B6.

### BIT-027 · «Tus empresas» y entrar a una empresa entregan el token de esa empresa (parte B, fase B2 de ERR-011)

- **Qué se hizo:** dos rutas nuevas, `GET /api/v1/accounts/{id}/company-accesses` (las empresas que la cuenta posee y aquellas donde es miembro) y `POST …/company-accesses/{targetCompanyId}/session` (entra a una y entrega el token de esa empresa). El token nombra solo esa empresa, con las sucursales y los permisos que la persona tiene en ella, y nunca los de otra. Es el reproductor permanente de ERR-011.
- **Cómo se hizo:**
  - **Diseño.** `CompanyAccessService` (nuevo) lista y entra. La dueña recibe `*` y todas las sucursales activas de la empresa; un miembro, los permisos de sus roles en esa empresa y solo las sucursales que tiene asignadas. Una empresa ajena responde lo mismo que una que no existe: 403 con el mensaje de pertenencia, que ahora es una constante pública de `RestOwnershipInterceptor`. Un miembro suspendido no entra ni aparece en la lista. `EffectivePermissions` expone `ownsTheCompany`, `rolesInCompany` y `activeMembershipCompanyIds`, y `PermissionResolver` se eliminó porque quedó sin uso (`git rm`).
  - **Trampa evitada.** La variable de la empresa en la ruta de entrada se llama `targetCompanyId` y no `publicCompanyId`. Con ese nombre, `RestPermissionInterceptor` trataría la ruta como una ruta de empresa y un miembro, sin ese permiso en su rol, no podría entrar a su propia empresa.
  - **RED (ejecución).** `CompanyAccessIntegrationTest` (nueva, 9 pruebas): 9 de 9 fallan con 404, porque las rutas no existían.
  - **GREEN.** 9 de 9. Infraestructura de company-management: 85 de 85 (eran 76), con `OpenApiContractTest` y `RequiredPermissionsContractTest` incluidos: las rutas nuevas ya están en el contrato (`listCompanyAccesses`, `enterCompany`, esquemas `CompanyAccess` y `CompanySession`) y sus permisos, `accounts.company_accesses.read` y `accounts.company_accesses.enter`, coinciden.
  - **Prueba que ajusté antes de las mutaciones.** La segunda sucursal del fixture no estaba activa, así que dar a un miembro «todas las sucursales activas» habría pasado igual. Se activó. Con eso la mutación M2 se detecta.
  - **Mutaciones temporales (script, 7), todas revertidas; las huellas de los archivos coinciden con las de antes:** M1 el token lleva `*` aunque sea miembro → falla la prueba de ERR-011; M2 un miembro recibe todas las sucursales activas → falla la de sucursales asignadas; M3 entrar sin comprobar pertenencia → fallan las 2 de rechazo; M4 la lista incluye membresías suspendidas → falla la de la lista; M5 la lista pierde los roles → falla la de la lista; M6 el token sin `ctx` → fallan 2 de acceso y `JwtTokenServiceTest`; M7 la ruta declara otro permiso que el contrato → falla `RequiredPermissionsContractTest`.
- **Afectaciones:**
  - **API:** dos rutas nuevas bajo `/accounts/{id}`. Solo la propia cuenta las usa; otra cuenta recibe 403 por el control de pertenencia.
  - **Recupera lo que B1 quitó:** con un token de empresa, inventario vuelve a abrirse con un login real: el token trae `companyIds`, `branchIds` y `permissions`, que es todo lo que inventario lee.
  - **Rendimiento:** entrar hace unas 5 lecturas; listar, 2 más por cada empresa donde la persona es miembro.
  - **Sin verificar:** no se probó el token de empresa contra inventario en esta fase; se prueba en B6 con la suite completa y una prueba de punta a punta del claim. El estado de la empresa (`CONFIGURING`, `ACTIVE`…) no limita la entrada: quien la creó necesita entrar para configurarla.

### BIT-028 · Cada ruta exige el token que le corresponde: el de la cuenta o el de esa empresa (parte B, fase B3 de ERR-011)

- **Qué se hizo:** las rutas bajo `/accounts/{id}` exigen el token de cuenta y rechazan el de una empresa; las rutas bajo `/companies/{id}` exigen el token de **esa** empresa y rechazan el de cuenta y el de otra empresa. GraphQL aplica lo mismo: `companiesByAccount` solo al token de cuenta y `company` solo al token de esa empresa. Un token de empresa robado ya no administra la cuenta ni lista las demás empresas. Se elimina el código del claim `companyIds` que B1 dejó sin uso.
- **Cómo se hizo:**
  - **Diseño.** `JwtAuthenticationFilter` lee el claim `ctx` y lo deja en `JwtContext(accountId, companyContext)`; sin `ctx` es token de cuenta. Un `ctx` que no sea texto o venga en blanco deja la petición sin autenticar (401). `RestOwnershipInterceptor` comprueba, en este orden: (1) que la cuenta sea la del token (`ACCOUNT_DENIED`); (2) en rutas de cuenta, que el token sea de cuenta (`ACCOUNT_ONLY`); (3) en rutas de empresa, que el token sea el de esa empresa (`COMPANY_NOT_CHOSEN` si trae el de cuenta, `OTHER_COMPANY_SESSION` si trae el de otra); (4) que la persona pertenezca a la empresa según la base de datos (`COMPANY_DENIED`). El tipo de token se revisa antes de buscar la empresa, así la respuesta no dice cuáles existen. `EffectivePermissions.canInAccount` y `canInCompany` (las usa GraphQL) exigen el mismo tipo. Los tres mensajes nuevos no mencionan «token»: hablan de «tus empresas» y de «tu cuenta».
  - **Código eliminado:** `JwtAuthorizationService.canAccessCompany`, `JwtContext.canAccessCompany` y `JwtContext.claimValues`, y los campos `companyIds` y `branchIds` del record. `PermissionResolver` ya había salido en BIT-027.
  - **RED (ejecución).** `TokenKindEnforcementIntegrationTest` (nueva): 5 de 7 fallan, con `200` donde se esperaba `403` y GraphQL entregando la lista y la empresa; las otras 2 ya pasaban y quedan de guardia.
  - **GREEN.** 7 de 7, y `JwtContextTest` reescrita, 5 de 5. Al correr el módulo completo con el código nuevo, **35 de 94 pruebas existentes fallaron con `403`**, todas por el mismo motivo: su montaje llamaba a rutas de empresa con el token de la cuenta. Es el cambio rompiente del plan. Se ajustaron 4 clases (`CompanyIntegrationTest`, `CompanyAccessIntegrationTest`, `PermissionEnforcementIntegrationTest`, `RestOwnershipIntegrationTest`) con una ayuda común, `RestWorld.enter`: solo cambia **con qué token** se llama. En `RestOwnershipIntegrationTest`, quien no pertenece usa un token fabricado que nombra la empresa, para seguir probando que la pertenencia la decide la base y no el token. **Una aserción sí cambió:** la de «el token del login no sirve en la empresa de otro» esperaba `COMPANY_DENIED` y ahora espera `COMPANY_NOT_CHOSEN`, porque el token de cuenta se rechaza antes por su tipo.
  - **Prueba escrita después del código.** `aTokenWithAMalformedCompanyContextIsNotAccepted` se escribió cuando la guarda del filtro ya existía, sin un rojo previo. Se validó con la mutación M8.
  - **Mutaciones temporales (script, 10), todas detectadas y revertidas; las huellas de los cuatro archivos coinciden con las de antes:** M1 las rutas de empresa aceptan cualquier token → caen 3; M2 el token de una empresa vale en cualquiera → caen 3; M3 las rutas de la cuenta aceptan el token de empresa → cae 1; M4 GraphQL entrega la lista de la cuenta a cualquier token → cae 1; M5 GraphQL entrega la empresa a cualquier token → cae 1; M6 el filtro ignora `ctx` → caen 40; M7 la pertenencia deja de comprobarse en la base → caen 8; M8 el filtro acepta un `ctx` malformado → cae la prueba del `ctx` malformado; M9 los mensajes de tipo van invertidos → caen 3; M10 se busca la empresa antes de revisar el tipo (revelaría cuáles existen) → caen 2.
  - **GREEN final:** `mvn -B -ntp test` en la raíz → `BUILD SUCCESS`, **226 pruebas** (13 + 8 + 8 + 95 + 27 + 75; +10 respecto a BIT-027: 8 de la clase nueva y 2 más en `JwtContextTest`).
- **Afectaciones:**
  - **API (rompiente):** quien llame a rutas de empresa con el token del login recibe 403 y debe entrar antes con `POST /accounts/{id}/company-accesses/{empresa}/session`. Las rutas de cuenta rechazan el token de empresa: para volver a la cuenta se usa el token de cuenta. Mismo `403` y código `INSUFFICIENT_PERMISSIONS`; tres mensajes nuevos. Hoy no hay clientes.
  - **Renovar la sesión:** `/auth/refresh` recibe el refresh token y siempre emite un token de cuenta, por lo que un token de empresa no sirve para obtener uno de cuenta. Está leído en el código; no hay una prueba que lo ejerza.
  - **GraphQL:** con el token equivocado, `company` responde `null` y `companiesByAccount`, una lista vacía.
  - **Inventario:** sin cambios de código. Su suite (27 + 75) pasa, pero sus pruebas fabrican sus propios tokens; el recorrido real de iniciar sesión, entrar a una empresa y llamar a inventario sigue sin probarse de punta a punta (B6).
  - **Contrato y documentación:** no se actualizó el OpenAPI ni `modelo-autorizacion-jcomercy.md`; es B5. Las pruebas de contrato pasan porque el conjunto de rutas no cambió.
  - **Sin eliminar, fuera de alcance:** `JwtTokenService.issue(...)` (dos sobrecargas) ya no lo usa producción; solo lo usan tres pruebas para fabricar tokens.
  - **Pendiente:** ERR-011 sigue ABIERTO hasta B5.

### BIT-029 · Contraseña opcional por empresa, con bloqueo tras cinco intentos fallidos (parte B, fase B4 de ERR-011)

- **Qué se hizo:** cada persona puede ponerle, si quiere, una contraseña propia a su acceso a una empresa. Con ella, entrar la pide; cinco intentos fallidos bloquean ese acceso quince minutos, y el contador vive en la base de datos. Rutas nuevas: `PUT` y `DELETE` sobre `/accounts/{id}/company-accesses/{empresa}/password`; el `POST …/session` acepta un cuerpo opcional `{password}`; y «Tus empresas» marca con `passwordProtected` los accesos protegidos. Sin contraseña, nada cambia. La contraseña no sustituye los permisos: solo protege la puerta.
- **Cómo se hizo:**
  - **Reglas** (las del plan aprobado más la decisión 3): se guarda solo la huella bcrypt; cambiarla exige la actual; **quitarla exige la contraseña de la cuenta**, que es la salida si se olvidó la de la empresa; la nueva debe tener al menos 8 caracteres y ser distinta a la de la cuenta; equivocarse al entrar, al cambiar o al quitar gasta el **mismo** contador, para que ninguna de las tres vías sirva para adivinar; bloqueado, ni la contraseña correcta entra; entrar bien o pasar el bloqueo lo borra. Quien no pertenece a la empresa recibe el mismo `403` de siempre, antes de tocar nada.
  - **Respuestas** (el plan no las fijaba; las elegí yo): contraseña ausente o equivocada, `403` con `COMPANY_PASSWORD_REQUIRED` o `COMPANY_PASSWORD_INVALID`, y el mensaje dice cuántos intentos quedan; contraseña de cuenta ausente o equivocada al quitar, `403` con `ACCOUNT_PASSWORD_REQUIRED` o `ACCOUNT_PASSWORD_INVALID`; bloqueo, `429` con `COMPANY_ACCESS_LOCKED` y `Retry-After` en segundos. Ausente no gasta intento; equivocada sí.
  - **Código:** `V023` (tabla `company_access_password`, única por persona y empresa), `CompanyAccessPasswords` (el almacén y las reglas), `CompanyAccessPasswordException`, y cambios en `CompanyAccessService`, `CompanyAccessController` y `GlobalExceptionHandler`. Cada paso del contador es una sentencia propia, sin transacción compartida, para que el intento fallido quede guardado aunque la petición termine en error; el incremento es atómico (`failed_attempts + 1`).
  - **RED (ejecución).** `CompanyAccessPasswordIntegrationTest` (nueva): 16 de 16 fallan, 15 con `404` porque las rutas no existían y 1 por la falta de `passwordProtected`.
  - **GREEN.** 16 de 16. Al correr el módulo entero fallaron 3 pruebas de contrato (`OpenApiContractTest` y `RequiredPermissionsContractTest`), como se esperaba, porque el OpenAPI no describía las rutas nuevas; se actualizó `openapi-company-management-v1.yaml` (rutas, cuerpo de `enterCompany`, tres esquemas de petición, respuesta `AccessLocked` y `passwordProtected`) y quedó en 111 de 111. Esas pruebas exigen además 400 y 415 en toda operación con cuerpo, y se declararon.
  - **Hueco encontrado antes de mutar:** ninguna prueba comprobaba que al bloquearse el contador vuelve a cero, y sin eso bastaría un solo fallo para bloquear de nuevo. Se añadió esa aserción; la mutación M18 lo confirma.
  - **Mutaciones temporales (script, 18), todas detectadas y revertidas; las huellas de los tres archivos coinciden con las de antes:** M1 el bloqueo llega a los 6 intentos → caen 7; M2 dura 1 minuto → cae 1; M3 un acceso bloqueado no se rechaza → caen 5; M4 el fallo no se anota → caen 8; M5 entrar bien no borra el contador → caen 2; M6 cambiar no exige la actual → caen 3; M7 quitar acepta la contraseña de la empresa → cae 1; M8 se acepta la igual a la de la cuenta → caen 2; M9 se acepta de menos de 8 caracteres → caen 2; M10 se guarda sin cifrar → caen 8; M11 el registro incluye la contraseña → cae 1; M12 poner no comprueba la pertenencia → caen 2; M13 la lista no marca los accesos protegidos → caen 3; M14 entrar no pide la contraseña → caen 9; M15 el bloqueo no envía `Retry-After` → cae 1; M16 quitar sin la contraseña de la cuenta no se pide → cae 1; M17 el bloqueo ya pasado se sigue respetando → caen 2; M18 al bloquearse el contador no vuelve a cero → cae 1.
  - **GREEN final:** `mvn -B -ntp test` en la raíz → `BUILD SUCCESS`, **242 pruebas** (13 + 8 + 8 + 111 + 27 + 75; +16 respecto a BIT-028).
- **Afectaciones:**
  - **API (aditiva):** dos rutas nuevas, un cuerpo opcional y un campo nuevo en la lista; quien no use contraseñas no nota nada. Códigos nuevos: `COMPANY_PASSWORD_REQUIRED`, `COMPANY_PASSWORD_INVALID`, `ACCOUNT_PASSWORD_REQUIRED`, `ACCOUNT_PASSWORD_INVALID` (403) y `COMPANY_ACCESS_LOCKED` (429).
  - **Datos:** tabla nueva `company_management.company_access_password`. Guarda solo la huella; ninguna contraseña llega al registro (lo comprueba una prueba que captura la salida).
  - **Contrato:** permisos nuevos `accounts.company_accesses.password.set` y `accounts.company_accesses.password.remove`. No se siembran en ningún rol: solo la propia cuenta usa estas rutas y dentro de lo suyo puede todo. El resto de la documentación (`modelo-autorizacion-jcomercy.md`) queda para B5.
  - **Inventario y GraphQL:** sin cambios.
  - **Riesgos aceptados o no cubiertos:**
    - **El bloqueo se puede usar como arma** (ya advertido en el plan): quien tenga tu token de cuenta puede fallar a propósito y dejarte quince minutos fuera de una empresa.
    - **Poner la primera contraseña no pide la de la cuenta** (el plan no lo exige): quien tenga tu sesión de cuenta podría proteger un acceso y dejarte fuera. La salida es quitarla con la contraseña de la cuenta.
    - **La contraseña de la cuenta se puede probar por el `DELETE`**, pero solo con el contador del acceso y solo si ese acceso tiene contraseña. El inicio de sesión no tiene límite de intentos; ya era así y no se tocó.
    - **`DELETE` con cuerpo:** OpenAPI 3.1 lo permite, pero algunos clientes y proxies descartan el cuerpo de un `DELETE`. Sin cuerpo, la respuesta es `ACCOUNT_PASSWORD_REQUIRED`, no un fallo.
  - **Sin verificar:** el comportamiento con Postgres (todo corre con H2; el SQL es estándar); dos intentos simultáneos de verdad (el incremento es atómico, pero no hay prueba de concurrencia); un reinicio real de la aplicación (se comprueba que el contador está en la base, no un reinicio); y la espera de quince minutos reales (se simula moviendo `locked_until`).

### BIT-030 · Documentación del token por empresa y cierre de ERR-011 (parte B, fase B5)

- **Qué se hizo:** se puso al día la documentación que describía el token anterior: el OpenAPI (qué clase de token entrega cada ruta y cuándo responde 403), la sección 11 de `modelo-autorizacion-jcomercy.md` y el catálogo de interfaces. ERR-011 pasa a RESUELTO.
- **Cómo se hizo:** solo documentación, sin código. En `openapi-company-management-v1.yaml`: una sección «Cómo se autentica» en la descripción del contrato, la descripción de `bearerAuth`, qué entregan `login` y `refresh` (un token de cuenta, y que renovar no renueva el de una empresa) y los casos de la respuesta `Forbidden` por clase de token. En `modelo-autorizacion-jcomercy.md` sección 11: se reemplazó la viñeta del token con permisos mezclados y su «límite conocido (ERR-011)» por las dos clases de token, la regla de cada ruta, que el token no decide si la persona sigue perteneciendo, la contraseña por empresa, el límite que sí queda y las membresías por API como pendiente. En `catalogo-endpoints-company-management.md`: la convención de qué token va en cada ruta y la sección 3.3 con las cuatro rutas de «Tus empresas» y la contraseña. En esta bitácora: el estado de ERR-011, su «Cómo se resolvió» y lo que no cubre.
  - **Verificación.** Al no haber código no hay RED. El YAML se cargó con PyYAML sin error y `mvn -B -ntp test` en la raíz terminó en `BUILD SUCCESS` con las mismas **242 pruebas**; `OpenApiContractTest` y `RequiredPermissionsContractTest` leen este YAML y pasan.
- **Afectaciones:** ninguna sobre el código ni sobre el conjunto de rutas. Cambia lo que quien consuma el contrato lee sobre qué token usar.
- **Sin revisar:** `contrato-openapi-company-management-v1.md`, `informe-validacion-implementacion-company-management.md`, `diseno-interfaces-company-management.md` y las órdenes de trabajo solo los busqué por palabras clave y no los leí enteros. El primero es la prosa de diseño anterior a la implementación y habla de un `access_token` con ramas y contexto operativo; es probable que no coincida con el flujo actual. Tampoco se probó el OpenAPI contra un cliente real.
- **Pendiente:** B6 (la prueba de punta a punta contra inventario) y la parte C (acotar `BRANCH_MANAGER`).

### BIT-031 · Prueba de punta a punta del token por empresa contra inventario (parte B, fase B6)

- **Qué se hizo:** `e2e/token-por-empresa/` arranca company-management e inventario como **procesos reales**, recorre con HTTP el caso de ERR-011 (iniciar sesión, entrar a una empresa, llamar a inventario con ese token) y los detiene al terminar. `ejecutar.sh` construye, arranca, verifica y limpia; `verificar.py` hace las 18 verificaciones. Cierra lo único que ERR-011 dejaba sin ejercitar: hasta aquí las pruebas de inventario fabricaban sus propios tokens.
- **Cómo se hizo:**
  - **Por qué un script y no una prueba JUnit.** Son dos aplicaciones independientes: ningún módulo depende del otro, y las dos traen `application.yml` y `db/migration` en la misma ruta del classpath, así que no caben en una sola JVM de pruebas sin refactorizar. Se descartó ese refactor (por ejemplo, mover el acuerdo de claims a `jcomercy-core`) por quedar fuera de alcance; queda anotado como mejora posible.
  - **Montaje.** Dos cuentas: Alice, dueña de la empresa A, y Bob, dueño de la B. Alice se hace personal (`STAFF`) de B con su sucursal asignada, por SQL sobre una base H2 en archivo con `AUTO_SERVER`, porque ninguna ruta crea membresías. Cada dueño crea su empresa y su sucursal activa, y vuelve a entrar para que el token lleve esa sucursal.
  - **Qué se verificó (18):** el token del login no nombra empresas ni permisos; el de Alice en A nombra solo A y lleva `*`; el de Alice en B nombra solo B y **no** lleva `*`. En inventario: el token de cuenta recibe 403 al consultar stock y crear almacenes; el de A abre A (200 y 201) y recibe 403 en B; el de Alice en B consulta el stock (200) pero recibe **403 al crear almacenes y al ajustar stock**. Control: el dueño de B sí crea almacén (201) y pasa el control de permisos al ajustar.
  - **Contraste.** Se fabrica el token que se emitía antes de ERR-011 (`*` y las dos empresas) y se prueba contra inventario: Alice crea un almacén en B (201) y pasa el control de permisos para ajustar. Es la prueba de que los 403 del token nuevo se deben al token y no al montaje.
  - **Mutación real.** Se cambió temporalmente `CompanyAccessService.enter` para conceder `*` en cualquier empresa, se reconstruyó y se corrió el recorrido completo: **cayeron 4 de 18** (el token de Alice en B lleva `*`, y crear almacén y ajustar stock dejan de dar 403; la cuarta es un efecto en cascada sobre Bob). Se restauró el archivo con la misma huella de antes (`e964fbb…`), se reconstruyó y volvió a dar 18 de 18.
  - **Lo que encontró la primera ejecución.** Falló 1 de 18, y era un defecto de mi propio script: el almacén del contraste daba 409 porque la sucursal ya tenía un predeterminado. En el registro de inventario se ve que el token antiguo sí pasó el control de permisos; se corrigió creando el almacén como no predeterminado.
  - **Dónde vive.** `.gitignore` ignora `scripts/` (heredado de la plantilla de Clinerya, junto a `nginx.conf` y `postman/`), así que la prueba está en `e2e/`, que sí se versiona.
  - **GREEN final:** `ejecutar.sh` → 18 de 18, sin puertos ni procesos sobrantes (tarda unos minutos, sobre todo en construir; no se cronometró); `mvn -B -ntp test` en la raíz → `BUILD SUCCESS`, **242 pruebas**, sin cambios respecto a BIT-029 porque no se tocó código Java.
- **Afectaciones:**
  - **Código y contrato:** ninguno. Solo se añade `e2e/` y se actualiza la documentación.
  - **Límite que pasa de inferido a verificado:** tras suspender la membresía de Alice en B, company-management ya no la deja entrar (403), pero inventario sigue aceptando el token de B que ya tenía (200) hasta que expire, como máximo una hora.
  - **Cómo se corre:** `e2e/token-por-empresa/ejecutar.sh [--sin-construir]`. Necesita Java 21, Maven y python3, y los puertos 18080 y 18081 libres. Funciona con el secreto local por defecto de las dos aplicaciones; si se cambia `SECURITY_JWT_SECRET`, hay que exportarlo.
  - **Riesgo operativo que deja ver:** las dos aplicaciones deben compartir el secreto del JWT. Si difieren, inventario rechaza todo token de company-management. No se probó ese caso.
  - **Sin verificar:** Postgres (todo corre con H2); RabbitMQ (las aplicaciones corrieron sin él, así que el Outbox no se ejercitó); y que el script no está en el CI de GitHub Actions: un cambio que rompa el acuerdo de claims entre módulos solo se detecta si alguien lo ejecuta.
- **Pendiente:** la parte C (acotar `BRANCH_MANAGER`, migración `V024`).

### BIT-032 · El encargado de sucursal recibe y consulta mercancía, pero no ajusta el stock (parte C)

- **Qué se hizo:** la migración `V024` deja al rol `BRANCH_MANAGER` con `inventory.stock.read` e `inventory.stock.write` y le quita `inventory.stock.adjust` e `inventory.stock.negative.enable`. El resto de su rol y los demás roles del sistema no cambian. Cierra la decisión (2) que BIT-024 dejó «por confirmar con el negocio» y que se aprobó como decisión 4 del plan.
- **Cómo se hizo:**
  - **Origen.** V022 le dio al encargado `inventory.stock.*`, que cubre los cuatro permisos de stock que inventario exige: `read`, `write`, `adjust` y `negative.enable`.
  - **Migración nueva y no edición de V022**, porque V022 ya pudo aplicarse en otras bases. Es un `UPDATE` por `public_role_id = 'rol_sys_branch_manager'`, del mismo estilo que V022. Conserva `branches.read`, `branches.update`, `operations.*`, `inventory.warehouses.read` e `inventory.products.read`. **Sobrescribe el rol entero**: un cambio hecho a mano a ese rol del sistema se perdería.
  - **RED (ejecución).** `BranchManagerDefaultPermissionsIntegrationTest` (nueva, 3 pruebas): 2 de 3 fallan, porque el token del encargado traía `inventory.stock.*` y `negative.enable` daba `true`. La tercera, «los otros roles conservan lo suyo», ya pasaba y queda de guarda.
  - **GREEN.** 3 de 3; `company-management-infra`, 114 de 114 (eran 111). Ninguna prueba existente se rompió.
  - **Hueco encontrado antes de mutar:** la prueba no comprobaba que el encargado conserva `operations.*`, y la migración promete no tocar el resto de su rol. Se añadió; la mutación M6 lo confirma.
  - **Mutaciones temporales sobre la migración (script, 7), todas detectadas y revertidas; la huella coincide con la de antes (`bec3297…`):** M1 sin `WHERE`, actualiza todos los roles → caen 3; M2 conserva `adjust` → cae 1; M3 conserva el stock negativo → caen 2; M4 vuelve a `inventory.stock.*` → caen 2; M5 pierde `inventory.stock.write` → caen 2; M6 pierde `operations.*` → cae 1; M7 actualiza otro rol → caen 3.
  - **De punta a punta.** `e2e/token-por-empresa` pasa de 18 a **24 verificaciones**: Carla, `BRANCH_MANAGER` de la empresa B con su sucursal asignada, recibe un token con `inventory.stock.read` e `inventory.stock.write` y sin `adjust`, `negative.enable` ni comodines de stock. En inventario real consulta el stock (200), **recibe mercancía (201)** y **recibe 403 al ajustarlo**; el dueño de B sí ajusta lo recibido (201). Para eso el script ahora crea un almacén activo, una ubicación y un producto.
  - **Mutación real de punta a punta.** Con la migración puesta de nuevo en `inventory.stock.*`, se reconstruyó y se corrió el recorrido: **cayeron 3 de 24** y inventario respondió **201 al ajuste del encargado**, que es el daño que esta fase evita. Restaurado el archivo (misma huella) y reconstruido, vuelve a 24 de 24.
  - **GREEN final:** `mvn -B -ntp test` en la raíz → `BUILD SUCCESS`, **245 pruebas** (13 + 8 + 8 + 114 + 27 + 75; +3).
- **Afectaciones:**
  - **Comportamiento:** quien ya era encargado y ajustaba stock deja de poder hacerlo cuando recibe un token nuevo. Hoy no hay clientes. Los tokens ya emitidos con `inventory.stock.*` siguen valiendo hasta que expiren (una hora).
  - **Datos:** `V024` modifica una fila de `company_management.role`.
  - **Documentación:** la sección 11 de `modelo-autorizacion-jcomercy.md` dice ahora qué recibe cada rol del sistema en inventario.
  - **Límite importante:** «cada empresa podrá concedérselo con un rol propio» **todavía no se puede hacer por la API**. Las rutas para crear roles y membresías están en el contrato pero no existen; la prueba lo demuestra insertando el rol directamente en la base. Hasta que existan, nadie puede devolverle el permiso de ajustar a un encargado sin tocar la base.
  - **Sin verificar:** Postgres (todo corre con H2); el stock negativo de punta a punta (se prueba que el permiso no llega, pero no se ejercitó en inventario una salida que deje el saldo en negativo); y el script sigue sin correr en el CI.
- **Pendiente:** las rutas de roles y de membresías, que son un plan propio.

### BIT-033 · Las dos aplicaciones corren sobre PostgreSQL real en las pruebas (perfil `postgres`, fase P1)

- **Qué se hizo:** un perfil Maven `postgres` (`mvn -Ppostgres test`) hace que las pruebas de Spring de `company-management-infra` e `inventory-infra` usen un PostgreSQL 16 real en un contenedor en lugar de H2, y una prueba de humo por módulo comprueba que la aplicación arranca, que Flyway aplica todas las migraciones y que Hibernate valida el esquema. Es la fase P1 del plan «Postgres, RabbitMQ y rutas de roles y membresías». La prueba de humo encontró un defecto real: ERR-013.
- **Cómo se hizo:**
  - **Rama nueva** `feat/pruebas-postgres`, desde `main` (el PR 4 ya estaba fusionado).
  - **Mecanismo.** `PostgresTestDatabase` (en cada módulo, en `src/test`) es un `ApplicationContextInitializer` registrado en `META-INF/spring.factories`. Si la propiedad `jcomercy.test.db` vale `postgres`, arranca un solo contenedor `postgres:16-alpine` por ejecución y reemplaza la URL, el usuario, la clave, el driver y el dialecto del `application.yml`, que traían H2 fijos. Sin la propiedad no hace nada. Así las pruebas existentes se podrán correr contra Postgres sin tocarlas (fase P2). El perfil del `pom.xml` raíz solo pasa la propiedad a Surefire. Está duplicado por módulo porque los módulos son independientes entre sí.
  - **RED (ejecución).** Con la propiedad pero sin la infraestructura, `PostgresSmokeIntegrationTest` falla en los dos módulos con `expected: "PostgreSQL" but was: "H2"`.
  - **Primer GREEN fallido, causa distinta.** Con la versión de Testcontainers que trae Spring Boot 3.3.4 (1.19.8), el contenedor no arranca: «Could not find a valid Docker environment», con `Status 400` y una respuesta vacía al detectar el motor. El Docker de esta máquina es 29.8.2 (API mínima 1.40). Con Testcontainers 1.21.4 funciona; se fijó `testcontainers.version` en el `pom.xml` raíz. No se investigó por qué falla la versión anterior más allá de eso.
  - **Segundo GREEN fallido: ERR-013.** Con Docker ya funcionando, las dos aplicaciones fallan al arrancar con `FlywayException: Unsupported Database: PostgreSQL 16.15`. Se agregó `flyway-database-postgresql` a ambos `pom.xml`.
  - **GREEN.** `mvn -B -ntp -Ppostgres test -Dtest=PostgresSmokeIntegrationTest` → `BUILD SUCCESS`, 1 de 1 en cada módulo. Versiones resueltas: Flyway 10.10.0 y `flyway-database-postgresql` 10.10.0 (gestionadas por Spring Boot), Testcontainers 1.21.4.
  - **La suite normal no cambia.** `mvn -B -ntp test` en la raíz, sin el perfil → `BUILD SUCCESS`, **247 pruebas** (13 + 8 + 8 + 115 + 27 + 76; +2), con 2 omitidas: las pruebas de humo, que solo corren con el perfil. Sin fallas y sin necesitar Docker.
  - **Limpieza.** Terminada la ejecución no quedó ningún contenedor de Postgres ni de Testcontainers (`docker ps -a`).
- **Afectaciones:**
  - **Producción:** `flyway-database-postgresql` entra como dependencia normal en los dos módulos y por tanto en los jars de ejecución.
  - **Pruebas:** con `-Ppostgres` hace falta Docker; la primera vez se descarga la imagen de Postgres (unos 106 MB). Sin el perfil nada cambia.
  - **Mantenimiento:** `testcontainers.version` reemplaza la que gestiona Spring Boot; al subir de versión de Spring Boot hay que revisar si hace falta.
  - **Datos y contratos:** ninguno cambia.
- **Sin verificar:**
  - Solo se comprobó que las aplicaciones arrancan y migran en Postgres. **El resto de las pruebas no se ha corrido contra Postgres (fase P2, hecha en BIT-034)**; a la vista, `InventoryMigrationTest` compara `table_schema = 'INVENTORY'` en mayúsculas, propio de H2, y se espera que falle ahí. No se ha ejecutado.
  - El CI sigue corriendo solo con H2 (fase P4).
  - No se probó la concurrencia (bloqueos, contador de intentos, reservas), que es lo que H2 más puede esconder (fase P3).
- **Pendiente:** P3 y P4 (P2 está en BIT-034), y después los frentes de RabbitMQ y de roles y membresías.

### BIT-034 · La suite completa corre en PostgreSQL real (fase P2)

- **Qué se hizo:** se corrieron las 247 pruebas del proyecto con `-Ppostgres`, sin tocarlas. Pasaron 246; falló una, que no expresaba un defecto de la aplicación sino que solo valía en H2 (ERR-014). Corregida esa prueba, la suite completa pasa en PostgreSQL 16 real y en H2.
- **Cómo se hizo:**
  - **RED (primera corrida).** `mvn -B -ntp -Ppostgres -fae test` → 246 de 247. Falla `InventoryMigrationTest.flywayCreatesInventoryCoreTables` con `expected: 13 but was: 0`: la prueba consulta `information_schema` con `table_schema = 'INVENTORY'` en mayúsculas, y PostgreSQL guarda `inventory`. Es la única consulta a `information_schema` del repositorio.
  - **Comprobación de que corrió en Postgres.** 0 conexiones a H2 y 8 a PostgreSQL en el registro, 2 contenedores (uno por módulo) y ningún `PSQLException`.
  - **Primer intento de corrección, equivocado.** Se cambió a `lower(table_schema) = 'inventory'` suponiendo que bastaba. La suite completa, corrida en las dos bases, mostró que daba **14 en ambas**, y la prueba pasó a fallar también en H2, donde antes pasaba. La tabla de más es `flyway_schema_history`: en H2 las tablas de la aplicación viven en el esquema `INVENTORY` y el historial de Flyway en otro, `inventory` en minúsculas, así que antes no se contaba; en PostgreSQL comparten esquema. Lo uno se deduce de que la consulta exacta daba 13 en H2 y la de minúsculas, 14; lo otro, de que excluir ese nombre devuelve 13 en las dos.
  - **Corrección.** Se compara en minúsculas y se excluye `flyway_schema_history`: el 13 siempre fueron las tablas de la aplicación. Un solo archivo: `InventoryMigrationTest.java`.
  - **GREEN.** La prueba sola: 1 de 1 en H2 y 1 de 1 en PostgreSQL. Suite completa: con `-Ppostgres`, `BUILD SUCCESS`, **247 de 247**, ninguna omitida (13 + 8 + 8 + 115 + 27 + 76); sin el perfil, `BUILD SUCCESS`, 247 con 2 omitidas (las pruebas de humo). En PostgreSQL pasan, entre otras, las 16 del bloqueo por intentos fallidos de la contraseña de empresa, las 20 de reservas de stock y las del token por empresa.
- **Afectaciones:**
  - **Código de producción:** ninguno cambia en esta fase. Solo cambia una prueba.
  - **Advertencia que queda:** con el perfil, Hibernate avisa (`HHH90000025`) de que no hace falta fijar el dialecto de PostgreSQL. Es el inicializador de pruebas quien lo fija, porque el `application.yml` trae `H2Dialect`. No afecta al resultado.
  - **Alcance de la evidencia:** las pruebas ejercitan lo que ya probaban. Que pasen en PostgreSQL demuestra que el SQL, los tipos y las restricciones se comportan igual, no que la **concurrencia** lo haga: los bloqueos (`findForUpdate`), el contador de intentos fallidos con peticiones simultáneas y las reservas de stock en paralelo no se han ejercitado con varias conexiones a la vez (fase P3).
  - **CI:** sigue corriendo solo con H2 (fase P4); nada impide que el perfil `postgres` se rompa sin que nadie lo vea.
- **Pendiente:** P3 (hecha en BIT-035) y P4.

### BIT-035 · Pruebas de concurrencia y cuatro defectos que destapan (fase P3)

- **Qué se hizo:** nueve pruebas de concurrencia nuevas en tres clases, que lanzan varias peticiones a la vez. Destaparon **cuatro defectos reales, iguales en H2 y en PostgreSQL** (ERR-015 a ERR-018), y los cuatro quedaron corregidos. Antes de esto, la única prueba con hilos de todo el proyecto era la de dos reservas simultáneas, y ninguna probaba company-management. Un quinto hallazgo: **ninguna prueba del repositorio usaba productos con seriales**, así que el generador de seriales no tenía cobertura alguna. También se restauró el separador y el encabezado `## Errores`, que se borraron sin querer al escribir BIT-034.
- **Cómo se hizo:**
  - **`CompanyAccessConcurrencyIntegrationTest` (2).** Una ráfaga de 20 entradas con contraseña equivocada, midiendo cuántas contraseñas se verifican de verdad (se espía el cifrador, porque la respuesta de cada petición no basta para saberlo), y 6 primeras contraseñas puestas a la vez.
    - **RED:** las 20 peticiones respondieron **500** con `HikariPool-1 - Connection is not available, request timed out after 30000ms (total=10, active=10, idle=0, waiting=18)` y la prueba tardó 40 s (ERR-015). Con ese defecto resuelto, el siguiente RED fue `Expecting actual: 20L to be less than or equal to: 5L` (ERR-016).
    - **Correcciones:** ERR-015, `spring.jpa.open-in-view: false` en el `application.yml` de company-management, como ya tenía inventario. ERR-016, `CompanyAccessPasswords` reserva el intento con una sola sentencia antes de verificar (`claimAttempt`) y `failure()` solo lee en qué quedó el contador.
    - **GREEN:** `CompanyAccessConcurrencyIntegrationTest` 2 de 2, `CompanyAccessPasswordIntegrationTest` 16 de 16 y `CompanyAccessIntegrationTest` 9 de 9, en H2 y en PostgreSQL. Los mensajes, el `Retry-After: 900` exacto y las líneas del registro no cambiaron.
  - **`StockConcurrencyIntegrationTest` (6).** Primera entrada de un producto con 8 peticiones a la vez, entradas sobre un saldo que ya existe, salidas con existencias limitadas, seriales de una empresa nueva (en un mismo lugar y en lugares distintos) y una `Idempotency-Key` repetida.
    - **RED:** primera entrada, `expected: 1 but was: 8`: **ocho saldos** para el mismo producto y lugar, y las ocho respondieron 201. Una entrada posterior respondió **500** con `NonUniqueResultException: Query did not return a unique result: 8 results were returned` (ERR-017, esta consecuencia vista en H2). Seriales, `[201, 500, 500, 500, 500, 500]` con una violación de clave primaria en `inventory_serial_sequence` (ERR-018).
    - **Correcciones:** ERR-017, `StockApplicationService` bloquea la fila de la ubicación (`WarehouseLocationRepositoryPort.findByIdForUpdate`, método nuevo) antes de buscar o crear el saldo. ERR-018, `SerialNumberGeneratorAdapter` crea la secuencia con una inserción que tolera el conflicto: `ON CONFLICT DO NOTHING` en PostgreSQL y `MERGE … WHEN NOT MATCHED` en H2.
  - **`IdempotencyConcurrencyIntegrationTest` (1).** Seis registros de cuenta a la vez con la misma `Idempotency-Key` y el mismo cuerpo: ninguno responde 500, las respuestas «creada» hablan de la misma cuenta y solo existe una.
  - **Guardas que pasaron a la primera:** entradas sobre un saldo existente, salidas en paralelo, primera contraseña en paralelo e idempotencia. De las dos primeras se comprobó con mutaciones que sí detectan la falta de bloqueo (abajo). **Las de primera contraseña e idempotencia no se vieron fallar:** no se les hizo mutación.
  - **Mutaciones temporales (script en el área de trabajo, archivos restaurados y huellas iguales).** M1 sin el bloqueo del saldo: 0 caen, porque el de la ubicación lo cubre (es redundancia). M2 sin el bloqueo de la ubicación: caen la primera entrada y los seriales. M3 sin ninguno de los dos: caen 4 (primera entrada, salidas en paralelo, entradas sobre saldo existente y seriales). M4 sin `ON CONFLICT` en PostgreSQL: caen las 2 de seriales. M1 a M3 se corrieron con la versión anterior de la prueba de seriales.
  - **Errores míos durante la fase, todos corregidos:** (1) `containsOnly(204, 403)` exige que aparezcan los dos valores; debía ser `isSubsetOf`. (2) Exigí «exactamente un 201» en idempotencia y eran seis 201 correctos, porque repetir la clave devuelve la misma respuesta guardada. (3) La prueba de seriales mandaba todo a la misma ubicación, y el bloqueo de ubicación ponía las peticiones en fila: no probaba la creación simultánea de la secuencia. Ahora hay una variante en un mismo lugar y otra en lugares distintos. (4) Al escribir BIT-034 se borró el encabezado `## Errores`.
  - **GREEN final.** `mvn -B -ntp -Ppostgres -fae test` → `BUILD SUCCESS`, **256 de 256**, ninguna omitida (13 + 8 + 8 + 118 + 27 + 82). `mvn -B -ntp test` → `BUILD SUCCESS`, 256 con 3 omitidas: las dos pruebas de humo y la variante de seriales en lugares distintos, que solo corre con el perfil. Sin `LazyInitializationException`, sin conexiones agotadas y sin `PSQLException`.
- **Afectaciones:**
  - **Rendimiento de stock:** las entradas, salidas y ajustes sobre una misma ubicación ahora se ponen en fila. Es el costo de evitar los saldos duplicados; no se midió.
  - **Entrar a una empresa:** cada entrada correcta hace ahora dos escrituras (reservar el intento y ponerlo a cero), antes 0 o 1.
  - **`open-in-view` desactivado en company-management:** cambia el comportamiento de todas sus rutas. La suite completa no mostró ningún problema de carga perezosa, pero solo cubre lo que las pruebas ejercitan.
  - **H2:** no tiene inserción-si-no-existe atómica. Con peticiones a la vez que creen la secuencia de seriales de una empresa desde lugares distintos, H2 falla; PostgreSQL no. Quien corra la aplicación en H2 en local lo puede ver.
  - **Contratos y datos:** ninguna migración, ningún cambio en OpenAPI ni en los mensajes.
  - **Orden de bloqueos:** los flujos de stock bloquean ubicación y luego saldo; las reservas bloquean solo saldos. Por lo que muestra el código, ningún flujo toma saldo y luego ubicación, así que no hay ciclo posible. Eso se razonó leyendo el código, no se probó con una prueba de interbloqueo.
- **Sin verificar:**
  - La restricción `uk_stock_identity` sigue sin proteger por sí sola (lote y serie nulos nunca chocan entre sí): ahora lo evita el bloqueo, no la base de datos. Cerrarlo de verdad pide una migración (`UNIQUE NULLS NOT DISTINCT`, PostgreSQL 15 o superior) y revisar si hay saldos ya duplicados.
  - El bloqueo del pool se reprodujo en la ruta de entrar a una empresa; la causa es general a cualquier ruta que use JPA y `JdbcTemplate` a la vez, pero no se midió otra.
  - No hay prueba de carga: 6 a 20 peticiones simultáneas, no cientos.
  - La causa en PostgreSQL de las fallas de seriales no se inspeccionó (se vieron los 500, no la excepción); en H2 sí.
  - Sin concurrencia aún: creación simultánea de sucursales o de empresas, y reservas junto con entradas.
- **Pendiente:** P4 (hecha en BIT-036) y la restricción de saldos en la base de datos.

### BIT-036 · El CI corre también la suite sobre PostgreSQL (fase P4)

- **Qué se hizo:** `.github/workflows/ci.yml` tiene ahora un segundo job, `postgres`, que corre `mvn -B -ntp -Ppostgres test` en `ubuntu-latest`: la misma suite, sobre un PostgreSQL 16 real en un contenedor. El job `test` no cambió. Así lo que solo falla en PostgreSQL (BIT-033 a BIT-035) deja de depender de que alguien se acuerde de correr el perfil.
- **Cómo se hizo:**
  - **Job aparte y no una matriz.** Una matriz habría renombrado el check `test` a `test (h2)`, y cualquier regla de la rama que lo nombre dejaría de encontrarlo. Dos jobs corren en paralelo, así que no alargan la corrida.
  - **Mismas piezas que BIT-025:** `actions/checkout@v7`, `actions/setup-java@v6` (Temurin 21 con caché de Maven) y `actions/upload-artifact@v7`, sin permisos de escritura y sin secretos. Los reportes si algo falla se suben con un nombre distinto (`surefire-reports-postgres`), para que no choquen con los del job `test`. Un paso imprime la versión de Docker del runner, para que un fallo de entorno se distinga de uno de las pruebas.
  - **Medición.** El comando exacto del job, en local con las dependencias en caché y la imagen ya descargada: **91,4 s**, `BUILD SUCCESS`, **256 de 256** pruebas sobre PostgreSQL (0 conexiones a H2, 9 a PostgreSQL). El job `test` tardó 92 s en GitHub en el PR 4. De ahí el límite de 20 minutos: deja margen para la primera descarga de la imagen de PostgreSQL (unos 106 MB) y de la de limpieza de Testcontainers. Después de la corrida no quedó ningún contenedor.
  - **Validación local.** PyYAML cargó el archivo y se comprobaron 14 puntos, entre ellos que el job `test` es idéntico al del commit anterior, que los disparadores, los permisos y la cancelación de corridas viejas no cambiaron, que el comando es exactamente el medido, que las versiones de las acciones coinciden con las del otro job y que no hay `secrets.`. No hay `actionlint` instalado. **Un workflow no se puede ejecutar en local, así que no hay un rojo previo.**
- **Afectaciones:**
  - Cada PR y cada push a `main` ejecutan dos jobs en vez de uno, y consumen casi el doble de minutos de Actions.
  - El check `postgres` aparecerá junto a `test`, pero **no es obligatorio**: exigirlo para fusionar es un ajuste de protección de ramas en GitHub, que no se tocó.
  - No cambia ningún código ni contrato.
- **Verificado después (PR 5, 2026-11-04):** el job corrió en GitHub por primera vez y pasó, junto con `test`, antes de fusionar. `test` tardó 116 s y `postgres` 138 s en frío (de 13:15:20 a 13:17:16 y a 13:17:38 UTC), muy por debajo del límite de 20 minutos. Con eso quedan comprobados que el runner trae Docker, que Testcontainers lo detecta allí y que las imágenes se descargan.
- **Sin verificar:**
  - Que el job se ponga **rojo** cuando se rompe algo solo en PostgreSQL (no hay rojo previo, y no se simuló).
  - Que Docker Hub no limite las descargas anónimas de `postgres:16-alpine` y de `testcontainers/ryuk` en otras corridas: esta vez no pasó nada.
  - Que la subida de reportes funcione en este job: solo se ejecuta si algo falla.
- **Pendiente:** decidir si se exige el check `postgres` antes de fusionar (es un ajuste de protección de ramas en GitHub, que no se tocó); los frentes de RabbitMQ y de roles y membresías.

### BIT-037 · El Outbox de los dos módulos publica de verdad a un RabbitMQ real (fase R1)

- **Qué se hizo:** un perfil Maven `rabbitmq` y una prueba de integración por módulo que levantan un RabbitMQ en un contenedor, publican un evento del Outbox y comprueban lo que llega a la cola. Hasta ahora el broker real nunca se había probado: todas las pruebas usaban un `RabbitTemplate` simulado (BIT-031 lo había anotado como «sin verificar»). **Resultado: no hay defecto en lo que se probó**; son pruebas de guarda. Es la fase R1 del frente de RabbitMQ.
- **Cómo se hizo:**
  - **Rama nueva** `feat/pruebas-rabbitmq`, desde `main` con el PR 5 ya fusionado.
  - **Perfil y dependencia.** `mvn -Prabbitmq test -Dtest='*RabbitMqIntegrationTest'` pasa la propiedad `jcomercy.test.broker` a las pruebas; sin el perfil se omiten y no hace falta Docker. Misma idea que `-Ppostgres` (BIT-033). Dependencia de ámbito `test`: `org.testcontainers:rabbitmq` (1.21.4, ya fijada) en los dos módulos.
  - **Las pruebas.** `OutboxRabbitMqIntegrationTest` (company-management) registra una cuenta por REST, deja el despachador programado para dentro de una hora y lo invoca a mano; `InventoryOutboxRabbitMqIntegrationTest` publica por el puerto del Outbox y crea un despachador con el `RabbitTemplate` real del contexto, porque en pruebas el programado está apagado. Cada una levanta `rabbitmq:3.13-alpine` (arranque y parada manuales, `@DynamicPropertySource` para la dirección), despacha hasta que el evento sale (la base H2 se comparte entre pruebas y puede haber otros pendientes delante) y saca mensajes de la cola hasta encontrar el suyo.
  - **Lo que se comprueba en el mensaje recibido:** el identificador del mensaje es el del evento; el exchange es `jcomercy.events`; la clave de enrutamiento es el tipo de evento; las cabeceras (`eventType`, `schemaVersion`, `companyId`, `branchId` y, según el módulo, `accountId`, `actorUserId`, `correlationId`) valen lo guardado; el cuerpo es el mismo JSON guardado; el modo de entrega es persistente. Y la fila del Outbox pasa a `PUBLISHED` con `publishedAt`, lo que exige que el broker confirme (la confirmación correlacionada funcionó con un broker real).
  - **Primera ejecución: error mío.** Las dos fallaron con `expected: PERSISTENT but was: null`. Era la propiedad equivocada: en un mensaje recibido el modo está en `getReceivedDeliveryMode()`, no en `getDeliveryMode()`, que es solo para los que se envían. Con la propiedad correcta pasan, y **el modo persistente queda confirmado en el mensaje que llegó**.
  - **Mutaciones temporales (script en el área de trabajo, archivos restaurados, huellas iguales):** M1 mensaje no persistente, M2 sin identificador de mensaje, M3 clave de enrutamiento distinta. Con cada una **fallan las dos pruebas**.
  - **GREEN.** Con el broker: `mvn -B -ntp -Prabbitmq test -Dtest='*RabbitMqIntegrationTest'` → `BUILD SUCCESS`, 1 de 1 en cada módulo (16 s cada una, con el contenedor). Suite normal: `mvn -B -ntp test` → `BUILD SUCCESS`, **258 pruebas** (13 + 8 + 8 + 119 + 27 + 83), 5 omitidas: las dos de humo de Postgres, la variante de seriales y las dos de RabbitMQ. Sin Docker y sin contenedores sobrantes.
- **Afectaciones:** solo pruebas y `pom.xml` (un perfil y una dependencia de prueba); ningún código de producción, contrato ni dato. La primera vez se descarga la imagen de RabbitMQ.
- **Lo que mostró la lectura del código, sin probar todavía (candidatos para R2 a R4):**
  1. **Reintentos distintos.** Company-management, al fallar, deja el evento pendiente con espera creciente (5 s por intento, tope de 300 s). Inventario no espera: lo reintenta en cada ciclo, siempre con los 50 más antiguos, de modo que un grupo de eventos que fallen siempre taparía a los demás.
  2. **Cola de company-management.** Se une con `#` al exchange compartido, así que también recibiría los eventos de inventario; no tiene consumidor ni tope de tamaño o de vida, y podría crecer sin límite. Es una hipótesis: hay que verla con las dos aplicaciones sobre el mismo broker.
  3. **Tipo de contenido.** Se publica una cadena de texto, por lo que se espera `text/plain` y no `application/json`; no se comprobó ni se contrastó con el AsyncAPI (R4).
  4. **Transacción larga.** `publishPending` es transaccional y espera hasta 5 s la confirmación de cada evento (hasta 50): con un broker lento podría retener una conexión de la base de datos durante minutos (R3). Después de ERR-015 pesa más.
- **Sin verificar:** la caída y el regreso del broker, sin pérdida ni duplicados (R2); la espera de la transacción (R3); el contraste con el AsyncAPI (R4); que el CI corra estas pruebas (hoy se omiten allí, porque no hay un job con el perfil); y la versión de RabbitMQ de producción, que no se conoce.
- **Pendiente:** R2 (hecha en BIT-038), R3, R4 y el job de CI.

### BIT-038 · El Outbox aguanta la caída y el regreso del broker (fase R2)

- **Qué se hizo:** una segunda prueba por módulo, en las mismas clases de R1, que **apaga el RabbitMQ real**, produce tres eventos y, al encenderlo, comprueba que salen todos, una sola vez y en orden. **Resultado: no hay defecto en lo probado**; son pruebas de guarda. Es la fase R2, y es el criterio que la orden de trabajo de inventario pedía («detener RabbitMQ sin perder eventos» y «al restablecerlo, que se publiquen»), que nunca se había ejecutado.
- **Cómo se hizo:**
  - **La caída.** `rabbitmqctl stop_app` y `start_app` dentro del contenedor: el puerto sigue asignado, el broker rechaza conexiones y sus datos sobreviven. Se restaura siempre en un `finally`.
  - **Con el broker caído.** Company-management registra tres cuentas por REST y cada una debe responder 201, así que la operación de negocio no depende del broker; inventario publica tres eventos por el puerto del Outbox. Se despacha una vez y se comprueba que cada evento sigue en `PENDING`, sin `publishedAt`, con al menos un reintento contado y el error guardado, y en company-management con `nextRetryAt`.
  - **Con el broker de vuelta.** Se despacha cada segundo, con un límite de 60 s, porque company-management espera 5 s por intento antes de reintentar. Los tres pasan a `PUBLISHED` con el error limpio. Se vacía la cola y se comprueba que hay **exactamente un mensaje por evento** (sin duplicados) y que salen **en el orden de creación**.
  - **Primera ejecución.** Antes de correr, Docker Desktop estaba apagado tras el reinicio de la máquina (`Could not find a valid Docker environment`); se preguntó y la persona lo inició. Con Docker, la prueba pasó a la primera en los dos módulos, sin rojo previo, porque es una guarda.
  - **Mutaciones temporales (script en el área de trabajo, archivos restaurados, huellas iguales).** M1 marca como publicado un evento que falló, es decir, lo pierde. M2 despacha en orden inverso. M3 no reintenta nunca un evento que ya falló. **Con las tres cae la prueba de R2 en los dos módulos**, y la de R1 sigue pasando.
  - **GREEN.** Con el broker: `mvn -B -ntp -Prabbitmq test -Dtest='*RabbitMqIntegrationTest'` → `BUILD SUCCESS`, 2 de 2 en cada módulo (30 s company-management, 25 s inventario, con el contenedor). Suite normal: `mvn -B -ntp test` → `BUILD SUCCESS`, **260 pruebas** (13 + 8 + 8 + 120 + 27 + 84), 7 omitidas, sin Docker y sin contenedores sobrantes.
- **Afectaciones:** solo pruebas; ningún código de producción, contrato ni dato.
- **Lo que muestra el código, sin una prueba que lo demuestre (decisiones pendientes):**
  1. **Orden en company-management.** El despachador junta primero los eventos que nunca fallaron y después los que tienen el reintento vencido. Si en un mismo ciclo hay de los dos, un evento nuevo sale **antes** que uno más antiguo que esperaba su reintento. La prueba de R2 no lo ve, porque los tres eventos fallan y esperan juntos. Las filas llevan `sequence` y `aggregateVersion`, que sugieren que el consumidor reordene, pero hoy no hay consumidor.
  2. **Inventario no espera entre reintentos.** `markFailed` no programa ninguna demora, y cada ciclo reintenta los 50 eventos más antiguos. Si 50 eventos fallan siempre por una causa que no sea el broker, tapan a los demás. R2 no lo muestra: con el broker caído todos fallan igual y al volver todos salen.
  3. **Duplicados.** R2 comprueba que en una recuperación normal no los hay. No son imposibles: si la aplicación cae entre la confirmación del broker y el marcado como publicado, el evento se vuelve a publicar (garantía «al menos una vez»). Un consumidor tendría que descartar repetidos por el identificador del mensaje. Es inherente al patrón y no se arregla.
- **Sin verificar:**
  - Un broker **lento o colgado**: `stop_app` rechaza conexiones, no simula lentitud (R3).
  - Que el broker vuelva **sin sus colas**, de modo que se tengan que volver a declarar.
  - Mensajes que ya estaban en la cola antes de la caída, y una parada completa del broker (solo se paró su aplicación).
  - La cola de company-management unida con `#` al exchange compartido, que recibiría también los eventos de inventario (hipótesis de R1): requiere las dos aplicaciones sobre el mismo broker.
  - El contraste con el AsyncAPI (R4) y que el CI corra estas pruebas, que hoy se omiten allí.
- **Pendiente:** R3 (hecha en BIT-039), R4 y el job de CI.

### BIT-039 · El despachador del Outbox deja de retener una transacción mientras espera al broker (fase R3)

- **Qué se hizo:** R3 mide qué pasa con un broker lento o colgado. La hipótesis de la transacción larga **se confirmó** (ERR-019) y se corrigió; se encontró y corrigió un error guardado vacío (ERR-020); y se midieron dos problemas que **siguen abiertos y piden una decisión** (ERR-021 y ERR-022).
- **Cómo se hizo:**
  - **Prueba de conexión, sin Docker** (`OutboxDispatcherConnectionIntegrationTest` e `InventoryOutboxDispatcherConnectionIntegrationTest`). Un `RabbitTemplate` falso confirma todo al instante salvo un evento, que deja esperando como lo haría un broker que no responde. Mientras el tercero espera, mide el estado de los dos primeros y las conexiones activas del pool (Hikari). Corre en la suite normal.
    - **RED, en los dos módulos, tres fallas:** el primer evento seguía `PENDING` en vez de `PUBLISHED`, el segundo también, y había **1 conexión retenida** (esperado 0). Es decir, todo el ciclo iba dentro de una transacción.
    - **Corrección:** se quita `@Transactional` de `publishPending` en `OutboxDispatcher` y en `InventoryOutboxDispatcher`; cada `repository.save` confirma por su cuenta. **GREEN.**
  - **Error vacío.** Segunda prueba en las mismas clases, con un evento que el broker recibe y nunca confirma. **RED en los dos módulos:** `Expecting not blank but was: null`. La espera agotada (`TimeoutException`) no trae mensaje, y eso es lo que se guardaba. **Corrección:** `describe(ex)` guarda «El broker no confirmó el evento en 5 segundos.» para la espera agotada y el nombre de la clase de la excepción si no hay mensaje. **GREEN.**
  - **Broker colgado de verdad** (en las clases de R1 y R2, con `-Prabbitmq`). `docker pause` al contenedor con la conexión ya abierta (congelado antes de abrirla, el saludo inicial se queda esperando y no se prueba la confirmación). Con un evento: tras 5 s queda `PENDING`, con un reintento y un error legible; al reanudar el broker sale, **al menos una vez**.
  - **Medición con dos eventos** (una sonda con salida temporal, que no se conserva). El ciclo tardó **134 a 135 s**: el primer evento falló a los **5,0 s** (la espera de confirmación) y el segundo a los **130 s**, porque la publicación se quedó bloqueada hasta que el cliente dio la conexión por muerta (coincide con los latidos de 2 × 60 s; la causa se infiere, no se diagnosticó con más pruebas). Los errores guardados eran `null` y `java.io.IOException`. **El primer evento apareció dos veces en la cola y el segundo una.** Por eso la prueba que se conserva usa un solo evento: con dos tardaba casi tres minutos por módulo.
  - **Mutación** (script en el área de trabajo, archivos restaurados, huellas iguales): un evento que falla se marca como publicado. **Caen la prueba de R2 y la del broker colgado, en los dos módulos.** Las pruebas de conexión y de error vacío tuvieron su RED con el código original.
  - **Error mío en una prueba.** La primera corrida completa con Postgres y RabbitMQ falló en la prueba de R2 de inventario: `retryCount >= 1` no se cumplía, es decir, el despachador **no intentó** sus eventos. La base de pruebas se comparte entre clases y tenía eventos pendientes más antiguos de otras (almacenes) que también fallaban en ese ciclo; como inventario reintenta siempre los 50 más antiguos, los de la prueba quedaron fuera. No se contó el total de pendientes, pero es la explicación que encaja con el registro. Ahora la prueba parte de una tabla vacía (`deleteAll` antes de cada prueba), como ya hace `InventoryOutboxIntegrationTest`. Es la evidencia de ERR-022.
  - **GREEN final.** `mvn -B -ntp test` → `BUILD SUCCESS`, **266 pruebas** (13 + 8 + 8 + 123 + 27 + 87), 9 omitidas, sin Docker. `mvn -B -ntp -Ppostgres,rabbitmq test` → `BUILD SUCCESS`, **266 de 266**, ninguna omitida, sobre PostgreSQL y RabbitMQ reales; sin contenedores sobrantes.
- **Afectaciones:**
  - **Producción:** los dos despachadores dejan de ser transaccionales. Cada evento se confirma en su propia transacción corta: uno publicado queda marcado de inmediato, y si el proceso cae a mitad de un ciclo ya no se vuelven a publicar los anteriores. A cambio hay más viajes a la base de datos por ciclo (un `save` por evento, antes agrupados); no se midió.
  - **Texto de error:** cambia solo cuando no había mensaje.
  - **Sin migraciones ni cambios de contrato.**
- **Sin verificar:**
  - Un broker congelado **antes** de abrir la conexión (el saludo inicial): no se midió cuánto tarda cada evento ahí. Por el tiempo de conexión por defecto, podría ser del orden de un minuto por evento; es una inferencia.
  - Cuánto tardaría un ciclo de 50 eventos con el broker colgado: solo se midieron dos.
  - Que las pruebas con RabbitMQ real corran en el CI: hoy se omiten allí. Cada clase (R1, R2 y broker colgado, con el contenedor) tarda 35 a 44 s.
- **Pendiente:** R4 (hecha en BIT-040) y el job de CI; las decisiones de ERR-021 y ERR-022; y el orden de company-management de BIT-038.

### BIT-040 · El Outbox de company-management publica el sobre que el AsyncAPI exige (fase R4)

- **Qué se hizo:** una prueba de contrato compara lo que el Outbox publica con `asyncapi-company-management-v1.yaml`. Dio **98 fallas**: el módulo publicaba solo el `data` de cada evento, no el sobre que el contrato describe. Se corrigió, y quedaron **tres desajustes abiertos** que piden una decisión (ERR-024 a ERR-026). Es la fase R4, la última del frente de RabbitMQ.
- **Cómo se hizo:**
  - **La prueba** (`OutboxEventsContractIntegrationTest`, sin Docker, en la suite normal). Conduce los flujos REST reales: registrar una cuenta, crear una empresa, crear una sucursal matriz, activar la sucursal y la empresa, y suspender una segunda cuenta. Salen **seis tipos de evento** (`account.created`, `account.suspended`, `company.created`, `company.activated`, `branch.created`, `branch.activated`), siete eventos en total. Un `RabbitTemplate` falso convierte el cuerpo con el mismo `SimpleMessageConverter` y aplica el mismo post-procesador que el real, y guarda la clave de enrutamiento, las propiedades y el cuerpo.
  - **Lo que contrasta** (los campos se leen del YAML, no están escritos en la prueba): que el canal `events/<tipo con barras>` y su mensaje existan en el contrato; el tipo de contenido (el del mensaje o el `defaultContentType`); que el cuerpo sea un `EventEnvelope`, con sus 11 campos obligatorios y del tipo que dicen; que `occurredAt` sea una fecha y hora; que `eventId` coincida con el `messageId`, `eventType` con la clave de enrutamiento y `schemaVersion` con la cabecera; y que el estado del `data` esté dentro de los valores que el contrato declara. Solo se exige en un sentido, como `OpenApiContractTest`: el contrato documenta también eventos anticipados que aún no se emiten.
  - **El contrato en el classpath de pruebas.** Una ejecución nueva del plugin de recursos copia el AsyncAPI solo a las pruebas. No va a `static/`, como el OpenAPI, para no servir por HTTP el contrato de eventos.
  - **RED: 98 fallas**, 14 por cada uno de los siete eventos. Faltaban **10 de los 11 campos obligatorios** del sobre en el cuerpo (el undécimo, `accountId` o `companyId`, aparecía solo porque el `data` llevaba una clave con ese nombre), el tipo de contenido no era `application/json`, y no coincidían `eventId`, `eventType` ni `schemaVersion`. **Lo que sí cumplía:** los seis tipos están declarados en el contrato y sus estados caen dentro de los valores permitidos.
  - **Corrección.** `OutboxDispatcher.envelopeOf` arma el `EventEnvelope` con las columnas de la fila y el payload guardado como `data`, y fija `application/json`. No hace falta migración: la tabla ya guardaba todos esos campos. El constructor recibe el `ObjectMapper`. **GREEN.**
  - **Mutaciones temporales** (script en el área de trabajo, archivo restaurado, huella igual): sin tipo de contenido, sin `occurredAt` en el sobre, y `aggregateVersion` como texto. **Cada una produce 7 fallas de contrato**, una por evento.
  - **Prueba de R1 con broker real, actualizada.** Comparaba el cuerpo con el `data` pelado. Ahora comprueba `application/json`, el `eventId` del cuerpo y que el `data` sea el payload guardado.
  - **AsyncAPI.** La descripción del servidor `eventBus` documenta ahora lo que solo existía en el código: el exchange `jcomercy.events` (topic, durable), la clave de enrutamiento igual al tipo de evento, el cuerpo en `EventEnvelope` con `application/json`, la persistencia, el `messageId`, y la garantía «al menos una vez». Se verificó que el resto del archivo es idéntico (67 canales, 62 mensajes y 76 esquemas).
  - **Una falla intermitente que encontré yo.** La primera corrida de la suite normal falló en la prueba de contrato: solo salieron 2 de los 6 tipos. Las pruebas de company-management comparten la base de datos en memoria, y los contextos de las clases ya ejecutadas siguen vivos con su despachador programado cada 5 s, que sin broker se llevaba mis eventos y los dejaba en espera de reintento. Es el problema de ERR-002 en inventario. Se corrigió en la raíz con un `application.properties` de pruebas que difiere ese despachador una hora, y además la prueba despacha hasta que salgan todos, con límite de tiempo. **Pasó en las dos corridas completas siguientes, pero dos pasadas no demuestran que ya no sea intermitente.**
  - **GREEN final.** `mvn -B -ntp test` → `BUILD SUCCESS`, **267 pruebas** (13 + 8 + 8 + 124 + 27 + 87), 9 omitidas, sin Docker. `mvn -B -ntp -Ppostgres,rabbitmq test` → `BUILD SUCCESS`, **267 de 267**, ninguna omitida, sobre PostgreSQL y RabbitMQ reales; sin contenedores sobrantes.
- **Afectaciones:**
  - **Producción:** cambia lo que company-management publica. El cuerpo pasa de ser el `data` a ser el sobre completo, con `application/json`. Hoy no hay consumidores. La columna `payload_json` de la tabla no cambia.
  - **Pruebas:** en company-management el despachador programado queda apagado en todas las pruebas, como ya estaba en inventario.
  - **Sin migraciones.**
- **Sin verificar:**
  - La prueba no valida el `data` contra todo su esquema: comprueba los campos obligatorios del sobre, sus tipos y el estado. Los otros 60 eventos del contrato no se emiten y no se contrastan.
  - La cola de company-management unida con `#` al exchange compartido, que recibiría también los eventos de inventario (hipótesis de R1): requiere las dos aplicaciones sobre el mismo broker.
  - Que las pruebas con RabbitMQ real y la de contrato corran en el CI: las de contrato sí (sin Docker); las de broker real se omiten allí.
- **Pendiente:** el job de CI para las pruebas con RabbitMQ real; las decisiones de ERR-021, ERR-022, ERR-024, ERR-025 y ERR-026; y el PR que cierra el frente de RabbitMQ.

### BIT-041 · Las colas reciben solo lo suyo y los eventos de almacén llegan a la de inventario (fase 1 del plan de errores)

- **Qué se hizo:** se confirmó con un broker real la hipótesis de BIT-038 (la cola de company-management unida con `#` recibía también los eventos de inventario, ERR-027) y el punto 3 de ERR-026 (los eventos de almacén no llegaban a la cola de inventario). Se corrigieron los dos.
- **Cómo se hizo:**
  - **Pruebas con RabbitMQ real** (`-Prabbitmq`): `EventRoutingRabbitMqIntegrationTest` (company-management) e `InventoryEventRoutingRabbitMqIntegrationTest` (inventario). La de company-management deja primero en el broker la topología anterior (la cola con su enlace `#`), como la tendría un despliegue ya existente, y luego arranca la aplicación.
  - **RED, medido:** company-management: `Expecting empty but was: ["inventory.stock.issued", "inventory.warehouse.created"]`, es decir, **la hipótesis era cierta**. Inventario: crear y activar un almacén por REST y despachar dejó la cola de inventario sin los dos eventos (fallo de `containsExactly("inventory.warehouse.created", "inventory.warehouse.activated")`).
  - **Corrección en company-management:** `RabbitMqOutboxConfig` declara un enlace por familia de eventos (`account.#`, `billing.#`, `branch.#`, `branch-addon.#`, `branch-assignment.#`, `company.#`, `effective-permissions.#`, `membership.#`, `operation.#`, `operational-context.#`, `platform-user-limit.#`, `role.#`, `subscription.#`: los prefijos de los canales del AsyncAPI), configurables con `outbox.rabbit.staging-bindings`. Un `ConnectionListener` quita el enlace `#` heredado en cada conexión, porque un broker que ya tenía la cola lo conserva aunque el código deje de declararlo.
  - **Corrección en inventario:** `WarehouseApplicationService` publica `inventory.warehouse.created` e `inventory.warehouse.activated`, que sí cubre el patrón `inventory.#` de la cola. Se actualizó `WarehouseEventActorIntegrationTest` y las menciones en `diagramas-modulo-inventory.md` y `modelo-datos-warehouse.md`. La orden de trabajo histórica `orden-trabajo-inventory-siguiente-etapa.md` conserva los nombres antiguos a propósito.
  - **Prueba guardia sin Docker** (`EventBindingsContractIntegrationTest`, suite normal): todo evento que el AsyncAPI declara (canal `events/x/y` = clave `x.y`) debe coincidir con algún enlace de la cola, y la cola no puede enlazarse con `#`, `*` ni recibir `inventory.*`. Un evento nuevo en el contrato sin su prefijo hace fallar la prueba.
  - **GREEN:** `mvn -B -ntp -Prabbitmq test -Dtest='*EventRoutingRabbitMqIntegrationTest,EventBindingsContractIntegrationTest,WarehouseEventActorIntegrationTest,*OutboxRabbitMqIntegrationTest'` → `BUILD SUCCESS` (company-management 7 de 7, inventario 6 de 6). Suite normal: `mvn -B -ntp test` → `BUILD SUCCESS`, **273 pruebas** (13 + 8 + 8 + 128 + 27 + 89), 13 omitidas (las de broker real y las de PostgreSQL), sin Docker.
  - **Mutaciones temporales** (script en el área de trabajo, archivo restaurado, huella igual): sin limpiar el enlace heredado cae la prueba de eventos de inventario; sin el prefijo `membership` caen la guardia y la de eventos propios; con `#` de nuevo caen tres.
- **Afectaciones:**
  - **Contrato de eventos de inventario:** las claves de almacén cambian de `warehouse.*` a `inventory.warehouse.*`. No hay consumidores.
  - **Despliegue:** en un broker existente, company-management quita el enlace `#` de su cola al conectarse; los mensajes de inventario que ya estaban en esa cola se quedan allí, sin consumidor.
  - **Mantenimiento:** una familia nueva de eventos de company-management necesita su prefijo en `outbox.rabbit.staging-bindings`; la prueba guardia lo exige.
- **Sin verificar:** que otro entorno (no el de pruebas) tenga colas con otros nombres o enlaces propios; el enlace heredado solo se quita de la cola configurada.
- **Pendiente del plan:** F2 a F7 (sobre y contrato de company-management, despachadores, sobre común e inventario, `uk_stock_identity`, CI de RabbitMQ y cierre).

### BIT-042 · El sobre de company-management dice la verdad y el data usa los nombres del contrato (fase 2 del plan de errores)

- **Qué se hizo:** la prueba de contrato de R4 pasó de exigir que los campos estén presentes a exigir su contenido, y con eso se corrigieron ERR-024 y ERR-025: `accountId` y `companyId` ya no salen vacíos, `sequence` ya no es una constante, y el `data` de cuenta, empresa y sucursal usa nombres que el contrato declara.
- **Cómo se hizo:**
  - **Prueba reforzada** (`OutboxEventsContractIntegrationTest`): un campo obligatorio solo puede ser nulo si el contrato lo declara `nullable`; los textos obligatorios no pueden estar en blanco; los eventos de cuenta llevan `companyId` nulo; todo nombre del `data` debe estar en las propiedades del esquema del contrato; `branch.created` lleva `isHeadOffice` booleano; y `sequence` crece en el orden de creación de los eventos.
  - **RED, medido:** `Expecting not blank but was: ""` 10 veces (los `accountId` de las sucursales y los `companyId` de las cuentas), 8 comprobaciones booleanas en falso (`companyId` nulo en cuenta, `isHeadOffice`), y campos del `data` que el contrato no declara: `ownerPersonId` (cuatro veces), `rfc` (dos), `reason` (dos) y `type`, `domicilio` y `phoneNumber` (dos). La comprobación de `sequence` se verificó con la mutación M3 de abajo.
  - **Corrección del código:**
    - `AccountApplicationService`: los eventos de cuenta publican `companyId` nulo.
    - `BranchApplicationService`: los eventos de sucursal toman el `accountId` de su empresa; `branch.created` publica `isHeadOffice` y deja de publicar `domicilio` (solo llevaba la calle) y `phoneNumber`.
    - `EventOutboxPort.recordEvent` deja de recibir `sequence`; `JpaOutboxAdapter` lo toma de una secuencia de la base de datos (`SELECT nextval(...)`, que funciona igual en H2 y en PostgreSQL).
    - Migración **V025**: `company_id` de `outbox_event` admite nulo (y las cadenas vacías pendientes pasan a nulo), recupera el `account_id` de los eventos de sucursal pendientes que lo tenían vacío, y crea `company_management.outbox_event_sequence`.
  - **Corrección del contrato** (`asyncapi-company-management-v1.yaml`): `companyId` del sobre es `nullable` con su explicación; `sequence` documenta su significado (creciente por orden de registro, con huecos, sin garantía de orden de confirmación); `AccountData` usa `ownerPersonId` (la persona dueña, no un usuario) y declara `reason`; `CompanyData` usa `rfc`, como la API REST; `BranchData` declara `type`. Siguen 67 canales, 62 mensajes y 76 esquemas.
  - **GREEN:** `mvn -B -ntp -pl company-management/company-management-infra -am test` → `BUILD SUCCESS` (13 + 8 + 8 + 128 pruebas, 6 omitidas). `... -Ppostgres,rabbitmq test` → `BUILD SUCCESS`, **128 de 128** en company-management, ninguna omitida, sobre PostgreSQL y RabbitMQ reales.
  - **Pruebas unitarias ajustadas:** los dos puertos falsos de `BranchApplicationServiceTest` y `CompanyApplicationServiceTest` pierden el argumento `sequence`, y el repositorio falso de empresas de la primera devuelve una empresa de la cuenta `acc_owner` (el servicio ahora la consulta al registrar el evento).
  - **Mutaciones temporales** (script en el área de trabajo, archivos restaurados, huellas iguales): `companyId` vacío en `account.created`, `accountId` vacío en `branch.created`, `sequence` constante y `branch.created` sin `isHeadOffice` con `domicilio` de vuelta. **Las cuatro hacen caer la prueba de contrato.**
- **Afectaciones:**
  - **Eventos publicados:** cambian los nombres en `account.created` (sigue `ownerPersonId`, ahora declarado), `company.created` (`rfc`, declarado), `branch.created` (sin `domicilio` ni `phoneNumber`, con `isHeadOffice`) y la cabecera AMQP `companyId` de los eventos de cuenta es nula. No hay consumidores.
  - **Contrato:** ver arriba; `companyId` nulo en el sobre es un cambio visible para quien genere clientes a partir del AsyncAPI.
  - **Datos:** V025 cambia una columna y crea una secuencia. Las filas existentes conservan su `sequence` antiguo (1 o 2), así que no es comparable con el nuevo.
  - **Código:** cambia la firma del puerto `EventOutboxPort`.
- **Sin verificar:** el `UPDATE` de V025 que recupera el `account_id` de eventos pendientes no se probó con filas reales (las bases de prueba parten vacías); solo se comprobó que la migración corre en H2 y PostgreSQL. La suite completa de los dos módulos se corre en el cierre (F7).
- **Pendiente del plan:** F3 a F7.

### BIT-043 · El despachador corta el ciclo cuando el broker no responde, espera tras un rechazo y saca los eventos en orden (fase 3 del plan de errores)

- **Qué se hizo:** los dos despachadores del Outbox distinguen dos clases de fallo. Un broker que no responde (caído, sin confirmar, conexión rota) **corta el ciclo**: el evento que falló cuenta el intento y los demás quedan intactos para el siguiente. Un rechazo del broker o un evento que no se puede armar **espera** (5 s por intento, hasta 300 s) y el ciclo sigue. Con eso se resuelven ERR-021, ERR-022 y el orden de company-management anotado en BIT-038.
- **Cómo se hizo:**
  - **Pruebas nuevas, sin Docker:** `OutboxDispatcherFailureHandlingIntegrationTest` (company-management) e `InventoryOutboxDispatcherFailureHandlingIntegrationTest` (inventario), con un `RabbitTemplate` falso que responde evento por evento como la prueba indica: confirma, lanza un `AmqpConnectException` o rechaza.
  - **RED, medido:** company-management sacó los dos eventos listos en orden invertido (esperado el antiguo y luego el nuevo, salió al revés) y siguió intentando los demás tras un fallo del broker; inventario siguió tras el fallo y, con 51 eventos y los 50 más antiguos rechazados, el segundo ciclo **no intentó el 51.º**. La prueba de «el rechazo espera y el ciclo sigue» ya pasaba: queda como guardia.
  - **Corrección:**
    - Una sola consulta de eventos listos, `findDispatchable`, en los dos repositorios: pendientes que nunca fallaron o con la espera vencida, del más antiguo al más nuevo, de 50 en 50. Sustituye a las dos consultas de company-management (primero los nuevos y luego los reintentos) y a la de inventario (siempre los 50 más antiguos).
    - Entidades: `markBrokerUnavailable` cuenta el intento y guarda el error **sin espera propia** (así el evento que falló sigue siendo el primero del siguiente ciclo y el orden se conserva); `markFailed` conserva la espera. Inventario gana la columna `next_retry_at` (migración **V009**, con su índice).
    - Despachadores: un fallo se clasifica recorriendo la cadena de causas (`AmqpException`, `TimeoutException`, `IOException` o interrupción es «el broker no responde»; un `JsonProcessingException`, que también es `IOException`, o un rechazo es «solo ese evento»); ante el primero se guarda el evento y se sale del ciclo.
    - `application.yml` de los dos módulos: `connection-timeout: 5s`, `requested-heartbeat: 10s` y `channel-rpc-timeout: 10s`, para que un broker colgado se note en segundos. **No se aisló el efecto de estos tres por separado:** lo que sí se midió es que el ciclo con el broker colgado termina entre 4 y 30 s (el límite de la prueba), frente a los 134 s de BIT-039.
  - **Pruebas con broker real, ajustadas** (R2 y R3 de los dos módulos): con el broker caído solo el primer evento cuenta el intento (y en company-management queda sin `nextRetryAt`); los otros dos ni se intentan y, al volver el broker, salen todos, una vez y en orden de creación. R3 pasa a **dos eventos**, con el ciclo acotado a 30 s, y el segundo no se intenta. La prueba de company-management vacía la tabla del Outbox antes de cada prueba (con el corte, un evento ajeno puesto delante se llevaría el único intento del ciclo).
  - **Una falla que encontré yo:** la prueba nueva de company-management falló solo en la suite completa (`Expected size: 3 but was: 9`). El despachador programado de cada contexto de Spring hace su primera ejecución **al arrancar, en otro hilo**; con la base compartida leía eventos viejos y, cuando la prueba los borraba, los volvía a guardar y **resucitaba las filas** (ERR-028). Se resolvió con un retraso inicial configurable (`outbox.publisher.initial-delay-ms`, 0 por defecto, una hora en las pruebas). Dos corridas completas siguientes pasaron.
  - **GREEN:** `mvn -B -ntp test` → `BUILD SUCCESS`, **278 pruebas** (13 + 8 + 8 + 131 + 27 + 91), 13 omitidas, dos veces seguidas. `mvn -B -ntp -Ppostgres,rabbitmq test` → `BUILD SUCCESS`, **278 de 278**, ninguna omitida, sobre PostgreSQL y RabbitMQ reales.
  - **Mutaciones temporales** (script en el área de trabajo, archivos restaurados, huellas iguales): seguir el ciclo tras un fallo del broker (en cada módulo), inventario sin espera tras un rechazo, company-management con orden descendente, y tratar todo fallo como broker caído. **Las cinco hacen caer la prueba esperada.**
  - **AsyncAPI:** la descripción del servidor documenta que el orden de entrega no está garantizado (usar `sequence` y `aggregateVersion`) y que la cola de company-management se enlaza por familia de evento. Siguen 67 canales, 62 mensajes y 76 esquemas.
- **Afectaciones:**
  - **Semántica del ciclo:** con el broker caído, ya no todos los eventos de un ciclo cuentan un intento: solo el primero. `retry_count` de los demás no sube mientras dure la caída.
  - **Orden:** un evento más nuevo todavía puede salir antes que uno más antiguo **que espera tras un rechazo** (no tras una caída del broker); por eso el contrato pide ordenar por `sequence`.
  - **Datos:** V009 añade `next_retry_at` a `inventory.outbox_event`.
  - **Configuración:** nuevos tiempos del cliente de RabbitMQ en los dos `application.yml`; nueva propiedad `outbox.publisher.initial-delay-ms`.
  - **Duplicados:** no desaparecen; siguen siendo la garantía «al menos una vez».
- **Sin verificar:**
  - Un broker congelado **antes** de abrir la conexión, y un ciclo de 50 eventos con el broker colgado.
  - El efecto individual de cada tiempo del cliente.
  - Que el corte se comporte igual con latencias de red reales (solo se simuló con `docker pause` y con un falso).
- **Pendiente del plan:** F4 a F7. Las migraciones de inventario se renumeran: la V009 es de esta fase, y el plan usará la V010 para la `sequence` y la V011 para `uk_stock_identity`.

### BIT-044 · Un solo sobre de eventos para los dos módulos y el AsyncAPI de inventario (fase 4 del plan de errores)

- **Qué se hizo:** inventario publica ahora el mismo sobre que company-management, armado por una sola clase de `jcomercy-core`, con `application/json`, y tiene su propio contrato (`asyncapi-inventory-v1.yaml`) con una prueba que lo contrasta con lo que de verdad emite. Con esto y BIT-041 se resuelve ERR-026 completo.
- **Cómo se hizo:**
  - **`EventEnvelope`** (`jcomercy-core`, `core/events`): un `record` con los 14 campos del sobre y `toBody()`, que los devuelve en un mapa ordenado; lo desconocido va como `null` explícito y no como campo ausente. Exige identificador, tipo, versión, módulo, correlación, fecha y contenido. Prueba `EventEnvelopeTest`: **RED por compilación** (la clase no existía) y **GREEN** con 3 pruebas. `OutboxDispatcher.envelopeOf` de company-management pasó a usarlo, sin cambiar lo que publica.
  - **AsyncAPI de inventario** (`documentacion/asyncapi-inventory-v1.yaml`): 10 canales y 10 mensajes (`inventory.warehouse.created` y `activated`, `inventory.stock.received`, `issued`, `adjusted` y `movement`, e `inventory.reservation.created`, `released`, `committed` y `expired`), el sobre, y los esquemas de su `data`. Documenta que la cuenta y la versión del agregado salen nulas, que el orden no está garantizado (usar `sequence`) y que todo evento de inventario empieza por `inventory.`.
  - **Prueba de contrato de inventario** (`InventoryOutboxEventsContractIntegrationTest`, sin Docker): conduce flujos REST reales (crear y activar un almacén, ubicación, producto, entrada, ajuste, reservar y liberar, reservar y confirmar, reservar con plazo y vencerla) y contrasta con el YAML lo mismo que la de company-management: canal declarado, tipo de contenido, campos obligatorios (nulos solo si el contrato los declara `nullable`), tipos, `occurredAt`, `eventId` = `messageId`, `eventType` = clave, `schemaVersion` = cabecera, `producerModule`, nombres del `data` declarados, estados dentro del enum y `sequence` creciente. Emite 9 de los 10 tipos del contrato (`inventory.stock.movement` no se genera por ningún flujo de la API).
  - **RED, medido:** los eventos de inventario salían sin `sequence`, `producerModule`, `aggregateVersion`, `causationId` ni `accountId` en el cuerpo (220 comprobaciones en falso), con el cuerpo en texto plano y no JSON.
  - **Corrección en inventario:**
    - Migración **V010**: secuencia `inventory.outbox_event_sequence` y columna `sequence` (las filas anteriores llevan 0; numerarlas una a una recorrería toda la tabla).
    - `InventoryOutboxAdapter` guarda solo el `data` en `payload` y toma el `sequence` de la secuencia; antes guardaba el sobre completo.
    - `InventoryOutboxDispatcher` arma el sobre con `EventEnvelope` (módulo `inventory`, fecha = `created_at`, `accountId`, `causationId` y `aggregateVersion` nulos) y fija `application/json`. **Las filas anteriores a la V010, que guardaron el sobre completo, siguen saliendo**: de ellas se toma solo su `data`, para no anidar un sobre dentro de otro (prueba `aRowThatStoredTheWholeEnvelopeStillGoesOutWithItsData`).
  - **Pruebas ajustadas:** `InventoryOutboxIntegrationTest` (la fila guarda versión, secuencia y solo el `data`) y la de broker real R1 de inventario (cuerpo = sobre, `application/json`, `eventId`, módulo, `sequence` y `data` igual al payload guardado).
  - **GREEN:** `mvn -B -ntp test` → `BUILD SUCCESS`, **283 pruebas** (16 + 8 + 8 + 131 + 27 + 93), 13 omitidas, sin Docker. `mvn -B -ntp -Ppostgres,rabbitmq test` → `BUILD SUCCESS`, **282 de 282** (antes de añadir la prueba de filas antiguas), ninguna omitida, sobre PostgreSQL y RabbitMQ reales.
  - **Mutaciones temporales** (script en el área de trabajo, archivos restaurados, huellas iguales): módulo equivocado, sin tipo de contenido, `sequence` constante, sin tratar las filas antiguas y un sobre que pierde `causationId`. **Las cinco hacen caer la prueba esperada** (la última, la de `jcomercy-core`; al fallar ese módulo, Maven no llegó a ejecutar los de abajo).
- **Afectaciones:**
  - **Eventos de inventario:** cambia el cuerpo (de «el sobre propio guardado» a `EventEnvelope`), el tipo de contenido (de texto plano a JSON) y se añaden `producerModule`, `sequence`, `aggregateVersion`, `causationId` y `accountId` (estos tres nulos). No hay consumidores.
  - **Datos:** V010 añade una columna y una secuencia; `payload` de las filas nuevas es solo el `data`.
  - **Código:** `jcomercy-core` gana `EventEnvelope`; la firma del constructor de la entidad de inventario gana `sequence`.
  - **Contrato:** nuevo archivo; sin cambios en el de company-management.
- **Sin verificar:**
  - La prueba de contrato de inventario no cubre `inventory.stock.movement` ni una entrada directa de tipo salida (`/stock/issues`); cubre `inventory.stock.issued` solo por la confirmación de una reserva.
  - `accountId`, `aggregateVersion` y `causationId` salen nulos en inventario: queda pendiente que el JWT traiga la cuenta y que el puerto reciba la versión del agregado.
  - Las pruebas de broker real con la prueba de filas antiguas se corren en el cierre (F7).
- **Pendiente del plan:** F5 a F7. La migración de `uk_stock_identity` será la V011 de inventario.

### BIT-045 · La base de datos ya no admite dos saldos de la misma mercancía sin lote ni serie (fase 5 del plan de errores)

- **Qué se hizo:** la restricción `uk_stock_identity` de `inventory.stock_balance` pasa a `UNIQUE NULLS NOT DISTINCT`, de modo que dos saldos con la misma identidad y lote y serie nulos chocan en la propia base de datos y no solo por el bloqueo de la ubicación en el código. Cierra lo que ERR-017 dejó anotado como «lo que no cubre».
- **Cómo se hizo:**
  - **Prueba** (`StockIdentityUniquenessIntegrationTest`, en la suite normal y con `-Ppostgres`): recibe mercancía de un producto sin seguimiento por REST, y luego inserta **por SQL**, sin pasar por la aplicación, un segundo saldo copiando el primero. Otra prueba comprueba que un saldo con otro lote sí se admite (no es un falso positivo).
  - **RED, medido en las dos bases:** H2 y PostgreSQL 16 aceptaron el segundo saldo (`Expecting code to raise a throwable`). La prueba del otro lote ya pasaba.
  - **Migración V011:** quita `uk_stock_identity` y la vuelve a crear con `UNIQUE NULLS NOT DISTINCT` sobre las mismas seis columnas. **H2 2.2.224 la acepta** (también comprobado a mano antes con un `CREATE TABLE`); PostgreSQL pide la versión **15 o más**. El comentario de la migración trae la consulta para encontrar saldos duplicados antes de migrar. Si ya existen, la migración falla a propósito.
  - **GREEN:** `mvn -B -ntp test` → `BUILD SUCCESS`, **285 pruebas** (16 + 8 + 8 + 131 + 27 + 95), 13 omitidas. `mvn -B -ntp -Ppostgres,rabbitmq test` → `BUILD SUCCESS`, **285 de 285**, ninguna omitida, sobre PostgreSQL y RabbitMQ reales. `InventoryMigrationTest` y las pruebas de concurrencia de stock siguen pasando.
  - **Mutación:** la propia ausencia de la migración es el RED medido arriba; no se hizo otra mutación.
- **Afectaciones:**
  - **Despliegue:** exige **PostgreSQL 15 o más**. El repositorio no declara la versión de producción (no hay docker-compose) y las pruebas usan la 16: **queda por confirmar que producción cumple**. Si no, la alternativa es un índice único sobre `coalesce(lot_id, '')` y `coalesce(serial_number, '')`, solo para PostgreSQL, con migraciones distintas por motor.
  - **Datos:** la migración falla si ya hay saldos duplicados.
  - **Código:** ninguno; el bloqueo de la ubicación se conserva como defensa en profundidad (evita además que dos movimientos simultáneos se pisen).
- **Sin verificar:** la migración sobre una base con datos reales; solo se corrió sobre bases que parten vacías.
- **Pendiente del plan:** F6 (CI de RabbitMQ) y F7.

### BIT-046 · El CI corre las pruebas con PostgreSQL y RabbitMQ reales (fase 6 del plan de errores)

- **Qué se hizo:** nuevo job `rabbitmq` en `.github/workflows/ci.yml`, en paralelo a `test` y `postgres`, que corre toda la suite con `mvn -B -ntp -Ppostgres,rabbitmq test`. Hasta ahora las pruebas del Outbox contra un broker real se omitían en el CI, así que un verde no decía nada sobre el broker.
- **Cómo se hizo:**
  - Job calcado del de `postgres`: Java 21 Temurin con caché de Maven, versión de Docker, la suite y la subida de los reportes de pruebas si algo falla (`surefire-reports-rabbitmq`). `timeout-minutes: 25`, porque cada clase con broker real levanta su contenedor (35 a 45 s medidos en local) y las de broker colgado esperan confirmaciones. Usa `-Ppostgres,rabbitmq` porque es la combinación que se verificó en local (285 de 285, BIT-045) y la de producción.
  - **Comprobado en local:** el YAML carga y define los tres jobs; los mismos comandos pasan con Docker 29.8.2 (`mvn -B -ntp -Ppostgres,rabbitmq test` → 285 de 285, ninguna omitida).
- **Afectaciones:**
  - **CI:** una verificación más por pull request; no alarga la corrida porque va en paralelo, pero será la más lenta de las tres.
  - **Rama protegida:** para que el PR no pueda fusionarse con ese job en rojo, hay que marcar `rabbitmq` como verificación requerida en la configuración del repositorio en GitHub. Eso lo decide la persona dueña del repositorio; no se tocó.
- **Sin verificar:**
  - **Que funcione en un runner de GitHub.** Las pruebas de broker caído y colgado usan `rabbitmqctl stop_app` y `docker pause` sobre el contenedor; `docker pause` necesita el congelador de cgroups del runner. La primera corrida en GitHub lo dirá. Si falla por el entorno, se registrará como error y se acotará esa clase, no se desactivará el job.
  - La duración real del job en GitHub (los 25 min son una estimación con margen).
- **Pendiente del plan:** F7, la verificación final.
- **Verificado después (PR 7, 2026-11-06):** el job corrió en GitHub y pasó; el detalle está en BIT-048.

### BIT-047 · Cierre del plan de errores del Outbox y los eventos (fase 7)

- **Qué se hizo:** verificación final del plan de siete fases que cerró los errores abiertos de los frentes de PostgreSQL y RabbitMQ (BIT-041 a BIT-046), en la rama `fix/outbox-contratos-colas`, con un commit por fase.
- **Cómo se hizo:**
  - **Suite normal** (`mvn -B -ntp test`), dos corridas seguidas con el código final → `BUILD SUCCESS` las dos, **285 pruebas** (16 + 8 + 8 + 131 + 27 + 95), 13 omitidas (las de broker real y las de PostgreSQL), sin Docker.
  - **Suite real** (`mvn -B -ntp -Ppostgres,rabbitmq test`) → `BUILD SUCCESS`, **285 de 285**, ninguna omitida, 3 min 32 s, sobre PostgreSQL 16 y RabbitMQ 3.13 reales. Sin contenedores de pruebas sobrantes (se comprobó con `docker ps -a` tras dejar actuar al limpiador de Testcontainers).
  - **Estado de los errores:** ningún error queda `ABIERTO` en el índice (28 filas, 28 entradas).
- **Qué cerró cada fase:**

  | Fase | Entrada | Errores |
  |---|---|---|
  | 1 | BIT-041 | ERR-027 (la cola de company-management recibía los eventos de inventario; hipótesis de BIT-038 confirmada) y el punto 3 de ERR-026 |
  | 2 | BIT-042 | ERR-024 y ERR-025 |
  | 3 | BIT-043 | ERR-021, ERR-022, ERR-028 y el orden de company-management de BIT-038 |
  | 4 | BIT-044 | ERR-026 (puntos 1 y 2) |
  | 5 | BIT-045 | el hueco de nulos de `uk_stock_identity` (cierra lo que ERR-017 dejó anotado) |
  | 6 | BIT-046 | el CI sin pruebas de broker real |

- **Afectaciones:** las de cada entrada, y en conjunto: contratos de eventos nuevos y corregidos (`asyncapi-company-management-v1.yaml`, `asyncapi-inventory-v1.yaml`), migraciones `V025` de company-management y `V009`, `V010` y `V011` de inventario, `EventEnvelope` en `jcomercy-core`, y un job más en el CI.
- **Pendiente y sin verificar (nada de esto se oculta):**
  - **PostgreSQL de producción:** la V011 exige 15 o más; el repositorio no declara la versión de producción. Por confirmar.
  - **CI en GitHub:** el job `rabbitmq` no se ha ejecutado todavía en un runner de GitHub (BIT-046); la primera corrida verificará `docker pause` y `rabbitmqctl stop_app` allí. La rama aún no se ha subido.
  - **Rama protegida:** marcar `rabbitmq` como verificación requerida es una decisión de la persona dueña del repositorio.
  - **Eventos de inventario:** salen sin `accountId`, `aggregateVersion` ni `causationId` hasta que el JWT traiga la cuenta y el puerto reciba la versión del agregado; la prueba de contrato no genera `inventory.stock.movement`.
  - **Eventos que siempre fallan:** siguen reintentándose cada vez más espaciado (hasta 300 s), sin tope de intentos ni cola de eventos muertos.
  - **Duplicados:** siguen siendo la garantía «al menos una vez»; ninguna fase los elimina.
  - **Migraciones sobre datos reales:** V025, V010 y V011 solo se corrieron sobre bases que parten vacías; la V011 falla a propósito si ya hay saldos duplicados.
  - **Estabilidad:** la prueba de contrato de company-management ya tuvo una falla intermitente (BIT-040) y la prueba de fallos del despachador otra (ERR-028, resuelta). Tres corridas completas seguidas con el código final pasaron; no demuestran que no vuelva a aparecer.
  - **Fuera del plan:** el frente de roles y membresías no se empezó.
- **Verificado después (PR 7, 2026-11-06):** lo de «CI en GitHub» ya no está pendiente; ver BIT-048. El resto de los pendientes sigue igual.

### BIT-048 · El job `rabbitmq` corrió en GitHub y pasó; el PR 7 se fusionó antes de que terminara

- **Qué se hizo:** limpieza tras la fusión del PR 7 (`bb58585`, 2026-11-06 19:52:40 UTC): `main` local actualizado, rama local `fix/outbox-contratos-colas` borrada y este registro de lo que mostró la primera corrida del CI en GitHub. No cambia código.
- **Cómo se hizo:** se consultó la corrida del PR con `gh run view` y `gh pr view`.
  - **Resultado:** `test`, `postgres` y `rabbitmq` terminaron en `SUCCESS`. En `rabbitmq`: 16 + 8 + 8 + 131 + 27 + 95 = **285 pruebas, 0 fallos, 0 errores, 0 omitidas**, `BUILD SUCCESS`, 3 min 24 s de Maven. Con eso queda comprobado en un runner de GitHub que `docker pause` y `rabbitmqctl stop_app` funcionan, que era lo sin verificar de BIT-046.
  - **Duración en frío** (de 19:50:06 UTC): `test` 113 s, `postgres` 137 s, `rabbitmq` 216 s (19:53:42), muy por debajo de los 25 min del límite.
  - **El push a `main`** del commit de fusión también pasó (corrida 42283476265).
- **Dato que corrijo:** el PR se fusionó a las 19:52:40 y `rabbitmq` terminó a las 19:53:42, **unos 62 s después**. Es decir, se fusionó con ese job todavía en curso, y yo lo di por verde sin mirar la hora. Pasó, pero la fusión no esperó al resultado. Es lo que evitaría marcar `rabbitmq` como verificación requerida.
- **Afectaciones:** ninguna en código, contratos ni datos. Solo cambia el estado de BIT-046 y BIT-047, que ya no tienen el CI sin verificar.
- **Sigue pendiente:** la versión de PostgreSQL de producción (V011 exige 15 o más), marcar `rabbitmq` como verificación requerida (decisión de quien administra el repositorio) y el resto de lo anotado en BIT-047.
- **Sin tocar, por si son tuyas:** las ramas locales `contracts-v1`, `feat/pruebas-postgres`, `feat/pruebas-rabbitmq` y `feat/token-por-empresa` siguen existiendo; no se comprobó si están fusionadas.

### BIT-049 · Plan del frente de roles y membresías con alta de empleados por RH (M0)

- **Qué se hizo:** se escribió el plan de ocho etapas (M0 a M8) del frente de roles y membresías, con cuatro diagramas (dos de secuencia, uno de flujo y uno de estados) y las decisiones tomadas, en `documentacion/diagramas-roles-membresias.md`. Se registró ERR-029. No cambia código.
- **Cómo se hizo:** lectura del contrato OpenAPI (secciones 33 a 39), de `CompanyMembership`, `Role`, `Account`, `AuthController`, `CompanyAccessService` y las migraciones `V003`, `V006`, `V009` y `V018`.
  - **Hallazgo:** el inicio de sesión busca la cuenta por el correo de la persona dueña (`findByOwnerEmail`) y una `Account` exige una persona dueña con RFC, único en todo el sistema (V018). Un empleado necesita cuenta para iniciar sesión, así que al activar se crea una con los datos que RH registró.
  - **Hallazgo:** nada en el código crea membresías (`CompanyMembership.create` solo se usa en el dominio) y no hay envío de correo en ningún módulo.
- **Afectaciones:** ninguna en código, contratos ni datos. Fija el diseño de M1 a M8.
- **Sin verificar:** si la persona dueña exige campos que RH no registra (fecha de nacimiento, teléfono, domicilio); lo dirá la primera prueba de M3.

### BIT-050 · Ver membresías, roles y mis permisos efectivos (M1)

- **Qué se hizo:** cinco rutas de lectura bajo `/api/v1/companies/{publicCompanyId}`: `GET /memberships` (filtros `status`, `branchId`, `roleId`; paginación `limit` y `after`), `GET /memberships/{id}`, `GET /memberships/me/effective-permissions`, `GET /roles` (filtros `type` y `status`) y `GET /roles/{id}`. Los puertos de membresías y roles ya existían, pero no tenían adaptador.
- **Cómo se hizo:**
  - **RED:** `MembershipsReadIntegrationTest` (7 pruebas) contra el código sin rutas → 7 de 7 fallan con 404, la causa buscada.
  - **GREEN:** misma clase → 7 de 7, más `RequiredPermissionsContractTest` (2) y `OpenApiContractTest` (2), que comparan cada ruta con su `x-required-permission` del contrato.
  - **Código:** adaptadores `JdbcMembershipRepositoryAdapter` y `JdbcRoleRepositoryAdapter` (SQL directo, como `EffectivePermissions`), servicios `MembershipApplicationService` y `RoleApplicationService`, controladores `MembershipController` y `RoleController`, DTO nuevos (`PageDto`, `MembershipSummaryDto`, `MembershipDetailDto`, `RoleViewDto`, `EffectivePermissionsDto`), `InvalidRequestException` con su manejador (400), y el método `findAssignmentsByPublicCompanyId` en el puerto de membresías. Los roles de una membresía se guardan por nombre y la API los publica por identificador.
  - **Migración `V026`:** los tres roles del sistema reciben `effective_permissions.read_own`; sin eso, ningún rol salvo la persona dueña podía consultar sus propios permisos.
  - **Mutaciones temporales (script, 4), todas detectadas y revertidas, con la huella de cada archivo igual a la de antes:** M1 los roles incluyen los de otras empresas → cae 1; M2 el detalle no comprueba la empresa → cae 1; M3 la página nunca da cursor → cae 1; M4 un rol de otra empresa se puede consultar → cae 1.
  - **Suite de company-management:** 138 pruebas, 0 fallos, 6 omitidas (broker y PostgreSQL reales).
- **Incidente mío:** la primera corrida completa falló en dos pruebas. Una era `CompanyAccessIntegrationTest`, que esperaba exactamente dos permisos para un miembro STAFF; ahora recibe también `effective_permissions.read_own` y la expectativa se actualizó. La otra era un efecto de mi script de mutaciones: al restaurar el archivo su fecha quedó anterior a la clase compilada y Maven conservó la clase mutada. El script ahora actualiza la fecha al restaurar y la segunda corrida completa pasó.
- **Afectaciones:** los roles `COMPANY_ADMIN`, `BRANCH_MANAGER` y `STAFF` tienen un permiso más, y el token de un miembro lo lleva. El contrato OpenAPI ya declaraba estas rutas; no cambió.
- **Sin verificar:** los adaptadores solo corrieron sobre H2 (la suite con `-Ppostgres` se corre en M8). El contrato define `permissionsVersion` y la versión de los permisos no existe, así que no se publica. La consulta de permisos de otra persona (`GET /effective-permissions/{userId}`) no se hizo. El filtro por rol se aplica en memoria, no en SQL: sirve para el tamaño de un equipo de empresa pequeña, no para decenas de miles de membresías.

### BIT-051 · Roles propios de la empresa: crear, editar, desactivar y borrar (M2)

- **Qué se hizo:** cuatro rutas de escritura sobre `/api/v1/companies/{publicCompanyId}/roles`: `POST` (crear, con `Idempotency-Key`), `PATCH /{id}` (cambiar permisos, con `If-Match` opcional), `POST /{id}/deactivation` y `DELETE /{id}?confirmation=true` (borrado lógico). Emiten `role.created`, `role.updated`, `role.deactivated` y `role.deleted`, que el AsyncAPI ya declaraba.
- **Cómo se hizo:**
  - **RED:** `CustomRolesIntegrationTest` (11 pruebas) contra el código sin esas rutas → 11 de 11 fallan con 405, la causa buscada.
  - **GREEN:** misma clase → 11 de 11; con `MembershipsReadIntegrationTest` (7), `RequiredPermissionsContractTest` (2), `OpenApiContractTest` (2) y `OutboxEventsContractIntegrationTest` (1, ampliada con los cuatro eventos de roles) pasan. Para el contrato OpenAPI se añadieron las respuestas 400 y 415 de «crear rol» y «editar rol» en `openapi-company-management-v1.yaml`.
  - **Reglas:** el nombre no se repite en la empresa (sin distinguir mayúsculas) ni coincide con un rol del sistema → 409; solo se da un permiso que quien actúa tiene (`Permissions.grants` con su permiso efectivo de hoy; al editar solo cuenta lo que se agrega) → 422; el comodín total `*` no se delega → 422; un permiso limitado por sucursal → 422 porque el modelo todavía no lo soporta; un permiso con formato inválido, nombre vacío o de más de 160 caracteres, o lista vacía → 400; los roles del sistema no se editan, desactivan ni borran → 422; el nombre de un rol no cambia → 422; un rol que alguna membresía todavía tiene (de cualquier estado) no se borra → 409.
  - **Borrado lógico:** `RoleStatus.DELETED`. El rol se conserva en la base, desaparece de lista y consulta y su nombre se puede volver a usar. `EffectivePermissions` solo cuenta roles `ACTIVE`, así que desactivar o borrar quita los permisos en la siguiente petición (probado).
  - **Código:** `RoleApplicationService` (con Outbox e idempotencia), `RoleController`, `Role.markDeleted`, `ConflictException` con su manejador (409), y el servicio de membresías ya ignora roles borrados al traducir nombres a identificadores.
  - **Mutaciones temporales (script, 7), todas detectadas (cada una hizo fallar una prueba) y revertidas, con la huella de `RoleApplicationService` igual a la de antes:** M1 sin la regla «nadie da lo que no tiene», M2 se borra un rol en uso, M3 se ignora `If-Match`, M4 el nombre distingue mayúsculas, M5 el rol borrado sigue visible, M6 no sale `role.deleted`, M7 se permite el comodín `*`.
  - **Suite de company-management:** 149 pruebas, 0 fallos, 6 omitidas (broker y PostgreSQL reales).
- **Afectaciones:** `RoleStatus` gana un valor y los adaptadores lo guardan como texto; no hay migración porque la columna no tiene restricción. Los eventos de roles ya existían en el contrato y ahora se emiten.
- **Sin verificar:**
  - **Nombre repetido en paralelo:** la unicidad se comprueba en la aplicación, no con un índice (H2 no admite índices parciales), así que dos peticiones simultáneas con el mismo nombre podrían crear dos roles.
  - **Descripción:** el contrato tiene `description` en el rol y no se guarda; llega y se descarta.
  - **Permisos sin catálogo:** el formato se valida, pero no que el permiso exista, porque no hay catálogo sembrado.
  - **Un rol borrado cuyo nombre se reutiliza:** las membresías guardan el rol por nombre. Como no se borra un rol en uso, no queda ninguna membresía apuntándole, pero es una fragilidad del modelo.
  - Solo corrió sobre H2; la suite con `-Ppostgres,rabbitmq` se corre en M8.

### BIT-052 · RH registra a las personas del equipo con sus datos, rol y sucursales (M3)

- **Qué se hizo:** cuatro rutas bajo `/api/v1/companies/{publicCompanyId}/employees`: `POST` (registrar, con `Idempotency-Key`), `GET` (lista con `status`, `limit` y `after`), `GET /{id}` y `PATCH /{id}` (corregir mientras la persona no activa su acceso). El perfil guarda nombre, apellidos, fecha de nacimiento, RFC, CURP, teléfono, correo, estado, domicilio, los roles y las sucursales que RH eligió, y el tipo de perfil (`EMPLEADO`). Queda en `PENDING_ACTIVATION`. Todavía no se envía nada: el correo y la activación son M4 y M5.
- **Cómo se hizo:**
  - **RED:** `EmployeesIntegrationTest` (11 pruebas) contra el código sin esas rutas → 11 de 11 fallan con 404, la causa buscada.
  - **GREEN:** misma clase → 11 de 11, con M1 (7), M2 (11) y las pruebas de contrato (4) en verde. Las rutas nuevas se documentaron en `openapi-company-management-v1.yaml` (cuatro operaciones y tres esquemas, con su `x-required-permission`).
  - **Tablas y permisos:** `V028` crea `company_management.employee_profile` con índices únicos por empresa en RFC, correo y CURP (una persona puede trabajar en dos empresas). `V027` da `employees.*`, `operations.*` y `operational_context.select` a `COMPANY_ADMIN`: dar un rol exige tener todos sus permisos, y sin esos tres la administración no podía registrar a nadie con los roles STAFF ni BRANCH_MANAGER.
  - **Reglas:** formato de RFC, CURP, correo y fecha, y campos obligatorios → 400; el RFC, el correo y la CURP no se repiten dentro de la empresa → 409; los roles deben existir en la empresa, estar activos y ser delegables por quien registra (todos sus permisos) → 422; el rol de dueño de la cuenta nunca se da → 422; las sucursales deben ser de la empresa → 422; si el correo es de una cuenta con otro RFC, o el RFC de una cuenta con otro correo, → 409 con un mensaje que no dice cuál dato chocó; si coinciden ambos, se admite (esa cuenta será su acceso); la persona dueña de la cuenta no se registra como empleada → 422.
  - **Privacidad:** RFC, CURP y correo solo salen en las respuestas a quien tiene `employees.read`; no se escriben en el registro (el adaptador descarta el mensaje de la base de datos, que cita el valor repetido) ni en eventos (una prueba lee todos los eventos de la empresa); la lista de membresías no los trae. M3 no emite ningún evento.
  - **Código:** `EmployeeProfile` (con `PersonalData`), `EmployeeProfileRepositoryPort`, `JdbcEmployeeProfileRepositoryAdapter`, `EmployeeApplicationService`, `EmployeeController`, `EmployeeInput`, `EmployeeDto`, y `PageCursor`, que sustituye la copia privada del cursor en `MembershipApplicationService`.
  - **Mutaciones temporales (script, 8), todas detectadas y revertidas, con la huella de `EmployeeApplicationService` igual a la de antes:** M1 sin validar el RFC, M2 sin validar la CURP, M3 sin la regla de delegación, M4 un correo con otro RFC pasa, M5 la dueña de la cuenta se registra, M6 al corregir choca con sí mismo, M7 un perfil de otra empresa se ve, M8 se da el rol de dueño. Antes de lanzarlas se añadió a la prueba el caso del rol de dueño, que ninguna prueba cubría.
  - **Suite de company-management:** 160 pruebas, 0 fallos, 6 omitidas (broker y PostgreSQL reales).
- **Afectaciones:** `COMPANY_ADMIN` tiene tres permisos más, y el token de un miembro con ese rol los lleva. Rutas y esquemas nuevos en el contrato OpenAPI. El contrato no define empleados; esta API es nueva y los nombres de campo siguen los del resto del contrato.
- **Sin verificar:**
  - **El correo y el RFC contra cuentas existentes** se comprueban al registrar. Si alguien crea una cuenta con ese correo después, el choque aparecerá al activar (M5).
  - **Fuga limitada de existencia:** un 409 de cuenta ajena frente a un 201 deja saber que ese par correo y RFC no coincide con una cuenta, aunque no cuál. Es parecido a lo que ya hace el registro de cuentas.
  - **Las personas se listan en memoria** (por empresa), igual que las membresías.
  - Solo corrió sobre H2; la suite con `-Ppostgres,rabbitmq` se corre en M8.

### BIT-053 · El sistema manda correos: puerto, adaptadores y recuperación de contraseña (M4)

- **Qué se hizo:** `MailPort` y tres adaptadores elegidos por `jcomercy.mail.mode`: `smtp` (entrega a un servidor SMTP con `spring-boot-starter-mail`), `recording` (guarda en memoria, para pruebas y trabajo local) y `disabled` (por defecto: falla a la vista en vez de tirar el correo). La recuperación de contraseña ya entrega su código por correo (ERR-029, resuelto).
- **Cómo se hizo:**
  - **RED (por compilación):** `MailAdaptersTest`, `PasswordRecoveryMailIntegrationTest` y `PasswordRecoveryMailFailureIntegrationTest` no compilaban porque `MailPort` y los adaptadores no existían.
  - **GREEN:** 12 pruebas, 12 de 12: 8 de adaptadores y elección de modo, 3 de la recuperación con correo y 1 con el servidor de correo caído.
  - **Qué comprueban:** el correo llega con el asunto «Cambia tu contraseña de JComercy» y un enlace `{jcomercy.public-url}/recuperar-contrasena?codigo=…` de 15 minutos; el enlace cambia la contraseña, con la nueva se entra y con la vieja no, y no sirve dos veces; dos peticiones dan enlaces distintos; el correo en mayúsculas encuentra la misma cuenta; un correo que no existe recibe 202 y no se le manda nada; si el servidor de correo falla, la respuesta sigue siendo 202; el correo no lleva el identificador de la cuenta ni la contraseña; el error del SMTP no cita al destinatario; con `mode=smtp` y sin servidor el sistema no arranca.
  - **Diseño:** `AccessMailer` arma el correo y lo manda después de confirmar la transacción que guardó el código, en otro hilo: así el enlace funciona al abrirlo y pedir la recuperación de una cuenta que existe no tarda más que la de una que no. Un fallo se anota en el registro sin el código ni el destinatario. El código solo viaja en el correo: no se devuelve en la respuesta ni se escribe en el registro. `application.yml` documenta los modos; `SPRING_MAIL_HOST`, `SPRING_MAIL_USERNAME` y `SPRING_MAIL_PASSWORD` se pasan por variable de entorno y no se escriben ahí. Las pruebas usan `recording` desde su `application.properties`.
  - **Mutaciones temporales (script, 5), todas detectadas y revertidas, con la huella de cada archivo igual a la de antes:** M1 el enlace usa otro nombre de parámetro → caen 2; M2 la recuperación no manda el correo → cae 1 y falla 1 por error; M3 el SMTP no pone remitente → cae 1; M4 el error del SMTP se deja pasar sin traducir → cae 1; M5 el modo por defecto deja de ser `disabled` → cae 1.
  - **Suite de company-management:** 172 pruebas, 0 fallos, 6 omitidas (broker y PostgreSQL reales).
- **Afectaciones:** dependencia nueva `spring-boot-starter-mail`. Claves nuevas en `application.yml`: `jcomercy.public-url`, `jcomercy.mail.mode`, `jcomercy.mail.from` y `spring.mail.*`. **Despliegue:** sin `JCOMERCY_MAIL_MODE=smtp` y un servidor de correo, la recuperación de contraseña responde 202 pero no entrega nada y deja un error en el registro. Es el modo por defecto a propósito.
- **Sin verificar:**
  - **El envío real por SMTP:** no hay servidor de correo elegido y no se probó contra uno; el adaptador solo se probó con un `JavaMailSender` simulado. Hace falta el servidor, el usuario y un remitente verificado.
  - **La pantalla del enlace:** `/recuperar-contrasena` no existe en el frontend, que es una maqueta; el enlace apunta a una dirección que todavía no atiende.
  - **Correos perdidos:** si el hilo de envío falla, o el proceso se detiene entre confirmar y enviar, el correo no se reintenta. Quien lo pidió puede pedirlo otra vez.
  - Las invitaciones usarán el mismo puerto en M5, con un envío que sí informa su resultado.

### BIT-054 · Invitación por correo y activación del acceso del empleado (M5)

- **Qué se hizo:** RH registra a una persona (M3) y el sistema le manda un enlace por correo; la persona lo abre, elige su contraseña y queda con acceso. Rutas nuevas: `POST` y `DELETE /api/v1/companies/{publicCompanyId}/employees/{id}/invitation` (reenviar y cancelar), y dos rutas públicas, `GET /api/v1/employee-invitations/{code}` (ver a quién se invita) y `POST /api/v1/employee-invitations/{code}/acceptance` (activar). Las respuestas de empleados traen ahora `invitation` con su estado (`PENDING`, `ACCEPTED`, `CANCELLED` o `EXPIRED`) y el del correo (`PENDING`, `SENT` o `FAILED`, «correo no enviado»).
- **Cómo se hizo:**
  - **RED:** `EmployeeActivationIntegrationTest` (13), `EmployeeInvitationMailFailureIntegrationTest` (1) y `EmployeeInvitationResendLimitIntegrationTest` (1) contra el código sin esas rutas → 15 pruebas, 14 fallan por aserción y 1 por error, todas por la funcionalidad que falta.
  - **GREEN:** 15 de 15 a la primera corrida, con `EmployeesIntegrationTest` (11) y las pruebas de contrato en verde. `OutboxEventsContractIntegrationTest` se amplió con un alta, una activación con el enlace del correo y una cancelación, y ahora comprueba contra el AsyncAPI `membership.invitation.created`, `.accepted`, `.revoked` y `membership.created`.
  - **Tabla:** `V029` crea `employee_invitation`. Solo guarda la huella SHA-256 del código; el código (32 bytes aleatorios) viaja únicamente en el correo. «Vencida» no se guarda: se deduce de `expires_at` (7 días).
  - **Activar:** una sola transacción que crea la cuenta (con `AccountApplicationService.registerAccount`, con la clave de idempotencia nueva en cada intento para que un reintento no reciba una cuenta deshecha), la membresía, las asignaciones de sucursal, marca a la persona `ACTIVE` y la invitación `ACCEPTED`. Si algo falla no queda nada a medias (probado con contraseña corta y rol desactivado). Quien ya tiene cuenta (mismo correo y mismo RFC) debe traer el token de su cuenta: sin sesión → 401, con otra cuenta → 403, y su contraseña no se toca.
  - **Reglas:** un enlace vencido, usado, cancelado o inexistente responde el mismo 404 (se comparó el cuerpo, sin citar el código); la empresa debe estar activa → 422; los roles deben seguir activos → 422; si la persona ya pertenece a la empresa → 409; solo una invitación vigente por persona (reenviar o cancelar deja sin efecto la anterior); entre reenvíos hay un tiempo mínimo (`jcomercy.invitations.resend-min-interval-seconds`, 60 por defecto) → 409; reenviar o cancelar exige `employees.invite`, que `COMPANY_ADMIN` ya tiene por `employees.*`.
  - **Correo:** `InvitationMailer` lo manda al confirmar la transacción y en el mismo hilo, y anota si salió (`SENT`) o no (`FAILED`) en su propia transacción. Es lo contrario de la recuperación de contraseña, que sale en otro hilo y no avisa: aquí quien registra es una persona con permiso y necesita saberlo. `AfterCommit` se extrajo de `AccessMailer` y lo usan los dos.
  - **Eventos:** los de invitación se publican con los datos de la membresía que el contrato define (empresa, roles y estado), sin identificador de membresía porque todavía no existe, y sin correo ni datos personales. Una prueba lee **todos** los eventos de la base y comprueba que no llevan RFC, CURP, correo ni contraseña de ninguna de las dos personas.
  - **Mutaciones temporales (script, 12), todas detectadas y revertidas, con la huella de cada archivo igual a la de antes:** M1 el enlace sirve aunque esté usado o vencido → caen 3; M2 se activa con la empresa inactiva; M3 se omite la sesión de quien ya tiene cuenta; M4 sirve la sesión de otra cuenta; M5 no se comprueba la membresía repetida; M6 reenviar no cancela la anterior; M7 el evento `membership.created` cambia de nombre → caen 2; M8 aceptar no marca la invitación como usada; M9 se ignora el tiempo mínimo entre reenvíos; M10 se acepta un rol desactivado; M11 un correo fallido se anota como enviado; M12 la sesión de la cuenta no llega al servicio → caen 2.
  - **Guarda del repositorio:** `RestOwnershipIntegrationTest` exige que toda ruta sea pública a propósito o esté cubierta por la comprobación de pertenencia. Detectó las dos rutas públicas nuevas y se declararon como públicas, con la razón escrita.
  - **Suite de company-management:** 187 pruebas, 0 fallos, 6 omitidas (broker y PostgreSQL reales).
- **Afectaciones:** tabla nueva, tres rutas públicas y dos de RH; `SecurityConfig` deja pasar `/api/v1/employee-invitations/**` sin sesión. `EmployeeDto` gana el campo `invitation` y `EmployeeApplicationService.register` recibe quién registra y la correlación. Sin `JCOMERCY_MAIL_MODE=smtp` el alta se guarda y la invitación queda en `FAILED` (el modo por defecto es `disabled` a propósito).
- **Sin verificar:**
  - **El envío real por SMTP**, igual que en BIT-053.
  - **La pantalla `/activar-acceso`** no existe en el frontend, que es una maqueta; el enlace apunta a una dirección que todavía no atiende.
  - **Fuerza bruta contra el código:** no hay límite de intentos en las rutas públicas; con 32 bytes aleatorios adivinar uno es inviable, pero un atacante puede generar carga.
  - **Fugas limitadas de existencia:** `accountExists` en la consulta, y el 401/403 de la activación, le dicen a quien tiene el código si ese correo tiene cuenta. Solo lo ve quien recibió el correo.
  - **Una persona que ya se había revocado** y se vuelve a invitar choca con la restricción de una sola membresía por empresa y usuario (409 en la activación); reactivar una membresía revocada no está resuelto (M7).
  - **Un correo que no sale por un fallo del proceso** entre confirmar y enviar queda en `PENDING`, sin reintento automático; RH puede reenviar.
  - Solo corrió sobre H2; la suite con `-Ppostgres,rabbitmq` se corre en M8.

### BIT-055 · Sucursales de una persona: listar, agregar, suspender y quitar (M6)

- **Qué se hizo:** cuatro rutas bajo `/api/v1/companies/{publicCompanyId}/memberships/{membershipId}/assignments`: `GET` (lista), `POST` (agregar, con `Idempotency-Key`), `PATCH /{id}` (suspender o reactivar, con `If-Match` opcional) y `DELETE /{id}` (quitar, con `Idempotency-Key`). Emiten `branch-assignment.created`, `.updated` y `.revoked`, que el AsyncAPI ya declaraba. La activación de acceso de M5 ahora también emite `branch-assignment.created` por cada sucursal que crea (antes no lo hacía).
- **Cómo se hizo:**
  - **RED:** `BranchAssignmentsIntegrationTest` (9 pruebas) contra el código sin esas rutas → 9 de 9 fallan con 404, la causa buscada.
  - **GREEN:** misma clase → 9 de 9, con M1, M5, `RestOwnershipIntegrationTest` y las pruebas de contrato en verde. `OutboxEventsContractIntegrationTest` se amplió con agregar, suspender y quitar una sucursal y comprueba los tres eventos contra el AsyncAPI.
  - **Reglas:** la sucursal debe existir en la empresa → 422; una sucursal repetida → 409; no se agregan a una membresía revocada → 422; **los roles son de la persona, no de cada sucursal**: pedir roles distintos de los que ya tiene, o permisos sueltos, se rechaza con 422 explicándolo (el contrato prevé roles por sucursal y el modelo todavía no los distingue); la sucursal de una asignación no se cambia (se quita y se agrega la otra) → 422; estado inválido o ausente → 400; versión vieja en `If-Match` → 409.
  - **La última sucursal:** una persona con la membresía activa no se queda sin su última sucursal activa (ni suspendiéndola ni quitándola) → 409 con la instrucción de suspender su membresía en su lugar. Con la membresía suspendida o revocada sí se puede. El contrato habla de validar operaciones pendientes y sesiones activas; no hay módulo de operaciones, así que esta es la regla que se aplicó.
  - **Retirar sin borrar:** `AssignmentStatus.REMOVED`. La fila se conserva, desaparece de la lista, del detalle de la membresía, del filtro por sucursal y del token, y volver a agregar esa sucursal reutiliza la misma fila. Suspender o quitar saca la sucursal del token en la siguiente entrada a la empresa (probado).
  - **Permisos:** `V030` da `assignments.*` a `COMPANY_ADMIN`; sin eso la administración no podía usar las rutas.
  - **Código:** `AssignmentApplicationService`, `BranchAssignmentController`, `AssignmentDto`, `AssignmentEvents` (lo comparten M5 y M6), `BranchAssignment.remove` y `restore`. En el contrato, `AssignmentRequest` ya no exige `roleIds` y `Assignment` gana `version`; se añadieron 400, 415 y 422 a las operaciones con cuerpo.
  - **Mutaciones temporales (script, 11), todas detectadas y revertidas, con la huella de cada archivo igual a la de antes:** M1 se quita la última sucursal activa, M2 la regla también bloquea a una persona suspendida, M3 se admite una sucursal repetida, M4 se agrega a una membresía revocada, M5 se aceptan roles por sucursal, M6 la lista muestra las retiradas, M7 se cambia la sucursal de una asignación, M8 se ignora `If-Match`, M9 el evento de retirar cambia de nombre → caen 2, M10 el filtro por sucursal cuenta las retiradas, M11 el evento de retirar publica estado.
  - **Suite de company-management:** 196 pruebas, 0 fallos, 6 omitidas (broker y PostgreSQL reales).
- **Afectaciones:** `AssignmentStatus` gana `REMOVED` (la columna no tiene restricción, no hay migración de estructura). `COMPANY_ADMIN` tiene un permiso más. Cambios en el contrato OpenAPI. La lista de asignaciones no se pagina: una persona tiene tantas como sucursales.
- **Sin verificar:**
  - **Roles y permisos por sucursal** quedan sin implementar (el modelo guarda los roles en la membresía).
  - **Cambiar los roles de una persona ya activa** (`PATCH /memberships/{id}` del contrato) no se hizo: no estaba en el plan. Hoy, para cambiar el rol hay que revocar y volver a registrar.
  - **Dos peticiones simultáneas** que quiten las dos últimas sucursales activas de una persona podrían saltarse la regla: se comprueba en la aplicación, sin bloqueo de la fila.
  - Solo corrió sobre H2; la suite con `-Ppostgres,rabbitmq` se corre en M8.

### BIT-056 · Suspender, reactivar y revocar el acceso de una persona (M7)

- **Qué se hizo:** tres rutas `POST` bajo `/api/v1/companies/{publicCompanyId}/memberships/{membershipId}`: `/suspension`, `/reactivation` y `/revocation`, con `Idempotency-Key`. Responden `LifecycleResponse` del contrato (`id`, `status`, `changedAt`, `correlationId`) y emiten `membership.suspended`, `membership.reactivated` y `membership.revoked`, que el AsyncAPI ya declaraba.
- **Cómo se hizo:**
  - **RED:** `MembershipLifecycleIntegrationTest` (8 pruebas) contra el código sin esas rutas → 8 de 8 fallan con 404, la causa buscada.
  - **GREEN:** misma clase → 8 de 8 a la primera, con `OutboxEventsContractIntegrationTest` (ampliada con suspender, reactivar y revocar a una persona y comprobando los tres eventos contra el AsyncAPI), `RequiredPermissionsContractTest`, `OpenApiContractTest`, `RestOwnershipIntegrationTest` y M1 en verde.
  - **Efecto inmediato (probado):** al suspender, el token de empresa que la persona ya tenía responde 403 en la siguiente petición, no puede volver a entrar a la empresa y la empresa desaparece de su lista de accesos; al reactivar, el mismo token vuelve a servir. Funciona porque cada petición revisa la membresía en la base de datos.
  - **Reglas:** solo se suspende a quien está activo y solo se reactiva a quien está suspendido → 409 en otro caso; revocar sirve desde activa o suspendida, es definitivo (después no se puede suspender, reactivar ni revocar → 409) y exige registrar a la persona otra vez; **nadie se suspende ni se revoca a sí mismo** → 422, para no quedarse fuera de la empresa sin poder deshacerlo; la membresía de otra empresa o inexistente → 404; repetir la clave de idempotencia no repite el efecto ni el evento (probado). Los permisos son `memberships.suspend`, `.reactivate` y `.revoke`, que `COMPANY_ADMIN` ya tiene por `memberships.*`.
  - **Eventos:** `MembershipData` del contrato (membresía, empresa, persona, roles y estado nuevo), sin correo ni datos personales (probado).
  - **Código:** `MembershipLifecycleService`, `LifecycleDto` y las tres rutas en `MembershipController`. `CompanyMembership` ya tenía `suspend`, `reactivate` y `revoke`, pero nada los llamaba. En el contrato se añadió 422 a suspender y revocar.
  - **Mutaciones temporales (script, 8), todas detectadas y revertidas, con la huella de cada archivo igual a la de antes:** M1 se permite suspenderse a sí mismo, M2 se suspende a quien no está activo → caen 2, M3 se reactiva a quien no está suspendido → caen 2, M4 se revoca dos veces, M5 el evento de reactivar cambia de nombre → caen 2, M6 se actúa sobre la membresía de otra empresa, M7 el cambio no se guarda → caen 6, M8 la ruta de revocar exige otro permiso que el contrato.
  - **Suite de company-management:** 204 pruebas, 0 fallos, 6 omitidas (broker y PostgreSQL reales).
- **Afectaciones:** ninguna tabla ni migración nueva. Rutas nuevas en el contrato OpenAPI ya existentes (se completó la respuesta 422).
- **Sin verificar:**
  - **Inventario:** valida el token por su cuenta y no revisa la membresía, así que una persona suspendida o revocada sigue pudiendo usar inventario hasta que su token venza (una hora por defecto). No se tocó inventario en este frente.
  - **Los canales en vivo y el contexto operativo** que menciona el contrato (cerrar WebSockets, invalidar contextos) no existen todavía en este módulo.
  - **Motivo y confirmación:** el contrato de suspensión habla de un `reasonCode` y una confirmación; la ruta del contrato para la membresía no declara cuerpo y no se guardó ningún motivo.
  - **Revocar y volver a invitar:** la restricción de una sola membresía por empresa y usuario impide dar de alta otra vez a una persona revocada (409 al activar); reactivar una revocada no existe por diseño, y falta una salida para recontratar.
  - **Cambiar el rol de una persona activa** (`PATCH /memberships/{id}`) sigue sin hacerse.
  - Solo corrió sobre H2; la suite con `-Ppostgres,rabbitmq` se corre en M8.

### BIT-057 · Cierre del frente de roles y membresías con alta de empleados por RH (M8)

- **Qué se hizo:** verificación final de las etapas M0 a M7 (BIT-049 a BIT-056) en la rama `feat/roles-membresias`, con un commit por etapa. Se encontró y resolvió un error de las pruebas con PostgreSQL real (ERR-030).
- **Cómo se hizo:**
  - **Suite normal** (`mvn -B -ntp test`) → `BUILD SUCCESS`, **358 pruebas** (16 + 8 + 8 + 204 + 27 + 95), 13 omitidas (las de broker y PostgreSQL reales: 6 en company-management y 7 en inventario), sin Docker.
  - **Suite con PostgreSQL 16 y RabbitMQ 3.13 reales** (`mvn -B -ntp -Ppostgres,rabbitmq test`) → la primera corrida **falló**: 7 errores en `OutboxDispatcherConnectionIntegrationTest`, `OutboxRabbitMqIntegrationTest` y `GraphQlOpenModeIntegrationTest`, por `too many clients already` (ERR-030), y los módulos de inventario no llegaron a correr. Con `max_connections=500` en el contenedor de pruebas, la segunda corrida completa pasó: `BUILD SUCCESS`, **358 de 358**, ninguna omitida. Sin contenedores de pruebas sobrantes.
  - **Lo que esto verifica por primera vez sobre PostgreSQL:** las migraciones `V026` a `V030`, los cuatro adaptadores con SQL directo que se escribieron (membresías y asignaciones, roles, perfiles de empleado e invitaciones, con sus lecturas de `OffsetDateTime` y `UUID`), y los índices únicos por empresa.
  - **AsyncAPI:** no necesitó cambios. Los 14 tipos de evento que este frente emite (`role.*`, `membership.*`, `membership.invitation.*`, `branch-assignment.*`) ya estaban declarados, y `OutboxEventsContractIntegrationTest` los comprueba contra el contrato con sus flujos reales. Los eventos de invitación se publican con los datos de la membresía que el contrato define, sin identificador de membresía (todavía no existe) y sin datos personales.
- **Resumen por etapa:**

  | Etapa | Entrada | Qué entrega | Pruebas nuevas | Mutaciones |
  |---|---|---|---|---|
  | M0 | BIT-049 | Plan, diagramas y ERR-029 | (documentación) | |
  | M1 | BIT-050 | Ver membresías, roles y mis permisos | 7 | 4 |
  | M2 | BIT-051 | Roles propios de la empresa | 11 | 7 |
  | M3 | BIT-052 | Perfil de empleado por RH | 11 | 8 |
  | M4 | BIT-053 | Correo y recuperación de contraseña | 12 | 5 |
  | M5 | BIT-054 | Invitación y activación del acceso | 15 | 12 |
  | M6 | BIT-055 | Sucursales de una persona | 9 | 11 |
  | M7 | BIT-056 | Suspender, reactivar y revocar | 8 | 8 |

- **Afectaciones:** migraciones `V026` a `V030` en company-management; dependencia `spring-boot-starter-mail`; rutas nuevas en el contrato OpenAPI; el rol `COMPANY_ADMIN` ganó `employees.*`, `assignments.*`, `operations.*`, `operational_context.select` y `effective_permissions.read_own`. Con el modo de correo por defecto (`disabled`), la recuperación de contraseña y las invitaciones no entregan nada hasta configurar `JCOMERCY_MAIL_MODE=smtp`.
- **Pendiente y sin verificar (nada de esto se oculta):**
  - **Correo real:** el envío por SMTP no se probó contra ningún servidor; falta elegir el servicio, el remitente verificado y la dirección pública de la aplicación (`JCOMERCY_PUBLIC_URL`).
  - **Pantallas:** el frontend sigue siendo una maqueta. No existen `/activar-acceso` ni `/recuperar-contrasena`, a donde apuntan los enlaces de los correos, ni pantallas para registrar equipo, roles ni sucursales.
  - **Inventario** valida el token por su cuenta y no revisa la membresía: una persona suspendida o revocada sigue usándolo hasta que su token venza (una hora por defecto).
  - **Cambiar el rol de una persona ya activa** (`PATCH /memberships/{id}`), **roles y permisos por sucursal**, y la **consulta de los permisos de otra persona** no se hicieron.
  - **Recontratar** a una persona revocada no tiene salida (restricción de una sola membresía por empresa y usuario).
  - **Una cuenta de empleado puede crear empresas propias:** nada lo impide hoy; las rutas de empresas no distinguen el tipo de cuenta.
  - **Condiciones de carrera:** el nombre único de un rol, la última sucursal activa de una persona y el código de una invitación se comprueban en la aplicación, sin bloqueo; dos peticiones simultáneas podrían saltarse las dos primeras reglas.
  - **Sin límite de intentos** en las rutas públicas de invitación y recuperación.
  - **Datos personales:** RFC y CURP se guardan en claro en `employee_profile`; no hay cifrado en reposo ni política de retención.
  - **Estabilidad:** la suite de company-management pasó completa al cerrar cada etapa (M1 a M7), la de todos los módulos pasó al cerrar, y la que usa servicios reales pasó en su segunda corrida (la primera falló por ERR-030). Eso no demuestra que no haya fallas intermitentes.

### BIT-058 · Los correos salen por la consola mientras no hay servidor de correo

- **Qué se hizo:** un modo nuevo del puerto de correo, `jcomercy.mail.mode=console`, que imprime el correo completo (a quién va, asunto y cuerpo, con sus enlaces y códigos) en la consola y no manda nada a nadie. Es la decisión del usuario: todavía no se usa un servidor SMTP, y en pruebas y trabajo local los códigos y enlaces se leen en la consola.
- **Cómo se hizo:**
  - `ConsoleMailAdapter` (infra/mail) lo elige `@ConditionalOnProperty`. Para probar la aplicación a mano basta arrancarla con `JCOMERCY_MAIL_MODE=console`. El modo por defecto sigue siendo `disabled` (falla a la vista) y las pruebas automáticas siguen usando `recording`; `application.yml` documenta los cuatro modos.
  - **Resguardo:** el enlace lleva el código que da acceso y la consola es el registro, así que **el modo consola no arranca si el perfil activo es `prod` o `production`**. Lo comprueban las pruebas.
  - **Pruebas:** 3 nuevas en `MailAdaptersTest` (imprime a quién va, el asunto y el cuerpo con el enlace; se elige con su modo; se niega a arrancar en producción) y `ConsoleMailIntegrationTest` (2): con el enlace impreso en la consola se cambia una contraseña y se activa un acceso de punta a punta. 13 de 13 con las existentes de esa clase.
  - **RED:** las pruebas se escribieron antes que el código, **pero no se ejecutó el RED por compilación antes de implementar**; no hay evidencia de esa corrida. Como compensación, 5 mutaciones temporales (el asunto cambia de nombre, el resguardo ignora `production`, el resguardo se quita, el cuerpo no se imprime, el modo cambia de nombre) se detectaron todas y se revirtieron con la huella igual.
  - **Suite de company-management:** 209 pruebas, 0 fallos, 6 omitidas.
- **Afectaciones:** ninguna en datos ni en contratos. Con este modo, **el código de acceso queda en el registro de la aplicación**: cualquiera que lea la consola puede usar el enlace durante su vigencia (15 minutos la recuperación, 7 días la invitación). Por eso es solo para trabajo local.
- **Sin verificar:** la suite con `-Ppostgres,rabbitmq` no se volvió a correr con este cambio. Añade un contexto de Spring más, que usa 10 conexiones de las 500 que ahora admite el contenedor (ERR-030). El envío por SMTP real sigue sin probarse (BIT-053).

---

### BIT-059 · Ventas, etapa S0: contratos y documentos del módulo

- **Qué se hizo:** se escribieron los contratos del módulo de ventas antes de cualquier código: el REST (`openapi-sales-v1.yaml`, 5 rutas) y los eventos (`asyncapi-sales-v1.yaml`, 2 eventos), más el documento de diseño con las decisiones D1–D6, el flujo de la venta y las etapas S0 a S9. Es el primer paso del plan de ventas que la persona usuaria aprobó el 2026-11-07, con la venta única para todos los canales (`channel` y `externalReference`), solo el canal de mostrador, REST síncrono hacia inventario y eventos para avisar.
- **Cómo se hizo:**
  - `documentacion/openapi-sales-v1.yaml`: precios (`PUT` de un producto y `GET` de la empresa), venta de mostrador (`POST`, `GET` de la lista y de una venta) y cancelación. Cada operación declara su `x-required-permission`. `Sale` lleva `channel` (hoy solo `MOSTRADOR`) y `externalReference`. El estado de atención para ventas externas sin stock queda reservado en la descripción de `SaleStatus` y no está en el enum.
  - `documentacion/asyncapi-sales-v1.yaml`: `sales.sale.completed` y `sales.sale.cancelled` con el sobre común `EventEnvelope`; el `data` lleva `channel`, `externalReference`, el folio y las líneas. La cola será `jcomercy.events.sales.pending`, enlazada con `sales.#`.
  - `documentacion/diseno-modulo-ventas.md` (nuevo), una sección nueva en `matriz-contratos-permisos-propietarios.md`, una nota en `modelo-autorizacion-jcomercy.md` y un enlace en `estructura-base-jcomercy.md`.
  - **Verificación:** los dos YAML se cargan sin error con un intérprete de YAML (5 rutas y 2 canales). **No hay prueba automática de Java en esta etapa**: no existe aún el módulo `sales` que pueda arrancar. El RED y GREEN de contrato llegan con las rutas: `OpenApiContractTest` en S4 y S6, y la prueba de contrato de eventos en S8.
- **Afectaciones:** ninguna en datos ni en código. Los contratos son una promesa que S1 a S9 deben cumplir; las rutas pueden cambiar de detalle durante la implementación y, si cambian, hay que actualizar el contrato en la misma etapa. Los permisos `sales.*` y `inventory.reservations.write` **todavía no existen en ningún rol**: los siembra S1.
- **Deuda anotada:** Sales será la tercera copia del filtro JWT, del Outbox y de la idempotencia (decisión D4 del plan). Extraerlos a `jcomercy-core` queda como un frente aparte.

---
### BIT-060 · Ventas, etapa S1: permisos de ventas y permiso angosto de reservas

- **Qué se hizo:** los roles del sistema reciben los permisos de ventas, e inventario acepta un permiso angosto para apartar, liberar y confirmar stock. Quien vende (personal general) puede hacerlo sin poder recibir mercancía ni consultar existencias de más.
- **Cómo se hizo:**
  - **Inventario:** `ReservationController.canWrite` acepta `inventory.reservations.write` además de `inventory.stock.write` (`hasAnyPermission`, así que los comodines siguen valiendo). La lectura de disponibilidad sigue pidiendo `inventory.stock.read`.
  - **Company-management:** migración `V031__company_management_sales_permissions_for_system_roles.sql`. `COMPANY_ADMIN` suma `sales.*`; `BRANCH_MANAGER` suma `inventory.reservations.write`, `sales.create`, `sales.read`, `sales.cancel` y `sales.prices.write`; `STAFF` suma `inventory.reservations.write`, `inventory.products.read`, `inventory.warehouses.read`, `sales.create` y `sales.read`. Se conserva lo que dejaron V026, V027 y V030. **STAFF recibe además la lectura de productos y almacenes, que el plan no nombraba:** Ventas lee el producto en inventario con el token de quien vende y la petición lleva el `warehouseId`, así que sin esa lectura el personal no podría vender.
  - **Pruebas nuevas:** `ReservationNarrowPermissionIntegrationTest` (4, inventario): con solo el permiso angosto se aparta, se libera y se confirma; no se recibe stock ni se consulta; quien solo lee no aparta; el permiso respeta la sucursal del token. `SalesDefaultPermissionsIntegrationTest` (4, company-management): permisos de ventas por rol y los que conservan.
  - **RED:** inventario, 4 pruebas con 1 fallo (apartar con el permiso angosto respondía 403 en vez de 201; las otras 3 fijan comportamiento que ya existía). Company-management, 4 pruebas con 3 fallos (los tres roles sin permisos de ventas). **GREEN:** 4 de 4 en cada una, mismas pruebas.
  - **Prueba existente que cambió:** `CompanyAccessIntegrationTest.enteringAsAMemberNeverMixesTheOtherCompany` fijaba la lista exacta de permisos del personal; ahora lista los nuevos. Lo que protege (nada de `*` ni de la otra empresa) no cambió. La primera corrida completa falló por esa prueba y la segunda pasó.
  - **Suite completa por defecto (H2):** `mvn test` desde la raíz, BUILD SUCCESS: jcomercy-core 16, company-management 8 + 8 + 213 (6 omitidas), inventario 27 + 99 (7 omitidas). Las omitidas son las de los perfiles `postgres` y `rabbitmq`.
- **Afectaciones:** los roles del sistema de las empresas ya existentes cambian al aplicarse V031 (sube la `version` de las tres filas); los roles propios de cada empresa no. Una persona con rol `STAFF` ahora ve productos y almacenes de su empresa en inventario. El OpenAPI de inventario no declara permisos por ruta, así que no hubo contrato que actualizar.
- **Sin verificar:** la suite con `-Ppostgres,rabbitmq` no se corrió en esta etapa (se corre al cerrar, en S9). La migración V031 solo se aplicó sobre H2.

---
### BIT-061 · Ventas, etapa S2: esqueleto del módulo `sales`

- **Qué se hizo:** nace el módulo `sales` (dominio, aplicación e infraestructura) como una aplicación Spring Boot propia: puerto 8082, esquema `sales`, Flyway, y el mismo token de empresa que emite company-management. Todavía no tiene rutas de negocio.
- **Cómo se hizo:**
  - **Módulo:** `sales/pom.xml`, `sales-domain`, `sales-application` y `sales-infra`, registrado en el pom raíz. `sales-infra` usa `JdbcTemplate` (`spring-boot-starter-jdbc`), no JPA, como las adaptaciones recientes de company-management. Sin RabbitMQ todavía (llega en S8).
  - **Seguridad:** copia reducida de la de inventario (decisión D4): `JwtTokenService`, `JwtAuthenticationFilter`, `JwtContext`, `JwtAuthorizationService` (sin la parte de almacenes ni la compatibilidad con permisos heredados) y `SecurityConfig`. La llave sale de `security.jwt.secret` (`SECURITY_JWT_SECRET`).
  - **Errores:** `SalesExceptionHandler` con 404, 405, validación, petición mal formada y 500, con el mismo estilo que inventario (ERR-003).
  - **Datos:** `V001__sales_create_schema.sql`. `application.yml` con H2 por defecto y Flyway sobre `sales`.
  - **Pruebas:** `JwtAuthorizationServiceTest` (4, unitarias: permisos exactos, comodines, sin permisos, alcance por empresa y sucursal) y `SalesApplicationSmokeIntegrationTest` (4: arranque con su esquema, sin token 401, token firmado con otra llave 401, ruta inexistente 404). `PostgresTestDatabase` y su `spring.factories`, copiados de inventario, para correr con `-Ppostgres` (con `max_connections=500` desde el principio, ERR-030).
  - **RED (por compilación):** `mvn -pl sales/sales-infra -am test` falló al compilar con `cannot find symbol: class JwtAuthorizationService` y `class JwtContext`, que es la falta de implementación que se buscaba. **GREEN:** 8 de 8 en H2 y, con `-Ppostgres`, 4 de 4 de la prueba de arranque contra PostgreSQL 16 real.
  - **Una aserción corregida:** la prueba del esquema esperaba exactamente 1 y H2 devuelve 2 (Flyway crea `"sales"` entre comillas y `V001` crea `SALES`). Era un error de la prueba, no del módulo; ahora pide al menos 1 y lo explica. En PostgreSQL es uno solo.
- **Afectaciones:** el repositorio tiene un módulo más y la construcción raíz (`mvn test`) lo incluye. Una cuarta aplicación escucha en el 8082. Ningún contrato cambia. `OpenApiContractTest` de ventas todavía no existe: se agrega en S4, cuando haya rutas que comparar.
- **Deuda:** tercera copia del filtro JWT (ver BIT-059).
- **Sin verificar:** la suite completa de los otros módulos no se volvió a correr en esta etapa, porque ninguno de sus archivos cambió; se corre completa en S9. No se mutó el código de seguridad en esta etapa.

---
### BIT-062 · Ventas, etapa S3: el dominio de la venta

- **Qué se hizo:** el agregado `Sale` y sus piezas en `sales-domain`: líneas, pagos, estados, totales, cambio y política de canal. Es dominio puro, sin base de datos ni red; los casos de uso y la persistencia llegan en S4 y S6.
- **Cómo se hizo:**
  - **Clases** (`com.jcode.jcomercy.sales.domain`): `Sale` (record inmutable; cada paso devuelve otra venta), `SaleLine`, `Payment`, `PaymentMethod`, `SaleStatus`, `SaleChannel`, `ChannelPolicy` y `SalesDomainException`, con mensajes escritos para quien vende.
  - **Reglas:** el total suma los importes de línea redondeados a centavos (mitad hacia arriba); no hay venta sin productos, con cantidad cero ni con el mismo producto en dos líneas; la moneda es un código de tres letras. **Cobro:** la suma de pagos debe cubrir el total; tarjeta y transferencia no pueden pasar del total, así que el cambio sale siempre del efectivo; **una referencia con 13 dígitos o más se rechaza** porque parece un número de tarjeta, y nunca se guarda. **Estados:** `PENDING` → `CONFIRMING` (con los pagos) → `COMPLETED` (con folio); se cancela desde `PENDING` o `COMPLETED`, con motivo; una venta `CONFIRMING` no se cancela hasta terminar, y una cancelada no se cancela otra vez.
  - **Decisión de diseño:** el **folio se da al completar**, no al crear, para que los folios de una sucursal no tengan huecos por ventas rechazadas o abandonadas.
  - **Política de canal:** `SaleChannel.MOSTRADOR.policy()` fija precio de la lista, pago dentro de la venta y rechazo si falta stock. Hoy ninguna regla del dominio la consulta: la usará la capa de aplicación en S6 (`stockShortage`). Queda como costura, con una sola implementación.
  - **Pruebas nuevas (33):** `SaleTest` (10), `SalePaymentsTest` (11), `SaleLifecycleTest` (10), `ChannelPolicyTest` (2), con `SaleTestData` compartido.
  - **RED (por compilación):** `mvn -pl sales/sales-domain -am test` falló al compilar con `cannot find symbol` para `Sale`, `SalesDomainException`, `SaleChannel`, `SaleStatus` y `Payment`, entre otras. **GREEN:** 33 de 33 a la primera.
  - **Mutaciones temporales (9), todas detectadas y revertidas con la huella igual:** `>`→`>=` en el tope de tarjeta, `<`→`<=` en lo recibido, 13→14 dígitos de tarjeta, redondeo hacia abajo, quitar el rechazo de cancelar una venta confirmándose, quitar el rechazo de productos repetidos, cambio siempre cero, permitir pagos fuera de `PENDING` y permitir completar fuera de `CONFIRMING`.
- **Afectaciones:** ninguna fuera de `sales-domain`. El contrato `openapi-sales-v1.yaml` ya describe estos estados y reglas; S4 y S6 los exponen.
- **Sin verificar:** la regla de referencias de tarjeta es heurística (13 o más dígitos) y puede rechazar una autorización legítima muy larga; no hay manera de distinguirla de un número de tarjeta sin conocer el formato del procesador. No se probó con datos de un cobro real.

---
### BIT-063 · Ventas, etapa S4: precios, folio por sucursal y persistencia de ventas

- **Qué se hizo:** el módulo de ventas ya guarda precios, ventas (con líneas y pagos) y folios en su esquema `sales`, y expone cuatro de las cinco rutas del contrato: fijar y listar precios, y listar y consultar ventas. Cobrar y cancelar llegan en S6 y S7.
- **Cómo se hizo:**
  - **Dominio:** `ProductPrice` (centavos, moneda de tres letras, nunca negativo), `DuplicateSaleException` y tres puertos: `ProductPriceRepositoryPort`, `SaleRepositoryPort` y `FolioGeneratorPort`.
  - **Aplicación:** `PriceApplicationService` (fijar reemplaza, listar), `SaleQueryService` (una venta de otra sucursal o empresa no se encuentra, igual que una que no existe) y `SalesApplicationException`.
  - **Datos** (Flyway): `V002` `product_price`, `V003` `ticket_sequence` y `V004` `sale`, `sale_line` y `sale_payment`. La unicidad por (empresa, canal, referencia externa) protege contra registrar dos veces una venta de un canal externo; en mostrador la referencia es nula y los nulos no chocan, al revés que en el saldo de inventario (V011 de inventario). El folio también es único por sucursal y nulo hasta completar.
  - **Adaptadores con `JdbcTemplate`:** el precio se crea o reemplaza en una sola sentencia (`ON CONFLICT` en PostgreSQL, `MERGE` en H2; `SqlDialect` decide), así que dos personas que fijan el precio de un producto nuevo a la vez no chocan. El folio crea la fila de la sucursal si falta y la bloquea con `FOR UPDATE` al tomar el número. La venta guarda sus líneas una sola vez y reescribe sus pagos al avanzar; la lista se lee con las líneas y pagos de todas las ventas en dos consultas.
  - **Rutas:** `PUT /companies/{c}/products/{p}/price`, `GET /companies/{c}/prices`, `GET /companies/{c}/branches/{b}/sales` y `GET .../sales/{saleId}`, con el permiso y el alcance que el contrato declara. Errores: 403 sin permiso o alcance, 404 con «No encontramos esa venta en esta sucursal.», 400 de validación, 409 para una venta repetida y 400 para una regla de ventas incumplida.
  - **Pruebas nuevas (44):** dominio 4 (`ProductPriceTest`), aplicación 7 (`PriceApplicationServiceTest`, `SaleQueryServiceTest`), infraestructura 29 (`ProductPriceIntegrationTest` 7, `SalesReadIntegrationTest` 6, `JdbcSaleRepositoryAdapterIntegrationTest` 7, `JdbcFolioGeneratorAdapterIntegrationTest` 3 con veinte hilos a la vez, `OpenApiContractTest` 1 y `RequiredPermissionsContractTest` 1, que recorre cada ruta implementada, exige el `x-required-permission` del contrato y comprueba que sin ese permiso responde 403 y con él no).
  - **RED (por compilación):** `mvn -pl sales/sales-infra -am test-compile` falló con `cannot find symbol: class ProductPrice` en el dominio, que es lo que se buscaba. **GREEN:** el módulo de ventas completo, 77 pruebas (37 dominio, 7 aplicación, 33 infraestructura), en H2 y también con `-Ppostgres` contra PostgreSQL 16 real.
  - **Mutaciones temporales (9), todas detectadas y revertidas con la huella igual:** quitar el `FOR UPDATE` del folio (la detecta la prueba de veinte hilos, incluso en H2), cambiar el formato del folio, que fijar precios pida `sales.read`, quitar el alcance por sucursal en la lista, no traducir el choque de unicidad, quitar la empresa de la llave del precio, quitar la sucursal de la búsqueda de una venta, comodines sin interpretar y la lista en orden inverso.
  - **Una prueba ajustada antes del GREEN:** `RequiredPermissionsContractTest` mandaba `{}` como cuerpo, y Spring valida el cuerpo antes de entrar al controlador, así que una petición sin permiso y con cuerpo inválido respondía 400 y no 403. La prueba ahora manda un cuerpo válido por ruta (el mismo comportamiento ya existe en inventario).
- **Afectaciones:** `openapi-sales-v1.yaml` suma que la lista devuelve las 200 ventas más recientes. Tres tablas y un índice nuevos en el esquema `sales`. Las rutas de cobro y cancelación del contrato todavía no existen; `OpenApiContractTest` solo exige que lo implementado esté documentado, no lo contrario.
- **Límites conocidos:**
  - **La lista de ventas devuelve como máximo 200** y no hay paginación todavía.
  - **Ventas no comprueba que el producto de un precio exista en inventario:** se puede fijar el precio de un identificador que no es de ningún producto. El error aparecerá al vender, cuando S6 lea el producto.
  - **El permiso se comprueba después de validar el cuerpo**, como en inventario: quien no tiene permiso ve un 400 antes que un 403 si manda un cuerpo inválido.
  - **Una regla de ventas incumplida responde 400**, incluso «la venta ya está cancelada», que debería ser 409; S7 lo resuelve comprobando el estado antes.
- **Sin verificar:** la suite completa de los otros módulos no se volvió a correr (no cambiaron); se corre al cerrar en S9. El folio no se probó con contenedores PostgreSQL y varias instancias de la aplicación a la vez, solo con veinte hilos de una.

---
### BIT-064 · Ventas, etapa S5: devolución de stock por referencia en inventario

- **Qué se hizo:** inventario ahora sabe devolver al saldo lo que salió con una referencia (por ejemplo una venta que se cancela): `POST /companies/{c}/branches/{b}/stock/returns`. Hasta ahora `MovementType.RETURN` existía en el enum pero ninguna ruta lo usaba. Es el paso que S7 necesita para cancelar una venta ya completada.
- **Cómo se hizo:**
  - **Regla:** una entrada `RETURN` por cada salida de esa referencia, al mismo saldo (almacén, lugar, lote y serie) y con el costo original; la mercancía vuelve como disponible. Una referencia solo se devuelve una vez (409). Sin salidas con esa referencia, 404. La referencia se compara sin importar mayúsculas, porque los movimientos la guardan en mayúsculas. Si la salida vino de varios saldos (una reserva repartida), vuelve a cada uno. El movimiento publica `inventory.stock.movement` con tipo `RETURN` en el Outbox.
  - **Permisos:** pide `inventory.stock.write`. **El permiso angosto `inventory.reservations.write` (S1) no basta:** devolver sube la existencia y no debe estar al alcance del personal general. Cancelar una venta pide `sales.cancel`, que tienen el encargado de sucursal y la administración, y los dos tienen `inventory.stock.write`.
  - **Código:** `StockApplicationService.returnByReference`; método nuevo `findByCompanyIdAndReference` en el puerto de movimientos y `findIdByIdentity` en el de saldos; ruta en `StockController`; migración `V012` con un índice por (empresa, tipo y referencia) para que buscar una devolución no recorra la tabla de movimientos. Se extrajo a `operableWarehouse` la validación del almacén que `post` ya hacía (mismas reglas y mensajes).
  - **Contratos:** la ruta y su esquema en `openapi-inventory-v1.yaml`; `RETURN` en la descripción de `StockMovementData` del AsyncAPI.
  - **Pruebas nuevas (10):** `StockReturnIntegrationTest`: devolver una reserva confirmada, solo una vez, referencia sin salidas, salida directa y mayúsculas, salida repartida en dos saldos, permisos (el angosto no basta), otra empresa, sucursal que no opera el almacén, evento en el Outbox y **ocho devoluciones simultáneas de la misma referencia: una gana y el stock no se duplica**.
  - **RED:** la prueba compila contra el código anterior, así que el rojo es de ejecución: 7 de 9 fallaron porque la ruta no existía (404 donde se esperaba 201, 409 o 403). **Las otras 2** (referencia sin salidas y referencia de otra empresa, que esperan 404) **pasaron por casualidad**, porque la ruta inexistente también responde 404; no demuestran nada del RED. **GREEN:** 9 de 9 y la suite completa de inventario sin fallos en H2 (al final, con la prueba de concurrencia y la corrección de abajo: `inventory-infra` 109 pruebas, 7 omitidas de los perfiles `postgres` y `rabbitmq`; dominio 27).
- **Un error real que solo apareció contra PostgreSQL:** la prueba de ocho devoluciones a la vez, agregada después del GREEN, **falló con `ObjectOptimisticLockingFailureException`** (siete respuestas 500). Mi primera versión leía los saldos sin bloquear para saber sus ids; eso los dejaba en la caché de JPA, y cuando después los bloqueaba y esperaba a la otra transacción, JPA entregaba la versión vieja y fallaba al guardar. En H2 no se notaba. **Se corrigió** buscando solo los **ids** (consulta escalar que no carga entidades), bloqueando en orden de id y leyendo después, que es lo que ya hacen las reservas; la comprobación de «ya devuelta» ocurre con los saldos bloqueados. Con `-Ppostgres`: `StockReturnIntegrationTest` 10 de 10, `ReservationIntegrationTest` 20, `StockConcurrencyIntegrationTest` 6, `InventoryMigrationTest` 1 y `OpenApiContractTest` 1 (38 de 38).
- **Mutaciones temporales (6), todas detectadas y revertidas con la huella igual:** quitar la comprobación de «ya devuelta», devolver una unidad de más, perder el costo original, quitar la validación de sucursal, buscar el saldo en otro estado y quitar el permiso. Una primera versión de la prueba del estado no compiló porque usé una constante inexistente; se repitió con `DAMAGED`.
- **Afectaciones:** inventario tiene una ruta, una migración (`V012`) y un método más en dos puertos. Una devolución cambia saldos y movimientos; la reversa de una venta cancelada queda lista para S7. Nada cambia para quien no la use.
- **Límites conocidos:**
  - **La mercancía vuelve como disponible:** la salida no guarda de qué estado de inventario salió. Para ventas (las reservas solo toman stock disponible) es correcto; una salida directa desde otro estado se devolvería a disponible.
  - **No se devuelve parte de una referencia:** es todo o nada.
  - **No hay verificación de producto:** un producto desactivado después de la salida también se devuelve.
  - **El latente de `post()`:** `post` trata como salida todo tipo que no sea entrada; por eso la devolución **no** pasa por él y usa su propia ruta. Si algún día alguien llama a `post` con `RETURN`, restaría stock. No se tocó.
- **Sin verificar:** la suite completa de inventario con `-Ppostgres,rabbitmq` no se corrió (solo las clases nombradas arriba); se corre completa en S9.

---
### BIT-065 · Ventas, etapa S6: cobrar una venta de mostrador, con inventario

- **Qué se hizo:** `POST /companies/{c}/branches/{b}/sales` cobra una venta de punta a punta: busca cada producto en inventario, toma el precio de la lista, aparta el stock, registra el pago, confirma la salida y da el folio. Ventas habla con inventario por su API REST con el token de quien vende, nunca por sus tablas.
- **Cómo se hizo:**
  - **Flujo (`SaleCheckoutService`):** valida todo lo que no necesita inventario antes de guardar nada (productos activos y sin lote ni serie, precios, una sola moneda, pagos), así que esos errores no dejan rastro. Guarda la venta `PENDING` con la llave de la petición, aparta cada línea, registra los pagos (`CONFIRMING`), confirma cada línea y la cierra (`SaleCompletionService`: folio y guardado en una transacción corta, para no tener el folio bloqueado mientras se espera a inventario). Si no alcanza el stock o inventario rechaza apartar, libera lo apartado y deja la venta `CANCELLED` con su motivo, sin gastar folio.
  - **Cambio respecto al plan: no hay job de reintento.** Un job no tiene el token de quien vende, que es con el que inventario decide; guardar tokens ajenos sería peor. En su lugar **el cobro es reentrante**: cada llamada a inventario lleva una llave que sale de la venta y la línea (`sale-<id>-reserve-1`, `-commit-1`, `-release-1`) y un cuerpo estable; la venta se guarda con la llave de la petición (V005, única por sucursal). Repetir la petición con la misma `Idempotency-Key` devuelve la venta ya cobrada (200, sin tocar inventario ni gastar folio) o retoma la que quedó a medias (201). Inventario reconoce el reintento por llave y cuerpo y no repite lo que ya hizo.
  - **Cuerpos estables:** la cantidad se escribe sin ceros de más ni notación científica (`2`, `2.0000` y `2.00` dan el mismo cuerpo; `100` no se vuelve `1E+2`), y el plazo del apartado sale de la fecha de la venta y no de la hora de cada llamada; si no, inventario respondería 409 por reusar la llave con otro cuerpo.
  - **Adaptador HTTP (`HttpInventoryGateway`):** reenvía `Authorization`, `Idempotency-Key` y `X-Correlation-Id`; un 5xx, un corte o un tiempo agotado es «no disponible» (se puede reintentar); un 4xx es «rechazado» con el mensaje de inventario, salvo el 422 de «insufficient available stock», que es falta de stock. Tiempos configurables (`SALES_INVENTORY_*`).
  - **Datos y contrato:** `V005` agrega `sales.sale.idempotency_key` con índice único (empresa, sucursal, llave). `openapi-sales-v1.yaml` suma el 200 de repetición y el 503. Errores: 503 `SALE_CONFIRMATION_PENDING` (con `saleId`) o `INVENTORY_UNAVAILABLE`, 409 por falta de stock, por inventario que rechaza o por llave de otra persona.
  - **Pruebas nuevas (63):** aplicación 19 (`SaleCheckoutServiceTest`), infraestructura 11 (`SaleCheckoutIntegrationTest`, de punta a punta contra un inventario falso por HTTP), 9 (`HttpInventoryGatewayIntegrationTest`) y 2 (`JdbcSaleRepositoryAdapterIntegrationTest`), más el cuerpo del cobro en `RequiredPermissionsContractTest`. El inventario falso copia del real lo que importa: idempotencia por llave y cuerpo (409 si el cuerpo cambia), descuento de stock y el 422 con el mensaje real.
  - **RED (por compilación), dos veces:** aplicación, `cannot find symbol` para `Caller`, `StockReference`, `ProductInfo`, `SaleCheckoutService`, `InventoryRejectedException`, entre otras; infraestructura, el adaptador de ventas no implementaba `findByIdempotencyKey` del puerto. **GREEN:** el módulo completo, 118 pruebas (37 dominio, 26 aplicación, 55 infraestructura), en H2 y con `-Ppostgres` contra PostgreSQL 16 real con las 5 migraciones.
  - **Dos errores de mis propias pruebas, corregidos antes del GREEN final:** el ayudante del adaptador generaba un `warehouseId` distinto por llamada (el inventario falso respondió 409 con razón), y una prueba contaba peticiones del inventario falso compartido por toda la clase, incluidas las de otras pruebas.
  - **Mutaciones temporales (18), todas detectadas y revertidas con la huella igual:** 9 en el servicio (quitar el release, no liberar lo apartado, repetir una venta completada, llave que cambia con el tiempo, quitar la guarda de persona, quitar la validación previa del pago, plazo desde la hora de la llamada, no lanzar «confirmación pendiente», no rechazar monedas mezcladas) y 9 en infraestructura (cantidad sin normalizar, notación científica, no reenviar el token, tratar 5xx como rechazo, invertir el 422 de stock, responder 201 en una repetición, pedir `sales.read` para cobrar, otro código de error y buscar por llave sin comparar la llave).
- **Afectaciones:** una columna y un índice más en `sales.sale`. Ventas necesita que inventario esté en pie para cobrar, con `SALES_INVENTORY_URL` (por defecto `http://localhost:8081`). Quien vende necesita `inventory.products.read`, `inventory.warehouses.read` y `inventory.reservations.write` además de `sales.create` (los trae `STAFF` desde S1).
- **Límites conocidos:**
  - **Retomar solo sirve para la misma persona con la misma llave:** inventario guarda la idempotencia por (empresa, persona, llave). Otra persona que repita la llave recibe 409 de Ventas.
  - **Una venta a la que inventario rechaza confirmar queda en `CONFIRMING`** (por ejemplo, si su apartado venció antes de reintentar): ya está cobrada y no hay salida automática. Hace falta una resolución a mano o un paso nuevo; queda en el pendiente.
  - **La carrera de dos peticiones simultáneas con la misma llave** se defiende con el índice único y con las llaves de inventario, pero no con un bloqueo de la venta; no se probó con dos instancias de Ventas a la vez.
  - **No se venden productos con lote o serie** (se rechazan con un mensaje claro).
  - **El apartado dura 15 minutos** (`sales.checkout.reservation-minutes`): una venta que se abandona entre apartar y confirmar libera su stock sola al vencer.
- **Sin verificar:** nunca se corrió contra el inventario real, solo contra el falso por HTTP; esa prueba es la de cierre (S9, a mano con las tres aplicaciones). El 422 de falta de stock se reconoce por el texto del mensaje de inventario (`insufficient available stock…`), que es frágil si ese mensaje cambia.

---
### BIT-066 · Ventas, etapa S7: cancelar una venta

- **Qué se hizo:** `POST /companies/{c}/branches/{b}/sales/{saleId}/cancellation` cancela una venta completa. Una venta pendiente libera lo que tenía apartado; una completada devuelve el stock de cada línea a inventario (con la devolución de S5); una ya cancelada o que se está confirmando se rechaza con 409.
- **Cómo se hizo:**
  - **`SaleCancellationService`:** pide el motivo **antes** de tocar inventario (si faltara al final, el stock ya habría vuelto), busca la venta por empresa, sucursal e id (404 si no es de esa sucursal), comprueba el estado y llama a inventario por su puerto. No es transaccional y es seguro de repetir: cada llamada lleva una llave que sale de la venta y la línea (`sale-<id>-return-<n>`, `-release-<n>`), así que si inventario falla a medias la venta sigue completada (503) y repetir la cancelación la termina sin devolver dos veces. Si inventario responde que esa referencia ya se devolvió, se da por hecho; cualquier otro rechazo deja la venta completada y explica por qué (409). Al liberar una venta pendiente, un apartado que ya venció no bloquea la cancelación.
  - **Ruta:** `SaleController.cancel`, con `sales.cancel` y el alcance de la sucursal; el token de quien cancela se reenvía a inventario. El motivo es obligatorio y de hasta 500 caracteres (400 si no).
  - **Cambio de contrato:** se quitó `Idempotency-Key` de la operación de cancelación (la propia cancelación es idempotente por el estado de la venta y por las llaves que salen de ella; pedir una llave que nadie usaba era ruido) y se documentó el 503.
  - **Pruebas nuevas (20):** `SaleCancellationServiceTest` (11): completada, llaves y motivo, pendiente, apartado vencido, ya cancelada, confirmándose, otra sucursal o empresa, sin motivo, falla a medias y reintento, «ya se devolvió» y otro rechazo. `SaleCancellationIntegrationTest` (9, de punta a punta contra el inventario falso por HTTP): stock de vuelta, token y llave a inventario, doble cancelación, permisos y alcance, 404, motivo, inventario caído con reintento, rechazo y venta confirmándose. Más el cuerpo de la cancelación en `RequiredPermissionsContractTest`.
  - **RED:** de la capa de aplicación, por compilación (`cannot find symbol: class SaleCancellationService`). **De la prueba de infraestructura no corrí el RED antes de implementar la ruta** (escribí la ruta y la prueba pasó a la primera); lo compensé con mutaciones, abajo. **GREEN:** módulo de ventas en H2, 138 pruebas (37 dominio, 37 aplicación, 64 infraestructura).
  - **Mutaciones temporales (8), todas detectadas y revertidas con la huella igual:** no pedir el motivo antes, dejar pasar una venta ya cancelada, no reconocer «ya devuelta», no tolerar un apartado vencido, llave de devolución que cambia con el tiempo, no guardar la cancelación, liberar en vez de devolver y pedir `sales.read` para cancelar. Dos de ellas (la de «ya devuelta» y la del apartado vencido) las atrapó un error y no una aserción: la prueba falló por la excepción que dejó pasar.
- **Afectaciones:** cancelar una venta completada pide además `inventory.stock.write` (lo exige la devolución de inventario): lo tienen el encargado de sucursal y la administración, que son quienes tienen `sales.cancel`. Cancelar una pendiente pide `inventory.stock.write` o `inventory.reservations.write`, y también lo tienen.
- **Límites conocidos:**
  - **La cancelación no registra ni devuelve dinero.** Los pagos quedan en la venta tal como se cobraron; reembolsar al cliente (y el efectivo que sale de la caja) es de caja, que no existe todavía.
  - **«Ya se devolvió» se reconoce por el texto del mensaje de inventario** (`this reference has already been returned`), frágil si ese mensaje cambia.
  - **Una venta confirmándose no se puede cancelar** y, si inventario rechaza confirmarla, no tiene salida automática (ver BIT-065).
  - **Se cancela completa:** no hay devolución parcial.
- **Sin verificar:** nunca se corrió contra el inventario real (solo el falso por HTTP); eso es S9. La suite del módulo no se corrió contra PostgreSQL en esta etapa (no cambió SQL); se corre completa en S9.

---
### BIT-067 · Ventas, etapa S8: eventos por Outbox y RabbitMQ

- **Qué se hizo:** Ventas publica `sales.sale.completed` y `sales.sale.cancelled` por el Outbox hacia RabbitMQ, como el contrato `asyncapi-sales-v1.yaml` (S0) promete: una venta completada y una completada que luego se cancela. Es el aviso para quien necesite enterarse (contabilidad, notificaciones, reportes) sin que Ventas los conozca.
- **Cómo se hizo:**
  - **Atomicidad:** el evento se guarda en la misma transacción que cambia la venta. `SaleCompletionService.complete` (folio + venta completada + evento) ya era transaccional; la cancelación se partió en un colaborador transaccional nuevo, `SaleCancellationRecorder` (venta cancelada + evento), porque la cancelación llama a inventario por red y no debe tener una transacción abierta. **Una venta que se cancela antes de completarse (pendiente o abortada) no emite nada:** nadie fue avisado de ella.
  - **Código:** `SaleEventsPort` (aplicación), `JdbcSaleEventsAdapter` (escribe en `sales.outbox_event` solo el `data`, con importes y cantidades como números planos, sin los ceros de la base de datos), `SaleOutboxDispatcher` (despachador programado), `SalesRabbitMqConfig` (exchange `jcomercy.events` y cola `jcomercy.events.sales.pending` enlazada con `sales.#`). Migración `V006`: tabla del Outbox, secuencia propia y espera entre reintentos. El sobre es el `EventEnvelope` de jcomercy-core, los 14 campos; Ventas no conoce la cuenta ni la versión del agregado y salen nulos.
  - **El despachador aplica lo que inventario aprendió con sus errores:** sin transacción mientras espera al broker (ERR-019), corta el ciclo si el broker no responde para no sumar esperas ni desordenar (ERR-021), y deja esperar a un evento que el broker rechaza sin tapar a los demás, de 5 s por intento hasta 300 s (ERR-022). En pruebas se apaga y se crea uno a mano (ERR-028). Tiene `initial-delay-ms` como el de company-management. Los eventos se entregan al menos una vez.
  - **Pruebas nuevas (14):** aplicación 7 (evento de completada con quien vendió y el seguimiento, ninguno al repetir la llave, ninguno al cancelar antes de completar ni mientras se confirma, evento de cancelada con quien canceló, ninguno al cancelar una pendiente, ninguno hasta que la cancelación termina); `SaleOutboxIntegrationTest` (6: contenido de cada evento, secuencia creciente, ninguno en una venta abortada, y **atomicidad probada con un fallo provocado** al guardar el evento de completar y el de cancelar); `SaleOutboxDispatcherIntegrationTest` (5); `SaleOutboxEventsContractIntegrationTest` (1, contra el AsyncAPI: sobre de 14 campos con sus tipos, campos del `data` declarados, enums, `sequence` creciente); `SaleOutboxRabbitMqIntegrationTest` (1, solo con `-Prabbitmq`).
  - **RED (por compilación):** `cannot find symbol: class SaleEventsPort` y `SaleCancellationRecorder`, y `constructor SaleCompletionService cannot be applied`. **GREEN:** módulo de ventas, 158 pruebas (37 dominio, 44 aplicación, 77 infraestructura), en H2 (1 omitida: la del broker) y **con `-Ppostgres,rabbitmq` contra PostgreSQL 16 y RabbitMQ 3.13 reales: 76 de 76 en infraestructura, sin omitidas**, con las 6 migraciones y el evento llegando de verdad a la cola.
  - **Mutaciones temporales (11), todas detectadas y revertidas con la huella igual:** no emitir al completar, emitir al cancelar una pendiente, actor equivocado en la cancelación, no cortar el ciclo con el broker caído, sin espera tras un rechazo, reintentar antes de hora, `sequence` en cero, cantidad sin normalizar, actor `SYSTEM` en el evento de completar y quitar el `@Transactional` del cierre y de la cancelación. **La prueba de atomicidad de la cancelación se agregó después del GREEN** al notar que solo estaba cubierta la de completar.
  - **Una incidencia de herramienta:** el script temporal de mutaciones desapareció del directorio de trabajo al reiniciarse el límite de uso de la sesión; se recreó idéntico (vive fuera del repositorio) y se relanzó. El árbol del repositorio quedó intacto.
- **Afectaciones:** una tabla y una secuencia más en `sales`; Ventas ahora necesita RabbitMQ para que sus eventos salgan (`RABBITMQ_*`, por defecto `localhost:5673`), pero **cobrar y cancelar no dependen de él**: si el broker está caído los eventos esperan en el Outbox. Los constructores de `SaleCompletionService` y `SaleCancellationService` cambiaron (los usa solo la configuración y las pruebas).
- **Límites conocidos:**
  - **Nadie consume todavía estos eventos:** se verificó que llegan a la cola de Ventas, no que alguien los lea.
  - **Una venta que se cancela antes de completarse no emite evento**, a propósito; un consumidor que cuente ventas por `completed` debe restar por `cancelled`.
  - **El orden de entrega no está garantizado** (como en los otros módulos): quien necesite orden usa `sequence`.
  - **No se probó con varias instancias de Ventas a la vez**: dos despachadores publicarían el mismo evento dos veces (el contrato ya lo dice: al menos una vez).
- **Sin verificar:** nunca se corrió con la aplicación de inventario real, solo con el inventario falso por HTTP; eso es S9. El tiempo de espera de 5 s de la confirmación del broker no se probó (tarda 5 s).

---
### BIT-068 · Ventas, etapa S9: cierre del frente de ventas, con las tres aplicaciones reales

- **Qué se hizo:** se cierra el frente de ventas (S0 a S9, BIT-059 a BIT-068) con dos comprobaciones: la suite completa de los tres módulos, por defecto y con servicios reales, y una prueba a mano con las tres aplicaciones corriendo a la vez.
- **Cómo se hizo:**
  - **Suite completa por defecto (H2), `mvn test` desde la raíz, BUILD SUCCESS, 14 módulos:** núcleo 16; company-management 8 + 8 + 213 (6 omitidas); inventario 27 + 109 (7 omitidas); ventas 37 + 44 + 77 (1 omitida). Las omitidas son las de los perfiles `postgres` y `rabbitmq`.
  - **Suite completa con servicios reales, `mvn -Ppostgres,rabbitmq test`, BUILD SUCCESS, sin ninguna prueba omitida:** las mismas cifras con 0 omitidas (company-management 213, inventario 109, ventas 77 en infraestructura) sobre PostgreSQL 16 y RabbitMQ 3.13 en contenedores.
  - **Prueba a mano** (script temporal fuera del repositorio): se empaquetaron las tres aplicaciones, se levantó un RabbitMQ real en el puerto 5673 y las tres aplicaciones corrieron a la vez (company-management con el correo por consola, inventario, ventas), cada una sobre su base H2 en memoria. Recorrido: se registró una dueña, una empresa y una sucursal; **RH dio de alta a una cajera con el rol `STAFF`, ella activó su acceso con el enlace de la consola** y entró a la empresa. Su token trajo exactamente `sales.create`, `sales.read`, `inventory.reservations.write`, `inventory.products.read`, `inventory.warehouses.read`, `inventory.stock.read`, `operational_context.select` y `effective_permissions.read_own`. Con él: no pudo fijar precios (403); la dueña los fijó; **la cajera cobró 2 cafés (201, folio `TCK-000001`, total 91.00, cambio 9.00) y el inventario real quedó en 8 piezas**; repetir la misma llave devolvió la misma venta (200) sin tocar el inventario; la cajera no pudo cancelar (403); **la dueña canceló y el inventario real volvió a 10 piezas**; cancelar de nuevo respondió 409. **Seis ventas simultáneas de la última pieza: exactamente una respondió 201 y cinco 409, el stock quedó en cero y sin reservas colgadas.** Los eventos llegaron a RabbitMQ: la cola `jcomercy.events.sales.pending` tenía 3 mensajes (2 completadas y 1 cancelada), sin eventos de otros módulos, y el registro de Ventas no tuvo ningún error. Las aplicaciones y el contenedor se apagaron al terminar.
- **Una falla del guion de la prueba a mano, no de las aplicaciones:** la primera corrida terminó con 403 al crear el almacén porque la dueña había entrado a la empresa **antes** de crear la sucursal y su token no la nombraba; inventario lee la sucursal del token. Es el límite ya documentado de los tokens de empresa (ERR-011): **tras crear una sucursal hay que volver a entrar a la empresa** para que el token la incluya. El guion ahora vuelve a entrar.
- **Afectaciones:** ninguna sobre lo ya hecho. Es una etapa de verificación y documentación.
- **Estado del frente:** todas las etapas del plan están hechas: contratos (S0), permisos (S1), módulo (S2), dominio (S3), precios, folio y persistencia (S4), devolución en inventario (S5), cobro (S6), cancelación (S7), eventos (S8) y este cierre. El plan fue de diez commits en la rama `feat/ventas`.
- **Cambios respecto al plan, ya registrados:** no hay job de reintento (el cobro es reentrante con la misma llave, BIT-065) y se quitó `Idempotency-Key` de la cancelación (BIT-066); STAFF recibió además la lectura de productos y almacenes (BIT-060).
- **Pendiente y límites que quedan abiertos:**
  - **Una venta a la que inventario rechaza confirmar queda en `CONFIRMING`, ya cobrada, sin salida automática** (BIT-065).
  - **Retomar un cobro solo sirve para la misma persona con la misma llave** (BIT-065).
  - **La cancelación no registra el reembolso:** el dinero y la caja no existen todavía (BIT-066).
  - **Cada intento de venta que pierde por falta de stock deja una venta `CANCELLED` sin folio:** en la prueba a mano, cinco de las seis ventas simultáneas quedaron así en la lista. No gasta folios y es el rastro de lo que se intentó, pero **ensucia la lista de ventas de la sucursal**; conviene decidir si se oculta, se agrupa o se borra con el tiempo.
  - **La lista de ventas devuelve las 200 más recientes** y no hay paginación (BIT-063).
  - **No se venden productos con lote o serie.**
  - **No hay frontend:** el de `jcomercy-frontend` es un mock; la pantalla de venta es una sesión aparte.
  - **Nadie consume los eventos de ventas** y no se probó con varias instancias de Ventas a la vez.
  - **Deuda:** Ventas es la tercera copia del filtro JWT, del Outbox y de la idempotencia; extraerlos a `jcomercy-core` es un frente aparte (BIT-059).
  - **La prueba a mano usó bases H2 en memoria**, no PostgreSQL; PostgreSQL se cubrió con la suite de pruebas. Las dos cosas juntas, aplicaciones reales sobre PostgreSQL real, no se corrieron.
- **Sin verificar:** el CI de GitHub no se corrió (todavía no hay pull request); recordar que el chequeo `rabbitmq` no es obligatorio en el repositorio (ver BIT-057 y BIT-058), así que conviene exigirlo antes de fusionar. *(Cubierto después: el PR #11 se fusionó con los tres chequeos en verde, ver BIT-069.)*

### BIT-069 · Ventas: el CI del pull request y de `main` pasó tras fusionar

- **Qué se hizo:** se registra que el frente de ventas ya está en `main` y que su CI pasó, lo que BIT-068 dejó «sin verificar».
- **Cómo se hizo:** consulta con `gh`, sin cambios de código.
  - **PR #11** (`feat/ventas` → `main`, «feat(ventas): módulo de ventas de mostrador con cobro, cancelación y eventos»): los tres chequeos pasaron, `test` (2m37s), `postgres` (2m37s) y `rabbitmq` (3m29s), en la corrida 42345262026.
  - **Fusionado el 2026-11-07** a las 14:07 UTC, en el commit `0226860`. La corrida del CI sobre `main` tras la fusión (42380119097) terminó con éxito.
  - Archivo tocado: `documentacion/bitacora.md` (esta entrada y la nota en BIT-068).
- **Afectaciones:** ninguna sobre el código.
- **Hallazgo:** `main` **no tiene protección de rama ni reglas** (la API de GitHub responde «Branch not protected» y la lista de reglas está vacía). Ningún chequeo es obligatorio para fusionar, ni siquiera `test`. Esta vez pasaron los tres, pero nada impide fusionar con el CI en rojo. Conviene exigir `test`, `postgres` y `rabbitmq` en `main`; es un ajuste del repositorio en GitHub que corresponde a quien lo administra.

### BIT-070 · Frontend: pruebas con Vitest y proxy de Vite hacia los tres servicios (T1 de la pantalla de venta)

- **Qué se hizo:** el frontend ya tiene un ejecutor de pruebas (Vitest con jsdom y Testing Library) y un proxy de desarrollo con un solo origen: `/api/cm` va a company-management (:8080), `/api/inv` a inventario (:8081) y `/api/sales` a ventas (:8082), quitando el prefijo al reenviar. Es la base de la pantalla de venta; todavía no hay pantalla.
- **Cómo se hizo:** rama `codex/pantalla-venta`. Todo comando de Node se corrió dentro de un contenedor Docker (Node 24.22.2, usuario sin privilegios), no en el equipo.
  - `src/api/services.ts`: un solo lugar con los tres prefijos y `serviceUrl(servicio, ruta)`, que une sin duplicar barras.
  - `vite.config.ts`: `server.proxy` con destinos que se cambian con `CM_URL`, `INV_URL` y `SALES_URL` (por defecto los puertos de arriba), y bloque `test` con `jsdom` y `src/test/setup.ts`. `package.json` suma los scripts `test` y `test:watch` y las dependencias de prueba; `package-lock.json` cambia en consecuencia.
  - Por qué un proxy: company-management no tiene CORS, ventas solo acepta `localhost:3000` y `:8082`, e inventario `:8080` y `:8081`; Vite sirve en `:5173`. Así el navegador ve un solo origen y no se toca el backend.
  - **RED:** `src/api/services.test.ts` y `vite.config.test.ts` (escritas antes que el código) fallaron: 2 archivos de prueba en rojo; `services` no podía importarse porque `services.ts` no existía, y las 2 pruebas de la configuración fallaban porque aún no había proxy.
  - **GREEN:** `npm test`, 2 archivos y 4 pruebas pasan. `npm run build` (`tsc -b && vite build`) termina bien, con 17 módulos transformados; `npm run lint` da 0 advertencias y 0 errores.
  - **Un error de la prueba, no del código:** `vite.config.test.ts` armaba la ruta de `vite.config.ts` con `new URL(..., import.meta.url)` y, bajo `jsdom`, esa ruta salía como `/vite.config.ts`, así que las 2 pruebas fallaban antes de leer la configuración. Se le fijó el entorno `node` con `// @vitest-environment node`; no cambia lo que comprueba.
- **Afectaciones:** no cambia ningún módulo del backend ni `src/App.tsx`. Las llamadas a los servicios deben hacerse por `serviceUrl` y no con rutas absolutas. El proxy solo existe en desarrollo (`vite`); en producción un servidor web con las mismas rutas tendrá que hacer lo mismo. **Sin verificar:** `vite.config.test.ts` no está en ningún `include` de TypeScript (`tsconfig.node.json` solo cubre `vite.config.ts`), así que `tsc` no revisa sus tipos; solo se comprobó que corre. Tampoco se probó el proxy contra los tres servicios levantados. `npm audit` marca 2 vulnerabilidades altas, en `vite` (8.2.0 a 8.2.2) y `source-map-js`: ya estaban antes de este cambio, no afectan a las dependencias de producción (0) y no se corrigieron aquí.

### BIT-071 · Frontend: dinero en centavos y máquina de intentos de cobro (T0 y T2 de la pantalla de venta)

- **Qué se hizo:** el frontend ya sabe calcular el dinero de una venta sin errores de redondeo y llevar un cobro sin duplicarlo. `src/ventas/money.ts` calcula totales, cambio y pagos con centavos enteros; `src/ventas/attempt.ts` es la máquina de un «intento de cobro» (llave de idempotencia más el cuerpo exacto que se mandó). Todavía no hay pantalla: nada usa estos módulos.
- **Cómo se hizo:** todo comando de Node corrió en el contenedor Docker del frontend.
  - **Reglas del dinero, tomadas de `Sale.java`, `SaleLine.java` y `Payment.java`:** cada línea es cantidad × precio redondeada a centavos «mitad hacia arriba»; el total es la suma de líneas ya redondeadas, no un redondeo de la suma; los pagos con tarjeta o transferencia no pueden pasar del total, y el cambio sale del efectivo; una referencia con 13 dígitos o más se rechaza por parecer un número de tarjeta. Las cantidades decimales se multiplican de forma exacta con `BigInt`, nunca con coma flotante (`1005 × 0.1` da 101 centavos y no 100).
  - **Reglas del intento:** una llave por intento, con una copia congelada del cuerpo. Un 201 es venta nueva y un 200 es la misma llave que ya había cobrado. Si el intento **pudo quedar cobrado** (503 `SALE_CONFIRMATION_PENDING`, error de red o 5xx sin código) el ticket queda bloqueado y el reintento usa la misma llave y el mismo cuerpo; solo una respuesta definitiva del servidor (200, 201, 400, 403, 409 o 503 `INVENTORY_UNAVAILABLE`) lo libera. Un 401 por token vencido no libera nada. El doble clic no manda dos veces.
  - **RED:** las dos pruebas (`money.test.ts` y `attempt.test.ts`, escritas antes que el código) fallaron: 2 archivos sin poder importar `./money` y `./attempt`.
  - **GREEN:** con la implementación, las 88 pruebas (60 de dinero, 28 de intentos) pasaron.
  - **Un hueco de la especificación, encontrado al revisar:** las pruebas no decían qué hacer con un 500, 502, 504 o un 503 sin código, y la primera implementación los trataba como rechazo definitivo, lo que habría dejado cambiar el ticket y cobrarlo con otra llave. Se agregaron 8 pruebas: **RED** con 4 fallos (los 4 casos de 5xx) y 4 aciertos (404, 415, 422 y 429, rechazos definitivos); se añadió la rama en `applyOutcome` y quedó **GREEN** con 36 pruebas de intentos.
  - **Suite completa del frontend:** `npm test` con 8 archivos y 123 pruebas en verde; `npm run build` termina bien; `npm run lint` da 0 advertencias y 0 errores.
- **Afectaciones:** ningún backend ni `src/App.tsx`. La pantalla de venta deberá cobrar con `settle`, mandar importes con `centsFromAmount` y no habilitar editar el ticket mientras `canEditTicket` sea falso.
- **Hallazgo:** el diseño (`diseno-modulo-ventas.md` §5, punto 4) dice que «tarjeta y transferencia deben ser exactas». El código de `Sale.java` dice otra cosa: pueden ser **menores** que el total si el resto va en efectivo, y solo no pueden pasarlo. La pantalla sigue al código. Conviene corregir esa frase del documento; no se hizo aquí.
- **Sin verificar:** las reglas de dinero e intentos se probaron contra pruebas, no contra los tres servicios levantados.

### BIT-072 · Frontend: cliente HTTP de los tres servicios (T3 de la pantalla de venta)

- **Qué se hizo:** `src/api/` ya tiene el cliente que llamará a company-management, inventario y ventas: un envoltorio de `fetch` (`http.ts`), un módulo por servicio y los tipos de las respuestas (`types.ts`), todo con las rutas del proxy de BIT-070.
- **Cómo se hizo:** contenedor Docker para todo Node. Las pruebas se escribieron primero y las rutas, cabeceras y campos se contrastaron con `openapi-company-management-v1.yaml`, `openapi-inventory-v1.yaml` y `openapi-sales-v1.yaml`.
  - **El envoltorio:** el token viaja solo en la cabecera `Authorization` y se tacha de los mensajes de error; `Idempotency-Key` se manda solo cuando se da; un error del servidor lanza `ApiError` con `status`, `code` y mensaje (con `application/problem+json`, JSON simple o texto); una conexión caída lanza `NetworkError`, distinto del anterior. `createSale` devuelve el estado HTTP para distinguir el 201 del 200.
  - **RED:** 4 archivos de pruebas nuevos (`http`, `companyManagement`, `inventory`, `sales`) fallaron por no poder importar sus módulos; `services.test.ts` siguió pasando.
  - **GREEN:** 25 pruebas en 5 archivos.
  - **Correcciones tras comprobar contra el contrato:** `CreateSaleRequest` traía dos campos que el contrato no tiene en esa petición (`channel` y `externalReference`), y el método de pago, el estado de la venta y el canal estaban como `string`; ahora son listas cerradas (`CASH | CARD | TRANSFER`, `PENDING | CONFIRMING | COMPLETED | CANCELLED` y `MOSTRADOR`). El chequeo de tipos (`tsc`) además encontró 5 errores en los archivos de prueba, ya corregidos sin cambiar ninguna aserción.
- **Afectaciones:** ninguna sobre el backend. Los importes y cantidades se quedan como `number`, tal como los define el contrato; la conversión a centavos vive en `src/ventas/money.ts` (BIT-071).
- **Sin verificar:** el contrato de `refresh` no tiene esquema de respuesta, así que se supone que devuelve los mismos campos que el inicio de sesión. Si una respuesta exitosa trae un JSON mal formado, el cliente devuelve el texto en crudo sin avisar. No se probó contra los tres servicios levantados (eso es la prueba a mano, T8).

### BIT-073 · Frontend: sesión en memoria y lectura del token (T4 de la pantalla de venta)

- **Qué se hizo:** `src/auth/token.ts` lee un token de empresa o de cuenta y decide permisos y vencimiento; `src/auth/session.ts` lleva la sesión de quien vende: entrar, ver sus empresas, entrar a una empresa, renovar la cuenta y volver a entrar cuando el token de empresa vence. Todavía no hay pantalla.
- **Cómo se hizo:** todo Node en el contenedor Docker del frontend; pruebas escritas antes que el código.
  - **El token, comprobado en el backend** (`JwtTokenService`, `AuthController`, `CompanyAccessService`): el campo `sub` de los dos tokens es el **identificador público de la cuenta**, que la API pide en la ruta de «mis empresas»; el inicio de sesión no lo devuelve aparte, así que se lee del token. `permissions` viaja como **una sola cadena con espacios**, no como lista; `exp` e `iat` vienen en segundos. Los comodines de permisos siguen `Permissions.matches` del núcleo: `*` concede todo, `familia.*` concede lo que empiece por `familia.` y sea más largo, y un `*` en otro lugar no es comodín.
  - **La sesión:** los tokens viven **solo en memoria** (no se toca `localStorage`, `sessionStorage` ni cookies; recargar la página obliga a entrar otra vez). La contraseña de acceso a una empresa nunca queda en la sesión. Cada valor se congela y ninguna operación muta su entrada. Si una operación falla (contraseña incorrecta, empresa sin acceso, renovación rechazada) la sesión anterior queda intacta, sin versiones a medias. Al entrar a una empresa se comprueba que el token recibido sea de la misma cuenta y de la misma empresa pedida; al cambiar de empresa no queda nada de la anterior. Renovar la cuenta rota el token de cuenta y el de renovación, y **no** renueva el token de empresa, como dice el contrato.
  - **RED:** `token.test.ts` y `session.test.ts` fallaron: 2 archivos sin poder importar `./token` ni `./session`.
  - **GREEN:** 28 pruebas (13 del token y 15 de la sesión).
  - **Lo que encontró el chequeo de tipos (`tsc`):** `renewAccountToken` devolvía siempre la unión `AccountSession | CompanySession`, aunque se le diera una sesión de empresa; ahora devuelve el mismo tipo que recibe (sobrecarga). `enterCompanySession` recibía un reloj que no usa (el vencimiento sale del token), y su parámetro pasó a llamarse `_now`. A `hasPermission` se le añadió la comprobación de que la familia no contenga `*`, igual que `Permissions.matches`.
  - **Suite completa del frontend:** `npm test` con 11 archivos y 168 pruebas en verde (incluidas las del catálogo de BIT-074); `tsc`, `npm run build` y `npm run lint` sin errores.
- **Afectaciones:** ninguna sobre el backend. La pantalla de venta deberá preguntar `needsReentry` antes de cada cobro y, si el acceso tiene contraseña, volver a pedirla. Como nada se guarda, recargar o cerrar la pestaña cierra la sesión.
- **Sin verificar:** no se probó contra los tres servicios levantados (T8). El contrato de `refresh` no tiene esquema de respuesta y se supone que devuelve los campos del inicio de sesión (ver BIT-072).

### BIT-074 · Frontend: catálogo de venta, con productos, precios y existencias (T5 de la pantalla de venta)

- **Qué se hizo:** `src/ventas/catalog.ts` junta, para la sucursal de quien vende, los productos de inventario, los precios de ventas, las existencias y los almacenes, y dice qué se puede vender y por qué no. Todavía no hay pantalla.
- **Cómo se hizo:** Node en el contenedor; pruebas primero.
  - **Se cruza por `Product.id`, no por `publicProductId`.** Inventario crea los dos con `UUID.randomUUID()` distintos, y las existencias, las reservas, los movimientos, los precios y las líneas de venta apuntan a `inventory.product(id)`; ventas consulta `GET /products/{productId}`, que busca por `findById`. El contrato OpenAPI expone los dos campos y no dice cuál es el que usan los demás servicios. **Las primeras pruebas de este paso cruzaban por `publicProductId`**, lo que habría dejado todos los productos «sin precio» y sin existencias; se corrigieron antes de implementar, dejando a `publicProductId` con un valor distinto para que un uso accidental falle.
  - **Reglas:** un producto es `inactive` si su estado no es `ACTIVE`, `tracked` si tiene lote o serie (esta versión no los vende), `no-price` si la lista de precios no lo trae (ventas lo rechazaría), y `sellable` si no. En ese orden de prioridad. Cada motivo está escrito para quien vende, que no puede activar productos ni poner precios: dice que se lo pida a su encargado. Los vendibles van primero y cada grupo se ordena por nombre en español, sin distinguir mayúsculas ni acentos.
  - **Fallos:** las cuatro consultas salen en paralelo. Si fallan los productos, los precios o los almacenes, se rechaza con el error original sin envolverlo. Si falla solo la consulta de existencias, no se cae: se devuelve `availabilityOk: false`, porque inventario decide al cobrar. Un producto sin fila de existencias queda con `{}` y no con cero, para distinguir «sin dato» de «sin stock». `isStale` marca como posiblemente desactualizadas las existencias de más de un minuto.
  - **Nombre de la sucursal:** quien vende no tiene `branches.read`; se muestra el nombre del almacén de su sucursal (`branchLabel`) y, a falta de uno, «Tu sucursal».
  - **RED:** `catalog.test.ts` falló por no poder importar `./catalog`.
  - **GREEN:** 17 pruebas. La primera implementación fallaba 5 por un `ReferenceError`: un parámetro se llamaba `availabilityByWarehouse` y el objeto devuelto usaba `availableByWarehouse`. Se corrigió el nombre. Además, `tsc` encontró 2 errores de tipos en la propia prueba (campos `id` y `name` repetidos en un auxiliar), ya corregidos.
  - **Suite completa del frontend:** ver BIT-073 (11 archivos, 168 pruebas, `tsc`, `build` y `lint` limpios).
- **Afectaciones:** ninguna sobre el backend. La pantalla debe mostrar el `reason` de lo no vendible y no presentar las existencias como una garantía.
- **Hallazgo:** conviene que `openapi-inventory-v1.yaml` y `openapi-sales-v1.yaml` digan que el `productId` de precios, existencias y ventas es `Product.id`; hoy no lo dicen. No se hizo aquí.
- **Sin verificar:** no se probó contra los tres servicios levantados (T8). El orden alfabético usa `Intl.Collator('es')` y se probó con Node 24; falta comprobarlo en un navegador.

### BIT-075 · Frontend: el ticket de venta, con totales, avisos de existencias y validación del cobro (T6a de la pantalla de venta)

- **Qué se hizo:** `src/ventas/ticket.ts` arma el ticket de quien vende (agregar, cambiar cantidad, quitar), calcula sus totales, avisa si la cantidad rebasa la existencia conocida y revisa todo antes de cobrar, devolviendo la petición lista para mandar a ventas. Todavía no hay pantalla; es la capa que une el catálogo (BIT-074), el dinero (BIT-071) y los intentos de cobro.
- **Cómo se hizo:** Node en el contenedor; pruebas primero. Reglas tomadas de `Sale.java`:
  - **Una venta no admite el mismo producto en dos líneas** (el servidor la rechaza), así que agregar un producto que ya está en el ticket **suma la cantidad** en la línea que ya existía. Las cantidades son texto decimal y se suman y comparan con aritmética exacta (`0.1 + 0.2` da `0.3`); solo en el cuerpo de la petición pasan a número.
  - Solo se agregan productos del catálogo con estado `sellable`; si no, el error es el motivo del propio catálogo. Cada línea redondea a centavos «mitad hacia arriba» y el total es la suma de las líneas (`money.ts`).
  - `checkout` junta **todos** los problemas en un orden estable, cada uno con lo que pasa y qué hacer: ticket vacío, sin almacén, sin pago, pago de cero, referencia con 13 dígitos o más que parece un número de tarjeta, faltante para cubrir el total, y tarjeta o transferencia por encima del total. El importe de cada pago se manda como centavos entre 100 (`9150` → `91.5`) y la petición sale congelada.
  - **RED:** `ticket.test.ts` falló por no poder importar `./ticket`. **GREEN:** 33 pruebas a la primera, con `tsc` en 0 errores.
  - **Dos huecos encontrados al revisar el código:** (1) `stockWarnings` pasaba la existencia a texto con `String(...)` y exigía un decimal simple; con una existencia **negativa** (inventario permite stock negativo en algunos productos y `available` es existencia menos apartado) o de notación científica lanzaba un `TicketError` en pleno cobro. Se agregaron 5 pruebas (**RED**: las 5 fallaron) y ahora una existencia negativa cuenta como cero y un dato raro o infinito se ignora sin error. (2) Cuando la tarjeta pasaba del total, el mensaje solo decía «Cobra el excedente en efectivo.»; ahora dice también qué pasó. Quedaron 38 pruebas del ticket.
  - **Suite completa del frontend:** `npm test` con 12 archivos y 206 pruebas en verde; `tsc`, `npm run build` y `npm run lint` sin errores.
- **Afectaciones:** ninguna sobre el backend. La pantalla debe tratar los avisos de existencias como pistas, no como bloqueo (inventario decide al cobrar), y pasar la petición de `checkout` a `createAttempt` (BIT-071) con una llave nueva por intento.
- **Sin verificar:** no se probó contra los tres servicios levantados (T8). Los avisos muestran la existencia con hasta seis decimales sin ceros sobrantes.

### BIT-076 · Frontend: pantallas de entrar y de elegir empresa (T6b de la pantalla de venta)

- **Qué se hizo:** `src/auth/SignInView.tsx` (correo y contraseña), `src/auth/CompanyPickerView.tsx` (elegir la empresa a la que se entra, con su contraseña de acceso si la pide) y `src/auth/auth.css`. Los componentes reciben todo por propiedades (no conocen la sesión ni hacen llamadas): todavía no están conectados a la aplicación.
- **Cómo se hizo:** Node en el contenedor; pruebas primero, y revisión visual en el navegador integrado, en escritorio (1100 px) y móvil (375 px).
  - **Diseño:** solo tokens (`--tinta`, `--azul`, `--rojo`, `--linea`…), ningún color suelto, sin sombras ni gradientes ni mayúsculas ni bordes punteados; un solo botón principal azul por vista (en la lista de empresas es el de la primera empresa activa); campos de 2 px con etiqueta siempre visible; la lista de empresas son filas con divisores, no tarjetas; en móvil los botones ocupan todo el ancho y miden 44 px, sin desborde horizontal.
  - **RED:** `SignInView.test.tsx` y `CompanyPickerView.test.tsx` fallaron por no poder importar sus módulos. **GREEN:** 24 pruebas a la primera, con `tsc` en 0 errores.
  - **Defectos que encontró la revisión (las pruebas pasaban):** (1) un rol sin traducción propia salía como «Personal», porque Codex solo tradujo el único caso que la prueba usaba; ahora hay una regla general («ROL_NUEVO» → «Rol nuevo») y se tradujeron los roles que el modelo de autorización tiene previstos. (2) Cada empresa llevaba una etiqueta «Activa»: era ruido; ahora solo se marca la inactiva. (3) El efecto que carga las empresas dependía de la identidad de la función recibida, y un padre que la creara de nuevo en cada repintado la habría recargado sin parar; ahora usa la última función recibida. Mi primera prueba de esto dio un **falso verde** (la recarga ocurre en una microtarea y la aserción corría antes); se corrigió esperando la cola y falló como debía. (4) Al pulsar «Entrar» en una empresa con contraseña, el campo aparecía **ya en rojo** con «Escribe la contraseña de acceso.»; ahora aparece con el foco y sin error, y el error sale solo si se intenta entrar con el campo vacío (la ambigüedad estaba en mi especificación y la prueba fijaba el defecto; se cambió). (5) El texto de los errores salía en el rojo de la marca, con un contraste medido de ≈3.7 a 1; ahora va en tinta (**12.9 a 1**, medido en pantalla) y el rojo queda en el borde del campo y en una barra lateral. (6) `lint` avisó de un `setState` dentro de un efecto; el «volver a cargar» pasó al clic de «Reintentar». (7) El botón de una empresa inactiva se veía igual de activo; ahora se ve apagado.
  - **Suite completa del frontend:** `npm test` con 14 archivos y 233 pruebas en verde; `tsc`, `npm run build` y `npm run lint` sin errores ni advertencias.
- **Afectaciones:** ninguna sobre el backend. Falta conectarlas: el código que guarde la sesión en memoria, decida qué pantalla toca (entrar, elegir empresa o la aplicación) y pase una función de carga estable. El encabezado es el texto «JComercy»; el logotipo de etiqueta se pondrá al integrarlas, para no duplicar el componente que ya existe en `App.tsx`.
- **Hallazgo de diseño, sin resolver:** **el botón principal del propio sistema de diseño no cumple el contraste AA.** `AGENTS.md` §11 fija fondo `--azul` (`#4C9BE8`) con texto blanco, y el mock lo usa así; medido en pantalla da **2.93 a 1**, y AA pide 4.5 a 1 para texto normal (3 a 1 solo para texto grande). No se cambió porque es una regla de marca y no de esta pantalla. Opciones, a decidir por quien lleve el producto: texto en tinta sobre el mismo azul (≈4.4 a 1: mejora mucho pero queda a punto de llegar), usar para el fondo el azul más oscuro que ya existe en el sistema, `#2E6FA8` del chip «Pendiente» (≈5.3 a 1 con texto blanco; cifras calculadas a mano, sin medir en pantalla), o subir el texto del botón a 18.66 px en negrita, que baja el mínimo a 3 a 1. `AGENTS.md` §37 pide conservar la intención de marca con una alternativa accesible.
- **Sin verificar:** no se probaron contra el backend real; no se probó con lector de pantalla; la revisión visual fue solo en el navegador integrado; el estado de carga de la lista de empresas se vio en las pruebas, no en pantalla.

### BIT-077 · Frontend: el selector de empresas como círculos con el logo del negocio

- **Qué se hizo:** por pedido de la persona usuaria, `CompanyPickerView` ya no lista las empresas en filas: cada negocio es un **círculo con su logo** y, debajo, su nombre y el rol de quien entra. Sin logo, el círculo lleva las iniciales del negocio. Un negocio sin contraseña de acceso se abre con un clic; uno que la pide queda marcado con un anillo azul y debajo aparece el campo de contraseña con el único botón principal, «Entrar».
- **Cómo se hizo:** Node en el contenedor; pruebas primero; revisión en el navegador integrado en escritorio y móvil.
  - **Tipo:** `CompanyAccess` gana `logoUrl?: string | null`, opcional porque el backend todavía no lo envía en esta lista (ver el hallazgo).
  - **Iniciales:** las dos primeras palabras con contenido, sin artículos ni conectores («Pan del Centro» → «PC», «Café Laurel» → «CL»). Una imagen que no carga, un `logoUrl` nulo o vacío caen a las iniciales; nunca queda una imagen rota.
  - **Accesibilidad:** cada círculo es un botón cuyo nombre es «Entrar a {negocio}» (y «Entrando a {negocio}…» mientras entra); los que piden contraseña llevan `aria-expanded`; la imagen lleva su texto alternativo; el texto del nombre y del rol va en tinta. Un negocio inactivo se ve apagado, con su etiqueta «Inactiva» y el aviso de qué hacer.
  - **Diseño:** solo tokens, ningún color suelto, sin sombras, gradientes, mayúsculas ni bordes punteados. Una cuadrícula que se acomoda sola; en móvil, dos círculos por fila de 84 px. Medido en pantalla a 375 px: sin desborde horizontal y cada círculo es un objetivo táctil de unos 147 × 152 px.
  - **RED:** al actualizar las pruebas fallaron 9 (las 4 nuevas y 5 que asumían un botón por fila). **GREEN:** 24 pruebas del selector; las nuevas cubren el logo, las iniciales, la imagen rota y la elección entre dos negocios con contraseña.
  - **Suite completa del frontend:** `npm test` con 14 archivos y 237 pruebas en verde; `tsc` y `npm run build` sin errores; `npm run lint` sin advertencias en el código del producto.
- **Afectaciones:** ninguna sobre el backend. Los botones por empresa ya no son azules: el único botón principal de la pantalla es el «Entrar» del panel de contraseña, que solo aparece cuando hace falta.
- **Hallazgo, sin resolver:** el backend **sí guarda** el logo de cada empresa (`company.logo_url` desde la migración V015, `CompanyJpaEntity.logoUrl` y `logoUrl` al crear o actualizar el perfil), pero `GET /accounts/{id}/company-accesses`, el que alimenta esta pantalla, **no lo devuelve** (`CompanyAccess` solo trae identificador, nombre, estado, relación, roles y si pide contraseña). Sin un cambio en company-management, la pantalla mostrará siempre las iniciales. Propuesta, como tarea aparte con su contrato, su prueba y su bitácora: añadir `logoUrl` (puede ir vacío) a `CompanyAccess` en el OpenAPI, en el servicio y en su prueba de integración. Otro dato por revisar: la entidad declara `logo_url` como `nullable = false` aunque la columna admite nulos, así que habría que ver qué guarda hoy una empresa creada sin logo (la pantalla ya resiste el texto vacío).
- **Sin verificar:** con logos reales (tamaño, formato, que carguen desde otro origen); contra la lista de empresas real; con lector de pantalla. El estado «entrando» del círculo (indicador de carga sobre el logo) se probó por pruebas, no se vio en pantalla porque dura menos de un segundo.

### BIT-090 · «Tus empresas» trae el logo de cada empresa (`logoUrl`)

- **Qué se hizo:** `GET /api/v1/accounts/{publicAccountId}/company-accesses` devuelve en cada empresa un `logoUrl` (texto; vacío si la empresa no tiene logo), para que el selector de empresas del frontend pueda mostrar un círculo con la foto del negocio. Mismos permisos, mismo orden y mismos códigos de estado.
- **Cómo se hizo:** rama `feat/company-accesses-logo`, cortada de `origin/main` (`c0d9f26`, tras `git fetch origin`).
  - `CompanyAccessService.CompanyAccess` (el registro que serializa `listCompanyAccesses`) gana el campo `logoUrl`, que `list` rellena con `company.getLogoUrl()` tanto para las empresas propias como para las de membresía. Archivo: `company-management-infra/.../security/CompanyAccessService.java`. El controlador no cambió.
  - Contrato: `CompanyAccess` en `documentacion/openapi-company-management-v1.yaml` declara `logoUrl` como `string` opcional (no entra en `required`). `catalogo-endpoints-company-management.md` menciona el campo. `contrato-openapi-company-management-v1.md` no documenta esta ruta, así que no se tocó.
  - **RED:** tres pruebas nuevas en `CompanyAccessIntegrationTest` (logo de empresa propia y de membresía; empresa creada sin logo; empresa con `logo_url` nulo en la base). Con `mvn -pl company-management/company-management-infra -am test -Dtest=CompanyAccessIntegrationTest`: `Tests run: 12, Failures: 3`, las tres con `No matching value at JSON path "$[?(@.publicCompanyId=='…')].logoUrl"`, es decir, el campo no venía. La aserción de la base de la prueba «sin logo» sí se ejecutó y pasó antes de fallar la del JSON.
  - **GREEN:** misma orden tras el cambio: `tests="12" errors="0" skipped="0" failures="0"`.
  - **Suites completas** (conteos de los `TEST-*.xml` de surefire, mi rama contra una copia de `origin/main` corrida igual):
    - `mvn -B -ntp test`: BUILD SUCCESS en las dos. company-management-infra **216** (antes 213, las 3 nuevas); el resto igual: application 8, domain 8, inventory-domain 27, inventory-infra 109, core 16, sales-application 44, sales-domain 37, sales-infra 77.
    - `mvn -B -ntp -Ppostgres,rabbitmq test`: BUILD SUCCESS en las dos, con los mismos conteos (company-management-infra 216 contra 213) y sin pruebas omitidas.
    - Ningún conteo bajó.
- **Qué guarda hoy una empresa sin logo** (lo que se pidió averiguar):
  - El dominio normaliza el logo con `Company.optional(...)`: nulo pasa a `""` y se recorta. Una empresa creada sin mandar `logoUrl` guarda **cadena vacía**, no nulo y no falla. Lo comprobó la prueba (`SELECT logo_url …` devuelve vacío tras crearla por la API).
  - La entidad declara `@Column(name = "logo_url", nullable = false)` y la migración V015 agrega la columna **sin** `NOT NULL`. Por eso cabe un nulo en la base (filas anteriores a V015, o SQL directo). Esa fila **se lista bien**: al leerla el dominio la vuelve `""`. Lo comprobó la prueba con `UPDATE … SET logo_url=NULL`.
  - No se cambió el esquema ni la entidad. La diferencia queda como ERR-050.
- **Afectaciones:**
  - Contrato: campo nuevo y opcional en la respuesta de `listCompanyAccesses`; los clientes que no lo conocen lo ignoran. `OpenApiContractTest` no revisa esta respuesta, así que el YAML no tiene una prueba que vigile este campo.
  - Código: el constructor del registro `CompanyAccess` cambió de firma; solo lo usaba `CompanyAccessService`.
  - Datos y eventos: ninguno.
  - El frontend (`jcomercy-frontend/**`, otra rama) no se tocó; su `CompanyAccess.logoUrl` opcional ya espera este campo.
- **Sin verificar:** la ruta contra el frontend real; el CI de GitHub (no hay push ni PR); qué hace Hibernate al persistir un nulo directamente en la entidad (ver ERR-050).

### BIT-091 · Plan para llevar inventario, almacenes, productos, ventas y punto de venta al frontend

- **Qué se hizo:** se escribió `documentacion/plan-frontend-operacion-comercial.md`, una orden de trabajo por etapas (F0 a F6) para que el agente de ChatGPT construya esas pantallas. Solo documentación: no se tocó código ni `jcomercy-frontend/**`.
- **Cómo se hizo:** lectura, sin ejecutar el frontend.
  - Frontend leído en la rama `codex/pantalla-venta` (`0a78051`) del checkout principal: `src/App.tsx` es una maqueta con datos escritos a mano y tres opciones de menú; `SignInView` y `CompanyPickerView` no están montadas; la API de inventario del frontend solo lee; la de ventas ya cubre listar, crear, consultar y cancelar; la lógica del punto de venta (`catalog`, `ticket`, `money`, `attempt`) existe sin pantalla.
  - Backend leído en `origin/main`: rutas y permisos de `openapi-inventory-v1.yaml`, `openapi-sales-v1.yaml` y `openapi-company-management-v1.yaml`, y los permisos de los roles del sistema (migración V031).
  - Huecos hallados, que el plan deja como decisiones (sección 3): **no existe `GET` de ubicaciones de un almacén y entradas, salidas y ajustes exigen `locationId`** (bloquea F2 y F3); `STAFF` no tiene `branches.read`; la persona no tiene nombre en el login ni en el token; `feat/company-accesses-logo` sin fusionar; el puerto 8080 de esta máquina lo ocupa `odyssey-web` y company-management también usa 8080.
- **Afectaciones:** ninguna sobre código, datos o contratos. Propone para el frontend la numeración BIT-100 / ERR-060 en adelante, para no chocar con los rangos 071–079, 080–089 y 090–099; hay que confirmarla.
- **Sin verificar:** nada del plan se ejecutó. Los cuerpos exactos de las peticiones de inventario y la respuesta de saldos y kárdex no se leyeron campo por campo (el plan manda a leerlos del OpenAPI); no se comprobó qué rutas de movimiento aceptan `Idempotency-Key`; el frontend se leyó en una rama que tiene dos archivos sin seguimiento (`preview-auth.*`) que no se examinaron.

### BIT-092 · Inventario lista las ubicaciones de un almacén (`GET /warehouses/{id}/locations`)

- **Qué se hizo:** inventario responde `GET /api/v1/warehouses/{warehouseId}/locations` con las ubicaciones ordenadas por código. El identificador listado sirve como `locationId` para entradas, salidas y ajustes; H1 del plan BIT-091 queda resuelto.
- **Cómo se hizo:** en `feat/company-accesses-logo`, `WarehouseApplicationService.listLocations` usa el repositorio existente y ordena por `code`. `WarehouseController.listLocations` devuelve 404 si el almacén no existe, 403 si no coincide el acceso o permiso y 200 con la lista; la respuesta documenta `WarehouseLocation`, incluido el enum de `type`.
  - **RED:** `WarehouseLocationListIntegrationTest` añadió 7 pruebas de listado/orden, lista vacía, uso de la ubicación para una entrada, permisos de lectura y gestión, permisos insuficientes, otra empresa/sucursal y almacén inexistente. La primera corrida resultó en 6 fallos y 1 error por `405 METHOD_NOT_ALLOWED`.
  - **GREEN:** las 7 pruebas pasan con el GET implementado. La suite de aquella rama reportó inventory-infra 116 (109 previas + 7); el baseline de este checkout se midió por separado en BIT-108.
- **Afectaciones:** añade una operación REST aditiva sin migración, cambio de eventos ni cambio de permisos de roles.
- **Sin verificar:** paginación para almacenes con muchas ubicaciones.

### BIT-093 · Plan de correcciones tras revisar el frontend F0 a F6 de Codex

- **Qué se hizo:** se agregó `documentacion/plan-correcciones-frontend.md`, el plan T0–T9 para corregir y verificar F0–F6.
- **Cómo se hizo:** la revisión midió la sesión anterior del frontend (22 archivos y 273 pruebas; lint con 0 errores y 2 advertencias de `preview-auth.*`; build correcto). Reprodujo en el servidor inventario `POST` sin `Origin` y con `Origin: http://localhost:8081` como 401, pero con `Origin: http://localhost:5173` como 403 «Invalid CORS request». También anticipó que la fusión combinaría los dos métodos `listLocations` de BIT-092 y BIT-104.
- **Afectaciones:** documentación de tareas correctivas; sin cambios de aplicación.
- **Sin verificar:** que CORS sea la única causa del 403 de interfaz, recorrido en navegador, 375 px, teclado y lector de pantalla real.

### BIT-100 · Frontend: sesión real, contexto y navegación por permisos (F0)

- **Qué se hizo:** `App.tsx` ahora monta entrar → elegir empresa → operación. Retiré la maqueta con Café Laurel, Mariana, montos y movimientos inventados; añadí Inicio con accesos según permisos, Productos, Almacenes, Inventario, Punto de venta y Ventas. Empresas y Permisos salen del menú hasta que tengan datos reales. El menú activo y las rutas directas consultan `can(session, permiso)`, y las rutas sin acceso muestran el mensaje acordado. La sucursal asignada se conserva como preferencia de pantalla en `localStorage`, nunca se guarda ahí un token; cerrar sesión limpia sesión, empresa y preferencia.
- **Cómo se hizo:** se reutilizaron `SignInView`, `CompanyPickerView` y `session.ts`; se añadieron `app/routes.ts` y `auth/companyRequest.ts`. No se agregó ninguna biblioteca. Para el selector de sucursal apliqué el respaldo de H2: etiquetas ordinales («Sucursal 1») basadas solo en `branchIds`, sin llamar a una ruta que `STAFF` no puede consultar. No se muestran nombres de personas, que el login no proporciona. El botón de empresa permite volver al selector y cambiar de empresa.
  - **RED/GREEN de permisos:** `routes.test.ts` primero falló porque faltaba `routes.ts`; luego pasó con dueña (`*`), personal, permisos de inventario y encargada con permisos de venta/consulta. Incluye intento de ruta directa sin permiso.
  - **RED/GREEN de sesión expirada:** `companyRequest.test.ts` primero falló porque faltaba el ayudante; después pasó: si el token venció vuelve a entrar y hace una petición, y ante un 401 reentra y reintenta solo una vez.
  - **RED/GREEN de flujo integrado:** `App.test.tsx` encontró que una ruta directa se reemplazaba por Inicio durante el acceso; se conservó la ruta hasta tener la sesión y se muestra la pantalla de acceso denegado al validar permisos (ERR-060). También prueba entrar, ocultar Almacenes a quien no tiene permiso y cerrar sesión.
  - **Suite completa:** `./docker-node.sh npm test` → 17 archivos, 243 pruebas, todas pasan. `npm run build` pasa. `npm run lint` no tiene errores; quedan dos advertencias en `src/preview-auth.tsx`, archivo sin seguimiento previo que no modifiqué.
  - **Vista estrecha:** revisé el inicio de sesión a 375 px y no observé desborde horizontal. No pude iniciar un servidor propio para ver la aplicación conectada porque el puerto 5173 ya estaba ocupado (ERR-061); la vista del navegador disponible no tiene backend conectado.
- **Afectaciones:** cambia el punto de entrada y el menú del frontend, ya no hay datos de demostración presentados como reales. Los destinos de F1–F5 muestran que estarán disponibles en una siguiente etapa. El acceso a la lista de empresas ahora puede consumir el `logoUrl` incorporado al fusionar `feat/company-accesses-logo` (BIT-090); el merge también trae este plan (BIT-091). No se cambió backend en F0. No se levantaron ni probaron los servicios reales.
- **Sin verificar:** recorrido contra company-management real, renovación de un token real, sucursales con nombres visibles, revisión con lector de pantalla y menú autenticado en un navegador físico estrecho. La preferencia de sucursal usa el ID asignado sin exponerlo en pantalla.

### BIT-101 · Frontend: productos, unidades y precios (F1)

- **Qué se hizo:** la pantalla Productos lista, busca por nombre o SKU y muestra estado, precio y existencia disponible cuando el permiso lo permite. Permite agregar producto con unidades, control por lote/serie y existencia negativa dentro de «Opciones avanzadas»; también fijar precio. SKU duplicado se traduce a un mensaje claro y quien no tiene permiso para crear ve «Solo lectura».
- **Cómo se hizo:** `src/api/inventory.ts` añade `createProduct` (con `Idempotency-Key`) y `listUnits`; `src/api/sales.ts` añade `setPrice`; `types.ts` suma los contratos tipados. `ProductsView` consume los endpoints con `companyToken` y `runWithCompanySession`, convierte precio mediante centavos de `money.ts` y separa permisos de lectura de precio, existencia, alta y fijación de precio. No se agregó ninguna biblioteca.
  - **RED/GREEN de API:** primero fallaron tres pruebas por métodos ausentes (`createProduct`, `listUnits`, `setPrice`). **GREEN:** 13 pruebas API entre inventario y ventas.
  - **RED/GREEN de pantalla:** las pruebas primero fallaron porque no existía `ProductsView`; durante la implementación también encontraron el campo de precio sin etiqueta accesible (ERR-062). Se corrigió y se probó búsqueda, solo lectura, precio, existencia, alta, envío con llave, opciones avanzadas y SKU duplicado. **GREEN:** tres pruebas de la pantalla.
  - **Verificación:** build correcto; lint sin errores. Quedan dos advertencias en `src/preview-auth.tsx`, archivo sin seguimiento previo que no modifiqué. En el recorrido local, el endpoint público de unidades dio 401; se cambió `listUnits` a `/companies/{id}/units-of-measure` con token de empresa y su prueba primero falló por la ruta anterior y después pasó. Los comandos de Node se ejecutaron con `jcomercy-frontend/docker-node.sh`.
- **Afectaciones:** agrega solicitudes de escritura a inventario y ventas. Alta de producto usa una llave de idempotencia nueva por envío. Fijar precio interpreta el campo en centavos y lo convierte al número decimal requerido por el contrato únicamente al enviar. El inventario y los precios se consultan solo con sus permisos; si falla la disponibilidad, los productos siguen visibles y la existencia se marca como no cargada. Ningún cambio de backend.
- **Sin verificar:** códigos de unidad propios de otras empresas, diferentes monedas y navegador móvil físico. En la empresa local la lista y el precio del producto se mostraron; crear desde la interfaz recibió 403 (ERR-064), así que el producto de prueba se creó directamente por API.

### BIT-102 · Frontend: almacenes (F2)

- **Qué se hizo:** la pantalla Almacenes lista, agrega almacenes de empresa o sucursal, activa almacenes, consulta y crea ubicaciones, y autoriza una sucursal en un almacén compartido desde «Más opciones». Lee y escribe usando el token de empresa y permisos de lectura/gestión.
- **Cómo se hizo:** se ampliaron `src/api/inventory.ts` y `types.ts` con las operaciones de almacén y ubicaciones; cada escritura usa `Idempotency-Key`. Se conectó `WarehousesView` a la ruta y al reingreso de sesión existentes, con estados de carga, error, vacío, éxito, solo lectura y adaptación móvil. No se agregó biblioteca.
  - **RED/GREEN de API:** cuatro pruebas fallaron por la ausencia de los métodos de almacén; cinco nuevas pruebas de almacenes y una de ubicación pasaron al implementarlos.
  - **RED/GREEN de pantalla:** las pruebas fallaron porque `WarehousesView` aún no existía y detectaron consultas ambiguas de botones en los casos de prueba. Se ajustaron los selectores; **GREEN:** cuatro pruebas de pantalla para alta, activación, permisos, acceso compartido y ubicaciones.
  - **Verificación:** pruebas focalizadas de inventario/almacenes: 23 pruebas pasan en Docker; build correcto. El lint no tiene errores y conserva dos advertencias en `src/preview-auth.tsx`, archivo sin seguimiento previo.
- **Afectaciones:** la vista usa el GET de ubicaciones incorporado por H1 (BIT-104). No requiere cambio de datos ni otra dependencia.
- **Sin verificar:** servicios reales, nombres de sucursales y navegador móvil físico.

### BIT-103 · Frontend: inventario, saldos, kárdex y movimientos (F3)

- **Qué se hizo:** la pantalla Inventario muestra existe, apartado y disponible, consulta el kárdex y permite recibir mercancía, dar salida y ajustar con una ubicación elegida.
- **Cómo se hizo:** se conectó la capa tipada ya probada a `InventoryView`, con permisos distintos para consulta, movimientos y ajustes, mensajes comerciales y llave de idempotencia por operación. La pantalla usa la sucursal activa y el GET de ubicaciones de BIT-104.
  - **RED/GREEN de API:** cinco pruebas fallaron antes de crear las funciones; después pasaron las 16 pruebas de `src/api/inventory.test.ts`.
  - **GREEN de pantalla:** `InventoryView.test.tsx` pasó 2 pruebas: saldos/kárdex en solo lectura y entrada con ubicación. La suite integrada final pasó 273 pruebas en 22 archivos dentro de Docker.
- **Afectaciones:** se conecta inventario a la sesión y permisos existentes; no cambia persistencia ni contratos fuera del endpoint aditivo registrado en BIT-104.
- **Sin verificar:** alta desde la interfaz con permisos reales y navegador móvil físico. En la sesión de prueba la pantalla de almacenes/ubicaciones quedó poblada usando las rutas de lectura; su alta se completó directamente por API durante el montaje del escenario.

### BIT-104 · Inventario: consulta de ubicaciones por almacén (H1)

- **Qué se hizo:** se agregó `GET /api/v1/warehouses/{warehouseId}/locations`, protegido por acceso al almacén y permiso `inventory.warehouses.read` o `inventory.warehouses.manage`; el contrato documenta respuesta, permisos y 404.
- **Cómo se hizo:** el controlador consulta `WarehouseApplicationService.listLocations`, que usa el puerto/repositorio existente. No requiere migración ni cambia datos. La prueba primero falló con 405 (RED); después comprobó listado y campos, token de lectura permitido y token sin permisos denegado (GREEN). `mvn -B -ntp -pl inventory/inventory-infra -am -Dtest=StockIntegrationTest -Dsurefire.failIfNoSpecifiedTests=false test` pasó (1 integración, sin fallos).
- **Fusión T1:** la implementación que queda es la de BIT-092 (ordenada por `code`); la implementación duplicada de este commit (6b6c438, H1) se retiró en la fusión de Codex (f00136a) y se confirmó en F0 del monolito: el árbol fusionado tiene un solo `listLocations` en `WarehouseController` y en `WarehouseApplicationService`, con `WarehouseLocationListIntegrationTest` (BIT-200).
- **Afectaciones:** desbloquea el alta/listado de ubicaciones del frontend y permite seleccionar ubicaciones en entradas, salidas y ajustes. Añade un endpoint aditivo; no afecta eventos ni esquema.
- **Sin verificar:** despliegue del backend y prueba contra una base de datos real; la integración usó el entorno H2 configurado por el módulo.

### BIT-105 · Frontend: punto de venta (F4)

- **Qué se hizo:** se montó el flujo de caja para buscar productos, armar el ticket, revisar existencias disponibles y cobrar en efectivo, tarjeta, transferencia o combinación de pagos. Un cobro dudoso queda por confirmar y conserva su llave y cuerpo al reintentar.
- **Cómo se hizo:** `PointOfSaleView` usa el catálogo, ticket, cálculo en centavos y máquina de intentos existentes; carga el almacén de la sucursal y deja editar el ticket bloqueado mientras cobra. En móvil el total permanece visible junto al panel del ticket. Prueba RED al faltar el módulo de pantalla; GREEN: 3 pruebas de pantalla (venta cobrada, motivos por los que no se vende y reintento idempotente). Build y suite integrada pasaron.
- **Afectaciones:** añade la ruta de punto de venta bajo `sales.create`; lee catálogo y existencias con sus permisos. No altera el contrato de ventas ni imprime comprobantes.
- **Verificación manual local:** con company-management (18080), inventario (8081), ventas (8082), Vite (5174) y bases H2 efímeras, la pantalla cargó el producto con precio y existencia. Reentrada fresca no cambió el resultado: cobrar desde el POS respondió 403; una solicitud directa al mismo proxy, con token de empresa, sí creó ventas. No se usó una cuenta ni datos de negocio reales.
- **Sin verificar:** pagos mixtos, validación manual de número de tarjeta y permisos de escritura del POS desde la interfaz; abierto como ERR-064.

### BIT-106 · Frontend: historial y cancelación de ventas (F5)

- **Qué se hizo:** se añadió el historial de la sucursal, el detalle de venta tipo ticket y cancelación con motivo. Las ventas pendientes o confirmando permanecen visibles con acción para actualizar; cancelar explica que la mercancía vuelve al inventario.
- **Cómo se hizo:** `SalesView` reutiliza `listSales`, `getSale`, `cancelSale` y formato monetario en centavos; los estados incluyen texto además de color y la acción de cancelar depende de `sales.cancel`. RED: la prueba no pudo resolver el módulo ausente. GREEN: 2 pruebas de historial/detalle y cancelación con motivo; 1 prueba de ruta y permiso desde `App`. La suite final pasó 273 pruebas, lint sin errores y build de producción.
- **Afectaciones:** conecta `/ventas` a la sesión y la sucursal activa; al cancelar refresca el detalle devuelto por el servicio. El detalle muestra «Tú» para la persona activa o «Personal de la empresa», en vez de exponer el ID interno. No se agregaron dependencias ni se cambió el contrato de Sales.
- **Verificación manual local:** el historial y el detalle cargaron ventas de prueba. Cancelar desde la interfaz respondió 403; la cancelación directa al proxy funcionó y devolvió la existencia. No se usó una cuenta ni datos de negocio reales.
- **Sin verificar:** cancelación desde la interfaz por ERR-064; reconciliación visible posterior en el frontend.

### BIT-107 · Frontend: guía de ejecución y verificación final (F6)

- **Qué se hizo:** se reemplazó el README inicial de Vite por instrucciones de desarrollo, proxy a los tres servicios, variables de destino y comandos de validación en Docker. `docker-node.sh` permite publicar Vite en un puerto alternativo con `PUERTO_FRONTEND`.
- **Cómo se hizo:** `./docker-node.sh npm test -- --run` pasó con 22 archivos y 273 pruebas; `npm run lint` acabó con 0 errores y 2 advertencias heredadas en `src/preview-auth.tsx`; `npm run build` generó el bundle de producción. `bash -n docker-node.sh` pasó, y `PUERTO_FRONTEND=5174 PUBLICAR=1 ./docker-node.sh npm run dev -- --host 0.0.0.0` sirvió HTML que se verificó con `curl` en 5174; se detuvo ese contenedor de prueba. Para la revisión conectada se levantaron las instancias locales en 18080/8081/8082 y Vite en 5174; el proceso del puerto 5173 quedó intacto (ERR-061).
- **Afectaciones:** documentación exclusiva del frontend; no cambia la ejecución ni los servicios.
- **Recorrido local:** se creó una cuenta y negocio sintéticos en H2; se prepararon almacén, ubicación, producto, precio y existencia. El frontend leyó producto/existencia e historial/detalle, pero las altas/cobro/cancelación desde interfaz recibieron 403 (ERR-064); se completaron escrituras de setup y cancelación por API directa para verificar servicios. RabbitMQ no estaba disponible, por lo que no se verificó la entrega de eventos Outbox. Se apagaron las tres aplicaciones locales y el contenedor temporal al terminar; la base H2 era efímera.
- **Sin verificar:** el flujo de punta a punta con escritura desde la interfaz, navegador móvil físico a 375 px, lector de pantalla y broker RabbitMQ.

### BIT-108 · Línea base para el plan de correcciones del frontend (T0)

- **Qué se hizo:** se confirmó `codex/pantalla-venta`, se actualizó `origin` y se anotaron los conteos iniciales pedidos antes de T1.
- **Cómo se hizo:** árbol limpio salvo `preview-auth.html` y `src/preview-auth.tsx`, conservados sin cambios. `git fetch origin` terminó correctamente. `mvn -B -ntp test` con el `JAVA_HOME` predeterminado (`/usr/lib/jvm/java-25-openjdk-amd64`) se detuvo en company-management-infra con 13 errores de Mockito/Byte Buddy, sin fallos de aserción; el proyecto declara Java 21. Se repitió el mismo comando con `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64`: **527 pruebas**, 0 fallos, 0 errores, 14 omitidas. `mvn -B -ntp -Ppostgres,rabbitmq test` con Java 21: **527**, 0 fallos, 0 errores, 0 omitidas. En ambas corridas exitosas: company-management-infra **217**, inventory-infra **109**, sales-infra **77**. `cd jcomercy-frontend && ./docker-node.sh npm test`: **22 archivos, 273 pruebas**, todo pasa.
- **Afectaciones:** ninguna de código o datos. El conteo real de company-management-infra difiere por una prueba del 216 que estima la sección T1 del plan; se usará el conteo medido de 217 para comparar y evitar una reducción. El uso de Java 21 solo se aplicó a esas invocaciones Maven; no se cambió `JAVA_HOME` del entorno (ERR-065).

### BIT-109 · Fusión de `feat/company-accesses-logo` sin duplicar el listado de ubicaciones (T1)

- **Qué se hizo:** se integró la rama `feat/company-accesses-logo`; queda una sola implementación de `listLocations`, ordenada por código, un GET en el controlador y una definición de `WarehouseLocation` en OpenAPI. Se conservaron las siete pruebas `WarehouseLocationListIntegrationTest` y los registros BIT-092–BIT-108.
- **Cómo se hizo:** se eliminó la variante previa sin orden y se resolvieron los conflictos de bitácora y OpenAPI, incluido el enum de `WarehouseLocation`. RED: `mvn -B -ntp -pl inventory/inventory-infra -am -DskipTests compile` falló por el método `listLocations(UUID)` duplicado. GREEN: prueba enfocada 7/7; `mvn -B -ntp test` terminó con BUILD SUCCESS; `mvn -B -ntp -Ppostgres,rabbitmq test` terminó con BUILD SUCCESS, 549 tests, 0 fallos, 0 errores, 0 omitidos. Las suites Maven usaron JDK 21, conforme a `java.version` del proyecto.
- **Afectaciones:** integración de cambios backend y documentación de la rama; no se modificaron ni añadieron dependencias. Los dos archivos `preview-auth.*` sin seguimiento se conservaron intactos.
- **Sin verificar:** la lista no se probó contra un despliegue externo; los archivos `preview-auth.*` quedan pendientes de decisión en T7.

### BIT-110 · Orígenes CORS configurables para Inventario y Ventas (T2)

- **Qué se hizo:** Inventory y Sales leen `security.cors.allowed-origins` desde `SECURITY_CORS_ALLOWED_ORIGINS`. Se conservan sus orígenes actuales y se agregan por defecto `http://localhost:5173` y `http://127.0.0.1:5173`. La decisión fue usar esos valores predeterminados recomendados por el plan. Se documentó el puerto alternativo `5174` en el README del frontend y la guía local de ejecución.
- **Cómo se hizo:** RED: las pruebas con origen local fallaron con 403 en ambos servicios (2 tests por servicio, 4 fallos de aserción en total); el origen ajeno también se verifica como 403. GREEN focalizado: 2/2 tests de Inventory y 2/2 de Sales, incluyendo el reemplazo de la lista por `5174` y el bloqueo del `5173` cuando no está configurado. Suites completas con JDK 21: `mvn -B -ntp test` → 553 tests, 0 fallos, 0 errores, 14 omitidos; `mvn -B -ntp -Ppostgres,rabbitmq test` → 553, 0 fallos, 0 errores, 0 omitidos. En ambos comandos, company-management 216, inventory 118 y sales 79; ningún conteo bajó respecto de T1.
- **Afectaciones:** cambia la configuración CORS de Inventory y Sales. No se alteran métodos, encabezados, `allowCredentials(false)` ni CORS de company-management.
- **Sin verificar:** recorrido desde navegador con los servicios iniciados y causa completa del 403 de las tres escrituras de interfaz; se comprobará en T3 antes de cerrar ERR-064.

### BIT-111 · Recorrido local de escrituras comerciales desde el navegador (T3)

- **Qué se hizo:** se levantaron company-management (18080), Inventory (8081), Sales (8082) y Vite dentro de Docker en `http://localhost:5174`, con H2 y `SECURITY_CORS_ALLOWED_ORIGINS` configurado para `5174`. Se sembró por API una cuenta, empresa y sucursal activa. Desde la interfaz se creó un producto y precio, un almacén compartido, se autorizó la sucursal, se activó el almacén, se creó una ubicación, se recibieron 10 piezas, se cobró `TCK-000001`, se consultó su detalle y se canceló. El navegador confirmó «Venta cancelada. La mercancía volvió al inventario».
- **Cómo se hizo:** recorrido por el navegador integrado y datos sintéticos efímeros. El alta de producto respondió 201; la entrada de inventario respondió 201; la activación posterior a autorizar la sucursal respondió 200; el cobro y la cancelación se confirmaron en la interfaz y sus servicios registraron la venta completada/cancelada. No reapareció el 403 de alta de producto, cobro ni cancelación. Esto resuelve ERR-064 en el entorno local tras permitir el origen del frontend (BIT-110).
- **Afectaciones:** solo datos de prueba en bases H2 efímeras. El primer intento de activar el almacén devolvió 409 porque no tenía sucursales autorizadas; al autorizar la sucursal desde «Más opciones», la activación funcionó. El broker RabbitMQ no estaba disponible: los eventos Outbox quedaron pendientes y su entrega no se verificó.
- **Sin verificar:** entrega de eventos RabbitMQ, pago mixto, prueba en dispositivo móvil físico y lector de pantalla real; se revisarán los puntos aplicables en T8.

### BIT-112 · Nombres de sucursal en el selector (T4)

- **Qué se hizo:** el selector muestra el `name` real de cada sucursal cuando la sesión tiene `branches.read`. Sin ese permiso, usa `branchLabel` a partir de los almacenes disponibles; si no encuentra uno, muestra «Sucursal N». Los nombres se cargan al entrar a la empresa y no se vuelven a pedir al cambiar de sucursal.
- **Cómo se hizo:** se agregó `listBranches` con el contrato `BranchPage.items` y el campo `Branch.name` leído de `openapi-company-management-v1.yaml`. RED: `./docker-node.sh npm test -- src/App.test.tsx` pasó 4 de 6 pruebas; fallaron las dos nuevas porque se mostraban ordinales y no se consultaban sucursales/almacenes. GREEN focalizado: `./docker-node.sh npm test -- src/App.test.tsx src/api/companyManagement.test.ts` pasó 11/11; suite completa `./docker-node.sh npm test` pasó 22 archivos y 276 pruebas.
- **Afectaciones:** lectura adicional de sucursales solo con `branches.read`; sin ese permiso, lectura de almacenes de las sucursales asignadas solo si hay `inventory.warehouses.read`. No cambia el token ni las asignaciones.
- **Sin verificar:** cuentas con más de 20 sucursales, que requieren recorrer las páginas de `BranchPage`.

### BIT-113 · Colores de texto por token (T5)

- **Qué se hizo:** en los CSS de POS, ventas, inventario, almacenes y productos, `#50636B` ahora usa `var(--color-text-2)`. Se agregaron `--color-status-active-text` (`#1F7A56`) y `--color-status-pending-text` (`#2E6FA8`) a `index.css` y se reemplazaron sus repeticiones.
- **Cómo se hizo:** capturas del mismo negocio de prueba en Productos y Punto de venta antes y después; ambas pantallas conservaron su apariencia. Con `docker-node.sh`: `npm test` pasó con 22 archivos y 276 pruebas; `npm run lint` terminó con 0 errores y 2 advertencias en `src/preview-auth.tsx`; `npm run build` generó el bundle correctamente.
- **Afectaciones:** centraliza colores existentes, sin cambiar el valor visible ni el comportamiento.
- **Sin verificar:** contraste sobre todos los estados dinámicos en hardware real; las capturas se tomaron en escritorio.

### BIT-114 · Legibilidad de rutas y pantallas (T6)

- **Qué se hizo:** se sustituyó el ternario de pantallas de `App.tsx` por un `switch` de rutas, se partieron líneas largas en las seis vistas solicitadas y se simplificó la clase duplicada de `ProductButton`. La búsqueda del POS ahora obtiene su nombre de la etiqueta visible, sin `aria-label` ni `role` redundantes.
- **Cómo se hizo:** antes del refactor, la suite completa pasó con 22 archivos y 276 pruebas. Se agregaron cinco casos de caracterización de ruta directa y permiso; `App.test.tsx` pasó 11/11 sobre el código anterior al refactor. Después, `./docker-node.sh npm test -- --run` pasó 22 archivos y 281 pruebas. `./docker-node.sh npm run lint` terminó con 0 errores y las mismas 2 advertencias preexistentes en `preview-auth.tsx`. Se usó Prettier temporal dentro de Docker Node para partir JSX y expresiones; no se agregó dependencia al manifiesto.
- **Afectaciones:** las rutas conservan el componente y permisos asociados; cambia el nombre accesible de la búsqueda de «Buscar producto para vender» a «Buscar producto», igual que su etiqueta visible. Se actualizó la consulta de su prueba.
- **Sin verificar:** no se hizo una segunda revisión visual de todas las pantallas porque el refactor solo reordena JSX y formato; la verificación responsive y de accesibilidad está prevista en T8.

### BIT-115 · Recorrido de operación y comprobaciones de interfaz (T8)

- **Qué se hizo:** desde el navegador con servicios locales y H2, se creó producto y precio, almacén de sucursal, ubicación y entrada de 5 G; se cobró TCK-000002 con pago mixto ($5 efectivo y $5 tarjeta), se canceló y el inventario volvió a 5 G. Para comprobar teclado se cobró TCK-000003 con pago mixto y también se canceló; la existencia volvió otra vez a 5 G.
- **Cómo se hizo:** CUA en `http://localhost:5174`: alta y precio de «Prueba T8 20261119», almacén «Almacén T8 20261119», ubicación `EST-T8`, entrada en G, venta desde el POS, revisión en Ventas y cancelación desde su detalle. A 375 px el POS mostró el total de $10; Ventas e Inventario conservaron el contenido, aunque el menú principal requiere desplazamiento horizontal y sus extremos se cortan del viewport. Con Tab el foco avanzó al botón de cobro y su contorno fue visible; Enter cobró. Después Tab continuó por la pantalla y Espacio activó «Nueva venta»; no observé un ciclo de foco atrapado. Árbol de accesibilidad revisado para nombres y etiquetas; el lector de pantalla real, sin verificar. La salida CUA no expuso el estado `aria-current` ni los roles `status`/`alert` como atributos, así que no los doy por verificados.
- **Afectaciones:** los datos sintéticos permanecen en la base H2 mientras sigan activos los servicios. El listado de inventario muestra 5 G existentes y 0 apartados, pero «Disponible NaN G»; corresponde a ERR-067. La navegación móvil recortada se registra en ERR-068.
- **Sin verificar:** lector de pantalla real; entrega de eventos Outbox/RabbitMQ; diferencias frente a PostgreSQL; navegadores físicos y otros tamaños móviles.

### BIT-116 · Estrechamiento de sesión en el render de rutas

- **Qué se hizo:** se tipó la sesión que recibe `renderRoute` como `CompanySession`, para que las props de cada pantalla reflejen el estado ya validado al entrar en la rama de empresa.
- **Cómo se hizo:** el primer `./docker-node.sh npm run build` de T9 detectó 5 errores TS2322 porque el helper local capturaba el tipo unión `Session`. Se pasó la sesión de empresa como parámetro explícito. GREEN: `./docker-node.sh npm test -- --run` pasó 22 archivos y 281 pruebas; `npm run build` compiló TypeScript y generó el bundle; `npm run lint` terminó con 0 errores y 2 advertencias conocidas en `preview-auth.tsx`.
- **Afectaciones:** solo tipos internos de `App.tsx`; conserva las rutas, props y permisos existentes.
- **Sin verificar:** ninguno adicional al alcance de este ajuste de tipos; la suite de backend finaliza en T9.

### BIT-117 · Cierre de plan de correcciones frontend (T9)

- **Qué se hizo:** se compararon las suites de cierre con T0. No bajó ningún conteo: Maven sumó 554 pruebas frente a 527 en la línea base; frontend sumó 281 frente a 273.
- **Cómo se hizo:** con Java 21, `mvn -B -ntp test` terminó `BUILD SUCCESS`: 554 pruebas, 0 fallos, 0 errores y 14 omitidas; company-management-infra 217, inventory-infra 118 y sales-infra 79. `mvn -B -ntp -Ppostgres,rabbitmq test` terminó `BUILD SUCCESS`: 554 pruebas, 0 fallos, 0 errores y 0 omitidas; módulos 217, 118 y 79. Con `jcomercy-frontend/docker-node.sh`: `npm test -- --run` pasó 22 archivos y 281 pruebas; `npm run lint` tuvo 0 errores y 2 advertencias ya existentes en `preview-auth.tsx`; `npm run build` compiló TypeScript y generó el bundle. ERR-064 queda RESUELTO según la comprobación de CORS y el recorrido local de BIT-110/111.
- **Afectaciones:** no cambia código ni contratos en esta tarea. T7 sigue pendiente de respuesta: `preview-auth.*` permanece intacto y sin seguimiento; no se borró ni movió.
- **Sin verificar:** lector de pantalla real, entrega Outbox/RabbitMQ desde el recorrido en navegador, y el destino de `preview-auth.*` hasta recibir respuesta a T7.

### BIT-118 · Retiro de vistas previas de entrada (T7)

- **Qué se hizo:** se borraron `jcomercy-frontend/preview-auth.html` y `jcomercy-frontend/src/preview-auth.tsx`, tras confirmar quien dirige que no se usan.
- **Cómo se hizo:** eliminación de los dos archivos sin seguimiento. `./docker-node.sh npm run lint` pasó con 0 errores y 0 advertencias; desaparecieron las dos advertencias de exportación Fast Refresh que señalaba `preview-auth.tsx`.
- **Afectaciones:** ya no se puede abrir la simulación de pantallas de acceso sin backend. No cambia la aplicación ni su bundle; se conservan los componentes de acceso reales.
- **Sin verificar:** no se hizo una segunda ejecución de pruebas/build, pues no quedan referencias ni importaciones de estos archivos y el lint cubre su descubrimiento por el proyecto.

### ERR-066 · La activación de un almacén compartido muestra un error genérico si no tiene sucursales autorizadas

- **De qué trata:** al activar un almacén con servicio «Toda la empresa» sin acceso concedido a ninguna sucursal, Inventory responde 409 con la condición de dominio, pero la pantalla muestra «No pudimos activar el almacén. Revisa tu conexión e inténtalo de nuevo».
- **Cuándo se manifiesta:** al crear un almacén de empresa y activar antes de autorizar una sucursal; observado en T3. El backend respondió `company-shared warehouse must have at least one authorized branch before activation`.
- **Cómo mitigarlo:** en «Más opciones», dar acceso a por lo menos una sucursal y volver a activar el almacén.
- **Estado:** ABIERTO.

### ERR-067 · La existencia disponible aparece como `NaN` después de registrar una entrada

- **De qué trata:** después de recibir 10 piezas, la pantalla de Inventario mostró `Existe 10 PZA`, `Apartado 0 PZA` y `Disponible NaN PZA`, aunque la entrada fue aceptada (201) y el servicio registró `onHand=10 reserved=0`.
- **Cuándo se manifiesta:** en la vista Inventario, tras registrar una entrada para un producto con precio y ubicación; observado en T3.
- **Cómo mitigarlo:** no basar decisiones en el valor «Disponible» mientras muestre `NaN`; consultar las existencias con el contrato de Inventory.
- **Estado:** ABIERTO.

### ERR-068 · La navegación principal requiere desplazamiento horizontal a 375 px

- **De qué trata:** a 375 px el menú principal no muestra todas sus opciones a la vez; parte de los extremos queda fuera del viewport y es necesario desplazarlo horizontalmente.
- **Cuándo se manifiesta:** al abrir las pantallas de operación con viewport de 375 px; observado en T8. La barra horizontal y sus flechas permiten recorrer las opciones.
- **Cómo mitigarlo:** desplazar horizontalmente el menú hasta la opción deseada.
- **Estado:** ABIERTO.

### BIT-094 · Plan para pasar a un monolito modular con Java modular

- **Qué se hizo:** se escribió `documentacion/plan-monolito-modular.md`: una orden de 10 fases (F0 a F9) para que un agente de Claude y uno de ChatGPT (Codex) refactoricen el proyecto hacia una sola aplicación arrancable con módulos de fronteras explícitas (`module-info.java`). Solo documentación: no se tocó código del proyecto.
- **Cómo se hizo:** lectura del código y un experimento desechable.
  - `/ecc:multi-plan` pide el runtime externo `ccg-workflow` (`~/.claude/bin/codeagent-wrapper`), que **no está instalado**; no hubo análisis de dos modelos. Lo hizo un solo agente.
  - Lectura: ningún servicio depende de otro en Maven (solo de `jcomercy-core`); el único acoplamiento es la llamada HTTP de ventas a inventario (`HttpInventoryGateway`); nadie consume eventos; 147 operaciones REST sin rutas repetidas; choques al unir en un proceso: `/graphql/v1` y `type Query` repetidos, versiones de Flyway repetidas en `db/migration`, interceptores de company-management que alcanzan las rutas de inventario y ventas, tres `@RestControllerAdvice`, dos `corsConfigurationSource`.
  - **Experimento** en una copia aparte (`git worktree`, ya eliminada), solo con inventario: `module-info` en `core`, `domain` y `application` compila y pasa 16 + 27 pruebas; una `infra` sin `module-info` compila y arranca pero **no recibe la frontera** (quitar un `export` no rompe nada); la `infra` como `open module` compila tras 3 correcciones de nombres de módulo automático, sus pruebas **fallan** con surefire por defecto y **pasan** (8 de 8) con `-Dsurefire.useModulePath=false`; el jar arranca pero en el classpath.
- **Afectaciones:** ninguna sobre código, datos o contratos. Propone BIT-200 y ERR-100 en adelante para este frente. El plan **depende** de fusionar antes `feat/company-accesses-logo`, `claude/seguridad-compartida-14e546` y `codex/pantalla-venta`.
- **Sin verificar:** company-management y ventas con módulos con nombre (el experimento fue solo inventario y con dos clases de prueba de integración); el tiempo y el esfuerzo reales de cada fase; que ArchUnit sea compatible con las versiones del proyecto; el comportamiento de la aplicación única con PostgreSQL y RabbitMQ reales.

### BIT-095 · Aprobado el plan del monolito modular; ccg-workflow no se instala

- **Qué se hizo:** quien dirige aprobó `plan-monolito-modular.md` con D1 a D7 como estaban recomendadas, y decidió no instalar `ccg-workflow`. Solo documentación.
- **Cómo se hizo:** se anotó la aprobación al inicio del plan. Antes se había lanzado `npx ccg-workflow` en la terminal y se dejó en el menú sin elegir nada. Comprobado después: no existen `~/.claude/bin`, `~/.claude/.ccg` ni `~/.claude/commands`, y `~/.claude/settings.json` conserva su fecha del 2026-11-06. Queda en la caché de `npx` el paquete descargado (3.7.6), que no se ejecutó más allá del menú.
- **Afectaciones:** ninguna sobre código ni contratos. La aprobación se interpretó del mensaje «vamos con el plan anterior»; si se refería a otro plan, hay que corregirla.
- **Sin verificar:** el código de `ccg-workflow`: no se auditó, así que no se puede afirmar que sea seguro ni inseguro.

## 2026-11-19: seguridad compartida (filtro JWT de lectura)

### BIT-080 · Seguridad compartida, etapa E0: línea base de la suite antes de tocar nada

- **Qué se hizo:** se midió la suite completa sobre `origin/main` (commit `c0d9f26`) antes de mover el filtro JWT a un módulo compartido, para que las etapas siguientes se comparen contra cifras reales y no contra las de BIT-068.
- **Cómo se hizo:** sin cambios de código; solo se corrieron los dos comandos del plan desde la raíz.
  - **`mvn -B -ntp test` (H2), BUILD SUCCESS, 14 módulos:** núcleo 16; company-management 8 + 8 + 213 (6 omitidas); inventario 27 + 109 (7 omitidas); ventas 37 + 44 + 77 (1 omitida). Idéntico a lo que anotó BIT-068.
  - **`mvn -B -ntp -Ppostgres,rabbitmq test` (PostgreSQL y RabbitMQ reales en contenedores), BUILD SUCCESS:** las mismas cifras con 0 omitidas (company-management 213, inventario 109, ventas 77 en infraestructura).
  - Estas cifras son la referencia de la parte 1: el conteo de pruebas de cada módulo existente no puede bajar, y las del módulo nuevo se suman.
- **Afectaciones:** ninguna sobre el código ni los contratos.
- **Sin verificar:** el CI de GitHub (no hay pull request).

### BIT-081 · Seguridad compartida, etapa E1: módulo nuevo y pruebas de caracterización (RED)

- **Qué se hizo:** se crea el módulo `jcomercy-resource-security`, hermano de `jcomercy-core`, y sus pruebas de caracterización: describen lo que hoy hacen el lector del token, el contexto, el filtro y la autorización en ventas e inventario, antes de que exista el código compartido.
- **Cómo se hizo:**
  - **Por qué un módulo nuevo y no `jcomercy-core`:** el núcleo es Java puro (solo JUnit) y los módulos `*-domain` y `*-application` dependen de él; meterle Spring Security, `jjwt` y servlet los heredaría y rompería la arquitectura hexagonal. El módulo nuevo lo usarán solo los `*-infra`.
  - `jcomercy-resource-security/pom.xml`: depende de `jcomercy-core`, `spring-boot-starter-security`, `jjwt-api` (compile) y `jakarta.servlet-api` (`provided`: cada aplicación ya trae el servlet con `spring-boot-starter-web`). `jjwt-impl` y `jjwt-jackson` solo en `test`; en ejecución los sigue poniendo cada aplicación como `runtime`. Entrada nueva en `<modules>` del `pom.xml` raíz, después de `jcomercy-core`.
  - **25 pruebas** en `com.jcode.jcomercy.resourcesecurity`: `JwtTokenServiceTest` (6: token válido, firma de otra llave, otro emisor, vencido, texto que no es token, llave de menos de 32 bytes), `JwtContextTest` (5: sin sesión, contexto guardado, acceso a empresa y sucursal, `claimValues` depura la lista, `claimValues` ignora lo que no es lista), `JwtAuthenticationFilterTest` (7: sin cabecera, cabecera que no es Bearer, token inválido limpia el contexto, token de otra llave, token válido deja `PERM_*` y el contexto en `details`, token sin permisos, token sin sujeto), `JwtAuthorizationServiceTest` (5: permiso exacto, comodines `sales.*` y `*`, sin permisos o sin sesión, solo autoridades `PERM_`, acceso por empresa y sucursal) y `ResourceSecurityConfigurationTest` (2: la configuración registra el lector y el filtro y **no** la autorización; una llave corta impide arrancar).
  - **RED real:** `mvn -B -ntp -pl jcomercy-resource-security -am test` termina en `BUILD FAILURE`: el núcleo pasa (16 pruebas) y el módulo nuevo falla al compilar las pruebas con 26 errores `cannot find symbol` por las cinco clases que aún no existen (`JwtTokenService`, `JwtContext`, `JwtAuthenticationFilter`, `JwtAuthorizationService`, `ResourceSecurityConfiguration`). Las dependencias sí se resuelven: el módulo falla por faltar el código, no por el `pom.xml`.
- **Afectaciones:** este commit deja el repositorio en rojo a propósito, hasta el commit de E2 (así lo pide el plan: RED antes de GREEN); ninguna otra pieza cambia. Ni inventario ni ventas usan el módulo todavía.
- **Sin verificar:** nada fuera del módulo nuevo; la suite completa no se corrió en esta etapa (E2 la corre).

### BIT-082 · Seguridad compartida, etapa E2: el módulo compartido, en verde

- **Qué se hizo:** se escriben las clases del módulo `jcomercy-resource-security` copiando la versión de ventas, la más limpia: `JwtTokenService`, `JwtContext`, `JwtAuthenticationFilter`, `JwtAuthorizationService` (base) y `ResourceSecurityConfiguration`. Todavía nadie las usa.
- **Cómo se hizo:** archivos en `jcomercy-resource-security/src/main/java/com/jcode/jcomercy/resourcesecurity/`.
  - Las tres primeras son la copia de ventas con otro paquete y **sin `@Component`**: el módulo está fuera del paquete que escanea cada aplicación, y registrar por escaneo habría dependido de dónde viva cada `@SpringBootApplication`.
  - `JwtAuthorizationService` queda como clase base **sin `@Component`**, sin constructor propio y con `hasPermission` sin `final` para que inventario la amplíe. No se registra en la configuración compartida: cada aplicación declara la suya (ventas, la base; inventario, su subclase), para que **nunca haya dos beans de ese tipo**.
  - `ResourceSecurityConfiguration` (`@Configuration`, `proxyBeanMethods = false`) declara dos `@Bean`, `JwtTokenService` y `JwtAuthenticationFilter`, con `security.jwt.secret` y `security.jwt.issuer`; los nombres y el significado de esas propiedades no cambian. Cada aplicación la importa con `@Import`.
  - **GREEN real:** `mvn -B -ntp -pl jcomercy-resource-security -am test`, BUILD SUCCESS: núcleo 16 y módulo nuevo 25 (6 + 5 + 7 + 5 + 2), 0 fallos, 0 omitidas. Las 25 pasaron a la primera, sin tocar las pruebas de E1.
  - **El repositorio sigue compilando:** `mvn -B -ntp test-compile` desde la raíz, BUILD SUCCESS, 15 módulos.
- **Afectaciones:** ninguna sobre inventario, ventas ni company-management; todavía conservan sus copias y no dependen del módulo nuevo.
- **Sin verificar:** que una aplicación real arranque con la configuración importada y autentique con un token real; eso se comprueba en E3a y E3b, que es donde se usa por primera vez. La suite completa no se corrió en esta etapa porque ningún otro módulo cambió.

### BIT-083 · Seguridad compartida, etapa E3a: ventas usa el módulo compartido

- **Qué se hizo:** ventas deja de tener su propia copia del filtro JWT, del contexto, del lector del token y de la autorización, y usa las de `jcomercy-resource-security`. Mismas rutas, mismos códigos de estado, mismos permisos y mismos mensajes.
- **Cómo se hizo:**
  - **RED real:** primero se apuntó `JwtAuthorizationServiceTest` de ventas a las clases del módulo compartido y se añadió `SecurityWiringIntegrationTest` (arranca la aplicación entera y exige un solo lector del token, un solo filtro y una sola autorización, y que esta sea exactamente la base compartida). `mvn -B -ntp -pl sales/sales-infra -am test -Dtest='JwtAuthorizationServiceTest,SecurityWiringIntegrationTest'` terminó en `BUILD FAILURE`: error de compilación de pruebas, `package com.jcode.jcomercy.resourcesecurity does not exist` (5 errores), porque ventas aún no dependía del módulo. De paso se vio que, mientras no dependa de él, el módulo ni siquiera entra al `-am` de ventas.
  - `sales/sales-infra/pom.xml`: dependencia nueva de `jcomercy-resource-security`. Los `jjwt-api`, `jjwt-impl` y `jjwt-jackson` se dejan como estaban (las pruebas de ventas usan `Jwts` directamente y el `runtime` sigue siendo de la aplicación).
  - `SecurityConfig`: `@Import(ResourceSecurityConfiguration.class)` y un `@Bean JwtAuthorizationService` que devuelve la base tal cual (el nombre del bean no cambia, `jwtAuthorizationService`).
  - Se borran las cuatro copias de `sales/.../infra/security/` (`JwtTokenService`, `JwtContext`, `JwtAuthenticationFilter`, `JwtAuthorizationService`); `SaleController` y `PriceController` cambian solo el `import`.
  - `JwtAuthorizationServiceTest` de ventas se **conserva** apuntando al módulo compartido (el plan permitía moverlo o conservarlo; así el conteo de ventas no baja).
  - **GREEN real:** `mvn -B -ntp -pl sales/sales-infra -am test`, BUILD SUCCESS: núcleo 16, módulo compartido 25, ventas dominio 37, aplicación 44 e infraestructura **78 (1 omitida)**, es decir las 77 de E0 con la misma omitida más la prueba nueva de cableado. Dentro de esas están `SalesApplicationSmokeIntegrationTest` (sin token 401, token falsificado 401, token válido llega al controlador con 404 del ruteo) y las pruebas de cobro y cancelación, que firman tokens reales.
- **Afectaciones:** `jcomercy-resource-security` pasa a ser dependencia de ventas. Ni los contratos (`openapi-sales-v1.yaml`, `asyncapi-sales-v1.yaml`) ni la base de datos ni los eventos cambian. Inventario y company-management no se tocaron.
- **Sin verificar:** con servicios reales (`-Ppostgres,rabbitmq`) ventas se corre en E3c junto con el resto; en esta etapa solo se corrió la suite por defecto (H2) del subárbol de ventas.

### BIT-084 · Seguridad compartida, etapa E3b: inventario usa el módulo compartido

- **Qué se hizo:** inventario deja de tener copias de `JwtTokenService`, `JwtContext` y `JwtAuthenticationFilter` y usa las del módulo compartido. Conserva su `JwtAuthorizationService`, ahora como **subclase `@Component`** de la base compartida, con el acceso por almacén y los permisos heredados `PERM_INVENTORY_*`. Mismas rutas, mismos códigos de estado, mismos permisos y mismos mensajes.
- **Cómo se hizo:**
  - **RED real:** primero se apuntó `JwtContextTest` de inventario al `JwtContext` compartido y se añadió `SecurityWiringIntegrationTest` (arranca la aplicación entera: un solo lector del token, un solo filtro, y **un solo bean** de autorización, que además es el de inventario). `mvn -B -ntp -pl inventory/inventory-infra -am test -Dtest='JwtContextTest,SecurityWiringIntegrationTest'` terminó en `BUILD FAILURE`: error de compilación de pruebas, `package com.jcode.jcomercy.resourcesecurity does not exist` (4 errores).
  - `inventory/inventory-infra/pom.xml`: dependencia nueva de `jcomercy-resource-security`; los `jjwt-*` se dejan como estaban.
  - `SecurityConfig`: `@Import(ResourceSecurityConfiguration.class)` y el `import` del filtro compartido.
  - `JwtAuthorizationService` de inventario conserva nombre, paquete y nombre de bean (`jwtAuthorizationService`), por lo que **ningún controlador cambió**: siguen inyectándola por tipo. `extends` la base compartida, que no es bean, así que no hay dos del mismo tipo. `hasPermission` es `super.hasPermission(...)` (comodines con `Permissions.matches`) y, si no basta, el permiso normalizado (`inventory.stock.write` ↔ `PERM_INVENTORY_STOCK_WRITE`) y la tabla heredada, que es lo que hacía antes en un solo método; `hasAnyPermission`, `canAccessWarehouse` y el constructor sin argumentos (para las pruebas sin Spring) quedan igual.
  - Se borran `JwtTokenService`, `JwtContext` y `JwtAuthenticationFilter` de `inventory/.../infra/security/`.
  - **Un cambio de configuración que se encontró al mover el filtro:** `application.yml` de inventario fijaba el nivel de log `INFO` para el logger `com.jcode.jcomercy.inventory.infra.security.JwtAuthenticationFilter`; esa clase ya no existe, así que se apunta a `com.jcode.jcomercy.resourcesecurity.JwtAuthenticationFilter`. El nivel efectivo no cambia (el raíz ya es `INFO`), pero así la línea no queda muerta. Ventas no tenía una línea equivalente (solo fija `com.jcode.jcomercy.sales: INFO`; el filtro compartido cae bajo el nivel raíz, `INFO`).
  - **GREEN real:** `mvn -B -ntp -pl inventory/inventory-infra -am test`, BUILD SUCCESS: núcleo 16, módulo compartido 25, inventario dominio 27 e infraestructura **111 (7 omitidas)**, es decir las 109 de E0 con las mismas 7 omitidas más las 2 pruebas nuevas de cableado. Entre ellas están `WildcardTokenIntegrationTest` y `ReservationNarrowPermissionIntegrationTest` (tokens reales con comodines y permisos acotados) y las de permisos heredados de `JwtAuthorizationServiceTest`, que pasan sin cambios.
- **Afectaciones:** `jcomercy-resource-security` pasa a ser dependencia de inventario. Ni `openapi-inventory-v1.yaml` ni `asyncapi-inventory-v1.yaml`, ni la base, ni los eventos cambian. Company-management no se tocó.
- **Sin verificar:** con servicios reales (`-Ppostgres,rabbitmq`) se corre en E3c con toda la suite; aquí solo corrió la suite por defecto (H2) del subárbol de inventario.

### BIT-085 · Seguridad compartida, etapa E3c: cierre de la parte 1, con la suite completa contra la línea base

- **Qué se hizo:** se cierra la parte 1 (E0 a E3, BIT-080 a BIT-084): el filtro JWT de lectura vive en un solo lugar, `jcomercy-resource-security`, y ventas e inventario lo usan sin copias.
- **Cómo se hizo:** sin cambios de código; solo la suite completa desde la raíz, comparada con la línea base de BIT-080.
  - **`mvn -B -ntp test` (H2), BUILD SUCCESS, 15 módulos:** núcleo 16; **módulo compartido 25 (nuevo)**; company-management 8 + 8 + 213 (6 omitidas); inventario 27 + **111** (7 omitidas); ventas 37 + 44 + **78** (1 omitida).
  - **`mvn -B -ntp -Ppostgres,rabbitmq test` (PostgreSQL y RabbitMQ reales), BUILD SUCCESS:** las mismas cifras con 0 omitidas (company-management 213, inventario 111, ventas 78 en infraestructura).
  - **Contra E0 (BIT-080):** ningún conteo bajó; company-management, núcleo y los dominios y aplicaciones de inventario y ventas son idénticos; las únicas diferencias son **+25** del módulo nuevo, **+2** de inventario y **+1** de ventas (las pruebas de cableado de E3), con las mismas omitidas por defecto (6, 7 y 1) y 0 con servicios reales.
  - **Alcance del cambio** (`git diff origin/main..HEAD`): solo el `pom.xml` raíz, el módulo nuevo, los `pom.xml` y la seguridad de inventario y ventas (más dos `import` en controladores de ventas y una línea de log en el `application.yml` de inventario) y esta bitácora. No hay cambios en `documentacion/openapi-*.yaml`, `asyncapi-*.yaml`, `jcomercy-frontend/**` ni company-management. Ninguna clase `Jwt*` queda duplicada en ventas ni en inventario (inventario conserva solo su `JwtAuthorizationService` ampliada).
- **Afectaciones:** el filtro, el lector del token y el contexto ya no pueden divergir entre ventas e inventario. Company-management sigue con los suyos (emite los tokens y su contexto es distinto): compartirle el filtro de lectura es la decisión aparte E4. El Outbox y la idempotencia no se tocaron.
- **Deuda que queda abierta:** (1) company-management conserva su propio `JwtAuthenticationFilter`, `JwtContext` y `JwtAuthorizationService` (E4); (2) el despachador del Outbox y la idempotencia siguen copiados o con diseños distintos (E5 y descarte, ver el plan); (3) `documentacion/estructura-base-jcomercy.md` aún no lista el módulo nuevo y `documentacion/diseno-modulo-ventas.md` (D4) todavía dice que el filtro se copia de inventario.
- **Sin verificar:** el CI de GitHub (no hay pull request); las tres aplicaciones corriendo a la vez a mano como en BIT-068 (la cobertura de arranque son las pruebas de integración de cada módulo, que firman tokens reales y levantan la aplicación entera); el arranque desde el `.jar` empaquetado (`spring-boot:repackage`), por si el módulo nuevo cambiara el empaquetado. *(Lo del empaquetado se cubre después, ver BIT-088.)*

### BIT-086 · Seguridad compartida, etapa E4: ¿company-management comparte el filtro? Decisión: no, y una prueba que impide que se separe de los lectores

- **Qué se hizo:** se comparó con el código real lo que company-management tiene de JWT con lo que ya está en `jcomercy-resource-security`, y se decidió **no compartirlo**. En su lugar se añadió una prueba que fija el único punto donde los dos lados tienen que coincidir: lo que company-management emite lo lee el filtro compartido.
- **Cómo se hizo (los datos, en `company-management-infra/.../infra/security/`):**
  - **`JwtContext` no es el mismo concepto.** El de company-management es `(accountId, companyContext)` y lee el claim `ctx`; **no lee del token ni las empresas ni las sucursales ni los permisos** (los calcula de la base de datos en cada petición, como dice su propio comentario). El compartido es `(accountId, companyIds, branchIds)` y no conoce `ctx`. Se usan en 9 archivos de company-management (`EffectivePermissions`, `RestOwnershipInterceptor`, `AuthController`, `EmployeeInvitationController`, pruebas de GraphQL…).
  - **El filtro se comporta distinto:** el de company-management **rechaza** un token cuyo `ctx` no sea un texto con contenido (no autentica), guarda otro tipo de contexto en `details` y no escribe ningún log; el compartido ignora `ctx`, guarda su contexto y escribe `JWT validado` / `JWT rechazado` / `JWT inválido`. Compartirlo exigiría un filtro base con ganchos para validar el token y construir el contexto, con dos variantes: más código y más piezas que las ~60 líneas que hoy se repiten, o bien cambiar el comportamiento de company-management (nuevas líneas de log, otro contexto), que es justo lo que esta tarea prohíbe.
  - **`JwtAuthorizationService` no tiene nada en común:** `canAccessAccount`, `isAccountSession` e `isSessionOfCompany` frente a `canAccessCompany`, `canAccessBranch` y `hasPermission`.
  - **`JwtTokenService`:** lo único repetido es `parse` y la validación de la llave de 32 bytes (unas diez líneas); lo demás es la emisión, que es de company-management. Compartirlo haría que quien **emite** dependa de un módulo cuya razón de ser es **servir** recursos, para ahorrar esas diez líneas.
  - **Decisión: company-management se queda como está.** La duplicación que sí valía la pena quitar (inventario y ventas, casi idénticos) ya está quitada; lo que queda en company-management es parecido en el nombre, no en lo que hace.
  - **RED real:** `TokensReadableByResourceModulesTest` (en `company-management-infra`, 2 pruebas: un token de empresa y uno de cuenta emitidos por `JwtTokenService` de company-management, leídos por el `JwtAuthenticationFilter` compartido) falló al compilar antes de tener la dependencia, `mvn -B -ntp -pl company-management/company-management-infra -am test -Dtest=TokensReadableByResourceModulesTest`, `BUILD FAILURE` por `package com.jcode.jcomercy.resourcesecurity does not exist`.
  - **GREEN real:** con `jcomercy-resource-security` en `company-management-infra/pom.xml` **solo con alcance `test`**, el mismo comando termina en BUILD SUCCESS, 2 pruebas, 0 fallos. Comprueba sujeto, permisos `PERM_*`, empresa y sucursales del token de empresa, y que el token de cuenta llega sin permisos, empresas ni sucursales.
- **Afectaciones:** ningún código de producción de company-management cambió ni lo conoce el módulo nuevo; solo gana una dependencia de pruebas y 2 pruebas. Si alguien cambia los nombres de los claims (`permissions`, `companyIds`, `branchIds`) o el emisor en un lado, esta prueba falla en lugar de que inventario y ventas dejen de autenticar sin aviso.
- **Sin verificar:** la suite completa de company-management con esta prueba se corre al cierre (BIT-088). **No** se cubre con una prueba el sentido contrario (el lector de company-management ante un token de otro emisor), porque no cambió.

### BIT-087 · Seguridad compartida, etapa E5: nota de diseño del Outbox (solo documento)

- **Qué se hizo:** se escribió `documentacion/nota-diseno-outbox-compartido.md`, que compara los tres despachadores del Outbox y propone un puerto común. Es solo lectura de código y un documento: **no se escribió ni se cambió código del Outbox, ni se tocó la idempotencia.**
- **Cómo se hizo:** lectura de `OutboxDispatcher` (company-management, 111 líneas), `InventoryOutboxDispatcher` (161) y `SaleOutboxDispatcher` (173), de sus entidades JPA y repositorios, de los tres adaptadores que escriben la fila, de las migraciones de la tabla `outbox_event` y de los AsyncAPI. Lo que encontró la comparación:
  - **Es la misma lógica con distinto almacenamiento:** lote de 50, confirmación de 5 s, `isBrokerUnavailable`, `describe`, espera `min(300, 5 × intentos)`, corte del ciclo si el broker no responde (ERR-019, ERR-021, ERR-022). Company-management e inventario guardan con JPA y calculan la espera dentro de la entidad; ventas guarda con JDBC y la calcula en el despachador.
  - **Cuatro divergencias que hay que decidir antes de compartir:** (1) company-management e inventario leen por `created_at` y ventas por `sequence`; (2) las cabeceras AMQP no son las mismas (company-management manda `accountId`; inventario y ventas mandan `actorUserId` y `correlationId`; los AsyncAPI no las describen); (3) inventario convierte filas anteriores a su V010; (4) company-management arranca siempre y los otros dos con `outbox.publisher.enabled`.
  - **Lo que ninguno hace:** no hay un estado de «agotado» (reintenta para siempre cada 300 s como máximo) ni reserva de filas entre instancias (sin `SKIP LOCKED`), así que dos instancias del mismo módulo publicarían dos veces; no hay prueba con varias instancias.
  - **Propuesta:** un módulo `jcomercy-outbox` (no `jcomercy-core`, por Spring AMQP) con un despachador común, un puerto `OutboxStore` (`findDispatchable`, `markPublished`, `markFailed`) y un `OutboxRecord`; cada módulo conserva su adaptador y la escritura de la fila. Migración sugerida: pruebas de caracterización comunes, luego ventas, inventario y, al final y con aprobación propia, company-management.
- **Afectaciones:** ninguna: no se tocó código, contratos ni pruebas. Si se aprueba, es un plan nuevo.
- **Sin verificar:** es lectura de código; no se corrió nada con varias instancias ni con un broker lento, no se buscó quién lee las cabeceras AMQP y el ahorro de código no se cuantificó.

### BIT-088 · Seguridad compartida: cierre, con la suite completa, el empaquetado y los `.jar` arrancados

- **Qué se hizo:** se repitió la suite completa contra la línea base (BIT-080), se comprobó el empaquetado y se arrancaron de verdad los `.jar` de ventas e inventario, que BIT-085 dejó sin verificar.
- **Cómo se hizo:**
  - **`mvn -B -ntp test` (H2), BUILD SUCCESS:** núcleo 16; módulo compartido 25; company-management 8 + 8 + **215** (6 omitidas); inventario 27 + **111** (7 omitidas); ventas 37 + 44 + **78** (1 omitida).
  - **`mvn -B -ntp -Ppostgres,rabbitmq test`, BUILD SUCCESS:** las mismas cifras con 0 omitidas (company-management 215, inventario 111, ventas 78).
  - **Contra E0:** ningún conteo bajó. Las diferencias son solo pruebas nuevas: +25 del módulo compartido, +2 de company-management (BIT-086), +2 de inventario y +1 de ventas (BIT-084 y BIT-083).
  - **`mvn -B -ntp -DskipTests package`, BUILD SUCCESS.** Dentro de `BOOT-INF/lib` de `sales-infra-0.1.0-SNAPSHOT.jar` e `inventory-infra-0.1.0-SNAPSHOT.jar` está `jcomercy-resource-security-0.1.0-SNAPSHOT.jar` (con `jcomercy-core`, `jjwt-api`, `jjwt-impl` y `jjwt-jackson`); el de company-management **no** lo trae, como debe ser (solo lo usa en pruebas). En `BOOT-INF/classes` de ventas ya no hay ninguna `Jwt*` propia y en las de inventario queda solo su `JwtAuthorizationService`.
  - **Los dos `.jar` arrancados a mano** (puertos 18081 y 18082, bases H2 en memoria, comandos temporales fuera del repositorio) y probados con tokens HS256 firmados con la llave por defecto: **sin token 401; token firmado con otra llave 401; token real con permiso 200; token real sin permiso 403; token real con permiso pero de otra empresa 403**, en ventas (`/prices`) y en inventario (`/warehouses`). En inventario, además, un token con el permiso heredado `PERM_INVENTORY_READ` entra con 200 (la compatibilidad con el primer JWT local sigue viva).
- **Afectaciones:** ninguna sobre el código.
- **Sin verificar:** el CI de GitHub (no hay pull request); las tres aplicaciones corriendo a la vez con RabbitMQ, como en BIT-068 (se arrancaron dos, sin broker, con H2); el arranque con PostgreSQL desde el `.jar` (PostgreSQL se cubrió con la suite del perfil `postgres`); company-management no se arrancó desde su `.jar` (no cambió su código de producción).
- **Estado de la parte 1 y de las etapas aparte:** E0 a E3 hechas (BIT-080 a BIT-085); E4 decidida, company-management no comparte (BIT-086); E5 es solo la nota de diseño (BIT-087). El Outbox y la idempotencia no se tocaron. Sin `push`, PR ni fusión.

---

## Errores

### ERR-001 · `AccountIntegrationTest` depende del orden de ejecución

- **Estado:** RESUELTO el 2026-11-02 (BIT-002)
- **De qué trata:** la prueba `shouldRegisterAccountAndPublishOutboxEvent` busca el primer evento `account.created` de toda la tabla Outbox y espera que sea el de su cuenta. Las pruebas de integración comparten la misma base H2 en memoria, así que el primer evento puede pertenecer a otra prueba.
- **Cuándo se manifiesta:** al correr la suite completa de `company-management-infra`, si otra prueba registra una cuenta antes. Falla con `Expecting actual: {"name":"Holding Test",…} to contain: "Empresa Corporativa JComercy"` ([AccountIntegrationTest.java:81](../company-management/company-management-infra/src/test/java/com/jcode/jcomercy/companymanagement/infra/AccountIntegrationTest.java)). Detectado el 2026-11-02 al correr `mvn test`.
- **Cómo mitigarlo:** correr la prueba sola (pasa en aislamiento), o no tomar un fallo de esa prueba como regresión del código de producción.
- **Cómo se resolvió:** la prueba filtra el evento Outbox por el `publicAccountId` devuelto en la respuesta de su propio registro, así que ignora los eventos de otras pruebas. Verificado con la suite completa del módulo (15 de 15).
- **Lección:** en pruebas que comparten la base H2, nunca asumir que una tabla contiene solo los datos de la prueba en curso; identificar siempre los registros por un ID propio.

### ERR-002 · Prueba de reintentos del Outbox falla de forma intermitente

- **Estado:** RESUELTO el 2026-11-02 (BIT-006)
- **De qué trata:** `InventoryOutboxIntegrationTest.dispatcherRetainsPendingStatusAndIncrementsRetryWhenRabbitMqFails` publica un evento y llama a `publishPending()` a mano esperando `retryCount == 1`. Pero cada contexto de Spring de las pruebas trae su propio `InventoryOutboxDispatcher` con `@Scheduled` (cada 5 s) y un `RabbitTemplate` real sin RabbitMQ disponible. Si ese planificador dispara dentro de la ventana de la prueba, procesa el mismo evento, falla y suma otro reintento antes que la prueba.
- **Cuándo se manifiesta:** de forma intermitente, al correr la suite completa de `inventory-infra`, cuando un tick de 5 s coincide con la prueba (≈1 s). Detectado el 2026-11-02 en una corrida completa de `mvn test`, tras haber pasado tres corridas previas del mismo módulo. Falla con `expected: 1 but was: 2` en [InventoryOutboxIntegrationTest.java:116](../inventory/inventory-infra/src/test/java/com/jcode/jcomercy/inventory/infra/InventoryOutboxIntegrationTest.java). Evidencia en el log: el hilo `scheduling-1` y el hilo `main` procesaron el mismo `eventId` con 0,5 s de diferencia.
- **Cómo mitigarlo:** volver a ejecutar la suite (suele pasar a la segunda), o correr la prueba sola. Un fallo de esta prueba con `retryCount` mayor que 1 no indica un defecto del Outbox.
- **Cómo se resolvió:** el despachador se activa con `outbox.publisher.enabled` (por defecto `true`) y los recursos de prueba lo ponen en `false`. Se reprodujo de forma determinista acelerando el despachador a 20 ms (falla 3 de 3, `retryCount` entre 18 y 21) y, con el interruptor apagado, esa misma reproducción pasa 3 de 3.
- **Lección:** una prueba que invoca a mano un componente que también corre en segundo plano debe apagar el segundo; un tick de 5 s es lo bastante raro como para pasar desapercibido varias corridas seguidas.

### ERR-003 · Rutas inexistentes y métodos no permitidos responden 500 en vez de 404/405

- **Estado:** RESUELTO el 2026-11-02 en inventario (BIT-012) y en `company-management` (BIT-013).
- **De qué trata:** `InventoryExceptionHandler.handleUnexpected` captura `Exception`, y eso incluye `NoResourceFoundException` (la que Spring lanza cuando ninguna ruta coincide) y `HttpRequestMethodNotSupportedException` (método no permitido). Resultado: una URL que no existe responde `500 INTERNAL_SERVER_ERROR` con "Error interno del servidor" y registra un `ERROR` con traza completa.
- **Cuándo se manifiesta:** con cualquier petición a una ruta inexistente de la aplicación de inventario, por ejemplo un error de tecleo en la URL. Se vio al correr las pruebas de reservas *antes* de que existieran sus endpoints: `Status expected:<201> but was:<500>`, con `No static resource api/v1/companies/.../stock/reservations` en el log.
- **Cómo mitigarlo:** no interpretar un 500 en una ruta recién escrita como un fallo del servidor: revisar primero que la URL exista. Un cliente con reintentos automáticos (como el futuro canal de venta) no debe reintentar indefinidamente ante un 500 sin revisar la ruta.
- **Cómo se resolvió (inventario):** se agregaron manejadores específicos para `NoResourceFoundException` (404, código `NOT_FOUND`) y `HttpRequestMethodNotSupportedException` (405, código `METHOD_NOT_ALLOWED`, con la cabecera `Allow`). Spring elige el manejador más específico, así que el de `Exception` queda para lo realmente inesperado. Prueba: `InventoryRoutingErrorsIntegrationTest`.
- **Cómo se resolvió (`company-management`):** [GlobalExceptionHandler.java](../company-management/company-management-infra/src/main/java/com/jcode/jcomercy/companymanagement/infra/web/exception/GlobalExceptionHandler.java) tenía el mismo `@ExceptionHandler(Exception.class)` y ningún manejador de enrutamiento; se reprodujo con `CompanyRoutingErrorsIntegrationTest` (500 antes del arreglo) y se agregaron los mismos dos manejadores (404 y 405 con `ProblemDetails`).
- **Otros errores del framework:** en `company-management`, `HttpMediaTypeNotSupportedException` (415) se reprodujo como 500 y quedó corregida en BIT-015. En **inventario** siguen sin verificar `HttpMediaTypeNotSupportedException` (415) y `MissingServletRequestParameterException` (400): no tienen manejador propio, así que es esperable que terminen en 500, pero no se probaron. En `company-management` tampoco se probó `MissingServletRequestParameterException`; sus controladores no usan `@RequestParam`.

### ERR-004 · La prueba de concurrencia de reservas falla al repetirse

- **Estado:** RESUELTO el 2026-11-02 (BIT-009)
- **De qué trata:** `onlyOneOfTwoConcurrentReservationsFitsInTheStock` usaba las referencias fijas `ML-7-A` y `ML-7-B`. Como una referencia solo puede tener una reserva activa por empresa, las reservas de una ejecución bloqueaban a la siguiente con `409 an active reservation already exists for this reference`.
- **Cuándo se manifiesta:** al repetir la prueba (`@RepeatedTest`) o correrla otra vez contra la misma base H2 en memoria sin reiniciarla. Con `@RepeatedTest(10)` pasó la primera repetición y fallaron las otras 9.
- **Cómo mitigarlo:** reiniciar la base (nueva JVM) o usar referencias únicas por ejecución.
- **Cómo se resolvió:** las referencias llevan como sufijo los 8 primeros caracteres del `productId` de la prueba, que es único por repetición. Resultado: 18 de 18 (8 pruebas + 10 repeticiones).
- **Lección:** es la misma de ERR-001: en una base compartida, los datos de una prueba se identifican con IDs propios. Además, el fallo confirmó que la regla de referencia única funciona.

### ERR-005 · El 500 de company-management devuelve el mensaje interno de la excepción y no la registra

- **Estado:** RESUELTO el 2026-11-02 (BIT-014). Detectado el mismo día al atender ERR-003; primero confirmado leyendo el código y luego reproducido con `GlobalExceptionHandlerTest`.
- **De qué trata:** `GlobalExceptionHandler.handleGeneral` de `company-management` pone `ex.getMessage()` en el campo `detail` de la respuesta 500, y el manejador no tiene ningún `Logger`: no registra la excepción. Dos consecuencias: (1) una excepción inesperada (SQL, puntero nulo, etc.) puede mostrar al cliente texto interno como nombres de tablas o valores; (2) ese error queda sin traza en los registros, salvo que otro componente la escriba, cosa que no se verificó. Inventario sí responde un mensaje fijo ("Error interno del servidor") y registra el error con su traza.
- **Cuándo se manifiesta:** ante cualquier excepción no prevista en `company-management`, por ejemplo un fallo de base de datos durante un registro de cuenta.
- **Cómo mitigarlo:** mientras no se corrija, no exponer ese módulo directamente a internet sin un intermediario que reescriba los 500, y no depender de los registros del módulo para diagnosticar errores inesperados.
- **Cómo se resolvió:** `handleGeneral` responde un mensaje fijo y registra la excepción con `log.error` (como hace `InventoryExceptionHandler`). Prueba: `GlobalExceptionHandlerTest` (2 pruebas, ambas fallaban antes del cambio).

### ERR-006 · Una `Idempotency-Key` vacía responde 500 en company-management

- **Estado:** RESUELTO el 2026-11-03 (BIT-016). Detectado el 2026-11-02 con una prueba temporal mientras se atendía BIT-015.
- **De qué trata:** `IdempotencyRegistry.execute` lanza `IllegalArgumentException("Idempotency-Key es obligatorio")` cuando la clave es nula o está en blanco. Spring acepta un encabezado presente con valor vacío (solo rechaza el ausente, que ya responde 400 desde BIT-015), así que la excepción llega al manejador general: el cliente recibe un 500 "problema nuestro" y el registro guarda un `ERROR` con traza, aunque el error es de quien llama.
- **Cuándo se manifiesta:** `POST /api/v1/accounts/registration` con el encabezado `Idempotency-Key` presente pero vacío. Reproducido con `MockMvc`: 500 y `IllegalArgumentException: Idempotency-Key es obligatorio` en el log. Las demás operaciones idempotentes (compañías, sucursales, suspensión de cuenta) usan el mismo registro, pero no se probaron.
- **Cómo mitigarlo:** los clientes deben generar siempre una clave no vacía (por ejemplo un UUID por operación). Un 500 en estas rutas con ese encabezado vacío no indica un fallo del servidor.
- **Cómo se resolvió:** el registro lanza `IdempotencyKeyRequiredException` (subclase de `IllegalArgumentException`, mismo mensaje) cuando la clave es nula, vacía o en blanco, y `GlobalExceptionHandler` la traduce a 400 `MISSING_HEADER`: "El encabezado Idempotency-Key está vacío. Envía un valor único para cada operación e intenta de nuevo." Como la excepción sale del registro, el arreglo cubre todas las operaciones que lo usan, no solo el registro de cuenta. Pruebas: `IdempotencyRegistryTest` y `CompanyMalformedRequestsIntegrationTest#blankIdempotencyKeyRespondsBadRequest`.
- **Lo que sigue abierto de este tema:** ver ERR-007.

### ERR-007 · Repetir una `Idempotency-Key` ya reclamada responde 500 en company-management

- **Estado:** RESUELTO el 2026-11-03 (BIT-018). Visto leyendo el código el 2026-11-02 al atender ERR-006, reproducido el 2026-11-03 a nivel del registro con un almacén falso (BIT-017) y por HTTP con el almacén real al resolverlo (BIT-018).
- **De qué trata:** `IdempotencyRegistry.execute` recuerda los resultados en un mapa en memoria del proceso y, además, reclama la clave en el almacén durable (`store.claim`). Si el almacén ya tiene reclamada la pareja operación-clave pero el mapa en memoria no tiene el resultado, lanza `IllegalStateException("La solicitud con Idempotency-Key ya fue procesada")`. Esa excepción no tiene manejador propio, así que llegaría al manejador general: 500 "problema nuestro" y un `ERROR` con traza. El registro solo usa `claim` y `release` del almacén; el resultado no se guarda ahí.
- **Cuándo se manifiesta:** al repetir una solicitud con una clave que el almacén durable ya reclamó cuando el registro en memoria no la recuerda. **Reproducido** con dos registros que comparten un almacén falso: el primero ejecuta la operación y, en el mismo proceso, devuelve el resultado anterior sin problema; el segundo (el proceso "reiniciado") lanza `IllegalStateException` y la operación no se vuelve a ejecutar. **Inferido, no probado:** que en producción ocurra por un reinicio o por tener más de una instancia. El 500 se observó por HTTP con el almacén real al resolverlo (BIT-018), con la excepción ya subclasificada pero sin manejador propio; antes se apoyaba en que `GlobalExceptionHandlerTest` comprueba que el manejador general responde 500 ante una `IllegalStateException`.
- **Cómo mitigarlo:** antes de reintentar tras un reinicio, consultar si el recurso ya se creó; reintentar con la misma clave podría dar un 500 aunque la operación original sí se haya completado.
- **Cómo se resolvió:** el usuario eligió responder 409 con un mensaje claro. El registro lanza `IdempotencyKeyAlreadyUsedException` (subclase de `IllegalStateException`, mismo mensaje) y `GlobalExceptionHandler` la traduce a 409 `IDEMPOTENCY_KEY_ALREADY_USED`: "Esta operación ya se procesó. Consulta el recurso para ver el resultado." Pruebas: `IdempotencyRegistryTest#err007…FailsWithItsOwnExceptionAfterARestart` y `CompanyRepeatedKeyIntegrationTest`.
- **Lo que no resuelve:** el cliente que reintenta tras un corte no recibe el recurso creado y tiene que consultarlo aparte, y el mismo reintento da el resultado anterior o un 409 según si la memoria del proceso lo conserva. Para devolver siempre el resultado queda el otro camino: guardarlo en el almacén durable y devolverlo en la repetición, que exige una migración Flyway y serializar la respuesta. No se hizo.

### ERR-008 · Los endpoints REST de company-management no comprueban a quién pertenece lo que consultan o modifican

- **Estado:** RESUELTO el 2026-11-03 (BIT-022). Visto leyendo el código al documentar la suspensión de cuenta (BIT-019) y **reproducido** ese mismo día con `RestOwnershipIntegrationTest`.
- **De qué trata:** `JwtAuthenticationFilter` acepta cualquier JWT válido y la configuración de seguridad solo exige "autenticado" fuera de las rutas públicas. Ningún controlador REST de company-management llama a `JwtAuthorizationService` ni usa `@PreAuthorize`, y los servicios de aplicación tampoco comprueban pertenencia (búsqueda de `UnauthorizedAccessException`, `canAccess`, `ownerUserId` y `membership` sin resultados). Las comprobaciones `canAccessAccount` y `canAccessCompany` solo se usan en las consultas GraphQL (`CompanyGraphQlController`). Los permisos del token se convierten en autoridades `PERM_…`, pero ninguna ruta REST las exige; los `x-required-permission` del contrato no se aplican. Ninguna prueba cubre un 403 por pertenecer a otra cuenta.
- **Cuándo se manifiesta:** **reproducido (BIT-022):** una persona autenticada con un JWT válido de una cuenta podía consultar o modificar por REST (`GET /accounts/{id}`, `POST /accounts/{id}/suspension`, `GET /accounts/{id}/companies`, `GET /companies/{id}`, crear y activar sucursales) recursos de otra cuenta si conoce su identificador público.
- **Cómo mitigarlo:** hasta corregirlo, no exponer el módulo a usuarios distintos del dueño de cada cuenta y tratar los identificadores públicos como sensibles.
- **Cómo se resolvió:** un interceptor comprueba la pertenencia en todo lo que cuelga de `/api/v1/accounts/{publicAccountId}` y `/api/v1/companies/{publicCompanyId}`: la cuenta debe ser la del token, y la empresa debe estar en el claim del token o ser de la cuenta del token. Si no, 403 `INSUFFICIENT_PERMISSIONS` sin modificar nada. Pruebas: `RestOwnershipIntegrationTest` (una por ruta, más el guardia de rutas y el login real). Lo que no cubre, la exigencia de permisos por ruta, queda en ERR-010.

### ERR-009 · GraphQL ejecutaba cualquier consulta aunque `persisted-only` estuviera activo, y la introspección estaba abierta

- **Estado:** RESUELTO el 2026-11-03 (BIT-020). Visto leyendo el código al responder una duda sobre contratos GraphQL fijos y reproducido ese mismo día con `PersistedQueryInterceptorTest` y con pruebas por HTTP.
- **De qué trata:** el `PersistedQueryInterceptor` dejaba pasar cualquier consulta si el encabezado `X-GraphQL-Operation-Hash` traía el SHA-256 de su propio texto; solo `allowed-operation-hashes` (una variable de entorno, vacía por defecto) restringía de verdad. Con los valores por defecto (`persisted-only=false`, lista vacía) pasaba todo, y con `persisted-only=true` sin lista no se negaba nada. Además la introspección estaba activa (`spring.graphql.schema.introspection.enabled` vale `true` por defecto en Spring Boot 3.3.4) y ninguna prueba tocaba `/graphql` por HTTP.
- **Cuándo se manifiesta:** cualquier petición autenticada a `/graphql/v1` con cualquier texto de consulta, con la configuración por defecto de inventario o de company-management; y con `persisted-only=true` sin lista, cualquier consulta acompañada del hash de sí misma. **Reproducido** en ambos módulos (ver BIT-020).
- **Cómo mitigarlo:** mientras no se corrigió, configurar `GRAPHQL_ALLOWED_OPERATION_HASHES` con los hashes de las consultas legítimas, y limitarse a los límites de profundidad y complejidad y al limitador de 60 peticiones por minuto.
- **Cómo se resolvió:** las operaciones permitidas viven como archivos del proyecto y todo lo demás se rechaza por defecto, con la introspección apagada. Pruebas: `PersistedOperationRegistryTest`, `PersistedQueryInterceptorTest`, `GraphQlClosedByDefaultIntegrationTest`, `GraphQlOpenModeIntegrationTest` y `GraphQlOperationsConsistencyTest` en cada módulo.

### ERR-010 · Los permisos del contrato no se exigen en ninguna ruta REST de company-management

- **Estado:** RESUELTO el 2026-11-03 (BIT-024). Visto leyendo el código al corregir ERR-008 (BIT-022) y **reproducido** ese mismo día con `PermissionEnforcementIntegrationTest` (BIT-023).
- **Cómo se resolvió:** `EffectivePermissions` calcula en cada petición lo que cada persona puede hacer en cada empresa (la dueña, `*`; un miembro, los permisos de sus roles en esa empresa), cada ruta declara su permiso con `@RequiresPermission` y `RestPermissionInterceptor` lo exige, el login emite esos permisos en el token, inventario interpreta los comodines y V022 siembra los permisos de inventario de los roles del sistema. Pruebas: `PermissionEnforcementIntegrationTest`, `RequiredPermissionsContractTest`, `JwtAuthorizationServiceTest`, `WildcardTokenIntegrationTest` y `PermissionsTest`. Lo que queda abierto del tema, la unión global de permisos en el token, es ERR-011.
- **Alcance ampliado (leído en el código al planear la corrección):** además de lo anterior, (1) ningún código crea membresías: hoy solo existen dueños, y el rol `ACCOUNT_OWNER` (`["*"]`) está sembrado pero no se asigna a nadie; (2) el token de un inicio de sesión real no trae ningún permiso `inventory.*`, así que no abre inventario por REST ni por GraphQL (las pruebas de inventario fabrican tokens con el permiso heredado `INVENTORY_WRITE`); (3) los cinco permisos fijos no incluyen `companies.read`, `branches.read` ni `accounts.companies.read`; (4) los roles sembrados traen comodines (`*`, `companies.*`) que se copian como texto y ningún módulo interpreta; (5) el claim `permissions` es global, la unión de todas las membresías, y no por empresa como pide `modelo-autorizacion-jcomercy.md`.
- **De qué trata:** `PermissionResolver.resolve` concede a todo usuario cinco permisos fijos (`accounts.read`, `companies.create`, `companies.activate`, `branches.create` y `branches.activate`), además de los de su rol, y ningún controlador ni interceptor exige las autoridades `PERM_…` que construye el filtro JWT. Los `x-required-permission` del contrato (por ejemplo `companies.create`) no se aplican, y permisos como `accounts.suspend` ni siquiera existen en el seed V009. Desde BIT-022 se comprueba la pertenencia a la cuenta o empresa, pero no el permiso: dentro de lo suyo, quien tenga un token válido puede hacer cualquier operación REST.
- **Cuándo se manifiesta:** **reproducido (BIT-023):** un miembro con el rol `STAFF` lee la empresa (200); uno con `BRANCH_MANAGER` crea una sucursal (201) sin tener `branches.create`; una membresía suspendida sigue funcionando con el mismo token; y el token de un inicio de sesión real no lleva `*` para el dueño ni permisos de inventario para nadie.
- **Cómo mitigarlo:** hasta que se exijan permisos, dar acceso por REST solo a dueños y personas de confianza.
- **Para resolverlo:** definir qué permiso exige cada ruta, sembrar los que falten, hacer que `PermissionResolver` conceda solo los del rol y exigirlos con una prueba por ruta. Es una orden de trabajo propia, porque toca el modelo de roles.

### ERR-011 · El token lleva juntos los permisos de todas las empresas de la persona

- **Estado:** RESUELTO el 2026-11-03 (BIT-026 a BIT-031). Visto al planear ERR-010 y **reproducido** el 2026-11-03 en el token (verificación temporal de BIT-024, que no se conserva como prueba).
- **De qué trata:** el claim `permissions` del token es la unión de lo que la persona puede hacer en cada una de sus empresas, y los demás módulos, como inventario, solo leen el token: `hasPermission` no distingue la empresa, y la empresa se comprueba aparte con `canAccessCompany`. Company-management no se ve afectado, porque decide en cada petición desde la base de datos.
- **Cuándo se manifiesta:** **reproducido en el token:** quien es dueña de su propia empresa y además miembro `STAFF` de otra recibe `permissions = [inventory.stock.read, operational_context.select, *]` con los ids de las dos empresas. **Inferido del código, no ejecutado contra inventario:** ese token da en inventario todos los permisos también en la empresa donde solo es `STAFF`. Hoy no es alcanzable por la API, porque ninguna ruta crea membresías; solo por inserción directa en la base.
- **Cómo mitigarlo:** no crear membresías, ni por SQL, para personas que sean dueñas de otra empresa, hasta resolverlo. Hasta entonces el riesgo se limita a los datos de inventario de la empresa ajena.
- **Para resolverlo:** que el token lleve los permisos por empresa y que inventario evalúe `hasPermission` con la empresa de la ruta; o que inventario los consulte a company-management. Debe resolverse antes de construir las rutas de membresías (`memberships.invite` y las demás). Toca el contrato del token entre módulos y unas 25 comprobaciones en inventario.
- **Cómo se resolvió:** de las dos vías que proponía «Para resolverlo» se tomó una tercera, más simple: el token nunca junta empresas, así inventario no necesita cambios. El login entrega un token de cuenta sin empresas ni permisos (BIT-026); entrar a una empresa entrega un token que nombra solo esa empresa, con los permisos que la persona tiene en ella (BIT-027); cada ruta exige su clase de token, de modo que uno robado no administra la cuenta ni lista las otras empresas (BIT-028); y cada persona puede proteger su acceso a una empresa con una contraseña propia (BIT-029). El contrato y la documentación se pusieron al día en BIT-030, y el recorrido real contra inventario se verificó en BIT-031 (`e2e/token-por-empresa`). El reproductor permanente en las pruebas de Maven es `CompanyAccessIntegrationTest#enteringAsAMemberNeverMixesTheOtherCompany`: quien es dueña de una empresa y personal de otra recibe en la segunda solo los permisos de su rol, nunca `*` ni la otra empresa.
- **Lo que no cubre:** (1) **Un token de empresa sigue vigente hasta que expire** (una hora) aunque la persona deje de pertenecer a la empresa: company-management lo rechaza en la siguiente petición, pero inventario solo lee el token. Está verificado de punta a punta en BIT-031. (2) Siguen existiendo en `JwtTokenService` las sobrecargas `issue(...)`, que pueden fabricar un token con varias empresas; ninguna ruta las usa, solo tres pruebas. (3) La prueba de punta a punta de BIT-031 es un script manual: no corre con `mvn test` ni en el CI, así que un cambio que rompa el acuerdo de claims entre los dos módulos solo se detecta si alguien la ejecuta.

### ERR-012 · El repositorio git quedó con archivos de objeto vacíos y la rama apuntando a un commit ilegible

- **Estado:** RESUELTO el 2026-11-03. Visto al retomar el trabajo después de cerrar BIT-027. No tiene entrada BIT: no cambió código ni contratos.
- **De qué trata:** 32 archivos de objeto sueltos en `.git/objects` medían 0 bytes, todos con la misma hora (14:42 del 2026-11-03, la del cierre de BIT-027). La rama `feat/token-por-empresa` apuntaba a uno de ellos (`5f1e5b3…`), el índice tenía preparados 8 archivos de BIT-027 cuya copia en `.git` estaba vacía (`git fsck`: «invalid sha1 pointer in cache-tree»), y `git status` y `git log` fallaban con «bad object HEAD». El reflog de `HEAD` no registra ese commit: su última entrada es el de BIT-026 (`fa8c434`).
- **Cuándo se manifiesta:** cualquier comando de git que lea `HEAD`. **Causa no determinada.** Había espacio en disco (144 GB libres) y solo se afectó lo escrito en ese minuto: los objetos de `fa8c434` y los 3189 que alcanza estaban sanos. La rama no estaba en `origin`, así que no había copia remota del commit perdido.
- **Cómo mitigarlo:** si reaparece, no borrar `.git` ni volver a clonar. Primero copiar `.git`, listar los objetos vacíos con `find .git/objects -type f -size 0` y comprobar que el árbol de trabajo está completo; mientras tanto no hacer commit.
- **Cómo se resolvió:** con una copia previa de `.git` (7,8 MB), (1) la rama volvió a `fa8c434` con `git update-ref`, (2) se borraron los 32 archivos vacíos (lista guardada antes), (3) se rehízo el índice desde `HEAD` con `git reset -q` y se volvieron a preparar desde el árbol de trabajo los 9 caminos de BIT-027 (8 archivos y el borrado de `PermissionResolver`); los hashes de los archivos no cambiaron. `git fsck --full` terminó sin errores y `git status` volvió a funcionar.
  - **GREEN tras la reparación:** `mvn -B -ntp test` en la raíz → `BUILD SUCCESS`, **216 pruebas** (13 + 8 + 8 + 85 + 27 + 75; +10 respecto a BIT-024: 1 de BIT-026 y 9 de BIT-027), con `CompanyAccessIntegrationTest` 9 de 9.
- **Lo que no se verificó:** la causa; el contenido exacto del commit perdido, que se vuelve a crear con otro hash; y que las 7 mutaciones de BIT-027 se repitan, porque no se volvieron a ejecutar.

### ERR-013 · Las aplicaciones no arrancan sobre PostgreSQL: falta el módulo de Flyway para esa base de datos

- **Estado:** RESUELTO el 2026-11-03 (BIT-033). Visto con la prueba de humo del perfil `postgres`.
- **De qué trata:** desde Flyway 10 el soporte de cada base de datos va en un módulo aparte. Spring Boot 3.3.4 trae Flyway 10.10.0, y los `pom.xml` de `company-management-infra` e `inventory-infra` solo declaraban `flyway-core` y el driver `postgresql`. Con H2, que viene en `flyway-core`, todo funcionaba; con PostgreSQL, Flyway rechaza la base de datos.
- **Cuándo se manifiesta:** al arrancar cualquiera de las dos aplicaciones contra un PostgreSQL: `FlywayException: Unsupported Database: PostgreSQL 16.15` en el bean `flywayInitializer`, y el contexto de Spring no levanta. Nunca se había visto porque todas las pruebas y los arranques usaban H2.
- **Cómo mitigarlo:** mientras no esté corregido, usar H2. Con la corrección no hace falta.
- **Cómo se resolvió:** se agregó `org.flywaydb:flyway-database-postgresql` (versión gestionada por Spring Boot, 10.10.0) a los dos `pom.xml`. RED y GREEN en BIT-033: las pruebas de humo pasan de fallar con esa excepción a pasar con `-Ppostgres`.
- **Lo que no cubre:** solo se probó el arranque y la aplicación de las migraciones. Que el resto del comportamiento sea el mismo en PostgreSQL se verifica en las fases siguientes.

### ERR-014 · `InventoryMigrationTest` solo valía en H2

- **Estado:** RESUELTO el 2026-11-03 (BIT-034). Visto al correr la suite completa en PostgreSQL (fase P2).
- **De qué trata:** la prueba cuenta las tablas del esquema de inventario consultando `information_schema` con `'INVENTORY'` y nombres de tabla en mayúsculas. H2 guarda los nombres sin comillas en mayúsculas; PostgreSQL, en minúsculas. No es un defecto de la aplicación.
- **Cuándo se manifiesta:** al correr con `-Ppostgres`: `expected: 13 but was: 0`.
- **Cómo mitigarlo:** mientras no estaba resuelto, ignorar esa falla al correr con el perfil `postgres`; la suite normal con H2 no se veía afectada.
- **Cómo se resolvió:** las consultas comparan en minúsculas y excluyen `flyway_schema_history`. Verificado con la prueba sola y con la suite completa en las dos bases (BIT-034).
- **Lección:** al volver portable una prueba, correrla en las dos bases antes de darla por buena. El primer intento (solo `lower()`) daba 14 en ambas, y se vio porque la suite completa se corrió en H2 y en PostgreSQL.

### ERR-015 · Company-management se queda sin conexiones con 10 peticiones simultáneas

- **Estado:** RESUELTO el 2026-11-03 (BIT-035). Visto con la prueba de concurrencia de contraseñas de empresa (fase P3).
- **De qué trata:** company-management dejaba `spring.jpa.open-in-view` en su valor por defecto (activo; Spring lo avisa en el arranque) y usa JPA y `JdbcTemplate` en la misma petición (`EffectivePermissions`, `CompanyAccessPasswords`, `CompanyAccessService`). Con `open-in-view`, la primera consulta JPA de una petición retiene una conexión hasta que termina; cada consulta con `JdbcTemplate` pide otra al mismo pool de 10. Cuando hay tantas peticiones simultáneas como conexiones, todas retienen la primera y esperan la segunda, que nadie libera. Inventario ya tenía `open-in-view: false`. Esa es la explicación que encaja con la configuración y con el registro; el arreglo la confirma, porque los 500 desaparecen.
- **Cuándo se manifiesta:** con 10 o más peticiones simultáneas que usen las dos vías. Reproducido con 20 entradas a una empresa a la vez: las 20 respondieron 500 tras esperar 30 s, con `HikariPool-1 - Connection is not available, request timed out after 30000ms (total=10, active=10, idle=0, waiting=18)`, en H2 y en PostgreSQL.
- **Cómo mitigarlo:** mientras no estaba resuelto, evitar ráfagas de peticiones a company-management. No se comprobó cuánto tarda el servicio en recuperarse.
- **Cómo se resolvió:** `spring.jpa.open-in-view: false` en el `application.yml` de company-management. Con eso, la clase de pruebas de concurrencia termina en 13 s (antes 40 s) sin ningún 500, y la suite completa (118 pruebas del módulo) pasa en las dos bases sin `LazyInitializationException`.
- **Lo que no cubre:** se reprodujo solo en la ruta de entrar a una empresa; no se midió otra ruta ni hay prueba de carga. El pool sigue siendo el de 10 conexiones por defecto.

### ERR-016 · Una ráfaga de intentos de contraseña de empresa verifica muchas más de cinco contraseñas

- **Estado:** RESUELTO el 2026-11-03 (BIT-035). Hipótesis propia sobre el código de BIT-029, confirmada con una prueba (fase P3).
- **De qué trata:** `CompanyAccessPasswords` comprobaba el bloqueo al empezar, verificaba la contraseña con bcrypt y solo después anotaba el fallo. Con muchas peticiones a la vez, todas pasaban la comprobación del bloqueo antes de que ninguna anotara su fallo, así que el límite de cinco intentos no frenaba una ráfaga.
- **Cuándo se manifiesta:** con peticiones simultáneas al entrar a una empresa con contraseña (también al cambiarla y al quitarla, que comparten el contador). Reproducido con 20 intentos a la vez: **se verificaron 20 contraseñas**, el límite es 5. Por lo que muestra el código, una contraseña correcta entre ellas habría entrado aun con el bloqueo ya puesto; eso no se probó.
- **Cómo mitigarlo:** mientras no estaba resuelto, el límite valía solo para intentos en serie.
- **Cómo se resolvió:** `claimAttempt` reserva el intento **antes** de verificar, con una sola sentencia que sube el contador y, si era el último, deja el bloqueo puesto en el mismo instante, y solo actúa si el acceso no está bloqueado. Después de verificar, un acierto lo pone a cero y un fallo solo lee en qué quedó el contador. Verificado con `CompanyAccessConcurrencyIntegrationTest` y con las 16 pruebas secuenciales, en las dos bases (BIT-035).
- **Lo que no cubre:** quien manda la ráfaga puede gastar los cinco intentos y dejar bloqueado el acceso del dueño; es el bloqueo como arma que el plan ya aceptó. Una contraseña correcta que llegue entre los cinco primeros intentos sigue entrando. El arreglo no se sometió a una mutación propia: su RED fue el código anterior (20 contra 5).

### ERR-017 · Varias primeras entradas simultáneas de un producto crean un saldo cada una

- **Estado:** RESUELTO el 2026-11-03 (BIT-035). Visto con la prueba de concurrencia de stock (fase P3).
- **De qué trata:** `StockApplicationService` busca el saldo con bloqueo y, si no existe, lo crea. Si no existe todavía, no hay fila que bloquear, así que dos entradas a la vez lo crean las dos. La restricción única `uk_stock_identity` no las frena: `lot_id` y `serial_number` son nulos en los productos sin lote ni serie, y en SQL los nulos nunca chocan entre sí. Las consecuencias son dos: el stock queda repartido en varios saldos y toda operación posterior sobre ese producto y lugar falla.
- **Cuándo se manifiesta:** al recibir a la vez, por primera vez, un producto sin lote ni serie en un mismo lugar. Reproducido con 8 entradas simultáneas: **8 saldos** y las 8 respondieron 201. Una entrada posterior respondió **500** con `NonUniqueResultException: Query did not return a unique result: 8 results were returned` (visto en H2). Por el código, lo mismo ocurriría con salidas y ajustes, que usan la misma búsqueda; no se probó.
- **Cómo mitigarlo:** mientras no estaba resuelto, no recibir a la vez el primer lote de un producto en un lugar. Con saldos ya duplicados, hay que unirlos a mano en la base.
- **Cómo se resolvió:** el movimiento bloquea primero la fila de la ubicación (`WarehouseLocationRepositoryPort.findByIdForUpdate`) y después busca o crea el saldo, de modo que dos movimientos en un mismo lugar van en fila. Verificado con `StockConcurrencyIntegrationTest` en las dos bases, y con mutaciones: sin ese bloqueo, la prueba de primera entrada vuelve a fallar (BIT-035).
- **Lo que no cubre (cerrado después, en BIT-045, con la V011 de inventario):** el bloqueo está en el código y no en la base de datos: la restricción sigue sin proteger por sí sola. Cerrarlo pide una migración (`UNIQUE NULLS NOT DISTINCT`, PostgreSQL 15 o superior) y revisar si ya hay saldos duplicados. Se hizo mientras no hay datos de clientes. Pone en fila los movimientos de una misma ubicación; no se midió el costo.

### ERR-018 · Los seriales de una empresa nueva, pedidos a la vez, fallan con 500 salvo una petición

- **Estado:** RESUELTO el 2026-11-03 (BIT-035). Visto con la prueba de concurrencia de stock (fase P3).
- **De qué trata:** `SerialNumberGeneratorAdapter` creaba la secuencia de seriales de la empresa con un `INSERT` y atrapaba el choque de clave para leer la fila que había creado la otra petición. En H2 el choque es inmediato y la otra transacción todavía no confirmó, así que la lectura no ve la fila y se relanza la excepción original. En PostgreSQL se esperaba que además el choque abortara la transacción; esa causa **no se inspeccionó**, solo se vieron los 500.
- **Cuándo se manifiesta:** al recibir a la vez, por primera vez, productos con serie de una empresa que aún no tiene secuencia. Reproducido con 6 entradas simultáneas: `[201, 500, 500, 500, 500, 500]` con una violación de clave primaria en `inventory_serial_sequence`, en H2 y en PostgreSQL. Ninguna prueba anterior usaba productos con serie.
- **Cómo mitigarlo:** mientras no estaba resuelto, generar un primer serial de la empresa antes de recibir en paralelo.
- **Cómo se resolvió:** la secuencia se crea con una inserción que tolera el conflicto: `ON CONFLICT (company_id) DO NOTHING` en PostgreSQL, que espera a que la otra confirme y sigue sin error, y `MERGE … WHEN NOT MATCHED` en H2, que no entiende `ON CONFLICT`. Verificado en las dos bases, y con una mutación en PostgreSQL: sin `ON CONFLICT` caen las dos pruebas de seriales (BIT-035).
- **Lo que no cubre:** H2 no tiene inserción-si-no-existe atómica. Con peticiones que creen la secuencia a la vez **desde lugares distintos**, H2 sigue fallando; por eso esa variante de la prueba corre solo con `-Ppostgres` y se omite en H2 con el motivo escrito. En un mismo lugar el bloqueo de la ubicación pone las peticiones en fila y H2 pasa.

### ERR-019 · El despachador del Outbox espera al broker dentro de una sola transacción

- **Estado:** RESUELTO el 2026-11-05 (BIT-039). Era una hipótesis de BIT-031 y de la fase R1; la prueba de R3 la confirmó.
- **De qué trata:** `publishPending`, en company-management y en inventario, llevaba `@Transactional` y esperaba hasta 5 s la confirmación de cada evento, hasta 50 por ciclo. Todo el ciclo era una sola transacción: retenía una conexión de la base de datos durante las esperas, y los eventos ya confirmados por el broker no quedaban marcados como publicados hasta el final. Si el proceso caía a mitad de un ciclo, se volvían a publicar.
- **Cuándo se manifiesta:** cuando el broker tarda o no confirma. Reproducido sin broker real, con un `RabbitTemplate` falso que deja esperar a un evento: mientras esperaba, había 1 conexión retenida y los dos eventos ya confirmados seguían `PENDING` en la base de datos, en los dos módulos.
- **Cómo mitigarlo:** mientras no estaba resuelto, no había forma de acortarlo desde fuera; solo evitar que el broker quedara lento.
- **Cómo se resolvió:** se quitó `@Transactional` de los dos despachadores; cada `repository.save` confirma por su cuenta. Verificado con `OutboxDispatcherConnectionIntegrationTest` e `InventoryOutboxDispatcherConnectionIntegrationTest`, y con las pruebas del Outbox que ya existían.
- **Lo que no cubre:** la **duración** del ciclo, que sigue siendo larga con un broker colgado (ERR-021). Quitar la transacción evita retener la conexión, no acorta la espera.

### ERR-020 · El error guardado de un evento que el broker no confirma es nulo

- **Estado:** RESUELTO el 2026-11-05 (BIT-039). Visto con la prueba de broker colgado de R3.
- **De qué trata:** al fallar un evento se guardaba `ex.getMessage()`. Una espera de confirmación agotada (`TimeoutException`) no trae mensaje, así que el evento quedaba `PENDING` con el error en `null`: nadie podía saber por qué estaba atascado. Otros fallos guardaban solo `java.io.IOException`.
- **Cuándo se manifiesta:** cuando el broker no confirma a tiempo. Reproducido en los dos módulos: `Expecting not blank but was: null`.
- **Cómo mitigarlo:** mientras no estaba resuelto, mirar el registro de la aplicación, que sí tenía la traza completa.
- **Cómo se resolvió:** `describe(ex)` guarda «El broker no confirmó el evento en 5 segundos.» para la espera agotada y el nombre de la clase de la excepción cuando no hay mensaje. Verificado en los dos módulos con una prueba sin Docker.
- **Lo que no cubre:** otros fallos siguen guardando el mensaje que traiga la excepción; el de un cierre de conexión es solo `java.io.IOException`.

### ERR-021 · Con un broker colgado, un ciclo del despachador se bloquea minutos y el evento puede publicarse dos veces

- **Estado:** RESUELTO el 2026-11-06 (BIT-043), salvo los duplicados, que son inherentes a la garantía «al menos una vez». Medido en la fase R3 (BIT-039), en los dos módulos.
- **De qué trata:** si el broker no responde pero la conexión sigue abierta, el primer evento espera los 5 s de la confirmación y falla; la publicación siguiente se queda bloqueada hasta que el cliente da la conexión por muerta (unos 130 s, medidos con dos eventos). Como el ciclo procesa hasta 50 eventos en serie, **ningún evento sale mientras tanto**, aunque el broker se recupere a mitad. Además, un evento cuyo envío sí llegó al broker pero no se confirmó a tiempo se reintenta y **queda duplicado**: se vio dos veces en la cola.
- **Cuándo se manifiesta:** con un broker colgado, no caído: proceso congelado, red cortada sin cierre de conexión o sobrecarga. Reproducido con `docker pause`: dos eventos, 134 a 135 s, uno de ellos duplicado.
- **Cómo mitigarlo:** vigilar los eventos `PENDING` con reintentos; los consumidores, que hoy no existen, tendrán que descartar mensajes repetidos por su identificador (`messageId`).
- **Para resolverlo (decisión):** (B) cortar el ciclo en el primer fallo de confirmación o de conexión; cambia la semántica, porque los eventos siguientes no cuentan un intento ese ciclo, y la prueba de caída de R2 supone que un ciclo marca todos como fallados. (C) acortar los tiempos del cliente: `spring.rabbitmq.connection-timeout`, `requested-heartbeat` y los tiempos de canal, con el costo de más reconexiones. (D) las dos. Los duplicados no desaparecen con ninguna: son la garantía «al menos una vez».
- **Cómo se resolvió:** el ciclo se corta en el primer fallo del broker (caído, sin confirmar o conexión rota) y el cliente da por muerta una conexión colgada en segundos (`connection-timeout`, `requested-heartbeat` y `channel-rpc-timeout`). Verificado con las pruebas de fallos de cada módulo, las de broker real (R2 y R3, ahora con dos eventos y un ciclo acotado a 30 s) y mutaciones.
- **Lo que no cubre:** los duplicados (siguen siendo «al menos una vez»), el efecto individual de cada tiempo del cliente, un broker congelado antes de abrir la conexión y un ciclo de 50 eventos.

### ERR-022 · Inventario reintenta siempre los 50 eventos pendientes más antiguos: si fallan, los nuevos no se intentan

- **Estado:** RESUELTO el 2026-11-06 (BIT-043). Visto en la fase R3 (BIT-039).
- **De qué trata:** `InventoryOutboxDispatcher` toma `findTop50ByStatusOrderByCreatedAtAsc("PENDING")` y `markFailed` no programa ninguna espera, así que cada ciclo reintenta los mismos 50 más antiguos. Si esos 50 fallan siempre, los eventos más nuevos nunca llegan a intentarse. Company-management no tiene el problema porque espera 5 s por intento (hasta 300 s) antes de reintentar.
- **Cuándo se manifiesta:** visto en una corrida completa de pruebas con la base compartida: la prueba de caída de R2 de inventario dejó sus eventos con 0 intentos tras un despacho, y en ese mismo ciclo fallaban eventos de almacenes de otras clases. No se contó el total de pendientes, pero es la explicación que encaja. En producción ocurriría si hay 50 o más eventos que fallan por una causa que no sea el broker.
- **Cómo mitigarlo:** vigilar los eventos con `retry_count` alto y retirarlos a mano de la cola.
- **Para resolverlo (decisión):** ordenar por reintentos y luego por antigüedad, que no necesita migración pero altera el orden de publicación; o agregar `next_retry_at` con espera creciente, como company-management, que sí necesita una migración de `inventory.outbox_event`.
- **Mientras tanto:** la prueba de R2 de inventario parte de una tabla vacía para no depender de esto.
- **Cómo se resolvió:** columna `next_retry_at` (V009) con la misma espera que company-management, y una consulta de eventos listos que no cuenta los que esperan. Verificado con una prueba de 51 eventos (los 50 más antiguos rechazados no tapan al 51.º) y una mutación sin espera.
- **Lo que no cubre:** un evento que siempre falla sigue reintentándose cada vez más espaciado (hasta 300 s) sin límite de intentos ni cola de eventos muertos.

### ERR-023 · Company-management publicaba solo el `data` de cada evento, no el sobre que exige el AsyncAPI

- **Estado:** RESUELTO el 2026-11-05 (BIT-040). Visto con la prueba de contrato de R4.
- **De qué trata:** el AsyncAPI declara que el cuerpo de cada mensaje es un `EventEnvelope` con 11 campos obligatorios (`eventId`, `eventType`, `schemaVersion`, `aggregateVersion`, `sequence`, `occurredAt`, `producerModule`, `correlationId`, `accountId`, `companyId` y `data`) y `application/json`. El Outbox guardaba esos campos en columnas, pero el despachador publicaba solo el `payload_json`, que es únicamente el `data`, y lo marcaba como texto. Algunos campos viajaban como cabeceras AMQP (`eventType`, `schemaVersion`, `accountId`, `companyId`, `branchId`) y el `eventId` como `messageId`; `occurredAt`, `correlationId`, `aggregateVersion`, `sequence`, `producerModule`, `causationId` y `actorUserId` **no se publicaban**.
- **Cuándo se manifiesta:** en todo evento de company-management. Reproducido con los seis tipos que el módulo emite: 98 fallas de contrato en siete eventos.
- **Cómo mitigarlo:** mientras no estaba resuelto, quien quisiera consumir los eventos tenía que leer las cabeceras y no el cuerpo, y no podía conocer la fecha ni la correlación. No había consumidores.
- **Cómo se resolvió:** `OutboxDispatcher.envelopeOf` arma el sobre con las columnas de la fila y el payload como `data`, y fija `application/json`. Verificado con `OutboxEventsContractIntegrationTest` y con la prueba con broker real de R1.
- **Lo que no cubre:** que los **valores** del sobre signifiquen lo que el contrato dice (ERR-024) y que el `data` use los nombres del contrato (ERR-025).

### ERR-024 · Valores del sobre que no significan lo que el contrato dice

- **Estado:** RESUELTO el 2026-11-06 (BIT-042). Visto al preparar la prueba de R4, por lectura del código.
- **De qué trata:** tres cosas. (1) Los eventos de sucursal salen con `accountId` vacío (`""`), y los de cuenta con `companyId` vacío; el contrato marca los dos como obligatorios. En una cuenta recién creada la empresa aún no existe, así que ahí quien debería cambiar es el contrato, que tendría que admitir `companyId` nulo; en las sucursales, en cambio, el `accountId` se podría resolver desde la empresa. (2) `sequence` vale siempre `1` en los eventos de creación y `2` en los de activación o suspensión: es una constante, no una secuencia. El contrato no define qué debe contar. (3) `aggregateVersion` sí es la versión real de la entidad.
- **Cuándo se manifiesta:** en todos los eventos `branch.*`, `account.*` y, para `sequence`, en los seis tipos. La prueba de contrato no lo ve porque exige que el campo esté presente, no que tenga contenido.
- **Cómo mitigarlo:** un consumidor no debe fiarse de `accountId` ni de `companyId` vacíos, ni de `sequence`.
- **Para resolverlo (decisión):** hacer opcional `companyId` en los eventos de cuenta, resolver el `accountId` de las sucursales, y definir `sequence` (por ejemplo, por agregado) o dejar de publicarlo.
- **Cómo se resolvió:** `companyId` nulo y declarado `nullable` en los eventos de cuenta (migración V025), `accountId` de las sucursales tomado de su empresa, y `sequence` tomado de una secuencia de la base de datos con su significado documentado en el AsyncAPI. Verificado con `OutboxEventsContractIntegrationTest` reforzada y cuatro mutaciones.
- **Lo que no cubre:** `sequence` no garantiza el orden de confirmación entre transacciones concurrentes ni está libre de huecos; no se publica un `sequence` por agregado.

### ERR-025 · El `data` de tres eventos no usa los nombres que declara el contrato

- **Estado:** RESUELTO el 2026-11-06 (BIT-042). Visto al preparar la prueba de R4.
- **De qué trata:** `account.created` envía `ownerPersonId` y el contrato declara `ownerUserId`; `company.created` envía `rfc` y el contrato declara `taxId`; `branch.created` no envía `isHeadOffice` y sí `type`, `domicilio` y `phoneNumber`, que el contrato no declara. Ninguna de esas propiedades es obligatoria en el contrato, y los datos extra están permitidos, por eso la prueba de R4 no lo exige.
- **Cuándo se manifiesta:** en esos tres eventos. Un consumidor hecho a partir del AsyncAPI no encontraría `ownerUserId`, `taxId` ni `isHeadOffice`.
- **Cómo mitigarlo:** documentar los nombres reales; por ahora no hay consumidores.
- **Para resolverlo (decisión):** cambiar el contrato o el código. `rfc` es un dato fiscal de México y `taxId` es genérico; `ownerPersonId` es el id de la persona dueña y no el de un usuario.
- **Cómo se resolvió:** el contrato adopta `ownerPersonId` y `rfc` (el nombre que usa la API REST) y declara `type` y `reason`; el código publica `isHeadOffice` y deja de publicar `domicilio` y `phoneNumber`. Verificado con la prueba de contrato, que ahora exige que todo campo del `data` esté declarado.
- **Lo que no cubre:** la prueba solo contrasta los seis tipos de evento que el módulo emite.

### ERR-026 · Inventario publica sin AsyncAPI, con un sobre distinto al de company-management y con eventos que no llegan a su cola

- **Estado:** RESUELTO el 2026-11-06 (BIT-041 el punto 3; BIT-044 los puntos 1 y 2). Visto en la fase R4, por lectura del código. El punto 3 se midió con un broker real: los eventos de almacén ahora son `inventory.warehouse.*` y llegan a la cola.
- **De qué trata:** (1) No existe un AsyncAPI de inventario. (2) Inventario publica un sobre propio (`eventId`, `eventType`, `schemaVersion`, `occurredAt`, `correlationId`, `companyId`, `branchId`, `actorUserId` y `data`) que no es el de company-management: le faltan `accountId`, `aggregateVersion`, `sequence` y `producerModule`. Los dos módulos publican en el mismo exchange, así que un consumidor tendría que entender dos formas. Además, el despachador de inventario no fija el tipo de contenido. (3) Los eventos `warehouse.created` y `warehouse.activated` se publican con una clave que no coincide con el patrón de la cola de inventario (`inventory.#`), de modo que no llegarían a ella. Esto último no se probó con el broker, y hoy no hay consumidores.
- **Cuándo se manifiesta:** al conectar a un consumidor, no antes.
- **Cómo mitigarlo:** por ahora, no consumir eventos de inventario sin revisar su forma real.
- **Para resolverlo (decisión):** escribir el AsyncAPI de inventario, acordar un sobre común (por ejemplo, en `jcomercy-core`) y renombrar los eventos de almacén con el prefijo `inventory.`, o ampliar el patrón de la cola.
- **Cómo se resolvió:** `asyncapi-inventory-v1.yaml` con su prueba de contrato; `EventEnvelope` en `jcomercy-core` usado por los dos despachadores, con `application/json`; eventos de almacén renombrados a `inventory.warehouse.*`. Verificado con la prueba de contrato de inventario, la de enrutamiento con broker real y mutaciones.
- **Lo que no cubre:** inventario publica `accountId`, `aggregateVersion` y `causationId` como nulos hasta que tenga de dónde tomarlos; la prueba de contrato no genera `inventory.stock.movement`.

### ERR-027 · La cola de company-management, unida con `#`, recibía también los eventos de inventario

- **Estado:** RESUELTO el 2026-11-06 (BIT-041). Era una hipótesis de BIT-038 y R1; la prueba con broker real la confirmó.
- **De qué trata:** los dos módulos publican en el exchange compartido `jcomercy.events`. La cola `jcomercy.events.pending` de company-management se unía con `#`, que recibe todas las claves, así que acumulaba también `inventory.*` y `warehouse.*`.
- **Cuándo se manifiesta:** con las dos aplicaciones sobre el mismo broker. Medido: `inventory.stock.issued` e `inventory.warehouse.created` llegaron a esa cola.
- **Cómo mitigarlo:** mientras no se resolvió, la cola no tenía consumidor, así que solo crecía; bastaba purgarla.
- **Cómo se resolvió:** enlaces por familia de eventos de company-management, configurables, y limpieza del enlace `#` heredado en cada conexión. Verificado con `EventRoutingRabbitMqIntegrationTest` y `EventBindingsContractIntegrationTest`.
- **Lo que no cubre:** los mensajes de inventario que ya estuvieran en la cola de un broker existente no se purgan.

### ERR-028 · La primera ejecución del despachador programado resucita filas del Outbox que una prueba acaba de borrar

- **Estado:** RESUELTO el 2026-11-06 (BIT-043). Visto al correr la suite completa con la prueba nueva de fallos del despachador.
- **De qué trata:** `@Scheduled` ejecuta el despachador de cada contexto de Spring una vez al arrancar, en otro hilo, aunque el intervalo se haya diferido una hora. Con la base de pruebas compartida, ese primer ciclo leía eventos viejos y, cuando una prueba los borraba, los guardaba de vuelta (un `save` de una entidad con identificador existente vuelve a insertar la fila). La prueba veía eventos que no había creado.
- **Cuándo se manifiesta:** al arrancar el contexto de una clase de prueba que borra la tabla del Outbox, mientras queden eventos de otras clases. Solo en la suite completa (`Expected size: 3 but was: 9`); sola, la clase pasaba.
- **Cómo mitigarlo:** correr la clase aislada.
- **Cómo se resolvió:** el despachador de company-management lee `outbox.publisher.initial-delay-ms` (0 por defecto, igual que antes) y el `application.properties` de pruebas lo pone en una hora. Dos corridas completas seguidas pasaron; dos pasadas no demuestran que no vuelva a aparecer.
- **Lo que no cubre:** el despachador de inventario ya está apagado en las pruebas (`outbox.publisher.enabled=false`), así que no tiene el problema.

### ERR-029 · La recuperación de contraseña genera su código pero no lo entrega por ningún medio

- **Estado:** RESUELTO el 2026-11-07 (BIT-053). Visto al leer `AuthController` para el plan de BIT-049.
- **De qué trata:** `POST /api/v1/auth/password-recovery` crea un código aleatorio, guarda solo su huella y responde 202; el código original no se devuelve, no se envía y no se escribe en ningún registro. El módulo no tiene ningún envío de correo. Quien pide recuperar su contraseña nunca recibe el código que necesita para confirmarla.
- **Cuándo se manifiesta:** siempre que una persona real intenta recuperar su contraseña. Las pruebas no lo ven porque pueden leer la huella de la base.
- **Cómo mitigarlo:** mientras no se resuelva, un cambio de contraseña solo puede hacerse con acceso directo a la base de datos.
- **Sin verificar:** se concluyó leyendo el código y buscando clases de correo; no se probó con un cliente real.
- **Cómo se resolvió:** BIT-053 introduce `MailPort` y la recuperación manda el código en un correo con un enlace de un solo uso. Las pruebas leen el correo, usan el enlace para cambiar la contraseña, entran con la nueva y comprueban que el enlace no sirve dos veces.
- **Lo que no cubre:** el envío real por SMTP no se probó contra un servidor de correo (ver BIT-053).

### ERR-030 · Con PostgreSQL real, la suite de company-management se queda sin conexiones

- **Estado:** RESUELTO el 2026-11-07 (BIT-057). Visto al correr `mvn -B -ntp -Ppostgres,rabbitmq test` como cierre de BIT-049 (M8).
- **De qué trata:** el contenedor de PostgreSQL de las pruebas usa el máximo por defecto, 100 conexiones, y cada contexto de Spring que el caché de pruebas conserva (hasta 32) guarda su propio pool de 10. Las pruebas de M1 a M7 añadieron clases con configuración propia (correo caído, límite de reenvío), cada una con su contexto, y la suma pasó de 100: `PSQLException: FATAL: sorry, too many clients already`. Fallaron 7 pruebas de tres clases que arrancan su contexto tarde (`OutboxDispatcherConnectionIntegrationTest`, `OutboxRabbitMqIntegrationTest` y `GraphQlOpenModeIntegrationTest`), por error al crear el contexto y no por una aserción. La suite normal, con H2, pasaba entera, así que solo lo habría descubierto el job `postgres` del CI.
- **Cuándo se manifiesta:** solo con `-Ppostgres`, y solo cuando el módulo tiene tantos contextos distintos que sus pools juntos pasan de 100 conexiones.
- **Cómo mitigarlo:** correr las clases afectadas por separado.
- **Cómo se resolvió:** `PostgresTestDatabase` arranca el contenedor con `max_connections=500` (y repite `fsync=off`, porque el comando se reemplaza completo). No se redujo el tamaño de los pools porque varias pruebas de concurrencia dependen de tener conexiones disponibles. La suite completa con `-Ppostgres,rabbitmq` pasó después: 358 de 358.
- **Lo que no cubre:** el límite sigue existiendo, solo está más lejos: 500 conexiones alcanzan para los 32 contextos que el caché conserva con pools de 10. Si el módulo crece mucho más, o se sube el tamaño del caché, habrá que revisarlo.

### ERR-050 · La entidad de empresa declara `logo_url` como no nulo, pero la columna de la migración V015 admite nulos

- **Estado:** ABIERTO. Visto al hacer BIT-090. Sin consecuencias hoy; se deja anotado, no se cambió el esquema ni la entidad.
- **De qué trata:** `CompanyJpaEntity.logoUrl` lleva `@Column(nullable = false, length = 500)`, pero `V015__company_management_expand_company_data.sql` agrega `logo_url VARCHAR(500)` sin `NOT NULL` (y dice dejar las columnas anulables para migrar datos existentes). El dominio nunca entrega nulo (`Company.optional` lo vuelve `""`), así que lo que se guarda por la API es cadena vacía.
- **Cuándo se manifiesta:** solo si una fila queda con `logo_url` nulo (empresas anteriores a V015 o SQL directo). Medido: esa fila se lee y se lista bien, con `logoUrl` vacío, porque el dominio la normaliza al leerla. **No se probó** qué hace Hibernate si se intenta persistir una entidad con `logoUrl` nulo directamente, saltándose el dominio.
- **Cómo mitigarlo:** nada que hacer mientras todo pase por el dominio. Si se necesita, `UPDATE company_management.company SET logo_url='' WHERE logo_url IS NULL`.
- **Para resolverlo (decisión):** rellenar los nulos y poner `NOT NULL DEFAULT ''` en una migración nueva, o quitar `nullable = false` de la entidad. Ninguno es imprescindible para BIT-090.

### ERR-060 · Una ruta directa se perdía antes de revisar los permisos al entrar a una empresa

- **Estado:** RESUELTO (BIT-100).
- **De qué trata:** el flujo de acceso mandaba a Inicio si la app arrancaba en una ruta como `/almacenes`, por lo que el destino solicitado no llegaba a la validación de permisos.
- **Cuándo se manifiesta:** al abrir una ruta interna sin sesión, entrar a la empresa y no tener el permiso de esa pantalla.
- **Cómo mitigarlo:** mientras estaba abierto, navegar manualmente a la dirección después de entrar.
- **Cómo se resolvió:** se conserva la ruta desde la carga inicial y se revisa con `allowedRoute` cuando el token de empresa está disponible; se agregó una prueba integrada que verifica el mensaje de acceso denegado.

### ERR-061 · El puerto 5173 ya está ocupado y no se pudo iniciar otra vista local

- **Estado:** RESUELTO (BIT-107). Es una condición de esta máquina durante la revisión, no un fallo de compilación.
- **De qué trata:** `docker-node.sh` no pudo publicar otra instancia de Vite en `127.0.0.1:5173` porque ya había un proceso usando el puerto.
- **Cuándo se manifiesta:** al intentar abrir un servidor local adicional del frontend en el puerto predeterminado.
- **Cómo mitigarlo:** usar un puerto alternativo y publicarlo desde Docker.
- **Cómo resolverlo:** identificar y coordinar con quien inició la instancia actual antes de detenerla; o adaptar el script para aceptar un puerto de publicación configurable.
- **Cómo se resolvió:** `docker-node.sh` acepta `PUERTO_FRONTEND` para mantener intacto el proceso del puerto 5173 y publicar otro puerto de loopback; se comprobó con Vite en 5174 (BIT-107).

### ERR-062 · El campo para fijar precio no estaba asociado a su etiqueta

- **Estado:** RESUELTO (BIT-101).
- **De qué trata:** el texto del precio estaba dentro de una etiqueta con contenido decorativo, y el campo no tenía un nombre accesible estable.
- **Cuándo se manifiesta:** al abrir «Fijar precio» y consultar el campo por su etiqueta, especialmente con lector de pantalla o pruebas accesibles.
- **Cómo mitigarlo:** mientras estaba abierto, usar el único campo de precio visible en el panel.
- **Cómo se resolvió:** se separó la etiqueta del símbolo de moneda, se enlazó explícitamente con `htmlFor`/`id` y se añadió una prueba que consulta el campo por su nombre.

### ERR-063 · El backend no permitía consultar las ubicaciones de un almacén

- **Estado:** RESUELTO (BIT-104).
- **De qué trata:** existe `POST /api/v1/warehouses/{warehouseId}/locations`, pero no `GET` para listar las ubicaciones; entradas, salidas y ajustes exigen `locationId`.
- **Cuándo se manifiesta:** al mostrar las ubicaciones ya creadas de un almacén o al intentar recibir, retirar o ajustar mercancía sin una forma de conocer/seleccionar un `locationId` válido.
- **Cómo mitigarlo:** antes de BIT-104, completar únicamente la administración de almacenes y no presentar formularios que exigían ubicación; no inventar IDs ni seleccionar ubicaciones inexistentes.
- **Cómo se resolvió:** por decisión de quien dirige, se agregó el endpoint de listado y se actualizó `documentacion/openapi-inventory-v1.yaml`; integración GREEN con permiso de lectura y denegación sin permiso (BIT-104).
- **Fusión T1:** la implementación que queda es la de BIT-092; la implementación duplicada de BIT-104 (commit 6b6c438) se retiró en la fusión; ver BIT-200.

### ERR-064 · Escrituras de operación desde la interfaz devuelven 403 en la prueba local

- **Estado:** RESUELTO (BIT-110, BIT-111).
- **De qué trata:** al probar con una cuenta y empresa sintéticas en H2, las escrituras de alta de producto, cobro desde el POS y cancelación desde Ventas mostraron los mensajes de permiso denegado (HTTP 403). Una reentrada fresca no cambió el cobro. Las lecturas de catálogo, existencias, historial y detalle sí funcionaron. Solicitudes equivalentes enviadas directamente al proxy de Vite con un token de empresa funcionaron, incluida la cancelación que devolvió existencia.
- **Cuándo se manifiesta:** durante la sesión de UI local en `http://127.0.0.1:5174`, después de entrar a la empresa de prueba y enviar una de esas tres operaciones; observado el 2026-11-19. Aún no se aisló qué diferencia provoca el 403, así que no se atribuye causa a un servicio específico.
- **Cómo mitigarlo:** antes de T2, confirmar permisos y escrituras con una sesión de prueba; no repetir cobros a ciegas.
- **Cómo se resolvió:** se añadieron orígenes Vite permitidos de forma configurable a Inventory y Sales; las pruebas MockMvc confirmaron el origen local permitido y el ajeno bloqueado (BIT-110), y desde la interfaz con origen `http://localhost:5174` funcionaron el alta de producto, el cobro y la cancelación con servicios locales y sucursal activa (BIT-111).

### ERR-065 · Maven toma Java 25 y Byte Buddy no puede instrumentar algunas pruebas

- **Estado:** ABIERTO (BIT-108).
- **De qué trata:** el `JAVA_HOME` de la sesión apunta a Java 25, pero la versión de Byte Buddy incluida en Mockito soporta hasta Java 23. Las pruebas que crean mocks inline terminan con errores al instrumentar clases; el proyecto declara Java 21.
- **Cuándo se manifiesta:** al ejecutar `mvn -B -ntp test` con el `JAVA_HOME` predeterminado. En T0 ocurrió en company-management-infra con 13 errores y el reactor paró antes de Inventory y Sales.
- **Cómo mitigarlo:** ejecutar Maven con `/usr/lib/jvm/java-21-openjdk-amd64` en `JAVA_HOME` y su `bin` al inicio de `PATH`. Las dos líneas Maven de T0 pasaron así; el entorno global se dejó intacto.

### BIT-119 · Registro de cuenta desde la pantalla de acceso

- **Qué se hizo:** se agregó el flujo para crear una cuenta inicial desde «Crear cuenta» en el acceso. Recopila el nombre de cuenta y los datos de la persona titular, y al completar el registro indica que ya puede iniciar sesión.
- **Cómo se hizo:** RED: las dos pruebas nuevas fallaron antes de la implementación; 12 pruebas previas pasaron. GREEN: se implementó `registerAccount` contra `POST /api/v1/accounts/registration` con `Idempotency-Key`, se conectó al formulario accesible y se cubrió la solicitud y el recorrido exitoso. Con `jcomercy-frontend/docker-node.sh`, el suite completo pasó 22 archivos y 283 pruebas; `npm run build` compiló TypeScript y produjo el bundle; `npm run lint` pasó con 0 advertencias y 0 errores.
- **Afectaciones:** agrega una llamada pública de registro al backend de company-management. El formulario recoge datos personales y contraseña para crear la cuenta; no crea automáticamente una empresa ni inicia sesión tras el alta.
- **Sin verificar:** envío contra un backend local, recorrido de correo duplicado desde el navegador, lector de pantalla y dispositivo móvil físico.

### BIT-120 · Continuación del registro con creación de empresa

- **Qué se hizo:** se corrigió el recorrido de alta para que, tras registrar la cuenta titular, se inicie sesión automáticamente y la persona pueda registrar su empresa desde el estado vacío del selector. Al terminar, la empresa se activa y aparece disponible para entrar.
- **Cómo se hizo:** el endpoint de empresa requiere la cuenta autenticada y una `Idempotency-Key`; se agregaron llamadas para crearla y activarla, un formulario con datos fiscales y domicilio, y la recarga de empresas. RED: la prueba nueva de company-management falló por ausencia de `createCompany` (1 fallo, 6 pruebas existentes pasaron). GREEN: `jcomercy-frontend/docker-node.sh npm test -- --run` pasó 22 archivos y 285 pruebas; `npm run build` compiló TypeScript y creó el bundle; `npm run lint` pasó con 0 advertencias y 0 errores.
- **Afectaciones:** no cambia el backend ni su contrato. La empresa se crea bajo la cuenta titular y se activa al completar el formulario; `Idempotency-Key` permite reintentar la misma creación si falla la activación.
- **Sin verificar:** recorrido completo contra los servicios locales, duplicidad de RFC desde la pantalla, lector de pantalla y dispositivo móvil físico.

## 2026-11-20: monolito modular (BIT-200 en adelante, ERR-100 en adelante)

### BIT-200 · Monolito modular, F0: ramas fusionadas, línea base y ADR de D1 a D7

- **Qué se hizo:** se creó `refactor/monolito-modular` desde `origin/main` (`c0d9f26`) y se fusionaron, en orden, `feat/company-accesses-logo` (BIT-090 a 095, trae el plan), `claude/seguridad-compartida-14e546` (BIT-080 a 088, crea `jcomercy-resource-security`) y `codex/pantalla-venta` (BIT-100 a 120). Se anotó la línea base de pruebas y tiempos y se escribió `documentacion/adr-monolito-modular.md` (D1 a D7, aprobadas como estaban recomendadas).
- **Cómo se hizo:** tres `git merge --no-ff`. Único conflicto de Git: el texto de `documentacion/bitacora.md` en la segunda fusión (se conservaron las entradas de las dos ramas, BIT-080 a 107 y todos los ERR). `documentacion/openapi-inventory-v1.yaml` no chocó. **El fallo silencioso de los dos `listLocations` no ocurrió:** `codex/pantalla-venta` ya traía su propia fusión (`f00136a`) que retiró la implementación de BIT-104 y dejó la de BIT-092; se verificó con `grep` que hay un solo `listLocations` en `WarehouseController` y en `WarehouseApplicationService`, con `WarehouseLocationListIntegrationTest`, y se anotó en BIT-104 y ERR-063 qué commit (`6b6c438`) fue el retirado. `codex/pantalla-venta` trae el recorrido T0 a T9 de `plan-correcciones-frontend.md` en la parte que alcanzó; ERR-066, 067 y 068 siguen abiertos en esa rama y no se tocaron (son aparte).
- **Línea base medida en esta rama (Java 21, `mvn -B -ntp`):**
  - `test` (H2): BUILD SUCCESS en 216,7 s. core 16; resource-security 25; company-management domain 8 + application 8 + infra 218 (6 omitidas); inventory domain 27 + application 0 + infra 120 (7 omitidas); sales domain 37 + application 44 + infra 80 (1 omitida). Total 583 ejecutadas, 14 omitidas.
  - `-Ppostgres,rabbitmq test` (Docker): BUILD SUCCESS en 394,2 s. Mismos 583, con **0 omitidas** (las 14 se ejecutan).
  - Frontend `jcomercy-frontend/docker-node.sh npm test`: 285 pruebas pasan en 22 archivos, 8,6 s de pruebas (10,4 s en total con Docker).
  - Ningún conteo posterior debe bajar de estos.
- **Afectaciones:** ninguna sobre código nuevo; solo fusiones y documentación (`adr-monolito-modular.md`, esta entrada, notas en BIT-104 y ERR-063). Contratos, eventos y datos, tal como llegaron.
- **Sin verificar:** el CI de GitHub (no hay push ni PR); `lint` y `build` del frontend (solo se corrió `npm test`); que las correcciones de `plan-correcciones-frontend.md` estén completas (no se compararon una a una).

### BIT-201 · Monolito modular, F1: red de seguridad de arquitectura y línea base de contratos

- **Qué se hizo:** módulo nuevo de solo pruebas `jcomercy-architecture` (último en `<modules>`): `ArchitectureRulesTest` (ArchUnit 1.4.1) y `ContractBaselineTest` con `baseline-contratos.tsv`. Lo escribió Codex y lo revisó Claude.
- **Cómo se hizo:** cinco reglas de la sección 3 del plan, que hoy ya pasan: (1) `domain` solo depende de su dominio, core y JDK; (2) `application` solo de su dominio, core, JDK, `spring-tx` y `slf4j`; (3) ningún contexto depende de otro; (4) una `infra` no depende de la `infra` de otro contexto y `jcomercy-resource-security` no depende de ningún contexto. Cada regla afirma que sus paquetes tienen clases (una regla sobre cero clases no vale). La línea base recorre los tres OpenAPI y compara 147 filas (114 company-management, 27 inventory, 6 sales) de método, ruta y `x-required-permission`; inventario no declara permisos en su contrato y queda con `-`.
  - **GREEN:** `mvn -pl jcomercy-architecture -am test`: 5 + 1 pruebas pasan.
  - **RED (mutación hecha a mano y retirada):** se metieron a propósito `sales.domain.Mutante` y `sales.infra.MutanteInfra` que usaban `inventory.infra.InventoryApplication`, y se quitó una fila de la línea base: fallaron 4 de 6 (reglas 1, 3 y 4 y la línea base). Se retiraron y volvieron a pasar las 6.
- **Suites de la fase** (sin bajar de F0): `mvn -B -ntp test` BUILD SUCCESS, 3 min 22 s, mismos conteos que BIT-200 más 6 de arquitectura; `-Ppostgres,rabbitmq test` BUILD SUCCESS, 6 min 32 s, mismos conteos, 0 omitidas, más 6.
- **Afectaciones:** `pom.xml` raíz (un módulo más). Ningún cambio de código de producción ni de contratos.
- **Sin verificar:** que las reglas detecten un cruce hecho con reflexión o por nombre de clase en texto (ArchUnit solo ve dependencias de bytecode); que el módulo funcione cuando `jcomercy-app` exista (F5).
- **Nota de proceso:** `codex exec` lanzado en segundo plano se quedó esperando la entrada estándar; se relanza con `< /dev/null`.

### BIT-202 · Monolito modular, F2a: `module-info.java` en core y en las capas puras

- **Qué se hizo:** `module-info.java` en `jcomercy-core` (lo escribió Claude) y en los seis módulos `*-domain` y `*-application` de los tres contextos (lo escribió Codex y lo revisó Claude). Nombres: `com.jcode.jcomercy.core`, `com.jcode.jcomercy.<contexto>.domain` y `.application`.
- **Cómo se hizo:** `core` exporta sus ocho paquetes. Cada `domain` exporta solo los paquetes que usa otra capa (`exception`, `model.*`, `port`) y no requiere nada: ninguna capa usa tipos de core. Cada `application` hace `requires transitive` de su `domain`, `requires spring.tx` y, donde se usa, `org.slf4j`; exporta `exception`/`dto`/`port` sin calificar y `application.service` **calificado** a `com.jcode.jcomercy.<contexto>.infra` (módulo que nace en F2b; mientras la infra sea classpath, javac no avisa). No se tocó ningún pom ni código de producción. Surefire quedó con `useModulePath` por defecto en estas capas.
  - **Prueba que protege (antes y después):** las suites de `core`, `domain` y `application`: 16, 8 + 8, 27, 0 y 37 + 44, iguales a F0.
  - **RED a mano (registrada):** se quitó `exports ...inventory.domain.port` de `inventory-domain` y `inventory-application` dejó de compilar con «package com.jcode.jcomercy.inventory.domain.port is not visible». Se restauró y compila.
- **Suites de la fase:** `mvn -B -ntp test` BUILD SUCCESS en 4 min 19 s y `-Ppostgres,rabbitmq test` BUILD SUCCESS en 6 min 40 s, con los mismos conteos que BIT-200 (core 16, resource-security 25, cm 8 + 8 + 218, inventory 27 + 0 + 120, sales 37 + 44 + 80, más 6 de arquitectura); omitidas 14 y 0.
- **Afectaciones:** las `infra` siguen en el classpath, así que **todavía no reciben la frontera** (medido en el experimento); la aplican F2b y las pruebas de arquitectura de F1. Si una `infra` se vuelve módulo con otro nombre que `com.jcode.jcomercy.<contexto>.infra`, hay que corregir las exportaciones calificadas.
- **Sin verificar:** que las exportaciones calificadas funcionen con la `infra` ya como módulo (se verifica en F2b); la prueba del jar empaquetado.

### BIT-203 · Monolito modular, F2b: `module-info.java` en las tres `infra` y en `jcomercy-resource-security`

- **Qué se hizo:** `open module` en `company-management-infra`, `inventory-infra` y `sales-infra` (nombres `com.jcode.jcomercy.<contexto>.infra`, los que esperan las exportaciones calificadas de F2a) y `open module com.jcode.jcomercy.resourcesecurity` en `jcomercy-resource-security`. **Ninguna infra necesitó caer a D1-b**: las tres compilan como módulo con su frontera.
- **Cómo se hizo:** los `requires` de módulos automáticos se calcularon con un script desechable que cruza los imports del código con los paquetes de cada jar del classpath (`jar --describe-module`), y el compilador corrigió el resto: `com.rabbitmq.client` en company-management (se usa sin import), `java.sql` en sales. Los nombres coinciden con los del experimento (`jjwt.api`, `org.apache.tomcat.embed.core`, `com.graphqljava`, `reactor.core`, `spring.data.redis`). `jcomercy-resource-security` también es `open` porque Spring crea sus beans por reflexión y, sin eso, 2 de sus 25 pruebas fallaban con la capa de módulos. Las tres `infra` llevan `surefire.useModulePath=false` en su pom (Spring, JPA y Mockito prueban en el classpath). `sales-infra` agrega `--add-modules jdk.httpserver` al `testCompile` (el inventario falso de pruebas usa `com.sun.net.httpserver`). Archivos: los cuatro `module-info.java`, los tres pom de `infra`.
  - **RED a mano (registrada):** se cambió `exports …inventory.application.service to …inventory.infra` por `to …sales.infra`: `inventory-infra` dejó de compilar con «package com.jcode.jcomercy.inventory.application.service is not visible». Restaurado, compila. Ahora **la frontera sí se aplica a las infra** (en F2a no lo hacía).
  - **Hallazgo propio:** la primera corrida de las dos suites de esta fase pasó **con clases de prueba viejas**: Maven no recompiló las pruebas y `sales-infra` no compilaba sus pruebas con módulos (`com.sun.net.httpserver is not visible`). Se detectó al correr `package`; se corrigió, se hizo `mvn clean test-compile` y se **repitieron las dos suites**; solo cuenta la segunda corrida. Lección: tras tocar `module-info` hay que compilar de cero.
- **Suites de la fase (repetidas tras `clean`):** `mvn -B -ntp test` BUILD SUCCESS en 3 min 22 s; `-Ppostgres,rabbitmq test` BUILD SUCCESS en 6 min 31 s. Conteos idénticos a BIT-200 (core 16, resource-security 25, cm 8 + 8 + 218, inventory 27 + 0 + 120, sales 37 + 44 + 80, arquitectura 6; omitidas 14 sin perfil y 0 con perfil).
- **Los tres jar siguen arrancando solos:** `mvn package` y los tres `java -jar` (puertos 18080 a 18082, H2) responden 401 a una petición sin token; inventario tardó 22,7 s y ventas 11,8 s en `Started`; company-management no se midió.
- **Afectaciones:** `pom.xml` de las tres `infra`; ninguna clase de producción cambió. El jar sigue corriendo en el classpath (sin aislamiento en ejecución, como dice el ADR).
- **Sin verificar:** el arranque del jar con PostgreSQL y RabbitMQ (F9); `mvn package` con pruebas incluidas.

### BIT-204 · Monolito modular, F3: `inventory-api` y llamada en proceso de ventas a inventario

- **Qué se hizo:** módulo nuevo `inventory/inventory-api` (módulo Java `com.jcode.jcomercy.inventory.api`): la interfaz `InventoryFacade` (consultar producto, apartar, liberar, confirmar, devolver), los registros de entrada y salida y `InventoryFacadeException` con cuatro tipos (`FORBIDDEN`, `NOT_FOUND`, `REJECTED`, `INSUFFICIENT_STOCK`). Su implementación `InventoryFacadeAdapter` vive en `inventory-infra`; el adaptador `InProcessInventoryGateway` vive en `sales-infra` y implementa `InventoryGatewayPort` traduciendo a las mismas excepciones que `HttpInventoryGateway`. Interruptor D7: `sales.inventory.mode=http|in-process`, por defecto `http` (`SALES_INVENTORY_MODE`). `sales-*` solo ve `inventory-api`.
- **Cómo se hizo:**
  - **RED 1 (batería de ventas):** de `HttpInventoryGatewayIntegrationTest` se sacó a `InventoryGatewayContract` la parte que no depende del transporte (9 pruebas: producto leído y traducido, producto desconocido/403/500, apartar descuenta y la llave repetida no repite, llave reusada con otro cuerpo, falta de stock, 403/409/422/404 → rechazado, 5xx → no disponible, confirmar/devolver/liberar con su efecto, confirmar lo desconocido). Dos subclases la corren: `HttpInventoryGatewayContractTest` (con `FakeInventoryServer`) e `InProcessInventoryGatewayContractTest` (con `FakeInventoryFacade`). Sin `inventory-api` ni `InProcessInventoryGateway`, `sales-infra` **no compilaba** las pruebas (`package com.jcode.jcomercy.inventory.api does not exist`). La clase HTTP original, con las pruebas de cable (encabezados, cuerpo estable, tiempos de espera), se conserva sin cambios.
  - **GREEN 1:** 9 + 9 + 9 (la original) pasan.
  - **RED 2 (inventario real):** `InventoryFacadeIntegrationTest` (7 pruebas, servicios reales y tokens reales): 7 errores «No qualifying bean of type InventoryFacade». **GREEN 2:** con `InventoryFacadeAdapter`, 7 pasan. Comprueba lo que el plan pide conservar: permiso con el token de quien vende (`inventory.reservations.write` basta para apartar, liberar y confirmar y **no** para devolver, que pide `inventory.stock.write`), empresa y sucursal del token, la llave de idempotencia (misma llave y cuerpo no repite el efecto y con otro cuerpo se rechaza; la misma tabla `inventory_idempotency_key` que el filtro HTTP, y el cuerpo se escribe igual que lo escribe Ventas por la red, así que las dos vías se reconocen) y que una respuesta de negocio también se recuerda, mientras que una falla inesperada libera la llave. El orden apartar → confirmar → completar es de `sales-application` y no cambió.
  - **`jcomercy-resource-security`:** nuevo `JwtTokenService.authenticationOf(authorizationHeader)` (la misma autenticación que arma el filtro, extraída a `toAuthentication`), porque una llamada en proceso no pasa por el filtro. RED: 2 pruebas nuevas que no compilaban; GREEN: 27 pruebas (25 + 2) y las 7 del filtro, sin cambio de conducta.
  - **Interruptor D7:** `InventoryModeSwitchIntegrationTest` (2): sin configurar el bean es `HttpInventoryGateway`; con `in-process` y una `InventoryFacade` disponible, `InProcessInventoryGateway`.
  - **ArchUnit (F1):** la regla 3 pasa a «un contexto solo ve a otro por su `api`» (y se agregan: la `api` no depende de nada, y el dominio y la aplicación de ventas no tocan inventario). 8 pruebas.
- **Suites de la fase:** `mvn -B -ntp test` BUILD SUCCESS en 3 min 28 s y `-Ppostgres,rabbitmq test` BUILD SUCCESS en 6 min 32 s. Conteos: core 16; resource-security 27; cm 8 + 8 + 218; inventory 27 + 0 + 127; sales 37 + 44 + 100; arquitectura 8. Ninguno baja frente a BIT-200 (suben resource-security +2, inventory-infra +7, sales-infra +20, arquitectura +2); omitidas 14 / 0.
- **Afectaciones:** poms de `inventory`, `inventory-infra`, `sales-infra`, `jcomercy-architecture`; `module-info` de `inventory-infra` y `sales-infra`. Contratos HTTP y eventos, sin cambios. Con `mode=http` (el valor por defecto) nada cambia en ejecución.
- **Sin verificar:** ventas contra el inventario **real** en el mismo proceso (no existe aún una aplicación que cargue los dos: se prueba en F5 con la aplicación única); la transacción: en HTTP cada llamada a inventario era transacción aparte, y en proceso corre dentro del hilo de ventas sin transacción de ventas abierta en el cobro (no se revisó caso por caso que `SaleCheckoutService` no abra una); el costo de rendimiento de leer el token otra vez en cada llamada.

### BIT-205 · Monolito modular, F4: convivir en un proceso (Flyway, errores, interceptores, CORS, GraphQL, seguridad)

- **Qué se hizo:** los cinco choques de la sección 1 del plan quedan resueltos **dentro de cada módulo**, sin que todavía exista la aplicación única (esa es F5). Reparto: Codex hizo Flyway por módulo y los manejadores de errores (en un worktree aparte, `codex/f4-flyway-handlers`); Claude hizo interceptores, CORS, GraphQL y seguridad, e integró y corrigió lo de Codex.
- **Cómo se hizo (con RED y GREEN):**
  1. **Flyway por módulo (Codex).** Los 49 `.sql` pasaron a `db/migration/<módulo>/` (`company_management`, `inventory`, `sales`) con el mismo nombre y contenido (Codex comprobó SHA-256); `FlywayConfiguration` propia por módulo (bean `Flyway` y su `FlywayMigrationInitializer`, con el esquema, la ubicación y `baselineOnMigrate` que tenía su yml, que perdió el bloque `spring.flyway`). Pruebas nuevas por módulo (3 en total: ubicación propia, ningún `.sql` en `db/migration/V*`, y una segunda `migrate()` ejecuta 0 migraciones). RED: fallaban con la ubicación común; GREEN: pasan. `requires flyway.core` en los tres `module-info`.
  2. **Manejadores acotados (Codex + Claude).** Cada `@RestControllerAdvice` pasó a `basePackages = "com.jcode.jcomercy.<contexto>"`; 6 pruebas nuevas (un controlador ajeno no es tratado por el manejador del módulo; uno propio da la misma forma de error). **Fallo que Codex halló y que se corrigió aquí:** un manejador acotado deja de atender las rutas inexistentes y los métodos no permitidos, que no tienen controlador (se rompían los 404/405 existentes de BIT-012/013, 2 por módulo; ERR-100). Se separaron en un manejador **sin acotar** por módulo (`…RoutingExceptionHandler`, `@Order(HIGHEST_PRECEDENCE + n)`) que responde esos dos errores con la forma de siempre. **Cambio visible en la aplicación única (F5):** habrá tres de esos manejadores y ganará el de company-management (forma `ProblemDetails`); inventario y ventas responderán sus rutas inexistentes con esa forma y no con `{code, message}`. En cada módulo por separado nada cambia.
  3. **Interceptores (Claude).** `RestAccessConfig` envuelve `RestOwnershipInterceptor` y `RestPermissionInterceptor` para que solo revisen controladores de `com.jcode.jcomercy.companymanagement.`. `RestAccessScopeIntegrationTest` (2): un controlador ajeno, que nombra su variable `publicCompanyId` igual que company-management, **no** se revisa (RED: 403; GREEN: 200) y una ruta propia con el mismo token sigue dando 403.
  4. **CORS y seguridad (Claude).** Una sola `SecurityChainConfiguration` en `jcomercy-resource-security` (una `SecurityFilterChain`, un filtro, un `CorsConfigurationSource` con orígenes de `security.cors.allowed-origins`); cada módulo aporta sus rutas públicas como un bean `PublicRoutes` y sus tres `SecurityConfig` quedaron en eso. Se retiró el `JwtAuthenticationFilter` propio de company-management: ahora usa el compartido. Para eso el `JwtContext` compartido gana `companyContext` (el claim `ctx`) y el filtro compartido rechaza un token cuyo `ctx` no es texto con contenido (la regla de company-management), que se lee con el mismo `JwtContext.from`. Esto **revierte en parte la decisión de BIT-086** (no compartir el filtro), porque D4 exige una sola cadena. Los beans compartidos se llaman `resourceJwtTokenService` y `resourceJwtAuthenticationFilter` para no chocar con el `jwtTokenService` de company-management. RED: 6 pruebas nuevas no compilaban (`companyContext`, `SecurityChainConfiguration`); GREEN: resource-security 33 (antes 27). company-management gana CORS: antes no tenía, y es lo que cierra ERR-064 para el frontend con un solo origen. `TokensReadableByResourceModulesTest` cambió su valor esperado (el contexto ahora trae `ctx`).
  5. **GraphQL (Claude).** `graphql/base.graphqls` (en resource-security) declara `type Query` sin campos y los esquemas de company-management e inventario pasan a `extend type Query`; los ymls usan `classpath*:graphql/**/` y las operaciones persistidas `classpath*:` (con `classpath:` solo se leía el primer módulo). Las copias de las clases de GraphQL (filtro de límite, registro, interceptor, limitadores) **no se unificaron en una**: son idénticas, pero fusionarlas bajaba el conteo de pruebas que se pidió conservar, así que en la aplicación única habrá dos (una por módulo) con las mismas reglas; el límite en memoria cuenta por módulo. Pendiente de comprobar en F5 con un solo contexto.
- **Suites de la fase:** `mvn -B -ntp test` BUILD SUCCESS en 3 min 37 s; `-Ppostgres,rabbitmq test` BUILD SUCCESS en 6 min 45 s. Conteos: core 16; resource-security 33; cm 8 + 8 + 223; inventory 27 + 0 + 130; sales 37 + 44 + 103; arquitectura 8. Ninguno baja frente a BIT-200; omitidas 14 / 0.
- **Afectaciones:** migraciones movidas de carpeta (mismos scripts); `application.yml` de company-management e inventario (sin `spring.flyway`, con `locations` de GraphQL); contratos HTTP sin cambios. Para los clientes: company-management ahora responde CORS a los orígenes configurados.
- **Sin verificar:** nada de esto corre aún en un solo contexto (F5): que los tres `Flyway` y la única `EntityManagerFactory` convivan, que no haya bean con nombre repetido ni dos filtros de límite de GraphQL que se estorben; el arranque contra una base **ya migrada** con la historia anterior (la comprobación es que `migrate()` ejecuta 0, no un arranque real con datos); la prueba de Codex sobre sales no se pudo correr en su sandbox (sin sockets locales), la corrí yo.

### ERR-100 · Un manejador de errores acotado a su módulo deja sin atender las rutas inexistentes y los métodos no permitidos

- **De qué trata:** un `@RestControllerAdvice` con `basePackages` solo atiende excepciones lanzadas por controladores de ese paquete. Una ruta que no existe (`NoResourceFoundException`) o un método no permitido no tienen controlador, así que el manejador acotado no los atiende y la respuesta vuelve a ser la de Spring Boot.
- **Cuándo se manifiesta:** al acotar los manejadores de F4.2, en `NoResourceFoundException` y `HttpRequestMethodNotSupportedException` (2 pruebas existentes por módulo en company-management e inventario).
- **Cómo mitigarlo:** no acotar el manejador de esas dos excepciones.
- **Estado:** RESUELTO (BIT-205). Se separaron en `CompanyManagementRoutingExceptionHandler`, `InventoryRoutingExceptionHandler` y `SalesRoutingExceptionHandler`, sin acotar y con orden; en la aplicación única responde el de company-management.

### BIT-206 · Monolito modular, F5: `jcomercy-app`, el único arrancable

- **Qué se hizo:** módulo nuevo `jcomercy-app` (`JcomercyApplication`, un `application.yml` único con puerto 8080 por `SERVER_PORT`, un `DataSource`, los tres `Flyway`, un RabbitMQ y los tres despachadores del Outbox) con `spring-boot-maven-plugin`. Las tres `*-infra` dejan de ser arrancables: se borraron `CompanyManagementApplication`, `InventoryApplication` y `SalesApplication` y el `repackage` de sus poms; cada una expone `CompanyManagementModule`, `InventoryModule` y `SalesModule` (`@ComponentScan` con nombres de bean de clase completa, `@EntityScan`, `@EnableJpaRepositories` y `@EnableScheduling` donde aplica), que la aplicación importa. `sales.inventory.mode` queda en `in-process` en la aplicación. Para que las 75 clases `@SpringBootTest` sigan viviendo en su módulo, cada infra tiene una `…TestApplication` mínima en `src/test` que carga **solo su módulo** (adelanta lo que el plan asignaba a F6).
- **Cómo se hizo (RED y GREEN):** `MonolithSmokeIntegrationTest` (6) y `ContractAcrossTheMonolithIntegrationTest` (2) se escribieron antes de que existieran las clases de módulo: no compilaban. Al arrancar el primer contexto con los tres módulos fueron saliendo los choques reales, que se resolvieron uno a uno: (1) tres beans `jcomercyEventsExchange` (ahora `companyManagementEventsExchange`, `inventoryEventsExchange`, `salesEventsExchange`); (2) dos `graphQlLimits` y dos `persistedOperationRegistry` (prefijo por módulo); (3) dos beans de `JwtAuthorizationService` del tipo base (el de ventas es `@Primary`; el de inventario es una subclase que ventas no debe recibir); (4) el esquema de GraphQL y la migración ya estaban resueltos en F4. GREEN: las ocho pasan.
  - **El recorrido de una persona real, por HTTP, con el token que emite company-management:** registrar, entrar, crear empresa y sucursal, activarlas, volver a entrar (el token trae la sucursal), crear almacén, ubicación y producto, recibir 10, fijar precio, vender 2 (201, `COMPLETED`, total 91: el disponible baja a 8, **Ventas apartó y confirmó en Inventario dentro del mismo proceso con el token del vendedor**) y cancelar (el disponible vuelve a 10).
  - **Contexto único:** tres `Flyway`, tres esquemas, **una** `SecurityFilterChain`, **un** CORS (los tres módulos responden OPTIONS al mismo origen del frontend y rechazan otro con 403), y GraphQL con un solo endpoint sirviendo `UnitsOfMeasure` (inventario) y `CompaniesByAccount` (company-management); una ruta inexistente responde con la forma de company-management.
  - **Contrato:** de las 147 operaciones de los contratos, **76** se implementan (43 de company-management, 27 de inventario, 6 de ventas), y la aplicación sirve exactamente esas 76: todo lo que sirve está declarado y no se perdió ninguna al unir. Las operaciones de ventas siguen pidiendo su permiso (sin él 403, con él ya no). *La línea base de F1 declara 114 de company-management, de las que hoy no se implementan 71: eso ya era así.*
  - **Jar:** `mvn clean package` y `java -jar jcomercy-app/target/jcomercy-app.jar` levantan los tres módulos juntos con H2 en 17,8 s (`Started JcomercyApplication`); sin token un ruta protegida da 401 y Swagger UI da 200. Con `jcomercy-app` en PostgreSQL por `-Ppostgres` los 8 pasan (el ayudante `PostgresTestDatabase` usa el dialecto de PostgreSQL).
- **Suites de la fase:** `mvn -B -ntp test` BUILD SUCCESS en 3 min 54 s y `-Ppostgres,rabbitmq test` BUILD SUCCESS en 7 min 01 s. Conteos: core 16; resource-security 33; cm 8 + 8 + 223; inventory 27 + 0 + 130; sales 37 + 44 + 103; arquitectura 8; **app 8**. Sin bajar frente a BIT-200; omitidas 14 / 0. (La corrida con PostgreSQL de `jcomercy-app` es posterior a esta suite completa y se repitió aparte: 8 de 8.)
- **Afectaciones:** `pom.xml` raíz (módulo nuevo), los tres poms de infra (sin `repackage`), los beans renombrados (nada los referenciaba por nombre), `application.yml` único. Las tres `application.yml` de las infra siguen existiendo: sirven a sus pruebas y se mueven en F8.
- **Hallazgo de construcción:** si una `infra` ya se empaquetó con `repackage`, un `mvn package` sin `clean` deja el jar gordo y `jcomercy-app` falla con «CompanyManagementModule.class does not exist»; hay que correr `mvn clean package` una vez.
- **Sin verificar:** el jar contra PostgreSQL y RabbitMQ reales y que llegue un evento a la cola (F9, con `e2e/recorrido-jar`); la frase «sin RabbitMQ lo dice una vez y no en cada ciclo»: no se tocó el comportamiento de los despachadores (cada uno registra sus fallos como antes) y no se midió; que las dos copias de las clases de GraphQL se estorben con Redis como respaldo del límite (solo se probó el límite en memoria).

### BIT-207 · Monolito modular, F6: pruebas y CI sobre la aplicación única

- **Qué se hizo:** lo que el plan asigna a F6 quedó así. (1) Cada contexto tiene su aplicación de prueba en `src/test` (ya hecha en F5): las pruebas de inventario siguen sin cargar company-management, y las de ventas, sin inventario. (2) `e2e/token-por-empresa/ejecutar.sh` ahora construye y arranca **un solo jar** (`jcomercy-app.jar`, `APP_PORT` en lugar de `CM_PORT`/`INV_PORT`) y le pasa a `verificar.py` la misma dirección para company-management y para inventario. (3) CI: los trabajos `test`, `postgres` y `rabbitmq` conservan su nombre y su comando; se añade el trabajo `jar`, que corre `e2e/recorrido-jar/ejecutar.sh` (jar contra PostgreSQL y RabbitMQ en contenedores). Esta fase la hizo Claude, no Codex: todo era corto y dependía de F5.
- **Cómo se hizo (con evidencia):**
  - Conteos de las dos suites, los de BIT-206, iguales o mayores que los de F0 en todos los módulos.
  - `e2e/token-por-empresa/ejecutar.sh --sin-construir` con `APP_PORT=18095` (el 18080 estaba ocupado por un proceso ajeno): **24 de 24 verificaciones correctas**, contra el único jar.
  - `ci.yml` se validó como YAML; **no** se ejecutó en GitHub.
- **Afectaciones:** `.github/workflows/ci.yml`, `e2e/token-por-empresa/ejecutar.sh`, `e2e/recorrido-jar/` (nuevo).
- **Sin verificar:** el CI en GitHub (no hay push); `e2e/recorrido-jar/ejecutar.sh` entero (se corre en F9); que `RestWorld` y sus pruebas mezclen tokens de varios módulos: no hacen falta, porque cada módulo prueba con su aplicación y lo mezclado lo cubre `MonolithSmokeIntegrationTest`.

### BIT-208 · Monolito modular, F7: el frontend a un solo origen

- **Qué se hizo:** los tres prefijos de proxy (`/api/cm`, `/api/inv`, `/api/sales`) pasan a un solo origen: el frontend pide `/api/v1/...` y Vite envía `/api` a **una** dirección (`APP_URL`, por defecto `http://localhost:8080`, sin reescribir la ruta). `src/api/services.ts` exporta `API_BASE = ''` y conserva `Service` y `serviceUrl(service, path)`, así que las funciones de `src/api/*.ts` no cambiaron. `docker-node.sh` pasa `APP_URL` en lugar de `CM_URL`, `INV_URL` y `SALES_URL`; el README del frontend se puso al día. Lo hizo Codex en dos órdenes (pruebas, luego implementación) y lo revisó y corrió Claude.
- **Cómo se hizo (RED y GREEN, en el contenedor con `docker-node.sh`):** primero se actualizaron 9 archivos de prueba (`services.test.ts`, `vite.config.test.ts`, `companyManagement`, `http`, `inventory`, `sales`, `session`, `ProductsView` y `catalog`) para describir el diseño nuevo: **RED: 40 fallos, 245 pasan, de 285** (9 archivos fallan de 22). Después se cambió el código: **GREEN: 285 de 285 pruebas en 22 archivos**; `npm run lint`: 0 advertencias y 0 errores; `npm run build`: correcto. No cambió el número de pruebas (285, igual que en BIT-200).
- **Afectaciones:** `src/api/services.ts`, `vite.config.ts`, `docker-node.sh`, `jcomercy-frontend/README.md` y 9 archivos de prueba. Quien tenga `CM_URL`, `INV_URL` o `SALES_URL` en su entorno debe pasar a `APP_URL`. Los servicios del backend ya no se pueden apuntar por separado desde el frontend.
- **Sin verificar:** el recorrido manual en el navegador con la aplicación única (el que quedó pendiente en el plan de correcciones): lo hago en F9 con el jar levantado; `plan-correcciones-frontend.md` sigue con sus ERR-066 a 068 abiertos, que son aparte.

### BIT-209 · Monolito modular, F8: retirar lo que sobra y documentar

- **Qué se hizo:** se retiró el camino por HTTP entre Ventas e Inventario: `HttpInventoryGateway`, `FakeInventoryServer`, el interruptor `sales.inventory.mode` (D7) y todas las propiedades `sales.inventory.*`. `SalesSpringConfig` tiene un solo `InventoryGatewayPort` (`InProcessInventoryGateway`). Los tres `application.yml` de las `infra` pasaron de `src/main/resources` a `src/test/resources` (siguen sirviendo a sus pruebas; el jar usa solo el de `jcomercy-app`). `e2e/token-por-empresa/ejecutar.sh` ya corría con un solo jar (BIT-207). Documentación al día: `README.md` raíz (sección «Cómo arrancar»: un comando para el backend y uno para el frontend), `guia-ejecucion-local.md` (reescrita), `arquitectura-jcomercy-core.md`, `estructura-base-jcomercy.md` y `diseno-modulo-ventas.md` (que describía la llamada HTTP). Lo hizo Codex y lo revisó Claude.
- **Cómo se hizo:** las pruebas que usaban el inventario falso por HTTP (`SaleCheckoutIntegrationTest`, `SaleCancellationIntegrationTest`, `SaleOutboxIntegrationTest`, `SaleOutboxEventsContractIntegrationTest`) pasaron a `FakeInventoryFacade`, que ahora registra cada llamada (método, quien llama, llave y motivo); `SalesTestApplication` lo registra como bean. Las aserciones sobre encabezados, rutas y cuerpos en el cable se tradujeron a las llamadas registradas. **Se eliminaron a propósito 20 pruebas**, todas de transporte: `HttpInventoryGatewayIntegrationTest` (9: encabezados, cuerpo estable por escala, tiempos de espera), `HttpInventoryGatewayContractTest` (9, la misma batería sobre HTTP) e `InventoryModeSwitchIntegrationTest` (2). La batería que no depende del transporte se conserva (`InventoryGatewayContract` con `InProcessInventoryGatewayContractTest`, 9 pruebas) y lo que HTTP aseguraba (`cuerpo estable`) ya no existe porque no hay cuerpo.
- **Suites de la fase** (tras `mvn clean`): `mvn -B -ntp test` BUILD SUCCESS en 3 min 53 s y `-Ppostgres,rabbitmq test` BUILD SUCCESS en 6 min 56 s. Conteos: core 16; resource-security 33; cm 8 + 8 + 223; inventory 27 + 0 + 130; sales 37 + 44 + **83** (antes 103; 83 sigue por encima de los 80 de F0); arquitectura 8; app 8. **Es el único conteo que baja respecto de BIT-205 y baja por las 20 pruebas retiradas.** Omitidas: 14 / 0.
- **Afectaciones:** poms sin cambio; `application.yml` de las infra movidos; contratos y eventos sin cambio. Ya no se puede apuntar Ventas a un inventario aparte: dejó de existir ese camino (era la decisión).
- **Sin verificar:** el jar empaquetado con el cambio (se prueba en F9); Codex dijo haber precargado en su entorno el agente de Byte Buddy porque su ejecución chocó con una restricción de auto-adjuntar agentes: no cambió ningún archivo del proyecto (se comprobó que no hay cambios en poms) y la suite pasó limpia en este equipo.

### BIT-210 · Monolito modular, F9: verificación final

- **Qué se hizo:** verificación de todo lo anterior sobre el código final (sin cambios de código desde el commit de F8; solo documentación y `recorrido.py` imprime ahora la cuenta que crea). Cierra el plan F0 a F9.
- **Conteos, F0 contra el final** (`mvn -B -ntp test` y `-Ppostgres,rabbitmq test` dieron los mismos números; la corrida de F8 es la del código final):

| Módulo | F0 (BIT-200) | Final | Nota |
|---|---|---|---|
| core | 16 | 16 | |
| resource-security | 25 | 33 | +8 (autenticación en proceso, `ctx`, cadena única y CORS) |
| company-management domain + application + infra | 8 + 8 + 218 | 8 + 8 + 223 | +5 (Flyway, manejadores, interceptores) |
| inventory domain + application + infra | 27 + 0 + 120 | 27 + 0 + 130 | +10 (API en proceso, Flyway, manejadores) |
| sales domain + application + infra | 37 + 44 + 80 | 37 + 44 + 83 | +3; ver «Retirado» |
| jcomercy-architecture | (nuevo) | 8 | ArchUnit y línea base de contratos |
| jcomercy-app | (nuevo) | 8 | recorrido completo y 147 contratos |
| **Total Maven** | **583** | **625** | omitidas 14 sin perfil y 0 con perfil, igual que en F0 |
| Frontend (`docker-node.sh npm test`) | 285 | 285 | lint 0 y 0, build correcto |

  **Retirado a propósito (F8):** 20 pruebas de transporte HTTP entre ventas e inventario (`HttpInventoryGatewayIntegrationTest` 9, `HttpInventoryGatewayContractTest` 9, `InventoryModeSwitchIntegrationTest` 2). Sin ellas, ventas-infra sigue en 83, por encima de los 80 de F0. Ningún conteo bajó por otra razón.
- **Tiempos de las suites:** H2: 216,7 s en F0 y 233 s al final; PostgreSQL y RabbitMQ: 394 s en F0 y 416 s al final.
- **El jar contra PostgreSQL y RabbitMQ reales** (`e2e/recorrido-jar/ejecutar.sh`, contenedores `postgres:16-alpine` y `rabbitmq:3.13-alpine`, 62,5 s en total con la construcción): arrancó (`Started JcomercyApplication in 21,4 s`) y recorrió entrar → crear empresa y sucursal → almacén → ubicación → producto → entrada → precio → venta (91, disponible 10 a 8) → cancelación (8 a 10), con 19 pasos correctos; después, `rabbitmqctl list_queues`: `jcomercy.events.pending` 5, `jcomercy.events.inventory.pending` 7 y `jcomercy.events.sales.pending` 2 mensajes, y los tres esquemas (`company_management`, `inventory`, `sales`) migrados. Es la primera vez que un servicio empaquetado se prueba contra los dos a la vez. También se probaron `-Ppostgres` solo para `jcomercy-app` (8 de 8) y `e2e/token-por-empresa/ejecutar.sh`: 24 de 24 sobre el jar.
- **Arranque y memoria** (H2, mismo equipo, dos jar con `java -jar`, memoria = RSS tras 15 s de reposo): las **tres aplicaciones de `main`** arrancadas a la vez: `Started` en 23,1 s (company-management), 22,9 s (inventario) y 11,3 s (ventas), todas listas a los 24,9 s, **1223 MB** en total y 3 procesos; la **aplicación única**: 17,7 s y **532 MB**, un solo proceso. Las tres juntas compiten por CPU al arrancar, así que su tiempo no es el de cada una por separado (company-management solo tardaba unos 15 s, según BIT-200 y el plan).
- **Recorrido manual del frontend contra la aplicación única** (el que quedó pendiente en BIT-208): jar en el puerto 8083 con `SECURITY_CORS_ALLOWED_ORIGINS=http://localhost:5175`, Vite en el 5175 con `APP_URL` hacia esa aplicación; en el navegador integrado: entrar con la cuenta, «Elige una empresa», entrar a la empresa (inicio), Productos (precio $45.50 de ventas y «10 disponibles» de inventario en la misma pantalla), Punto de venta (agregar el producto, cobrar con $50 y ver «Listo, venta cobrada», TCK-000002, cambio $4.50; la petición `POST …/sales` respondió 201). Todo por el mismo origen.
- **Afectaciones:** ninguna sobre código. Documentación: esta entrada, ERR-101 y la ADR.
- **Sin verificar (lo que NO se pudo o no se hizo):** el CI de GitHub (`ci.yml` no se ejecutó, no hay push); la corrida del jar con RabbitMQ **caído** o PostgreSQL caído (no se midió el comportamiento de los despachadores del Outbox ni que el aviso salga una vez y no en cada ciclo); Redis como respaldo del límite de GraphQL con las dos copias activas; la memoria con carga real (solo en reposo); el arranque contra una base **con datos ya migrados por las tres aplicaciones separadas** (se probó que `migrate()` ejecuta 0 con la historia de la misma versión de scripts, no sobre una base real de producción); las dos copias de las clases de GraphQL siguen sin unificarse; las correcciones y los errores abiertos del frontend (ERR-066 a ERR-068) no se tocaron; la suite del frontend completa a mano en móvil y lector de pantalla; el puerto 8080 y el 18080 del equipo estaban ocupados por procesos ajenos y no se tocaron (se usaron otros).
- **Observado y no investigado:** en el Punto de venta, justo antes de que el cobro terminara bien, apareció un instante el aviso «No pudimos completar el cobro. Revisa los datos o inténtalo de nuevo.» junto con «Cobrando…»; el servidor registró un solo `POST` con 201 y la pantalla terminó en «Listo, venta cobrada». No se sabe si es la validación de la primera pulsación, con el importe todavía vacío, o un reintento; queda como observación para quien revise la pantalla.

### ERR-101 · Con un origen de navegador que la aplicación no conoce, entrar muestra un aviso que no dice el motivo

- **Estado:** ABIERTO (BIT-210).
- **De qué trata:** la aplicación única acepta solo los orígenes de `SECURITY_CORS_ALLOWED_ORIGINS` (por defecto 3000, 5173 y 127.0.0.1:5173) y responde 403 a los demás, también al iniciar sesión; el frontend muestra el aviso genérico «No pudimos iniciar sesión. Inténtalo de nuevo en un momento.», que no dice que el origen no está permitido.
- **Cuándo se manifiesta:** al abrir el frontend desde otro puerto (por ejemplo `PUERTO_FRONTEND=5175`) sin agregarlo a `SECURITY_CORS_ALLOWED_ORIGINS` al arrancar el backend; el navegador manda `Origin` aunque Vite haga de proxy. Se vio en F9.
- **Cómo mitigarlo:** arrancar el backend con `SECURITY_CORS_ALLOWED_ORIGINS=http://localhost:<puerto>` (la guía de ejecución local lo explica). Pendiente: que el mensaje del frontend distinga este caso o que Vite quite el encabezado `Origin` en el proxy.

### BIT-211 · Activación de empresa por su cuenta dueña (fase 1)

- **Qué se hizo:** se añadió una ruta segura para que la cuenta dueña active su propia empresa con la sesión de cuenta que ya tiene. Se conserva la ruta existente para quien ya está dentro de una empresa.
- **Cómo se hizo:** `RestOwnershipIntegrationTest` comprueba activación del dueño y denegación al apuntar a una empresa ajena. **ROJO:** `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp -pl company-management/company-management-infra -am -Dtest=RestOwnershipIntegrationTest -Dsurefire.failIfNoSpecifiedTests=false test` → 18 pruebas, 2 fallidas con 404. La ruta nueva valida cuenta y empresa por separado y el servicio comprueba que `Company.publicAccountId` coincida. **VERDE:** el mismo comando → 18 pruebas, BUILD SUCCESS.
- **Afectaciones:** API: nueva ruta `POST /api/v1/accounts/{publicAccountId}/companies/{targetCompanyId}/activation`, protegida por sesión y permiso de cuenta; la ruta de empresa no cambia. Eventos: la activación sigue escribiendo el mismo evento `company.activated`. Datos: no hay migración. ERR-102 queda resuelto.

### BIT-212 · El selector deja activar la empresa propia (fase 2)

- **Qué se hizo:** el selector ofrece «Activar empresa» al dueño, vuelve a cargar su estado y explica al personal que debe pedir a la persona dueña que active la empresa. El alta inicial también usa la ruta de activación por cuenta.
- **Cómo se hizo:** prueba ROJA con `npm exec vitest run src/auth/CompanyPickerView.test.tsx src/api/companyManagement.test.ts` → 34 pruebas, 3 fallidas por CTA/mensaje/ruta ausentes. VERDE con el mismo comando → 34 de 34. `npm run build` → BUILD SUCCESS.
- **Afectaciones:** interfaz y API frontend para sesiones de cuenta. No cambia la selección de empresa activa ni las rutas del staff; el botón solo existe para una empresa `OWNER` no activa. ERR-102 queda resuelto de extremo a extremo.

### BIT-213 · API frontend para aceptar invitaciones de personal

- **Qué se hizo:** se agregaron tipos y llamadas frontend para consultar la invitación y aceptarla, tanto con contraseña nueva como con el token de una cuenta existente.
- **Cómo se hizo:** `companyManagement.test.ts` comprueba la ruta, el cuerpo opcional y la autenticación en ambos recorridos. En la ejecución combinada `npm exec vitest run src/auth/EmployeeInvitationView.test.tsx src/api/companyManagement.test.ts src/auth/CompanyPickerView.test.tsx`, las pruebas de API pasan (9); la vista aún está en ROJO con 4 fallas mientras se implementa.
- **Afectaciones:** solo contrato frontend; coincide con las dos formas del `POST /employee-invitations/{code}/acceptance` existente. No cambia el backend.

### BIT-214 · Aceptación de invitaciones para el personal (fase 3)

- **Qué se hizo:** se conectó `/activar-acceso?codigo=…`, el enlace del correo. La pantalla muestra negocio, acceso y correo. Si la persona ya tiene cuenta, inicia sesión con el login común antes de aceptar; si no, crea su cuenta al aceptar y luego inicia sesión con las mismas credenciales. Un error de login posterior a crear la cuenta lleva al login normal, porque el enlace ya se consumió.
- **Cómo se hizo:** `EmployeeInvitationView.test.tsx` cubre ambos flujos, contraseñas distintas, enlace vencido y recuperación si el login falla tras aceptar. **ROJO:** la vista mínima con 4 pruebas → 4 fallidas; la prueba de recuperación también falló antes de atender el enlace de un solo uso. **VERDE:** `npm exec vitest run src/auth/EmployeeInvitationView.test.tsx src/api/companyManagement.test.ts src/auth/CompanyPickerView.test.tsx` → 41 de 41; `npm run build` → BUILD SUCCESS.
- **Afectaciones:** frontend; usa las rutas de invitación existentes y el mismo `/api/v1/auth/login` de dueños y personal. No cambia el backend ni el contrato. ERR-103 queda resuelto.

### BIT-215 · Contratos y línea base para activar por cuenta (fase 4)

- **Qué se hizo:** OpenAPI y matriz declaran la activación desde la cuenta con el mismo permiso `companies.activate`; la línea base sube a 148 operaciones. La matriz aclara que `OWNER` y `MEMBER` son relaciones por empresa y usan el mismo login.
- **Cómo se hizo:** `OpenApiContractTest` cubre la ruta generada, el contrato y permiso. **ROJO:** antes de documentar, 3 pruebas, 2 fallidas porque la operación faltaba. **VERDE:** `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp -pl company-management/company-management-infra -am -Dtest=OpenApiContractTest -Dsurefire.failIfNoSpecifiedTests=false test` → 3/3. `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp -pl jcomercy-architecture -am -Dtest=ContractBaselineTest -Dsurefire.failIfNoSpecifiedTests=false test` → 1/1. La corrida de arquitectura sin `-am` falló por módulos del reactor no instalados; al incluir dependencias con `-am`, pasó.
- **Afectaciones:** contrato OpenAPI pasa de 147 a 148 operaciones; se actualizan el documento Markdown de API, la matriz RBAC y la línea base. ERR-104 queda resuelto.

### ERR-104 · La ruta de activación por cuenta no figura en OpenAPI ni en la línea base de contratos

- **De qué trata:** la API implementa la activación de una empresa desde una cuenta dueña, pero la especificación publicada y la matriz de contratos todavía solo describen la ruta por sesión de empresa.
- **Cuándo se manifiesta:** al comparar OpenAPI generado con el YAML del repo; también falta una fila en la línea base de las operaciones documentadas.
- **Cómo mitigarlo:** OpenAPI y la matriz documentan la ruta con `companies.activate`; la línea base la incluye entre las operaciones contractuales.
- **Estado:** RESUELTO (BIT-215; OpenAPI 3/3 y línea base 1/1).

### BIT-216 · Actualización del conteo de rutas de la aplicación única (ROJO)

- **Qué se hizo:** la suite completa de Maven detectó que el contrato integrado ya contiene 148 operaciones, pero el smoke de `jcomercy-app` aún esperaba 147.
- **Cómo se hizo:** `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp test` → BUILD FAILURE tras 2 min 44 s en `ContractAcrossTheMonolithIntegrationTest.everythingServedIsInTheContractsAndNothingWasLost`, con `Expected size: 147 but was: 148`. Las demás pruebas ejecutadas antes en company-management, inventario y ventas no fallaron.
- **Afectaciones:** solo la expectativa de conteo del smoke integrado; las rutas y permisos permanecen iguales al contrato actualizado. Se registra ERR-105.

### BIT-218 · Validación final del flujo de dueños, personal y contratos

- **Qué se hizo:** se actualizó el smoke del monolito a 148 operaciones contractuales y 77 implementadas (44 company-management, 27 inventario, 6 ventas), y se sincronizó la ADR. Se cerró ERR-105. El informe TDD documenta journeys, checkpoints y resultados.
- **Cómo se hizo:** **ROJO:** `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp test` → BUILD FAILURE en `ContractAcrossTheMonolithIntegrationTest`: 147 esperadas, 148 reales. **VERDE focalizado:** `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp -pl jcomercy-app -am -Dtest=ContractAcrossTheMonolithIntegrationTest -Dsurefire.failIfNoSpecifiedTests=false test` → BUILD SUCCESS. **Suite completa repetida:** `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp test` → BUILD SUCCESS, 628 pruebas, 0 fallas, 0 errores, 14 omitidas. Frontend: `npm run test:coverage` → 23 archivos, 303 pruebas, 97.23% sentencias, 90.9% ramas, 98.33% funciones y 99.47% líneas en las rutas incluidas; `npm run lint` y `npm run build` terminaron correctamente. `npm audit --omit=dev --audit-level=high` reportó 0 vulnerabilidades; la auditoría completa encontró dos avisos altos en dependencias de desarrollo (ERR-106).
- **Afectaciones:** prueba integrada de contrato, ADR, configuración de cobertura y documentación de validación. El proceso local que conserva la base H2 sigue sin reiniciarse.

### ERR-105 · El smoke de la aplicación única espera el conteo contractual anterior

- **De qué trata:** el recorrido contractual del monolito integrado usa 147 como cantidad fija, pero la activación por cuenta elevó el OpenAPI de 147 a 148 operaciones.
- **Cuándo se manifiesta:** `ContractAcrossTheMonolithIntegrationTest.everythingServedIsInTheContractsAndNothingWasLost` al comparar rutas implementadas y declaradas.
- **Cómo mitigarlo:** el smoke ahora espera 148 operaciones en los contratos y 77 rutas implementadas.
- **Estado:** RESUELTO (BIT-218; suite Maven completa: 628 pruebas, sin fallas).

### ERR-106 · Dependencias de desarrollo del frontend con dos avisos de severidad alta

- **De qué trata:** `npm audit` reporta vulnerabilidades altas en `vite` y `source-map-js`, ambas dentro de dependencias de desarrollo; la auditoría de dependencias de producción no reporta vulnerabilidades.
- **Cuándo se manifiesta:** al revisar todas las dependencias del frontend con `npm audit --audit-level=high`; afecta herramientas de desarrollo y no el bundle/runtime de producción.
- **Cómo mitigarlo:** mantener Vite fuera de redes no confiables y planificar la actualización compatible de dependencias de desarrollo.
- **Estado:** ABIERTO.

### BIT-219 · Forma real de respuesta para la activación de empresa

- **Qué se hizo:** OpenAPI ahora declara `Company` para las dos rutas de activación de empresa; el documento Markdown muestra el cuerpo que devuelve `CompanyDto`.
- **Cómo se hizo:** **ROJO:** `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp -pl company-management/company-management-infra -am -Dtest=OpenApiContractTest -Dsurefire.failIfNoSpecifiedTests=false test` → falla porque esperaba `#/components/schemas/Company` y encontró `LifecycleResponse`. **VERDE focalizado:** tras actualizar YAML y Markdown, la misma orden → `BUILD SUCCESS`, 3 de 3 pruebas. **Suite completa final:** `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp test` → `BUILD SUCCESS`, 628 pruebas, 0 fallas, 0 errores, 14 omitidas.
- **Afectaciones:** solo contrato/documentación; no cambia el código de ejecución ni la persistencia.

### ERR-107 · El OpenAPI describía una respuesta de activación distinta a la real

- **De qué trata:** ambos controladores devuelven `CompanyDto`, mientras que las dos operaciones de activación declaraban `LifecycleResponse`.
- **Cuándo se manifiesta:** al comparar la respuesta 200 generada por Spring y el contrato versionado.
- **Cómo mitigarlo:** se actualizan ambas respuestas documentadas a `Company` y se valida el `$ref` con una prueba de contrato.
- **Estado:** RESUELTO (BIT-219; OpenAPI 3/3).

### BIT-220 · Journeys de alta con matriz y almacén opcional (ROJO)

- **Qué se hizo:** se añadieron dos pruebas HTTP del alta: matriz para la cuenta dueña con almacén opcional y alta con almacén propio de la matriz. Ambas comprueban que el dueño entra con alcance de sucursal y permisos completos.
- **Cómo se hizo:** **ROJO válido:** `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp -pl jcomercy-app -am -Dtest=CompanyOnboardingIntegrationTest -Dsurefire.failIfNoSpecifiedTests=false test` → 2 pruebas, 2 fallas `404` porque `/api/v1/accounts/{publicAccountId}/company-onboarding` aún no existe. Una primera corrida tuvo error de compilación en una cadena de prueba; se corrigió antes del ROJO válido. Todavía no se modificó código de producción.
- **Afectaciones:** el contrato de alta deberá crear empresa y matriz como una operación segura ante reintentos, y admitir la decisión del almacén propio; no hay migración prevista.

### BIT-221 · Alta del dueño crea y activa la matriz (VERDE)

- **Qué se hizo:** se agregó el alta orquestada de empresa, matriz y almacén propio opcional. La matriz queda activa para que el dueño reciba su sucursal al entrar; el almacén se crea y activa solo cuando se solicita.
- **Cómo se hizo:** `CompanyOnboardingController` protege la ruta por sesión de cuenta, propiedad y permiso `companies.create`; `CompanyOnboardingService` coordina los servicios existentes en una transacción y respeta la `Idempotency-Key`. Los datos fiscales de la empresa y el domicilio/nombre/teléfono de matriz se reciben por separado. **ROJO previo:** BIT-220, 2 fallas 404 por ruta inexistente. **VERDE:** `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp -pl jcomercy-app -am -Dtest=CompanyOnboardingIntegrationTest -Dsurefire.failIfNoSpecifiedTests=false test` → 2 pruebas, 0 fallas, `BUILD SUCCESS`; valida alta sin almacén, almacén activo de matriz, activación de empresa y token del dueño con sucursal y `*`.
- **Afectaciones:** nuevo endpoint `/api/v1/accounts/{publicAccountId}/company-onboarding`; requiere actualizar OpenAPI, el formulario de registro y la línea base de contratos en fases posteriores. No requiere migración.

### BIT-222 · Formulario solicita almacén propio y usa onboarding (ROJO)

- **Qué se hizo:** se añadieron pruebas frontend para enviar la decisión de almacén propio y llamar la nueva ruta de alta con datos de empresa y matriz.
- **Cómo se hizo:** `companyManagement.test.ts` verifica URL, token, clave de idempotencia y payload; `CompanyPickerView.test.tsx` verifica la casilla y los datos enviados. **ROJO válido:** `./docker-node.sh npm test -- --run src/api/companyManagement.test.ts src/auth/CompanyPickerView.test.tsx` → 2 archivos con falla, 2 pruebas fallidas (export de API ausente y casilla no encontrada), 38 pasan.
- **Afectaciones:** falta conectar el formulario del selector al nuevo endpoint; sin cambio de producción todavía.

### BIT-223 · Registro aclara datos de matriz y almacén propio (VERDE)

- **Qué se hizo:** el registro envía empresa, matriz y la decisión de almacén en la misma llamada; el teléfono y domicilio capturados se asignan a la matriz. La casilla no seleccionada conserva el alta sin almacén.
- **Cómo se hizo:** se creó el tipo/payload del onboarding, su cliente HTTP y se conectó el formulario del selector; se agregó foco visual del checkbox con el azul del sistema y una sola acción primaria. **ROJO previo:** BIT-222, 2 fallas de endpoint y casilla. **VERDE:** `./docker-node.sh npm test -- --run src/api/companyManagement.test.ts src/auth/CompanyPickerView.test.tsx` → 2 archivos, 40 pruebas pasan; `./docker-node.sh npm run lint` → 0 advertencias y 0 errores.
- **Afectaciones:** las altas frontend nuevas llaman `/company-onboarding`; no cambia el inicio de sesión ni el alta de personal.

### BIT-224 · Edición de empresa y matriz (ROJO)

- **Qué se hizo:** se añadió un journey HTTP autenticado que registra a una dueña, activa la empresa y trata de editar razón/nombre comercial y domicilio de la empresa y de la matriz.
- **Cómo se hizo:** `CompanyOnboardingIntegrationTest.ownerCanReadAndUpdateCompanyAndHeadOfficeSettings` usa la sesión de empresa con `*`, manda cambios al futuro `PATCH /companies/{id}` y `PATCH /companies/{id}/branches/{branchId}`, y espera el perfil persistido. **ROJO válido:** `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp -pl jcomercy-app -am -Dtest=CompanyOnboardingIntegrationTest -Dsurefire.failIfNoSpecifiedTests=false test` → 3 journeys; el nuevo falla con 405 al intentar editar empresa porque la ruta no existe (2 anteriores pasan).
- **Afectaciones:** la gestión de perfiles requiere ampliar los métodos de dominio/servicio y las operaciones REST; sin código de producción agregado en esta fase.

### BIT-225 · API permite guardar datos de empresa y matriz (VERDE)

- **Qué se hizo:** se implementaron `PATCH /api/v1/companies/{id}` para los datos fiscales y de contacto de la empresa, y `PATCH /api/v1/companies/{id}/branches/{branchId}` para nombre, contacto, zona horaria y domicilio de la sucursal.
- **Cómo se hizo:** métodos de actualización en dominio `Company` y `Branch`, guardado por sus servicios de aplicación y rutas protegidas por `companies.update` y `branches.update`; la prueba usa el dueño con permiso `*`. **ROJO:** BIT-224, la primera ruta respondía 405. **VERDE:** `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp -pl jcomercy-app -am -Dtest=CompanyOnboardingIntegrationTest -Dsurefire.failIfNoSpecifiedTests=false test` → 3 pruebas, 0 fallas, `BUILD SUCCESS`; verifica respuesta y valores consultados desde la persistencia.
- **Afectaciones:** amplía los permisos REST y DTOs de company-management; aún requiere contrato OpenAPI, cliente y pantalla frontend. No requiere migración de base.

### BIT-226 · Pruebas frontend para configuración y permisos de acceso (ROJO)

- **Qué se hizo:** se añadieron pruebas al cliente API para consultar/actualizar perfiles y al mapa de navegación para exponer configuración solo a quien tenga acceso a datos de empresa o sucursal.
- **Cómo se hizo:** `companyManagement.test.ts` comprueba rutas, método, token y cuerpo; `routes.test.ts` espera «Configuración» con `branches.read` y la oculta a `sales.create`. **ROJO válido:** `./docker-node.sh npm test -- --run src/api/companyManagement.test.ts src/app/routes.test.ts` → 3 pruebas fallidas por helpers/API y ruta ausentes; 11 pasan.
- **Afectaciones:** requiere clientes de perfil, navegación protegida y pantalla de configuración; no hay producción nueva todavía.

### BIT-227 · Journey de configuración para la dueña (ROJO)

- **Qué se hizo:** se agregó un recorrido de aplicación que entra como dueña, abre Configuración, cambia el nombre comercial y de matriz y guarda ambos perfiles.
- **Cómo se hizo:** `App.test.tsx` responde los perfiles de empresa/matriz en el backend simulado; la prueba comprueba la vista, confirmación y PATCH de ambas rutas. **ROJO válido:** `./docker-node.sh npm test -- --run src/api/companyManagement.test.ts src/app/routes.test.ts src/App.test.tsx` → 3 archivos, 4 pruebas fallan (helpers ausentes, navegación y pantalla ausentes), 22 pasan.
- **Afectaciones:** completar la vista y navegación, formularios y carga/guardado con el token de empresa.

### BIT-228 · Pantalla Configuración de empresa y sucursal (VERDE)

- **Qué se hizo:** se agregó «Configuración» a la navegación autorizada, con pestañas separadas para datos de empresa y sucursal activa. El dueño puede consultar y guardar perfiles; el personal solo ve las secciones autorizadas por `companies.*` o `branches.*`.
- **Cómo se hizo:** nuevos helpers HTTP y tipos de DTO; `CompanySettingsView` tiene carga, reintento, campos etiquetados, foco visible, estado de guardado, éxito/error y controles de solo lectura; los ajustes se muestran en paneles progresivos para conservar una acción primaria visible. **ROJO:** BIT-226 y BIT-227. **VERDE:** `./docker-node.sh npm test -- --run src/api/companyManagement.test.ts src/app/routes.test.ts src/App.test.tsx` → 3 archivos, 26 pruebas pasan, incluye guardar ambos perfiles desde la aplicación; `./docker-node.sh npm run lint` → 0 avisos/errores; `./docker-node.sh npm run build` → TypeScript y Vite correctos.
- **Afectaciones:** añade la ruta frontend `/configuracion` y consume GET/PATCH company-management. La pantalla de sucursal edita la sucursal activa; si la cuenta tiene varias, se selecciona en el control superior.

### BIT-229 · Contrato para onboarding y actualización de perfiles (ROJO)

- **Qué se hizo:** se añadió una aserción de contrato para el endpoint de alta de empresa/matriz con almacén opcional.
- **Cómo se hizo:** `OpenApiContractTest` comprueba la ruta, el permiso `companies.create` y el esquema request; la prueba existente de respuestas de contratos detectó los PATCH de empresa y sucursal recién implementados. **ROJO válido:** `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp -pl company-management/company-management-infra -am -Dtest=OpenApiContractTest -Dsurefire.failIfNoSpecifiedTests=false test` → 4 pruebas, 2 fallas: falta la ruta de onboarding; PATCH de empresa y matriz no declaran 400/415.
- **Afectaciones:** sincronizar OpenAPI y guía Markdown con el endpoint, las peticiones completas y los errores HTTP; actualizar línea base y conteo del monolito por una operación nueva.

### BIT-230 · Contratos y conteo del monolito al día (VERDE)

- **Qué se hizo:** OpenAPI y guía Markdown describen el registro con matriz y almacén opcional, más los PATCH de perfiles que se implementaron. La verificación integrada ahora lee los tres OpenAPI del classpath, por lo que no depende de una línea base externa ausente en este checkout; cuenta 149 operaciones documentadas y 80 implementadas.
- **Cómo se hizo:** se añadieron esquemas de request/response, permisos y errores 400/415; se precisó que la matriz queda activa mientras la empresa requiere activación por cuenta; el smoke integrado cuenta operaciones directamente de los contratos. **ROJO:** BIT-229, 2 fallas (faltaba onboarding; faltaban 400/415 para perfiles). **VERDE:** `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp -pl company-management/company-management-infra -am -Dtest=OpenApiContractTest -Dsurefire.failIfNoSpecifiedTests=false test` → 4/4; `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp -pl jcomercy-app -am -Dtest=ContractAcrossTheMonolithIntegrationTest -Dsurefire.failIfNoSpecifiedTests=false test` → 2/2; el contrato total es 149 y el monolito publica 80 operaciones declaradas.
- **Afectaciones:** cambia documentación OpenAPI y conteo de cobertura contractual. Sin cambios de persistencia.

### BIT-231 · Línea base contractual para onboarding de matriz (ROJO → VERDE)

- **Qué se hizo:** se verificó la línea base arquitectónica tras agregar el endpoint de onboarding; detectaba 148 operaciones y omitía `POST /api/v1/accounts/{publicAccountId}/company-onboarding`.
- **Cómo se hizo:** **ROJO:** `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp test` → `BUILD FAILURE` en `ContractBaselineTest` (1 falla): 149 operaciones en OpenAPI frente a 148 esperadas y falta la fila de onboarding. Al elevar la expectativa a 149, la prueba focalizada también falla porque falta esa fila.
- **VERDE:** se ajustaron la expectativa y el nombre de la prueba a 149, y se agregó la fila de onboarding ordenada en la línea base. `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp -pl jcomercy-architecture -am -Dtest=ContractBaselineTest -Dsurefire.failIfNoSpecifiedTests=false test` → `BUILD SUCCESS`, 1 prueba aprobada.
- **Afectaciones:** sincroniza la prueba arquitectónica y `baseline-contratos.tsv` con la operación ya documentada; sin cambios de API ni persistencia.

### BIT-232 · Verificación integral del plan TDD

- **Qué se hizo:** se repitieron las verificaciones de todo el monorepo y se dejó el informe de etapas, commits, contratos y límites de E2E en `documentacion/informe-tdd-alta-matriz-y-configuracion.md`.
- **Cómo se hizo:** `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp test` → `BUILD SUCCESS`; 2,375 pruebas Surefire, 0 fallas, 0 errores y 14 omitidas. `./docker-node.sh npm run test:coverage` → 23 archivos, 307 pruebas; 97.29% sentencias, 90.9% ramas, 98.46% funciones, 99.48% líneas. `./docker-node.sh npm run lint` → sin errores/avisos; `./docker-node.sh npm run build` → correcto. No existe runner browser E2E configurado para este flujo; se usaron pruebas Vitest de aplicación/componentes y pruebas de integración Spring.
- **Afectaciones:** solo documentación de verificación. El servidor local en uso no se reinició, por lo que su backend aún necesita reinicio para cargar el código actualizado; sus datos H2 en memoria se conservaron.

### BIT-233 · Tipos físicos de ubicación del almacén (ROJO)

- **Qué se hizo:** se añadieron pruebas de dominio para distinguir contenedores físicos (sección, pasillo, anaquel y estante) de ubicaciones que reciben existencias (nivel y espacio de almacenamiento).
- **Cómo se hizo:** `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp -pl inventory/inventory-domain -am -Dtest=LocationKindTest -Dsurefire.failIfNoSpecifiedTests=false test` → ROJO de compilación esperado: `LocationKind` aún no existe.
- **Afectaciones:** el dominio aún no cambia; la etapa VERDE agregará tipo de ubicación con valor por defecto compatible para las ubicaciones actuales.

### BIT-234 · Tipos físicos de ubicación del almacén (VERDE)

- **Qué se hizo:** el dominio distingue espacios estructurales de las ubicaciones que sí pueden guardar existencias. Las ubicaciones existentes se interpretan como `STORAGE`.
- **Cómo se hizo:** se creó `LocationKind` y se integró al agregado conservando el constructor anterior. `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp -pl inventory/inventory-domain -am -Dtest=LocationKindTest -Dsurefire.failIfNoSpecifiedTests=false test` → 2 pruebas pasan.
- **Afectaciones:** cambios de dominio compatibles con datos/clientes previos; persistencia y validación jerárquica quedan para ciclos TDD siguientes.

### BIT-235 · Persistencia de tipo físico de ubicación (ROJO)

- **Qué se hizo:** se añadió un journey de integración que solicita una sección y espera recuperarla como tal, además de comprobar que solicitudes anteriores sigan clasificándose como almacenamiento.
- **Cómo se hizo:** `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp -pl inventory/inventory-infra -am -Dtest=WarehouseLocationListIntegrationTest -Dsurefire.failIfNoSpecifiedTests=false test` → ROJO: el API devuelve `STORAGE` para una sección solicitada como `SECTION`.
- **Afectaciones:** contrato REST y persistencia de `warehouse_location`; la migración debe asignar `STORAGE` a datos previos.

### BIT-236 · Persistencia de tipo físico de ubicación (VERDE)

- **Qué se hizo:** las ubicaciones aceptan `kind` en el API, se persiste en `inventory.warehouse_location.location_kind` y una migración deja los registros existentes en `STORAGE`. Los nodos terminales solo aceptan existencias; no se permite crear hijos debajo de un nodo terminal.
- **Cómo se hizo:** se amplió dominio, servicio, entidad, adaptador y controlador; se agregó V013. `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp -pl inventory/inventory-infra -am -Dtest=WarehouseLocationListIntegrationTest -Dsurefire.failIfNoSpecifiedTests=false test` → 8/8 pasan, incluido el journey persistir/leer.
- **Afectaciones:** se agrega el campo REST `kind` con default `STORAGE`; esquema actualizado de forma compatible. Los formularios anteriores siguen creando ubicaciones de almacenamiento.

### BIT-237 · Detalle físico del almacén (ROJO)

- **Qué se hizo:** se añadió una prueba frontend para abrir el detalle del almacén y reconocer la estructura física y el contenido por ubicación.
- **Cómo se hizo:** `./docker-node.sh npm test -- --run src/warehouses/WarehousesView.test.tsx` → ROJO: la vista no ofrece la acción «Ver almacén» ni un detalle de organización.
- **Afectaciones:** el frontend necesitará presentar la jerarquía existente, estados vacíos y mercancía respetando permisos de lectura.

### BIT-238 · Detalle físico del almacén (VERDE)

- **Qué se hizo:** cada almacén abre un detalle jerárquico con secciones, pasillos, anaqueles y espacios; en ubicaciones terminales muestra productos y cantidades cuando la sesión tiene permiso de leer existencias. La persona puede mostrar/ocultar códigos y la preferencia queda en su navegador.
- **Cómo se hizo:** se reusaron los endpoints de ubicaciones, saldos y productos; el formulario agrega tipo y padre. `./docker-node.sh npm test -- --run src/warehouses/WarehousesView.test.tsx` → 5/5; `./docker-node.sh npm run build` → correcto; `./docker-node.sh npm run lint` → 0 avisos/errores.
- **Afectaciones:** se amplían tipos REST frontend; la lectura de saldos/productos solo se consulta con `inventory.stock.read`; preferencias de presentación se guardan por `accountId` en localStorage.

### BIT-239 · Dominio de asientos de doble partida (ROJO)

- **Qué se hizo:** se establecieron pruebas del dominio contable: aceptar un asiento equilibrado con dimensión de sucursal y rechazar descuadres, importes negativos o una línea con debe y haber simultáneos.
- **Cómo se hizo:** `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp -pl accounting/accounting-domain -am -Dtest=JournalEntryTest -Dsurefire.failIfNoSpecifiedTests=false test` → ROJO de compilación esperado: faltan `JournalEntry` y `JournalLine`. Se inició el módulo `accounting` con límites domain/application/infra.
- **Afectaciones:** se crea un bounded context separado, registrado en Maven; las fases siguientes añadirán persistencia y API dentro de su propio esquema.

### BIT-240 · Dominio de asientos de doble partida (VERDE)

- **Qué se hizo:** se añadieron líneas de asiento con sucursal opcional y validación de debe/haber, además del agregado que calcula totales y rechaza asientos descuadrados.
- **Cómo se hizo:** `JournalLine` y `JournalEntry` quedan en accounting-domain; `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp -pl accounting/accounting-domain -am -Dtest=JournalEntryTest -Dsurefire.failIfNoSpecifiedTests=false test` → 3/3 pasan.
- **Afectaciones:** la base de reglas contables no depende de Spring ni de infraestructura. La fecha no valida aún el período; se agrega en la aplicación.

### BIT-241 · Períodos contables (ROJO)

- **Qué se hizo:** se añadió una prueba que impide crear un período cuya fecha final anteceda a su inicio.
- **Cómo se hizo:** `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp -pl accounting/accounting-domain -am -Dtest=AccountingPeriodTest -Dsurefire.failIfNoSpecifiedTests=false test` → ROJO de compilación: aún no existe `AccountingPeriod`.
- **Afectaciones:** será una regla del dominio contable y la aplicación evitará publicar asientos fuera de períodos abiertos.

### BIT-242 · Catálogo contable y períodos (VERDE)

- **Qué se hizo:** se implementaron los tipos de cuenta (activo, pasivo, capital, ingreso y gasto), validación de código y nombre, períodos con fechas válidas y consulta de pertenencia a período abierto.
- **Cómo se hizo:** `Account`, `AccountType` y `AccountingPeriod`; `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp -pl accounting/accounting-domain -am -Dtest='JournalEntryTest,AccountingPeriodTest' -Dsurefire.failIfNoSpecifiedTests=false test` → 4/4 pasan.
- **Afectaciones:** la aplicación podrá validar asientos contra períodos; la persistencia y permisos siguen pendientes.

### BIT-243 · Protección del API contable (ROJO)

- **Qué se hizo:** se añadieron pruebas REST para impedir un asiento descuadrado y una operación desde una empresa ajena.
- **Cómo se hizo:** `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp -pl accounting/accounting-infra -am -Dtest=AccountingControllerTest -Dsurefire.failIfNoSpecifiedTests=false test` → ROJO: el controlador acepta líneas descuadradas si el servicio de persistencia las reporta, y se observó que la solicitud inválida se valida antes de autorización.
- **Afectaciones:** autenticación, permisos por empresa y validación de dominio deben aplicarse antes de confirmar asientos.

### BIT-244 · Libro contable operativo (VERDE)

- **Qué se hizo:** se creó el esquema `accounting` y API para catálogo de cuentas, períodos abiertos/cierre, asientos manuales equilibrados, lista de asientos y balanza por fechas. Cada asiento guarda moneda, usuario, folio, llave de idempotencia y sucursal por línea; permisos y empresa del token se revisan.
- **Cómo se hizo:** servicio transaccional con JDBC, controlador REST, migración Flyway y registro del módulo en la aplicación. `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp -pl accounting/accounting-infra -am -Dtest='AccountingControllerTest,JournalEntryTest,AccountingPeriodTest' -Dsurefire.failIfNoSpecifiedTests=false test` → 6 pruebas pasan; `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp -pl jcomercy-app -am -DskipTests package` → BUILD SUCCESS.
- **Afectaciones:** módulo dueño del esquema `accounting`, separado de inventario y ventas. No genera CFDI, calcula impuestos ni habla con SAT/PAC; los asientos se registran manualmente. No se conectaron eventos de venta/inventario porque sus contratos actuales no llevan desglose fiscal ni suficiente costo para automatizar asientos fiables.

### BIT-245 · Navegación del módulo contable (ROJO)

- **Qué se hizo:** se añadieron pruebas para mostrar Contabilidad según permiso y resolver su ruta directa.
- **Cómo se hizo:** `./docker-node.sh npm test -- --run src/app/routes.test.ts` → ROJO: la navegación y el enrutador aún no conocen la ruta `contabilidad`.
- **Afectaciones:** la nueva pantalla debe quedar oculta para personal sin `accounting.read` y bloquear el acceso directo sin permiso.

### BIT-246 · Flujo frontend del libro contable (ROJO)

- **Qué se hizo:** se añadió una prueba de interfaz para crear una cuenta desde el módulo contable y recibir confirmación.
- **Cómo se hizo:** `./docker-node.sh npm test -- --run src/accounting/AccountingView.test.tsx` → ROJO: no existe `AccountingView`.
- **Afectaciones:** la pantalla debe consumir la API contable autenticada y ofrecer estados de carga/error además del formulario.

### BIT-247 · Reversos e informes básicos (ROJO)

- **Qué se hizo:** se amplió el journey contable para verificar balance general sencillo y reversión trazable de un asiento publicado.
- **Cómo se hizo:** `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp -pl jcomercy-app -am -Dtest=AccountingLedgerIntegrationTest -Dsurefire.failIfNoSpecifiedTests=false test` → ROJO: el API aún no expone el balance general (`404`).
- **Afectaciones:** la reversión debe conservar el asiento original, publicar las líneas opuestas y actualizar los informes operativos.

### BIT-248 · Incluir asientos revertidos en informes (ROJO)

- **Qué se hizo:** el journey ahora exige que un reverso deje el asiento original señalado como revertido, conserve ambos movimientos históricos y netee el balance general a cero.
- **Cómo se hizo:** repetición de `AccountingLedgerIntegrationTest` → ROJO en balanza: el informe omitía el asiento original al marcarlo `REVERSED`.
- **Afectaciones:** los informes deben sumar publicaciones históricas independientemente de que estén revertidas; su estado sirve para explicar el historial, no para borrar el efecto original.

### BIT-249 · Informes, equivalencias y reversos contables (VERDE)

- **Qué se hizo:** se agregaron equivalencias de cuenta, mayor por cuenta, balance general, estado de resultados y reversos. Las pólizas originales y sus reversos se incluyen en los informes, para conservar el historial y su efecto neto.
- **Cómo se hizo:** migración V002 para equivalencias; API protegida por empresa/permisos; reverso transaccional con póliza compensatoria. `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp -pl jcomercy-app -am -Dtest='AccountingControllerTest,AccountingLedgerIntegrationTest,JournalEntryTest,AccountingPeriodTest' -Dsurefire.failIfNoSpecifiedTests=false test` → BUILD SUCCESS, incluye el recorrido real H2, migraciones V001/V002, informes y reversal.
- **Afectaciones:** `REVERSED` identifica el origen corregido pero no elimina sus líneas de los libros; se publica un contraasiento para que el impacto neto sea cero.

### ERR-111 · Los informes omitían el asiento original tras revertirlo

- **De qué trata:** al marcar el asiento original como `REVERSED`, las consultas de reportes filtraban solo `POSTED`, y dejaban fuera las líneas del original.
- **Cuándo se manifiesta:** al revertir una póliza y luego consultar balanza o balance general: el reporte reflejaba únicamente el contraasiento.
- **Cómo mitigarlo:** publicar siempre el reverso en un período abierto. **Resuelto:** balanza, balance general, estado de resultados y mayor consideran todos los asientos publicados, incluso si su original está marcado `REVERSED`; integración confirma que el neto se conserva (BIT-249).
- **Estado:** RESUELTO (BIT-249).

### BIT-250 · Navegación y pantalla contable (VERDE)

- **Qué se hizo:** se habilitó «Contabilidad» con permiso `accounting.read`; su vista permite crear cuentas, períodos y asientos con varias líneas y dimensión sucursal; consultar balanza y estados financieros; y configurar equivalencias. Los códigos se usan solo para identificadores, con tablas desplazables en móvil.
- **Cómo se hizo:** se añadieron funciones de API, pantalla y rutas; `./docker-node.sh npm test -- --run src/app/routes.test.ts src/accounting/AccountingView.test.tsx` → 4/4; `./docker-node.sh npm run build` → correcto; `./docker-node.sh npm run lint` → 0 avisos/errores.
- **Afectaciones:** la navegación y acceso directo respetan permisos; los formularios esperan al menos dos cuentas activas y un período abierto para publicar.

### BIT-251 · Alcance y arquitectura documentados

- **Qué se hizo:** se documentaron reglas de cuentas/períodos/pólizas/reportes y el límite explícito sin CFDI, SAT, PAC ni contabilización automática; se actualizó la estructura Maven actual y el modelo de organización física del almacén.
- **Cómo se hizo:** `documentacion/diseno-modulo-contabilidad.md`, `documentacion/estructura-base-jcomercy.md` y `documentacion/modelo-datos-warehouse.md`.
- **Afectaciones:** fija la frontera entre `accounting` y el futuro `tax_mx_sat`; evita que operaciones manuales se presenten como cumplimiento fiscal. Las ubicaciones anteriores migran a `STORAGE`.

### BIT-252 · Evitar períodos contables solapados (ROJO)

- **Qué se hizo:** se amplió el journey real para exigir que la misma empresa no cree un período que se cruza en fechas con otro ya registrado.
- **Cómo se hizo:** `AccountingLedgerIntegrationTest` → ROJO: una segunda ventana temporal solapada todavía se acepta con `201 Created`.
- **Afectaciones:** un día contable debe pertenecer a un solo período para que cierre y consulta de pólizas no sean ambiguos.

### BIT-253 · Evitar períodos contables solapados (VERDE)

- **Qué se hizo:** el alta de período rechaza cualquier intervalo que se cruce con períodos ya registrados en esa empresa. El contraasiento toma un bloqueo de fila sobre el original para impedir dos reversos simultáneos.
- **Cómo se hizo:** validación transaccional en servicio y bloqueo de lectura en reversión. `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp -pl jcomercy-app -am -Dtest=AccountingLedgerIntegrationTest -Dsurefire.failIfNoSpecifiedTests=false test` → BUILD SUCCESS.
- **Afectaciones:** períodos y reversos quedan serializados por empresa/asiento; no cambia el contrato de alta salvo el error claro cuando hay fechas cruzadas.

### BIT-254 · Verificación de ruta frontend contable

- **Qué se hizo:** la prueba del mapa de servicios frontend incluye la API `accounting` y confirma que conserva la ruta relativa en el mismo origen.
- **Cómo se hizo:** ajuste de `src/api/services.test.ts` tras incorporar el módulo nuevo al mapa común de servicios.
- **Afectaciones:** fija el contrato de encaminamiento API para el módulo contable.

### BIT-255 · Contrato del monolito para accounting (ROJO)

- **Qué se hizo:** se actualizaron las pruebas arquitectónicas para exigir cuatro esquemas y 14 operaciones contables incluidas en OpenAPI.
- **Cómo se hizo:** `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp -pl jcomercy-app -am -Dtest='MonolithSmokeIntegrationTest,ContractAcrossTheMonolithIntegrationTest' -Dsurefire.failIfNoSpecifiedTests=false test` → Monolith smoke 6/6; contrato falla porque no existe `static/openapi-accounting-v1.yaml`.
- **Afectaciones:** la implementación contable requiere el mismo contrato verificable que el resto de módulos antes de completar la verificación final.

### BIT-256 · Contrato OpenAPI del módulo contable (VERDE)

- **Qué se hizo:** se publicó el contrato OpenAPI de las 14 operaciones contables y se registraron los cuatro esquemas/migraciones en la prueba de humo del monolito.
- **Cómo se hizo:** `static/openapi-accounting-v1.yaml` declara permisos, esquemas de solicitud, rutas de reportes y el límite sin CFDI/SAT/PAC. `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp -pl jcomercy-app -am -Dtest='MonolithSmokeIntegrationTest,ContractAcrossTheMonolithIntegrationTest' -Dsurefire.failIfNoSpecifiedTests=false test` → BUILD SUCCESS.
- **Afectaciones:** el contrato central ahora incluye Accounting; el conteo de operaciones API implementadas pasa de 80 a 94, con una cadena de seguridad compartida.

### BIT-257 · Verificación integral del plan TDD

- **Qué se hizo:** se cerró la verificación integral de la organización física de almacenes y del módulo operativo de contabilidad. La contabilidad permanece sin CFDI, timbrado ni integración PAC, según el alcance aprobado.
- **Cómo se hizo:** backend `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp test` → `BUILD SUCCESS`, 642 pruebas, 0 fallas, 0 errores, 14 omitidas; frontend `./docker-node.sh npm run test:coverage` → 24 archivos y 309 pruebas pasan, 97.29% sentencias, 90.9% ramas, 98.46% funciones y 99.48% líneas; `npm run lint` → cero advertencias/errores; `npm run build` → build de producción exitoso. No se reinició la aplicación local para conservar su base H2 en memoria.
- **Afectaciones:** evidencia de verificación para los cuatro módulos backend y el frontend. El proceso local que ya estaba activo todavía no carga los cambios de backend; reiniciarlo borraría los datos demo en memoria.

### BIT-258 · Carga de datos demo según variable de desarrollo

- **Qué se hizo:** se agregó una seed de arranque para cuenta dueña, empresa, matriz, almacén con ubicaciones, productos, existencias, precios y venta. Solo se activa cuando `JCOMERCY_DEVELOPMENT_SEED_ENABLED=enabled`; correo y contraseña son configurables y se documentaron en el `README`.
- **Cómo se hizo:** RED: commit `5a47e10` agrega la integración; con `enabled`, la consulta del titular esperaba 1 registro y obtuvo 0. GREEN: `DevelopmentDataSeeder` crea el recorrido mediante los servicios existentes, genera un token interno para completar la venta y omite la carga si el correo de seed ya existe. Prueba dirigida `DevelopmentSeedIntegrationTest` → 2/2 pasan; backend completo `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp test` → `BUILD SUCCESS`, 644 pruebas, 0 fallas, 0 errores, 14 omitidas. Tras empaquetar el JAR se reinició el backend con la variable `enabled`; el log confirma la carga y el login demo respondió 200 con una empresa.
- **Afectaciones:** al arrancar con la variable activa se agregan datos de prueba a los cuatro módulos operativos. No borra datos ni duplica la seed; el valor por defecto sigue siendo `disabled`. Esta instancia sirve en el puerto 8080. RabbitMQ no está disponible; los eventos permanecen pendientes en Outbox hasta que vuelva el broker.

### BIT-259 · Reparar el proxy del login y comprobar acceso demo

- **Qué se hizo:** se corrigió la conexión del frontend al backend después del reinicio; la dueña demo pudo entrar a la empresa y llegar a Contabilidad.
- **Cómo se hizo:** el API directo respondía 200, mientras `/api/v1/auth/login` a través del puerto 5173 respondía 502. Se detectó que el contenedor Vite tenía `APP_URL=http://host.docker.internal:8081`; se reinició el frontend con `APP_URL=http://host.docker.internal:8080`. El proxy respondió 200; en navegador se inició sesión con `demo@jcomercy.local` y apareció el selector con Comercio Semilla, luego cargó la pantalla Contabilidad.
- **Afectaciones:** vuelve a funcionar el enrutamiento `/api` del frontend local hacia el backend en 8080; no cambia el código del producto.

### ERR-114 · El proxy del frontend apuntaba al puerto anterior del backend y bloqueaba el inicio de sesión

- **De qué trata:** el contenedor del frontend conserva `APP_URL` al arrancar; apuntaba al puerto 8081, aunque el backend reiniciado escucha en 8080. La interfaz convertía el 502 del proxy en un mensaje genérico de acceso.
- **Cuándo se manifiesta:** al enviar credenciales válidas desde `http://localhost:5173`, mientras la API directa en `http://localhost:8080` responde correctamente.
- **Cómo mitigarlo:** reiniciar Vite con `APP_URL=http://host.docker.internal:8080`. **Resuelto:** el proxy de login devolvió 200 y se completó el acceso hasta la pantalla de Contabilidad (BIT-259).
- **Estado:** RESUELTO (BIT-259).

### ERR-113 · El nuevo API contable no estaba declarado en OpenAPI

- **De qué trata:** las rutas nuevas se servían desde la aplicación, pero no estaban en el conjunto de contratos API versionados.
- **Cuándo se manifiesta:** la prueba de contratos de monolito detecta rutas servidas que no están documentadas.
- **Cómo mitigarlo:** no desplegar el módulo hasta declarar rutas, permisos y cuerpos de solicitud. **Resuelto:** contrato `openapi-accounting-v1.yaml` y prueba del monolito de cuatro módulos pasan (BIT-256).
- **Estado:** RESUELTO (BIT-256).

### ERR-112 · La empresa podía crear períodos contables que se solapan

- **De qué trata:** el índice inicial solo evitaba períodos con fechas exactamente iguales, no intervalos cruzados.
- **Cuándo se manifiesta:** al crear dos períodos de una empresa cuyas fechas se intersectan parcialmente.
- **Cómo mitigarlo:** no registrar el nuevo período hasta corregir fechas. **Resuelto:** el servicio busca intersecciones antes del insert dentro de la transacción y devuelve validación de negocio (BIT-253).
- **Estado:** RESUELTO (BIT-253).

### ERR-109 · No existía configuración visible de empresa ni sucursales

- **De qué trata:** no había ruta frontend ni endpoints de actualización del perfil de empresa o sucursal.
- **Cuándo se manifiesta:** el dueño entraba a operar, pero no podía consultar o cambiar los datos de la empresa y de la matriz/sucursal.
- **Cómo mitigarlo:** la vista «Configuración» carga datos desde company-management y ofrece guardar empresa y sucursal activa con los permisos correspondientes. **Resuelto:** GET/PATCH de perfiles, vista responsive de formularios y journey de aplicación pasan (BIT-225 y BIT-228).
- **Estado:** RESUELTO (BIT-225, BIT-228; backend 3/3 journeys y frontend 26/26 pruebas dirigidas).

### ERR-110 · El registro no preguntaba si la matriz tenía almacén propio

- **De qué trata:** el formulario de empresa no capturaba decisión sobre almacén propio y no creaba un almacén ligado a la matriz.
- **Cuándo se manifiesta:** al dar de alta una empresa, no era posible preparar su almacén de matriz en el mismo flujo.
- **Cómo mitigarlo:** el formulario ahora pregunta «Esta matriz cuenta con almacén propio» y manda la respuesta al onboarding; si es sí, la API crea y activa el almacén propio. **Resuelto:** queda comprobado en el API y en el journey backend con almacén activo (BIT-221), y el formulario/API frontend pasan (BIT-223).
- **Estado:** RESUELTO (BIT-221 y BIT-223).

### ERR-108 · El alta no crea matriz y la sesión de la dueña queda sin sucursal

- **De qué trata:** el endpoint previo solo guardaba la empresa. `CompanyAccessService` añade al token de dueña exclusivamente las sucursales activas, por lo que con cero sucursales `branchIds` quedaba vacío.
- **Cuándo se manifiesta:** una dueña terminaba el alta, entraba a la empresa y abría Punto de venta; la interfaz informaba que no tenía sucursal asignada.
- **Cómo mitigarlo:** el alta orquestada crea y activa la matriz en la misma operación antes de permitir entrar. **Resuelto:** `CompanyOnboardingService` implementa el flujo; `CompanyOnboardingIntegrationTest` verifica la sucursal en el token.
- **Estado:** RESUELTO (BIT-221; 2 journeys de integración pasan).

### ERR-108 · El alta no crea matriz y la sesión de la dueña queda sin sucursal

- **De qué trata:** el endpoint actual solo guarda la empresa. `CompanyAccessService` añade al token de dueña exclusivamente las sucursales activas, por lo que con cero sucursales `branchIds` queda vacío.
- **Cuándo se manifiesta:** una dueña termina el alta, entra a la empresa y abre Punto de venta; la interfaz informa que no tiene sucursal asignada.
- **Cómo mitigarlo:** el flujo nuevo de alta debe crear y activar la matriz antes de permitir entrar a la operación.
- **Estado:** ABIERTO (BIT-220).

### ERR-109 · No existe configuración visible de empresa ni sucursales

- **De qué trata:** la navegación frontend no declara una ruta de configuración; company-management tampoco expone operaciones de actualización de perfil para empresa o sucursal. El controlador de sucursal solo crea, lista, consulta y activa.
- **Cuándo se manifiesta:** la dueña entra en la operación y no encuentra dónde consultar o cambiar datos de empresa/matriz.
- **Cómo mitigarlo:** agregar APIs de lectura/actualización con permiso y vistas de Configuración acotadas a la empresa dueña o a roles autorizados.
- **Estado:** ABIERTO.

### ERR-110 · El registro no pregunta si la matriz tiene almacén propio

- **De qué trata:** el formulario de empresa no captura una decisión sobre almacén propio y no crea un almacén ligado a la matriz.
- **Cuándo se manifiesta:** al terminar el registro no existe un almacén de sucursal y el Punto de venta no puede cargar existencias.
- **Cómo mitigarlo:** capturar la respuesta durante el alta y crear un almacén propio activo solo cuando la dueña indique que sí.
- **Estado:** ABIERTO (BIT-220).

### BIT-217 · Cobertura frontend para acceso de dueños y personal

- **Qué se hizo:** se añadió `npm run test:coverage` con umbrales de 80% para líneas, sentencias, funciones y ramas sobre la API de company-management y las vistas del selector e invitación. Se completaron pruebas de errores de activación, contraseña corta, cuenta no coincidente, empresa inactiva y fallo de red.
- **Cómo se hizo:** `npm run test:coverage` → 23 archivos y 303 pruebas, todas pasan. Cobertura reportada de los archivos con brechas: 97.23% sentencias, 90.9% ramas, 98.33% funciones, 99.47% líneas; `companyManagement.ts` aparece 100% en la corrida focalizada `npm run test:coverage -- --coverage.include=src/api/companyManagement.ts`. `npm run lint` y `npm run build` terminaron correctamente.
- **Afectaciones:** se añade `@vitest/coverage-v8` como dependencia de desarrollo, un script repetible de cobertura y pruebas adicionales. No afecta el bundle de producción.

### ERR-103 · El enlace de invitación de personal no tenía una pantalla frontend para aceptarse

- **De qué trata:** el backend consulta y acepta invitaciones, pero el frontend no muestra la empresa, no pide autenticación y no crea la cuenta del personal invitado.
- **Cuándo se manifiesta:** al abrir `/activar-acceso?codigo=…`, que es el enlace enviado en el correo de invitación.
- **Cómo mitigarlo:** la vista `/activar-acceso?codigo=…` consulta la invitación, registra a personal nuevo o usa su cuenta existente, y activa la membresía. Si el enlace ya no sirve, indica que solicite uno nuevo.
- **Estado:** RESUELTO (BIT-213, BIT-214; pruebas frontend dirigidas: 41 de 41).

### ERR-102 · La cuenta dueña no puede activar su propia empresa desde la sesión de cuenta

- **De qué trata:** la activación existente exige sesión de empresa, pero la cuenta dueña aún está en sesión de cuenta al terminar de crearla. El selector deja la empresa inactiva y la instrucción actual pide a un administrador que el dueño no tiene.
- **Cuándo se manifiesta:** al crear una empresa desde una cuenta titular y tratar de activarla antes de entrar con sesión de empresa; la API no ofrece una activación bajo la cuenta.
- **Cómo mitigarlo:** se agregó `POST /api/v1/accounts/{publicAccountId}/companies/{targetCompanyId}/activation` y la acción «Activar empresa» aparece al dueño en el selector. Se comprueba que la cuenta de la sesión y la dueña de la empresa coincidan.
- **Estado:** RESUELTO (BIT-211 y BIT-212; integración: 18 de 18; frontend dirigido: 34 de 34).
