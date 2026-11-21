# Nota de diseño: ¿se puede compartir el despachador del Outbox?

Fecha: 2026-11-19. Es una nota de diseño, no un plan ni código: no cambia ningún comportamiento. Resume lo que hacen hoy
los tres despachadores y propone un puerto común **para decidir** si vale la pena un plan aparte. Todo lo que dice se
leyó del código de `main` en el commit `c0d9f26` (más las etapas de seguridad compartida, que no tocan el Outbox).

## Veredicto corto

**Sí se puede compartir, y la parte compartible es grande**, pero no es un copiar y pegar: los tres despachadores
repiten la misma lógica con el almacenamiento y unos cuantos detalles distintos. La separación natural es

- **Lo común** (la mayor parte de cada despachador): publicar con confirmación del broker, clasificar la falla,
  cortar el ciclo, calcular la espera del reintento y armar el sobre `EventEnvelope`.
- **Lo propio de cada módulo:** cómo se lee y se actualiza la fila (JPA contra JDBC, nombres de columnas), de qué módulo
  es el evento y las cuatro divergencias de la sección «Lo que habría que decidir» más abajo.

Antes de escribir código hay que decidir esas cuatro divergencias, porque dos de ellas cambian lo que ve un consumidor.

## Los tres despachadores, lado a lado

| Aspecto | company-management | inventario | ventas |
|---|---|---|---|
| Clase y tamaño | `OutboxDispatcher`, 111 líneas | `InventoryOutboxDispatcher`, 161 | `SaleOutboxDispatcher`, 173 |
| Cómo lee y guarda | JPA (`OutboxSpringDataRepository`, `repository.save`) | JPA (`InventoryOutboxEventSpringDataRepository`) | **JDBC** (`JdbcTemplate`, SQL a mano, `UPDATE … WHERE id = ?`) |
| Lote por ciclo | 50 | 50 | 50 |
| Pendientes listos | `status = 'PENDING' and (next_retry_at is null or next_retry_at <= now)` | igual | igual |
| **Orden de lectura** | **`created_at`** | **`created_at`** | **`sequence`** |
| Índice que lo sirve | `(status, next_retry_at)`, sin el campo del orden | `(status, next_retry_at, created_at)` | `(status, next_retry_at, sequence)` |
| Confirmación del broker | `correlation.getFuture().get(5 s)`; rechazo o ausencia → `IllegalStateException` | igual | igual |
| Falla del broker (caído, sin confirmar) | `markBrokerUnavailable`: cuenta el intento, **sin espera**, y **corta el ciclo** | igual | igual (en SQL) |
| Falla del evento (rechazo, no se puede armar) | `markFailed`: espera `min(300, 5 × intentos)` s y **sigue** con los demás | igual | igual (calculado en el despachador) |
| Dónde vive el cálculo de la espera | dentro de la entidad (`markFailed`) | dentro de la entidad | dentro del despachador |
| Clasificación de la falla | `isBrokerUnavailable` (AMQP, timeout, E/S, interrupción; `JsonProcessingException` no) | idéntica | idéntica |
| Texto de la falla guardado | `describe(ex)` | idéntico | idéntico |
| Estados de la fila | `PENDING`, `PUBLISHED` | `PENDING`, `PUBLISHED` | `PENDING`, `PUBLISHED` (con `CHECK`) |
| Se activa con | siempre | `outbox.publisher.enabled` (por defecto sí) | `outbox.publisher.enabled` (por defecto sí) |
| Sin `RabbitTemplate` | obligatorio | opcional: no hace nada | opcional: no hace nada |
| Retraso inicial | `outbox.publisher.initial-delay-ms` | no lo tiene | `outbox.publisher.initial-delay-ms` |
| `ObjectMapper` | el de Spring | uno propio (`new ObjectMapper()`) | uno propio |
| Identificador del evento | texto `evt_…` (varchar 64) | `UUID` | `UUID` |
| Sobre `EventEnvelope`: `aggregateVersion`, `causationId`, `accountId` | los llena | nulos | nulos |
| Sobre: `occurredAt` | columna `occurred_at` | `created_at` | `created_at` |
| Sobre: `producerModule` | columna `producer_module` | constante `"inventory"` | constante `"sales"` |
| Cabeceras AMQP | `eventType`, `schemaVersion`, **`accountId`**, `companyId`, `branchId` | `eventType`, `schemaVersion`, `companyId`, `branchId`, **`actorUserId`**, **`correlationId`** | igual que inventario |
| Compatibilidad con filas viejas | no | **sí**: filas anteriores a la V010 guardaban el sobre entero y se toma solo su `data` | no |
| Columnas | `payload_json`, `error_message`, `updated_at`, … | `payload`, `last_error` | `payload`, `last_error` |
| Quién escribe la fila | `JpaOutboxAdapter.recordEvent` (`@Transactional`) | `InventoryOutboxAdapter.publish` | `JdbcSaleEventsAdapter` (se une a la transacción de quien llama) |
| Secuencia | `company_management.outbox_event_sequence` | `inventory.outbox_event_sequence` | `sales.outbox_event_sequence` |

Lo que **no** cambia entre los tres, y es lo que vale la pena escribir una sola vez: el lote de 50, la confirmación de
5 s, qué cuenta como «el broker no responde», el cálculo `min(300, 5 × intentos)`, que no hay transacción abierta
mientras se espera al broker (ERR-019), que un broker caído corta el ciclo para no sumar esperas ni sacar los eventos de
orden (ERR-021) y que un evento rechazado espera sin tapar a los demás (ERR-022).

## Lo que ninguno de los tres hace (y conviene saberlo antes de compartir)

- **No hay un estado final de «agotado»:** un evento que el broker rechaza siempre reintenta cada 300 s como máximo,
  para siempre. No hay cola de eventos muertos ni alerta.
- **No hay reserva de filas entre instancias:** ninguna consulta usa `FOR UPDATE SKIP LOCKED` ni marca el evento como
  «en proceso». Con **dos instancias del mismo módulo** corriendo, las dos leen los mismos pendientes y publican dos
  veces. El contrato ya lo admite («se entregan al menos una vez; descarte los repetidos por `eventId`»), pero **no hay
  una prueba con varias instancias** y BIT-068 lo dejó como límite abierto.
- **El orden no está garantizado en la entrega** (lo dice el AsyncAPI de ventas: quien necesite orden usa `sequence`),
  pero sí se intenta en la **publicación**, y ahí las lecturas por `created_at` y por `sequence` no son lo mismo.

## Lo que habría que decidir antes de compartir (las cuatro divergencias)

1. **Orden de lectura: `created_at` o `sequence`.** `sequence` es lo que el contrato dice que crece con el orden de
   registro (ERR-024). `created_at` se toma con el reloj de la aplicación y dos eventos casi simultáneos pueden quedar
   en un orden distinto al de su secuencia. Ventas ya usa `sequence`. *Cambiarlo en company-management e inventario
   cambia el orden de publicación en condiciones de carrera y exige migrar los índices.* Propuesta: `sequence`, con un
   plan aparte para los índices de los otros dos.
2. **Cabeceras AMQP.** company-management manda `accountId`; inventario y ventas mandan `actorUserId` y `correlationId`.
   Los AsyncAPI describen el cuerpo (el sobre), no las cabeceras, así que no hay contrato que la fije, pero **un consumidor
   que enrute o filtre por cabecera sí las ve**. No se sabe si alguien las usa (hoy nadie consume los eventos de ventas).
   Propuesta: el puerto devuelve las cabeceras que cada módulo ya manda y no se unifican hasta saber quién las lee.
3. **Compatibilidad con las filas anteriores a la V010 de inventario.** Es de inventario y se queda en su adaptador (el
   que convierte la fila en un registro del puerto); no debe entrar al despachador común.
4. **Cuándo se activa:** company-management arranca siempre y los otros dos con `outbox.publisher.enabled`. Un despachador
   común debería leer la misma bandera; company-management la ganaría. Es un cambio de configuración, no de
   comportamiento por defecto, pero hay que anotarlo.

## Puerto propuesto

El despachador común no sabe de JPA ni de JDBC: pide filas a un almacén y le dice qué pasó.

```java
/** Lo que el despachador necesita saber de un evento, sin importar cómo se guarda. */
record OutboxRecord(
    String eventId, String eventType, String schemaVersion,
    Long aggregateVersion, long sequence, Instant occurredAt, String producerModule,
    String correlationId, String causationId, String accountId, String companyId, String branchId,
    String actorUserId, String dataJson,
    int retryCount,
    Map<String, Object> amqpHeaders      // las que hoy manda cada módulo; no se unifican (decisión 2)
) { }

/** Lo único que cambia entre JPA y JDBC. Cada módulo escribe su adaptador. */
interface OutboxStore {
    List<OutboxRecord> findDispatchable(Instant now, int limit);          // PENDING y (sin espera o vencida), en el orden acordado
    void markPublished(OutboxRecord event);
    void markFailed(OutboxRecord event, String error, Instant nextRetryAt); // cuenta el intento; nextRetryAt nulo = sin espera
}
```

- **`OutboxDispatcher` común** (un `@Scheduled`): lote de 50, `convertAndSend` con `CorrelationData`, espera de 5 s,
  `isBrokerUnavailable`, `describe`, el cálculo `min(300, 5 × intentos)` y el corte del ciclo. Arma el sobre con
  `EventEnvelope` (ya vive en `jcomercy-core`).
- **Dónde:** un módulo propio (`jcomercy-outbox`), no `jcomercy-core`: depende de Spring AMQP, Jackson y `@Scheduled`,
  y el núcleo es Java puro (mismo razonamiento que `jcomercy-resource-security`). Solo lo usan los `*-infra`.
- **Lo que queda en cada módulo:** el adaptador del almacén (`JpaOutboxStore` ×2, `JdbcOutboxStore` ×1) y la forma de
  escribir la fila, que **no** forma parte del puerto: escribir comparte la transacción del negocio y eso depende de
  cada módulo (JPA, JDBC, `@Transactional`).
- **La espera del reintento sale de las entidades:** hoy `markFailed` calcula `min(300, 5 × intentos)` en company-management
  e inventario y el despachador lo calcula en ventas. En el puerto la calcula el despachador y el almacén solo la guarda.

## Cómo se podría migrar sin cambiar comportamiento (si se aprueba)

1. **Pruebas de caracterización comunes primero**, con RED y GREEN. Ya existen, por módulo, las de falla
   (`*DispatcherFailureHandlingIntegrationTest`), conexión (`*DispatcherConnectionIntegrationTest`), contrato
   (`*EventsContractIntegrationTest`) y RabbitMQ real (`*RabbitMqIntegrationTest`); falta una versión que corra **el mismo
   guion** contra los tres y fije la tabla de arriba, incluidas las cabeceras y el orden.
2. **Ventas primero:** es la más reciente, la más limpia, JDBC y sin filas viejas; si el puerto aguanta ahí, aguanta.
3. **Inventario después**, con su adaptador de filas viejas.
4. **company-management al final** (es el que más cambia: el orden, la bandera de activación y que su entidad deja de
   calcular la espera), con aprobación propia.
5. Una etapa y un commit por módulo; los conteos de pruebas no pueden bajar; suite completa con `-Ppostgres,rabbitmq`
   en cada una.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Cambiar sin querer el orden de publicación al pasar a `sequence` | Decisión 1 explícita; prueba con dos eventos cuyo `created_at` y `sequence` discrepan; plan de índices aparte |
| Perder una cabecera que alguien consume | Decisión 2: el puerto conserva las de cada módulo |
| Romper el contrato de eventos | Las pruebas `*EventsContractIntegrationTest` corren en cada etapa; el sobre sigue saliendo de `EventEnvelope` |
| Que el módulo común tape el problema de varias instancias | No es parte de este plan; si se aborda, es una decisión aparte (`SKIP LOCKED` o una reserva de filas) |
| Mezclar el rediseño de la escritura de la fila con el despachador | La escritura queda fuera del puerto |

## Qué no cubre esta nota

- **No se midió nada en ejecución:** es lectura de código. No se probó el comportamiento con varias instancias ni con
  un broker lento.
- **No se revisó quién lee las cabeceras AMQP** (decisión 2): hoy no hay consumidores de los eventos de ventas, y de los
  otros dos no se buscó.
- **La idempotencia no está aquí:** son tres diseños distintos y no se propone compartirla.
- **No se cuantificó cuánto código se ahorraría:** «la mayor parte de cada despachador» es una lectura, no un conteo.

## Para decidir

Si se aprueba, el siguiente paso es un plan nuevo (no esta nota) que fije primero las decisiones 1 y 2 y empiece por las
pruebas de caracterización comunes. Si no, la duplicación actual es estable: los tres despachadores ya tienen las mismas
correcciones (ERR-019, ERR-021, ERR-022) y las pruebas que las protegen.
