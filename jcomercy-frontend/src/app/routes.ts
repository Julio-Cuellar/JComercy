import { can, type Session } from '../auth/session'

export type AppRoute = 'inicio' | 'productos' | 'almacenes' | 'inventario' | 'vender' | 'ventas' | 'contabilidad' | 'configuracion'

export const routePermissions: Record<Exclude<AppRoute, 'inicio'>, string> = {
  productos: 'inventory.products.read',
  almacenes: 'inventory.warehouses.read',
  inventario: 'inventory.stock.read',
  vender: 'sales.create',
  ventas: 'sales.read',
  contabilidad: 'accounting.read',
  configuracion: 'companies.read',
}

export const menuItems: { route: AppRoute; label: string }[] = [
  { route: 'inicio', label: 'Inicio' },
  { route: 'productos', label: 'Productos' },
  { route: 'almacenes', label: 'Almacenes' },
  { route: 'inventario', label: 'Inventario' },
  { route: 'vender', label: 'Punto de venta' },
  { route: 'ventas', label: 'Ventas' },
  { route: 'contabilidad', label: 'Contabilidad' },
  { route: 'configuracion', label: 'Configuración' },
]

function canConfigure(session: Session): boolean {
  return can(session, 'companies.read') || can(session, 'companies.update') || can(session, 'branches.read') || can(session, 'branches.update')
}

export function menuFor(session: Session) {
  if (session.state !== 'company') return []
  return menuItems.filter(({ route }) => route === 'inicio' || (route === 'configuracion' ? canConfigure(session) : can(session, routePermissions[route])))
}

export function allowedRoute(route: AppRoute, session: Session): boolean {
  if (session.state !== 'company') return false
  return route === 'inicio' || (route === 'configuracion' ? canConfigure(session) : can(session, routePermissions[route]))
}

export function routeForPath(path: string): AppRoute {
  const segment = path.split('/').filter(Boolean)[0]
  return menuItems.some(({ route }) => route === segment) ? segment as AppRoute : 'inicio'
}

export function routePath(route: AppRoute): string {
  return route === 'inicio' ? '/' : `/${route}`
}
