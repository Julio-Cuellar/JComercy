import { serviceUrl, type Service } from './services'

export type Fetcher = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>

export class ApiError extends Error {
  readonly status: number
  readonly code: string | undefined

  constructor(status: number, code: string | undefined, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

export class NetworkError extends Error {
  constructor() {
    super('No se pudo conectar con el servicio. Revisa tu conexión e inténtalo de nuevo.')
    this.name = 'NetworkError'
  }
}

export interface RequestJsonOptions<TBody = unknown> {
  token?: string
  method?: string
  body?: TBody
  idempotencyKey?: string
}

export interface JsonResponse<TData> {
  data: TData
  status: number
}

interface ErrorPayload {
  code?: unknown
  detail?: unknown
  message?: unknown
  title?: unknown
}

function redactToken(message: string, token: string | undefined): string {
  return token ? message.split(token).join('[redactado]') : message
}

function errorMessage(payload: unknown, fallback: string, token: string | undefined): { code: string | undefined; message: string } {
  if (typeof payload === 'string' && payload.trim()) {
    return { code: undefined, message: redactToken(payload.trim(), token) }
  }

  if (payload && typeof payload === 'object') {
    const errorPayload = payload as ErrorPayload
    const code = typeof errorPayload.code === 'string' ? redactToken(errorPayload.code, token) : undefined
    const detail = typeof errorPayload.detail === 'string' && errorPayload.detail.trim()
      ? errorPayload.detail
      : typeof errorPayload.message === 'string' && errorPayload.message.trim()
        ? errorPayload.message
        : typeof errorPayload.title === 'string' && errorPayload.title.trim()
          ? errorPayload.title
          : fallback
    return { code, message: redactToken(detail, token) }
  }

  return { code: undefined, message: fallback }
}

export async function requestJson<TData = unknown, TBody = unknown>(
  fetcher: Fetcher,
  service: Service,
  path: string,
  options: RequestJsonOptions<TBody> = {},
): Promise<JsonResponse<TData>> {
  const headers = new Headers()
  if (options.token) headers.set('authorization', `Bearer ${options.token}`)
  if (options.body !== undefined) headers.set('content-type', 'application/json')
  if (options.idempotencyKey !== undefined) headers.set('idempotency-key', options.idempotencyKey)

  const init: RequestInit = {
    method: options.method ?? 'GET',
    headers,
  }
  if (options.body !== undefined) init.body = JSON.stringify(options.body)

  let response: Response
  try {
    response = await fetcher(serviceUrl(service, path), init)
  } catch {
    throw new NetworkError()
  }

  if (response.status === 204) return { data: undefined as TData, status: response.status }

  const contentType = response.headers.get('content-type') ?? ''
  let payload: unknown
  try {
    const text = await response.text()
    if (text) {
      if (contentType.includes('json')) {
        try {
          payload = JSON.parse(text) as unknown
        } catch {
          payload = text
        }
      } else {
        payload = text
      }
    }
  } catch {
    payload = undefined
  }

  if (!response.ok) {
    const parsed = errorMessage(payload, `La solicitud no se pudo completar (${response.status}).`, options.token)
    throw new ApiError(response.status, parsed.code, parsed.message)
  }

  return { data: payload as TData, status: response.status }
}
