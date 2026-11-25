# Informe TDD: dueños de empresa y personal

Fecha: 24 de noviembre de 2026

## Journeys cubiertos

- Como dueña que se registra desde el login, quiero activar la empresa que acabo de crear con mi cuenta para poder entrar sin pedir acceso a otra persona.
- Como persona invitada que ya tiene cuenta, quiero iniciar sesión con el login común y aceptar la membresía que me asignaron.
- Como persona invitada sin cuenta, quiero elegir una contraseña, crear mi cuenta al aceptar y entrar con esas mismas credenciales.
- Como dueña, quiero que una cuenta ajena no pueda activar mi empresa.
- Como personal, quiero saber a quién pedir que active una empresa inactiva.

La relación de acceso ya es contextual en backend: `OWNER` se determina porque el ID de la cuenta coincide con `Company.publicAccountId`; `MEMBER` depende de una membresía activa. No se añadió un rol global nuevo.

## Resultado implementado

- Nueva ruta protegida `POST /api/v1/accounts/{publicAccountId}/companies/{targetCompanyId}/activation`. Comprueba la cuenta de la sesión y que la empresa pertenezca a esa cuenta. La ruta de activación con sesión de empresa sigue disponible.
- El selector ofrece «Activar empresa» solo a la dueña de una empresa no activa, muestra estados de carga/error y vuelve a consultar la lista al terminar.
- El enlace de invitación del correo (`/activar-acceso?codigo=…`) consulta el negocio y los roles, usa el login común para cuentas existentes, y crea la cuenta del personal nuevo al aceptar. Un fallo de login después de consumir la invitación lleva al login normal sin reutilizar el enlace.
- OpenAPI, matriz de permisos, línea base y ADR actualizados a 148 operaciones documentadas y 77 implementadas.

## Evidencia RED / GREEN y commits

| Fase | ROJO observado | VERDE observado | Commits |
|---|---|---|---|
| Activación backend | `RestOwnershipIntegrationTest`: 18 pruebas, 2 fallidas con 404 para la ruta nueva | La misma clase: 18/18; incluye dueño permitido y empresa ajena denegada | `6f81722` ROJO, `5028c0a` VERDE |
| Selector del dueño | `CompanyPickerView.test.tsx` + `companyManagement.test.ts`: 34 pruebas, 3 fallidas por acción, mensaje y ruta ausentes | 34/34 y `npm run build` correcto | `b65b214` contiene implementación y pruebas de fase; la corrida ROJA ocurrió antes, pero no se guardó en un commit separado |
| API y aceptación de invitación | La vista mínima con pruebas de journey: 4/4 fallidas porque no renderizaba ni manejaba el enlace | 41 pruebas frontend dirigidas pasaron; build correcto | `be0e762` API, `781ff2f` ROJO de UI, `8e10c35` VERDE de UI |
| Contrato OpenAPI | `OpenApiContractTest`: 3 pruebas, 2 fallidas porque Spring servía una operación que faltaba en el YAML | OpenAPI 3/3; línea base 1/1 | `2276ef5` ROJO, `42b3ad1` VERDE |
| Conteo del monolito | Suite completa falló con esperado 147 / real 148 | Prueba focalizada y suite Maven completa pasaron con 148 / 77 | `70a8c5e` ROJO; actualización de conteo incluida en el commit final de validación |
| Forma de respuesta de activación | `OpenApiContractTest`: esperaba `Company`, recibió `LifecycleResponse` en el YAML | Tras alinear OpenAPI y Markdown con `CompanyDto`, la prueba OpenAPI pasó 3/3 | `0e281e9` ROJO, `ac10879` GREEN |

La API de invitaciones ya existía en backend; se añadieron wrappers frontend para sus dos contratos, sin cambiar el contrato ni almacenar contraseñas nuevas aparte del mecanismo existente de aceptación.

## Validación final

- `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp test` → BUILD SUCCESS; 628 pruebas, 0 fallas, 0 errores, 14 omitidas.
- `npm run test:coverage` → 23 archivos, 303 pruebas. Sobre las vistas del selector e invitación y la API de company-management: 97.23% de sentencias, 90.9% de ramas, 98.33% de funciones y 99.47% de líneas; los umbrales configurados son 80%. `companyManagement.ts` obtuvo 100% en una corrida focalizada.
- `npm run lint` → terminó correctamente.
- `npm run build` → BUILD SUCCESS.
- `npm audit --omit=dev --audit-level=high` → 0 vulnerabilidades de producción. La auditoría completa detectó dos vulnerabilidades altas en dependencias de desarrollo (`vite` y `source-map-js`), anotadas como ERR-106.
- Forma de respuesta OpenAPI: ROJO al detectar `LifecycleResponse`; GREEN tras documentar `Company` → `OpenApiContractTest` 3/3 y suite Maven final 628/628.

La validación E2E automatizada de navegador no está configurada en el frontend; los journeys de invitación se cubrieron con pruebas de componente/API y la autorización de activación con pruebas de integración HTTP en Spring.

## Datos locales

No se reinició ni reemplazó el backend que conserva la base H2 de la sesión local. Por eso el proceso ya abierto puede seguir sirviendo el backend anterior hasta que se reinicie con autorización del usuario; reiniciarlo podría borrar esos datos en memoria.
