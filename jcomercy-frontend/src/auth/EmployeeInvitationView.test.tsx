import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/http'
import type { EmployeeInvitationPreview } from '../api/types'
import type { AccountSession } from './session'
import { EmployeeInvitationView } from './EmployeeInvitationView'

const accountSession: AccountSession = {
  state: 'account', accountId: 'acct_staff', accountToken: 'staff-token', refreshToken: 'refresh', accountExpiresAt: Date.now() + 60_000,
}

function invitation(overrides: Partial<EmployeeInvitationPreview> = {}): EmployeeInvitationPreview {
  return { firstName: 'Luis', companyName: 'Café Laurel', roleNames: ['Personal'], email: 'luis@example.com', accountExists: false, ...overrides }
}

describe('EmployeeInvitationView', () => {
  it('muestra el negocio y pide iniciar sesión con la cuenta existente antes de aceptar', async () => {
    const user = userEvent.setup()
    const loadInvitation = vi.fn().mockResolvedValue(invitation({ accountExists: true }))
    const signIn = vi.fn().mockResolvedValue(accountSession)
    const acceptInvitation = vi.fn().mockResolvedValue(undefined)
    const onAccepted = vi.fn()
    render(<EmployeeInvitationView code="codigo-1" loadInvitation={loadInvitation} acceptInvitation={acceptInvitation} signIn={signIn} onAccepted={onAccepted} />)

    expect(await screen.findByRole('heading', { name: 'Activa tu acceso' })).toBeVisible()
    expect(screen.getByText('Café Laurel')).toBeVisible()
    expect(screen.getByText('Personal')).toBeVisible()
    await user.type(screen.getByLabelText('Contraseña de tu cuenta'), 'clave-cuenta')
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión y activar acceso' }))

    await waitFor(() => expect(acceptInvitation).toHaveBeenCalledWith('codigo-1', undefined, 'staff-token'))
    expect(signIn).toHaveBeenCalledWith({ email: 'luis@example.com', password: 'clave-cuenta' })
    expect(onAccepted).toHaveBeenCalledWith(accountSession)
  })

  it('crea una cuenta para el personal nuevo y activa su membresía antes de entrar', async () => {
    const user = userEvent.setup()
    const acceptInvitation = vi.fn().mockResolvedValue(undefined)
    const signIn = vi.fn().mockResolvedValue(accountSession)
    const onAccepted = vi.fn()
    render(<EmployeeInvitationView
      code="codigo-2"
      loadInvitation={() => Promise.resolve(invitation())}
      acceptInvitation={acceptInvitation}
      signIn={signIn}
      onAccepted={onAccepted}
    />)

    await screen.findByText('Café Laurel')
    await user.type(screen.getByLabelText('Elige una contraseña'), 'clave-nueva-123')
    await user.type(screen.getByLabelText('Confirma tu contraseña'), 'clave-nueva-123')
    await user.click(screen.getByRole('button', { name: 'Crear cuenta y activar acceso' }))

    await waitFor(() => expect(acceptInvitation).toHaveBeenCalledWith('codigo-2', 'clave-nueva-123'))
    expect(signIn).toHaveBeenCalledWith({ email: 'luis@example.com', password: 'clave-nueva-123' })
    expect(onAccepted).toHaveBeenCalledWith(accountSession)
  })

  it('no acepta la invitación si las contraseñas no coinciden', async () => {
    const acceptInvitation = vi.fn()
    render(<EmployeeInvitationView
      code="codigo-3"
      loadInvitation={() => Promise.resolve(invitation())}
      acceptInvitation={acceptInvitation}
      signIn={vi.fn()}
      onAccepted={vi.fn()}
    />)

    await screen.findByText('Café Laurel')
    fireEvent.change(screen.getByLabelText('Elige una contraseña'), { target: { value: 'clave-nueva-123' } })
    fireEvent.change(screen.getByLabelText('Confirma tu contraseña'), { target: { value: 'otra-clave' } })
    await userEvent.setup().click(screen.getByRole('button', { name: 'Crear cuenta y activar acceso' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Las contraseñas no coinciden.')
    expect(acceptInvitation).not.toHaveBeenCalled()
  })

  it('si el acceso se creó pero falla el inicio de sesión, ofrece volver al login sin reusar el enlace', async () => {
    const user = userEvent.setup()
    const acceptInvitation = vi.fn().mockResolvedValue(undefined)
    const signIn = vi.fn().mockRejectedValue(new Error('red'))
    render(<EmployeeInvitationView
      code="codigo-4"
      loadInvitation={() => Promise.resolve(invitation())}
      acceptInvitation={acceptInvitation}
      signIn={signIn}
      onAccepted={vi.fn()}
    />)

    await screen.findByText('Café Laurel')
    await user.type(screen.getByLabelText('Elige una contraseña'), 'clave-nueva-123')
    await user.type(screen.getByLabelText('Confirma tu contraseña'), 'clave-nueva-123')
    await user.click(screen.getByRole('button', { name: 'Crear cuenta y activar acceso' }))

    expect(await screen.findByText('Tu acceso ya quedó activado. Inicia sesión con el correo de la invitación.')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Ir a iniciar sesión' })).toHaveAttribute('href', '/')
    expect(acceptInvitation).toHaveBeenCalledOnce()
  })

  it('explica cómo recuperar una invitación vencida o inválida', async () => {
    render(<EmployeeInvitationView
      code="caducado"
      loadInvitation={vi.fn().mockRejectedValue(new ApiError(404, 'NOT_FOUND', 'No encontrado'))}
      acceptInvitation={vi.fn()}
      signIn={vi.fn()}
      onAccepted={vi.fn()}
    />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Este enlace ya no está disponible. Pide que te envíen una invitación nueva.')
  })
})
