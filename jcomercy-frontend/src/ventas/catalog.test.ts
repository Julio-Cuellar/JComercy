import { describe, expect, it } from 'vitest'
import { ApiError, NetworkError, type Fetcher } from '../api/http'
import type { Price, Product, StockAvailability, Warehouse } from '../api/types'
import { branchLabel, chooseWarehouse, isStale, loadCatalog } from './catalog'

function jsonResponse(data: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => 'application/json' },
    text: async () => JSON.stringify(data),
  } as unknown as Response
}

function product(overrides: Partial<Product> & Pick<Product, 'id' | 'publicProductId' | 'name'>): Product {
  return {
    id: overrides.id,
    publicProductId: overrides.publicProductId,
    companyId: 'company-1',
    sku: overrides.sku ?? overrides.id,
    name: overrides.name,
    categoryId: null,
    stockUnitCode: 'PZA',
    purchaseUnitCode: 'PZA',
    saleUnitCode: overrides.saleUnitCode ?? 'PZA',
    netQuantity: null,
    netQuantityUnitCode: null,
    trackingMode: overrides.trackingMode ?? 'NONE',
    allowNegativeStock: false,
    status: overrides.status ?? 'ACTIVE',
  }
}

function warehouse(overrides: Partial<Warehouse> & Pick<Warehouse, 'id' | 'name'>): Warehouse {
  return {
    companyId: 'company-1',
    scope: overrides.scope ?? 'BRANCH_OWNED',
    branchId: overrides.branchId === undefined ? 'branch-1' : overrides.branchId,
    code: overrides.code ?? overrides.id,
    status: overrides.status ?? 'ACTIVE',
    ...overrides,
  }
}

const session = { companyId: 'company-1', branchId: 'branch-1', token: 'company-token' }

describe('loadCatalog', () => {
  it('starts products, prices, branch warehouses, and availability together before any response resolves', async () => {
    const pending: Array<(response: Response) => void> = []
    const requested: string[] = []
    const fetcher: Fetcher = async (input) => {
      requested.push(String(input))
      return new Promise<Response>((resolve) => pending.push(resolve))
    }

    const resultPromise = loadCatalog(fetcher, session, () => 1234)

    expect(requested).toHaveLength(4)
    expect(requested).toEqual(expect.arrayContaining([
      '/api/inv/api/v1/companies/company-1/products',
      '/api/sales/api/v1/companies/company-1/prices',
      '/api/inv/api/v1/branches/branch-1/warehouses',
      '/api/inv/api/v1/companies/company-1/stock/availability',
    ]))
    expect(pending).toHaveLength(4)

    for (const resolve of pending) resolve(jsonResponse([]))
    await expect(resultPromise).resolves.toMatchObject({
      warehouses: [],
      items: [],
      fetchedAt: 1234,
      availabilityOk: true,
    })
  })

  it('joins prices and stock by Product.id (never publicProductId), converts prices to cents, and reads available rather than onHand', async () => {
    const products = [product({ id: 'product-id', publicProductId: 'public-product-id', name: 'Café', sku: 'CAF-1', saleUnitCode: 'KG' })]
    const prices: Price[] = [{ productId: 'product-id', amount: 19.95, currency: 'MXN', updatedAt: '2026-11-19T10:00:00Z' }]
    const availability: StockAvailability[] = [
      { warehouseId: 'wh-1', productId: 'product-id', onHand: 10, reserved: 7, available: 3 },
    ]
    const fetcher: Fetcher = async (input) => {
      const url = String(input)
      if (url.endsWith('/products')) return jsonResponse(products)
      if (url.endsWith('/prices')) return jsonResponse(prices)
      if (url.endsWith('/warehouses')) return jsonResponse([warehouse({ id: 'wh-1', name: 'Centro' })])
      if (url.endsWith('/stock/availability')) return jsonResponse(availability)
      throw new Error(`Ruta inesperada: ${url}`)
    }

    const catalog = await loadCatalog(fetcher, session, () => 5000)

    expect(catalog.items).toEqual([{
      productId: 'product-id',
      sku: 'CAF-1',
      name: 'Café',
      saleUnitCode: 'KG',
      unitPriceCents: 1995,
      status: 'sellable',
      reason: null,
      availableByWarehouse: { 'wh-1': 3 },
    }])
    expect(catalog.availabilityOk).toBe(true)
  })

  it('uses inactive, tracked, and no-price precedence and gives each blocked item a distinct cashier-facing reason', async () => {
    const products = [
      product({ id: 'p-inactive', publicProductId: 'inactive', name: 'Fuera de venta', status: 'INACTIVE', trackingMode: 'LOT' }),
      product({ id: 'p-tracked', publicProductId: 'tracked', name: 'Con serie', trackingMode: 'SERIAL' }),
      product({ id: 'p-unpriced', publicProductId: 'unpriced', name: 'Sin precio' }),
      product({ id: 'p-ready', publicProductId: 'ready', name: 'Disponible' }),
    ]
    const prices: Price[] = [
      { productId: 'p-inactive', amount: 1, currency: 'MXN', updatedAt: '' },
      { productId: 'p-tracked', amount: 2, currency: 'MXN', updatedAt: '' },
      { productId: 'p-ready', amount: 3, currency: 'MXN', updatedAt: '' },
    ]
    const fetcher: Fetcher = async (input) => {
      const url = String(input)
      if (url.endsWith('/products')) return jsonResponse(products)
      if (url.endsWith('/prices')) return jsonResponse(prices)
      if (url.endsWith('/warehouses')) return jsonResponse([])
      if (url.endsWith('/stock/availability')) return jsonResponse([])
      throw new Error(`Ruta inesperada: ${url}`)
    }

    const { items } = await loadCatalog(fetcher, session)
    const byId = Object.fromEntries(items.map((item) => [item.productId, item]))

    expect(byId['p-inactive']).toMatchObject({ status: 'inactive', unitPriceCents: 100 })
    expect(byId['p-tracked']).toMatchObject({ status: 'tracked', unitPriceCents: 200 })
    expect(byId['p-unpriced']).toMatchObject({ status: 'no-price', unitPriceCents: null })
    expect(byId['p-ready']).toMatchObject({ status: 'sellable', unitPriceCents: 300, reason: null })
    expect(byId['p-inactive'].reason).toBe('Este producto está inactivo. Pide a tu encargado que lo active para poder venderlo.')
    expect(byId['p-tracked'].reason).toBe('Este producto requiere control por lote o serie y no se puede vender desde esta pantalla.')
    expect(byId['p-unpriced'].reason).toBe('Este producto no tiene precio. Pide a tu encargado que lo agregue antes de venderlo.')
    expect(new Set([byId['p-inactive'].reason, byId['p-tracked'].reason, byId['p-unpriced'].reason]).size).toBe(3)
    expect([byId['p-inactive'].reason, byId['p-tracked'].reason, byId['p-unpriced'].reason].join(' ')).not.toMatch(/tracking|endpoint/i)
  })

  it('orders sellable products first and sorts each group by Spanish name, ignoring case and accents while placing ñ after n', async () => {
    const products = [
      product({ id: 'p1', publicProductId: '1', name: 'Ñame' }),
      product({ id: 'p2', publicProductId: '2', name: 'nube' }),
      product({ id: 'p3', publicProductId: '3', name: 'Árbol' }),
      product({ id: 'p4', publicProductId: '4', name: 'arbol' }),
      product({ id: 'p5', publicProductId: '5', name: 'Limón', status: 'INACTIVE' }),
      product({ id: 'p6', publicProductId: '6', name: 'limon', status: 'INACTIVE' }),
    ]
    const prices: Price[] = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6']
      .map((productId) => ({ productId, amount: 1, currency: 'MXN', updatedAt: '' }))
    const fetcher: Fetcher = async (input) => {
      const url = String(input)
      if (url.endsWith('/products')) return jsonResponse(products)
      if (url.endsWith('/prices')) return jsonResponse(prices)
      if (url.endsWith('/warehouses')) return jsonResponse([])
      if (url.endsWith('/stock/availability')) return jsonResponse([])
      throw new Error(`Ruta inesperada: ${url}`)
    }

    const { items } = await loadCatalog(fetcher, session)

    expect(items.map(({ productId }) => productId)).toEqual(['p3', 'p4', 'p2', 'p1', 'p5', 'p6'])
  })

  it('keeps a product without stock rows distinguishable from zero stock', async () => {
    const products = [
      product({ id: 'p-with-row', publicProductId: '1', name: 'Con fila' }),
      product({ id: 'p-without-row', publicProductId: '2', name: 'Sin fila' }),
    ]
    const prices: Price[] = products.map(({ id }) => ({ productId: id, amount: 1, currency: 'MXN', updatedAt: '' }))
    const availability: StockAvailability[] = [
      { warehouseId: 'wh-1', productId: 'p-with-row', onHand: 5, reserved: 5, available: 0 },
    ]
    const fetcher: Fetcher = async (input) => {
      const url = String(input)
      if (url.endsWith('/products')) return jsonResponse(products)
      if (url.endsWith('/prices')) return jsonResponse(prices)
      if (url.endsWith('/warehouses')) return jsonResponse([warehouse({ id: 'wh-1', name: 'Centro' })])
      if (url.endsWith('/stock/availability')) return jsonResponse(availability)
      throw new Error(`Ruta inesperada: ${url}`)
    }

    const { items } = await loadCatalog(fetcher, session)
    const byId = Object.fromEntries(items.map((item) => [item.productId, item]))

    expect(byId['p-with-row'].availableByWarehouse).toEqual({ 'wh-1': 0 })
    expect(byId['p-without-row'].availableByWarehouse).toEqual({})
  })

  it.each([
    ['products', '/products'],
    ['prices', '/prices'],
    ['branch warehouses', '/warehouses'],
  ])('rejects with the original API error when %s cannot be loaded', async (_label, failingSuffix) => {
    const failure = { code: 'CATALOG_UNAVAILABLE', message: 'No disponible' }
    const fetcher: Fetcher = async (input) => String(input).endsWith(failingSuffix)
      ? jsonResponse(failure, 503)
      : jsonResponse([])

    const promise = loadCatalog(fetcher, session)

    await expect(promise).rejects.toMatchObject({
      name: 'ApiError',
      status: 503,
      code: 'CATALOG_UNAVAILABLE',
    })
    await expect(promise).rejects.toBeInstanceOf(ApiError)
  })

  it('preserves a network failure from a required catalog request', async () => {
    const networkFailureFetcher: Fetcher = async (input) => {
      if (String(input).endsWith('/prices')) throw new TypeError('offline')
      return jsonResponse([])
    }

    await expect(loadCatalog(networkFailureFetcher, session)).rejects.toBeInstanceOf(NetworkError)
  })

  it('returns an empty availability map for every item when availability alone is forbidden', async () => {
    const products = [product({ id: 'p1', publicProductId: '1', name: 'Café' })]
    const prices: Price[] = [{ productId: 'p1', amount: 1.25, currency: 'MXN', updatedAt: '' }]
    const fetcher: Fetcher = async (input) => {
      const url = String(input)
      if (url.endsWith('/products')) return jsonResponse(products)
      if (url.endsWith('/prices')) return jsonResponse(prices)
      if (url.endsWith('/warehouses')) return jsonResponse([warehouse({ id: 'wh-1', name: 'Centro' })])
      if (url.endsWith('/stock/availability')) return jsonResponse({ code: 'FORBIDDEN' }, 403)
      throw new Error(`Ruta inesperada: ${url}`)
    }

    await expect(loadCatalog(fetcher, session)).resolves.toMatchObject({
      availabilityOk: false,
      items: [{ productId: 'p1', availableByWarehouse: {} }],
    })
  })
})

describe('chooseWarehouse', () => {
  const active = warehouse({ id: 'active-1', name: 'Centro' })
  const secondActive = warehouse({ id: 'active-2', name: 'Norte' })
  const inactive = warehouse({ id: 'inactive', name: 'Cerrado', status: 'INACTIVE' })

  it('returns the only active warehouse even when inactive warehouses are also listed', () => {
    expect(chooseWarehouse([inactive, active])).toBe('active-1')
  })

  it('uses the preferred id only when it belongs to one of several active warehouses', () => {
    expect(chooseWarehouse([active, secondActive], 'active-2')).toBe('active-2')
    expect(chooseWarehouse([active, secondActive], 'inactive')).toBeNull()
    expect(chooseWarehouse([active, secondActive])).toBeNull()
  })

  it('returns null when no active warehouse is available', () => {
    expect(chooseWarehouse([inactive])).toBeNull()
    expect(chooseWarehouse([])).toBeNull()
  })
})

describe('branchLabel', () => {
  it('prefers the name of a warehouse owned by the active branch', () => {
    const warehouses = [
      warehouse({ id: 'shared', name: 'Almacén compartido', scope: 'COMPANY_SHARED', branchId: null }),
      warehouse({ id: 'own', name: 'Sucursal Centro', scope: 'BRANCH_OWNED', branchId: 'branch-1' }),
    ]

    expect(branchLabel(warehouses, 'branch-1')).toBe('Sucursal Centro')
  })

  it('falls back to the first active warehouse name, then to “Tu sucursal”', () => {
    expect(branchLabel([
      warehouse({ id: 'inactive', name: 'Cerrado', status: 'INACTIVE' }),
      warehouse({ id: 'shared', name: 'Almacén Norte', scope: 'COMPANY_SHARED', branchId: null }),
    ], 'branch-1')).toBe('Almacén Norte')
    expect(branchLabel([warehouse({ id: 'inactive', name: 'Cerrado', status: 'INACTIVE' })], 'branch-1')).toBe('Tu sucursal')
  })
})

describe('isStale', () => {
  it('marks availability stale at and after one minute, but fresh before the limit', () => {
    expect(isStale(40_000, 99_999)).toBe(false)
    expect(isStale(40_000, 100_000)).toBe(true)
    expect(isStale(40_000, 100_001)).toBe(true)
  })

  it('accepts a caller-supplied maximum age', () => {
    expect(isStale(1_000, 1_499, 500)).toBe(false)
    expect(isStale(1_000, 1_500, 500)).toBe(true)
  })
})
