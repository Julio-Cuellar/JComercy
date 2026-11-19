export class MoneyError extends Error {
  constructor(message = 'El importe no es válido.') {
    super(message)
    this.name = 'MoneyError'
  }
}

const decimalPattern = /^(\d+)(?:\.(\d+))?$/

function decimalParts(value: string): { whole: bigint; fraction: string } {
  const match = decimalPattern.exec(value)
  if (!match) throw new MoneyError('La cantidad debe ser un número decimal válido.')
  return { whole: BigInt(match[1]), fraction: match[2] ?? '' }
}

function amountToCentsText(text: string): number {
  const trimmed = text.trim()
  const match = /^(\d+)(?:\.(\d+))?$/.exec(trimmed)
  if (!match) throw new MoneyError('El importe debe tener hasta dos decimales.')
  const fraction = match[2] ?? ''
  if (fraction.length > 2) throw new MoneyError('El importe debe tener hasta dos decimales.')
  const cents = BigInt(match[1]) * 100n + BigInt((fraction + '00').slice(0, 2))
  return safeNumber(cents)
}

function roundedAmountToCents(text: string): number {
  const { whole, fraction } = decimalParts(text.trim())
  const scale = 10n ** BigInt(fraction.length)
  const numerator = (whole * scale + BigInt(fraction || '0')) * 100n
  const cents = numerator / scale
  const remainder = numerator % scale
  return safeNumber(cents + (remainder * 2n >= scale ? 1n : 0n))
}

function safeNumber(value: bigint): number {
  const result = Number(value)
  if (!Number.isSafeInteger(result)) throw new MoneyError('El importe es demasiado grande.')
  return result
}

export function parseMoney(text: string): number {
  return amountToCentsText(text)
}

export function centsFromAmount(amount: number): number {
  if (!Number.isFinite(amount) || amount < 0) throw new MoneyError()
  return roundedAmountToCents(String(amount))
}

export function formatMoney(cents: number): string {
  if (!Number.isSafeInteger(cents)) throw new MoneyError('Los centavos deben ser un entero seguro.')
  const negative = cents < 0
  const absolute = BigInt(Math.abs(cents))
  const whole = (absolute / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const fraction = (absolute % 100n).toString().padStart(2, '0')
  return `${negative ? '-$' : '$'}${whole}.${fraction}`
}

export function lineTotalCents(unitPriceCents: number, quantity: number | string): number {
  if (!Number.isSafeInteger(unitPriceCents) || unitPriceCents < 0) {
    throw new MoneyError('El precio debe ser un entero no negativo de centavos.')
  }
  if (typeof quantity !== 'number' && typeof quantity !== 'string') throw new MoneyError()
  if (typeof quantity === 'number' && !Number.isFinite(quantity)) throw new MoneyError()
  const text = typeof quantity === 'number' ? String(quantity) : quantity.trim()
  const { whole, fraction } = decimalParts(text)
  const scale = 10n ** BigInt(fraction.length)
  const quantityScaled = whole * scale + BigInt(fraction || '0')
  if (quantityScaled <= 0n) throw new MoneyError('La cantidad debe ser mayor que cero.')

  const product = BigInt(unitPriceCents) * quantityScaled
  const quotient = product / scale
  const remainder = product % scale
  return safeNumber(quotient + (remainder * 2n >= scale ? 1n : 0n))
}

export function ticketTotalCents(
  lines: ReadonlyArray<{ unitPriceCents: number; quantity: number | string }>,
): number {
  let total = 0n
  for (const line of lines) total += BigInt(lineTotalCents(line.unitPriceCents, line.quantity))
  return safeNumber(total)
}

type Payment = { method: 'CASH' | 'CARD' | 'TRANSFER'; amountCents: number }

type Settlement =
  | { ok: true; receivedCents: number; changeCents: number }
  | { ok: false; reason: 'NO_PAYMENT' | 'NOT_POSITIVE' }
  | { ok: false; reason: 'SHORT'; missingCents: number }
  | { ok: false; reason: 'NON_CASH_EXCEEDS_TOTAL'; excessCents: number }

export function settle(totalCents: number, payments: ReadonlyArray<Payment>): Settlement {
  if (payments.length === 0) return { ok: false, reason: 'NO_PAYMENT' }
  if (
    !Number.isSafeInteger(totalCents) || totalCents < 0 ||
    payments.some(({ amountCents }) => !Number.isSafeInteger(amountCents) || amountCents <= 0)
  ) return { ok: false, reason: 'NOT_POSITIVE' }

  const total = BigInt(totalCents)
  let received = 0n
  let nonCash = 0n
  for (const payment of payments) {
    const amount = BigInt(payment.amountCents)
    received += amount
    if (payment.method !== 'CASH') nonCash += amount
  }
  if (nonCash > total) return { ok: false, reason: 'NON_CASH_EXCEEDS_TOTAL', excessCents: safeNumber(nonCash - total) }
  if (received < total) return { ok: false, reason: 'SHORT', missingCents: safeNumber(total - received) }
  return { ok: true, receivedCents: safeNumber(received), changeCents: safeNumber(received - total) }
}

export function looksLikeCardNumber(reference: string): boolean {
  return (reference.match(/\p{Nd}/gu)?.length ?? 0) >= 13
}
