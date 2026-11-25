import { useEffect, useId, useState, type FormEvent } from 'react'
import { ApiError, NetworkError } from '../api/http'
import type { EmployeeInvitationPreview } from '../api/types'
import type { AccountSession } from './session'
import './auth.css'

export interface EmployeeInvitationViewProps {
  code: string
  loadInvitation: (code: string) => Promise<EmployeeInvitationPreview>
  acceptInvitation: (code: string, password?: string, accountToken?: string) => Promise<void>
  signIn: (credentials: { email: string; password: string }) => Promise<AccountSession>
  onAccepted: (session: AccountSession) => void
}

function invitationError(failure: unknown): string {
  if (failure instanceof NetworkError) return 'No pudimos conectarnos. Revisa tu conexión e inténtalo de nuevo.'
  if (failure instanceof ApiError && (failure.status === 404 || failure.status === 410)) {
    return 'Este enlace ya no está disponible. Pide que te envíen una invitación nueva.'
  }
  if (failure instanceof ApiError && failure.status === 401) {
    return 'El correo o la contraseña no coinciden. Revísalos e inténtalo de nuevo.'
  }
  if (failure instanceof ApiError && failure.status === 403) {
    return 'Esta invitación corresponde a otra cuenta. Inicia sesión con el correo de la invitación.'
  }
  if (failure instanceof ApiError && failure.status === 422) return failure.message
  return 'No pudimos activar tu acceso. Inténtalo de nuevo o pide que te envíen otra invitación.'
}

export function EmployeeInvitationView({ code, loadInvitation, acceptInvitation, signIn, onAccepted }: EmployeeInvitationViewProps) {
  const id = useId()
  const [preview, setPreview] = useState<EmployeeInvitationPreview | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [requestError, setRequestError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [accountCreated, setAccountCreated] = useState(false)

  useEffect(() => {
    let current = true
    void loadInvitation(code).then((result) => {
      if (current) setPreview(result)
    }).catch((failure: unknown) => {
      if (current) setLoadError(invitationError(failure))
    }).finally(() => {
      if (current) setLoading(false)
    })
    return () => { current = false }
  }, [code, loadInvitation])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!preview || submitting) return
    setRequestError('')
    setPasswordError('')
    if (password.length < 8) {
      setPasswordError('Usa una contraseña de al menos 8 caracteres.')
      return
    }
    if (!preview.accountExists && password !== confirmation) {
      setPasswordError('Las contraseñas no coinciden.')
      return
    }

    setSubmitting(true)
    try {
      let account: AccountSession
      if (preview.accountExists) {
        account = await signIn({ email: preview.email, password })
        await acceptInvitation(code, undefined, account.accountToken)
      } else {
        await acceptInvitation(code, password)
        setAccountCreated(true)
        try {
          account = await signIn({ email: preview.email, password })
        } catch {
          return
        }
      }
      onAccepted(account)
    } catch (failure) {
      setRequestError(invitationError(failure))
      setPassword('')
      setConfirmation('')
    } finally {
      setSubmitting(false)
    }
  }

  const passwordId = `${id}-password`
  const confirmationId = `${id}-confirmation`
  const errorId = `${id}-error`

  return (
    <main className="auth-page">
      <section aria-labelledby={`${id}-title`} className="auth-panel">
        <p className="auth-brand">JComercy</p>
        <h1 id={`${id}-title`}>Activa tu acceso</h1>
        {loading && <p aria-label="Revisando la invitación…" role="status">Revisando la invitación…</p>}
        {loadError && <p className="inline-error" role="alert">{loadError}</p>}
        {preview && (
          <>
            <p className="auth-intro">Hola {preview.firstName}, te invitaron a atender este negocio.</p>
            <dl className="invitation-summary">
              <div><dt>Empresa</dt><dd>{preview.companyName}</dd></div>
              <div><dt>Tu acceso</dt><dd>{preview.roleNames.join(' · ') || 'Personal'}</dd></div>
              <div><dt>Correo</dt><dd>{preview.email}</dd></div>
            </dl>
            {accountCreated ? (
              <div className="auth-form">
                <p role="status">Tu acceso ya quedó activado. Inicia sesión con el correo de la invitación.</p>
                {requestError && <p className="inline-error" role="alert">{requestError}</p>}
                <a className="button button-primary auth-submit" href="/">Ir a iniciar sesión</a>
              </div>
            ) : <form className="auth-form" onSubmit={(event) => void submit(event)}>
              {preview.accountExists ? (
                <div className="auth-field">
                  <label htmlFor={passwordId}>Contraseña de tu cuenta</label>
                  <input autoComplete="current-password" id={passwordId} onChange={(event) => setPassword(event.target.value)} type="password" value={password} />
                </div>
              ) : (
                <>
                  <div className="auth-field">
                    <label htmlFor={passwordId}>Elige una contraseña</label>
                    <input autoComplete="new-password" id={passwordId} onChange={(event) => setPassword(event.target.value)} type="password" value={password} />
                  </div>
                  <div className="auth-field">
                    <label htmlFor={confirmationId}>Confirma tu contraseña</label>
                    <input autoComplete="new-password" id={confirmationId} onChange={(event) => setConfirmation(event.target.value)} type="password" value={confirmation} />
                  </div>
                </>
              )}
              {passwordError && <p className="auth-field-error" id={errorId} role="alert">{passwordError}</p>}
              {requestError && <p className="inline-error" role="alert">{requestError}</p>}
              <button className="button button-primary auth-submit" disabled={submitting} type="submit">
                {submitting ? 'Activando acceso…' : preview.accountExists ? 'Iniciar sesión y activar acceso' : 'Crear cuenta y activar acceso'}
              </button>
            </form>}
          </>
        )}
      </section>
    </main>
  )
}
