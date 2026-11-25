# ADR: de tres aplicaciones a un monolito modular con Java modular

- **Estado:** aprobada el 2026-11-20 por quien dirige, con D1 a D7 tal como estaban recomendadas en `plan-monolito-modular.md` (sección 4).
- **Contexto de la decisión:** el plan completo, las fases y los riesgos están en `plan-monolito-modular.md`. Este documento solo registra **qué se decidió y con qué evidencia**, y se completa fase por fase con lo que no salió como estaba previsto (sección final).

## Decisiones

| # | Decisión | Elegido | Por qué |
|---|---|---|---|
| D1 | Alcance de Java modular | **(a) todo, incluida `infra`, con caída a (b) por contexto** si una `infra` no se deja convertir | `module-info` da encapsulación de compilación; solo se aplica si **todo** módulo que cruza una frontera es un módulo con nombre. La excepción por contexto se anota abajo y la cubre ArchUnit |
| D2 | Persistencia | **(a)** un `DataSource` y un `EntityManagerFactory`; esquema explícito en cada `@Table` | 20 de 21 `@Table` ya declaran su esquema; ningún módulo comparte transacción con otro; ventas usa JDBC |
| D3 | Ventas ↔ inventario | **(a)** conservar apartar → confirmar → completar | El refactor no cambia comportamiento; una transacción única es una mejora posterior |
| D4 | Seguridad | **Una** `SecurityFilterChain`; company-management emite el token, los demás lo leen con `jcomercy-resource-security` | Depende de la rama de seguridad compartida, ya fusionada en F0 |
| D5 | Frontend | **Un** prefijo `/api` hacia **una** aplicación | Deja a CORS con un solo origen que configurar |
| D6 | Eventos | Outbox + RabbitMQ por módulo, **sin** eventos en proceso | Nadie consume eventos hoy |
| D7 | Interruptor ventas → inventario | **Con** `sales.inventory.mode=http|in-process`, solo de F3 a F5; se retira en F8 | Permite probar la misma batería contra las dos implementaciones |

## Evidencia (experimento desechable, 2026-11-20)

| Prueba | Resultado |
|---|---|
| `module-info.java` en `jcomercy-core`, `inventory-domain`, `inventory-application` | Compila; pasaron 27 pruebas de dominio y 16 de core |
| `infra` **sin** `module-info` contra esos módulos | Compila y pasa, pero **no recibe la frontera**: quitar un `export` no rompe nada |
| `infra` como `open module` | Compila tras corregir nombres de módulo automático (`jjwt.api`, `org.apache.tomcat.embed.core`, `com.graphqljava`, `reactor.core`, `spring.data.redis`) |
| Pruebas de esa `infra` con surefire por defecto | Fallan al arrancar la capa de módulos; con `-Dsurefire.useModulePath=false` pasan |
| El jar arrancado | Corre en el classpath: no hay aislamiento en tiempo de ejecución |

**Consecuencia clara:** Java modular aporta encapsulación en **compilación** y dependencias declaradas, no aislamiento en ejecución. Por eso se agregan pruebas de arquitectura (ArchUnit) como segunda red.

## Línea base (F0)

Ramas fusionadas en `refactor/monolito-modular`, en este orden: `feat/company-accesses-logo` (BIT-090 a 095), `claude/seguridad-compartida-14e546` (BIT-080 a 088) y `codex/pantalla-venta` (BIT-100 a 120). Los conteos y tiempos de partida están en BIT-200 de `bitacora.md`.

## Qué no salió como estaba previsto

- **F2b (BIT-203):** las tres `infra` y `jcomercy-resource-security` se convirtieron en `open module` sin necesidad de caer a D1-b; no hay excepciones por contexto. Costo: `surefire.useModulePath=false` en las tres `infra` y `--add-modules jdk.httpserver` en las pruebas de ventas.
- **F3 (BIT-204):** la batería de ventas ↔ inventario se parametrizó con la parte que no depende del transporte; las pruebas de cable (encabezados, cuerpo estable, tiempos) quedan solo en la HTTP. La llamada en proceso lee otra vez el token y repite en `InventoryFacadeAdapter` la regla de llaves del filtro HTTP, con la misma tabla.
- **F4 (BIT-205):** D4 se cumplió revirtiendo en parte BIT-086: company-management usa el filtro compartido (el contexto compartido gana `ctx`). Las clases de GraphQL **no** se unificaron en una (se duplican por módulo) para no bajar los conteos de pruebas. En la aplicación única, las rutas inexistentes y los métodos no permitidos responden con la forma de company-management.
- **F5 a F9 (BIT-206 a BIT-210):** las `*-infra` ya no se pueden arrancar solas; cada una tiene su aplicación de prueba en `src/test`. El contrato de los tres OpenAPI declara 148 operaciones (las 147 de la línea base F1 más la activación por cuenta dueña) y la aplicación implementa 77 (44 de company-management, 27 de inventario y 6 de ventas); la prueba fija esas 77 y que ninguna esté fuera de un contrato. F6 la hizo Claude (no Codex): era corta y dependía de F5. F8 retiró 20 pruebas de transporte HTTP a propósito; ningún conteo bajó por otra causa. El jar corre en el classpath: las fronteras de Java modular existen al compilar y las vigilan además las pruebas de arquitectura, no en ejecución.
- **Medido en F9:** un solo proceso, 532 MB en reposo y 17,7 s para arrancar, contra tres procesos con 1223 MB y hasta 24,9 s al arrancar juntos; el jar contra PostgreSQL y RabbitMQ reales completó el recorrido y publicó eventos a las tres colas.
- **Pendiente para quien decida:** el CI no se ejecutó (no hay push); no se probó el comportamiento con RabbitMQ o PostgreSQL caídos en el jar único; las clases de GraphQL siguen duplicadas por módulo; ERR-101 (aviso poco claro cuando el origen del navegador no está permitido).
