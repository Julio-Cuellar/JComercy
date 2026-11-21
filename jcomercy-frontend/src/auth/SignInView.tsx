import { useId, useRef, useState, type FormEvent } from 'react'
import { ApiError, NetworkError } from '../api/http'
import type { AccountRegistrationRequest, LoginRequest } from '../api/types'
import './auth.css'

export interface SignInViewProps {
  signIn: (credentials: LoginRequest) => Promise<void>
  register?: (request: AccountRegistrationRequest) => Promise<void>
  continueToCompany?: (credentials: LoginRequest) => Promise<void>
}

type RegistrationFields = AccountRegistrationRequest['owner'] & { name: string }

const emptyRegistration: RegistrationFields = {
  name: '', firstName: '', lastName: '', birthDate: '', rfc: '', phoneNumber: '',
  email: '', state: '', address: '', password: '',
}

export function SignInView({ signIn, register, continueToCompany }: SignInViewProps) {
  const id = useId()
  const [view, setView] = useState<'signin' | 'register'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [emailError, setEmailError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [requestError, setRequestError] = useState('')
  const [registration, setRegistration] = useState(emptyRegistration)
  const [registrationError, setRegistrationError] = useState('')
  const [continueError, setContinueError] = useState('')
  const [registrationDone, setRegistrationDone] = useState(false)
  const [loading, setLoading] = useState(false)
  const passwordRef = useRef<HTMLInputElement>(null)

  async function submitSignIn(event: FormEvent<HTMLFormElement>) {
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

  async function submitRegistration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return
    setRegistrationError('')
    setLoading(true)
    try {
      const { name, ...owner } = registration
      if (!register) return
      await register({ name: name.trim(), owner: { ...owner, firstName: owner.firstName.trim(), lastName: owner.lastName.trim(), rfc: owner.rfc.trim().toUpperCase(), email: owner.email.trim() } })
      setRegistrationDone(true)
      setEmail(owner.email.trim())
      if (continueToCompany) await continueAfterRegistration()
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 409) {
        setRegistrationError('Ya existe una cuenta con ese correo o RFC. Revisa los datos o inicia sesión.')
      } else if (failure instanceof ApiError && failure.status === 400) {
        setRegistrationError('Revisa los datos: completa los campos y usa un RFC válido y una contraseña de al menos 8 caracteres.')
      } else if (failure instanceof NetworkError) {
        setRegistrationError('No pudimos conectarnos. Revisa tu conexión e inténtalo de nuevo.')
      } else {
        setRegistrationError('No pudimos crear la cuenta. Revisa tus datos e inténtalo de nuevo.')
      }
    } finally {
      setLoading(false)
    }
  }

  async function continueAfterRegistration() {
    if (!continueToCompany || loading) return
    setLoading(true)
    setContinueError('')
    try {
      await continueToCompany({ email: registration.email.trim(), password: registration.password })
    } catch {
      setContinueError('Tu cuenta ya está creada. No pudimos iniciar sesión para seguir con tu empresa. Inténtalo otra vez o vuelve al acceso.')
    } finally {
      setLoading(false)
    }
  }

  function updateRegistration(field: keyof RegistrationFields, value: string) {
    setRegistration((current) => ({ ...current, [field]: value }))
    setRegistrationError('')
  }

  function registrationField(field: keyof RegistrationFields, label: string, type = 'text', autoComplete?: string) {
    const fieldId = `${id}-register-${field}`
    return (
      <div className="auth-field" key={field}>
        <label htmlFor={fieldId}>{label}</label>
        <input
          autoComplete={autoComplete}
          id={fieldId}
          maxLength={field === 'rfc' ? 13 : undefined}
          minLength={field === 'rfc' ? 12 : field === 'password' ? 8 : undefined}
          name={field}
          onChange={(event) => updateRegistration(field, event.target.value)}
          required
          type={type}
          value={registration[field]}
        />
      </div>
    )
  }

  return (
    <main className="auth-page">
      <section aria-labelledby={`${id}-title`} className={`auth-panel${view === 'register' ? ' auth-register-panel' : ''}`}>
        <p className="auth-brand">JComercy</p>
        {view === 'signin' ? (
          <>
            <h1 id={`${id}-title`}>Inicia sesión</h1>
            <p className="auth-intro">Entra para seguir con la operación de tu negocio.</p>
            {registrationDone && <p className="auth-success" role="status">Cuenta creada. Inicia sesión para continuar con el registro de tu empresa.</p>}
            <form className="auth-form" noValidate onSubmit={submitSignIn}>
              <div className="auth-field">
                <label htmlFor={`${id}-email`}>Correo</label>
                <input autoComplete="username" aria-describedby={emailError ? `${id}-email-error` : undefined} aria-invalid={emailError ? 'true' : undefined} id={`${id}-email`} name="email" onChange={(event) => { setEmail(event.target.value); setEmailError(''); setRequestError('') }} type="email" value={email} />
                {emailError && <span className="auth-field-error" id={`${id}-email-error`} role="alert">{emailError}</span>}
              </div>
              <div className="auth-field">
                <label htmlFor={`${id}-password`}>Contraseña</label>
                <input ref={passwordRef} autoComplete="current-password" aria-describedby={passwordError ? `${id}-password-error` : undefined} aria-invalid={passwordError ? 'true' : undefined} id={`${id}-password`} name="password" onChange={(event) => { setPassword(event.target.value); setPasswordError(''); setRequestError('') }} type="password" value={password} />
                {passwordError && <span className="auth-field-error" id={`${id}-password-error`} role="alert">{passwordError}</span>}
              </div>
              {requestError && <p className="inline-error auth-request-error" role="alert">{requestError}</p>}
              <button className="button button-primary auth-submit" disabled={loading} type="submit">{loading ? <><span aria-hidden="true" className="loading-dot" />Entrando…</> : 'Entrar'}</button>
            </form>
            {register && <p className="auth-switch">¿Aún no tienes cuenta? <button className="auth-link" onClick={() => { setView('register'); setRequestError('') }} type="button">Crear cuenta</button></p>}
          </>
        ) : (
          <>
            <h1 id={`${id}-title`}>Crea tu cuenta</h1>
            <p className="auth-intro">Completa los datos de la cuenta y de la persona titular.</p>
            {registrationDone ? (
              <div className="auth-form">
                <p className="auth-success" role="status">Cuenta creada. Vamos a preparar el registro de tu empresa.</p>
                {continueError && <p className="inline-error auth-request-error" role="alert">{continueError}</p>}
                {continueToCompany && <button className="button button-primary auth-submit" disabled={loading} onClick={() => void continueAfterRegistration()} type="button">{loading ? <><span aria-hidden="true" className="loading-dot" />Continuando…</> : 'Continuar con mi empresa'}</button>}
                <button className="auth-link auth-back" onClick={() => { setView('signin'); setRegistrationError('') }} type="button">Volver al acceso</button>
              </div>
            ) : <form className="auth-form auth-registration-form" onSubmit={submitRegistration}>
              {registrationField('name', 'Nombre de la cuenta', 'text', 'organization')}
              {registrationField('firstName', 'Nombre', 'text', 'given-name')}
              {registrationField('lastName', 'Apellidos', 'text', 'family-name')}
              {registrationField('birthDate', 'Fecha de nacimiento', 'date', 'bday')}
              {registrationField('rfc', 'RFC')}
              {registrationField('phoneNumber', 'Teléfono', 'tel', 'tel')}
              {registrationField('email', 'Correo', 'email', 'email')}
              {registrationField('state', 'Estado', 'text', 'address-level1')}
              <div className="auth-field auth-registration-wide">
                <label htmlFor={`${id}-register-address`}>Domicilio</label>
                <input autoComplete="street-address" id={`${id}-register-address`} name="address" onChange={(event) => updateRegistration('address', event.target.value)} required value={registration.address} />
              </div>
              <div className="auth-field auth-registration-wide">
                <label htmlFor={`${id}-register-password`}>Contraseña</label>
                <input autoComplete="new-password" id={`${id}-register-password`} minLength={8} name="password" onChange={(event) => updateRegistration('password', event.target.value)} required type="password" value={registration.password} />
                <span className="auth-field-hint">Usa al menos 8 caracteres.</span>
              </div>
              {registrationError && <p className="inline-error auth-request-error auth-registration-wide" role="alert">{registrationError}</p>}
              <button className="button button-primary auth-submit auth-registration-wide" disabled={loading} type="submit">{loading ? <><span aria-hidden="true" className="loading-dot" />Creando cuenta…</> : 'Crear cuenta'}</button>
            </form>}
            {!registrationDone && <button className="auth-link auth-back" onClick={() => { setView('signin'); setRegistrationError('') }} type="button">Volver a iniciar sesión</button>}
          </>
        )}
      </section>
    </main>
  )
}
