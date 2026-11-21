import { describe, expect, it } from 'vitest'
import {
  applyOutcome,
  beginSubmit,
  canEditTicket,
  createAttempt,
  startNewAttempt,
  type Attempt,
} from './attempt'

// Un «intento de cobro» es una llave de idempotencia más el cuerpo exacto que se mandó con ella.
// Repetir la llave con el mismo cuerpo y la misma persona termina la venta sin duplicarla
// (diseno-modulo-ventas.md §5); cambiar el cuerpo con la misma llave, o usar otra llave mientras
// una venta pudo quedar cobrada, es lo que duplica un cobro.

const request = {
  warehouseId: '8c7f6c5e-0f0e-4a43-9a2f-0f7f6f1d2a11',
  lines: [{ productId: 'p-1', quantity: 2 }],
  payments: [{ method: 'CASH', amount: 100 }],
}
const sale = { saleId: 's-1', folio: 'TCK-000001', status: 'COMPLETED' }

const ok201 = { kind: 'ok', status: 201, sale } as const
const ok200 = { kind: 'ok', status: 200, sale } as const
const api = (status: number, code?: string) => ({ kind: 'api-error', status, code }) as const
const network = { kind: 'network-error' } as const

function sending(key = 'key-1'): Attempt<typeof request, typeof sale> {
  return beginSubmit(createAttempt(request, key)).attempt
}

describe('createAttempt', () => {
  it('guarda la llave y una copia congelada del cuerpo', () => {
    const body = structuredClone(request)
    const attempt = createAttempt(body, 'key-1')

    body.lines[0].quantity = 99
    body.payments.push({ method: 'CARD', amount: 1 })

    expect(attempt.key).toBe('key-1')
    expect(attempt.status).toBe('ready')
    expect(attempt.request).toEqual(request)
    expect(Object.isFrozen(attempt.request)).toBe(true)
    expect(Object.isFrozen(attempt.request.lines)).toBe(true)
    expect(Object.isFrozen(attempt.request.lines[0])).toBe(true)
  })

  it('exige una llave', () => {
    expect(() => createAttempt(request, '')).toThrow()
  })
})

describe('beginSubmit (doble clic)', () => {
  it('el primer clic manda y pasa a «sending»', () => {
    const initial = createAttempt(request, 'key-1')
    const { attempt, send } = beginSubmit(initial)

    expect(send).toBe(true)
    expect(attempt.status).toBe('sending')
    expect(initial.status).toBe('ready') // no muta el anterior
  })

  it('un segundo clic mientras se envía no manda otra vez', () => {
    const first = sending()
    const { attempt, send } = beginSubmit(first)

    expect(send).toBe(false)
    expect(attempt).toEqual(first)
  })

  it('una venta ya cobrada no vuelve a mandarse', () => {
    const done = applyOutcome(sending(), ok201)
    expect(beginSubmit(done).send).toBe(false)
  })
})

describe('applyOutcome: la venta se cobró', () => {
  it('201 es una venta nueva', () => {
    const done = applyOutcome(sending(), ok201)
    expect(done.status).toBe('completed')
    expect(done.sale).toEqual(sale)
    expect(done.repeated).toBe(false)
  })

  it('200 es la misma llave que ya había cobrado esa venta, y se avisa', () => {
    const done = applyOutcome(sending(), ok200)
    expect(done.status).toBe('completed')
    expect(done.sale).toEqual(sale)
    expect(done.repeated).toBe(true)
  })
})

describe('503 SALE_CONFIRMATION_PENDING: ya está cobrada, falta confirmar', () => {
  const pending = () => applyOutcome(sending('key-77'), api(503, 'SALE_CONFIRMATION_PENDING'))

  it('queda pendiente de confirmar', () => {
    expect(pending().status).toBe('pending-confirmation')
    expect(pending().error?.code).toBe('SALE_CONFIRMATION_PENDING')
  })

  it('reintentar manda la MISMA llave y el MISMO cuerpo', () => {
    const { attempt, send } = beginSubmit(pending())
    expect(send).toBe(true)
    expect(attempt.status).toBe('sending')
    expect(attempt.key).toBe('key-77')
    expect(attempt.request).toEqual(request)
  })

  it('el ticket queda bloqueado y no se puede abrir otro intento', () => {
    expect(canEditTicket(pending())).toBe(false)
    expect(() => startNewAttempt(pending(), request, 'otra-llave')).toThrow()
  })

  it('al reintentar y terminar, la venta aparece cobrada una sola vez', () => {
    const retried = applyOutcome(beginSubmit(pending()).attempt, ok200)
    expect(retried.status).toBe('completed')
    expect(retried.repeated).toBe(true)
  })
})

describe('error de red: no se sabe si el servidor la recibió', () => {
  const unknown = () => applyOutcome(sending('key-9'), network)

  it('queda «unknown» y es seguro repetir con la misma llave y cuerpo', () => {
    expect(unknown().status).toBe('unknown')
    const { attempt, send } = beginSubmit(unknown())
    expect(send).toBe(true)
    expect(attempt.key).toBe('key-9')
    expect(attempt.request).toEqual(request)
  })

  it('el ticket queda bloqueado: otra llave podría cobrar dos veces', () => {
    expect(canEditTicket(unknown())).toBe(false)
    expect(() => startNewAttempt(unknown(), request, 'otra-llave')).toThrow()
  })
})

describe('503 INVENTORY_UNAVAILABLE: no quedó nada guardado', () => {
  const nothing = () => applyOutcome(sending('key-1'), api(503, 'INVENTORY_UNAVAILABLE'))

  it('queda «nothing-saved» y no se reenvía sola', () => {
    expect(nothing().status).toBe('nothing-saved')
    expect(beginSubmit(nothing()).send).toBe(false)
  })

  it('se puede abrir un intento nuevo, con otra llave', () => {
    expect(canEditTicket(nothing())).toBe(true)
    const next = startNewAttempt(nothing(), request, 'key-2')
    expect(next.status).toBe('ready')
    expect(next.key).toBe('key-2')
  })

  it('no se puede abrir el intento nuevo con la misma llave', () => {
    expect(() => startNewAttempt(nothing(), request, 'key-1')).toThrow()
  })
})

describe('409: falta de stock', () => {
  const noStock = () => applyOutcome(sending(), api(409))

  it('queda «no-stock», no reintenta solo y deja cambiar el ticket', () => {
    expect(noStock().status).toBe('no-stock')
    expect(beginSubmit(noStock()).send).toBe(false)
    expect(canEditTicket(noStock())).toBe(true)
  })

  it('un intento nuevo lleva otra llave', () => {
    expect(startNewAttempt(noStock(), request, 'key-2').key).toBe('key-2')
  })

  it('tras un error de red, un 409 definitivo del servidor libera el ticket', () => {
    const afterNetwork = beginSubmit(applyOutcome(sending(), network)).attempt
    const answered = applyOutcome(afterNetwork, api(409))
    expect(answered.status).toBe('no-stock')
    expect(canEditTicket(answered)).toBe(true)
  })
})

describe('400 y 403: el servidor rechazó la petición', () => {
  it.each([
    [400, 'VALIDATION_ERROR'],
    [403, 'INSUFFICIENT_PERMISSIONS'],
  ])('%i deja «rejected» con su código', (status, code) => {
    const rejected = applyOutcome(sending(), api(status, code))
    expect(rejected.status).toBe('rejected')
    expect(rejected.error).toEqual({ status, code })
    expect(beginSubmit(rejected).send).toBe(false)
    expect(canEditTicket(rejected)).toBe(true)
  })
})

describe('401: el token venció a mitad de la venta', () => {
  it('en el primer intento no se cobró nada: tras volver a entrar se reenvía con la misma llave', () => {
    const expired = applyOutcome(sending('key-1'), api(401))
    expect(expired.status).toBe('session-expired')
    expect(canEditTicket(expired)).toBe(true)

    const { attempt, send } = beginSubmit(expired)
    expect(send).toBe(true)
    expect(attempt.key).toBe('key-1')
    expect(attempt.request).toEqual(request)
  })

  it('si venía de un cobro pendiente, el ticket sigue bloqueado: ya pudo estar cobrado', () => {
    const pending = applyOutcome(sending('key-1'), api(503, 'SALE_CONFIRMATION_PENDING'))
    const expired = applyOutcome(beginSubmit(pending).attempt, api(401))

    expect(expired.status).toBe('session-expired')
    expect(canEditTicket(expired)).toBe(false)
    expect(() => startNewAttempt(expired, request, 'key-2')).toThrow()
    expect(beginSubmit(expired).attempt.key).toBe('key-1')
  })

  it('si venía de un error de red, tampoco se libera', () => {
    const unknown = applyOutcome(sending('key-1'), network)
    const expired = applyOutcome(beginSubmit(unknown).attempt, api(401))
    expect(canEditTicket(expired)).toBe(false)
  })
})

describe('5xx sin código conocido: no se sabe si quedó cobrada', () => {
  // Un 500 puede llegar después de guardar la venta; un 502 o 504 puede venir del proxy. Igual que un error de red.
  it.each([500, 502, 503, 504])('%i deja «unknown» y bloquea el ticket', (status) => {
    const unknown = applyOutcome(sending('key-5'), api(status))
    expect(unknown.status).toBe('unknown')
    expect(unknown.error?.status).toBe(status)
    expect(canEditTicket(unknown)).toBe(false)
    expect(() => startNewAttempt(unknown, request, 'otra-llave')).toThrow()

    const { attempt, send } = beginSubmit(unknown)
    expect(send).toBe(true)
    expect(attempt.key).toBe('key-5')
    expect(attempt.request).toEqual(request)
  })

  it.each([404, 415, 422, 429])('%i es un rechazo definitivo y deja cambiar el ticket', (status) => {
    const rejected = applyOutcome(sending(), api(status))
    expect(rejected.status).toBe('rejected')
    expect(canEditTicket(rejected)).toBe(true)
    expect(beginSubmit(rejected).send).toBe(false)
  })
})

describe('venta terminada y respuestas fuera de lugar', () => {
  it('con la venta cobrada se puede abrir una venta nueva con otra llave', () => {
    const done = applyOutcome(sending('key-1'), ok201)
    expect(canEditTicket(done)).toBe(true)
    expect(startNewAttempt(done, request, 'key-2').status).toBe('ready')
  })

  it('una respuesta que llega sin haber enviado nada es un error de programa', () => {
    expect(() => applyOutcome(createAttempt(request, 'key-1'), ok201)).toThrow()
    expect(() => applyOutcome(applyOutcome(sending(), ok201), ok201)).toThrow()
  })

  it('un intento sin enviar se puede cambiar libremente', () => {
    expect(canEditTicket(createAttempt(request, 'key-1'))).toBe(true)
  })

  it('mientras se envía, el ticket no se puede cambiar', () => {
    expect(canEditTicket(sending())).toBe(false)
  })
})
