import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { ApiError } from '../api/http'
import {
  activateWarehouse,
  authorizeBranch,
  createBranchWarehouse,
  createLocation,
  createWarehouse,
  listCompanyWarehouses,
  listLocations,
  getBalances,
  listProducts,
} from '../api/inventory'
import type {
  CreateBranchWarehouseRequest,
  CreateLocationRequest,
  CreateWarehouseRequest,
  Warehouse,
  WarehouseLocation,
  WarehouseType,
  StockBalance,
  Product,
} from '../api/types'
import type { CompanySession } from '../auth/session'
import type { AppRoute } from '../app/routes'
import './warehouses.css'

type Props = {
  session: CompanySession
  runCompany: <T>(request: (session: CompanySession) => Promise<T>) => Promise<T>
  canManage: boolean
  canRead: boolean
  canReadStock?: boolean
}

const locationKinds = [
  ['SECTION', 'Sección'], ['AISLE', 'Pasillo'], ['RACK', 'Anaquel'], ['SHELF', 'Estante'], ['BIN', 'Espacio'], ['STORAGE', 'Almacenamiento'],
] as const

function locationKindLabel(kind?: string) {
  return locationKinds.find(([value]) => value === kind)?.[1] ?? 'Almacenamiento'
}

function LocationTree({ locations, balances, products, showCodes, productQuery = '', locationId = '' }: {
  locations: WarehouseLocation[]; balances: StockBalance[]; products: Product[]; showCodes: boolean
  productQuery?: string; locationId?: string
}) {
  const productNames = new Map(products.map((product) => [product.id, product.name]))
  const byLocation = new Map<string, StockBalance[]>()
  for (const balance of balances) byLocation.set(balance.locationId, [...(byLocation.get(balance.locationId) ?? []), balance])
  const descendants = new Set<string>()
  if (locationId) {
    const collect = (id: string) => { descendants.add(id); locations.filter((row) => row.parentLocationId === id).forEach((row) => collect(row.id)) }
    collect(locationId)
  }
  const query = productQuery.trim().toLocaleLowerCase('es')
  const renderLocation = (location: WarehouseLocation): React.ReactNode => {
      if (locationId && !descendants.has(location.id)) return null
      const stock = (byLocation.get(location.id) ?? []).filter((row) => !query || (productNames.get(row.productId) ?? '').toLocaleLowerCase('es').includes(query))
      const childItems = locations.filter((row) => row.parentLocationId === location.id).map(renderLocation).filter(Boolean)
      if (query && !stock.length && !childItems.length) return null
      return <li key={location.id}>
        <div className="location-tree-row">
          <strong>{location.name || location.code}</strong>
          <span>{locationKindLabel(location.kind)}</span>
          {showCodes && <code>{location.code}</code>}
        </div>
        {stock.length ? <ul className="location-stock-list">{stock.map((balance) => <li key={balance.id}>
          <span>{productNames.get(balance.productId) ?? 'Producto'}</span><strong>{balance.onHand} disponibles</strong>
        </li>)}</ul> : location.kind === 'BIN' || location.kind === 'STORAGE'
          ? <p className="location-stock-empty">Sin mercancía registrada</p> : null}
        {childItems.length ? <ul className="locations-tree">{childItems}</ul> : null}
      </li>
  }
  const roots = locations.filter((location) => location.parentLocationId === null).map(renderLocation).filter(Boolean)
  if (!roots.length) return <p className="locations-empty">No hay ubicaciones que coincidan con la búsqueda.</p>
  return <ul className="locations-tree">{roots}</ul>
  }

const warehouseTypes: { value: WarehouseType; label: string }[] = [
  { value: 'GENERAL', label: 'General' },
  { value: 'RECEIVING', label: 'Recepción' },
  { value: 'DISPATCH', label: 'Salida' },
  { value: 'TRANSIT', label: 'Tránsito' },
  { value: 'VIRTUAL', label: 'Virtual' },
]

export function WarehousesView({ session, runCompany, canManage, canRead, canReadStock = false, warehouseId, onNavigate }: Props & { warehouseId?: string; onNavigate?: (route: AppRoute, warehouseId?: string) => void }) {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [activatingId, setActivatingId] = useState('')
  const [feedback, setFeedback] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [scope, setScope] = useState<'company' | 'branch'>('company')
  const [branchId, setBranchId] = useState(session.branchIds[0] ?? '')
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [type, setType] = useState<WarehouseType>('GENERAL')
  const [grantingWarehouseId, setGrantingWarehouseId] = useState('')
  const [grantBranchId, setGrantBranchId] = useState(session.branchIds[0] ?? '')
  const [locationsWarehouseId, setLocationsWarehouseId] = useState('')
  const [locations, setLocations] = useState<WarehouseLocation[]>([])
  const [locationsLoading, setLocationsLoading] = useState(false)
  const [locationsError, setLocationsError] = useState(false)
  const [locationFormOpen, setLocationFormOpen] = useState(false)
  const [savingLocation, setSavingLocation] = useState(false)
  const [locationCode, setLocationCode] = useState('')
  const [locationName, setLocationName] = useState('')
  const [locationKind, setLocationKind] = useState<CreateLocationRequest['kind']>('STORAGE')
  const [parentLocationId, setParentLocationId] = useState('')
  const [balances, setBalances] = useState<StockBalance[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [productQuery, setProductQuery] = useState('')
  const [locationQuery, setLocationQuery] = useState('')
  const [showCodes, setShowCodes] = useState(() => localStorage.getItem(`warehouse-layout-codes:${session.accountId}`) === 'true')
  const productNameById = new Map(products.map((product) => [product.id, product.name]))
  const locationNameById = new Map(locations.map((location) => [location.id, location.name || location.code]))
  const filterLocationIds = new Set<string>()
  if (locationQuery) {
    const collect = (id: string) => { filterLocationIds.add(id); locations.filter((row) => row.parentLocationId === id).forEach((row) => collect(row.id)) }
    collect(locationQuery)
  }
  const detailBalances = balances.filter((balance) =>
    (!warehouseId || balance.warehouseId === warehouseId) &&
    (!productQuery.trim() || (productNameById.get(balance.productId) ?? '').toLocaleLowerCase('es').includes(productQuery.trim().toLocaleLowerCase('es'))) &&
    (!locationQuery || filterLocationIds.has(balance.locationId))
  )

  const loadWarehouses = useCallback(async () => {
    try {
      const rows = await runCompany(
        async (current) => (await listCompanyWarehouses(window.fetch.bind(window), current.companyId, current.companyToken)).data
      )
      setWarehouses(rows)
    } catch {
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }, [runCompany])

  const showLocations = useCallback(async (warehouse: Warehouse) => {
    if (locationsWarehouseId === warehouse.id) {
      setLocationsWarehouseId('')
      setLocationFormOpen(false)
      return
    }
    setLocationsWarehouseId(warehouse.id)
    setLocations([])
    setLocationsLoading(true)
    setLocationsError(false)
    setLocationFormOpen(false)
    try {
      const rows = await runCompany(async (current) => (await listLocations(window.fetch.bind(window), warehouse.id, current.companyToken)).data)
      setLocations(rows)
      if (canReadStock) {
        const [stock, productRows] = await runCompany(async (current) => Promise.all([
          getBalances(window.fetch.bind(window), current.companyId, current.companyToken),
          listProducts(window.fetch.bind(window), current.companyId, current.companyToken),
        ]))
        setBalances(stock.data.filter((balance) => balance.warehouseId === warehouse.id))
        setProducts(productRows.data)
      } else {
        setBalances([])
        setProducts([])
      }
    } catch {
      setLocationsError(true)
    } finally {
      setLocationsLoading(false)
    }
  }, [canReadStock, locationsWarehouseId, runCompany])

  const loadRef = useRef(loadWarehouses)
  const showLocationsRef = useRef(showLocations)
  useEffect(() => {
    loadRef.current = loadWarehouses
  }, [loadWarehouses])
  useEffect(() => {
    showLocationsRef.current = showLocations
  }, [showLocations])
  useEffect(() => {
    void loadRef.current()
  }, [session.companyId])

  useEffect(() => {
    if (!warehouseId || !warehouses.some((warehouse) => warehouse.id === warehouseId) || locationsWarehouseId === warehouseId) return
    void showLocationsRef.current(warehouses.find((warehouse) => warehouse.id === warehouseId)!)
  }, [warehouseId, warehouses, locationsWarehouseId])

  async function saveWarehouse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving || (scope === 'branch' && !branchId)) return
    setSaving(true)
    setFeedback('')
    setErrorMessage('')
    const key = crypto.randomUUID()
    try {
      if (scope === 'company') {
        const request: CreateWarehouseRequest = {
          scope: 'COMPANY_SHARED',
          code: code.trim(),
          name: name.trim(),
          type,
          timezone: 'America/Mexico_City',
          currency: 'MXN',
        }
        await runCompany((current) => createWarehouse(window.fetch.bind(window), current.companyId, current.companyToken, key, request))
      } else {
        const request: CreateBranchWarehouseRequest = {
          code: code.trim(),
          name: name.trim(),
          type,
          timezone: 'America/Mexico_City',
          currency: 'MXN',
        }
        await runCompany((current) =>
          createBranchWarehouse(window.fetch.bind(window), current.companyId, branchId, current.companyToken, key, request)
        )
      }
      setFeedback('Listo, almacén agregado.')
      setName('')
      setCode('')
      setFormOpen(false)
      await loadWarehouses()
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError && error.status === 409
          ? 'Ya existe un almacén con esos datos. Revisa el código e inténtalo de nuevo.'
          : 'No pudimos guardar el almacén. Revisa tu conexión e inténtalo de nuevo.'
      )
    } finally {
      setSaving(false)
    }
  }

  async function activate(warehouse: Warehouse) {
    setActivatingId(warehouse.id)
    setFeedback('')
    setErrorMessage('')
    try {
      const result = await runCompany((current) =>
        activateWarehouse(window.fetch.bind(window), warehouse.id, current.companyToken, crypto.randomUUID())
      )
      setWarehouses((rows) => rows.map((row) => (row.id === warehouse.id ? result.data : row)))
      setFeedback(`Listo, ${warehouse.name} está activo.`)
    } catch {
      setErrorMessage('No pudimos activar el almacén. Revisa tu conexión e inténtalo de nuevo.')
    } finally {
      setActivatingId('')
    }
  }

  async function grantBranch(event: FormEvent<HTMLFormElement>, warehouse: Warehouse) {
    event.preventDefault()
    if (!grantBranchId || grantingWarehouseId) return
    setGrantingWarehouseId(warehouse.id)
    setFeedback('')
    setErrorMessage('')
    try {
      await runCompany((current) =>
        authorizeBranch(window.fetch.bind(window), warehouse.id, current.companyToken, crypto.randomUUID(), {
          branchId: grantBranchId,
          assignedBy: current.accountId,
        })
      )
      setFeedback(`Listo, la sucursal ${Math.max(1, session.branchIds.indexOf(grantBranchId) + 1)} ya puede usar ${warehouse.name}.`)
    } catch {
      setErrorMessage('No pudimos dar acceso a la sucursal. Revisa tu conexión e inténtalo de nuevo.')
    } finally {
      setGrantingWarehouseId('')
    }
  }

  async function saveLocation(event: FormEvent<HTMLFormElement>, warehouse: Warehouse) {
    event.preventDefault()
    if (savingLocation) return
    setSavingLocation(true)
    setFeedback('')
    setErrorMessage('')
    const request: CreateLocationRequest = {
      code: locationCode.trim(),
      name: locationName.trim(),
      type: 'INTERNAL',
      kind: locationKind ?? 'STORAGE',
      parentLocationId: parentLocationId || null,
    }
    try {
      await runCompany((current) =>
        createLocation(window.fetch.bind(window), warehouse.id, current.companyToken, crypto.randomUUID(), request)
      )
      setFeedback(`Listo, ubicación agregada a ${warehouse.name}.`)
      setLocationCode('')
      setLocationName('')
      setLocationKind('STORAGE')
      setParentLocationId('')
      setLocationFormOpen(false)
      const rows = await runCompany(
        async (current) => (await listLocations(window.fetch.bind(window), warehouse.id, current.companyToken)).data
      )
      setLocations(rows)
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError && error.status === 409
          ? 'Ya existe una ubicación con ese código. Prueba con otro.'
          : 'No pudimos guardar la ubicación. Revisa el código y el estado del almacén, e inténtalo de nuevo.'
      )
    } finally {
      setSavingLocation(false)
    }
  }

  return (
    <section aria-labelledby="warehouses-title" className="warehouses-view">
      <header className="warehouses-header">
        <div>
          {warehouseId && <button className="text-button" onClick={() => onNavigate?.('almacenes')} type="button">‹ Volver a almacenes</button>}
          <p className="eyebrow">Tu operación</p>
          <h1 id="warehouses-title">{warehouseId ? warehouses.find((warehouse) => warehouse.id === warehouseId)?.name ?? 'Detalle del almacén' : 'Almacenes'}</h1>
          <p className="warehouses-intro">{warehouseId ? 'Consulta la organización y los productos guardados en este almacén.' : 'Indica dónde guardas la mercancía de tu empresa y tus sucursales.'}</p>
        </div>
        {!warehouseId && canManage && (
          <button
            className="button button-primary"
            onClick={() => {
              setErrorMessage('')
              setFeedback('')
              setFormOpen(true)
            }}
            type="button"
          >
            Agregar almacén
          </button>
        )}
      </header>
      {!canManage && <span className="status-pill read-only">Solo lectura</span>}
      {feedback && (
        <p className="warehouses-feedback" role="status">
          {feedback}
        </p>
      )}
      {errorMessage && (
        <p className="warehouses-error" role="alert">
          {errorMessage}
        </p>
      )}

      {formOpen && (
        <section aria-labelledby="warehouse-form-title" className="warehouse-form-panel">
          <div className="warehouse-form-heading">
            <div>
              <h2 id="warehouse-form-title">Agregar almacén</h2>
              <p>Elige a quién dará servicio.</p>
            </div>
            <button aria-label="Cerrar formulario" className="product-close" onClick={() => setFormOpen(false)} type="button">
              ×
            </button>
          </div>
          <form className="warehouse-form" onSubmit={saveWarehouse}>
            <label>
              <span>Nombre</span>
              <input autoComplete="off" onChange={(event) => setName(event.target.value)} required value={name} />
            </label>
            <label>
              <span>Código</span>
              <input autoComplete="off" onChange={(event) => setCode(event.target.value)} required value={code} />
            </label>
            <label>
              <span>Para</span>
              <select onChange={(event) => setScope(event.target.value as 'company' | 'branch')} value={scope}>
                <option value="company">Toda la empresa</option>
                <option value="branch">Una sucursal</option>
              </select>
            </label>
            {scope === 'branch' && (
              <label>
                <span>Sucursal</span>
                <select onChange={(event) => setBranchId(event.target.value)} required value={branchId}>
                  {session.branchIds.map((id, index) => (
                    <option key={id} value={id}>
                      Sucursal {index + 1}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              <span>Tipo</span>
              <select onChange={(event) => setType(event.target.value as WarehouseType)} value={type}>
                {warehouseTypes.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="warehouse-form-actions">
              <button className="button button-secondary" onClick={() => setFormOpen(false)} type="button">
                Cancelar
              </button>
              <button className="button button-primary" disabled={saving} type="submit">
                {saving ? 'Guardando almacén…' : 'Crear almacén'}
              </button>
            </div>
          </form>
        </section>
      )}

      {loading && (
        <p className="warehouses-state" role="status">
          Cargando almacenes…
        </p>
      )}
      {loadError && (
        <div className="warehouses-error" role="alert">
          <p>No pudimos cargar los almacenes. Revisa tu conexión e inténtalo de nuevo.</p>
          <button
            className="text-button"
            onClick={() => {
              setLoadError(false)
              setLoading(true)
              void loadWarehouses()
            }}
            type="button"
          >
            Reintentar
          </button>
        </div>
      )}
      {!loading && !loadError && warehouses.length === 0 && (
        <div className="warehouses-empty">
          <h2>Aún no tienes almacenes registrados.</h2>
          <p>Agrega el lugar donde guardas la mercancía.</p>
          {canManage && (
            <button className="button button-primary" onClick={() => setFormOpen(true)} type="button">
              Agregar almacén
            </button>
          )}
        </div>
      )}
      {!loading && !loadError && warehouses.length > 0 && (
        <section aria-label="Almacenes registrados" className="warehouse-list">
          {warehouses.filter((warehouse) => !warehouseId || warehouse.id === warehouseId).map((warehouse) => (
            <div className="warehouse-entry" key={warehouse.id}>
              <article className="warehouse-row">
                <div className="warehouse-main">
                  <h2>{warehouseId ? warehouse.name : <button className="warehouse-name-link" onClick={() => onNavigate?.('almacenDetalle', warehouse.id)} type="button">{warehouse.name}</button>}</h2>
                  <code>{warehouse.code}</code>
                </div>
                <div className="warehouse-data">
                  <span className="warehouse-data-label">Servicio</span>
                  <strong>
                    {warehouse.scope === 'COMPANY_SHARED'
                      ? 'Toda la empresa'
                      : warehouse.branchId
                        ? `Sucursal ${Math.max(1, session.branchIds.indexOf(warehouse.branchId) + 1)}`
                        : 'Sucursal'}
                  </strong>
                </div>
                <div className="warehouse-state">
                  <span
                    className={`status-pill ${
                      warehouse.status === 'ACTIVE'
                        ? 'active'
                        : warehouse.status === 'DRAFT'
                          ? 'pending'
                          : warehouse.status === 'BLOCKED'
                            ? 'blocked'
                            : 'inactive'
                    }`}
                  >
                    {warehouse.status === 'ACTIVE'
                      ? 'Activo'
                      : warehouse.status === 'DRAFT'
                        ? 'Pendiente'
                        : warehouse.status === 'BLOCKED'
                          ? 'Bloqueado'
                          : 'Inactivo'}
                  </span>
                  {canManage && warehouse.status !== 'ACTIVE' && (
                    <button
                      aria-label={`Activar ${warehouse.name}`}
                      className="text-button"
                      disabled={activatingId === warehouse.id}
                      onClick={() => void activate(warehouse)}
                      type="button"
                    >
                      {activatingId === warehouse.id ? 'Activando…' : `Activar ${warehouse.name}`}
                    </button>
                  )}
                  {canRead && !warehouseId && (
                    <button
                      aria-label={`Ver almacén ${warehouse.name}`}
                      className="text-button"
                      onClick={() => onNavigate?.('almacenDetalle', warehouse.id)}
                      type="button"
                    >
                      Ver almacén
                    </button>
                  )}
                  {canManage && warehouse.scope === 'COMPANY_SHARED' && (
                    <details className="warehouse-options">
                      <summary>Más opciones</summary>
                      <form onSubmit={(event) => void grantBranch(event, warehouse)}>
                        <label>
                          <span>Sucursal</span>
                          <select
                            aria-label={`Sucursal para ${warehouse.name}`}
                            onChange={(event) => setGrantBranchId(event.target.value)}
                            value={grantBranchId}
                          >
                            {session.branchIds.map((id, index) => (
                              <option key={id} value={id}>
                                Sucursal {index + 1}
                              </option>
                            ))}
                          </select>
                        </label>
                        <button className="text-button" disabled={grantingWarehouseId === warehouse.id} type="submit">
                          {grantingWarehouseId === warehouse.id ? 'Dando acceso…' : 'Dar acceso a sucursal'}
                        </button>
                      </form>
                    </details>
                  )}
                </div>
              </article>
              {(warehouseId || locationsWarehouseId === warehouse.id) && (
                <section aria-label={`Organización de ${warehouse.name}`} className="locations-panel">
                  <div className="locations-heading">
                    <div><h3>Estructura del almacén</h3><p>Pasillos, anaqueles y espacios de guardado</p></div>
                    <label className="warehouse-code-toggle"><input checked={showCodes} onChange={(event) => {
                      setShowCodes(event.target.checked)
                      localStorage.setItem(`warehouse-layout-codes:${session.accountId}`, String(event.target.checked))
                    }} type="checkbox" /> Mostrar códigos</label>
                    {canManage && (
                      <button className="text-button" onClick={() => setLocationFormOpen((open) => !open)} type="button">
                        {locationFormOpen ? 'Cerrar formulario' : 'Agregar ubicación'}
                      </button>
                    )}
                  </div>
                  {locationsLoading && <p role="status">Cargando ubicaciones…</p>}
                  {locationsError && (
                    <div className="warehouses-error" role="alert">
                      <p>No pudimos cargar las ubicaciones de este almacén.</p>
                      <button className="text-button" onClick={() => void showLocations(warehouse)} type="button">
                        Reintentar
                      </button>
                    </div>
                  )}
                  {!locationsLoading && !locationsError && locations.length === 0 && (
                    <p className="locations-empty">Aún no hay espacios organizados. Agrega secciones, pasillos o lugares de guardado.</p>
                  )}
                  {!locationsLoading && !locationsError && locations.length > 0 && (
                    <div className="warehouse-detail-content">
                      <div className="warehouse-filters">
                        <label><span>Buscar producto</span><input aria-label="Buscar producto en almacén" onChange={(event) => setProductQuery(event.target.value)} placeholder="Nombre del producto" value={productQuery} /></label>
                        <label><span>Sección del almacén</span><select aria-label="Filtrar por sección del almacén" onChange={(event) => setLocationQuery(event.target.value)} value={locationQuery}><option value="">Todas las secciones</option>{locations.map((location) => <option key={location.id} value={location.id}>{location.name || location.code}</option>)}</select></label>
                      </div>
                      <LocationTree locations={locations} balances={balances} products={products} showCodes={showCodes} productQuery={productQuery} locationId={locationQuery} />
                      <section className="warehouse-product-list" aria-label="Productos en el almacén">
                        <h3>Productos en el almacén <span>{detailBalances.length}</span></h3>
                        {canReadStock ? detailBalances.length ? <ul>{detailBalances.map((balance) => <li key={balance.id}><strong>{productNameById.get(balance.productId) ?? 'Producto'}</strong><span>{locationNameById.get(balance.locationId) ?? 'Sin sección'}</span><b>{balance.onHand} disponibles</b></li>)}</ul> : <p>No hay productos que coincidan con estos filtros.</p> : <p>Tu acceso no incluye consulta de existencias.</p>}
                      </section>
                    </div>
                  )}
                  {locationFormOpen && canManage && (
                    <form className="location-form" onSubmit={(event) => void saveLocation(event, warehouse)}>
                      <label>
                        <span>Nombre de la ubicación</span>
                        <input onChange={(event) => setLocationName(event.target.value)} required value={locationName} />
                      </label>
                      <label>
                        <span>Código</span>
                        <input onChange={(event) => setLocationCode(event.target.value)} required value={locationCode} />
                      </label>
                      <label><span>Tipo de espacio</span><select value={locationKind} onChange={(event) => setLocationKind(event.target.value as CreateLocationRequest['kind'])}>
                        {locationKinds.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                      </select></label>
                      <label><span>Dentro de</span><select value={parentLocationId} onChange={(event) => setParentLocationId(event.target.value)}>
                        <option value="">Almacén (nivel principal)</option>
                        {locations.filter((location) => ['SECTION', 'AISLE', 'RACK', 'SHELF'].includes(location.kind ?? '')).map((location) => <option key={location.id} value={location.id}>{location.name || location.code}</option>)}
                      </select></label>
                      <div className="warehouse-form-actions">
                        <button className="button button-primary" disabled={savingLocation} type="submit">
                          {savingLocation ? 'Guardando ubicación…' : 'Guardar ubicación'}
                        </button>
                      </div>
                    </form>
                  )}
                </section>
              )}
            </div>
          ))}
        </section>
      )}
    </section>
  )
}
