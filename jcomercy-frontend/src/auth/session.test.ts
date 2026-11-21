import { describe, expect, it } from 'vitest'
import { ApiError } from '../api/http'
import {
  activeBranchIds,
  can,
  enterCompanySession,
  loadCompanies,
  needsReentry,
  reenterCompany,
  renewAccountToken,
  signIn,
  signOut,
  signedOut,
} from './session'
import { authorization, claims, jsonResponse, jwt, NOW, queuedFetcher } from './testHelpers'

const accountLogin = (accessToken = jwt(claims()), refreshToken = 'refresh-account-1', expiresIn = 3600) => ({
  accessToken,
  refreshToken,
  tokenType: 'Bearer',
  expiresIn,
})

const companyAccess = (companyId: string, passwordProtected = false) => ({
  publicCompanyId: companyId,
  tradeName: `Comercio ${companyId}`,
  status: 'ACTIVE',
  relationship: 'MEMBER',
  roles: ['STAFF'],
  passwordProtected,
})

const companyToken = (companyId: string, branchIds: string[], permissions: string, exp = Math.floor(NOW / 1000) + 3600) => jwt(claims({
  ctx: companyId,
  companyIds: [companyId],
  branchIds,
  permissions,
  exp,
}))

const companyResponse = (companyId: string, accessToken: string) => ({
  accessToken,
  tokenType: 'Bearer',
  expiresIn: 3600,
  publicCompanyId: companyId,
})

async function signedIn(fetcher = queuedFetcher(jsonResponse(accountLogin()))) {
  return signIn(fetcher, { email: 'caja@example.com', password: 'clave-cuenta' }, () => NOW)
}

describe('in-memory sign-in and company session', () => {
  it('signs in using the account token sub as accountId and keeps calculated expiry', async () => {
    const accountToken = jwt(claims({ sub: 'acct_public_from_jwt' }))
    const fetcher = queuedFetcher(jsonResponse(accountLogin(accountToken)))

    const session = await signIn(fetcher, { email: 'caja@example.com', password: 'clave-cuenta' }, () => NOW)

    expect(session).toMatchObject({
      accountId: 'acct_public_from_jwt',
      accountToken,
      refreshToken: 'refresh-account-1',
      accountExpiresAt: NOW + 3_600_000,
    })
    expect(String(fetcher.calls[0].input)).toBe('/api/cm/api/v1/auth/login')
  })

  it('loads company accesses with the account token and refuses a signed-out session', async () => {
    const session = await signedIn()
    const fetcher = queuedFetcher(jsonResponse([companyAccess('com_123')]))

    await expect(loadCompanies(fetcher, session)).resolves.toEqual([companyAccess('com_123')])
    expect(String(fetcher.calls[0].input)).toBe('/api/cm/api/v1/accounts/acct_public_1/company-accesses')
    expect(authorization(fetcher.calls[0].init)).toBe(`Bearer ${session.accountToken}`)
    await expect(loadCompanies(fetcher, signedOut)).rejects.toThrow(/sesión|iniciar sesión/i)
  })

  it('enters a company with claims from its token, preserves account credentials separately, and never stores passwords', async () => {
    const account = await signedIn()
    const password = 'secreto-de-la-empresa'
    const token = companyToken('com_123', ['branch_1', 'branch_2'], 'sales.read sales.create')
    const fetcher = queuedFetcher(jsonResponse(companyResponse('com_123', token)))

    const session = await enterCompanySession(fetcher, account, 'com_123', { password }, () => NOW)

    expect(session).toMatchObject({
      accountId: 'acct_public_1',
      accountToken: account.accountToken,
      refreshToken: account.refreshToken,
      companyToken: token,
      companyId: 'com_123',
      branchIds: ['branch_1', 'branch_2'],
      permissions: ['sales.read', 'sales.create'],
      expiresAt: NOW + 3_600_000,
    })
    expect(String(session.companyToken)).not.toContain(account.refreshToken)
    expect(JSON.stringify(session)).not.toContain(password)
    expect(authorization(fetcher.calls[0].init)).toBe(`Bearer ${account.accountToken}`)
    expect(fetcher.calls[0].init?.body).toBe(JSON.stringify({ password }))
    expect(Object.isFrozen(session)).toBe(true)
    expect(Object.isFrozen(session.branchIds)).toBe(true)
    expect(Object.isFrozen(session.permissions)).toBe(true)
    expect(Object.isFrozen(account)).toBe(true)
  })

  it('switches companies without retaining any prior company token, branches, or permissions', async () => {
    const account = await signedIn()
    const firstToken = companyToken('com_123', ['old_branch'], 'sales.cancel inventory.*')
    const first = await enterCompanySession(
      queuedFetcher(jsonResponse(companyResponse('com_123', firstToken))), account, 'com_123', {}, () => NOW,
    )
    const newToken = companyToken('com_456', ['new_branch'], 'sales.read')
    const second = await enterCompanySession(
      queuedFetcher(jsonResponse(companyResponse('com_456', newToken))), first, 'com_456', {}, () => NOW,
    )

    expect(second).toMatchObject({
      companyToken: newToken,
      companyId: 'com_456',
      branchIds: ['new_branch'],
      permissions: ['sales.read'],
    })
    expect(second.companyToken).not.toBe(first.companyToken)
    expect(second.branchIds).not.toContain('old_branch')
    expect(can(second, 'sales.cancel')).toBe(false)
    expect(can(second, 'sales.read')).toBe(true)
    expect(JSON.stringify(first)).toContain(firstToken)
    expect(first).toMatchObject({ companyId: 'com_123', branchIds: ['old_branch'], permissions: ['sales.cancel', 'inventory.*'] })
  })

  it.each([
    [403, 'COMPANY_PASSWORD_REQUIRED'],
    [403, 'COMPANY_PASSWORD_INVALID'],
    [429, 'COMPANY_ACCESS_LOCKED'],
  ])('propagates %s %s and leaves the previous company session unchanged', async (status, code) => {
    const account = await signedIn()
    const current = await enterCompanySession(
      queuedFetcher(jsonResponse(companyResponse('com_123', companyToken('com_123', ['branch_1'], 'sales.read')))),
      account,
      'com_123',
      {},
      () => NOW,
    )
    const before = JSON.stringify(current)
    const message = code === 'COMPANY_ACCESS_LOCKED'
      ? 'El acceso a esta empresa está bloqueado.'
      : 'La contraseña requiere atención; quedan 2 intentos.'
    const failed = queuedFetcher(jsonResponse({ code, message }, status))

    const expectedMessage = code === 'COMPANY_ACCESS_LOCKED'
      ? {}
      : { message: expect.stringContaining('2 intentos') }
    await expect(enterCompanySession(failed, current, 'com_456', { password: 'incorrecta' }, () => NOW))
      .rejects.toMatchObject({ status, code, ...expectedMessage })
    await expect(enterCompanySession(
      queuedFetcher(jsonResponse({ code, message: 'No se pudo entrar.' }, status)),
      current,
      'com_456',
      { password: 'incorrecta' },
      () => NOW,
    )).rejects.toBeInstanceOf(ApiError)
    expect(JSON.stringify(current)).toBe(before)
    expect(current).toMatchObject({ companyId: 'com_123', branchIds: ['branch_1'], permissions: ['sales.read'] })
  })

  it('propagates a missing company access as INSUFFICIENT_PERMISSIONS without changing the session', async () => {
    const account = await signedIn()
    const current = await enterCompanySession(
      queuedFetcher(jsonResponse(companyResponse('com_123', companyToken('com_123', ['branch_1'], 'sales.read')))),
      account, 'com_123', {}, () => NOW,
    )
    const before = JSON.stringify(current)

    await expect(enterCompanySession(
      queuedFetcher(jsonResponse({ code: 'INSUFFICIENT_PERMISSIONS', message: 'No tienes acceso a esta empresa.' }, 403)),
      current,
      'com_456',
      {},
      () => NOW,
    )).rejects.toMatchObject({ status: 403, code: 'INSUFFICIENT_PERMISSIONS' })
    expect(JSON.stringify(current)).toBe(before)
  })

  it('rotates both account credentials while leaving the active company token untouched', async () => {
    const account = await signedIn()
    const companyJwt = companyToken('com_123', ['branch_1'], 'sales.read')
    const current = await enterCompanySession(
      queuedFetcher(jsonResponse(companyResponse('com_123', companyJwt))), account, 'com_123', {}, () => NOW,
    )
    const renewedToken = jwt(claims({ sub: 'acct_public_1', exp: Math.floor(NOW / 1000) + 7200 }))
    const fetcher = queuedFetcher(jsonResponse({
      accessToken: renewedToken,
      refreshToken: 'refresh-account-2',
      tokenType: 'Bearer',
      expiresIn: 7200,
    }))

    const renewed = await renewAccountToken(fetcher, current, () => NOW)

    expect(renewed.accountToken).toBe(renewedToken)
    expect(renewed.refreshToken).toBe('refresh-account-2')
    expect(renewed.accountExpiresAt).toBe(NOW + 7_200_000)
    expect(renewed.companyToken).toBe(companyJwt)
    expect(renewed.companyId).toBe('com_123')
    expect(authorization(fetcher.calls[0].init)).toBeNull()
    expect(fetcher.calls[0].init?.body).toBe(JSON.stringify({ refreshToken: current.refreshToken }))
    expect(current.accountToken).toBe(account.accountToken)
    expect(current.refreshToken).toBe(account.refreshToken)
    expect(current.companyToken).toBe(companyJwt)
  })

  it('does not return a partially refreshed session when refresh fails', async () => {
    const account = await signedIn()
    const current = await enterCompanySession(
      queuedFetcher(jsonResponse(companyResponse('com_123', companyToken('com_123', ['branch_1'], 'sales.read')))),
      account, 'com_123', {}, () => NOW,
    )
    const before = JSON.stringify(current)
    const fetcher = queuedFetcher(jsonResponse({ code: 'INVALID_REFRESH_TOKEN', message: 'La sesión venció.' }, 401))

    await expect(renewAccountToken(fetcher, current, () => NOW)).rejects.toBeInstanceOf(ApiError)
    await expect(renewAccountToken(
      queuedFetcher(jsonResponse({ code: 'INVALID_REFRESH_TOKEN', message: 'La sesión venció.' }, 401)),
      current,
      () => NOW,
    )).rejects.toMatchObject({ status: 401, code: 'INVALID_REFRESH_TOKEN' })
    expect(JSON.stringify(current)).toBe(before)
    expect(current).toMatchObject({ accountToken: account.accountToken, refreshToken: account.refreshToken })
  })

  it('renews an expired account token first, then re-enters the same company with a fresh company token', async () => {
    const expiredAccountToken = jwt(claims({ exp: Math.floor(NOW / 1000) - 10 }))
    const account = await signIn(
      queuedFetcher(jsonResponse(accountLogin(expiredAccountToken, 'refresh-account-1', 0))),
      { email: 'caja@example.com', password: 'clave-cuenta' },
      () => NOW,
    )
    const oldCompanyJwt = companyToken('com_123', ['branch_old'], 'sales.read', Math.floor(NOW / 1000) - 1)
    const current = await enterCompanySession(
      queuedFetcher(jsonResponse(companyResponse('com_123', oldCompanyJwt))), account, 'com_123', {}, () => NOW,
    )
    const freshAccountJwt = jwt(claims({ exp: Math.floor(NOW / 1000) + 7200 }))
    const refreshedCompanyJwt = companyToken('com_123', ['branch_new'], 'sales.read sales.create')
    const fetcher = queuedFetcher(
      jsonResponse({ accessToken: freshAccountJwt, refreshToken: 'refresh-rotated', tokenType: 'Bearer', expiresIn: 7200 }),
      jsonResponse(companyResponse('com_123', refreshedCompanyJwt)),
    )

    const reentered = await reenterCompany(fetcher, current, {}, () => NOW)

    expect(reentered).toMatchObject({
      accountToken: freshAccountJwt,
      refreshToken: 'refresh-rotated',
      companyToken: refreshedCompanyJwt,
      companyId: 'com_123',
      branchIds: ['branch_new'],
      permissions: ['sales.read', 'sales.create'],
    })
    expect(String(fetcher.calls[0].input)).toBe('/api/cm/api/v1/auth/refresh')
    expect(String(fetcher.calls[1].input)).toBe('/api/cm/api/v1/accounts/acct_public_1/company-accesses/com_123/session')
    expect(authorization(fetcher.calls[1].init)).toBe(`Bearer ${freshAccountJwt}`)
    expect(current.companyToken).toBe(oldCompanyJwt)
    expect(current.refreshToken).toBe('refresh-account-1')
  })

  it('re-enters a password-protected company with a newly supplied password and never serializes it', async () => {
    const account = await signedIn()
    const original = await enterCompanySession(
      queuedFetcher(jsonResponse(companyResponse('com_123', companyToken('com_123', ['branch_1'], 'sales.read')))),
      account, 'com_123', {}, () => NOW,
    )
    const password = 'pedida-otra-vez'
    const renewedJwt = companyToken('com_123', ['branch_2'], 'sales.read')
    const fetcher = queuedFetcher(jsonResponse(companyResponse('com_123', renewedJwt)))

    await expect(reenterCompany(
      queuedFetcher(jsonResponse({
        code: 'COMPANY_PASSWORD_REQUIRED',
        message: 'Debes escribir la contraseña; quedan 3 intentos.',
      }, 403)),
      original,
      {},
      () => NOW,
    )).rejects.toMatchObject({ status: 403, code: 'COMPANY_PASSWORD_REQUIRED' })

    const result = await reenterCompany(fetcher, original, { password }, () => NOW)

    expect(fetcher.calls).toHaveLength(1)
    expect(fetcher.calls[0].init?.body).toBe(JSON.stringify({ password }))
    expect(result.companyToken).toBe(renewedJwt)
    expect(JSON.stringify(result)).not.toContain(password)
    expect(JSON.stringify(original)).not.toContain(password)
  })

  it('uses company permissions and branches, reports token re-entry need, and signs out', async () => {
    const account = await signedIn()
    const soonExpiry = Math.floor((NOW + 15_000) / 1000)
    const current = await enterCompanySession(
      queuedFetcher(jsonResponse(companyResponse('com_123', companyToken('com_123', ['branch_1'], 'sales.read inventory.*', soonExpiry)))),
      account, 'com_123', {}, () => NOW,
    )

    expect(can(current, 'sales.read')).toBe(true)
    expect(can(current, 'inventory.stock.write')).toBe(true)
    expect(can(current, 'sales.cancel')).toBe(false)
    expect(activeBranchIds(current)).toEqual(['branch_1'])
    expect(needsReentry(current, NOW)).toBe(true)
    expect(needsReentry(current, NOW - 60_000)).toBe(false)
    expect(signOut()).toEqual(signedOut)
    expect(Object.isFrozen(signOut())).toBe(true)
    expect(needsReentry(signedOut, NOW)).toBe(false)
    expect(activeBranchIds(signedOut)).toEqual([])
    expect(can(signedOut, 'sales.read')).toBe(false)
  })

  it('rejects all operations that require a session with a clear signed-out error', async () => {
    const fetcher = queuedFetcher()

    await expect(loadCompanies(fetcher, signedOut)).rejects.toThrow(/sesión|iniciar sesión/i)
    await expect(enterCompanySession(fetcher, signedOut, 'com_123', {}, () => NOW)).rejects.toThrow(/sesión|iniciar sesión/i)
    await expect(renewAccountToken(fetcher, signedOut, () => NOW)).rejects.toThrow(/sesión|iniciar sesión/i)
    await expect(reenterCompany(fetcher, signedOut, {}, () => NOW)).rejects.toThrow(/sesión|iniciar sesión/i)
    expect(fetcher.calls).toHaveLength(0)
  })

  it('keeps the full flow in memory without writing to browser storage and never mutates prior values', async () => {
    localStorage.clear()
    sessionStorage.clear()
    const account = await signedIn()
    const accountSnapshot = JSON.stringify(account)
    const active = await enterCompanySession(
      queuedFetcher(jsonResponse(companyResponse('com_123', companyToken('com_123', ['branch_1'], 'sales.read')))),
      account, 'com_123', {}, () => NOW,
    )
    await loadCompanies(queuedFetcher(jsonResponse([companyAccess('com_123')])), active)

    expect(JSON.stringify(account)).toBe(accountSnapshot)
    expect(Object.isFrozen(account)).toBe(true)
    expect(Object.isFrozen(active)).toBe(true)
    expect(localStorage.length).toBe(0)
    expect(sessionStorage.length).toBe(0)
  })
})
