import { enterCompany, listCompanyAccesses, login, refreshAccountToken } from '../api/companyManagement'
import type { Fetcher } from '../api/http'
import type { CompanyAccess, EnterCompanyRequest, LoginRequest } from '../api/types'
import { decodeClaims, hasPermission, isExpired } from './token'

export interface AccountSession {
  readonly state: 'account'
  readonly accountId: string
  readonly accountToken: string
  readonly refreshToken: string
  readonly accountExpiresAt: number
}

export interface CompanySession extends Omit<AccountSession, 'state'> {
  readonly state: 'company'
  readonly companyToken: string
  readonly companyId: string
  readonly branchIds: readonly string[]
  readonly permissions: readonly string[]
  readonly expiresAt: number
}

export interface SignedOutSession {
  readonly state: 'signed-out'
}

export type Session = AccountSession | CompanySession | SignedOutSession

export const signedOut: SignedOutSession = Object.freeze({ state: 'signed-out' })

function freezeDeep<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value as Record<string, unknown>)) freezeDeep(child)
    Object.freeze(value)
  }
  return value
}

function requireAccount(session: Session): AccountSession | CompanySession {
  if (session.state === 'signed-out') throw new Error('Necesitas iniciar sesión para continuar.')
  return session
}

function requireCompany(session: Session): CompanySession {
  if (session.state === 'signed-out') throw new Error('Necesitas iniciar sesión para continuar.')
  if (session.state !== 'company') throw new Error('Necesitas entrar a una empresa para continuar.')
  return session
}

function accountExpiry(expiresIn: number, now: number): number {
  if (!Number.isFinite(expiresIn) || expiresIn < 0) throw new Error('La sesión recibida no tiene una vigencia válida.')
  return now + expiresIn * 1000
}

export async function signIn(
  fetcher: Fetcher,
  credentials: LoginRequest,
  now: () => number = Date.now,
): Promise<AccountSession> {
  const response = await login(fetcher, credentials)
  const claims = decodeClaims(response.data.accessToken)
  const session: AccountSession = {
    state: 'account',
    accountId: claims.subject,
    accountToken: response.data.accessToken,
    refreshToken: response.data.refreshToken,
    accountExpiresAt: accountExpiry(response.data.expiresIn, now()),
  }
  return freezeDeep(session)
}

export async function loadCompanies(fetcher: Fetcher, session: Session): Promise<CompanyAccess[]> {
  const account = requireAccount(session)
  const response = await listCompanyAccesses(fetcher, account.accountId, account.accountToken)
  return freezeDeep(response.data)
}

export async function enterCompanySession(
  fetcher: Fetcher,
  session: Session,
  companyId: string,
  request: EnterCompanyRequest = {},
  // El vencimiento sale del propio token de empresa, no del reloj; el parámetro se conserva por la firma común.
  _now: () => number = Date.now,
): Promise<CompanySession> {
  const account = requireAccount(session)
  const response = await enterCompany(
    fetcher,
    account.accountId,
    companyId,
    account.accountToken,
    request.password === undefined ? undefined : request,
  )
  if (response.data.publicCompanyId !== companyId) {
    throw new Error('La empresa recibida no coincide con la empresa solicitada.')
  }
  const claims = decodeClaims(response.data.accessToken)
  if (claims.subject !== account.accountId) throw new Error('El token recibido pertenece a otra cuenta.')
  if (claims.context !== undefined && claims.context !== companyId) {
    throw new Error('El token recibido pertenece a otra empresa.')
  }
  const companySession: CompanySession = {
    state: 'company',
    accountId: account.accountId,
    accountToken: account.accountToken,
    refreshToken: account.refreshToken,
    accountExpiresAt: account.accountExpiresAt,
    companyToken: response.data.accessToken,
    companyId,
    branchIds: [...claims.branchIds],
    permissions: [...claims.permissions],
    expiresAt: claims.expiresAt,
  }
  return freezeDeep(companySession)
}

/** Rota el token de cuenta y el de renovación; devuelve el mismo tipo de sesión que recibe. */
export async function renewAccountToken<S extends AccountSession | CompanySession>(
  fetcher: Fetcher,
  session: S,
  now?: () => number,
): Promise<S>
export async function renewAccountToken(
  fetcher: Fetcher,
  session: Session,
  now?: () => number,
): Promise<AccountSession | CompanySession>
export async function renewAccountToken(
  fetcher: Fetcher,
  session: Session,
  now: () => number = Date.now,
): Promise<AccountSession | CompanySession> {
  const current = requireAccount(session)
  const response = await refreshAccountToken(fetcher, current.refreshToken)
  const claims = decodeClaims(response.data.accessToken)
  if (claims.subject !== current.accountId) throw new Error('El token renovado pertenece a otra cuenta.')
  const renewed = {
    ...current,
    accountToken: response.data.accessToken,
    refreshToken: response.data.refreshToken,
    accountExpiresAt: accountExpiry(response.data.expiresIn, now()),
  }
  return freezeDeep(renewed)
}

export async function reenterCompany(
  fetcher: Fetcher,
  session: Session,
  request: EnterCompanyRequest = {},
  now: () => number = Date.now,
): Promise<CompanySession> {
  const company = requireCompany(session)
  const currentTime = now()
  const accountSession = isExpired(company.accountExpiresAt, currentTime)
    ? await renewAccountToken(fetcher, company, () => currentTime)
    : company
  return enterCompanySession(fetcher, accountSession, company.companyId, request, () => currentTime)
}

export function can(session: Session, permission: string | null | undefined): boolean {
  return session.state === 'company' && hasPermission(session.permissions, permission)
}

export function activeBranchIds(session: Session): readonly string[] {
  return session.state === 'company' ? session.branchIds : Object.freeze([] as string[])
}

export function needsReentry(session: Session, now = Date.now()): boolean {
  return session.state === 'company' && isExpired(session.expiresAt, now)
}

export function signOut(): SignedOutSession {
  return signedOut
}
