# Informe TDD: alta de matriz y configuración

## Resultado

Se completó el plan para que una persona que se registra desde el login quede como dueña, cree su empresa y su matriz en el mismo recorrido y pueda operar con acceso completo. Durante el alta se capturan los datos fiscales de la empresa y los datos de la matriz, y se pregunta si esa sucursal tendrá almacén propio. El almacén solo se crea y activa cuando la dueña responde que sí.

La dueña también puede modificar los perfiles desde **Configuración**: datos de la empresa y datos de la sucursal activa. El personal conserva el mismo login y ve las secciones autorizadas por sus permisos.

## Etapas y commits

Cada etapa siguió ROJO → VERDE y quedó registrada en la bitácora:

| Etapa | ROJO | VERDE |
|---|---|---|
| Alta transaccional de empresa y matriz activa, propiedad y acceso de la dueña | `40703ee` | `eed3ee8` |
| Captura de matriz y opción de almacén propio durante el registro | `704c5cd` | `6361a71` |
| Consulta y actualización de los datos de empresa y sucursal | `d88122e` | `245f500` |
| Navegación, permisos y formularios de Configuración | `32fc3af`, `202e549` | `34e270f` |
| Contratos OpenAPI y conteo integrado de operaciones | `fb8d923` | `6e16159` |
| Línea base arquitectónica del nuevo endpoint | `e0cb09c` | `c59f7ba` |

## Verificación final

- Backend: `JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 mvn -B -ntp test` → `BUILD SUCCESS`; 2,375 pruebas, 0 fallas, 0 errores y 14 omitidas, sumadas desde los reportes Surefire de todos los módulos.
- Frontend: `./docker-node.sh npm run test:coverage` → 23 archivos y 307 pruebas aprobadas; 97.29% sentencias, 90.9% ramas, 98.46% funciones y 99.48% líneas.
- Frontend: `./docker-node.sh npm run lint` → sin errores ni avisos; `./docker-node.sh npm run build` → compilación TypeScript y Vite correcta.
- Contratos: 149 operaciones documentadas y 80 implementadas; prueba de línea base arquitectónica aprobada.
- El recorrido UI está cubierto por pruebas Vitest de aplicación y componentes, con API simulada; el backend está cubierto por pruebas de integración Spring. No hay un ejecutor de browser E2E configurado para esta ruta, así que no se reporta una prueba E2E de navegador.

## Archivos principales

- `jcomercy-app/src/main/java/com/jcode/jcomercy/app/CompanyOnboardingService.java`
- `jcomercy-app/src/main/java/com/jcode/jcomercy/app/CompanyOnboardingController.java`
- `company-management/company-management-infra/src/main/java/com/jcode/jcomercy/companymanagement/infra/web/controller/CompanyController.java`
- `company-management/company-management-infra/src/main/java/com/jcode/jcomercy/companymanagement/infra/web/controller/BranchController.java`
- `jcomercy-frontend/src/settings/CompanySettingsView.tsx`
- `jcomercy-frontend/src/auth/CompanyRegistrationForm.tsx`

La bitácora con evidencia ROJA/VERDE de cada etapa está en `documentacion/bitacora.md` (BIT-220 a BIT-232).
