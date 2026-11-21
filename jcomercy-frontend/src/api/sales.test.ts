import { describe, expect, it, vi } from 'vitest'
import { cancelSale, createSale, getSale, listPrices, listSales, setPrice } from './sales'

function jsonResponse<T>(data: T, status = 200): Response {
  return {
    ok: true,
    status,
    headers: { get: () => 'application/json' },
    json: async () => data,
    text: async () => JSON.stringify(data),
  } as unknown as Response
}

function headers(init?: RequestInit): Headers {
  return new Headers(init?.headers)
}

const sale = {
  saleId: 'sale-1',
  folio: 'TCK-000123',
  channel: 'MOSTRADOR',
  externalReference: null,
  status: 'COMPLETED',
  branchId: 'branch-1',
  warehouseId: 'warehouse-1',
  currency: 'MXN',
  total: 45.5,
  received: 50,
  change: 4.5,
  lines: [{ lineNumber: 1, productId: 'product-1', sku: 'CAF-250', name: 'Café molido', quantity: 1, unitPrice: 45.5, lineTotal: 45.5 }],
  payments: [{ method: 'CASH', amount: 50, reference: null }],
  actorUserId: 'user-1',
  createdAt: '2026-11-19T12:00:00Z',
  completedAt: '2026-11-19T12:00:01Z',
  cancelledAt: null,
  cancelReason: null,
}

describe('sales endpoints', () => {
  it('sets the price with the company token', async () => {
    const price = { productId: 'product-1', amount: 25.5, currency: 'MXN', updatedAt: '2026-11-19T12:00:00Z' }
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(price))

    const result = await setPrice(fetcher, 'company-1', 'product-1', 'company-jwt', { amount: 25.5, currency: 'MXN' })

    expect(result.data).toEqual(price)
    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/sales/api/v1/companies/company-1/products/product-1/price')
    expect(init?.method).toBe('PUT')
    expect(headers(init).get('authorization')).toBe('Bearer company-jwt')
    expect(JSON.parse(String(init?.body))).toEqual({ amount: 25.5, currency: 'MXN' })
  })

  it('lists company prices with amount and currency from the sales contract', async () => {
    const prices = [{ productId: 'product-1', amount: 45.5, currency: 'MXN', updatedAt: '2026-11-19T11:00:00Z' }]
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(prices))

    const result = await listPrices(fetcher, 'company-1', 'company-jwt')

    expect(result).toEqual({ data: prices, status: 200 })
    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/sales/api/v1/companies/company-1/prices')
    expect(init?.method).toBe('GET')
    expect(headers(init).get('authorization')).toBe('Bearer company-jwt')
    expect(result.data[0].amount).toBe(45.5)
    expect(typeof result.data[0].amount).toBe('number')
  })

  it('creates a sale with an explicit idempotency key and preserves the HTTP status', async () => {
    const request = {
      warehouseId: 'warehouse-1',
      lines: [{ productId: 'product-1', quantity: 1.5 }],
      payments: [{ method: 'CASH' as const, amount: 70.25 }],
    }
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(sale, 201))

    const result = await createSale(fetcher, 'company-1', 'branch-1', 'company-jwt', 'checkout-attempt-7', request)

    expect(result).toEqual({ sale, status: 201 })
    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/sales/api/v1/companies/company-1/branches/branch-1/sales')
    expect(init?.method).toBe('POST')
    expect(headers(init).get('authorization')).toBe('Bearer company-jwt')
    expect(headers(init).get('content-type')).toBe('application/json')
    expect(headers(init).get('idempotency-key')).toBe('checkout-attempt-7')
    expect(init?.body).toBe(JSON.stringify(request))
    expect(typeof request.lines[0].quantity).toBe('number')
    expect(typeof result.sale.total).toBe('number')
  })

  it('returns status 200 when the same idempotency key returns an existing sale', async () => {
    const request = { warehouseId: 'warehouse-1', lines: [{ productId: 'product-1', quantity: 1 }], payments: [{ method: 'CARD' as const, amount: 45.5 }] }
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(sale, 200))

    const result = await createSale(fetcher, 'company-1', 'branch-1', 'company-jwt', 'same-checkout-attempt', request)

    expect(result).toEqual({ sale, status: 200 })
    expect(headers(fetcher.mock.calls[0][1]).get('idempotency-key')).toBe('same-checkout-attempt')
  })

  it('lists sales for a branch', async () => {
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse([sale]))

    const result = await listSales(fetcher, 'company-1', 'branch-1', 'company-jwt')

    expect(result).toEqual({ data: [sale], status: 200 })
    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/sales/api/v1/companies/company-1/branches/branch-1/sales')
    expect(init?.method).toBe('GET')
    expect(headers(init).get('authorization')).toBe('Bearer company-jwt')
    expect(init?.body).toBeUndefined()
  })

  it('gets one sale by its saleId', async () => {
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(sale))

    const result = await getSale(fetcher, 'company-1', 'branch-1', 'sale-1', 'company-jwt')

    expect(result).toEqual({ data: sale, status: 200 })
    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/sales/api/v1/companies/company-1/branches/branch-1/sales/sale-1')
    expect(init?.method).toBe('GET')
    expect(headers(init).get('authorization')).toBe('Bearer company-jwt')
  })

  it('cancels a sale by posting the required reason', async () => {
    const cancelled = { ...sale, status: 'CANCELLED', cancelledAt: '2026-11-19T12:10:00Z', cancelReason: 'Cobro duplicado' }
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(cancelled))

    const result = await cancelSale(fetcher, 'company-1', 'branch-1', 'sale-1', 'company-jwt', { reason: 'Cobro duplicado' })

    expect(result).toEqual({ data: cancelled, status: 200 })
    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/sales/api/v1/companies/company-1/branches/branch-1/sales/sale-1/cancellation')
    expect(init?.method).toBe('POST')
    expect(headers(init).get('authorization')).toBe('Bearer company-jwt')
    expect(headers(init).get('content-type')).toBe('application/json')
    expect(headers(init).has('idempotency-key')).toBe(false)
    expect(init?.body).toBe(JSON.stringify({ reason: 'Cobro duplicado' }))
  })
})
