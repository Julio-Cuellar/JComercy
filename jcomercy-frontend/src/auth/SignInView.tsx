import { useId, useRef, useState, type FormEvent } from 'react'
import { ApiError, NetworkError } from '../api/http'
import type { LoginRequest } from '../api/types'
import './auth.css'

export interface SignInViewProps {
  signIn: (credentials: LoginRequest) => Promise<void>
}

export function SignInView({ signIn }: SignInViewProps) {
  const id = useId()
  const emailId = `${id}-email`
  const passwordId = `${id}-password`
  const emailErrorId = `${id}-email-error`
  const passwordErrorId = `${id}-password-error`
  const passwordRef = useRef<HTMLInputElement>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [emailError, setEmailError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [requestError, setRequestError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return

    const nextEmailError = email.trim() ? '' : 'Escribe tu correo.'
    const nextPasswordError = password ? '' : 'Escribe tu contraseña.'
    setEmailError(nextEmailError)
    setPasswordError(nextPasswordError)
    setRequestError('')
    if (nextEmailError || nextPasswordError) return

    setLoading(true)
    try {
      await signIn({ email: email.trim(), password })
    } catch (failure) {
      if (failure instanceof ApiError && (failure.status === 400 || failure.status === 401)) {
        setRequestError('El correo o la contraseña no coinciden. Revísalos e inténtalo de nuevo.')
      } else if (failure instanceof NetworkError) {
        setRequestError('No pudimos conectarnos. Revisa tu conexión e inténtalo de nuevo.')
      } else {
        setRequestError('No pudimos iniciar sesión. Inténtalo de nuevo en un momento.')
      }
      setPassword('')
      passwordRef.current?.focus()
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <section aria-labelledby={`${id}-title`} className="auth-panel">
        <p className="auth-brand">JComercy</p>
        <h1 id={`${id}-title`}>Inicia sesión</h1>
        <p className="auth-intro">Entra para seguir con la operación de tu negocio.</p>

        <form className="auth-form" noValidate onSubmit={submit}>
          <div className="auth-field">
            <label htmlFor={emailId}>Correo</label>
            <input
              autoComplete="username"
              aria-describedby={emailError ? emailErrorId : undefined}
              aria-invalid={emailError ? 'true' : undefined}
              id={emailId}
              name="email"
              onChange={(event) => {
                setEmail(event.target.value)
                setEmailError('')
                setRequestError('')
              }}
              type="email"
              value={email}
            />
            {emailError && <span className="auth-field-error" id={emailErrorId} role="alert">{emailError}</span>}
          </div>

          <div className="auth-field">
            <label htmlFor={passwordId}>Contraseña</label>
            <input
              ref={passwordRef}
              autoComplete="current-password"
              aria-describedby={passwordError ? passwordErrorId : undefined}
              aria-invalid={passwordError ? 'true' : undefined}
              id={passwordId}
              name="password"
              onChange={(event) => {
                setPassword(event.target.value)
                setPasswordError('')
                setRequestError('')
              }}
              type="password"
              value={password}
            />
            {passwordError && <span className="auth-field-error" id={passwordErrorId} role="alert">{passwordError}</span>}
          </div>

          {requestError && <p className="inline-error auth-request-error" role="alert">{requestError}</p>}
          <button className="button button-primary auth-submit" disabled={loading} type="submit">
            {loading ? <><span aria-hidden="true" className="loading-dot" />Entrando…</> : 'Entrar'}
          </button>
        </form>
      </section>
    </main>
  )
}
