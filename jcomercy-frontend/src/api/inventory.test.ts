import { describe, expect, it, vi } from 'vitest'
import {
  createProduct,
  getStockAvailability,
  listBranchWarehouses,
  listCompanyWarehouses,
  listProducts,
  listUnits,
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

  it('lists available units without exposing a token', async () => {
    const units = [{ code: 'PZA', name: 'Pieza', symbol: 'pza', dimension: 'COUNT' }]
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(units))

    const result = await listUnits(fetcher)

    expect(result.data).toEqual(units)
    expect(fetcher.mock.calls[0][0]).toBe('/api/inv/api/v1/units-of-measure')
    expect(headers(fetcher.mock.calls[0][1]).has('authorization')).toBe(false)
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
