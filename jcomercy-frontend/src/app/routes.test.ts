import { describe, expect, it } from 'vitest'
import { allowedRoute, menuFor, routeForPath, routePath } from './routes'

describe('rutas de la operación', () => {
  it('muestra cada opción solo con el permiso correspondiente', () => {
    expect(menuFor({ state: 'company', permissions: ['*'] } as never).map((item) => item.label)).toEqual([
      'Inicio', 'Productos', 'Almacenes', 'Inventario', 'Punto de venta', 'Ventas',
    ])
    expect(menuFor({ state: 'company', permissions: ['sales.create'] } as never).map((item) => item.label)).toEqual([
      'Inicio', 'Punto de venta',
    ])
    expect(menuFor({ state: 'company', permissions: ['inventory.*'] } as never).map((item) => item.label)).toEqual([
      'Inicio', 'Productos', 'Almacenes', 'Inventario',
    ])
    expect(menuFor({ state: 'company', permissions: ['inventory.products.read', 'inventory.stock.read', 'sales.create', 'sales.read'] } as never).map((item) => item.label)).toEqual([
      'Inicio', 'Productos', 'Inventario', 'Punto de venta', 'Ventas',
    ])
  })

  it('conserva las rutas y bloquea una ruta directa sin permiso', () => {
    expect(routeForPath('/vender')).toBe('vender')
    expect(routePath('productos')).toBe('/productos')
    expect(allowedRoute('productos', { state: 'company', permissions: ['sales.create'] } as never)).toBe(false)
  })
})
