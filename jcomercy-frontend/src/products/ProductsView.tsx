import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react'
import { ApiError } from '../api/http'
import { createProduct, getStockAvailability, listProducts, listUnits } from '../api/inventory'
import { listPrices, setPrice } from '../api/sales'
import type { CompanySession } from '../auth/session'
import type { CreateProductRequest, Price, Product, TrackingMode, UnitOfMeasure } from '../api/types'
import { centsFromAmount, formatMoney, parseMoney } from '../ventas/money'
import './products.css'

type ProductViewProps = {
  session: CompanySession
  runCompany: <T>(request: (session: CompanySession) => Promise<T>) => Promise<T>
  canCreate: boolean
  canSetPrice: boolean
  canReadPrice: boolean
  canReadStock: boolean
}

const trackingModes: { value: TrackingMode; label: string }[] = [
  { value: 'NONE', label: 'Sin lote ni serie' },
  { value: 'LOT', label: 'Por lote' },
  { value: 'SERIAL', label: 'Por número de serie' },
  { value: 'LOT_AND_EXPIRATION', label: 'Por lote y caducidad' },
  { value: 'SERIAL_AND_EXPIRATION', label: 'Por serie y caducidad' },
]

function requestError(error: unknown): string {
  if (error instanceof ApiError && error.status === 409) return 'Ya tienes un producto con ese código. Prueba con otro.'
  if (error instanceof ApiError && error.status === 403)
    return 'No tienes permiso para guardar este cambio. Pide acceso a quien administra la cuenta.'
  return 'No pudimos guardar el cambio. Revisa tu conexión e inténtalo de nuevo.'
}

function unitsError(error: unknown): string {
  if (error instanceof ApiError) return 'No pudimos cargar las unidades. Actualiza la pantalla e inténtalo de nuevo.'
  return 'No pudimos conectarnos para cargar las unidades. Revisa tu conexión e inténtalo de nuevo.'
}

function formatQuantity(quantity: number): string {
  return new Intl.NumberFormat('es-MX', { maximumFractionDigits: 4 }).format(quantity)
}

export function ProductsView({ session, runCompany, canCreate, canSetPrice, canReadPrice, canReadStock }: ProductViewProps) {
  const priceInputId = useId()
  const [products, setProducts] = useState<Product[]>([])
  const [prices, setPrices] = useState<Price[]>([])
  const [availableByProduct, setAvailableByProduct] = useState<Record<string, number>>({})
  const [availabilityFailed, setAvailabilityFailed] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [query, setQuery] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [savingProduct, setSavingProduct] = useState(false)
  const [savingPrice, setSavingPrice] = useState(false)
  const [units, setUnits] = useState<UnitOfMeasure[]>([])
  const [unitsLoading, setUnitsLoading] = useState(false)
  const [unitsErrorMessage, setUnitsErrorMessage] = useState('')
  const [feedback, setFeedback] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [priceProduct, setPriceProduct] = useState<Product | null>(null)
  const [name, setName] = useState('')
  const [sku, setSku] = useState('')
  const [stockUnitCode, setStockUnitCode] = useState('')
  const [saleUnitCode, setSaleUnitCode] = useState('')
  const [trackingMode, setTrackingMode] = useState<TrackingMode>('NONE')
  const [allowNegativeStock, setAllowNegativeStock] = useState(false)
  const [priceText, setPriceText] = useState('')

  const loadProducts = useCallback(async () => {
    try {
      const availabilityRequest = canReadStock
        ? runCompany(
            async (current) => (await getStockAvailability(window.fetch.bind(window), current.companyId, current.companyToken)).data
          ).then(
            (rows) => ({ rows, ok: true as const }),
            () => ({ rows: [], ok: false as const })
          )
        : Promise.resolve({ rows: [], ok: true as const })
      const [productRows, priceRows, availabilityResult] = await Promise.all([
        runCompany(async (current) => (await listProducts(window.fetch.bind(window), current.companyId, current.companyToken)).data),
        canReadPrice
          ? runCompany(async (current) => (await listPrices(window.fetch.bind(window), current.companyId, current.companyToken)).data)
          : Promise.resolve([] as Price[]),
        availabilityRequest,
      ])
      setProducts(productRows)
      setPrices(priceRows)
      const availability: Record<string, number> = {}
      for (const row of availabilityResult.rows) availability[row.productId] = (availability[row.productId] ?? 0) + row.available
      setAvailableByProduct(availability)
      setAvailabilityFailed(!availabilityResult.ok)
    } catch {
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }, [runCompany, canReadPrice, canReadStock])

  const loadProductsRef = useRef(loadProducts)
  useEffect(() => {
    loadProductsRef.current = loadProducts
  }, [loadProducts])
  useEffect(() => {
    void loadProductsRef.current()
  }, [session.companyId])

  const filteredProducts = useMemo(() => {
    const term = query.trim().toLocaleLowerCase('es')
    if (!term) return products
    return products.filter(
      (product) => product.name.toLocaleLowerCase('es').includes(term) || product.sku.toLocaleLowerCase('es').includes(term)
    )
  }, [products, query])

  async function openProductForm() {
    setFeedback('')
    setErrorMessage('')
    setFormOpen(true)
    if (units.length || unitsLoading) return
    setUnitsLoading(true)
    setUnitsErrorMessage('')
    try {
      const response = await runCompany(async (current) => listUnits(window.fetch.bind(window), current.companyId, current.companyToken))
      setUnits(response.data)
      setStockUnitCode(response.data[0]?.code ?? '')
      setSaleUnitCode(response.data[0]?.code ?? '')
    } catch (error) {
      setUnitsErrorMessage(unitsError(error))
    } finally {
      setUnitsLoading(false)
    }
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (savingProduct || !stockUnitCode || !saleUnitCode) return
    setSavingProduct(true)
    setFeedback('')
    setErrorMessage('')
    const request: CreateProductRequest = {
      sku: sku.trim(),
      name: name.trim(),
      stockUnitCode,
      saleUnitCode,
      purchaseUnitCode: stockUnitCode,
      trackingMode,
      allowNegativeStock,
    }
    try {
      await runCompany((current) =>
        createProduct(window.fetch.bind(window), current.companyId, current.companyToken, crypto.randomUUID(), request)
      )
      setFeedback('Listo, producto agregado.')
      setName('')
      setSku('')
      setFormOpen(false)
      await loadProducts()
    } catch (error) {
      setErrorMessage(requestError(error))
    } finally {
      setSavingProduct(false)
    }
  }

  async function savePrice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!priceProduct || savingPrice) return
    setSavingPrice(true)
    setFeedback('')
    setErrorMessage('')
    try {
      const cents = parseMoney(priceText)
      const response = await runCompany((current) =>
        setPrice(window.fetch.bind(window), current.companyId, priceProduct.id, current.companyToken, {
          amount: cents / 100,
          currency: 'MXN',
        })
      )
      setPrices((current) => [...current.filter((price) => price.productId !== priceProduct.id), response.data])
      setFeedback(`Listo, precio guardado para ${priceProduct.name}.`)
      setPriceProduct(null)
      setPriceText('')
    } catch (error) {
      setErrorMessage(error instanceof Error && error.name === 'MoneyError' ? error.message : requestError(error))
    } finally {
      setSavingPrice(false)
    }
  }

  return (
    <section aria-labelledby="products-title" className="products-view">
      <header className="products-header">
        <div>
          <p className="eyebrow">Tu operación</p>
          <h1 id="products-title">Productos</h1>
          <p className="products-intro">Registra lo que vendes y consulta su precio y existencia.</p>
        </div>
        {canCreate && (
          <button className="button button-primary" onClick={() => void openProductForm()} type="button">
            Agregar producto
          </button>
        )}
      </header>

      {!canCreate && <span className="status-pill read-only">Solo lectura</span>}
      {feedback && (
        <p className="products-feedback" role="status">
          {feedback}
        </p>
      )}
      {errorMessage && (
        <p className="products-error" role="alert">
          {errorMessage}
        </p>
      )}

      {formOpen && (
        <section aria-labelledby="add-product-title" className="product-form-panel">
          <div className="product-form-heading">
            <div>
              <h2 id="add-product-title">Agregar producto</h2>
              <p>Completa los datos que identifican lo que vendes.</p>
            </div>
            <button aria-label="Cerrar formulario" className="product-close" onClick={() => setFormOpen(false)} type="button">
              ×
            </button>
          </div>
          {unitsLoading && <p role="status">Cargando unidades…</p>}
          {unitsErrorMessage && (
            <div className="products-error" role="alert">
              <p>{unitsErrorMessage}</p>
              <button
                className="text-button"
                onClick={() => {
                  setFormOpen(false)
                  void openProductForm()
                }}
                type="button"
              >
                Volver a cargar unidades
              </button>
            </div>
          )}
          {!unitsLoading && !unitsErrorMessage && units.length === 0 && (
            <p className="products-state" role="status">
              No hay unidades disponibles para registrar un producto.
            </p>
          )}
          {!unitsLoading && units.length > 0 && (
            <form className="product-form" onSubmit={saveProduct}>
              <label>
                <span>Nombre</span>
                <input autoComplete="off" onChange={(event) => setName(event.target.value)} required value={name} />
              </label>
              <label>
                <span>Código (SKU)</span>
                <input autoComplete="off" onChange={(event) => setSku(event.target.value)} required value={sku} />
              </label>
              <label>
                <span>Unidad de existencias</span>
                <select onChange={(event) => setStockUnitCode(event.target.value)} required value={stockUnitCode}>
                  {units.map((unit) => (
                    <option key={unit.code} value={unit.code}>
                      {unit.name} · {unit.symbol}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Unidad de venta</span>
                <select onChange={(event) => setSaleUnitCode(event.target.value)} required value={saleUnitCode}>
                  {units.map((unit) => (
                    <option key={unit.code} value={unit.code}>
                      {unit.name} · {unit.symbol}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Control de existencias</span>
                <select onChange={(event) => setTrackingMode(event.target.value as TrackingMode)} value={trackingMode}>
                  {trackingModes.map((mode) => (
                    <option key={mode.value} value={mode.value}>
                      {mode.label}
                    </option>
                  ))}
                </select>
              </label>
              <details className="product-advanced">
                <summary>Opciones avanzadas</summary>
                <label className="negative-stock-option">
                  <input checked={allowNegativeStock} onChange={(event) => setAllowNegativeStock(event.target.checked)} type="checkbox" />
                  <span>Permitir existencia negativa</span>
                </label>
              </details>
              <div className="product-form-actions">
                <button className="button button-secondary" onClick={() => setFormOpen(false)} type="button">
                  Cancelar
                </button>
                <button className="button button-primary" disabled={savingProduct} type="submit">
                  {savingProduct ? 'Guardando producto…' : 'Guardar producto'}
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {priceProduct && (
        <section aria-labelledby="price-title" className="product-price-panel">
          <h2 id="price-title">Fijar precio · {priceProduct.name}</h2>
          <form onSubmit={savePrice}>
            <div className="price-field">
              <label htmlFor={priceInputId}>Precio para {priceProduct.name}</label>
              <span className="price-input">
                <span aria-hidden="true">$</span>
                <input
                  id={priceInputId}
                  inputMode="decimal"
                  onChange={(event) => setPriceText(event.target.value)}
                  placeholder="0.00"
                  required
                  value={priceText}
                />
              </span>
            </div>
            <div>
              <button className="button button-secondary" onClick={() => setPriceProduct(null)} type="button">
                Cancelar
              </button>
              <button className="button button-primary" disabled={savingPrice} type="submit">
                {savingPrice ? 'Guardando precio…' : 'Guardar precio'}
              </button>
            </div>
          </form>
        </section>
      )}

      <label className="products-search">
        <span>Buscar producto</span>
        <input
          aria-label="Buscar producto"
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Nombre o código"
          role="searchbox"
          value={query}
        />
      </label>
      {loading && (
        <p className="products-state" role="status">
          Cargando productos…
        </p>
      )}
      {loadError && (
        <div className="products-error" role="alert">
          <p>No pudimos cargar los productos. Revisa tu conexión e inténtalo de nuevo.</p>
          <button
            className="text-button"
            onClick={() => {
              setLoadError(false)
              setLoading(true)
              void loadProducts()
            }}
            type="button"
          >
            Reintentar
          </button>
        </div>
      )}
      {!loading && !loadError && products.length === 0 && (
        <div className="products-empty">
          <h2>Aún no tienes productos registrados</h2>
          <p>Agrega lo que vendes para empezar a organizar tu catálogo.</p>
          {canCreate && (
            <button className="button button-primary" onClick={() => void openProductForm()} type="button">
              Agregar producto
            </button>
          )}
        </div>
      )}
      {!loading && !loadError && products.length > 0 && filteredProducts.length === 0 && (
        <p className="products-state">No encontramos productos con esa búsqueda.</p>
      )}
      {!loading && !loadError && filteredProducts.length > 0 && (
        <section aria-label="Productos registrados" className="product-list">
          {filteredProducts.map((product) => {
            const price = prices.find((item) => item.productId === product.id)
            const available = availableByProduct[product.id]
            return (
              <article className="product-row" key={product.id}>
                <div className="product-main">
                  <h2>{product.name}</h2>
                  <code>{product.sku}</code>
                  <span className={`status-pill ${product.status === 'ACTIVE' ? 'active' : 'inactive'}`}>
                    {product.status === 'ACTIVE' ? 'Activo' : 'Inactivo'}
                  </span>
                </div>
                <div className="product-data">
                  <span className="product-data-label">Precio</span>
                  {canReadPrice ? (
                    price ? (
                      <strong>
                        {formatMoney(centsFromAmount(price.amount))} <small>{price.currency}</small>
                      </strong>
                    ) : (
                      <span>Sin precio</span>
                    )
                  ) : (
                    <span>Sin acceso para consultar el precio</span>
                  )}
                  {canSetPrice && (
                    <button
                      className="text-button"
                      onClick={() => {
                        setPriceProduct(product)
                        setPriceText(price ? formatMoney(centsFromAmount(price.amount)).replace('$', '') : '')
                      }}
                      type="button"
                    >
                      {price ? 'Cambiar precio' : 'Fijar precio'} para {product.name}
                    </button>
                  )}
                </div>
                {canReadStock && (
                  <div className="product-data">
                    <span className="product-data-label">Existencia disponible</span>
                    {availabilityFailed ? (
                      <span>No pudimos cargarla</span>
                    ) : available === undefined ? (
                      <span>Sin existencia registrada</span>
                    ) : (
                      <strong>{formatQuantity(available)} disponibles</strong>
                    )}
                  </div>
                )}
              </article>
            )
          })}
        </section>
      )}
      {canReadStock && availabilityFailed && (
        <p className="products-note" role="status">
          No pudimos cargar las existencias. Actualiza la pantalla para intentarlo de nuevo.
        </p>
      )}
    </section>
  )
}
