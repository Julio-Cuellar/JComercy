import { describe, expect, it, vi } from 'vitest'
import {
  enterCompany,
  acceptEmployeeInvitation,
  activateCompany,
  createCompany,
  createCompanyOnboarding,
  getCompany,
  getBranch,
  getEmployeeInvitation,
  listBranches,
  listCompanyAccesses,
  login,
  registerAccount,
  updateCompanySettings,
  updateBranchSettings,
  refreshAccountToken,
} from './companyManagement'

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

describe('company-management endpoints', () => {
  it('consulta y actualiza los datos de empresa y sucursal con la sesión de empresa', async () => {
    const company = { publicCompanyId: 'com_1', legalName: 'Café Laurel SA', tradeName: 'Café Laurel' }
    const branch = { publicBranchId: 'brn_1', name: 'Matriz' }
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(company))
    await getCompany(fetcher, 'com_1', 'company-jwt')
    const companyRequest = fetcher.mock.calls[0]
    expect(companyRequest[0]).toBe('/api/v1/companies/com_1')
    expect(headers(companyRequest[1]).get('authorization')).toBe('Bearer company-jwt')

    const branchFetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(branch))
    await getBranch(branchFetcher, 'com_1', 'brn_1', 'company-jwt')
    expect(branchFetcher.mock.calls[0][0]).toBe('/api/v1/companies/com_1/branches/brn_1')

    const payload = { legalName: 'Café Laurel SA', tradeName: 'Café Laurel', rfc: 'CAL900101AA1', taxRegime: '601',
      incorporationDate: '2020-01-15', phone: '5512345678', email: 'hola@cafelaurel.com',
      fiscalAddress: { calle: 'Reforma', numeroExterior: '100', colonia: 'Juárez', codigoPostal: '06600', municipioAlcaldia: 'Cuauhtémoc', estado: 'CDMX', pais: 'México' } }
    await updateCompanySettings(fetcher, 'com_1', 'company-jwt', payload)
    const [companyUrl, companyInit] = fetcher.mock.calls[1]
    expect(companyUrl).toBe('/api/v1/companies/com_1')
    expect(companyInit?.method).toBe('PATCH')
    expect(companyInit?.body).toBe(JSON.stringify(payload))

    const branchPayload = { name: 'Matriz Centro', phoneNumber: '5522223333', timeZone: 'America/Mexico_City', domicilio: payload.fiscalAddress }
    await updateBranchSettings(branchFetcher, 'com_1', 'brn_1', 'company-jwt', branchPayload)
    const [branchUrl, branchInit] = branchFetcher.mock.calls[1]
    expect(branchUrl).toBe('/api/v1/companies/com_1/branches/brn_1')
    expect(branchInit?.method).toBe('PATCH')
    expect(branchInit?.body).toBe(JSON.stringify(branchPayload))
  })

  it('crea empresa y matriz con la opción de almacén propio', async () => {
    const result = { company: { publicCompanyId: 'com_1' }, headOffice: { publicBranchId: 'brn_1' }, warehouse: null }
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(result, 201))
    const request = {
      company: { legalName: 'Café Laurel SA', tradeName: 'Café Laurel', rfc: 'CAL900101AA1', taxRegime: '601',
        incorporationDate: '2020-01-15', phone: '5512345678', email: 'hola@cafelaurel.com',
        fiscalAddress: { calle: 'Reforma', numeroExterior: '100', colonia: 'Juárez', codigoPostal: '06600', municipioAlcaldia: 'Cuauhtémoc', estado: 'CDMX', pais: 'México' } },
      headOffice: { name: 'Café Laurel', phoneNumber: '5512345678', address: { calle: 'Reforma', numeroExterior: '100', colonia: 'Juárez', codigoPostal: '06600', municipioAlcaldia: 'Cuauhtémoc', estado: 'CDMX', pais: 'México' } },
      hasOwnWarehouse: true,
    }

    await createCompanyOnboarding(fetcher, 'acct/1', 'account-jwt', request, 'alta-matriz-1')

    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/v1/accounts/acct%2F1/company-onboarding')
    expect(init?.method).toBe('POST')
    expect(headers(init).get('authorization')).toBe('Bearer account-jwt')
    expect(headers(init).get('idempotency-key')).toBe('alta-matriz-1')
    expect(init?.body).toBe(JSON.stringify(request))
  })

  it('consulta una invitación por su código sin exponerlo en otra cabecera', async () => {
    const preview = { firstName: 'Luis', companyName: 'Café Laurel', roleNames: ['Personal'], email: 'luis@example.com', accountExists: false }
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(preview))

    await getEmployeeInvitation(fetcher, 'codigo-seguro')

    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/v1/employee-invitations/codigo-seguro')
    expect(init?.method).toBe('GET')
    expect(headers(init).has('authorization')).toBe(false)
  })

  it('acepta una invitación con contraseña nueva o con la sesión de una cuenta existente', async () => {
    const anonymous = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(undefined, 204))
    await acceptEmployeeInvitation(anonymous, 'codigo-seguro', { password: 'clave-nueva' })
    const [anonymousUrl, anonymousInit] = anonymous.mock.calls[0]
    expect(anonymousUrl).toBe('/api/v1/employee-invitations/codigo-seguro/acceptance')
    expect(anonymousInit?.method).toBe('POST')
    expect(anonymousInit?.body).toBe(JSON.stringify({ password: 'clave-nueva' }))
    expect(headers(anonymousInit).has('authorization')).toBe(false)

    const existing = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(undefined, 204))
    await acceptEmployeeInvitation(existing, 'codigo-seguro', { accountToken: 'staff-account-jwt' })
    const [, existingInit] = existing.mock.calls[0]
    expect(existingInit?.body).toBeUndefined()
    expect(headers(existingInit).get('authorization')).toBe('Bearer staff-account-jwt')
  })

  it('crea y activa una empresa de la cuenta con token y claves de idempotencia', async () => {
    const company = { publicCompanyId: 'com_1', publicAccountId: 'acct_1', legalName: 'Café Laurel SA', tradeName: 'Café Laurel', status: 'CONFIGURING' }
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(company, 201))
    const request = {
      legalName: 'Café Laurel SA', tradeName: 'Café Laurel', rfc: 'CAL900101AA1', taxRegime: '601',
      incorporationDate: '2020-01-15', phone: '5512345678', email: 'hola@cafelaurel.com',
      fiscalAddress: { calle: 'Reforma', numeroExterior: '100', colonia: 'Juárez', codigoPostal: '06600', municipioAlcaldia: 'Cuauhtémoc', estado: 'CDMX', pais: 'México' },
    }

    const created = await createCompany(fetcher, 'acct_1', 'account-jwt', request, 'crear-empresa-1')

    expect(created).toEqual({ data: company, status: 201 })
    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/v1/accounts/acct_1/companies')
    expect(init?.method).toBe('POST')
    expect(headers(init).get('authorization')).toBe('Bearer account-jwt')
    expect(headers(init).get('idempotency-key')).toBe('crear-empresa-1')
    expect(init?.body).toBe(JSON.stringify(request))

    const active = { ...company, status: 'ACTIVE' }
    const activateFetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(active))
    await activateCompany(activateFetcher, 'acct_1', 'com_1', 'account-jwt', 'activar-empresa-1')
    const [activateUrl, activateInit] = activateFetcher.mock.calls[0]
    expect(activateUrl).toBe('/api/v1/accounts/acct_1/companies/com_1/activation')
    expect(activateInit?.method).toBe('POST')
    expect(headers(activateInit).get('authorization')).toBe('Bearer account-jwt')
    expect(headers(activateInit).get('idempotency-key')).toBe('activar-empresa-1')
  })

  it('registra una cuenta con los datos de la persona titular y clave de idempotencia', async () => {
    const account = { publicAccountId: 'acct_1', name: 'Café Laurel', status: 'ACTIVE' }
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(account, 201))
    const request = {
      name: 'Café Laurel',
      owner: {
        firstName: 'Ana', lastName: 'López', birthDate: '1990-04-18', rfc: 'LOAA900418ABC',
        phoneNumber: '5512345678', email: 'ana@example.com', state: 'CDMX', address: 'Calle Uno 12', password: 'clave-segura',
      },
    }

    const result = await registerAccount(fetcher, request, 'registro-intento-1')

    expect(result).toEqual({ data: account, status: 201 })
    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/v1/accounts/registration')
    expect(init?.method).toBe('POST')
    expect(headers(init).get('content-type')).toBe('application/json')
    expect(headers(init).get('idempotency-key')).toBe('registro-intento-1')
    expect(init?.body).toBe(JSON.stringify(request))
    expect(headers(init).has('authorization')).toBe(false)
  })

  it('logs in with email/password and returns the account token contract', async () => {
    const account = {
      accessToken: 'account-jwt',
      refreshToken: 'refresh-secret',
      tokenType: 'Bearer',
      expiresIn: 3600,
    }
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(account))

    const result = await login(fetcher, { email: 'caja@example.com', password: 'clave-cuenta' })

    expect(result).toEqual({ data: account, status: 200 })
    expect(fetcher).toHaveBeenCalledOnce()
    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/v1/auth/login')
    expect(init?.method).toBe('POST')
    expect(headers(init).get('content-type')).toBe('application/json')
    expect(init?.body).toBe(JSON.stringify({ email: 'caja@example.com', password: 'clave-cuenta' }))
    expect(headers(init).has('authorization')).toBe(false)
  })

  it('lists company accesses with the account token, not a company token', async () => {
    const accesses = [{ publicCompanyId: 'com_123', tradeName: 'Abarrotes', status: 'ACTIVE', relationship: 'MEMBER', roles: ['STAFF'], passwordProtected: true }]
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(accesses))

    const result = await listCompanyAccesses(fetcher, 'acct_public_1', 'account-jwt')

    expect(result).toEqual({ data: accesses, status: 200 })
    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/v1/accounts/acct_public_1/company-accesses')
    expect(init?.method).toBe('GET')
    expect(headers(init).get('authorization')).toBe('Bearer account-jwt')
    expect(init?.body).toBeUndefined()
  })

  it('lists branches with the company token and reads BranchPage.items', async () => {
    const branches = { items: [{ publicBranchId: 'br_1', name: 'Sucursal Centro' }], page: { limit: 20, nextCursor: null } }
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(branches))

    const result = await listBranches(fetcher, 'com_123', 'company-jwt')

    expect(result).toEqual({ data: branches, status: 200 })
    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/v1/companies/com_123/branches')
    expect(init?.method).toBe('GET')
    expect(headers(init).get('authorization')).toBe('Bearer company-jwt')
    expect(init?.body).toBeUndefined()
  })

  it('enters a company with the account token and optional password body', async () => {
    const session = {
      accessToken: 'company-jwt',
      tokenType: 'Bearer',
      expiresIn: 3600,
      publicCompanyId: 'com_123',
    }
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(session))

    const result = await enterCompany(fetcher, 'acct_public_1', 'com_123', 'account-jwt', { password: 'clave-de-acceso' })

    expect(result).toEqual({ data: session, status: 200 })
    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/v1/accounts/acct_public_1/company-accesses/com_123/session')
    expect(init?.method).toBe('POST')
    expect(headers(init).get('authorization')).toBe('Bearer account-jwt')
    expect(headers(init).get('content-type')).toBe('application/json')
    expect(init?.body).toBe(JSON.stringify({ password: 'clave-de-acceso' }))
    expect(String(url)).not.toContain('account-jwt')

    const fetchWithoutPassword = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(session))
    await enterCompany(fetchWithoutPassword, 'acct_public_1', 'com_123', 'account-jwt')
    const [, initWithoutPassword] = fetchWithoutPassword.mock.calls[0]
    expect(initWithoutPassword?.body).toBeUndefined()
    expect(headers(initWithoutPassword).has('content-type')).toBe(false)
  })

  it('refreshes the account token with the refresh token in the JSON body', async () => {
    const renewed = { accessToken: 'new-account-jwt', refreshToken: 'rotated-refresh-token', tokenType: 'Bearer', expiresIn: 3600 }
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => jsonResponse(renewed))

    const result = await refreshAccountToken(fetcher, 'refresh-secret')

    expect(result).toEqual({ data: renewed, status: 200 })
    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/v1/auth/refresh')
    expect(init?.method).toBe('POST')
    expect(headers(init).get('content-type')).toBe('application/json')
    expect(headers(init).has('authorization')).toBe(false)
    expect(init?.body).toBe(JSON.stringify({ refreshToken: 'refresh-secret' }))
  })
})
