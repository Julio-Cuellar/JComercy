import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { ApiError, NetworkError } from '../api/http'
import type { CompanyAccess, CompanyOnboardingRequest } from '../api/types'
import { CompanyRegistrationForm } from './CompanyRegistrationForm'
import './auth.css'

export interface CompanyPickerViewProps {
  loadCompanies: () => Promise<CompanyAccess[]>
  enter: (companyId: string, password?: string) => Promise<void>
  signOut: () => void | Promise<void>
  createCompany?: (request: CompanyOnboardingRequest) => Promise<void>
  activateCompany?: (companyId: string) => Promise<void>
}

const roleLabels: Record<string, string> = {
  STAFF: 'Personal',
  BRANCH_MANAGER: 'Encargado de sucursal',
  COMPANY_ADMIN: 'Administrador',
  OPERATOR: 'Operador',
  ACCOUNTANT: 'Contador',
  AUDITOR: 'Auditor',
  CROSS_BRANCH_VIEWER: 'Consulta de varias sucursales',
}

/** Un rol sin traducción propia se muestra en palabras («ROL_NUEVO» → «Rol nuevo»), nunca como código. */
function roleLabel(role: string): string {
  const known = roleLabels[role]
  if (known) return known
  const words = role.trim().toLowerCase().replace(/[_\s]+/g, ' ')
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : ''
}

function relationshipLabel(company: CompanyAccess): string {
  if (company.relationship === 'OWNER') return 'Eres dueño o dueña'
  const roles = company.roles.map(roleLabel).filter((label) => label !== '')
  return roles.length > 0 ? roles.join(' · ') : 'Personal'
}

const joiningWords = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y', 'e'])

/** Las iniciales del negocio para el círculo cuando no hay logo: «Pan del Centro» → «PC». */
function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter((word) => word !== '')
  const meaningful = words.filter((word) => !joiningWords.has(word.toLowerCase()))
  const source = meaningful.length > 0 ? meaningful : words
  return source.slice(0, 2).map((word) => Array.from(word)[0] ?? '').join('').toLocaleUpperCase('es')
}

function entryErrorMessage(failure: unknown): string {
  if (failure instanceof ApiError) {
    if (failure.code === 'COMPANY_PASSWORD_INVALID' || failure.code === 'COMPANY_PASSWORD_REQUIRED') return failure.message
    if (failure.status === 429 || failure.code === 'TOO_MANY_ATTEMPTS') {
      return 'Este acceso está bloqueado por unos minutos por demasiados intentos. Inténtalo más tarde.'
    }
    if (failure.status === 403 || failure.code === 'INSUFFICIENT_PERMISSIONS') {
      return 'No tienes acceso a esta empresa. Pide a tu administrador que te lo active.'
    }
  }
  if (failure instanceof NetworkError) return 'No pudimos conectarnos. Revisa tu conexión e inténtalo de nuevo.'
  return 'No pudimos entrar a la empresa. Inténtalo de nuevo en un momento.'
}

type CompanyTileProps = {
  company: CompanyAccess
  selected: boolean
  entering: boolean
  blocked: boolean
  onPick: (company: CompanyAccess) => void
  onActivate?: () => void
  activating: boolean
  activationError: string
}

/** Un negocio: el círculo con su logo (o sus iniciales) y debajo el nombre. */
function CompanyTile({ company, selected, entering, blocked, onPick, onActivate, activating, activationError }: CompanyTileProps) {
  const [logoFailed, setLogoFailed] = useState(false)
  const isActive = company.status === 'ACTIVE'
  const showLogo = Boolean(company.logoUrl) && !logoFailed
  const label = entering ? `Entrando a ${company.tradeName}…` : `Entrar a ${company.tradeName}`

  return (
    <li className="company-tile">
      <button
        aria-busy={entering || undefined}
        aria-expanded={company.passwordProtected ? selected : undefined}
        aria-label={label}
        className="company-pick"
        disabled={!isActive || blocked}
        onClick={() => onPick(company)}
        type="button"
      >
        <span className="company-logo">
          {showLogo ? (
            <img alt={`Logo de ${company.tradeName}`} onError={() => setLogoFailed(true)} src={company.logoUrl ?? undefined} />
          ) : (
            <span aria-hidden="true" className="company-initials">{initialsOf(company.tradeName)}</span>
          )}
          {entering && <span aria-hidden="true" className="company-logo-busy"><span className="inline-loader" /></span>}
        </span>
        <span className="company-name">{company.tradeName}</span>
        <span className="company-role">{entering ? 'Entrando…' : relationshipLabel(company)}</span>
        {!isActive && <span className="status-pill inactive">Inactiva</span>}
      </button>
      {!isActive && onActivate ? (
        <>
          <p className="company-inactive-note">Activa tu empresa para poder entrar.</p>
          <button
            aria-busy={activating || undefined}
            className="button button-primary auth-submit company-activate"
            disabled={blocked || activating}
            onClick={onActivate}
            type="button"
          >
            {activating ? 'Activando…' : 'Activar empresa'}
          </button>
        </>
      ) : !isActive ? (
        <p className="company-inactive-note">Esta empresa no está activa. Pide a la persona dueña que la active.</p>
      ) : null}
      {activationError && <p className="inline-error company-entry-error" role="alert">{activationError}</p>}
    </li>
  )
}

export function CompanyPickerView({ loadCompanies, enter, signOut, createCompany, activateCompany }: CompanyPickerViewProps) {
  const [companies, setCompanies] = useState<CompanyAccess[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [enteringId, setEnteringId] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [password, setPassword] = useState('')
  const [passwordError, setPasswordError] = useState(false)
  const [entryError, setEntryError] = useState('')
  const [activatingId, setActivatingId] = useState('')
  const [activationErrors, setActivationErrors] = useState<Record<string, string>>({})
  const [activationNotice, setActivationNotice] = useState('')
  const [creatingCompany, setCreatingCompany] = useState(false)
  const [companyCreated, setCompanyCreated] = useState(false)
  const panelId = useId()
  const passwordRef = useRef<HTMLInputElement>(null)

  // Se usa la última función recibida sin depender de su identidad: si el padre la crea de nuevo en cada
  // repintado, la lista no se recarga ni parpadea. Solo «Reintentar» vuelve a cargar.
  const loadCompaniesRef = useRef(loadCompanies)
  useEffect(() => {
    loadCompaniesRef.current = loadCompanies
  }, [loadCompanies])

  useEffect(() => {
    let current = true
    void Promise.resolve().then(() => loadCompaniesRef.current()).then((result) => {
      if (current) {
        setCompanies(result)
        setLoading(false)
      }
    }).catch(() => {
      if (current) {
        setLoadError(true)
        setLoading(false)
      }
    })
    return () => {
      current = false
    }
  }, [loadAttempt])

  // Al elegir otra empresa con contraseña, el campo recibe el foco para escribir enseguida.
  useEffect(() => {
    if (selectedId) passwordRef.current?.focus()
  }, [selectedId])

  const selected = companies?.find((company) => (
    company.publicCompanyId === selectedId && company.passwordProtected && company.status === 'ACTIVE'
  ))

  async function runEnter(company: CompanyAccess, typedPassword?: string) {
    setEntryError('')
    setEnteringId(company.publicCompanyId)
    try {
      if (typedPassword === undefined) await enter(company.publicCompanyId)
      else await enter(company.publicCompanyId, typedPassword)
    } catch (failure) {
      setEntryError(entryErrorMessage(failure))
      if (typedPassword !== undefined) {
        setPassword('')
        passwordRef.current?.focus()
      }
    } finally {
      setEnteringId('')
    }
  }

  function pick(company: CompanyAccess) {
    if (company.status !== 'ACTIVE' || enteringId) return
    setEntryError('')
    if (company.passwordProtected) {
      // Primero se muestra el campo, sin error: todavía no hay nada mal hecho.
      if (selectedId === company.publicCompanyId) passwordRef.current?.focus()
      setSelectedId(company.publicCompanyId)
      setPassword('')
      setPasswordError(false)
      return
    }
    setSelectedId('')
    void runEnter(company)
  }

  function submitPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selected || enteringId) return
    if (!password) {
      setPasswordError(true)
      passwordRef.current?.focus()
      return
    }
    void runEnter(selected, password)
  }

  async function activate(company: CompanyAccess) {
    if (!activateCompany || company.relationship !== 'OWNER' || activatingId) return
    setActivatingId(company.publicCompanyId)
    setActivationNotice('')
    setActivationErrors((errors) => ({ ...errors, [company.publicCompanyId]: '' }))
    try {
      await activateCompany(company.publicCompanyId)
      setActivationNotice(`${company.tradeName} activada.`)
      setLoading(true)
      setLoadAttempt((attempt) => attempt + 1)
    } catch (failure) {
      const message = failure instanceof NetworkError
        ? 'No pudimos conectarnos. Revisa tu conexión e inténtalo de nuevo.'
        : failure instanceof ApiError && failure.status === 403
          ? 'Solo la persona dueña de esta empresa puede activarla.'
          : 'No pudimos activar la empresa. Inténtalo de nuevo.'
      setActivationErrors((errors) => ({ ...errors, [company.publicCompanyId]: message }))
    } finally {
      setActivatingId('')
    }
  }

  const passwordErrorId = `${panelId}-password-error`
  const passwordFieldId = `${panelId}-password`

  return (
    <main className="auth-page">
      <section aria-labelledby="company-picker-title" className="auth-panel auth-company-panel">
        <p className="auth-brand">JComercy</p>
        <h1 id="company-picker-title">Elige una empresa</h1>
        <p className="auth-intro">Selecciona el negocio que quieres atender.</p>

        {loading && (
          <div aria-label="Buscando tus empresas…" className="company-grid" role="status">
            {[1, 2, 3].map((slot) => (
              <div aria-hidden="true" className="company-skeleton" key={slot}><span /><span /></div>
            ))}
          </div>
        )}

        {loadError && (
          <div className="inline-error auth-load-error" role="alert">
            <p>No pudimos cargar tus empresas. Revisa tu conexión e inténtalo de nuevo.</p>
            <button
              className="small-secondary"
              onClick={() => {
                setLoadError(false)
                setLoading(true)
                setLoadAttempt((attempt) => attempt + 1)
              }}
              type="button"
            >
              Reintentar
            </button>
          </div>
        )}

        {!loading && !loadError && companies?.length === 0 && (
          creatingCompany && createCompany ? (
            <CompanyRegistrationForm
              createCompany={createCompany}
              onCancel={() => setCreatingCompany(false)}
              onCreated={() => {
                setCreatingCompany(false)
                setCompanyCreated(true)
                setLoading(true)
                setLoadAttempt((attempt) => attempt + 1)
              }}
            />
          ) : (
            <div className="auth-empty-state">
              {companyCreated ? <p role="status">Empresa creada. Ya puedes entrar.</p> : createCompany ? <><p>Aún no tienes una empresa registrada.</p><p>Registra tu empresa para empezar.</p></> : <><p>Todavía no tienes acceso a ninguna empresa.</p><p>Pide a tu administrador que te invite.</p></>}
              {createCompany && <button className="button button-primary auth-submit" onClick={() => setCreatingCompany(true)} type="button">Crear empresa</button>}
            </div>
          )
        )}

        {!loading && !loadError && companies && companies.length > 0 && (
          <ul aria-label="Empresas disponibles" className="company-grid">
            {companies.map((company) => (
              <CompanyTile
                blocked={Boolean(enteringId)}
                company={company}
                activationError={activationErrors[company.publicCompanyId] ?? ''}
                activating={activatingId === company.publicCompanyId}
                entering={enteringId === company.publicCompanyId}
                key={company.publicCompanyId}
                onPick={pick}
                onActivate={activateCompany && company.relationship === 'OWNER' && company.status !== 'ACTIVE'
                  ? () => void activate(company)
                  : undefined}
                selected={company.publicCompanyId === selected?.publicCompanyId}
              />
            ))}
          </ul>
        )}

        {activationNotice && <p className="auth-success" role="status">{activationNotice}</p>}

        {selected && (
          <form className="company-password-panel" onSubmit={submitPassword}>
            <div className="auth-field company-password-field">
              <label htmlFor={passwordFieldId}>Contraseña de acceso a {selected.tradeName}</label>
              <input
                ref={passwordRef}
                aria-describedby={passwordError ? passwordErrorId : undefined}
                aria-invalid={passwordError ? 'true' : undefined}
                autoComplete="current-password"
                id={passwordFieldId}
                onChange={(event) => {
                  setPassword(event.target.value)
                  setPasswordError(false)
                  setEntryError('')
                }}
                type="password"
                value={password}
              />
              {passwordError && <span className="auth-field-error" id={passwordErrorId} role="alert">Escribe la contraseña de acceso.</span>}
            </div>
            {entryError && <p className="inline-error company-entry-error" role="alert">{entryError}</p>}
            <button className="button button-primary auth-submit" disabled={Boolean(enteringId)} type="submit">
              {enteringId === selected.publicCompanyId ? <><span aria-hidden="true" className="loading-dot" />Entrando…</> : 'Entrar'}
            </button>
          </form>
        )}

        {!selected && entryError && <p className="inline-error company-entry-error" role="alert">{entryError}</p>}

        <div className="auth-footer">
          <button className="small-secondary auth-sign-out" onClick={() => void signOut()} type="button">Cerrar sesión</button>
        </div>
      </section>
    </main>
  )
}
