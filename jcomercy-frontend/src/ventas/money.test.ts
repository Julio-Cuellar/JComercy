import { describe, expect, it } from 'vitest'
import {
  MoneyError,
  centsFromAmount,
  formatMoney,
  lineTotalCents,
  looksLikeCardNumber,
  parseMoney,
  settle,
  ticketTotalCents,
} from './money'

// Las reglas salen de sales-domain: Sale.java, SaleLine.java y Payment.java.
// El dinero vive en centavos enteros; nunca se suman números con decimales.

describe('parseMoney', () => {
  it.each([
    ['91', 9100],
    ['91.5', 9150],
    ['91.50', 9150],
    ['0.05', 5],
    ['0', 0],
    ['1250.00', 125000],
    ['  12.30  ', 1230],
  ])('lee «%s» como %i centavos', (text, cents) => {
    expect(parseMoney(text)).toBe(cents)
  })

  it.each(['', '   ', 'abc', '1.234', '-5', '1,25', '12.', '.5', '1e3', '$10'])(
    'rechaza «%s» con un MoneyError',
    (text) => {
      expect(() => parseMoney(text)).toThrow(MoneyError)
    },
  )
})

describe('centsFromAmount', () => {
  it.each([
    [91, 9100],
    [19.99, 1999],
    [4.35, 435],
    [1250.5, 125050],
    [0.1 + 0.2, 30],
  ])('convierte %d en %i centavos sin arrastrar error de coma flotante', (amount, cents) => {
    expect(centsFromAmount(amount)).toBe(cents)
  })

  it('rechaza lo que no es un importe', () => {
    expect(() => centsFromAmount(Number.NaN)).toThrow(MoneyError)
    expect(() => centsFromAmount(Number.POSITIVE_INFINITY)).toThrow(MoneyError)
  })
})

describe('formatMoney', () => {
  it.each([
    [0, '$0.00'],
    [5, '$0.05'],
    [9100, '$91.00'],
    [125000, '$1,250.00'],
    [123456789, '$1,234,567.89'],
    [-350, '-$3.50'],
  ])('muestra %i centavos como %s', (cents, text) => {
    expect(formatMoney(cents)).toBe(text)
  })
})

describe('lineTotalCents (cantidad × precio, mitad hacia arriba, como el servidor)', () => {
  it.each([
    [4500, 2, 9000],
    [333, 3, 999],
    [5, 0.5, 3], // 2.5 centavos sube a 3
    [10, 0.25, 3], // 2.5 centavos sube a 3
    [1, 0.5, 1], // 0.5 centavos sube a 1
    [1999, '0.333', 666], // 665.667
    [100, '0.005', 1], // 0.5 centavos
    [1005, '0.1', 101], // 100.5 centavos: con coma flotante podría quedar en 100
    [1000, 1.5, 1500],
  ])('precio %i × cantidad %s = %i centavos', (unitPriceCents, quantity, expected) => {
    expect(lineTotalCents(unitPriceCents, quantity)).toBe(expected)
  })

  it('rechaza cantidades que el servidor no acepta', () => {
    expect(() => lineTotalCents(100, 0)).toThrow(MoneyError)
    expect(() => lineTotalCents(100, -1)).toThrow(MoneyError)
    expect(() => lineTotalCents(100, Number.NaN)).toThrow(MoneyError)
    expect(() => lineTotalCents(100, 'abc')).toThrow(MoneyError)
  })

  it('rechaza un precio que no es un entero de centavos', () => {
    expect(() => lineTotalCents(10.5, 1)).toThrow(MoneyError)
    expect(() => lineTotalCents(-1, 1)).toThrow(MoneyError)
  })
})

describe('ticketTotalCents', () => {
  it('suma los totales de cada línea ya redondeados', () => {
    expect(
      ticketTotalCents([
        { unitPriceCents: 333, quantity: 3 },
        { unitPriceCents: 5, quantity: 0.5 },
      ]),
    ).toBe(1002)
  })

  it('redondea por línea y no sobre la suma', () => {
    // Cada línea vale 2.5 centavos y sube a 3: dos líneas son 6, no 5.
    expect(
      ticketTotalCents([
        { unitPriceCents: 5, quantity: 0.5 },
        { unitPriceCents: 5, quantity: 0.5 },
      ]),
    ).toBe(6)
  })

  it('un ticket vacío vale cero', () => {
    expect(ticketTotalCents([])).toBe(0)
  })
})

describe('settle (pagos contra el total)', () => {
  const total = 9100

  it('efectivo exacto, sin cambio', () => {
    expect(settle(total, [{ method: 'CASH', amountCents: 9100 }])).toEqual({
      ok: true,
      receivedCents: 9100,
      changeCents: 0,
    })
  })

  it('efectivo de más devuelve cambio (el caso de la prueba a mano: total 91.00, cambio 9.00)', () => {
    expect(settle(total, [{ method: 'CASH', amountCents: 10000 }])).toEqual({
      ok: true,
      receivedCents: 10000,
      changeCents: 900,
    })
  })

  it('tarjeta exacta cobra sin cambio', () => {
    expect(settle(total, [{ method: 'CARD', amountCents: 9100 }])).toEqual({
      ok: true,
      receivedCents: 9100,
      changeCents: 0,
    })
  })

  it('transferencia más efectivo: el cambio sale del efectivo', () => {
    expect(
      settle(10000, [
        { method: 'TRANSFER', amountCents: 4000 },
        { method: 'CASH', amountCents: 7000 },
      ]),
    ).toEqual({ ok: true, receivedCents: 11000, changeCents: 1000 })
  })

  it('tarjeta por el total y un poco de efectivo también se acepta', () => {
    expect(
      settle(10000, [
        { method: 'CARD', amountCents: 10000 },
        { method: 'CASH', amountCents: 500 },
      ]),
    ).toEqual({ ok: true, receivedCents: 10500, changeCents: 500 })
  })

  it('la tarjeta no puede pasar del total: el excedente se cobra en efectivo', () => {
    expect(settle(10000, [{ method: 'CARD', amountCents: 12000 }])).toEqual({
      ok: false,
      reason: 'NON_CASH_EXCEEDS_TOTAL',
      excessCents: 2000,
    })
  })

  it('tarjeta y transferencia juntas tampoco pueden pasar del total', () => {
    expect(
      settle(10000, [
        { method: 'CARD', amountCents: 6000 },
        { method: 'TRANSFER', amountCents: 6000 },
      ]),
    ).toEqual({ ok: false, reason: 'NON_CASH_EXCEEDS_TOTAL', excessCents: 2000 })
  })

  it('si no alcanza, dice cuánto falta', () => {
    expect(settle(total, [{ method: 'CASH', amountCents: 5000 }])).toEqual({
      ok: false,
      reason: 'SHORT',
      missingCents: 4100,
    })
  })

  it('sin pagos no hay cobro', () => {
    expect(settle(total, [])).toEqual({ ok: false, reason: 'NO_PAYMENT' })
  })

  it.each([0, -100])('un pago de %i centavos no es válido', (amountCents) => {
    expect(settle(total, [{ method: 'CASH', amountCents }])).toEqual({
      ok: false,
      reason: 'NOT_POSITIVE',
    })
  })
})

describe('looksLikeCardNumber (el servidor rechaza referencias con 13 dígitos o más)', () => {
  it.each([
    ['4111 1111 1111 1111', true],
    ['1234567890123', true],
    ['TRX-2025-11-0000001', true], // cuenta dígitos, no formato: 4 + 2 + 7 = 13
    ['123456789012', false],
    ['AUT-483920', false],
    ['', false],
  ])('«%s» → %s', (reference, expected) => {
    expect(looksLikeCardNumber(reference)).toBe(expected)
  })
})
