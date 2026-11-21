// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadConfigFromFile } from 'vite'

const originalAppUrl = process.env.APP_URL

async function loadDevConfig() {
  const loaded = await loadConfigFromFile(
    { command: 'serve', mode: 'test' },
    new URL('./vite.config.ts', import.meta.url).pathname,
  )

  if (!loaded) throw new Error('Vite config did not load')
  return loaded.config
}

afterEach(() => {
  if (originalAppUrl === undefined) delete process.env.APP_URL
  else process.env.APP_URL = originalAppUrl
  vi.resetModules()
})

describe('Vite development proxy', () => {
  it('routes the single API proxy to the default backend without rewriting paths', async () => {
    delete process.env.APP_URL

    const proxy = (await loadDevConfig()).server?.proxy
    expect(proxy).toBeDefined()
    expect(Object.keys(proxy ?? {})).toEqual(['/api'])
    expect(proxy?.['/api']).toMatchObject({
      target: 'http://localhost:8080',
      changeOrigin: true,
    })
    expect(proxy?.['/api']?.rewrite).toBeUndefined()
    expect(proxy?.['/api/cm']).toBeUndefined()
    expect(proxy?.['/api/inv']).toBeUndefined()
    expect(proxy?.['/api/sales']).toBeUndefined()
  })

  it('allows the single proxy target to be overridden with APP_URL', async () => {
    process.env.APP_URL = 'http://backend.internal:9000'

    const proxy = (await loadDevConfig()).server?.proxy
    expect(Object.keys(proxy ?? {})).toEqual(['/api'])
    expect(proxy?.['/api']?.target).toBe('http://backend.internal:9000')
  })
})
