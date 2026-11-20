import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { ApiError } from '../api/http'
import {
  adjustStock,
  getBalances,
  getMovements,
  issueStock,
  listBranchWarehouses,
  listLocations,
  listProducts,
  receiveStock,
} from '../api/inventory'
import type { AdjustStockRequest, InventoryMovement, Product, StockBalance, Warehouse, WarehouseLocation } from '../api/types'
import type { CompanySession } from '../auth/session'
import './inventory.css'

type Props = {
  session: CompanySession
  runCompany: <T>(request: (session: CompanySession) => Promise<T>) => Promise<T>
  branchId: string
  canRead: boolean
  canWrite: boolean
  canAdjust: boolean
}

type Operation = 'receive' | 'issue' | 'adjust'

const operationLabels: Record<Operation, string> = {
  receive: 'Recibir mercancía',
  issue: 'Dar salida',
  adjust: 'Ajustar existencias',
}
const movementLabels: Record<string, string> = {
  RECEIPT: 'Entrada',
  ISSUE: 'Salida',
  ADJUSTMENT_IN: 'Ajuste de entrada',
  ADJUSTMENT_OUT: 'Ajuste de salida',
  TRANSFER_IN: 'Transferencia recibida',
  TRANSFER_OUT: 'Transferencia enviada',
  RETURN: 'Devolución',
  KIT_BREAKDOWN_IN: 'Desarmado recibido',
  KIT_BREAKDOWN_OUT: 'Desarmado enviado',
}

function quantityText(value: number): string {
  return new Intl.NumberFormat('es-MX', { maximumFractionDigits: 4 }).format(value)
}

function localDate(value: string): string {
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function operationError(error: unknown, operation: Operation): string {
  if (error instanceof ApiError && error.status === 403)
    return 'No tienes permiso para guardar este movimiento. Pide acceso a quien administra la cuenta.'
  if (error instanceof ApiError && (error.status === 409 || error.status === 422) && operation === 'issue')
    return 'No hay suficiente existencia para esa salida. Reduce la cantidad o recibe mercancía primero.'
  if (error instanceof ApiError && error.status === 404)
    return 'No encontramos el producto, almacén o ubicación seleccionados. Actualiza la pantalla e inténtalo de nuevo.'
  return 'No pudimos guardar el movimiento. Revisa los datos y tu conexión, e inténtalo de nuevo.'
}

export function InventoryView({ session, runCompany, branchId, canRead, canWrite, canAdjust }: Props) {
  const [products, setProducts] = useState<Product[]>([])
  const [warehouses, setWarehouses] = useState<Warehouse[]>([])
  const [balances, setBalances] = useState<StockBalance[]>([])
  const [movements, setMovements] = useState<InventoryMovement[]>([])
  const [selectedProductId, setSelectedProductId] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [historyError, setHistoryError] = useState(false)
  const [operation, setOperation] = useState<Operation | null>(null)
  const [selectedWarehouseId, setSelectedWarehouseId] = useState('')
  const [locations, setLocations] = useState<WarehouseLocation[]>([])
  const [locationsLoading, setLocationsLoading] = useState(false)
  const [locationsError, setLocationsError] = useState(false)
  const [locationId, setLocationId] = useState('')
  const [productId, setProductId] = useState('')
  const [quantity, setQuantity] = useState('')
  const [reason, setReason] = useState('')
  const [direction, setDirection] = useState<'IN' | 'OUT'>('IN')
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const loadData = useCallback(async () => {
    try {
      const [productRows, warehouseRows, balanceRows] = await Promise.all([
        runCompany(async (current) => (await listProducts(window.fetch.bind(window), current.companyId, current.companyToken)).data),
        branchId
          ? runCompany(async (current) => (await listBranchWarehouses(window.fetch.bind(window), branchId, current.companyToken)).data)
          : Promise.resolve([] as Warehouse[]),
        canRead
          ? runCompany(async (current) => (await getBalances(window.fetch.bind(window), current.companyId, current.companyToken)).data)
          : Promise.resolve([] as StockBalance[]),
      ])
      setProducts(productRows)
      setWarehouses(warehouseRows)
      setBalances(balanceRows)
      if (!selectedProductId && productRows[0]) setSelectedProductId(productRows[0].id)
    } catch {
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }, [runCompany, branchId, canRead, selectedProductId])

  const loadDataRef = useRef(loadData)
  useEffect(() => {
    loadDataRef.current = loadData
  }, [loadData])
  useEffect(() => {
    void loadDataRef.current()
  }, [session.companyId, branchId])

  const loadHistory = useCallback(
    async (selectedId: string) => {
      if (!selectedId) {
        setMovements([])
        return
      }
      try {
        const rows = await runCompany(
          async (current) =>
            (await getMovements(window.fetch.bind(window), current.companyId, current.companyToken, { productId: selectedId })).data
        )
        setMovements(rows)
        setHistoryError(false)
      } catch {
        setHistoryError(true)
      }
    },
    [runCompany]
  )
  const loadHistoryRef = useRef(loadHistory)
  useEffect(() => {
    loadHistoryRef.current = loadHistory
  }, [loadHistory])
  useEffect(() => {
    void loadHistoryRef.current(selectedProductId)
  }, [selectedProductId, session.companyId])

  const productById = useMemo(() => new Map(products.map((product) => [product.id, product])), [products])
  const warehouseById = useMemo(() => new Map(warehouses.map((warehouse) => [warehouse.id, warehouse])), [warehouses])
  const balanceRows = useMemo(() => {
    const totals = new Map<
      string,
      {
        productId: string
        warehouseId: string
        onHand: number
        reserved: number
        available: number
      }
    >()
    for (const balance of balances) {
      const key = `${balance.productId}:${balance.warehouseId}`
      const row = totals.get(key) ?? {
        productId: balance.productId,
        warehouseId: balance.warehouseId,
        onHand: 0,
        reserved: 0,
        available: 0,
      }
      row.onHand += balance.onHand
      row.reserved += balance.reserved
      row.available += balance.available
      totals.set(key, row)
    }
    return [...totals.values()]
  }, [balances])

  async function loadLocations(warehouseId: string) {
    setSelectedWarehouseId(warehouseId)
    setLocations([])
    setLocationId('')
    setLocationsError(false)
    setLocationsLoading(true)
    try {
      const rows = await runCompany(
        async (current) => (await listLocations(window.fetch.bind(window), warehouseId, current.companyToken)).data
      )
      const active = rows.filter((location) => location.status === undefined || location.status === 'ACTIVE')
      setLocations(active)
      setLocationId(active[0]?.id ?? '')
    } catch {
      setLocationsError(true)
    } finally {
      setLocationsLoading(false)
    }
  }

  async function openOperation(next: Operation) {
    setOperation(next)
    setErrorMessage('')
    setFeedback('')
    setProductId(products[0]?.id ?? '')
    setQuantity('')
    setReason('')
    setDirection('IN')
    const activeWarehouses = warehouses.filter((warehouse) => warehouse.status === 'ACTIVE')
    const initialWarehouseId = activeWarehouses[0]?.id ?? ''
    if (initialWarehouseId) await loadLocations(initialWarehouseId)
  }

  async function submitOperation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!operation || saving) return
    const product = productById.get(productId)
    const warehouse = warehouseById.get(selectedWarehouseId)
    const numericQuantity = Number(quantity)
    if (!product || !warehouse || !locationId || !Number.isFinite(numericQuantity) || numericQuantity <= 0) return
    setSaving(true)
    setErrorMessage('')
    setFeedback('')
    const request = {
      warehouseId: selectedWarehouseId,
      locationId,
      productId,
      quantity: numericQuantity,
      unitCode: product.stockUnitCode,
    }
    try {
      await runCompany((current) =>
        operation === 'receive'
          ? receiveStock(window.fetch.bind(window), current.companyId, branchId, current.companyToken, crypto.randomUUID(), request)
          : operation === 'issue'
            ? issueStock(window.fetch.bind(window), current.companyId, branchId, current.companyToken, crypto.randomUUID(), request)
            : adjustStock(window.fetch.bind(window), current.companyId, branchId, current.companyToken, crypto.randomUUID(), {
                ...request,
                reason: reason.trim(),
                direction,
              } satisfies AdjustStockRequest)
      )
      const actionWord =
        operation === 'receive' ? 'entraron' : operation === 'issue' ? 'salieron' : direction === 'IN' ? 'se sumaron' : 'se retiraron'
      setFeedback(
        `Listo, ${actionWord} ${quantity} ${product.stockUnitCode} ` +
        `${operation === 'adjust' ? 'a las existencias de' : operation === 'receive' ? 'a' : 'de'} ${warehouse.name}.`
      )
      setOperation(null)
      await loadData()
      if (selectedProductId) await loadHistory(selectedProductId)
    } catch (error) {
      setErrorMessage(operationError(error, operation))
    } finally {
      setSaving(false)
    }
  }

  return (
    <section aria-labelledby="inventory-title" className="inventory-view">
      <header className="inventory-header">
        <div>
          <p className="eyebrow">Tu operación</p>
          <h1 id="inventory-title">Inventario</h1>
          <p className="inventory-intro">Consulta lo que hay en tus almacenes y registra cada movimiento.</p>
        </div>
      </header>
      {!canWrite && !canAdjust && <span className="status-pill read-only">Solo lectura</span>}
      {feedback && (
        <p className="inventory-feedback" role="status">
          {feedback}
        </p>
      )}
      {errorMessage && (
        <p className="inventory-error" role="alert">
          {errorMessage}
        </p>
      )}
      {!branchId && (
        <p className="inventory-state" role="status">
          Tu acceso no tiene una sucursal asignada para registrar movimientos.
        </p>
      )}
      {branchId && warehouses.length === 0 && !loading && !loadError && (
        <p className="inventory-state">Esta sucursal no tiene almacenes disponibles. Agrega un almacén para empezar.</p>
      )}

      {(canWrite || canAdjust) && branchId && warehouses.some((warehouse) => warehouse.status === 'ACTIVE') && (
        <div className="inventory-actions">
          <button className="button button-primary" onClick={() => void openOperation('receive')} type="button">
            Recibir mercancía
          </button>
          {canWrite && (
            <button className="button button-secondary" onClick={() => void openOperation('issue')} type="button">
              Dar salida
            </button>
          )}
          {canAdjust && (
            <button className="button button-secondary" onClick={() => void openOperation('adjust')} type="button">
              Ajustar existencias
            </button>
          )}
        </div>
      )}

      {operation && (
        <section aria-labelledby="operation-title" className="inventory-form-panel">
          <div className="inventory-form-heading">
            <div>
              <h2 id="operation-title">{operationLabels[operation]}</h2>
              <p>Registra el movimiento en la sucursal activa.</p>
            </div>
            <button aria-label="Cerrar formulario" className="product-close" onClick={() => setOperation(null)} type="button">
              ×
            </button>
          </div>
          <form className="inventory-form" onSubmit={submitOperation}>
            <label>
              <span>Almacén</span>
              <select onChange={(event) => void loadLocations(event.target.value)} required value={selectedWarehouseId}>
                {warehouses
                  .filter((warehouse) => warehouse.status === 'ACTIVE')
                  .map((warehouse) => (
                    <option key={warehouse.id} value={warehouse.id}>
                      {warehouse.name}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              <span>Ubicación</span>
              <select
                disabled={locationsLoading || locationsError || locations.length === 0}
                onChange={(event) => setLocationId(event.target.value)}
                required
                value={locationId}
              >
                <option value="">Elige dónde guardar</option>
                {locations.map((location) => (
                  <option key={location.id} value={location.id}>
                    {location.name || location.code}
                  </option>
                ))}
              </select>
            </label>
            {locationsLoading && (
              <p className="inventory-state" role="status">
                Cargando ubicaciones…
              </p>
            )}
            {locationsError && (
              <div className="inventory-error" role="alert">
                <p>No pudimos cargar las ubicaciones.</p>
                <button className="text-button" onClick={() => void loadLocations(selectedWarehouseId)} type="button">
                  Reintentar
                </button>
              </div>
            )}
            {!locationsLoading && !locationsError && locations.length === 0 && (
              <p className="inventory-state" role="status">
                Este almacén no tiene ubicaciones activas. Agrega una en Almacenes.
              </p>
            )}
            <label>
              <span>Producto</span>
              <select onChange={(event) => setProductId(event.target.value)} required value={productId}>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name} · {product.sku}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Cantidad ({productById.get(productId)?.stockUnitCode ?? 'unidad'})</span>
              <input
                aria-label="Cantidad"
                inputMode="decimal"
                min="0.000000001"
                onChange={(event) => setQuantity(event.target.value)}
                required
                step="any"
                type="number"
                value={quantity}
              />
            </label>
            {operation === 'adjust' && (
              <>
                <label>
                  <span>Movimiento</span>
                  <select onChange={(event) => setDirection(event.target.value as 'IN' | 'OUT')} value={direction}>
                    <option value="IN">Sumar a las existencias</option>
                    <option value="OUT">Retirar de las existencias</option>
                  </select>
                </label>
                <label>
                  <span>Motivo del ajuste</span>
                  <input onChange={(event) => setReason(event.target.value)} required value={reason} />
                </label>
              </>
            )}
            <div className="inventory-form-actions">
              <button className="button button-secondary" onClick={() => setOperation(null)} type="button">
                Cancelar
              </button>
              <button
                className="button button-primary"
                disabled={saving || locationsLoading || locationsError || locations.length === 0 || products.length === 0}
                type="submit"
              >
                {saving
                  ? `${operationLabels[operation]}…`
                  : operation === 'receive'
                    ? 'Guardar entrada'
                    : operation === 'issue'
                      ? 'Guardar salida'
                      : 'Guardar ajuste'}
              </button>
            </div>
          </form>
        </section>
      )}

      {loading && (
        <p className="inventory-state" role="status">
          Cargando existencias…
        </p>
      )}
      {loadError && (
        <div className="inventory-error" role="alert">
          <p>No pudimos cargar el inventario. Revisa tu conexión e inténtalo de nuevo.</p>
          <button
            className="text-button"
            onClick={() => {
              setLoadError(false)
              setLoading(true)
              void loadData()
            }}
            type="button"
          >
            Reintentar
          </button>
        </div>
      )}
      {!loading && !loadError && products.length === 0 && (
        <div className="inventory-empty">
          <h2>Aún no hay productos registrados.</h2>
          <p>Agrega los productos de tu negocio antes de registrar existencias.</p>
        </div>
      )}
      {!loading && !loadError && products.length > 0 && (
        <section aria-label="Existencias por almacén" className="stock-list">
          {balanceRows.length === 0 ? (
            <p className="inventory-state">Aún no hay existencias registradas.</p>
          ) : (
            balanceRows.map((row) => {
              const product = productById.get(row.productId)
              const warehouse = warehouseById.get(row.warehouseId)
              return (
                <article className="stock-row" key={`${row.productId}:${row.warehouseId}`}>
                  <div className="stock-row-main">
                    <h2>{product?.name ?? 'Producto'}</h2>
                    <code>{product?.sku ?? ''}</code>
                    <span>{warehouse?.name ?? 'Almacén'}</span>
                  </div>
                  <div className="stock-amount">
                    <span>Existe</span>
                    <strong>
                      {quantityText(row.onHand)} <small>{product?.stockUnitCode}</small>
                    </strong>
                  </div>
                  <div className="stock-amount">
                    <span>Apartado</span>
                    <strong>
                      {quantityText(row.reserved)} <small>{product?.stockUnitCode}</small>
                    </strong>
                  </div>
                  <div className="stock-amount">
                    <span>Disponible</span>
                    <strong>
                      {quantityText(row.available)} <small>{product?.stockUnitCode}</small>
                    </strong>
                  </div>
                </article>
              )
            })
          )}
        </section>
      )}

      {!loading && products.length > 0 && (
        <section aria-labelledby="movement-title" className="movement-section">
          <div className="movement-heading">
            <div>
              <h2 id="movement-title">Movimientos recientes</h2>
              <p>Consulta el historial de un producto.</p>
            </div>
            <label>
              <span>Producto</span>
              <select onChange={(event) => setSelectedProductId(event.target.value)} value={selectedProductId}>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {historyError && (
            <div className="inventory-error" role="alert">
              <p>No pudimos cargar los movimientos.</p>
              <button className="text-button" onClick={() => void loadHistory(selectedProductId)} type="button">
                Reintentar
              </button>
            </div>
          )}
          {!historyError && movements.length === 0 && <p className="inventory-state">Este producto aún no tiene movimientos.</p>}
          {!historyError && movements.length > 0 && (
            <ol className="movement-list">
              {movements.map((movement) => (
                <li key={movement.id}>
                  <div>
                    <strong>{movementLabels[movement.type] ?? 'Movimiento'}</strong>
                    <span>{localDate(movement.occurredAt)} · Equipo</span>
                  </div>
                  <strong>
                    {quantityText(movement.quantity)} {movement.unitCode}
                  </strong>
                  <code>{movement.referenceId || movement.publicMovementId}</code>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}
    </section>
  )
}
