import { requestJson, type Fetcher, type JsonResponse } from './http'
import type {
  AccountTokenResponse,
  BranchPage,
  CompanyAccess,
  CompanySessionResponse,
  EnterCompanyRequest,
  LoginRequest,
  RefreshAccountTokenRequest,
} from './types'

export function login(fetcher: Fetcher, request: LoginRequest): Promise<JsonResponse<AccountTokenResponse>> {
  return requestJson(fetcher, 'cm', '/api/v1/auth/login', { method: 'POST', body: request })
}

export function listCompanyAccesses(
  fetcher: Fetcher,
  accountId: string,
  accountToken: string,
): Promise<JsonResponse<CompanyAccess[]>> {
  return requestJson(fetcher, 'cm', `/api/v1/accounts/${encodeURIComponent(accountId)}/company-accesses`, { token: accountToken })
}

export function listBranches(
  fetcher: Fetcher,
  companyId: string,
  companyToken: string,
): Promise<JsonResponse<BranchPage>> {
  return requestJson(fetcher, 'cm', `/api/v1/companies/${encodeURIComponent(companyId)}/branches`, { token: companyToken })
}

export function enterCompany(
  fetcher: Fetcher,
  accountId: string,
  companyId: string,
  accountToken: string,
  request?: EnterCompanyRequest,
): Promise<JsonResponse<CompanySessionResponse>> {
  return requestJson(fetcher, 'cm', `/api/v1/accounts/${encodeURIComponent(accountId)}/company-accesses/${encodeURIComponent(companyId)}/session`, {
    method: 'POST',
    token: accountToken,
    body: request,
  })
}

export function refreshAccountToken(
  fetcher: Fetcher,
  refreshToken: string,
): Promise<JsonResponse<AccountTokenResponse>> {
  const body: RefreshAccountTokenRequest = { refreshToken }
  return requestJson(fetcher, 'cm', '/api/v1/auth/refresh', { method: 'POST', body })
}
