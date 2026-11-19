import { requestJson, type Fetcher, type JsonResponse } from './http'
import type { CreateProductRequest, Product, StockAvailability, StockAvailabilityQuery, UnitOfMeasure, Warehouse } from './types'

export function listProducts(fetcher: Fetcher, companyId: string, token: string): Promise<JsonResponse<Product[]>> {
  return requestJson(fetcher, 'inv', `/api/v1/companies/${encodeURIComponent(companyId)}/products`, { token })
}

export function createProduct(
  fetcher: Fetcher,
  companyId: string,
  token: string,
  idempotencyKey: string,
  request: CreateProductRequest,
): Promise<JsonResponse<Product>> {
  return requestJson(fetcher, 'inv', `/api/v1/companies/${encodeURIComponent(companyId)}/products`, {
    method: 'POST', token, idempotencyKey, body: request,
  })
}

export function listUnits(fetcher: Fetcher): Promise<JsonResponse<UnitOfMeasure[]>> {
  return requestJson(fetcher, 'inv', '/api/v1/units-of-measure')
}

export function listCompanyWarehouses(fetcher: Fetcher, companyId: string, token: string): Promise<JsonResponse<Warehouse[]>> {
  return requestJson(fetcher, 'inv', `/api/v1/companies/${encodeURIComponent(companyId)}/warehouses`, { token })
}

export function listBranchWarehouses(fetcher: Fetcher, branchId: string, token: string): Promise<JsonResponse<Warehouse[]>> {
  return requestJson(fetcher, 'inv', `/api/v1/branches/${encodeURIComponent(branchId)}/warehouses`, { token })
}

export function getStockAvailability(
  fetcher: Fetcher,
  companyId: string,
  token: string,
  query?: StockAvailabilityQuery,
): Promise<JsonResponse<StockAvailability[]>> {
  const queryString = query?.productId ? `?productId=${encodeURIComponent(query.productId)}` : ''
  return requestJson(fetcher, 'inv', `/api/v1/companies/${encodeURIComponent(companyId)}/stock/availability${queryString}`, { token })
}
