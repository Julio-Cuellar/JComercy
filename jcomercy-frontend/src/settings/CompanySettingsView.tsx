import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { getBranch, getCompany, updateBranchSettings, updateCompanySettings } from '../api/companyManagement'
import type { Address, BranchProfile, CompanyProfile } from '../api/types'
import { ApiError, NetworkError } from '../api/http'
import { can, type CompanySession } from '../auth/session'
import './company-settings.css'

const fetcher = (input: RequestInfo | URL, init?: RequestInit) => window.fetch(input, init)
type Tab = 'company' | 'branch'

function saveError(error: unknown): string {
  if (error instanceof NetworkError) return 'No pudimos conectarnos. Revisa tu conexión e inténtalo de nuevo.'
  if (error instanceof ApiError && error.status === 403) return 'Tu acceso no permite guardar estos datos. Pide permiso a quien administra la empresa.'
  return 'No pudimos guardar los cambios. Revisa los datos e inténtalo de nuevo.'
}

export function CompanySettingsView({ session, branchId }: { session: CompanySession; branchId: string }) {
  const mayReadCompany = can(session, 'companies.read')
  const mayEditCompany = can(session, 'companies.update')
  const mayReadBranch = can(session, 'branches.read')
  const mayEditBranch = can(session, 'branches.update')
  const showCompany = mayReadCompany || mayEditCompany
  const showBranch = mayReadBranch || mayEditBranch
  const [tab, setTab] = useState<Tab>(showCompany ? 'company' : 'branch')
  const [company, setCompany] = useState<CompanyProfile | null>(null)
  const [branch, setBranch] = useState<BranchProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      const [companyResponse, branchResponse] = await Promise.all([
        mayReadCompany ? getCompany(fetcher, session.companyId, session.companyToken) : Promise.resolve(null),
        mayReadBranch && branchId ? getBranch(fetcher, session.companyId, branchId, session.companyToken) : Promise.resolve(null),
      ])
      setCompany(companyResponse?.data ?? null)
      setBranch(branchResponse?.data ?? null)
    } catch (failure) {
      setError(saveError(failure))
    } finally {
      setLoading(false)
    }
  }, [branchId, mayReadBranch, mayReadCompany, session.companyId, session.companyToken])

  // El efecto sincroniza los perfiles cargados desde la API con la vista.
  // eslint-disable-next-line react/set-state-in-effect
  useEffect(() => { void load() }, [load])

  function retry() {
    setLoading(true)
    setError('')
    void load()
  }

  async function saveCompany(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!company || !mayEditCompany || saving) return
    setSaving(true)
    setMessage('')
    setError('')
    try {
      const { publicCompanyId: _companyId, publicAccountId: _accountId, status: _status, ...request } = company
      const updated = await updateCompanySettings(fetcher, session.companyId, session.companyToken, request)
      setCompany(updated.data)
      setMessage('Listo, guardado.')
    } catch (failure) {
      setError(saveError(failure))
    } finally {
      setSaving(false)
    }
  }

  async function saveBranch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!branch || !mayEditBranch || saving) return
    setSaving(true)
    setMessage('')
    setError('')
    try {
      const updated = await updateBranchSettings(fetcher, session.companyId, branch.publicBranchId, session.companyToken,
        { name: branch.name, phoneNumber: branch.phoneNumber, timeZone: branch.timeZone, domicilio: branch.domicilio })
      setBranch(updated.data)
      setMessage('Listo, guardado.')
    } catch (failure) {
      setError(saveError(failure))
    } finally {
      setSaving(false)
    }
  }

  function companyField(key: keyof CompanyProfile, label: string, type = 'text') {
    if (!company) return null
    return <label className="settings-field" key={key}>{label}<input type={type} value={String(company[key] ?? '')}
      onChange={(event) => setCompany({ ...company, [key]: event.target.value })} disabled={!mayEditCompany} /></label>
  }

  function addressFields(address: Address, update: (address: Address) => void, disabled: boolean) {
    const labels: [keyof Address, string][] = [
      ['calle', 'Calle'], ['numeroExterior', 'Número exterior'], ['numeroInterior', 'Número interior'],
      ['colonia', 'Colonia'], ['codigoPostal', 'Código postal'], ['municipioAlcaldia', 'Municipio o alcaldía'],
      ['estado', 'Estado'], ['pais', 'País'],
    ]
    return labels.map(([key, label]) => <label className="settings-field" key={key}>{label}<input value={address[key] ?? ''}
      onChange={(event) => update({ ...address, [key]: event.target.value })} disabled={disabled} required={key !== 'numeroInterior'} /></label>)
  }

  return <section className="settings-view" aria-labelledby="settings-title">
    <p className="eyebrow">Tu negocio</p>
    <h1 id="settings-title">Configuración</h1>
    <p className="settings-intro">Actualiza los datos con los que trabajas.</p>
    <div className="settings-tabs" role="tablist" aria-label="Datos de configuración">
      {showCompany && <button type="button" role="tab" aria-selected={tab === 'company'} onClick={() => { setTab('company'); setMessage(''); setError('') }}>Empresa</button>}
      {showBranch && <button type="button" role="tab" aria-selected={tab === 'branch'} onClick={() => { setTab('branch'); setMessage(''); setError('') }}>Sucursal</button>}
    </div>
    {loading ? <p role="status">Cargando datos…</p> : error && !company && !branch ? <div role="alert"><p>{error}</p><button className="button button-secondary" onClick={retry} type="button">Reintentar</button></div> : null}
    {!loading && tab === 'company' && (company ? <form className="settings-form" onSubmit={saveCompany}>
      <h2>Datos de la empresa</h2>
      <div className="settings-grid">
        {companyField('tradeName', 'Nombre comercial')}{companyField('legalName', 'Razón social')}{companyField('rfc', 'RFC')}
        {companyField('taxRegime', 'Régimen fiscal')}{companyField('incorporationDate', 'Fecha de constitución', 'date')}
        {companyField('phone', 'Teléfono')}{companyField('email', 'Correo de la empresa', 'email')}{companyField('website', 'Sitio web', 'url')}
      </div>
      <h3>Domicilio fiscal</h3>
      <div className="settings-grid">{addressFields(company.fiscalAddress, (fiscalAddress) => setCompany({ ...company, fiscalAddress }), !mayEditCompany)}</div>
      {mayEditCompany && <button className="button button-primary" disabled={saving} type="submit">{saving ? 'Guardando…' : 'Guardar cambios'}</button>}
    </form> : <p>No tienes permiso para consultar los datos de la empresa.</p>)}
    {!loading && tab === 'branch' && (branch ? <form className="settings-form" onSubmit={saveBranch}>
      <h2>{branch.type === 'MATRIZ' ? 'Datos de la matriz' : 'Datos de la sucursal'}</h2>
      <div className="settings-grid">
        <label className="settings-field">Nombre de la sucursal<input value={branch.name} disabled={!mayEditBranch}
          onChange={(event) => setBranch({ ...branch, name: event.target.value })} required /></label>
        <label className="settings-field">Teléfono<input value={branch.phoneNumber} disabled={!mayEditBranch}
          onChange={(event) => setBranch({ ...branch, phoneNumber: event.target.value })} required /></label>
        <label className="settings-field">Zona horaria<input value={branch.timeZone} disabled={!mayEditBranch}
          onChange={(event) => setBranch({ ...branch, timeZone: event.target.value })} required /></label>
      </div>
      <h3>Domicilio de la sucursal</h3>
      <div className="settings-grid">{addressFields(branch.domicilio, (domicilio) => setBranch({ ...branch, domicilio }), !mayEditBranch)}</div>
      {mayEditBranch && <button className="button button-primary" disabled={saving} type="submit">{saving ? 'Guardando…' : 'Guardar cambios'}</button>}
    </form> : <p>No tienes una sucursal asignada para configurar.</p>)}
    {error && (company || branch) && <p role="alert" className="settings-feedback is-error">{error}</p>}
    {message && <p role="status" className="settings-feedback">{message}</p>}
  </section>
}

