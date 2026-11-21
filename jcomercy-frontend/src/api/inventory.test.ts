import { describe, expect, it, vi } from 'vitest'
import {
  activateWarehouse,
  adjustStock,
  authorizeBranch,
  createBranchWarehouse,
  createLocation,
  createProduct,
  createWarehouse,
  getStockAvailability,
  getBalances,
  getMovements,
  issueStock,
  listBranchWarehouses,
  listCompanyWarehouses,
  listLocations,
  listProducts,
  listUnits,
  receiveStock,
} from './inventory'

function jsonResponse<T>(data: T): Response {
  return {
    ok: true,
    status: 200,
    headers: { get: () => 'application/json' },
    json: async () => data,
    text: async () => JSON.stringify(data),
  } as unknown as Response
}

function headers(init?: RequestInit): Headers {
  return new Headers(init?.headers)
}

describe('inventory endpoints', () => {
  it('lists balances and encodes the optional product filter', async () => {
    const balances = [{ id: 'bal-1', warehouseId: 'wh-1', productId: 'p1', onHand: 12, reserved: 3, available: 9 }]
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(balances))

    const result = await getBalances(fetcher, 'company-1', 'company-jwt', { productId: 'p/1' })

    expect(result.data).toEqual(balances)
    expect(fetcher.mock.calls[0][0]).toBe('/api/inv/api/v1/companies/company-1/stock/balances?productId=p%2F1')
    expect(headers(fetcher.mock.calls[0][1]).get('authorization')).toBe('Bearer company-jwt')
  })

  it('lists movements with the optional product filter', async () => {
    const movements = [{ id: 'mv-1', publicMovementId: 'folio-1', type: 'RECEIPT', quantity: 12, unitCode: 'PZA' }]
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(movements))

    const result = await getMovements(fetcher, 'company-1', 'company-jwt', { productId: 'p1' })

    expect(result.data).toEqual(movements)
    expect(fetcher.mock.calls[0][0]).toBe('/api/inv/api/v1/companies/company-1/stock/movements?productId=p1')
  })

  it('receives inventory with the branch, company token and idempotency key', async () => {
    const operation = { movement: { id: 'mv-1', type: 'RECEIPT' }, balance: { id: 'bal-1', onHand: 12 } }
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(operation))
    const request = { warehouseId: 'wh-1', locationId: 'loc-1', productId: 'p1', quantity: 12, unitCode: 'PZA' }

    await receiveStock(fetcher, 'company-1', 'branch-1', 'company-jwt', 'key-receive', request)

    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/inv/api/v1/companies/company-1/branches/branch-1/stock/receipts')
    expect(init?.method).toBe('POST')
    expect(headers(init).get('authorization')).toBe('Bearer company-jwt')
    expect(headers(init).get('idempotency-key')).toBe('key-receive')
    expect(JSON.parse(String(init?.body))).toEqual(request)
  })

  it('issues inventory with the branch endpoint and idempotency key', async () => {
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse({ movement: {}, balance: {} }))
    const request = { warehouseId: 'wh-1', locationId: 'loc-1', productId: 'p1', quantity: 2, unitCode: 'PZA' }

    await issueStock(fetcher, 'company-1', 'branch-1', 'company-jwt', 'key-issue', request)

    expect(fetcher.mock.calls[0][0]).toBe('/api/inv/api/v1/companies/company-1/branches/branch-1/stock/issues')
    expect(headers(fetcher.mock.calls[0][1]).get('idempotency-key')).toBe('key-issue')
  })

  it('adjusts inventory with a reason and direction', async () => {
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse({ movement: {}, balance: {} }))
    const request = { warehouseId: 'wh-1', locationId: 'loc-1', productId: 'p1', quantity: 1, unitCode: 'PZA', reason: 'Conteo físico', direction: 'IN' as const }

    await adjustStock(fetcher, 'company-1', 'branch-1', 'company-jwt', 'key-adjust', request)

    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/inv/api/v1/companies/company-1/branches/branch-1/stock/adjustments')
    expect(headers(init).get('idempotency-key')).toBe('key-adjust')
    expect(JSON.parse(String(init?.body))).toEqual(request)
  })
  it('creates a company warehouse with the company token and idempotency key', async () => {
    const warehouse = { id: 'wh-1', code: 'CENTRAL', name: 'Almacén central', status: 'INACTIVE' }
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(warehouse))
    const request = { scope: 'COMPANY_SHARED' as const, code: 'CENTRAL', name: 'Almacén central', type: 'GENERAL' as const, timezone: 'America/Mexico_City', currency: 'MXN' }

    const result = await createWarehouse(fetcher, 'company-1', 'company-jwt', 'key-wh', request)

    expect(result.data).toEqual(warehouse)
    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/inv/api/v1/companies/company-1/warehouses')
    expect(init?.method).toBe('POST')
    expect(headers(init).get('authorization')).toBe('Bearer company-jwt')
    expect(headers(init).get('idempotency-key')).toBe('key-wh')
    expect(JSON.parse(String(init?.body))).toEqual(request)
  })

  it('creates a branch warehouse through the branch route', async () => {
    const warehouse = { id: 'wh-branch', code: 'CENTRO', name: 'Almacén sucursal', status: 'INACTIVE' }
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(warehouse))
    const request = { code: 'CENTRO', name: 'Almacén sucursal', type: 'GENERAL' as const, timezone: 'America/Mexico_City', currency: 'MXN' }

    await createBranchWarehouse(fetcher, 'company-1', 'branch-1', 'company-jwt', 'key-branch', request)

    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/inv/api/v1/companies/company-1/branches/branch-1/warehouses')
    expect(init?.method).toBe('POST')
    expect(headers(init).get('idempotency-key')).toBe('key-branch')
    expect(JSON.parse(String(init?.body))).toEqual(request)
  })

  it('activates a warehouse with an idempotency key', async () => {
    const warehouse = { id: 'wh-1', status: 'ACTIVE' }
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(warehouse))

    await activateWarehouse(fetcher, 'wh-1', 'company-jwt', 'key-active')

    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/inv/api/v1/warehouses/wh-1/activate')
    expect(init?.method).toBe('POST')
    expect(headers(init).get('authorization')).toBe('Bearer company-jwt')
    expect(headers(init).get('idempotency-key')).toBe('key-active')
  })

  it('authorizes a branch on a shared warehouse', async () => {
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse({ branchId: 'branch-1' }))

    await authorizeBranch(fetcher, 'wh-shared', 'company-jwt', 'key-grant', { branchId: 'branch-1', assignedBy: 'account-1' })

    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/inv/api/v1/warehouses/wh-shared/branches')
    expect(init?.method).toBe('POST')
    expect(headers(init).get('idempotency-key')).toBe('key-grant')
    expect(JSON.parse(String(init?.body))).toEqual({ branchId: 'branch-1', assignedBy: 'account-1' })
  })

  it('creates a warehouse location with the company token and idempotency key', async () => {
    const location = { id: 'loc-1', warehouseId: 'wh-1', parentLocationId: null, code: 'PASILLO-A', name: 'Pasillo A', type: 'INTERNAL' }
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(location))
    const request = { code: 'PASILLO-A', name: 'Pasillo A', type: 'INTERNAL' as const }

    const result = await createLocation(fetcher, 'wh-1', 'company-jwt', 'key-location', request)

    expect(result.data).toEqual(location)
    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/inv/api/v1/warehouses/wh-1/locations')
    expect(init?.method).toBe('POST')
    expect(headers(init).get('authorization')).toBe('Bearer company-jwt')
    expect(headers(init).get('idempotency-key')).toBe('key-location')
    expect(JSON.parse(String(init?.body))).toEqual(request)
  })

  it('lists locations for a warehouse with the company token', async () => {
    const locations = [{ id: 'loc-1', publicLocationId: 'public-loc-1', warehouseId: 'wh-1', parentLocationId: null, code: 'PASILLO-A', name: 'Pasillo A', type: 'INTERNAL', status: 'ACTIVE' }]
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(locations))

    const result = await listLocations(fetcher, 'wh-1', 'company-jwt')

    expect(result.data).toEqual(locations)
    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/inv/api/v1/warehouses/wh-1/locations')
    expect(init?.method).toBe('GET')
    expect(headers(init).get('authorization')).toBe('Bearer company-jwt')
  })

  it('creates a product with an idempotency key and the company token', async () => {
    const product = { id: 'p1', sku: 'CAF-1', name: 'Café', status: 'ACTIVE' }
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(product))
    const request = { sku: 'CAF-1', name: 'Café', stockUnitCode: 'PZA', purchaseUnitCode: 'PZA', saleUnitCode: 'PZA', trackingMode: 'NONE' as const, allowNegativeStock: false }

    const result = await createProduct(fetcher, 'company-1', 'company-jwt', 'key-1', request)

    expect(result.data).toEqual(product)
    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/inv/api/v1/companies/company-1/products')
    expect(init?.method).toBe('POST')
    expect(headers(init).get('authorization')).toBe('Bearer company-jwt')
    expect(headers(init).get('idempotency-key')).toBe('key-1')
    expect(JSON.parse(String(init?.body))).toEqual(request)
  })

  it('lists available company units with the company token', async () => {
    const units = [{ code: 'PZA', name: 'Pieza', symbol: 'pza', dimension: 'COUNT' }]
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(units))

    const result = await listUnits(fetcher, 'company-1', 'company-jwt')

    expect(result.data).toEqual(units)
    expect(fetcher.mock.calls[0][0]).toBe('/api/inv/api/v1/companies/company-1/units-of-measure')
    expect(headers(fetcher.mock.calls[0][1]).get('authorization')).toBe('Bearer company-jwt')
  })

  it('lists company products with inventory fields and numeric quantities intact', async () => {
    const products = [{
      id: 'product-1', publicProductId: 'product-public-1', companyId: 'company-1', sku: 'CAF-250',
      name: 'Café molido', categoryId: 'cat-1', stockUnitCode: 'PZA', purchaseUnitCode: 'PZA',
      saleUnitCode: 'PZA', netQuantity: 0.25, netQuantityUnitCode: 'KG', trackingMode: 'NONE',
      allowNegativeStock: false, status: 'ACTIVE',
    }]
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(products))

    const result = await listProducts(fetcher, 'company-1', 'company-jwt')

    expect(result).toEqual({ data: products, status: 200 })
    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/inv/api/v1/companies/company-1/products')
    expect(init?.method).toBe('GET')
    expect(headers(init).get('authorization')).toBe('Bearer company-jwt')
    expect(init?.body).toBeUndefined()
    expect(result.data[0].netQuantity).toBe(0.25)
  })

  it('lists company warehouses using the company warehouses read route', async () => {
    const warehouses = [{ id: 'wh-1', publicWarehouseId: 'wh-public-1', companyId: 'company-1', scope: 'COMPANY', branchId: null, code: 'CENTRAL', name: 'Almacén central', status: 'ACTIVE' }]
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(warehouses))

    const result = await listCompanyWarehouses(fetcher, 'company-1', 'company-jwt')

    expect(result).toEqual({ data: warehouses, status: 200 })
    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/inv/api/v1/companies/company-1/warehouses')
    expect(init?.method).toBe('GET')
    expect(headers(init).get('authorization')).toBe('Bearer company-jwt')
  })

  it('lists warehouses available to a branch using the branch warehouses route', async () => {
    const warehouses = [{ id: 'wh-branch-1', companyId: 'company-1', scope: 'BRANCH_OWNED', branchId: 'branch-1', code: 'SUC-001', name: 'Sucursal Centro', status: 'ACTIVE' }]
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(warehouses))

    const result = await listBranchWarehouses(fetcher, 'branch-1', 'company-jwt')

    expect(result).toEqual({ data: warehouses, status: 200 })
    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/inv/api/v1/branches/branch-1/warehouses')
    expect(init?.method).toBe('GET')
    expect(headers(init).get('authorization')).toBe('Bearer company-jwt')
  })

  it('gets stock availability and encodes the optional productId query parameter', async () => {
    const availability = [{ warehouseId: 'wh-1', productId: 'product-1', onHand: 8.5, reserved: 2.25, available: 6.25 }]
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(availability))

    const result = await getStockAvailability(fetcher, 'company-1', 'company-jwt', { productId: 'product-1' })

    expect(result).toEqual({ data: availability, status: 200 })
    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/inv/api/v1/companies/company-1/stock/availability?productId=product-1')
    expect(init?.method).toBe('GET')
    expect(headers(init).get('authorization')).toBe('Bearer company-jwt')
    expect(result.data[0].available).toBe(6.25)

    const withoutFilter = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(availability))
    await getStockAvailability(withoutFilter, 'company-1', 'company-jwt')
    expect(withoutFilter.mock.calls[0][0]).toBe('/api/inv/api/v1/companies/company-1/stock/availability')
  })
})
