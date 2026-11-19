import { requestJson, type Fetcher, type JsonResponse } from './http'
import type { CancelSaleRequest, CreateSaleRequest, Price, Sale } from './types'

function branchSalesPath(companyId: string, branchId: string): string {
  return `/api/v1/companies/${encodeURIComponent(companyId)}/branches/${encodeURIComponent(branchId)}/sales`
}

export function listPrices(fetcher: Fetcher, companyId: string, token: string): Promise<JsonResponse<Price[]>> {
  return requestJson(fetcher, 'sales', `/api/v1/companies/${encodeURIComponent(companyId)}/prices`, { token })
}

export function setPrice(
  fetcher: Fetcher,
  companyId: string,
  productId: string,
  token: string,
  request: Pick<Price, 'amount' | 'currency'>,
): Promise<JsonResponse<Price>> {
  return requestJson(fetcher, 'sales', `/api/v1/companies/${encodeURIComponent(companyId)}/products/${encodeURIComponent(productId)}/price`, {
    method: 'PUT', token, body: request,
  })
}

export async function createSale(
  fetcher: Fetcher,
  companyId: string,
  branchId: string,
  token: string,
  idempotencyKey: string,
  request: CreateSaleRequest,
): Promise<{ sale: Sale; status: number }> {
  const result = await requestJson<Sale, CreateSaleRequest>(fetcher, 'sales', branchSalesPath(companyId, branchId), {
    method: 'POST',
    token,
    idempotencyKey,
    body: request,
  })
  return { sale: result.data, status: result.status }
}

export function listSales(fetcher: Fetcher, companyId: string, branchId: string, token: string): Promise<JsonResponse<Sale[]>> {
  return requestJson(fetcher, 'sales', branchSalesPath(companyId, branchId), { token })
}

export function getSale(
  fetcher: Fetcher,
  companyId: string,
  branchId: string,
  saleId: string,
  token: string,
): Promise<JsonResponse<Sale>> {
  return requestJson(fetcher, 'sales', `${branchSalesPath(companyId, branchId)}/${encodeURIComponent(saleId)}`, { token })
}

export function cancelSale(
  fetcher: Fetcher,
  companyId: string,
  branchId: string,
  saleId: string,
  token: string,
  request: CancelSaleRequest,
): Promise<JsonResponse<Sale>> {
  return requestJson(fetcher, 'sales', `${branchSalesPath(companyId, branchId)}/${encodeURIComponent(saleId)}/cancellation`, {
    method: 'POST',
    token,
    body: request,
  })
}
