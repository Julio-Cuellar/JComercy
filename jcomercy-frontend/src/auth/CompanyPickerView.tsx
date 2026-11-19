import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { ApiError, NetworkError } from '../api/http'
import type { CompanyAccess } from '../api/types'
import './auth.css'

export interface CompanyPickerViewProps {
  loadCompanies: () => Promise<CompanyAccess[]>
  enter: (companyId: string, password?: string) => Promise<void>
  signOut: () => void | Promise<void>
}

type CompanyRowProps = {
  company: CompanyAccess
  isPrimary: boolean
  isEntering: boolean
  anotherEntryIsLoading: boolean
  onStart: (companyId: string) => void
  onFinish: () => void
  enter: CompanyPickerViewProps['enter']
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

function CompanyRow({ company, isPrimary, isEntering, anotherEntryIsLoading, onStart, onFinish, enter }: CompanyRowProps) {
  const id = useId()
  const passwordId = `${id}-password`
  const passwordErrorId = `${id}-password-error`
  const passwordRef = useRef<HTMLInputElement>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [password, setPassword] = useState('')
  const [passwordError, setPasswordError] = useState(false)
  const [entryError, setEntryError] = useState('')
  const isActive = company.status === 'ACTIVE'

  // Al aparecer, el campo recibe el foco para que se pueda escribir enseguida.
  useEffect(() => {
    if (showPassword) passwordRef.current?.focus()
  }, [showPassword])

  const buttonClass = isPrimary ? 'button button-primary auth-company-action' : 'small-secondary auth-company-action'

  async function attemptEntry(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault()
    if (!isActive || anotherEntryIsLoading) return
    setEntryError('')

    if (company.passwordProtected && !showPassword) {
      // Primero se muestra el campo, sin error: todavía no hay nada mal hecho.
      setShowPassword(true)
      return
    }
    if (company.passwordProtected && !password) {
      setPasswordError(true)
      passwordRef.current?.focus()
      return
    }

    setPasswordError(false)
    onStart(company.publicCompanyId)
    try {
      if (company.passwordProtected) await enter(company.publicCompanyId, password)
      else await enter(company.publicCompanyId)
    } catch (failure) {
      setEntryError(entryErrorMessage(failure))
      if (company.passwordProtected) {
        setPassword('')
        passwordRef.current?.focus()
      }
    } finally {
      onFinish()
    }
  }

  return (
    <li className="company-choice">
      <div className="company-choice-main">
        <div className="company-choice-copy">
          <h2>{company.tradeName}</h2>
          <p>{relationshipLabel(company)}</p>
        </div>
        {!isActive && <span className="status-pill inactive">Inactiva</span>}
        {company.passwordProtected ? (
          <form className="company-entry-form" onSubmit={attemptEntry}>
            {showPassword && (
              <div className="auth-field company-password-field">
                <label htmlFor={passwordId}>Contraseña de acceso a {company.tradeName}</label>
                <input
                  ref={passwordRef}
                  aria-describedby={passwordError ? passwordErrorId : undefined}
                  aria-invalid={passwordError ? 'true' : undefined}
                  autoComplete="current-password"
                  id={passwordId}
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
            )}
            <button
              className={buttonClass}
              disabled={!isActive || anotherEntryIsLoading}
              type="submit"
            >
              {isEntering ? <><span aria-hidden="true" className="loading-dot" />Entrando…</> : `Entrar a ${company.tradeName}`}
            </button>
          </form>
        ) : (
          <button
            className={buttonClass}
            disabled={!isActive || anotherEntryIsLoading}
            onClick={() => void attemptEntry()}
            type="button"
          >
            {isEntering ? <><span aria-hidden="true" className="loading-dot" />Entrando…</> : `Entrar a ${company.tradeName}`}
          </button>
        )}
      </div>
      {!isActive && <p className="company-inactive-note">Esta empresa no está activa. Pide a tu administrador que revise el acceso.</p>}
      {entryError && <p className="inline-error company-entry-error" role="alert">{entryError}</p>}
    </li>
  )
}

export function CompanyPickerView({ loadCompanies, enter, signOut }: CompanyPickerViewProps) {
  const [companies, setCompanies] = useState<CompanyAccess[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [loading, setLoading] = useState(true)
  const [enteringId, setEnteringId] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)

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

  const primaryCompanyId = companies?.find((company) => company.status === 'ACTIVE')?.publicCompanyId

  return (
    <main className="auth-page">
      <section aria-labelledby="company-picker-title" className="auth-panel auth-company-panel">
        <p className="auth-brand">JComercy</p>
        <h1 id="company-picker-title">Elige una empresa</h1>
        <p className="auth-intro">Selecciona el negocio que quieres atender.</p>

        {loading && (
          <div aria-label="Buscando tus empresas…" className="auth-company-loading" role="status">
            <div aria-hidden="true" className="skeleton-row"><span /><span /><span /></div>
            <div aria-hidden="true" className="skeleton-row"><span /><span /><span /></div>
          </div>
        )}

        {loadError && (
          <div className="inline-error auth-load-error" role="alert">
            <p>No pudimos cargar tus empresas. Revisa tu conexión e inténtalo de nuevo.</p>
            <button className="small-secondary" onClick={() => {
              setLoadError(false)
              setLoading(true)
              setLoadAttempt((attempt) => attempt + 1)
            }} type="button">Reintentar</button>
          </div>
        )}

        {!loading && !loadError && companies?.length === 0 && (
          <div className="auth-empty-state">
            <p>Todavía no tienes acceso a ninguna empresa.</p>
            <p>Pide a tu administrador que te invite.</p>
          </div>
        )}

        {!loading && !loadError && companies && companies.length > 0 && (
          <ul aria-label="Empresas disponibles" className="company-choice-list">
            {companies.map((company) => (
              <CompanyRow
                anotherEntryIsLoading={Boolean(enteringId)}
                company={company}
                enter={enter}
                isEntering={enteringId === company.publicCompanyId}
                isPrimary={company.publicCompanyId === primaryCompanyId}
                key={company.publicCompanyId}
                onFinish={() => setEnteringId('')}
                onStart={(companyId) => setEnteringId(companyId)}
              />
            ))}
          </ul>
        )}

        <div className="auth-footer">
          <button className="small-secondary auth-sign-out" onClick={() => void signOut()} type="button">Cerrar sesión</button>
        </div>
      </section>
    </main>
  )
}
