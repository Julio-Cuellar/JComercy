import { describe, expect, it, vi } from 'vitest'
import type { CompanySession } from './session'
import { runWithCompanySession } from './companyRequest'

const companySession = (overrides: Partial<CompanySession> = {}): CompanySession => ({
  state: 'company', accountId: 'acct_1', accountToken: 'account-token', refreshToken: 'refresh-token',
  accountExpiresAt: 5_000_000, companyToken: 'old-company-token', companyId: 'company_1',
  branchIds: ['branch_1'], permissions: ['*'], expiresAt: 1_000, ...overrides,
})

describe('runWithCompanySession', () => {
  it('vuelve a entrar antes de una petición si venció el token y ejecuta una vez con el nuevo', async () => {
    const expired = companySession()
    const renewed = companySession({ companyToken: 'new-company-token', expiresAt: 10_000 })
    const reenter = vi.fn().mockResolvedValue(renewed)
    const request = vi.fn(async (session: CompanySession) => session.companyToken)

    const result = await runWithCompanySession(expired, request, reenter, () => 1_000)

    expect(reenter).toHaveBeenCalledOnce()
    expect(request).toHaveBeenCalledOnce()
    expect(result).toEqual({ session: renewed, data: 'new-company-token' })
  })

  it('renueva ante un 401 y repite la petición solo una vez', async () => {
    const current = companySession({ expiresAt: 100_000 })
    const renewed = companySession({ companyToken: 'new-company-token', expiresAt: 200_000 })
    const reenter = vi.fn().mockResolvedValue(renewed)
    const request = vi.fn().mockImplementationOnce(() => Promise.reject({ status: 401 })).mockResolvedValue('ok')

    const result = await runWithCompanySession(current, request, reenter, () => 1_000)

    expect(reenter).toHaveBeenCalledOnce()
    expect(request).toHaveBeenCalledTimes(2)
    expect(result.data).toBe('ok')
  })
})
