export const API_BASE = ''

export const services = {
  cm: API_BASE,
  inv: API_BASE,
  sales: API_BASE,
  accounting: API_BASE,
} as const

export type Service = keyof typeof services

export function serviceUrl(service: Service, path: string): string {
  const prefix = services[service].replace(/\/+$/, '')
  const normalizedPath = path.replace(/^\/+/, '')

  return normalizedPath ? `${prefix}/${normalizedPath}` : `${prefix}/`
}
