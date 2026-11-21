#!/usr/bin/env python3
"""El recorrido de una persona real contra el jar de la aplicación única: entrar, crear su empresa y su sucursal, dar de
alta un almacén y un producto, recibir mercancía, vender y cancelar. Solo habla HTTP; no toca la base de datos.

Uso: python3 -I recorrido.py <url de la aplicación>
Sale con 0 si todo pasó. Cada paso imprime «ok» o «FALLÓ» con lo que respondió la aplicación.
"""
import json
import sys
import time
import urllib.error
import urllib.request
import uuid

APP = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:18080"
PASSWORD = "ClaveSegura123!"
RUN = int(time.time()) % 100_000_000
fallos = []
print(f"Cuenta de la persona: recorrido-{RUN}@example.com / {PASSWORD}")


def call(method, path, token=None, body=None, idempotent=False):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = token
    if idempotent:
        headers["Idempotency-Key"] = str(uuid.uuid4())
    data = json.dumps(body).encode() if body is not None else None
    request = urllib.request.Request(APP + path, data=data, method=method, headers=headers)
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            raw = response.read().decode()
            return response.status, (json.loads(raw) if raw else None)
    except urllib.error.HTTPError as error:
        raw = error.read().decode()
        try:
            return error.code, json.loads(raw) if raw else None
        except ValueError:
            return error.code, raw


def paso(nombre, status, esperado, cuerpo=None):
    bueno = status in esperado if isinstance(esperado, (list, tuple, set)) else status == esperado
    print(("ok     " if bueno else "FALLÓ  ") + f"{nombre} -> {status}" + ("" if bueno else f" {json.dumps(cuerpo)[:300]}"))
    if not bueno:
        fallos.append(nombre)
        raise SystemExit(1)
    return cuerpo


def disponible(token, company, product):
    status, rows = call("GET", f"/api/v1/companies/{company}/stock/availability?productId={product}", token)
    paso("leer disponible", status, 200, rows)
    return float(rows[0]["available"])


status, body = call("POST", "/api/v1/accounts/registration", idempotent=True, body={
    "name": f"Cuenta {RUN}", "owner": {"firstName": "Persona", "lastName": "Prueba", "birthDate": "1985-04-12",
    "rfc": f"ACC{RUN:010d}", "phoneNumber": "5512345678", "email": f"recorrido-{RUN}@example.com", "password": PASSWORD,
    "state": "Ciudad de México", "address": "Av. Reforma 100"}})
account = paso("registrar cuenta", status, 201, body)["publicAccountId"]
status, body = call("POST", "/api/v1/auth/login", body={"email": f"recorrido-{RUN}@example.com", "password": PASSWORD})
account_token = "Bearer " + paso("iniciar sesión", status, 200, body)["accessToken"]
status, body = call("POST", f"/api/v1/accounts/{account}/companies", account_token, idempotent=True, body={
    "legalName": f"Empresa {RUN} S.A.", "tradeName": f"Empresa {RUN}", "rfc": f"RFC{RUN:010d}", "taxRegime": "601",
    "incorporationDate": "2020-01-15", "phone": "5512345678", "email": f"empresa-{RUN}@example.com",
    "website": "https://example.com", "logoUrl": "https://example.com/logo.png",
    "fiscalAddress": {"calle": "Reforma", "numeroExterior": "100", "numeroInterior": "10", "colonia": "Juárez",
                      "codigoPostal": "06600", "municipioAlcaldia": "Cuauhtémoc", "estado": "Ciudad de México", "pais": "México"}})
company = paso("crear empresa", status, 201, body)["publicCompanyId"]


def entrar():
    status, body = call("POST", f"/api/v1/accounts/{account}/company-accesses/{company}/session", account_token)
    return "Bearer " + paso("entrar a la empresa", status, 200, body)["accessToken"]


token = entrar()
status, body = call("POST", f"/api/v1/companies/{company}/branches", token, idempotent=True, body={
    "code": f"SUC-{RUN}", "name": f"Sucursal {RUN}", "type": "MATRIZ", "phoneNumber": "5555555555",
    "email": f"sucursal-{RUN}@example.com", "rfc": f"SUC{RUN:010d}", "fiscalName": f"Sucursal Fiscal {RUN}",
    "fiscalPostalCode": "06000", "centroCostoId": f"cc_{RUN}", "almacenId": f"alm_{RUN}", "listaPreciosId": "lp_retail",
    "serieFacturacion": "SERIE", "folioActual": 1, "moneda": "MXN", "responsableId": "usr_resp", "fechaApertura": "2026-01-01",
    "domicilio": {"calle": "Juárez", "numeroExterior": "50", "numeroInterior": "", "colonia": "Centro",
                  "codigoPostal": "06000", "municipioAlcaldia": "Cuauhtémoc", "estado": "Ciudad de México", "pais": "México"}})
branch = paso("crear sucursal", status, 201, body)["publicBranchId"]
for ruta in (f"/api/v1/companies/{company}/activation", f"/api/v1/companies/{company}/branches/{branch}/activation"):
    status, body = call("POST", ruta, token, idempotent=True)
    paso("activar " + ruta.rsplit("/", 2)[-2], status, 200, body)
token = entrar()

status, body = call("POST", f"/api/v1/companies/{company}/branches/{branch}/warehouses", token, idempotent=True, body={
    "code": f"ALM-{RUN}", "name": f"Almacén {RUN}", "type": "GENERAL", "defaultWarehouse": False,
    "timezone": "America/Mexico_City", "currency": "MXN"})
warehouse = paso("crear almacén", status, 201, body)["id"]
status, body = call("POST", f"/api/v1/warehouses/{warehouse}/activate", token, idempotent=True)
paso("activar almacén", status, 200, body)
status, body = call("POST", f"/api/v1/warehouses/{warehouse}/locations", token, idempotent=True,
                    body={"code": "PASILLO-A", "name": "Ubicación A", "type": "INTERNAL"})
location = paso("crear ubicación", status, 201, body)["id"]
status, body = call("POST", f"/api/v1/companies/{company}/products", token, idempotent=True, body={
    "sku": f"SKU-{RUN}", "name": f"Producto {RUN}", "stockUnitCode": "PZA", "trackingMode": "NONE", "allowNegativeStock": False})
product = paso("crear producto", status, 201, body)["id"]
status, body = call("POST", f"/api/v1/companies/{company}/branches/{branch}/stock/receipts", token, idempotent=True, body={
    "warehouseId": warehouse, "locationId": location, "productId": product, "quantity": 10, "unitCode": "PZA",
    "unitCost": 10.00, "inventoryStatus": "AVAILABLE"})
paso("recibir mercancía", status, 201, body)
assert disponible(token, company, product) == 10.0

status, body = call("PUT", f"/api/v1/companies/{company}/products/{product}/price", token,
                    body={"amount": 45.50, "currency": "MXN"})
paso("fijar precio", status, 200, body)
status, body = call("POST", f"/api/v1/companies/{company}/branches/{branch}/sales", token, idempotent=True, body={
    "warehouseId": warehouse, "lines": [{"productId": product, "quantity": 2}], "payments": [{"method": "CASH", "amount": 100}]})
sale = paso("cobrar la venta", status, 201, body)
assert sale["status"] == "COMPLETED" and float(sale["total"]) == 91.0, sale
assert disponible(token, company, product) == 8.0
status, body = call("POST", f"/api/v1/companies/{company}/branches/{branch}/sales/{sale['saleId']}/cancellation", token,
                    body={"reason": "Se devolvió todo"})
paso("cancelar la venta", status, 200, body)
assert disponible(token, company, product) == 10.0
print("RECORRIDO COMPLETO")
