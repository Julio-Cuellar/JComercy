import { describe, expect, it } from 'vitest'
import { decodeClaims, hasPermission, isExpired, TokenError } from './token'
import { claims, jwt, NOW } from './testHelpers'

describe('decodeClaims', () => {
  it('decodes account and company claims, splitting the permission string', () => {
    const token = jwt(claims({
      sub: 'acct_public_1',
      ctx: 'com_123',
      companyIds: ['com_123', 'com_456'],
      branchIds: ['branch_1', 'branch_2'],
      permissions: 'sales.read inventory.stock.*',
    }))

    expect(decodeClaims(token)).toEqual({
      subject: 'acct_public_1',
      companyIds: ['com_123', 'com_456'],
      branchIds: ['branch_1', 'branch_2'],
      permissions: ['sales.read', 'inventory.stock.*'],
      context: 'com_123',
      issuedAt: NOW,
      expiresAt: NOW + 3_600_000,
    })
  })

  it('decodes an account token with empty company claims and no context', () => {
    expect(decodeClaims(jwt(claims()))).toEqual({
      subject: 'acct_public_1',
      companyIds: [],
      branchIds: [],
      permissions: [],
      issuedAt: NOW,
      expiresAt: NOW + 3_600_000,
    })
  })

  it('decodes UTF-8 payload values', () => {
    const decoded = decodeClaims(jwt(claims({ sub: 'cuenta-á', companyIds: ['empresa-niñez'] })))

    expect(decoded.subject).toBe('cuenta-á')
    expect(decoded.companyIds).toEqual(['empresa-niñez'])
  })

  it.each([
    ['not three parts', 'header.payload'],
    ['bad base64url', 'header.%%%.signature'],
    ['payload that is not JSON', `header.${btoa('no es json').replace(/=/g, '')}.signature`],
    ['missing sub', jwt({ exp: 123, companyIds: [], branchIds: [], permissions: '' })],
    ['missing exp', jwt({ sub: 'acct_public_1', companyIds: [], branchIds: [], permissions: '' })],
  ])('throws TokenError for %s', (_case, token) => {
    expect(() => decodeClaims(token)).toThrow(TokenError)
  })
})

describe('hasPermission', () => {
  it('supports exact permission, all-access, and family wildcards', () => {
    expect(hasPermission(['sales.read'], 'sales.read')).toBe(true)
    expect(hasPermission(['*'], 'inventory.stock.write')).toBe(true)
    expect(hasPermission(['inventory.stock.*'], 'inventory.stock.negative.enable')).toBe(true)
  })

  it('does not treat an internal wildcard as a wildcard', () => {
    expect(hasPermission(['inventory.*.read'], 'inventory.stock.read')).toBe(false)
    expect(hasPermission(['invent*.stock.*'], 'inventory.stock.read')).toBe(false)
    expect(hasPermission(['*.read'], 'branches.read')).toBe(false)
  })

  it('requires a longer permission within a family and safely rejects null or blank input', () => {
    expect(hasPermission(['companies.*'], 'companies')).toBe(false)
    expect(hasPermission(['inventory.*'], 'inventoryx.read')).toBe(false)
    expect(hasPermission([], 'sales.read')).toBe(false)
    expect(hasPermission([null as unknown as string, '', '   '], 'sales.read')).toBe(false)
    expect(hasPermission(['*'], '')).toBe(false)
    expect(hasPermission(['sales.read'], null as unknown as string)).toBe(false)
  })
})

describe('isExpired', () => {
  it('treats expiry at or inside the default 30-second skew as expired', () => {
    expect(isExpired(NOW + 29_999, NOW)).toBe(true)
    expect(isExpired(NOW + 30_000, NOW)).toBe(true)
    expect(isExpired(NOW + 30_001, NOW)).toBe(false)
  })

  it('accepts an explicit skew and treats an elapsed expiry as expired', () => {
    expect(isExpired(NOW + 5_000, NOW, 5_000)).toBe(true)
    expect(isExpired(NOW - 1, NOW, 0)).toBe(true)
    expect(isExpired(NOW + 5_001, NOW, 5_000)).toBe(false)
  })
})
