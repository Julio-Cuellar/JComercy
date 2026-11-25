import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { ApiError, NetworkError } from '../api/http'
import { createSale } from '../api/sales'
import type { CreateSaleRequest, PaymentMethod, Sale } from '../api/types'
import type { CompanySession } from '../auth/session'
import type { AppRoute } from '../app/routes'
import { applyOutcome, beginSubmit, canEditTicket, createAttempt, startNewAttempt, type Attempt } from '../ventas/attempt'
import {
  addItem,
  clearTicket,
  checkout,
  lineTotalOf,
  removeLine,
  setQuantity,
  stockWarnings,
  ticketTotalOf,
  type Ticket,
  type TicketPayment,
} from '../ventas/ticket'
import { branchLabel, chooseWarehouse, isStale, loadCatalog, type Catalog, type CatalogItem } from '../ventas/catalog'
import { centsFromAmount, formatMoney, parseMoney } from '../ventas/money'
import './pos.css'

type Props = {
  session: CompanySession
  runCompany: <T>(request: (session: CompanySession) => Promise<T>) => Promise<T>
  branchId: string
  canReadStock: boolean
  onNavigate: (route: AppRoute) => void
}

type PaymentInput = {
  id: number
  method: PaymentMethod
  amount: string
  reference: string
}

type PosDraft = { id: string; number: number; ticket: Ticket; payments: PaymentInput[] }

function loadPosDrafts(key: string): PosDraft[] {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? '[]') as PosDraft[]
    return Array.isArray(value) ? value.filter((draft) => typeof draft.id === 'string' && Number.isFinite(draft.number) && Array.isArray(draft.ticket?.lines) && Array.isArray(draft.payments)) : []
  } catch { return [] }
}

const methodLabel: Record<PaymentMethod, string> = {
  CASH: 'Efectivo',
  CARD: 'Tarjeta',
  TRANSFER: 'Transferencia',
}

function parsePayments(inputs: PaymentInput[]): TicketPayment[] {
  return inputs.map((input) => {
    let amountCents = 0
    try {
      amountCents = parseMoney(input.amount)
    } catch {
      /* checkout reporta el importe que falta o no es válido */
    }
    return {
      method: input.method,
      amountCents,
      ...(input.reference.trim() ? { reference: input.reference } : {}),
    }
  })
}

function outcomeMessage<R>(attempt: Attempt<R, Sale>): string {
  switch (attempt.status) {
    case 'pending-confirmation':
      return 'La venta quedó por confirmar. Revisa la respuesta antes de iniciar otra venta.'
    case 'unknown':
      return 'El cobro quedó por confirmar. No recibimos la confirmación y la venta puede haberse cobrado; ' +
        'reintenta para consultar el mismo intento.'
    case 'session-expired':
      return attempt.mayHaveCharged
        ? 'La sesión venció mientras confirmábamos la venta. Reintenta con el mismo ticket.'
        : 'La sesión venció. Entra de nuevo y vuelve a enviar el mismo ticket.'
    case 'no-stock':
      return 'No hay suficiente existencia en este almacén. Ajusta el ticket o revisa el inventario.'
    case 'nothing-saved':
      return 'No se guardó la venta porque el inventario no está disponible. Revisa la conexión e inténtalo con una venta nueva.'
    case 'rejected':
      return attempt.error?.status === 403
        ? 'No tienes permiso para cobrar en esta sucursal. Pide acceso a quien administra la cuenta.'
        : 'No pudimos guardar la venta. Revisa los datos del ticket y el pago.'
    default:
      return 'No pudimos completar el cobro. Revisa los datos e inténtalo de nuevo.'
  }
}

function paymentError(error: unknown) {
  if (error instanceof ApiError)
    return {
      kind: 'api-error' as const,
      status: error.status,
      ...(error.code ? { code: error.code } : {}),
    }
  if (error instanceof NetworkError || error instanceof TypeError) return { kind: 'network-error' as const }
  return { kind: 'network-error' as const }
}

export function PointOfSaleView({ session, runCompany, branchId, canReadStock, onNavigate }: Props) {
  const draftKey = `pos-drafts:${session.accountId}:${session.companyId}:${branchId}`
  const [drafts, setDrafts] = useState<PosDraft[]>(() => loadPosDrafts(draftKey))
  const [activeDraftId, setActiveDraftId] = useState(() => loadPosDrafts(draftKey)[0]?.id ?? 'ticket-1')
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [query, setQuery] = useState('')
  const [ticket, setTicket] = useState<Ticket>(() => loadPosDrafts(draftKey)[0]?.ticket ?? clearTicket())
  const [payments, setPayments] = useState<PaymentInput[]>(() => loadPosDrafts(draftKey)[0]?.payments ?? [{ id: 1, method: 'CASH', amount: '', reference: '' }])
  const [nextPaymentId, setNextPaymentId] = useState(2)
  const [selectedWarehouseId, setSelectedWarehouseId] = useState('')
  const [attempt, setAttempt] = useState<Attempt<CreateSaleRequest, Sale> | null>(null)
  const attemptRef = useRef<Attempt<CreateSaleRequest, Sale> | null>(null)
  const nextKeyRef = useRef('')
  const [checkoutProblems, setCheckoutProblems] = useState<string[]>([])
  const [sending, setSending] = useState(false)
  const previousDraftKey = useRef(draftKey)

  useEffect(() => {
    if (previousDraftKey.current === draftKey) return
    previousDraftKey.current = draftKey
    const loaded = loadPosDrafts(draftKey)
    setDrafts(loaded)
    setActiveDraftId(loaded[0]?.id ?? 'ticket-1')
    setTicket(loaded[0]?.ticket ?? clearTicket())
    setPayments(loaded[0]?.payments ?? [{ id: 1, method: 'CASH', amount: '', reference: '' }])
    attemptRef.current = null
    setAttempt(null)
  }, [draftKey])

  useEffect(() => {
    const current: PosDraft = { id: activeDraftId, number: Number(activeDraftId.replace(/\D/g, '')) || 1, ticket, payments }
    const snapshot = [...drafts.filter((draft) => draft.id !== activeDraftId), current]
    localStorage.setItem(draftKey, JSON.stringify(snapshot))
  }, [draftKey, drafts, activeDraftId, ticket, payments])

  const fetchCatalog = useCallback(async () => {
    if (!branchId) {
      setCatalog(null)
      setLoading(false)
      return
    }
    try {
      const result = await runCompany((current) =>
        loadCatalog(window.fetch.bind(window), {
          companyId: current.companyId,
          branchId,
          token: current.companyToken,
        })
      )
      setCatalog(result)
      setLoadError(false)
      const active = result.warehouses.filter((warehouse) => warehouse.status === 'ACTIVE')
      setSelectedWarehouseId((current) => chooseWarehouse(result.warehouses, current) ?? (active.length === 1 ? active[0].id : current))
    } catch {
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }, [runCompany, branchId])

  const fetchCatalogRef = useRef(fetchCatalog)
  useEffect(() => {
    fetchCatalogRef.current = fetchCatalog
  }, [fetchCatalog])
  useEffect(() => {
    void fetchCatalogRef.current()
  }, [session.companyId, branchId])
  useEffect(() => {
    const refreshIfStale = () => {
      if (document.visibilityState === 'visible' && catalog && isStale(catalog.fetchedAt, Date.now())) void fetchCatalogRef.current()
    }
    const timer = window.setInterval(refreshIfStale, 15_000)
    window.addEventListener('focus', refreshIfStale)
    document.addEventListener('visibilitychange', refreshIfStale)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refreshIfStale)
      document.removeEventListener('visibilitychange', refreshIfStale)
    }
  }, [catalog])

  const activeWarehouses = useMemo(() => catalog?.warehouses.filter((warehouse) => warehouse.status === 'ACTIVE') ?? [], [catalog])
  const warehouseId = chooseWarehouse(catalog?.warehouses ?? [], selectedWarehouseId)
  const warehouse = activeWarehouses.find((item) => item.id === warehouseId)
  const selectedBranchLabel = warehouse ? branchLabel(catalog?.warehouses ?? [], branchId) : ''
  const totalCents = ticketTotalOf(ticket)
  const parsedPaymentLines = useMemo(() => parsePayments(payments), [payments])
  const checkoutResult = warehouseId ? checkout(ticket, warehouseId, parsedPaymentLines) : null
  const warnings = catalog && warehouseId ? stockWarnings(ticket, catalog.items, warehouseId) : []
  const editAllowed = attempt === null || canEditTicket(attempt)
  const searchTerm = query.trim().toLocaleLowerCase('es')
  const visibleItems = (catalog?.items ?? []).filter(
    (item) => !searchTerm || item.name.toLocaleLowerCase('es').includes(searchTerm) || item.sku.toLocaleLowerCase('es').includes(searchTerm)
  )

  function updateAttempt(next: Attempt<CreateSaleRequest, Sale> | null) {
    attemptRef.current = next
    setAttempt(next)
  }

  async function sendAttempt(current: Attempt<CreateSaleRequest, Sale>) {
    const begun = beginSubmit(current)
    if (!begun.send) return
    updateAttempt(begun.attempt)
    setSending(true)
    setCheckoutProblems([])
    try {
      const result = await runCompany(async (active) => {
        const response = await createSale(
          window.fetch.bind(window),
          active.companyId,
          branchId,
          active.companyToken,
          begun.attempt.key,
          begun.attempt.request
        )
        return response
      })
      const outcome = applyOutcome(begun.attempt, {
          kind: 'ok',
          status: result.status as 200 | 201,
          sale: result.sale,
        })
      updateAttempt(outcome)
      if (outcome.status === 'completed') {
        setTicket(clearTicket())
        setPayments([{ id: nextPaymentId, method: 'CASH', amount: '', reference: '' }])
      }
    } catch (error) {
      updateAttempt(applyOutcome(begun.attempt, paymentError(error)))
    } finally {
      setSending(false)
    }
  }

  async function beginCheckout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending || !editAllowed || !warehouseId) return
    const result = checkout(ticket, warehouseId, parsedPaymentLines)
    if (!result.ok) {
      setCheckoutProblems([...result.problems])
      return
    }
    let next: Attempt<CreateSaleRequest, Sale>
    try {
      const previous = attemptRef.current
      if (previous) next = startNewAttempt(previous, result.request, crypto.randomUUID())
      else next = createAttempt(result.request, nextKeyRef.current || crypto.randomUUID())
    } catch (error) {
      setCheckoutProblems([error instanceof Error ? error.message : 'No pudimos preparar la venta.'])
      return
    }
    nextKeyRef.current = ''
    await sendAttempt(next)
  }

  async function retryAttempt() {
    const current = attemptRef.current
    if (current && !sending) await sendAttempt(current)
  }

  function newSale() {
    const previous = attemptRef.current
    if (previous) {
      const emptyRequest: CreateSaleRequest = {
        warehouseId: selectedWarehouseId,
        lines: [],
        payments: [],
      }
      try {
        nextKeyRef.current = startNewAttempt(previous, emptyRequest, crypto.randomUUID()).key
      } catch {
        nextKeyRef.current = crypto.randomUUID()
      }
    }
    setTicket(clearTicket())
    setPayments([{ id: nextPaymentId, method: 'CASH', amount: '', reference: '' }])
    setNextPaymentId((id) => id + 1)
    setQuery('')
    setCheckoutProblems([])
    updateAttempt(null)
  }

  function openAnotherTicket() {
    if (attempt && attempt.status !== 'completed') return
    const current = { id: activeDraftId, number: Number(activeDraftId.replace(/\D/g, '')) || 1, ticket, payments }
    const number = Math.max(0, ...drafts.map((draft) => draft.number), current.number) + 1
    const next: PosDraft = { id: `ticket-${number}`, number, ticket: clearTicket(), payments: [{ id: nextPaymentId, method: 'CASH', amount: '', reference: '' }] }
    setDrafts([...drafts.filter((draft) => draft.id !== current.id), current, next])
    setActiveDraftId(next.id)
    setTicket(next.ticket)
    setPayments(next.payments)
    setNextPaymentId((id) => id + 1)
    setQuery('')
    setCheckoutProblems([])
    updateAttempt(null)
  }

  function switchTicket(targetId: string) {
    if (targetId === activeDraftId || (attempt && attempt.status !== 'completed')) return
    const current = { id: activeDraftId, number: Number(activeDraftId.replace(/\D/g, '')) || 1, ticket, payments }
    const saved = drafts.find((draft) => draft.id === targetId)
    if (!saved) return
    setDrafts([...drafts.filter((draft) => draft.id !== current.id), current])
    setActiveDraftId(saved.id)
    setTicket(saved.ticket)
    setPayments(saved.payments)
    setQuery('')
    setCheckoutProblems([])
    updateAttempt(null)
  }

  function addCatalogItem(item: CatalogItem) {
    if (!editAllowed) return
    try {
      setTicket((current) => addItem(current, item))
      setCheckoutProblems([])
    } catch (error) {
      setCheckoutProblems([error instanceof Error ? error.message : 'No pudimos agregar el producto.'])
    }
  }

  function changeQuantity(productId: string, value: string) {
    try {
      setTicket((current) => setQuantity(current, productId, value))
      setCheckoutProblems([])
    } catch (error) {
      setCheckoutProblems([error instanceof Error ? error.message : 'Escribe una cantidad válida.'])
    }
  }

  function addPayment() {
    if (!editAllowed) return
    setPayments((current) => [...current, { id: nextPaymentId, method: 'CARD', amount: '', reference: '' }])
    setNextPaymentId((id) => id + 1)
  }

  const checkoutButtonLabel = checkoutResult?.ok ? `Cobrar ${formatMoney(checkoutResult.totalCents)}` : 'Cobrar venta'
  const saleDone = attempt?.status === 'completed' && attempt.sale
  const needsRetry = attempt?.status === 'unknown' || attempt?.status === 'pending-confirmation' || attempt?.status === 'session-expired'

  return (
    <section aria-labelledby="pos-title" className="pos-view">
      <header className="pos-header">
        <div>
          <p className="eyebrow">{selectedBranchLabel ? `${selectedBranchLabel} · Mostrador` : 'Mostrador'}</p>
          <h1 id="pos-title">Punto de venta</h1>
        </div>
        {activeWarehouses.length > 1 && (
          <label className="pos-warehouse">
            <span>Almacén</span>
            <select disabled={!editAllowed} onChange={(event) => setSelectedWarehouseId(event.target.value)} value={warehouseId ?? ''}>
              <option value="">Elige un almacén</option>
              {activeWarehouses.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </header>

      {!branchId && (
        <div className="pos-empty">
          <h2>Tu acceso no tiene una sucursal asignada.</h2>
          <p>Pide acceso a quien administra la cuenta para poder cobrar en una sucursal.</p>
        </div>
      )}
      {branchId && !loading && !loadError && activeWarehouses.length === 0 && (
        <div className="pos-empty">
          <h2>Esta sucursal no tiene almacén activo todavía.</h2>
          <p>Activa un almacén para poder cobrar y descontar las existencias.</p>
          <button className="button button-primary" onClick={() => onNavigate('almacenes')} type="button">
            Ir a Almacenes
          </button>
        </div>
      )}
      {loading && (
        <p className="pos-state" role="status">
          Cargando productos para vender…
        </p>
      )}
      {loadError && (
        <div className="pos-error" role="alert">
          <p>No pudimos cargar el punto de venta. Revisa tu conexión e inténtalo de nuevo.</p>
          <button
            className="text-button"
            onClick={() => {
              setLoading(true)
              void fetchCatalog()
            }}
            type="button"
          >
            Reintentar
          </button>
        </div>
      )}

      {catalog && activeWarehouses.length > 0 && (
        <div className="pos-layout">
          <section aria-label="Catálogo para vender" className="pos-catalog">
            <label className="pos-search">
              <span>Buscar producto</span>
              <input onChange={(event) => setQuery(event.target.value)} placeholder="Nombre o código" value={query} />
            </label>
            {!canReadStock && (
              <p className="pos-note">No tienes permiso para consultar las existencias. Las advertencias de stock no están disponibles.</p>
            )}
            {catalog.availabilityOk === false && canReadStock && (
              <p className="pos-note" role="status">
                No pudimos cargar algunas existencias. Actualiza el catálogo antes de continuar.
              </p>
            )}
            {visibleItems.length === 0 && <p className="pos-state">No encontramos productos con esa búsqueda.</p>}
            <div className="pos-product-list">
              {visibleItems.map((item) => (
                <ProductButton disabled={!editAllowed} item={item} key={item.productId} onAdd={() => addCatalogItem(item)} />
              ))}
            </div>
          </section>

          {saleDone ? (
            <section aria-labelledby="sale-complete-title" className="pos-sale-complete">
              <p className="eyebrow">Venta lista</p>
              <h2 id="sale-complete-title">Listo, venta cobrada</h2>
              <code className="pos-folio">{saleDone.folio}</code>
              <dl>
                <div>
                  <dt>Total</dt>
                  <dd>{formatMoney(centsFromAmount(saleDone.total))}</dd>
                </div>
                <div>
                  <dt>Recibido</dt>
                  <dd>{formatMoney(centsFromAmount(saleDone.received))}</dd>
                </div>
                <div>
                  <dt>Cambio</dt>
                  <dd>{formatMoney(centsFromAmount(saleDone.change))}</dd>
                </div>
              </dl>
              {attempt?.repeated && <p role="status">Esta venta ya se había registrado; no se duplicó.</p>}
              <button className="button button-primary" onClick={newSale} type="button">
                Nueva venta
              </button>
            </section>
          ) : (
            <section aria-label="Ticket de venta" className={`pos-ticket ${!editAllowed ? 'is-locked' : ''}`}>
              <div className="pos-ticket-top">
                <div>
                  <p className="eyebrow">Ticket</p>
                  <h2>
                    {ticket.lines.length ? `${ticket.lines.length} ${ticket.lines.length === 1 ? 'producto' : 'productos'}` : 'Venta nueva'}
                  </h2>
                </div>
                <strong className="pos-total">{formatMoney(totalCents)}</strong>
              </div>
              <nav aria-label="Tickets abiertos" className="pos-ticket-tabs">
                {[...drafts.filter((draft) => draft.id !== activeDraftId), { id: activeDraftId, number: Number(activeDraftId.replace(/\D/g, '')) || 1, ticket, payments }].sort((a, b) => a.number - b.number).map((draft) => <button aria-pressed={draft.id === activeDraftId} disabled={Boolean(attempt && attempt.status !== 'completed')} key={draft.id} onClick={() => switchTicket(draft.id)} type="button">Ticket {draft.number}{draft.ticket.lines.length ? ` · ${draft.ticket.lines.length}` : ''}</button>)}
                <button className="pos-new-ticket" disabled={Boolean(attempt && attempt.status !== 'completed')} onClick={openAnotherTicket} type="button">Abrir otro ticket</button>
              </nav>
              {attempt && !editAllowed && (
                <div className="pos-warning" role="status">
                  {outcomeMessage(attempt)}
                </div>
              )}
              {attempt && needsRetry && (
                <button className="button button-secondary pos-retry" disabled={sending} onClick={() => void retryAttempt()} type="button">
                  {sending ? 'Revisando venta…' : 'Reintentar confirmación'}
                </button>
              )}
              {attempt && ['no-stock', 'nothing-saved', 'rejected', 'session-expired'].includes(attempt.status) && (
                <div className={attempt.mayHaveCharged ? 'pos-warning' : 'pos-error'} role={attempt.mayHaveCharged ? 'status' : 'alert'}>
                  {outcomeMessage(attempt)}
                  {attempt.status === 'session-expired' && (
                    <button className="text-button" onClick={() => void retryAttempt()} type="button">
                      Volver a enviar
                    </button>
                  )}
                </div>
              )}
              {ticket.lines.length === 0 ? (
                <p className="pos-ticket-empty">Toca un producto del catálogo para agregarlo al ticket.</p>
              ) : (
                <ul className="pos-ticket-lines">
                  {ticket.lines.map((line) => (
                    <li key={line.productId}>
                      <div className="pos-line-heading">
                        <strong>{line.name}</strong>
                        <span>{formatMoney(lineTotalOf(line))}</span>
                      </div>
                      <div className="pos-line-controls">
                        <label>
                          <span className="visually-hidden">Cantidad de {line.name}</span>
                          <input
                            aria-label={`Cantidad de ${line.name}`}
                            disabled={!editAllowed}
                            inputMode="decimal"
                            onChange={(event) => changeQuantity(line.productId, event.target.value)}
                            value={line.quantity}
                          />
                        </label>
                        <span>× {formatMoney(line.unitPriceCents)}</span>
                        <button
                          aria-label={`Quitar ${line.name}`}
                          className="text-button"
                          disabled={!editAllowed}
                          onClick={() => setTicket((current) => removeLine(current, line.productId))}
                          type="button"
                        >
                          Quitar
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              {warnings.length > 0 && (
                <ul className="pos-stock-warnings" aria-label="Avisos de existencia">
                  {warnings.map((warning) => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
              )}
              {ticket.lines.length > 0 && !attempt?.mayHaveCharged && (
                <form className="pos-payment" onSubmit={(event) => void beginCheckout(event)}>
                  <h3>Cómo paga</h3>
                  {payments.map((payment, index) => (
                    <fieldset className="pos-payment-row" key={payment.id}>
                      <legend>{payments.length > 1 ? `Pago ${index + 1}` : methodLabel[payment.method]}</legend>
                      <label>
                        <span>Forma de pago</span>
                        <select
                          disabled={!editAllowed}
                          onChange={(event) =>
                            setPayments((current) =>
                              current.map((line) =>
                                line.id === payment.id
                                  ? {
                                      ...line,
                                      method: event.target.value as PaymentMethod,
                                    }
                                  : line
                              )
                            )
                          }
                          value={payment.method}
                        >
                          <option value="CASH">Efectivo</option>
                          <option value="CARD">Tarjeta</option>
                          <option value="TRANSFER">Transferencia</option>
                        </select>
                      </label>
                      <label>
                        <span>Importe de {methodLabel[payment.method].toLocaleLowerCase('es')}</span>
                        <span className="pos-money-input">
                          <span aria-hidden="true">$</span>
                          <input
                            aria-label={`Importe de ${methodLabel[payment.method].toLocaleLowerCase('es')}`}
                            disabled={!editAllowed}
                            inputMode="decimal"
                            onChange={(event) =>
                              setPayments((current) =>
                                current.map((line) => (line.id === payment.id ? { ...line, amount: event.target.value } : line))
                              )
                            }
                            placeholder="0.00"
                            value={payment.amount}
                          />
                        </span>
                      </label>
                      {payment.method !== 'CASH' && (
                        <label>
                          <span>Folio o autorización</span>
                          <input
                            aria-label={`Referencia de ${methodLabel[payment.method].toLocaleLowerCase('es')}`}
                            disabled={!editAllowed}
                            onChange={(event) =>
                              setPayments((current) =>
                                current.map((line) => (line.id === payment.id ? { ...line, reference: event.target.value } : line))
                              )
                            }
                            placeholder="Ej. autorización 4821"
                            value={payment.reference}
                          />
                        </label>
                      )}
                      {payments.length > 1 && (
                        <button
                          className="text-button"
                          disabled={!editAllowed}
                          onClick={() => setPayments((current) => current.filter((line) => line.id !== payment.id))}
                          type="button"
                        >
                          Quitar este pago
                        </button>
                      )}
                    </fieldset>
                  ))}
                  {editAllowed && (
                    <button className="text-button pos-add-payment" onClick={addPayment} type="button">
                      Agregar otro pago
                    </button>
                  )}
                  {checkoutProblems.map((problem) => (
                    <p className="pos-error" key={problem} role="alert">
                      {problem}
                    </p>
                  ))}
                  {checkoutResult?.ok && checkoutResult.changeCents > 0 && (
                    <p className="pos-change-preview">
                      Cambio: <strong>{formatMoney(checkoutResult.changeCents)}</strong>
                    </p>
                  )}
                  <button className="button button-primary pos-charge" disabled={!editAllowed || sending || !warehouseId} type="submit">
                    {sending ? 'Cobrando…' : checkoutButtonLabel}
                  </button>
                </form>
              )}
            </section>
          )}
        </div>
      )}
    </section>
  )
}

function ProductButton({ item, disabled, onAdd }: { item: CatalogItem; disabled: boolean; onAdd: () => void }) {
  const sellable = item.status === 'sellable'
  return (
    <article className={`pos-product ${sellable ? '' : 'is-unavailable'}`}>
      <div>
        <h2>{item.name}</h2>
        <code>{item.sku}</code>
        {sellable && item.unitPriceCents !== null ? <strong>{formatMoney(item.unitPriceCents)}</strong> : <p>{item.reason}</p>}
      </div>
      <button
        aria-label={sellable ? `Agregar ${item.name}` : `${item.name} no disponible`}
        className="button button-secondary"
        disabled={!sellable || disabled}
        onClick={onAdd}
        type="button"
      >
        {sellable ? 'Agregar' : 'No disponible'}
      </button>
    </article>
  )
}
