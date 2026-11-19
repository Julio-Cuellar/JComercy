import { describe, expect, it, vi } from 'vitest'
import { ApiError, NetworkError, requestJson } from './http'

function response(
  body: unknown,
  status = 200,
  contentType = 'application/json',
): Response {
  const text = typeof body === 'string' ? body : JSON.stringify(body)
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (name: string) => name.toLowerCase() === 'content-type' ? contentType : null },
    json: async () => JSON.parse(text),
    text: async () => text,
  } as Response
}

function asHeaders(init?: RequestInit): Headers {
  return new Headers(init?.headers)
}

const errorCases: Array<{
  contentType: string
  body: { code: string; type?: string; title?: string; status?: number; detail?: string; message?: string }
}> = [
  {
    contentType: 'application/problem+json',
    body: { type: 'about:blank', title: 'Forbidden', status: 403, code: 'INSUFFICIENT_PERMISSIONS', detail: 'No tienes permiso.' },
  },
  {
    contentType: 'application/json',
    body: { code: 'SALE_CONFIRMATION_PENDING', message: 'La salida de inventario sigue pendiente.' },
  },
]

describe('requestJson', () => {
  it('builds same-origin URLs through serviceUrl and only sends the supplied bearer token', async () => {
    const fetcher = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => response({ ok: true }))
    const accountToken = 'account-token-secret'
    const logSpies = [
      vi.spyOn(console, 'debug'),
      vi.spyOn(console, 'info'),
      vi.spyOn(console, 'log'),
      vi.spyOn(console, 'warn'),
      vi.spyOn(console, 'error'),
    ]

    await requestJson(fetcher, 'cm', '/api/v1/accounts/account-7/company-accesses', {
      token: accountToken,
    })

    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/cm/api/v1/accounts/account-7/company-accesses')
    expect(String(url)).not.toContain(accountToken)
    expect(asHeaders(init).get('authorization')).toBe(`Bearer ${accountToken}`)
    for (const spy of logSpies) {
      expect(spy).not.toHaveBeenCalled()
      spy.mockRestore()
    }
  })

  it('does not send authorization when no token is supplied', async () => {
    const fetcher = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => response({ ok: true }))

    await requestJson(fetcher, 'sales', '/api/v1/companies/company-1/prices')

    const [, init] = fetcher.mock.calls[0]
    expect(asHeaders(init).has('authorization')).toBe(false)
  })

  it('adds JSON content type and serializes a body only when a body is supplied', async () => {
    const fetcher = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => response({ saved: true }))
    const body = { refreshToken: 'refresh-123' }

    await requestJson(fetcher, 'cm', '/api/v1/auth/refresh', { method: 'POST', body })
    await requestJson(fetcher, 'cm', '/api/v1/auth/logout', { method: 'POST' })

    const [, withBody] = fetcher.mock.calls[0]
    expect(asHeaders(withBody).get('content-type')).toBe('application/json')
    expect(withBody?.body).toBe(JSON.stringify(body))
    const [, withoutBody] = fetcher.mock.calls[1]
    expect(asHeaders(withoutBody).has('content-type')).toBe(false)
    expect(withoutBody?.body).toBeUndefined()
  })

  it('passes an idempotency key only when supplied', async () => {
    const fetcher = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => response({ ok: true }))

    await requestJson(fetcher, 'sales', '/api/v1/companies/c/branches/b/sales', {
      method: 'POST',
      body: { warehouseId: 'w', lines: [], payments: [] },
      idempotencyKey: 'attempt-1',
    })
    await requestJson(fetcher, 'sales', '/api/v1/companies/c/branches/b/sales')

    expect(asHeaders(fetcher.mock.calls[0][1]).get('idempotency-key')).toBe('attempt-1')
    expect(asHeaders(fetcher.mock.calls[1][1]).has('idempotency-key')).toBe(false)
  })

  it('returns parsed JSON and the HTTP status, and supports an empty 204 response', async () => {
    const payload = { amount: 15.75 }
    const fetcher = vi.fn()
      .mockResolvedValueOnce(response(payload, 201))
      .mockResolvedValueOnce(response('', 204, ''))

    const created = await requestJson(fetcher, 'sales', '/api/v1/sales')
    const empty = await requestJson(fetcher, 'sales', '/api/v1/sales/close')

    expect(created).toEqual({ data: payload, status: 201 })
    expect(empty).toEqual({ data: undefined, status: 204 })
  })

  it.each(errorCases)('throws an ApiError with status, backend code, and message for $contentType', async ({ contentType, body }) => {
    const fetcher = vi.fn(async () => response(body, 403, contentType))

    const request = requestJson(fetcher, 'sales', '/api/v1/companies/c/prices')

    await expect(request).rejects.toMatchObject({
      status: 403,
      code: body.code,
      message: expect.stringContaining(body.detail ?? body.message ?? ''),
    })
    await expect(request).rejects.toBeInstanceOf(ApiError)
  })

  it('keeps a useful message for a non-JSON error response', async () => {
    const fetcher = vi.fn(async () => response('Servicio temporalmente fuera de servicio', 503, 'text/plain'))

    const request = requestJson(fetcher, 'inv', '/api/v1/companies/c/stock/availability')

    await expect(request).rejects.toBeInstanceOf(ApiError)
    await expect(request).rejects.toMatchObject({ status: 503, message: expect.stringContaining('Servicio temporalmente') })
    await expect(request).rejects.toMatchObject({ code: undefined })
  })

  it('throws a distinct NetworkError when the injected fetch rejects', async () => {
    const fetcher = vi.fn(async () => { throw new TypeError('connection refused') })

    const request = requestJson(fetcher, 'inv', '/api/v1/companies/c/products')

    await expect(request).rejects.toBeInstanceOf(NetworkError)
    await expect(request).rejects.not.toBeInstanceOf(ApiError)
  })
})
