import { describe, expect, it, vi } from 'vitest'
import {
  getStockAvailability,
  listBranchWarehouses,
  listCompanyWarehouses,
  listProducts,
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
