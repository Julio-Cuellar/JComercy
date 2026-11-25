import { requestJson, type Fetcher, type JsonResponse } from './http'
import type {
  AccountTokenResponse,
  AccountRegistrationRequest,
  CreateCompanyRequest,
  CompanyOnboardingRequest,
  CompanyOnboardingResponse,
  CompanyProfile,
  BranchProfile,
  BranchPage,
  CompanyAccess,
  CompanySessionResponse,
  EnterCompanyRequest,
  EmployeeInvitationPreview,
  LoginRequest,
  RefreshAccountTokenRequest,
  RegisteredAccount,
  RegisteredCompany,
} from './types'

export function login(fetcher: Fetcher, request: LoginRequest): Promise<JsonResponse<AccountTokenResponse>> {
  return requestJson(fetcher, 'cm', '/api/v1/auth/login', { method: 'POST', body: request })
}

export function registerAccount(
  fetcher: Fetcher,
  request: AccountRegistrationRequest,
  idempotencyKey: string,
): Promise<JsonResponse<RegisteredAccount>> {
  return requestJson(fetcher, 'cm', '/api/v1/accounts/registration', {
    method: 'POST',
    body: request,
    idempotencyKey,
  })
}

export function createCompany(
  fetcher: Fetcher,
  accountId: string,
  accountToken: string,
  request: CreateCompanyRequest,
  idempotencyKey: string,
): Promise<JsonResponse<RegisteredCompany>> {
  return requestJson(fetcher, 'cm', `/api/v1/accounts/${encodeURIComponent(accountId)}/companies`, {
    method: 'POST', token: accountToken, body: request, idempotencyKey,
  })
}

export function createCompanyOnboarding(
  fetcher: Fetcher,
  accountId: string,
  accountToken: string,
  request: CompanyOnboardingRequest,
  idempotencyKey: string,
): Promise<JsonResponse<CompanyOnboardingResponse>> {
  return requestJson(fetcher, 'cm', `/api/v1/accounts/${encodeURIComponent(accountId)}/company-onboarding`, {
    method: 'POST', token: accountToken, body: request, idempotencyKey,
  })
}

export function getCompany(fetcher: Fetcher, companyId: string, companyToken: string): Promise<JsonResponse<CompanyProfile>> {
  return requestJson(fetcher, 'cm', `/api/v1/companies/${encodeURIComponent(companyId)}`, { token: companyToken })
}

export function getBranch(fetcher: Fetcher, companyId: string, branchId: string, companyToken: string): Promise<JsonResponse<BranchProfile>> {
  return requestJson(fetcher, 'cm', `/api/v1/companies/${encodeURIComponent(companyId)}/branches/${encodeURIComponent(branchId)}`, { token: companyToken })
}

export function updateCompanySettings(
  fetcher: Fetcher, companyId: string, companyToken: string,
  request: Omit<CompanyProfile, 'publicCompanyId' | 'publicAccountId' | 'status' | 'website' | 'logoUrl'> & Partial<Pick<CompanyProfile, 'website' | 'logoUrl'>>,
): Promise<JsonResponse<CompanyProfile>> {
  return requestJson(fetcher, 'cm', `/api/v1/companies/${encodeURIComponent(companyId)}`, { method: 'PATCH', token: companyToken, body: request })
}

export function updateBranchSettings(
  fetcher: Fetcher, companyId: string, branchId: string, companyToken: string,
  request: Pick<BranchProfile, 'name' | 'phoneNumber' | 'timeZone'> & { domicilio: BranchProfile['domicilio'] },
): Promise<JsonResponse<BranchProfile>> {
  return requestJson(fetcher, 'cm', `/api/v1/companies/${encodeURIComponent(companyId)}/branches/${encodeURIComponent(branchId)}`, {
    method: 'PATCH', token: companyToken, body: request,
  })
}

export function activateCompany(
  fetcher: Fetcher,
  accountId: string,
  companyId: string,
  accountToken: string,
  idempotencyKey: string,
): Promise<JsonResponse<RegisteredCompany>> {
  return requestJson(fetcher, 'cm', `/api/v1/accounts/${encodeURIComponent(accountId)}/companies/${encodeURIComponent(companyId)}/activation`, {
    method: 'POST', token: accountToken, idempotencyKey,
  })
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

export function getEmployeeInvitation(
  fetcher: Fetcher,
  code: string,
): Promise<JsonResponse<EmployeeInvitationPreview>> {
  return requestJson(fetcher, 'cm', `/api/v1/employee-invitations/${encodeURIComponent(code)}`)
}

export function acceptEmployeeInvitation(
  fetcher: Fetcher,
  code: string,
  options: { password?: string; accountToken?: string } = {},
): Promise<JsonResponse<void>> {
  return requestJson(fetcher, 'cm', `/api/v1/employee-invitations/${encodeURIComponent(code)}/acceptance`, {
    method: 'POST',
    token: options.accountToken,
    body: options.password === undefined ? undefined : { password: options.password },
  })
}
