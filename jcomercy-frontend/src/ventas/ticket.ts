import type {
  CreateSaleRequest,
  PaymentMethod,
} from '../api/types'
import type { CatalogItem } from './catalog'
import {
  formatMoney,
  lineTotalCents,
  looksLikeCardNumber,
  settle,
  ticketTotalCents,
} from './money'

export interface TicketLine {
  productId: string
  sku: string
  name: string
  unitPriceCents: number
  quantity: string
}

export interface Ticket {
  lines: ReadonlyArray<Readonly<TicketLine>>
}

export interface TicketPayment {
  method: PaymentMethod
  amountCents: number
  reference?: string
}

export class TicketError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'TicketError'
  }
}

export type CheckoutResult =
  | {
      ok: true
      request: Readonly<CreateSaleRequest>
      totalCents: number
      receivedCents: number
      changeCents: number
    }
  | {
      ok: false
      problems: ReadonlyArray<string>
    }

function freezeTicket(lines: TicketLine[]): Ticket {
  const frozenLines = lines.map((line) => Object.freeze({ ...line }))
  return Object.freeze({ lines: Object.freeze(frozenLines) })
}

export const emptyTicket: Ticket = Object.freeze({ lines: Object.freeze([]) })

interface DecimalParts {
  whole: bigint
  fraction: string
}

const quantityPattern = /^(\d+)(?:\.(\d+))?$/

function decimalParts(value: string): DecimalParts {
  const match = quantityPattern.exec(value)
  if (!match) throw new TicketError('Escribe una cantidad decimal válida, por ejemplo 1.5.')
  return { whole: BigInt(match[1]), fraction: match[2] ?? '' }
}

function scaledQuantity(parts: DecimalParts, scaleLength: number): bigint {
  const fraction = parts.fraction.padEnd(scaleLength, '0')
  return parts.whole * 10n ** BigInt(scaleLength) + BigInt(fraction || '0')
}

function normalizeQuantity(value: string): string {
  const trimmed = value.trim()
  const parts = decimalParts(trimmed)
  const fraction = parts.fraction.replace(/0+$/, '')
  const normalized = fraction ? `${parts.whole}.${fraction}` : parts.whole.toString()
  if (BigInt(normalized.includes('.') ? normalized.replace('.', '') : normalized) <= 0n) {
    throw new TicketError('La cantidad debe ser mayor que cero.')
  }
  return normalized
}

function addQuantities(left: string, right: string): string {
  const leftParts = decimalParts(left)
  const rightParts = decimalParts(right)
  const scaleLength = Math.max(leftParts.fraction.length, rightParts.fraction.length)
  const sum = scaledQuantity(leftParts, scaleLength) + scaledQuantity(rightParts, scaleLength)
  const scale = 10n ** BigInt(scaleLength)
  const whole = sum / scale
  const fractional = scaleLength === 0
    ? ''
    : (sum % scale).toString().padStart(scaleLength, '0').replace(/0+$/, '')
  return fractional ? `${whole}.${fractional}` : whole.toString()
}

/** La existencia llega del servidor como número: se deja en texto decimal simple, sin negativos ni notación científica. */
function availabilityText(availability: number): string {
  return Math.max(0, availability).toFixed(6).replace(/\.?0+$/, '')
}

function compareQuantityWithAvailability(quantity: string, availability: string): number {
  const quantityParts = decimalParts(quantity)
  const availabilityParts = decimalParts(availability)
  const scaleLength = Math.max(quantityParts.fraction.length, availabilityParts.fraction.length)
  const quantityValue = scaledQuantity(quantityParts, scaleLength)
  const availabilityValue = scaledQuantity(availabilityParts, scaleLength)
  return quantityValue < availabilityValue ? -1 : quantityValue > availabilityValue ? 1 : 0
}

export function addItem(ticket: Ticket, item: CatalogItem, quantity = '1'): Ticket {
  if (item.status !== 'sellable') {
    throw new TicketError(item.reason ?? 'Este producto no se puede vender. Pide a tu encargado que revise el catálogo.')
  }
  if (item.unitPriceCents === null) {
    throw new TicketError('Este producto no tiene precio. Pide a tu encargado que lo agregue antes de venderlo.')
  }
  const unitPriceCents = item.unitPriceCents
  const normalizedQuantity = normalizeQuantity(quantity)
  const existingIndex = ticket.lines.findIndex((line) => line.productId === item.productId)
  const lines = ticket.lines.map((line, index) => index === existingIndex
    ? {
        ...line,
        sku: item.sku,
        name: item.name,
        unitPriceCents,
        quantity: addQuantities(line.quantity, normalizedQuantity),
      }
    : { ...line })
  if (existingIndex < 0) {
    lines.push({
      productId: item.productId,
      sku: item.sku,
      name: item.name,
      unitPriceCents,
      quantity: normalizedQuantity,
    })
  }
  return freezeTicket(lines)
}

export function setQuantity(ticket: Ticket, productId: string, quantity: string): Ticket {
  const normalizedQuantity = normalizeQuantity(quantity)
  let found = false
  const lines = ticket.lines.map((line) => {
    if (line.productId !== productId) return { ...line }
    found = true
    return { ...line, quantity: normalizedQuantity }
  })
  if (!found) throw new TicketError('Ese producto ya no está en el ticket. Agrégalo de nuevo para cambiar su cantidad.')
  return freezeTicket(lines)
}

export function removeLine(ticket: Ticket, productId: string): Ticket {
  return freezeTicket(ticket.lines
    .filter((line) => line.productId !== productId)
    .map((line) => ({ ...line })))
}

export function clearTicket(): Ticket {
  return freezeTicket([])
}

export function lineTotalOf(line: TicketLine): number {
  return lineTotalCents(line.unitPriceCents, line.quantity)
}

export function ticketTotalOf(ticket: Ticket): number {
  return ticketTotalCents(ticket.lines)
}

export function stockWarnings(
  ticket: Ticket,
  catalog: ReadonlyArray<CatalogItem>,
  warehouseId: string,
): ReadonlyArray<string> {
  const catalogByProduct = new Map(catalog.map((item) => [item.productId, item]))
  const warnings: string[] = []
  for (const line of ticket.lines) {
    const item = catalogByProduct.get(line.productId)
    if (!item || !Object.prototype.hasOwnProperty.call(item.availableByWarehouse, warehouseId)) continue
    const availability = item.availableByWarehouse[warehouseId]
    if (availability === undefined || !Number.isFinite(availability)) continue
    const shown = availabilityText(availability)
    if (compareQuantityWithAvailability(line.quantity, shown) > 0) {
      warnings.push(`Solo hay ${shown} de ${line.name} en este almacén.`)
    }
  }
  return Object.freeze(warnings)
}

function failedCheckout(problems: string[]): CheckoutResult {
  return Object.freeze({ ok: false, problems: Object.freeze(problems) })
}

export function checkout(
  ticket: Ticket,
  warehouseId: string,
  payments: ReadonlyArray<TicketPayment>,
): CheckoutResult {
  const problems: string[] = []
  if (ticket.lines.length === 0) problems.push('Agrega al menos un producto.')
  if (!warehouseId.trim()) problems.push('Elige un almacén para descontar la existencia de los productos.')
  if (payments.length === 0) problems.push('Elige cómo paga el cliente.')

  const validPayments: TicketPayment[] = []
  for (const payment of payments) {
    if (!Number.isSafeInteger(payment.amountCents) || payment.amountCents <= 0) {
      problems.push('Cada pago debe tener un importe mayor que cero.')
    } else {
      validPayments.push(payment)
    }
    const reference = payment.reference?.trim() ?? ''
    if (reference && looksLikeCardNumber(reference)) {
      problems.push('Escribe el folio o autorización del comprobante, no el número de tarjeta.')
    }
  }
  if (problems.length > 0) return failedCheckout(problems)

  const totalCents = ticketTotalOf(ticket)
  const settlement = settle(totalCents, validPayments)
  if (!settlement.ok) {
    switch (settlement.reason) {
      case 'NO_PAYMENT':
        return failedCheckout(['Elige cómo paga el cliente.'])
      case 'NOT_POSITIVE':
        return failedCheckout(['Cada pago debe tener un importe mayor que cero.'])
      case 'SHORT':
        return failedCheckout([`Faltan ${formatMoney(settlement.missingCents)} para cubrir el total.`])
      case 'NON_CASH_EXCEEDS_TOTAL':
        return failedCheckout(['La tarjeta y la transferencia no pueden pasar del total. Cobra el excedente en efectivo.'])
    }
  }

  const requestLines = ticket.lines.map((line) => Object.freeze({
    productId: line.productId,
    quantity: Number(line.quantity),
  }))
  const requestPayments = validPayments.map((payment) => {
    const reference = payment.reference?.trim() ?? ''
    const paymentRequest = {
      method: payment.method,
      amount: payment.amountCents / 100,
      ...(reference ? { reference } : {}),
    }
    return Object.freeze(paymentRequest)
  })
  const request: CreateSaleRequest = {
    warehouseId: warehouseId.trim(),
    lines: requestLines,
    payments: requestPayments,
  }
  Object.freeze(request.lines)
  Object.freeze(request.payments)
  Object.freeze(request)
  return Object.freeze({
    ok: true,
    request,
    totalCents,
    receivedCents: settlement.receivedCents,
    changeCents: settlement.changeCents,
  })
}
