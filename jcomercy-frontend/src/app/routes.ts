import { can, type Session } from '../auth/session'

export type AppRoute =
  | 'inicio' | 'productos' | 'almacenes' | 'almacenDetalle' | 'inventario' | 'vender' | 'ventas'
  | 'contabilidad' | 'contabilidadCuentas' | 'contabilidadPeriodos' | 'contabilidadAsientos'
  | 'contabilidadMayor' | 'contabilidadBalanza' | 'contabilidadEstados' | 'contabilidadEquivalencias'
  | 'configuracion'

const accountingRoutes: Partial<Record<string, AppRoute>> = {
  cuentas: 'contabilidadCuentas', periodos: 'contabilidadPeriodos', asientos: 'contabilidadAsientos',
  'libro-mayor': 'contabilidadMayor', balanza: 'contabilidadBalanza', estados: 'contabilidadEstados',
  equivalencias: 'contabilidadEquivalencias',
}
const accountingPaths: Partial<Record<AppRoute, string>> = Object.fromEntries(
  Object.entries(accountingRoutes).map(([path, route]) => [route, path])
) as Partial<Record<AppRoute, string>>
const accountingSectionRoutes = Object.values(accountingRoutes)

export const routePermissions: Partial<Record<AppRoute, string>> = {
  productos: 'inventory.products.read', almacenes: 'inventory.warehouses.read', almacenDetalle: 'inventory.warehouses.read',
  inventario: 'inventory.stock.read', vender: 'sales.create', ventas: 'sales.read', contabilidad: 'accounting.read',
  contabilidadCuentas: 'accounting.read', contabilidadPeriodos: 'accounting.read', contabilidadAsientos: 'accounting.read',
  contabilidadMayor: 'accounting.read', contabilidadBalanza: 'accounting.read', contabilidadEstados: 'accounting.read',
  contabilidadEquivalencias: 'accounting.read', configuracion: 'companies.read',
}

export const menuItems: { route: AppRoute; label: string }[] = [
  { route: 'inicio', label: 'Inicio' }, { route: 'productos', label: 'Productos' }, { route: 'almacenes', label: 'Almacenes' },
  { route: 'inventario', label: 'Inventario' }, { route: 'vender', label: 'Punto de venta' }, { route: 'ventas', label: 'Ventas' },
  { route: 'contabilidad', label: 'Contabilidad' }, { route: 'configuracion', label: 'Configuración' },
]

function canConfigure(session: Session): boolean {
  return can(session, 'companies.read') || can(session, 'companies.update') || can(session, 'branches.read') || can(session, 'branches.update')
}

export function menuFor(session: Session) {
  if (session.state !== 'company') return []
  return menuItems.filter(({ route }) => route === 'inicio' || (route === 'configuracion' ? canConfigure(session) : can(session, routePermissions[route]!)))
}

export function allowedRoute(route: AppRoute, session: Session): boolean {
  if (session.state !== 'company') return false
  return route === 'inicio' || (route === 'configuracion' ? canConfigure(session) : can(session, routePermissions[route]!))
}

export function routeForPath(path: string): AppRoute {
  const segments = path.split('/').filter(Boolean)
  if (segments[0] === 'almacenes' && segments[1]) return 'almacenDetalle'
  if (segments[0] === 'contabilidad' && segments[1]) return accountingRoutes[segments[1]] ?? 'contabilidad'
  return menuItems.some(({ route }) => route === segments[0]) ? segments[0] as AppRoute : 'inicio'
}

export function warehouseIdForPath(path: string): string | null {
  const segments = path.split('/').filter(Boolean)
  return segments[0] === 'almacenes' && segments[1] ? decodeURIComponent(segments[1]) : null
}

export function routePath(route: AppRoute, warehouseId?: string): string {
  if (route === 'inicio') return '/'
  if (route === 'almacenDetalle') return warehouseId ? `/almacenes/${encodeURIComponent(warehouseId)}` : '/almacenes'
  if (accountingSectionRoutes.includes(route)) return `/contabilidad/${accountingPaths[route]}`
  return `/${route}`
}
