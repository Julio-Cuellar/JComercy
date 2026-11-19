// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadConfigFromFile } from 'vite'

const originalUrls = {
  CM_URL: process.env.CM_URL,
  INV_URL: process.env.INV_URL,
  SALES_URL: process.env.SALES_URL,
}

async function loadDevConfig() {
  const loaded = await loadConfigFromFile(
    { command: 'serve', mode: 'test' },
    new URL('./vite.config.ts', import.meta.url).pathname,
  )

  if (!loaded) throw new Error('Vite config did not load')
  return loaded.config
}

afterEach(() => {
  for (const [key, value] of Object.entries(originalUrls)) {
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
  }
  vi.resetModules()
})

describe('Vite development proxy', () => {
  it('routes each backend prefix to its default local port and strips the prefix', async () => {
    delete process.env.CM_URL
    delete process.env.INV_URL
    delete process.env.SALES_URL

    const proxy = (await loadDevConfig()).server?.proxy
    expect(proxy).toBeDefined()

    const cases = [
      ['/api/cm', 'http://localhost:8080'],
      ['/api/inv', 'http://localhost:8081'],
      ['/api/sales', 'http://localhost:8082'],
    ] as const

    for (const [prefix, target] of cases) {
      const route = proxy?.[prefix]
      expect(route).toBeDefined()
      expect(route?.target).toBe(target)
      expect(route?.rewrite?.(`${prefix}/api/v1/companies/x`)).toBe(
        '/api/v1/companies/x',
      )
    }
  })

  it('allows each proxy target to be overridden by its environment variable', async () => {
    process.env.CM_URL = 'http://cm.internal:9000'
    process.env.INV_URL = 'http://inventory.internal:9001'
    process.env.SALES_URL = 'http://sales.internal:9002'

    const proxy = (await loadDevConfig()).server?.proxy
    expect(proxy?.['/api/cm']?.target).toBe('http://cm.internal:9000')
    expect(proxy?.['/api/inv']?.target).toBe('http://inventory.internal:9001')
    expect(proxy?.['/api/sales']?.target).toBe('http://sales.internal:9002')
  })
})
