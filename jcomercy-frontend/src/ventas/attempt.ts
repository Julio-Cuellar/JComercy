type AttemptStatus =
  | 'ready'
  | 'sending'
  | 'completed'
  | 'pending-confirmation'
  | 'unknown'
  | 'nothing-saved'
  | 'no-stock'
  | 'rejected'
  | 'session-expired'

export type Attempt<R, S> = Readonly<{
  key: string
  request: R
  status: AttemptStatus
  sale?: S
  error?: Readonly<{ status?: number; code?: string }>
  repeated?: boolean
  /** Keeps the ticket locked when the server may already have recorded this charge. */
  mayHaveCharged: boolean
}>

type Outcome<S> =
  | { readonly kind: 'ok'; readonly status: 200 | 201; readonly sale: S }
  | { readonly kind: 'api-error'; readonly status: number; readonly code?: string }
  | { readonly kind: 'network-error' }

function copyAndFreeze<T>(value: T): T {
  if (Array.isArray(value)) {
    const copy = value.map((item: unknown) => copyAndFreeze(item))
    return Object.freeze(copy) as T
  }
  if (value !== null && typeof value === 'object') {
    const copy: Record<PropertyKey, unknown> = {}
    for (const key of Reflect.ownKeys(value)) {
      copy[key] = copyAndFreeze((value as Record<PropertyKey, unknown>)[key])
    }
    return Object.freeze(copy) as T
  }
  return value
}

function immutableAttempt<R, S>(attempt: Attempt<R, S>): Attempt<R, S> {
  return Object.freeze(attempt)
}

export function createAttempt<R, S = never>(request: R, key: string): Attempt<R, S> {
  if (typeof key !== 'string' || key.trim() === '') throw new Error('La llave del intento es obligatoria.')
  return immutableAttempt<R, S>({
    key,
    request: copyAndFreeze(request),
    status: 'ready',
    mayHaveCharged: false,
  })
}

export function beginSubmit<R, S>(attempt: Attempt<R, S>): { attempt: Attempt<R, S>; send: boolean } {
  const canSend =
    attempt.status === 'ready' ||
    attempt.status === 'pending-confirmation' ||
    attempt.status === 'unknown' ||
    attempt.status === 'session-expired'
  if (!canSend) return { attempt: immutableAttempt<R, S>({ ...attempt }), send: false }
  return { attempt: immutableAttempt<R, S>({ ...attempt, status: 'sending' }), send: true }
}

export function applyOutcome<R, S>(attempt: Attempt<R, S>, outcome: Outcome<S>): Attempt<R, S> {
  if (attempt.status !== 'sending') throw new Error('No hay un cobro enviado que pueda recibir respuesta.')

  if (outcome.kind === 'network-error') {
    return immutableAttempt<R, S>({ ...attempt, status: 'unknown', mayHaveCharged: true, sale: undefined, error: undefined, repeated: undefined })
  }

  if (outcome.kind === 'ok') {
    return immutableAttempt<R, S>({
      ...attempt,
      status: 'completed',
      sale: copyAndFreeze(outcome.sale),
      repeated: outcome.status === 200,
      mayHaveCharged: false,
      error: undefined,
    })
  }

  const error = Object.freeze(outcome.code === undefined
    ? { status: outcome.status }
    : { status: outcome.status, code: outcome.code })

  if (outcome.status === 401) {
    return immutableAttempt<R, S>({ ...attempt, status: 'session-expired', error, sale: undefined, repeated: undefined })
  }
  if (outcome.status === 503 && outcome.code === 'SALE_CONFIRMATION_PENDING') {
    return immutableAttempt<R, S>({ ...attempt, status: 'pending-confirmation', mayHaveCharged: true, error, sale: undefined, repeated: undefined })
  }
  if (outcome.status === 503 && outcome.code === 'INVENTORY_UNAVAILABLE') {
    return immutableAttempt<R, S>({ ...attempt, status: 'nothing-saved', mayHaveCharged: false, error, sale: undefined, repeated: undefined })
  }
  if (outcome.status === 409) {
    return immutableAttempt<R, S>({ ...attempt, status: 'no-stock', mayHaveCharged: false, error, sale: undefined, repeated: undefined })
  }
  if (outcome.status === 400 || outcome.status === 403) {
    return immutableAttempt<R, S>({ ...attempt, status: 'rejected', mayHaveCharged: false, error, sale: undefined, repeated: undefined })
  }

  if (outcome.status >= 500) {
    // Un 5xx sin código conocido puede llegar después de guardar la venta, o venir del proxy: se trata como un error de red.
    return immutableAttempt<R, S>({ ...attempt, status: 'unknown', mayHaveCharged: true, error, sale: undefined, repeated: undefined })
  }

  return immutableAttempt<R, S>({ ...attempt, status: 'rejected', error, sale: undefined, repeated: undefined })
}

export function canEditTicket<R, S>(attempt: Attempt<R, S>): boolean {
  return attempt.status !== 'sending' && !attempt.mayHaveCharged
}

export function startNewAttempt<R, S>(previous: Attempt<unknown, S>, request: R, key: string): Attempt<R, S> {
  if (!canEditTicket(previous)) throw new Error('No se puede cambiar el ticket mientras el cobro siga abierto.')
  if (key === previous.key) throw new Error('Un intento nuevo necesita una llave diferente.')
  return createAttempt<R, S>(request, key)
}
