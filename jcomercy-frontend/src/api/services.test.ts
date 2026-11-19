import { describe, expect, it } from 'vitest'
import { serviceUrl, services } from './services'

describe('services', () => {
  it('centralizes the same-origin prefixes for each backend', () => {
    expect(services).toEqual({
      cm: '/api/cm',
      inv: '/api/inv',
      sales: '/api/sales',
    })
  })

  it('joins service prefixes and paths without doubling slashes', () => {
    expect(serviceUrl('sales', '/api/v1/companies/x')).toBe(
      '/api/sales/api/v1/companies/x',
    )
    expect(serviceUrl('cm', 'api/v1/companies')).toBe(
      '/api/cm/api/v1/companies',
    )
    expect(serviceUrl('inv', '/')).toBe('/api/inv/')
  })
})
