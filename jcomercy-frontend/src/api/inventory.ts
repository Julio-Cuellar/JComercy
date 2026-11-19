import { requestJson, type Fetcher, type JsonResponse } from './http'
import type { AdjustStockRequest, CreateBranchWarehouseRequest, CreateLocationRequest, CreateProductRequest, CreateWarehouseRequest, GrantBranchAccessRequest, InventoryMovement, Product, StockAvailability, StockAvailabilityQuery, StockBalance, StockOperationRequest, StockOperationResult, UnitOfMeasure, Warehouse, WarehouseLocation } from './types'

function productQuery(query?: StockAvailabilityQuery): string {
  return query?.productId ? `?productId=${encodeURIComponent(query.productId)}` : ''
}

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

export function listUnits(fetcher: Fetcher, companyId: string, token: string): Promise<JsonResponse<UnitOfMeasure[]>> {
  return requestJson(fetcher, 'inv', `/api/v1/companies/${encodeURIComponent(companyId)}/units-of-measure`, { token })
}

export function listCompanyWarehouses(fetcher: Fetcher, companyId: string, token: string): Promise<JsonResponse<Warehouse[]>> {
  return requestJson(fetcher, 'inv', `/api/v1/companies/${encodeURIComponent(companyId)}/warehouses`, { token })
}

export function createWarehouse(
  fetcher: Fetcher,
  companyId: string,
  token: string,
  idempotencyKey: string,
  request: CreateWarehouseRequest,
): Promise<JsonResponse<Warehouse>> {
  return requestJson(fetcher, 'inv', `/api/v1/companies/${encodeURIComponent(companyId)}/warehouses`, {
    method: 'POST', token, idempotencyKey, body: request,
  })
}

export function createBranchWarehouse(
  fetcher: Fetcher,
  companyId: string,
  branchId: string,
  token: string,
  idempotencyKey: string,
  request: CreateBranchWarehouseRequest,
): Promise<JsonResponse<Warehouse>> {
  return requestJson(fetcher, 'inv', `/api/v1/companies/${encodeURIComponent(companyId)}/branches/${encodeURIComponent(branchId)}/warehouses`, {
    method: 'POST', token, idempotencyKey, body: request,
  })
}

export function activateWarehouse(
  fetcher: Fetcher,
  warehouseId: string,
  token: string,
  idempotencyKey: string,
): Promise<JsonResponse<Warehouse>> {
  return requestJson(fetcher, 'inv', `/api/v1/warehouses/${encodeURIComponent(warehouseId)}/activate`, {
    method: 'POST', token, idempotencyKey,
  })
}

export function authorizeBranch(
  fetcher: Fetcher,
  warehouseId: string,
  token: string,
  idempotencyKey: string,
  request: GrantBranchAccessRequest,
): Promise<JsonResponse<unknown>> {
  return requestJson(fetcher, 'inv', `/api/v1/warehouses/${encodeURIComponent(warehouseId)}/branches`, {
    method: 'POST', token, idempotencyKey, body: request,
  })
}

export function createLocation(
  fetcher: Fetcher,
  warehouseId: string,
  token: string,
  idempotencyKey: string,
  request: CreateLocationRequest,
): Promise<JsonResponse<WarehouseLocation>> {
  return requestJson(fetcher, 'inv', `/api/v1/warehouses/${encodeURIComponent(warehouseId)}/locations`, {
    method: 'POST', token, idempotencyKey, body: request,
  })
}

export function listLocations(fetcher: Fetcher, warehouseId: string, token: string): Promise<JsonResponse<WarehouseLocation[]>> {
  return requestJson(fetcher, 'inv', `/api/v1/warehouses/${encodeURIComponent(warehouseId)}/locations`, { token })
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
  const queryString = productQuery(query)
  return requestJson(fetcher, 'inv', `/api/v1/companies/${encodeURIComponent(companyId)}/stock/availability${queryString}`, { token })
}

export function getBalances(
  fetcher: Fetcher,
  companyId: string,
  token: string,
  query?: StockAvailabilityQuery,
): Promise<JsonResponse<StockBalance[]>> {
  return requestJson(fetcher, 'inv', `/api/v1/companies/${encodeURIComponent(companyId)}/stock/balances${productQuery(query)}`, { token })
}

export function getMovements(
  fetcher: Fetcher,
  companyId: string,
  token: string,
  query?: StockAvailabilityQuery,
): Promise<JsonResponse<InventoryMovement[]>> {
  return requestJson(fetcher, 'inv', `/api/v1/companies/${encodeURIComponent(companyId)}/stock/movements${productQuery(query)}`, { token })
}

function stockOperationPath(companyId: string, branchId: string, operation: 'receipts' | 'issues' | 'adjustments'): string {
  return `/api/v1/companies/${encodeURIComponent(companyId)}/branches/${encodeURIComponent(branchId)}/stock/${operation}`
}

export function receiveStock(
  fetcher: Fetcher,
  companyId: string,
  branchId: string,
  token: string,
  idempotencyKey: string,
  request: StockOperationRequest,
): Promise<JsonResponse<StockOperationResult>> {
  return requestJson(fetcher, 'inv', stockOperationPath(companyId, branchId, 'receipts'), { method: 'POST', token, idempotencyKey, body: request })
}

export function issueStock(
  fetcher: Fetcher,
  companyId: string,
  branchId: string,
  token: string,
  idempotencyKey: string,
  request: StockOperationRequest,
): Promise<JsonResponse<StockOperationResult>> {
  return requestJson(fetcher, 'inv', stockOperationPath(companyId, branchId, 'issues'), { method: 'POST', token, idempotencyKey, body: request })
}

export function adjustStock(
  fetcher: Fetcher,
  companyId: string,
  branchId: string,
  token: string,
  idempotencyKey: string,
  request: AdjustStockRequest,
): Promise<JsonResponse<StockOperationResult>> {
  return requestJson(fetcher, 'inv', stockOperationPath(companyId, branchId, 'adjustments'), { method: 'POST', token, idempotencyKey, body: request })
}
