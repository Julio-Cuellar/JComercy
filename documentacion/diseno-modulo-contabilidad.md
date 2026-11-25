# Contabilidad operativa — alcance inicial

## Objetivo

Dar a la empresa un catálogo de cuentas, períodos contables y registro de pólizas por partida doble, con reportes operativos legibles. El módulo es propietario del esquema `accounting` y está separado de inventario y ventas.

## Incluido

- Catálogo de cuentas por empresa: activo, pasivo, capital, ingreso y gasto.
- Períodos con fechas, estado abierto/cerrado y validación de fecha al registrar.
- Pólizas manuales publicadas con al menos dos líneas; cada línea tiene una sola cuenta, debe o haber, importe no negativo y sucursal opcional.
- Totales de debe y haber iguales, moneda MXN seleccionada por la interfaz, folio y llave de idempotencia.
- Reverso mediante una nueva póliza con líneas opuestas. El registro original conserva estado `REVERSED`; ambos movimientos permanecen en libros e informes.
- Equivalencias editables entre propósitos operativos y cuentas contables.
- Balanza de comprobación, mayor por cuenta, balance general e informe de resultados.
- API protegida por empresa, permisos `accounting.read` / `accounting.manage` y alcance de sucursal.

## Fuera de alcance hasta contar con PAC

- CFDI de ingreso, egreso, pago o nómina; timbrado, cancelación, consulta SAT y almacenamiento de XML.
- Declarar cumplimiento fiscal, calcular impuestos de CFDI o presentar declaraciones.
- Conexión a PAC. La existencia de cuentas como ingresos o cuentas por pagar no significa que exista cumplimiento fiscal.
- Asientos automáticos de ventas e inventario. Los eventos actuales no proporcionan desgloses de impuestos y pagos ni costo de inventario suficiente para generar asientos confiables. Al integrar, se requerirá una fuente de eventos idempotente con esos datos y reglas aprobadas.
- Cuentas por pagar/cobrar con ciclo de documentos, conciliación bancaria, depreciación, multimoneda y presupuestos.

## Contratos REST

Base: `/api/v1/companies/{companyId}/accounting`

- `GET/POST /accounts`
- `GET/POST /periods`, `POST /periods/{periodId}/close`
- `GET/POST /entries`, `POST /entries/{entryId}/reverse`
- `GET/PUT /account-mappings`
- `GET /reports/trial-balance?from=&to=`
- `GET /reports/general-ledger?accountCode=&from=&to=`
- `GET /reports/balance-sheet?asOf=`
- `GET /reports/income-statement?from=&to=`

## Reglas de integridad

Las pólizas y sus líneas se guardan transaccionalmente. La base de datos exige cuenta por empresa única, período válido y cada línea cargada a un solo lado. La capa de dominio verifica igualdad de totales y la aplicación exige un período abierto y cuentas activas. Los asientos publicados no se editan: se corrigen con un reverso y una póliza nueva.

## Uso de inventario físico

El árbol se guarda como ubicaciones anidadas por `parentLocationId`. `kind` distingue niveles organizativos (`SECTION`, `AISLE`, `RACK`, `SHELF`) de ubicaciones terminales con stock (`BIN`, `STORAGE`). Las ubicaciones previas quedan como `STORAGE`. La interfaz permite agregar niveles y muestra productos/cantidades cuando el usuario también tiene permiso de lectura de existencias. La preferencia individual de mostrar códigos se guarda localmente por cuenta y no cambia la estructura compartida.
