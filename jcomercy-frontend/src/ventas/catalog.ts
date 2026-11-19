import { getStockAvailability, listBranchWarehouses, listProducts } from '../api/inventory'
import type { Fetcher } from '../api/http'
import { listPrices } from '../api/sales'
import type { Price, Product, StockAvailability, Warehouse } from '../api/types'
import { centsFromAmount } from './money'

export interface CatalogSession {
  companyId: string
  branchId: string
  token: string
}

export type CatalogItemStatus = 'sellable' | 'inactive' | 'tracked' | 'no-price'

export interface CatalogItem {
  productId: string
  sku: string
  name: string
  saleUnitCode: string
  unitPriceCents: number | null
  status: CatalogItemStatus
  reason: string | null
  availableByWarehouse: Record<string, number>
}

export interface Catalog {
  warehouses: Warehouse[]
  items: CatalogItem[]
  fetchedAt: number
  availabilityOk: boolean
}

type AvailabilityResult =
  | { ok: true; rows: StockAvailability[] }
  | { ok: false; rows: StockAvailability[] }

function makeCatalogItem(
  product: Product,
  price: Price | undefined,
  availableByWarehouse: Record<string, number>,
): CatalogItem {
  let status: CatalogItemStatus
  let reason: string | null

  if (product.status !== 'ACTIVE') {
    status = 'inactive'
    reason = 'Este producto está inactivo. Pide a tu encargado que lo active para poder venderlo.'
  } else if (product.trackingMode !== 'NONE') {
    status = 'tracked'
    reason = 'Este producto requiere control por lote o serie y no se puede vender desde esta pantalla.'
  } else if (!price) {
    status = 'no-price'
    reason = 'Este producto no tiene precio. Pide a tu encargado que lo agregue antes de venderlo.'
  } else {
    status = 'sellable'
    reason = null
  }

  return {
    productId: product.id,
    sku: product.sku,
    name: product.name,
    saleUnitCode: product.saleUnitCode,
    unitPriceCents: price ? centsFromAmount(price.amount) : null,
    status,
    reason,
    availableByWarehouse,
  }
}

export async function loadCatalog(
  fetcher: Fetcher,
  session: CatalogSession,
  now: () => number = Date.now,
): Promise<Catalog> {
  const productsRequest = listProducts(fetcher, session.companyId, session.token)
  const pricesRequest = listPrices(fetcher, session.companyId, session.token)
  const warehousesRequest = listBranchWarehouses(fetcher, session.branchId, session.token)
  const availabilityRequest: Promise<AvailabilityResult> = getStockAvailability(
    fetcher,
    session.companyId,
    session.token,
  ).then(
    ({ data }): AvailabilityResult => ({ ok: true, rows: data }),
    (): AvailabilityResult => ({ ok: false, rows: [] }),
  )

  const [productsResult, pricesResult, warehousesResult, availabilityResult] = await Promise.all([
    productsRequest,
    pricesRequest,
    warehousesRequest,
    availabilityRequest,
  ])

  const pricesByProductId = new Map(pricesResult.data.map((price) => [price.productId, price]))
  const availabilityByProductId = new Map<string, Record<string, number>>()
  if (availabilityResult.ok) {
    for (const row of availabilityResult.rows) {
      const byWarehouse = availabilityByProductId.get(row.productId) ?? {}
      byWarehouse[row.warehouseId] = row.available
      availabilityByProductId.set(row.productId, byWarehouse)
    }
  }

  const collator = new Intl.Collator('es', { sensitivity: 'base' })
  const items = productsResult.data
    .map((product) => makeCatalogItem(
      product,
      pricesByProductId.get(product.id),
      availabilityByProductId.get(product.id) ?? {},
    ))
    .sort((left, right) => {
      const sellableFirst = Number(right.status === 'sellable') - Number(left.status === 'sellable')
      return sellableFirst || collator.compare(left.name, right.name)
    })

  return {
    warehouses: warehousesResult.data,
    items,
    fetchedAt: now(),
    availabilityOk: availabilityResult.ok,
  }
}

export function chooseWarehouse(warehouses: Warehouse[], preferredId?: string): string | null {
  const activeWarehouses = warehouses.filter((warehouse) => warehouse.status === 'ACTIVE')
  if (activeWarehouses.length === 1) return activeWarehouses[0].id
  if (preferredId && activeWarehouses.some((warehouse) => warehouse.id === preferredId)) return preferredId
  return null
}

export function branchLabel(warehouses: Warehouse[], branchId: string): string {
  const branchWarehouse = warehouses.find((warehouse) =>
    warehouse.status === 'ACTIVE' && warehouse.scope === 'BRANCH_OWNED' && warehouse.branchId === branchId,
  )
  if (branchWarehouse) return branchWarehouse.name

  const firstActiveWarehouse = warehouses.find((warehouse) => warehouse.status === 'ACTIVE')
  return firstActiveWarehouse?.name ?? 'Tu sucursal'
}

export function isStale(fetchedAt: number, now: number, maxAge = 60_000): boolean {
  return now - fetchedAt >= maxAge
}
