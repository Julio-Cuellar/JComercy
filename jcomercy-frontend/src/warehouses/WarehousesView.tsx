import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { ApiError } from '../api/http'
import { activateWarehouse, authorizeBranch, createBranchWarehouse, createWarehouse, listCompanyWarehouses } from '../api/inventory'
import type { CreateBranchWarehouseRequest, CreateWarehouseRequest, Warehouse, WarehouseType } from '../api/types'
import type { CompanySession } from '../auth/session'
import './warehouses.css'

type Props = {
  session: CompanySession
  runCompany: <T>(request: (session: CompanySession) => Promise<T>) => Promise<T>
  canManage: boolean
}

const warehouseTypes: { value: WarehouseType; label: string }[] = [
  { value: 'GENERAL', label: 'General' }, { value: 'RECEIVING', label: 'Recepción' },
  { value: 'DISPATCH', label: 'Salida' }, { value: 'TRANSIT', label: 'Tránsito' }, { value: 'VIRTUAL', label: 'Virtual' },
]

export function WarehousesView({ session, runCompany, canManage }: Props) {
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

  const loadWarehouses = useCallback(async () => {
    try {
      const rows = await runCompany(async (current) => (await listCompanyWarehouses(window.fetch.bind(window), current.companyId, current.companyToken)).data)
      setWarehouses(rows)
    } catch {
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }, [runCompany])

  const loadRef = useRef(loadWarehouses)
  useEffect(() => { loadRef.current = loadWarehouses }, [loadWarehouses])
  useEffect(() => { void loadRef.current() }, [session.companyId])

  async function saveWarehouse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving || (scope === 'branch' && !branchId)) return
    setSaving(true)
    setFeedback('')
    setErrorMessage('')
    const key = crypto.randomUUID()
    try {
      if (scope === 'company') {
        const request: CreateWarehouseRequest = { scope: 'COMPANY_SHARED', code: code.trim(), name: name.trim(), type, timezone: 'America/Mexico_City', currency: 'MXN' }
        await runCompany((current) => createWarehouse(window.fetch.bind(window), current.companyId, current.companyToken, key, request))
      } else {
        const request: CreateBranchWarehouseRequest = { code: code.trim(), name: name.trim(), type, timezone: 'America/Mexico_City', currency: 'MXN' }
        await runCompany((current) => createBranchWarehouse(window.fetch.bind(window), current.companyId, branchId, current.companyToken, key, request))
      }
      setFeedback('Listo, almacén agregado.')
      setName('')
      setCode('')
      setFormOpen(false)
      await loadWarehouses()
    } catch (error) {
      setErrorMessage(error instanceof ApiError && error.status === 409
        ? 'Ya existe un almacén con esos datos. Revisa el código e inténtalo de nuevo.'
        : 'No pudimos guardar el almacén. Revisa tu conexión e inténtalo de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  async function activate(warehouse: Warehouse) {
    setActivatingId(warehouse.id)
    setFeedback('')
    setErrorMessage('')
    try {
      const result = await runCompany((current) => activateWarehouse(window.fetch.bind(window), warehouse.id, current.companyToken, crypto.randomUUID()))
      setWarehouses((rows) => rows.map((row) => row.id === warehouse.id ? result.data : row))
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
      await runCompany((current) => authorizeBranch(window.fetch.bind(window), warehouse.id, current.companyToken, crypto.randomUUID(), { branchId: grantBranchId, assignedBy: current.accountId }))
      setFeedback(`Listo, la sucursal ${Math.max(1, session.branchIds.indexOf(grantBranchId) + 1)} ya puede usar ${warehouse.name}.`)
    } catch {
      setErrorMessage('No pudimos dar acceso a la sucursal. Revisa tu conexión e inténtalo de nuevo.')
    } finally {
      setGrantingWarehouseId('')
    }
  }

  return <section aria-labelledby="warehouses-title" className="warehouses-view">
    <header className="warehouses-header"><div><p className="eyebrow">Tu operación</p><h1 id="warehouses-title">Almacenes</h1><p className="warehouses-intro">Indica dónde guardas la mercancía de tu empresa y tus sucursales.</p></div>{canManage && <button className="button button-primary" onClick={() => { setErrorMessage(''); setFeedback(''); setFormOpen(true) }} type="button">Agregar almacén</button>}</header>
    {!canManage && <span className="status-pill read-only">Solo lectura</span>}
    {feedback && <p className="warehouses-feedback" role="status">{feedback}</p>}
    {errorMessage && <p className="warehouses-error" role="alert">{errorMessage}</p>}

    {formOpen && <section aria-labelledby="warehouse-form-title" className="warehouse-form-panel"><div className="warehouse-form-heading"><div><h2 id="warehouse-form-title">Agregar almacén</h2><p>Elige a quién dará servicio.</p></div><button aria-label="Cerrar formulario" className="product-close" onClick={() => setFormOpen(false)} type="button">×</button></div>
      <form className="warehouse-form" onSubmit={saveWarehouse}>
        <label><span>Nombre</span><input autoComplete="off" onChange={(event) => setName(event.target.value)} required value={name} /></label>
        <label><span>Código</span><input autoComplete="off" onChange={(event) => setCode(event.target.value)} required value={code} /></label>
        <label><span>Para</span><select onChange={(event) => setScope(event.target.value as 'company' | 'branch')} value={scope}><option value="company">Toda la empresa</option><option value="branch">Una sucursal</option></select></label>
        {scope === 'branch' && <label><span>Sucursal</span><select onChange={(event) => setBranchId(event.target.value)} required value={branchId}>{session.branchIds.map((id, index) => <option key={id} value={id}>Sucursal {index + 1}</option>)}</select></label>}
        <label><span>Tipo</span><select onChange={(event) => setType(event.target.value as WarehouseType)} value={type}>{warehouseTypes.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
        <div className="warehouse-form-actions"><button className="button button-secondary" onClick={() => setFormOpen(false)} type="button">Cancelar</button><button className="button button-primary" disabled={saving} type="submit">{saving ? 'Guardando almacén…' : 'Crear almacén'}</button></div>
      </form>
    </section>}

    {loading && <p className="warehouses-state" role="status">Cargando almacenes…</p>}
    {loadError && <div className="warehouses-error" role="alert"><p>No pudimos cargar los almacenes. Revisa tu conexión e inténtalo de nuevo.</p><button className="text-button" onClick={() => { setLoadError(false); setLoading(true); void loadWarehouses() }} type="button">Reintentar</button></div>}
    {!loading && !loadError && warehouses.length === 0 && <div className="warehouses-empty"><h2>Aún no tienes almacenes registrados.</h2><p>Agrega el lugar donde guardas la mercancía.</p>{canManage && <button className="button button-primary" onClick={() => setFormOpen(true)} type="button">Agregar almacén</button>}</div>}
    {!loading && !loadError && warehouses.length > 0 && <section aria-label="Almacenes registrados" className="warehouse-list">{warehouses.map((warehouse) => <article className="warehouse-row" key={warehouse.id}><div className="warehouse-main"><h2>{warehouse.name}</h2><code>{warehouse.code}</code></div><div className="warehouse-data"><span className="warehouse-data-label">Servicio</span><strong>{warehouse.scope === 'COMPANY_SHARED' ? 'Toda la empresa' : warehouse.branchId ? `Sucursal ${Math.max(1, session.branchIds.indexOf(warehouse.branchId) + 1)}` : 'Sucursal'}</strong></div><div className="warehouse-state"><span className={`status-pill ${warehouse.status === 'ACTIVE' ? 'active' : 'inactive'}`}>{warehouse.status === 'ACTIVE' ? 'Activo' : 'Inactivo'}</span>{canManage && warehouse.status !== 'ACTIVE' && <button aria-label={`Activar ${warehouse.name}`} className="text-button" disabled={activatingId === warehouse.id} onClick={() => void activate(warehouse)} type="button">{activatingId === warehouse.id ? 'Activando…' : `Activar ${warehouse.name}`}</button>}{canManage && warehouse.scope === 'COMPANY_SHARED' && <details className="warehouse-options"><summary>Más opciones</summary><form onSubmit={(event) => void grantBranch(event, warehouse)}><label><span>Sucursal</span><select aria-label={`Sucursal para ${warehouse.name}`} onChange={(event) => setGrantBranchId(event.target.value)} value={grantBranchId}>{session.branchIds.map((id, index) => <option key={id} value={id}>Sucursal {index + 1}</option>)}</select></label><button className="text-button" disabled={grantingWarehouseId === warehouse.id} type="submit">{grantingWarehouseId === warehouse.id ? 'Dando acceso…' : 'Dar acceso a sucursal'}</button></form></details>}</div></article>)}</section>}
    <p className="warehouses-note">La creación y activación de ubicaciones se habilitará al conectar el catálogo de ubicaciones del almacén.</p>
  </section>
}
