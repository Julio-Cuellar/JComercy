import { describe, expect, it } from 'vitest'
import { allowedRoute, menuFor, routeForPath, routePath } from './routes'

describe('rutas de la operación', () => {
  it('muestra cada opción solo con el permiso correspondiente', () => {
    expect(menuFor({ state: 'company', permissions: ['*'] } as never).map((item) => item.label)).toEqual([
      'Inicio', 'Productos', 'Almacenes', 'Inventario', 'Punto de venta', 'Ventas', 'Contabilidad', 'Configuración',
    ])
    expect(menuFor({ state: 'company', permissions: ['sales.create'] } as never).map((item) => item.label)).toEqual([
      'Inicio', 'Punto de venta',
    ])
    expect(menuFor({ state: 'company', permissions: ['accounting.read'] } as never).map((item) => item.label)).toContain('Contabilidad')
    expect(menuFor({ state: 'company', permissions: ['inventory.*'] } as never).map((item) => item.label)).toEqual([
      'Inicio', 'Productos', 'Almacenes', 'Inventario',
    ])
    expect(menuFor({ state: 'company', permissions: ['inventory.products.read', 'inventory.stock.read', 'sales.create', 'sales.read'] } as never).map((item) => item.label)).toEqual([
      'Inicio', 'Productos', 'Inventario', 'Punto de venta', 'Ventas',
    ])
  })

  it('conserva las rutas y bloquea una ruta directa sin permiso', () => {
    expect(routeForPath('/vender')).toBe('vender')
    expect(routeForPath('/contabilidad')).toBe('contabilidad')
    expect(routePath('productos')).toBe('/productos')
    expect(allowedRoute('productos', { state: 'company', permissions: ['sales.create'] } as never)).toBe(false)
  })

  it('abre detalles de almacén por identificador y páginas contables por sección', () => {
    expect(routeForPath('/almacenes/warehouse-7')).toBe('almacenDetalle')
    expect(routePath('contabilidadMayor')).toBe('/contabilidad/libro-mayor')
    expect(routeForPath('/contabilidad/libro-mayor')).toBe('contabilidadMayor')
    expect(routeForPath('/contabilidad/equivalencias')).toBe('contabilidadEquivalencias')
    expect(allowedRoute('contabilidadMayor', { state: 'company', permissions: ['accounting.read'] } as never)).toBe(true)
    expect(allowedRoute('almacenDetalle', { state: 'company', permissions: ['accounting.read'] } as never)).toBe(false)
  })

  it('reserva la configuración a quien tenga permisos para consultar empresa o sucursales', () => {
    expect(menuFor({ state: 'company', permissions: ['branches.read'] } as never).at(-1)?.label).toBe('Configuración')
    expect(menuFor({ state: 'company', permissions: ['sales.create'] } as never).map((item) => item.label)).not.toContain('Configuración')
  })
})
