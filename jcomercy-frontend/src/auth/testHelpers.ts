import type { Fetcher } from '../api/http'

export const NOW = 1_800_000_000_000

function base64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

export function jwt(payload: Record<string, unknown>): string {
  const encoded = base64Url(new TextEncoder().encode(JSON.stringify(payload)))
  return `eyJhbGciOiJub25lIn0.${encoded}.firma-de-prueba`
}

export function claims(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    sub: 'acct_public_1',
    iat: Math.floor(NOW / 1000),
    exp: Math.floor(NOW / 1000) + 3600,
    companyIds: [],
    branchIds: [],
    permissions: '',
    ...overrides,
  }
}

export function jsonResponse(body: unknown, status = 200): Response {
  const text = JSON.stringify(body)
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (name: string) => name.toLowerCase() === 'content-type' ? 'application/json' : null },
    text: async () => text,
  } as Response
}

export function queuedFetcher(...responses: Response[]): Fetcher & { calls: Array<{ input: RequestInfo | URL; init?: RequestInit }> } {
  let index = 0
  const calls: Array<{ input: RequestInfo | URL; init?: RequestInit }> = []
  const fetcher: Fetcher & { calls: Array<{ input: RequestInfo | URL; init?: RequestInit }> } = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ input, init })
      const response = responses[index]
      index += 1
      if (!response) throw new Error(`No hay respuesta de prueba para ${String(input)}`)
      return response
    },
    { calls },
  )
  return fetcher
}

export function authorization(init?: RequestInit): string | null {
  return new Headers(init?.headers).get('authorization')
}
