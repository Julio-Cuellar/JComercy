import { useCallback, useEffect, useId, useState, type FormEvent } from 'react'
import { ApiError } from '../api/http'
import { cancelSale, getSale, listSales } from '../api/sales'
import type { Sale, SaleStatus } from '../api/types'
import type { CompanySession } from '../auth/session'
import { centsFromAmount, formatMoney } from '../ventas/money'
import './sales.css'

type SalesViewProps = {
  session: CompanySession
  runCompany: <T>(request: (session: CompanySession) => Promise<T>) => Promise<T>
  branchId: string
  canCancel: boolean
}

function statusLabel(status: SaleStatus): string {
  return {
    COMPLETED: 'Completada',
    CANCELLED: 'Cancelada',
    PENDING: 'Pendiente',
    CONFIRMING: 'Confirmando',
  }[status]
}
function methodLabel(method: string): string {
  return { CASH: 'Efectivo', CARD: 'Tarjeta', TRANSFER: 'Transferencia' }[method] ?? method
}
function dateLabel(value: string): string {
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}
function saleMoney(amount: number): string {
  return formatMoney(centsFromAmount(amount))
}
function loadError(error: unknown): string {
  if (error instanceof ApiError && error.status === 403)
    return 'No tienes permiso para consultar estas ventas. Pide acceso a quien administra la cuenta.'
  return 'No pudimos cargar las ventas. Revisa tu conexión e inténtalo de nuevo.'
}

export function SalesView({ session, runCompany, branchId, canCancel }: SalesViewProps) {
  const reasonId = useId()
  const [sales, setSales] = useState<Sale[]>([])
  const [selected, setSelected] = useState<Sale | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadErrorMessage, setLoadErrorMessage] = useState('')
  const [detailLoading, setDetailLoading] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const fetchSales = useCallback(async () => {
    if (!branchId) return [] as Sale[]
    return runCompany(
      async (current) => (await listSales(window.fetch.bind(window), current.companyId, branchId, current.companyToken)).data
    )
  }, [runCompany, branchId])

  const sortedSales = (rows: Sale[]) => [...rows].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
  const refresh = useCallback(async () => {
    setLoading(true)
    setLoadErrorMessage('')
    try {
      setSales(sortedSales(await fetchSales()))
    } catch (error) {
      setLoadErrorMessage(loadError(error))
    } finally {
      setLoading(false)
    }
  }, [fetchSales])

  useEffect(() => {
    let active = true
    fetchSales()
      .then((rows) => {
        if (active) setSales(sortedSales(rows))
      })
      .catch((error: unknown) => {
        if (active) setLoadErrorMessage(loadError(error))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [fetchSales, session.companyId])

  async function openSale(sale: Sale) {
    setFeedback('')
    setErrorMessage('')
    setSelected(sale)
    if (sale.status === 'PENDING' || sale.status === 'CONFIRMING') return
    setDetailLoading(true)
    try {
      const detail = await runCompany(
        async (current) => (await getSale(window.fetch.bind(window), current.companyId, branchId, sale.saleId, current.companyToken)).data
      )
      setSelected(detail)
    } catch {
      setErrorMessage('No pudimos actualizar el detalle de la venta. Inténtalo de nuevo.')
    } finally {
      setDetailLoading(false)
    }
  }

  async function updateSale() {
    if (!selected) return
    await openSale(selected)
    await refresh()
  }

  async function submitCancellation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selected || saving || !reason.trim()) return
    setSaving(true)
    setErrorMessage('')
    setFeedback('')
    try {
      const result = await runCompany(async (current) =>
        cancelSale(window.fetch.bind(window), current.companyId, branchId, selected.saleId, current.companyToken, { reason: reason.trim() })
      )
      setSelected(result.data)
      setSales((current) => current.map((sale) => (sale.saleId === result.data.saleId ? result.data : sale)))
      setCancelOpen(false)
      setReason('')
      setFeedback('Venta cancelada. La mercancía volvió al inventario.')
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError && error.status === 403
          ? 'No tienes permiso para cancelar esta venta. Pide acceso a quien administra la cuenta.'
          : 'No pudimos cancelar la venta. Revisa su estado e inténtalo de nuevo.'
      )
    } finally {
      setSaving(false)
    }
  }

  if (loading)
    return (
      <section className="sales-view">
        <h1>Ventas</h1>
        <p role="status">Cargando ventas…</p>
      </section>
    )
  if (loadErrorMessage)
    return (
      <section className="sales-view">
        <h1>Ventas</h1>
        <div className="sales-error" role="alert">
          <p>{loadErrorMessage}</p>
          <button className="button button-secondary" onClick={() => void refresh()} type="button">
            Actualizar ventas
          </button>
        </div>
      </section>
    )
  if (selected)
    return (
      <section className="sales-view" aria-labelledby="sale-title">
        <button
          className="button button-ghost sales-back"
          onClick={() => {
            setSelected(null)
            setCancelOpen(false)
            setFeedback('')
            setErrorMessage('')
          }}
          type="button"
        >
          ‹ Volver a ventas
        </button>
        <header className="sales-heading">
          <p className="eyebrow">{selected.folio}</p>
          <h1 id="sale-title">Detalle de venta</h1>
          <Status status={selected.status} />
        </header>
        {(feedback || errorMessage) && (
          <p className={errorMessage ? 'sales-error' : 'sales-feedback'} role={errorMessage ? 'alert' : 'status'}>
            {errorMessage || feedback}
          </p>
        )}
        {detailLoading && <p role="status">Actualizando venta…</p>}
        {selected.status === 'PENDING' || selected.status === 'CONFIRMING' ? (
          <div className="sales-confirming">
            <p>Esta venta sigue confirmándose. Actualiza para conocer su estado.</p>
            <button className="button button-secondary" onClick={() => void updateSale()} type="button">
              Actualizar
            </button>
          </div>
        ) : (
          <>
            <dl className="sale-meta">
              <div>
                <dt>Fecha</dt>
                <dd>{dateLabel(selected.createdAt)}</dd>
              </div>
              <div>
                <dt>Atendió</dt>
                <dd>{selected.actorUserId === session.accountId ? 'Tú' : 'Personal de la empresa'}</dd>
              </div>
            </dl>
            <div className="sale-ticket">
              <h2>Productos</h2>
              <ul>
                {selected.lines.map((line) => (
                  <li key={line.lineNumber}>
                    <div>
                      <strong>{line.name}</strong>
                      <span>
                        {line.quantity} × {saleMoney(line.unitPrice)}
                      </span>
                    </div>
                    <strong>{saleMoney(line.lineTotal)}</strong>
                  </li>
                ))}
              </ul>
              <h2>Forma de pago</h2>
              <ul className="sale-payments">
                {selected.payments.map((payment, index) => (
                  <li key={`${payment.method}-${index}`}>
                    <span>
                      {methodLabel(payment.method)}
                      {payment.reference ? ` · ${payment.reference}` : ''}
                    </span>
                    <strong>{saleMoney(payment.amount)}</strong>
                  </li>
                ))}
              </ul>
              <dl className="sale-totals">
                <div>
                  <dt>Total</dt>
                  <dd>{saleMoney(selected.total)}</dd>
                </div>
                <div>
                  <dt>Recibido</dt>
                  <dd>{saleMoney(selected.received)}</dd>
                </div>
                <div>
                  <dt>Cambio</dt>
                  <dd>{saleMoney(selected.change)}</dd>
                </div>
              </dl>
            </div>
            {selected.status === 'CANCELLED' && (
              <section className="sale-cancellation">
                <h2>Cancelación</h2>
                <p>{selected.cancelledAt ? dateLabel(selected.cancelledAt) : 'Fecha no disponible'}</p>
                <p>Motivo: {selected.cancelReason || 'Sin motivo registrado'}</p>
              </section>
            )}
            {canCancel && selected.status === 'COMPLETED' && !cancelOpen && (
              <button className="button button-secondary" onClick={() => setCancelOpen(true)} type="button">
                Cancelar venta
              </button>
            )}
            {cancelOpen && (
              <form className="cancel-form" onSubmit={(event) => void submitCancellation(event)}>
                <h2>Cancelar venta</h2>
                <p>La mercancía de esta venta volverá al inventario.</p>
                <label htmlFor={reasonId}>Motivo de cancelación</label>
                <textarea id={reasonId} onChange={(event) => setReason(event.target.value)} required value={reason} />
                <div>
                  <button className="button button-secondary" disabled={saving} onClick={() => setCancelOpen(false)} type="button">
                    Volver
                  </button>
                  <button className="button button-primary" disabled={saving || !reason.trim()} type="submit">
                    {saving ? 'Cancelando venta…' : 'Confirmar cancelación'}
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </section>
    )
  return (
    <section className="sales-view" aria-labelledby="sales-title">
      <header className="sales-heading">
        <p className="eyebrow">Tu operación</p>
        <h1 id="sales-title">Ventas</h1>
        <p>Consulta lo vendido en esta sucursal.</p>
      </header>
      {!branchId ? (
        <p className="sales-empty">No tienes una sucursal activa asignada.</p>
      ) : sales.length === 0 ? (
        <div className="sales-empty">
          <h2>Aún no hay ventas</h2>
          <p>Cuando cobres una venta, aparecerá aquí.</p>
        </div>
      ) : (
        <ul className="sales-list">
          {sales.map((sale) => (
            <li key={sale.saleId}>
              <button className="sale-row" onClick={() => void openSale(sale)} type="button">
                <span>
                  <code>{sale.folio}</code>
                  <small>
                    {dateLabel(sale.createdAt)} · {sale.payments.map((payment) => methodLabel(payment.method)).join(' + ')}
                  </small>
                </span>
                <strong>{saleMoney(sale.total)}</strong>
                <Status status={sale.status} />
                <span aria-hidden="true">›</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
function Status({ status }: { status: SaleStatus }) {
  return <span className={`sale-status sale-status-${status.toLocaleLowerCase()}`}>{statusLabel(status)}</span>
}
