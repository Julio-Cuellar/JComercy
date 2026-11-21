export interface TokenClaims {
  subject: string
  companyIds: string[]
  branchIds: string[]
  permissions: string[]
  context?: string
  issuedAt?: number
  expiresAt: number
}

export class TokenError extends Error {
  constructor(message = 'El token no tiene un formato válido.') {
    super(message)
    this.name = 'TokenError'
  }
}

function decodeBase64Url(value: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new TokenError()
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64 + '='.repeat((4 - base64.length % 4) % 4)
  let binary: string
  try {
    binary = atob(padded)
  } catch {
    throw new TokenError()
  }

  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return bytes
}

function stringArray(value: unknown): string[] {
  if (value === undefined) return []
  if (!Array.isArray(value) || !value.every((item: unknown) => typeof item === 'string')) {
    throw new TokenError()
  }
  return [...value]
}

export function decodeClaims(token: string): TokenClaims {
  if (typeof token !== 'string') throw new TokenError()
  const parts = token.split('.')
  if (parts.length !== 3 || !parts[1]) throw new TokenError()

  let payload: unknown
  try {
    const decoded = new TextDecoder('utf-8', { fatal: true }).decode(decodeBase64Url(parts[1]))
    payload = JSON.parse(decoded) as unknown
  } catch {
    throw new TokenError()
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new TokenError()

  const claims = payload as Record<string, unknown>
  if (typeof claims.sub !== 'string' || !claims.sub.trim()) throw new TokenError()
  if (typeof claims.exp !== 'number' || !Number.isFinite(claims.exp)) throw new TokenError()
  if (claims.iat !== undefined && (typeof claims.iat !== 'number' || !Number.isFinite(claims.iat))) {
    throw new TokenError()
  }
  if (claims.ctx !== undefined && typeof claims.ctx !== 'string') throw new TokenError()

  let permissions: string[]
  if (claims.permissions === undefined || claims.permissions === null) {
    permissions = []
  } else if (typeof claims.permissions === 'string') {
    permissions = claims.permissions.trim() ? claims.permissions.trim().split(/\s+/) : []
  } else {
    permissions = stringArray(claims.permissions)
  }

  const result: TokenClaims = {
    subject: claims.sub,
    companyIds: stringArray(claims.companyIds),
    branchIds: stringArray(claims.branchIds),
    permissions,
    expiresAt: claims.exp * 1000,
  }
  if (typeof claims.ctx === 'string') result.context = claims.ctx
  if (typeof claims.iat === 'number') result.issuedAt = claims.iat * 1000
  return result
}

export function hasPermission(permissions: readonly (string | null | undefined)[], requested: string | null | undefined): boolean {
  if (typeof requested !== 'string' || !requested.trim()) return false
  const permission = requested.trim()
  return permissions.some((grant) => {
    if (typeof grant !== 'string' || !grant.trim()) return false
    const normalized = grant.trim()
    if (normalized === '*') return true
    if (normalized === permission) return true
    if (!normalized.endsWith('.*')) return false
    const family = normalized.slice(0, -1)
    return !family.includes('*') && permission.length > family.length && permission.startsWith(family)
  })
}

export function isExpired(expiresAt: number, now = Date.now(), skewMs = 30_000): boolean {
  return !Number.isFinite(expiresAt) || !Number.isFinite(now) || expiresAt - now <= skewMs
}
