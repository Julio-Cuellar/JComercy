export const services = {
  cm: '/api/cm',
  inv: '/api/inv',
  sales: '/api/sales',
} as const

export type Service = keyof typeof services

export function serviceUrl(service: Service, path: string): string {
  const prefix = services[service].replace(/\/+$/, '')
  const normalizedPath = path.replace(/^\/+/, '')

  return normalizedPath ? `${prefix}/${normalizedPath}` : `${prefix}/`
}
