import { describe, expect, it } from 'vitest'
import type { CreateSaleRequest, PaymentMethod } from '../api/types'
import type { CatalogItem } from './catalog'
import { formatMoney } from './money'
import {
  TicketError,
  addItem,
  checkout,
  clearTicket,
  emptyTicket,
  lineTotalOf,
  removeLine,
  setQuantity,
  stockWarnings,
  ticketTotalOf,
  type Ticket,
} from './ticket'

function item(overrides: Partial<CatalogItem> = {}): CatalogItem {
  return {
    productId: 'product-1',
    sku: 'CAF-001',
    name: 'Café molido',
    saleUnitCode: 'PZA',
    unitPriceCents: 1000,
    status: 'sellable',
    reason: null,
    availableByWarehouse: {},
    ...overrides,
  }
}

function ticketWith(...items: CatalogItem[]): Ticket {
  return items.reduce((ticket, catalogItem) => addItem(ticket, catalogItem), emptyTicket)
}

const payment = (
  method: PaymentMethod,
  amountCents: number,
  reference?: string,
) => ({ method, amountCents, reference })

describe('emptyTicket y valores inmutables', () => {
  it('es un ticket vacío congelado', () => {
    expect(emptyTicket).toEqual({ lines: [] })
    expect(Object.isFrozen(emptyTicket)).toBe(true)
    expect(Object.isFrozen(emptyTicket.lines)).toBe(true)
  })

  it('cada cambio devuelve un ticket y líneas congelados sin modificar el anterior', () => {
    const original = emptyTicket
    const added = addItem(original, item())
    const changed = setQuantity(added, 'product-1', '2')

    expect(original.lines).toHaveLength(0)
    expect(added.lines[0].quantity).toBe('1')
    expect(changed.lines[0].quantity).toBe('2')
    for (const ticket of [added, changed]) {
      expect(Object.isFrozen(ticket)).toBe(true)
      expect(Object.isFrozen(ticket.lines)).toBe(true)
      expect(Object.isFrozen(ticket.lines[0])).toBe(true)
    }
  })

  it('clearTicket devuelve un ticket vacío nuevo y congelado', () => {
    const cleared = clearTicket()

    expect(cleared).toEqual({ lines: [] })
    expect(cleared).not.toBe(emptyTicket)
    expect(Object.isFrozen(cleared)).toBe(true)
    expect(Object.isFrozen(cleared.lines)).toBe(true)
  })
})

describe('addItem', () => {
  it('agrega una línea con los datos de catálogo y conserva la cantidad decimal como texto', () => {
    const catalogItem = item({ unitPriceCents: 1299, saleUnitCode: 'KG' })
    const ticket = addItem(emptyTicket, catalogItem, '0.5')

    expect(ticket.lines).toEqual([{
      productId: 'product-1',
      sku: 'CAF-001',
      name: 'Café molido',
      unitPriceCents: 1299,
      quantity: '0.5',
    }])
    expect(catalogItem).toEqual(item({ unitPriceCents: 1299, saleUnitCode: 'KG' }))
  })

  it.each(['0', '-1', 'abc', '1,5', '', '1e2'])('rechaza la cantidad «%s»', (quantity) => {
    expect(() => addItem(emptyTicket, item(), quantity)).toThrow(TicketError)
  })

  it('rechaza un producto no vendible con la razón del catálogo', () => {
    const reason = 'Este producto requiere control por lote o serie y no se puede vender desde esta pantalla.'

    try {
      addItem(emptyTicket, item({ status: 'tracked', reason }))
      throw new Error('Se esperaba TicketError')
    } catch (error) {
      expect(error).toBeInstanceOf(TicketError)
      expect((error as TicketError).message).toBe(reason)
    }
  })

  it('rechaza un producto vendible que no tiene precio', () => {
    expect(() => addItem(emptyTicket, item({ unitPriceCents: null }))).toThrow(TicketError)
  })

  it('fusiona cantidades con suma decimal exacta y mantiene la primera posición', () => {
    const first = item()
    const second = item({ productId: 'product-2', sku: 'TE-002', name: 'Té' })
    const before = addItem(addItem(emptyTicket, first, '0.1'), second, '1')
    const merged = addItem(before, item({ unitPriceCents: 1200 }), '0.2')

    expect(merged.lines.map(({ productId, quantity }) => [productId, quantity])).toEqual([
      ['product-1', '0.3'],
      ['product-2', '1'],
    ])
    expect(merged.lines[0].unitPriceCents).toBe(1200)
    expect(before.lines[0].quantity).toBe('0.1')
  })

  it('normaliza sumas decimales enteras sin perder precisión', () => {
    const once = addItem(emptyTicket, item(), '1')
    const twice = addItem(once, item(), '1.5')

    expect(twice.lines[0].quantity).toBe('2.5')
  })
})

describe('setQuantity y removeLine', () => {
  it('cambia la cantidad por productId y valida con las mismas reglas decimales', () => {
    const ticket = addItem(emptyTicket, item(), '0.5')

    expect(setQuantity(ticket, 'product-1', '2.25').lines[0].quantity).toBe('2.25')
    expect(ticket.lines[0].quantity).toBe('0.5')
    expect(() => setQuantity(ticket, 'product-1', '0')).toThrow(TicketError)
    expect(() => setQuantity(ticket, 'product-1', '1,5')).toThrow(TicketError)
  })

  it('indica con TicketError cuando se cambia un producto que no está en el ticket', () => {
    expect(() => setQuantity(emptyTicket, 'missing-product', '1')).toThrow(TicketError)
  })

  it('quita solo la línea indicada y no modifica el ticket anterior', () => {
    const ticket = ticketWith(item(), item({ productId: 'product-2', name: 'Té' }))
    const remaining = removeLine(ticket, 'product-1')

    expect(remaining.lines.map(({ productId }) => productId)).toEqual(['product-2'])
    expect(ticket.lines.map(({ productId }) => productId)).toEqual(['product-1', 'product-2'])
    expect(Object.isFrozen(remaining.lines[0])).toBe(true)
  })

  it('quitar un producto que no existe conserva el contenido en un ticket congelado', () => {
    const ticket = ticketWith(item())
    const unchanged = removeLine(ticket, 'missing-product')

    expect(unchanged).toEqual(ticket)
    expect(unchanged).not.toBe(ticket)
    expect(Object.isFrozen(unchanged)).toBe(true)
    expect(Object.isFrozen(unchanged.lines)).toBe(true)
  })
})

describe('totales del ticket', () => {
  it('calcula el total de línea con redondeo mitad hacia arriba por línea', () => {
    const ticket = ticketWith(
      item({ productId: 'half-1', unitPriceCents: 5 }),
      item({ productId: 'half-2', unitPriceCents: 5 }),
    )
    const fractional = setQuantity(setQuantity(ticket, 'half-1', '0.5'), 'half-2', '0.5')

    expect(lineTotalOf(fractional.lines[0])).toBe(3)
    expect(ticketTotalOf(fractional)).toBe(6)
  })

  it('suma las líneas y devuelve cero para un ticket vacío', () => {
    const ticket = addItem(addItem(emptyTicket, item(), '2'), item({
      productId: 'product-2',
      unitPriceCents: 250,
    }), '0.5')

    expect(lineTotalOf(ticket.lines[0])).toBe(2000)
    expect(ticketTotalOf(ticket)).toBe(2125)
    expect(ticketTotalOf(emptyTicket)).toBe(0)
  })
})

describe('stockWarnings', () => {
  it('avisa cuando la cantidad rebasa la existencia conocida del almacén', () => {
    const catalogItem = item({ availableByWarehouse: { 'warehouse-1': 3 } })
    const ticket = addItem(emptyTicket, catalogItem, '3.25')
    const warnings = stockWarnings(ticket, [catalogItem], 'warehouse-1')

    expect(warnings).toEqual([
      'Solo hay 3 de Café molido en este almacén.',
    ])
    expect(Object.isFrozen(warnings)).toBe(true)
  })

  it('no convierte una existencia ausente en cero y no avisa cuando alcanza', () => {
    const noData = item({ availableByWarehouse: {} })
    const enough = item({ productId: 'product-2', availableByWarehouse: { 'warehouse-1': 2 } })
    const ticket = addItem(addItem(emptyTicket, noData, '1'), enough, '2')

    expect(stockWarnings(ticket, [noData, enough], 'warehouse-1')).toEqual([])
  })

  it('avisa cuando la existencia conocida es cero', () => {
    const catalogItem = item({ availableByWarehouse: { 'warehouse-1': 0 } })
    const ticket = addItem(emptyTicket, catalogItem)

    expect(stockWarnings(ticket, [catalogItem], 'warehouse-1')).toEqual([
      'Solo hay 0 de Café molido en este almacén.',
    ])
  })

  // Inventario permite stock negativo en algunos productos, así que `available` (existencia menos apartado)
  // puede llegar por debajo de cero. Un dato raro del servidor no debe romper la pantalla de cobro.
  it.each([-2, -0.5])('trata una existencia negativa (%s) como cero y no lanza error', (available) => {
    const catalogItem = item({ availableByWarehouse: { 'warehouse-1': available } })
    const ticket = addItem(emptyTicket, catalogItem)

    expect(stockWarnings(ticket, [catalogItem], 'warehouse-1')).toEqual([
      'Solo hay 0 de Café molido en este almacén.',
    ])
  })

  it.each([1e-7, Number.NaN, Number.POSITIVE_INFINITY])('no lanza error con una existencia rara (%s)', (available) => {
    const catalogItem = item({ availableByWarehouse: { 'warehouse-1': available } })
    const ticket = addItem(emptyTicket, catalogItem)

    expect(() => stockWarnings(ticket, [catalogItem], 'warehouse-1')).not.toThrow()
  })
})

describe('checkout: problemas antes de cobrar', () => {
  it('encuentra todos los problemas en orden estable con mensajes accionables en español', () => {
    const result = checkout(emptyTicket, '', [])

    expect(result).toMatchObject({ ok: false })
    if (result.ok) throw new Error('Se esperaba que el cobro no fuera válido')
    expect(result.problems).toEqual([
      'Agrega al menos un producto.',
      expect.stringMatching(/almac[eé]n/i),
      'Elige cómo paga el cliente.',
    ])
    expect(result.problems).toHaveLength(3)
    expect(Object.isFrozen(result)).toBe(true)
    expect(Object.isFrozen(result.problems)).toBe(true)
  })

  it('rechaza pagos de cero y referencias que parecen número de tarjeta, en orden estable', () => {
    const ticket = ticketWith(item())
    const result = checkout(ticket, 'warehouse-1', [
      payment('CASH', 0),
      payment('CARD', 1000, '4111 1111 1111 1111'),
    ])

    expect(result).toMatchObject({ ok: false })
    if (result.ok) throw new Error('Se esperaba que los pagos no fueran válidos')
    expect(result.problems).toHaveLength(2)
    expect(result.problems[0]).toMatch(/pago|importe|cantidad/i)
    expect(result.problems[1]).toMatch(/referencia|folio/i)
  })

  it('rechaza una cantidad recibida que no cubre el total e indica cuánto falta con formatMoney', () => {
    const ticket = ticketWith(item({ unitPriceCents: 9100 }))
    const result = checkout(ticket, 'warehouse-1', [payment('CASH', 5000)])

    expect(result).toMatchObject({ ok: false })
    if (result.ok) throw new Error('Se esperaba que faltara dinero')
    expect(result.problems).toHaveLength(1)
    expect(result.problems[0]).toContain(formatMoney(4100))
    expect(result.problems[0]).toMatch(/falt|cubr|recib/i)
  })

  it.each([
    ['CARD', 12000],
    ['TRANSFER', 12000],
    ['CARD y transferencia', 6000],
  ] as const)('no permite que %s exceda el total sin indicar que el excedente va en efectivo', (kind, amountCents) => {
    const ticket = ticketWith(item({ unitPriceCents: 10000 }))
    const payments = kind === 'CARD y transferencia'
      ? [payment('CARD', 6000), payment('TRANSFER', 6000)]
      : [payment(kind, amountCents)]
    const result = checkout(ticket, 'warehouse-1', payments)

    expect(result).toMatchObject({ ok: false })
    if (result.ok) throw new Error('Se esperaba que el pago no fuera válido')
    expect(result.problems).toHaveLength(1)
    expect(result.problems[0]).toContain('Cobra el excedente en efectivo.')
  })

  it('rechaza una referencia con 13 o más dígitos y explica que solo debe escribirse el folio', () => {
    const ticket = ticketWith(item({ unitPriceCents: 1000 }))
    const result = checkout(ticket, 'warehouse-1', [payment('CARD', 1000, 'TRX-2025-11-0000001')])

    expect(result).toMatchObject({ ok: false })
    if (result.ok) throw new Error('Se esperaba que la referencia fuera rechazada')
    expect(result.problems).toHaveLength(1)
    expect(result.problems[0]).toMatch(/autorizaci[oó]n|comprobante|folio/i)
    expect(result.problems[0]).toMatch(/tarjeta|n[uú]mero de tarjeta/i)
  })
})

describe('checkout: petición válida', () => {
  it('crea el cuerpo de venta con cantidades, importes exactos y referencias limpias', () => {
    const ticket = addItem(addItem(emptyTicket, item({ unitPriceCents: 4550 }), '2'), item({
      productId: 'product-2',
      sku: 'TE-002',
      name: 'Té',
      unitPriceCents: 3000,
    }), '0.5')
    const result = checkout(ticket, 'warehouse-1', [
      payment('CARD', 9100, '  AUT-483920  '),
      payment('CASH', 1500, '   '),
    ])

    expect(result).toEqual({
      ok: true,
      request: {
        warehouseId: 'warehouse-1',
        lines: [
          { productId: 'product-1', quantity: 2 },
          { productId: 'product-2', quantity: 0.5 },
        ],
        payments: [
          { method: 'CARD', amount: 91, reference: 'AUT-483920' },
          { method: 'CASH', amount: 15 },
        ],
      } satisfies CreateSaleRequest,
      totalCents: 10600,
      receivedCents: 10600,
      changeCents: 0,
    })
  })

  it('representa 91.00 y 91.50 como cantidades decimales exactas en el cuerpo', () => {
    const ticket = ticketWith(item({ unitPriceCents: 9100 }))
    const result = checkout(ticket, 'warehouse-1', [payment('CASH', 9150)])

    expect(result).toMatchObject({
      ok: true,
      request: { payments: [{ method: 'CASH', amount: 91.5 }] },
      totalCents: 9100,
      receivedCents: 9150,
      changeCents: 50,
    })
    if (!result.ok) throw new Error('Se esperaba un cobro válido')
    expect(result.request.payments[0].amount).toBe(91.5)
    expect(result.request.payments[0].amount).not.toBe(91.49999999999999)
  })

  it('no manda el cambio como pago y congela profundamente la petición', () => {
    const ticket = ticketWith(item({ unitPriceCents: 9100 }))
    const result = checkout(ticket, 'warehouse-1', [payment('CASH', 10000)])

    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('Se esperaba un cobro válido')
    expect(result.changeCents).toBe(900)
    expect(result.request.payments).toEqual([{ method: 'CASH', amount: 100 }])
    expect(Object.isFrozen(result)).toBe(true)
    expect(Object.isFrozen(result.request)).toBe(true)
    expect(Object.isFrozen(result.request.lines)).toBe(true)
    expect(Object.isFrozen(result.request.lines[0])).toBe(true)
    expect(Object.isFrozen(result.request.payments)).toBe(true)
    expect(Object.isFrozen(result.request.payments[0])).toBe(true)
  })
})
