import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ApiError, NetworkError } from '../api/http'
import { SignInView } from './SignInView'

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise
  })
  return { promise, resolve }
}

describe('SignInView', () => {
  it('permite crear una cuenta inicial y confirma que ya puede iniciar sesión', async () => {
    const user = userEvent.setup()
    const register = vi.fn().mockResolvedValue(undefined)
    const continueToCompany = vi.fn().mockResolvedValue(undefined)
    render(<SignInView signIn={vi.fn()} register={register} continueToCompany={continueToCompany} />)

    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))
    await user.type(screen.getByRole('textbox', { name: 'Nombre de la cuenta' }), 'Café Laurel')
    await user.type(screen.getByRole('textbox', { name: 'Nombre' }), 'Ana')
    await user.type(screen.getByRole('textbox', { name: 'Apellidos' }), 'López')
    await user.type(screen.getByLabelText('Fecha de nacimiento'), '1990-04-18')
    await user.type(screen.getByRole('textbox', { name: 'RFC' }), 'LOAA900418ABC')
    await user.type(screen.getByRole('textbox', { name: 'Teléfono' }), '5512345678')
    await user.type(screen.getByRole('textbox', { name: 'Correo' }), 'ana@example.com')
    await user.type(screen.getByRole('textbox', { name: 'Estado' }), 'CDMX')
    await user.type(screen.getByRole('textbox', { name: 'Domicilio' }), 'Calle Uno 12')
    await user.type(screen.getByLabelText('Contraseña'), 'clave-segura')
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    await waitFor(() => expect(register).toHaveBeenCalledWith({
      name: 'Café Laurel',
      owner: {
        firstName: 'Ana', lastName: 'López', birthDate: '1990-04-18', rfc: 'LOAA900418ABC',
        phoneNumber: '5512345678', email: 'ana@example.com', state: 'CDMX', address: 'Calle Uno 12', password: 'clave-segura',
      },
    }))
    expect(await screen.findByRole('status')).toHaveTextContent('Cuenta creada. Vamos a preparar el registro de tu empresa.')
    expect(continueToCompany).toHaveBeenCalledWith({ email: 'ana@example.com', password: 'clave-segura' })
    await user.click(screen.getByRole('button', { name: 'Volver al acceso' }))
    expect(screen.getByRole('heading', { name: 'Inicia sesión' })).toBeVisible()
  })

  it('muestra campos etiquetados y una sola acción principal; permite enviar con Enter', async () => {
    const user = userEvent.setup()
    const signIn = vi.fn().mockResolvedValue(undefined)
    render(<SignInView signIn={signIn} />)

    const email = screen.getByRole('textbox', { name: 'Correo' })
    const password = screen.getByLabelText('Contraseña')
    expect(email).toHaveAttribute('type', 'email')
    expect(email).toHaveAttribute('autocomplete', 'username')
    expect(password).toHaveAttribute('type', 'password')
    expect(password).toHaveAttribute('autocomplete', 'current-password')
    expect(screen.getAllByRole('button', { name: 'Entrar' })).toHaveLength(1)
    expect(screen.getByRole('heading')).toBeVisible()

    await user.type(email, 'caja@cafelaurel.com')
    await user.type(password, 'clave-segura')
    await user.keyboard('{Enter}')

    await waitFor(() => expect(signIn).toHaveBeenCalledWith({
      email: 'caja@cafelaurel.com',
      password: 'clave-segura',
    }))
  })

  it('valida ambos campos con mensajes enlazados y no llama al inicio de sesión', async () => {
    const user = userEvent.setup()
    const signIn = vi.fn().mockResolvedValue(undefined)
    render(<SignInView signIn={signIn} />)

    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    const email = screen.getByRole('textbox', { name: 'Correo' })
    const password = screen.getByLabelText('Contraseña')
    const emailError = screen.getByText('Escribe tu correo.')
    const passwordError = screen.getByText('Escribe tu contraseña.')
    expect(emailError.id).not.toBe('')
    expect(passwordError.id).not.toBe('')
    expect(email).toHaveAttribute('aria-invalid', 'true')
    expect(password).toHaveAttribute('aria-invalid', 'true')
    expect(email.getAttribute('aria-describedby')).toContain(emailError.id)
    expect(password.getAttribute('aria-describedby')).toContain(passwordError.id)
    expect(signIn).not.toHaveBeenCalled()
  })

  it('mantiene los valores y evita un segundo envío mientras inicia sesión', async () => {
    const user = userEvent.setup()
    const request = deferred<void>()
    const signIn = vi.fn(() => request.promise)
    render(<SignInView signIn={signIn} />)

    const email = screen.getByRole('textbox', { name: 'Correo' })
    const password = screen.getByLabelText('Contraseña')
    await user.type(email, 'dueña@cafelaurel.com')
    await user.type(password, 'clave-123')
    await user.keyboard('{Enter}')

    const loadingButton = await screen.findByRole('button', { name: 'Entrando…' })
    expect(loadingButton).toBeDisabled()
    expect(email).toHaveValue('dueña@cafelaurel.com')
    expect(password).toHaveValue('clave-123')

    await user.click(password)
    await user.keyboard('{Enter}')
    expect(signIn).toHaveBeenCalledTimes(1)

    request.resolve(undefined)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled())
  })

  it.each([400, 401])('explica credenciales incorrectas para ApiError %i sin mostrar detalles técnicos', async (status) => {
    const user = userEvent.setup()
    const passwordValue = 'clave-secreta'
    const signIn = vi.fn().mockRejectedValue(new ApiError(status, 'LOGIN_FAILED', `${status} LOGIN_FAILED ${passwordValue}`))
    render(<SignInView signIn={signIn} />)

    const email = screen.getByRole('textbox', { name: 'Correo' })
    const password = screen.getByLabelText('Contraseña')
    await user.type(email, 'caja@cafelaurel.com')
    await user.type(password, passwordValue)
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('El correo o la contraseña no coinciden. Revísalos e inténtalo de nuevo.')
    expect(alert).not.toHaveTextContent(String(status))
    expect(alert).not.toHaveTextContent('ApiError')
    expect(alert).not.toHaveTextContent('LOGIN_FAILED')
    expect(alert).not.toHaveTextContent(passwordValue)
    expect(email).toHaveValue('caja@cafelaurel.com')
    expect(password).toHaveValue('')
    expect(password).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled()
  })

  it('explica un problema de conexión sin revelar el error y devuelve el foco al campo de contraseña', async () => {
    const user = userEvent.setup()
    const signIn = vi.fn().mockRejectedValue(new NetworkError())
    render(<SignInView signIn={signIn} />)
    const email = screen.getByRole('textbox', { name: 'Correo' })
    const password = screen.getByLabelText('Contraseña')
    await user.type(email, 'caja@cafelaurel.com')
    await user.type(password, 'clave-secreta')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('No pudimos conectarnos. Revisa tu conexión e inténtalo de nuevo.')
    expect(alert).not.toHaveTextContent('NetworkError')
    expect(alert).not.toHaveTextContent('clave-secreta')
    expect(email).toHaveValue('caja@cafelaurel.com')
    expect(password).toHaveValue('')
    expect(password).toHaveFocus()
  })

  it('usa un mensaje general para otros errores y restaura el botón', async () => {
    const user = userEvent.setup()
    const signIn = vi.fn().mockRejectedValue(new Error('detalle interno'))
    render(<SignInView signIn={signIn} />)
    await user.type(screen.getByRole('textbox', { name: 'Correo' }), 'caja@cafelaurel.com')
    await user.type(screen.getByLabelText('Contraseña'), 'clave-secreta')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('No pudimos iniciar sesión. Inténtalo de nuevo en un momento.')
    expect(alert).not.toHaveTextContent('detalle interno')
    expect(alert).not.toHaveTextContent('clave-secreta')
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled()
    expect(screen.getByLabelText('Contraseña')).toHaveFocus()
  })
})
