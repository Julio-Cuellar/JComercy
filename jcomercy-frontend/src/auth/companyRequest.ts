import { needsReentry, type CompanySession } from './session'
import { ApiError } from '../api/http'

function isUnauthorized(failure: unknown): boolean {
  if (failure instanceof ApiError) return failure.status === 401
  return Boolean(failure && typeof failure === 'object' && 'status' in failure && failure.status === 401)
}

/** Ejecuta una petición con sesión de empresa y, como máximo, una reentrada y un reintento. */
export async function runWithCompanySession<T>(
  current: CompanySession,
  request: (session: CompanySession) => Promise<T>,
  reenter: (session: CompanySession) => Promise<CompanySession>,
  now: () => number = Date.now,
): Promise<{ session: CompanySession; data: T }> {
  const expired = needsReentry(current, now())
  const active = expired ? await reenter(current) : current
  try {
    return { session: active, data: await request(active) }
  } catch (failure) {
    if (expired || !isUnauthorized(failure)) throw failure
    const renewed = await reenter(active)
    return { session: renewed, data: await request(renewed) }
  }
}
