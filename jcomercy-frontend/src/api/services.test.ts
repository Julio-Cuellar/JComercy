import { describe, expect, it } from 'vitest'
import { API_BASE, serviceUrl, services } from './services'

describe('services', () => {
  it('uses one empty base for every backend service', () => {
    expect(API_BASE).toBe('')
    expect(services).toEqual({
      cm: API_BASE,
      inv: API_BASE,
      sales: API_BASE,
      accounting: API_BASE,
    })
  })

  it('returns same-origin API paths without doubling slashes', () => {
    expect(serviceUrl('sales', '/api/v1/companies/x')).toBe(
      '/api/v1/companies/x',
    )
    expect(serviceUrl('cm', 'api/v1/companies')).toBe('/api/v1/companies')
    expect(serviceUrl('inv', '/')).toBe('/')
    expect(serviceUrl('accounting', '/api/v1/companies/x/accounting/accounts')).toBe('/api/v1/companies/x/accounting/accounts')
  })
})
