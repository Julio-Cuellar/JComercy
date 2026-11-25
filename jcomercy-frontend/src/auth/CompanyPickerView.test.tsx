import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ApiError, NetworkError } from '../api/http'
import type { CompanyAccess, CompanyOnboardingRequest } from '../api/types'
import { CompanyPickerView } from './CompanyPickerView'

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise
  })
  return { promise, resolve }
}

function company(overrides: Partial<CompanyAccess> = {}): CompanyAccess {
  return {
    publicCompanyId: 'empresa-1',
    tradeName: 'Café Laurel',
    status: 'ACTIVE',
    relationship: 'OWNER',
    roles: [],
    passwordProtected: false,
    ...overrides,
  }
}

function renderPicker(companies: CompanyAccess[] = []) {
  const loadCompanies = vi.fn().mockResolvedValue(companies)
  const enter = vi.fn().mockResolvedValue(undefined)
  const signOut = vi.fn()
  const view = render(<CompanyPickerView loadCompanies={loadCompanies} enter={enter} signOut={signOut} />)
  return { ...view, loadCompanies, enter, signOut }
}

describe('CompanyPickerView', () => {
  it('permite registrar la empresa propia y muestra el acceso después de crearla', async () => {
    const user = userEvent.setup()
    let companies: CompanyAccess[] = []
    const loadCompanies = vi.fn(async () => companies)
    const createCompany = vi.fn(async (_request: CompanyOnboardingRequest) => {
      companies = [company()]
    })
    render(<CompanyPickerView loadCompanies={loadCompanies} createCompany={createCompany} enter={vi.fn()} signOut={vi.fn()} />)

    await screen.findByText('Aún no tienes una empresa registrada.')
    await user.click(screen.getByRole('button', { name: 'Crear empresa' }))
    await user.type(screen.getByRole('textbox', { name: 'Nombre comercial' }), 'Café Laurel')
    await user.type(screen.getByRole('textbox', { name: 'Razón social' }), 'Café Laurel SA')
    await user.type(screen.getByRole('textbox', { name: 'RFC' }), 'CAL900101AA1')
    await user.type(screen.getByRole('textbox', { name: 'Régimen fiscal' }), '601')
    await user.type(screen.getByLabelText('Fecha de constitución'), '2020-01-15')
    await user.type(screen.getByRole('textbox', { name: 'Teléfono' }), '5512345678')
    await user.type(screen.getByRole('textbox', { name: 'Correo de la empresa' }), 'hola@cafelaurel.com')
    await user.type(screen.getByRole('textbox', { name: 'Calle' }), 'Reforma')
    await user.type(screen.getByRole('textbox', { name: 'Número exterior' }), '100')
    await user.type(screen.getByRole('textbox', { name: 'Colonia' }), 'Juárez')
    await user.type(screen.getByRole('textbox', { name: 'Código postal' }), '06600')
    await user.type(screen.getByRole('textbox', { name: 'Municipio o alcaldía' }), 'Cuauhtémoc')
    await user.type(screen.getByRole('textbox', { name: 'Estado' }), 'CDMX')
    await user.clear(screen.getByRole('textbox', { name: 'País' }))
    await user.type(screen.getByRole('textbox', { name: 'País' }), 'México')
    await user.click(screen.getByRole('checkbox', { name: 'Esta matriz cuenta con almacén propio' }))
    await user.click(screen.getByRole('button', { name: 'Crear empresa' }))

    await waitFor(() => expect(createCompany).toHaveBeenCalledWith(expect.objectContaining({
      company: expect.objectContaining({ tradeName: 'Café Laurel', legalName: 'Café Laurel SA', rfc: 'CAL900101AA1',
        fiscalAddress: expect.objectContaining({ calle: 'Reforma', codigoPostal: '06600', pais: 'México' }) }),
      headOffice: expect.objectContaining({ name: 'Café Laurel', phoneNumber: '5512345678', address: expect.objectContaining({ calle: 'Reforma' }) }),
      hasOwnWarehouse: true,
    })))
    expect(await screen.findByText('Café Laurel')).toBeVisible()
    expect(loadCompanies).toHaveBeenCalledTimes(2)
  })

  it('anuncia la carga con nombre accesible y permite cerrar sesión durante ella', async () => {
    const request = deferred<CompanyAccess[]>()
    const loadCompanies = vi.fn(() => request.promise)
    const signOut = vi.fn()
    render(<CompanyPickerView loadCompanies={loadCompanies} enter={vi.fn()} signOut={signOut} />)

    expect(screen.getByRole('status', { name: 'Buscando tus empresas…' })).toBeVisible()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Cerrar sesión' }))
    expect(signOut).toHaveBeenCalledTimes(1)
    request.resolve([])
    await screen.findByText('Todavía no tienes acceso a ninguna empresa.')
  })

  it.each([
    ['ApiError', new ApiError(500, 'SERVICE_UNAVAILABLE', '500 SERVICE_UNAVAILABLE')],
    ['NetworkError', new NetworkError()],
  ])('muestra un error legible al cargar empresas con %s y permite reintentar', async (_kind, failure) => {
    const user = userEvent.setup()
    const loadCompanies = vi.fn()
      .mockRejectedValueOnce(failure)
      .mockResolvedValueOnce([company()])
    render(<CompanyPickerView loadCompanies={loadCompanies} enter={vi.fn()} signOut={vi.fn()} />)

    const alert = await screen.findByRole('alert')
    expect(alert.textContent?.trim()).toMatch(/[.!?]/)
    expect(alert).not.toHaveTextContent(/ApiError|NetworkError|SERVICE_UNAVAILABLE|500/)
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeVisible()
    await user.click(within(alert).getByRole('button', { name: 'Reintentar' }))

    expect(loadCompanies).toHaveBeenCalledTimes(2)
    expect(await screen.findByText('Café Laurel')).toBeVisible()
  })

  it('presenta la lista vacía como invitación y ofrece cerrar sesión, sin alerta', async () => {
    const user = userEvent.setup()
    const { signOut } = renderPicker([])

    expect(await screen.findByText('Todavía no tienes acceso a ninguna empresa.')).toBeVisible()
    expect(screen.getByText('Pide a tu administrador que te invite.')).toBeVisible()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }))
    expect(signOut).toHaveBeenCalledTimes(1)
  })

  it('muestra el nombre comercial y traduce relación y roles a lenguaje cotidiano', async () => {
    renderPicker([
      company(),
      company({ publicCompanyId: 'empresa-2', tradeName: 'Pan del Centro', relationship: 'MEMBER', roles: ['STAFF'] }),
      company({ publicCompanyId: 'empresa-3', tradeName: 'Mercado Norte', relationship: 'MEMBER', roles: ['BRANCH_MANAGER'] }),
      company({ publicCompanyId: 'empresa-4', tradeName: 'Tienda Sur', relationship: 'MEMBER', roles: ['COMPANY_ADMIN'] }),
      company({ publicCompanyId: 'empresa-5', tradeName: 'Bodega Uno', relationship: 'MEMBER', roles: ['JEFE_DE_TIENDA'] }),
    ])

    expect(await screen.findByText('Café Laurel')).toBeVisible()
    expect(screen.getByText('Eres dueño o dueña')).toBeVisible()
    expect(screen.getByText('Personal')).toBeVisible()
    expect(screen.getByText('Encargado de sucursal')).toBeVisible()
    expect(screen.getByText('Administrador')).toBeVisible()
    expect(screen.getByText('Jefe de tienda')).toBeVisible()
    expect(screen.queryByText('COMPANY_ADMIN')).not.toBeInTheDocument()
  })

  it('humaniza cualquier rol sin traducción propia y nunca muestra códigos', async () => {
    renderPicker([
      company({ publicCompanyId: 'e-1', tradeName: 'Uno', relationship: 'MEMBER', roles: ['AUDITOR'] }),
      company({ publicCompanyId: 'e-2', tradeName: 'Dos', relationship: 'MEMBER', roles: ['CROSS_BRANCH_VIEWER'] }),
      company({ publicCompanyId: 'e-3', tradeName: 'Tres', relationship: 'MEMBER', roles: ['STAFF', 'ROL_NUEVO_DE_PRUEBA'] }),
    ])

    expect(await screen.findByText('Uno')).toBeVisible()
    expect(screen.getByText('Auditor')).toBeVisible()
    expect(screen.getByText('Consulta de varias sucursales')).toBeVisible()
    expect(screen.getByText('Personal · Rol nuevo de prueba')).toBeVisible()
    expect(screen.queryByText(/[A-Z]{2,}_[A-Z]{2,}/)).not.toBeInTheDocument()
  })

  it('solo marca la empresa inactiva: las activas no llevan etiqueta', async () => {
    renderPicker([
      company({ publicCompanyId: 'e-1', tradeName: 'Abierta' }),
      company({ publicCompanyId: 'e-2', tradeName: 'Cerrada', status: 'INACTIVE' }),
    ])

    expect(await screen.findByText('Abierta')).toBeVisible()
    expect(screen.queryByText('Activa')).not.toBeInTheDocument()
    expect(screen.getByText('Inactiva')).toBeVisible()
  })

  it('permite al dueño activar su empresa desde el selector y vuelve a cargar el estado', async () => {
    const user = userEvent.setup()
    let status = 'CONFIGURING'
    const owned = () => [company({ status })]
    const loadCompanies = vi.fn(async () => owned())
    const activateCompany = vi.fn(async () => { status = 'ACTIVE' })
    render(<CompanyPickerView
      activateCompany={activateCompany}
      enter={vi.fn()}
      loadCompanies={loadCompanies}
      signOut={vi.fn()}
    />)

    await screen.findByText('Café Laurel')
    await user.click(screen.getByRole('button', { name: 'Activar empresa' }))

    expect(activateCompany).toHaveBeenCalledWith('empresa-1')
    expect(await screen.findByRole('button', { name: 'Entrar a Café Laurel' })).toBeEnabled()
    expect(loadCompanies).toHaveBeenCalledTimes(2)
  })

  it('no ofrece activar empresas al personal y explica quién puede hacerlo', async () => {
    render(<CompanyPickerView
      enter={vi.fn()}
      loadCompanies={() => Promise.resolve([company({ status: 'CONFIGURING', relationship: 'MEMBER' })])}
      signOut={vi.fn()}
    />)

    await screen.findByText('Café Laurel')
    expect(screen.queryByRole('button', { name: 'Activar empresa' })).not.toBeInTheDocument()
    expect(screen.getByText('Esta empresa no está activa. Pide a la persona dueña que la active.')).toBeVisible()
  })

  it.each([
    ['sin conexión', new NetworkError(), 'No pudimos conectarnos. Revisa tu conexión e inténtalo de nuevo.'],
    ['sin permiso', new ApiError(403, 'INSUFFICIENT_PERMISSIONS', 'No autorizado'), 'Solo la persona dueña de esta empresa puede activarla.'],
    ['fallo inesperado', new Error('interno'), 'No pudimos activar la empresa. Inténtalo de nuevo.'],
  ])('explica el error de activación por %s y permite volver a intentar', async (_kind, failure, message) => {
    const user = userEvent.setup()
    const activateCompany = vi.fn().mockRejectedValueOnce(failure)
    render(<CompanyPickerView
      activateCompany={activateCompany}
      enter={vi.fn()}
      loadCompanies={() => Promise.resolve([company({ status: 'CONFIGURING' })])}
      signOut={vi.fn()}
    />)

    await screen.findByText('Café Laurel')
    await user.click(screen.getByRole('button', { name: 'Activar empresa' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(screen.getByRole('button', { name: 'Activar empresa' })).toBeEnabled()
  })

  it('muestra cada empresa como un círculo con su logo y el nombre debajo', async () => {
    renderPicker([
      company({ logoUrl: 'https://cdn.ejemplo.mx/laurel.png' }),
      company({ publicCompanyId: 'empresa-2', tradeName: 'Pan del Centro' }),
    ])

    const laurel = await screen.findByRole('button', { name: 'Entrar a Café Laurel' })
    expect(within(laurel).getByRole('img', { name: 'Logo de Café Laurel' })).toHaveAttribute('src', 'https://cdn.ejemplo.mx/laurel.png')
    expect(within(laurel).getByText('Café Laurel')).toBeVisible()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })

  it('sin logo, el círculo lleva las iniciales del negocio y nunca una imagen rota', async () => {
    renderPicker([
      company({ publicCompanyId: 'e-1', tradeName: 'Café Laurel' }),
      company({ publicCompanyId: 'e-2', tradeName: 'Pan del Centro', logoUrl: null }),
      company({ publicCompanyId: 'e-3', tradeName: 'Álamo', logoUrl: '' }),
    ])

    expect(await screen.findByText('CL')).toBeVisible()
    expect(screen.getByText('PC')).toBeVisible()
    expect(screen.getByText('Á')).toBeVisible()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })

  it('si la imagen del logo no carga, muestra las iniciales', async () => {
    renderPicker([company({ logoUrl: 'https://cdn.ejemplo.mx/roto.png' })])

    fireEvent.error(await screen.findByRole('img', { name: 'Logo de Café Laurel' }))

    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.getByText('CL')).toBeVisible()
  })

  it('al elegir una empresa con contraseña, su círculo queda marcado y elegir otra cambia la elección', async () => {
    const user = userEvent.setup()
    renderPicker([
      company({ passwordProtected: true }),
      company({ publicCompanyId: 'e-2', tradeName: 'Pan del Centro', passwordProtected: true }),
    ])
    const first = await screen.findByRole('button', { name: 'Entrar a Café Laurel' })
    expect(first).toHaveAttribute('aria-expanded', 'false')

    await user.click(first)
    expect(first).toHaveAttribute('aria-expanded', 'true')

    await user.click(screen.getByRole('button', { name: 'Entrar a Pan del Centro' }))
    expect(first).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByLabelText('Contraseña de acceso a Café Laurel')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Contraseña de acceso a Pan del Centro')).toHaveFocus()
  })

  it('no vuelve a cargar las empresas cuando el padre le pasa otra función equivalente', async () => {
    const first = vi.fn().mockResolvedValue([company()])
    const { rerender } = render(<CompanyPickerView enter={vi.fn()} loadCompanies={first} signOut={vi.fn()} />)
    expect(await screen.findByText('Café Laurel')).toBeVisible()

    const second = vi.fn().mockResolvedValue([company()])
    rerender(<CompanyPickerView enter={vi.fn()} loadCompanies={second} signOut={vi.fn()} />)
    // La recarga, si ocurriera, corre en una microtarea: se vacía la cola antes de afirmar, para no dar un falso verde.
    await act(async () => {
      await Promise.resolve()
      await Promise.resolve()
    })

    expect(first).toHaveBeenCalledTimes(1)
    expect(second).not.toHaveBeenCalled()
  })

  it('permite elegir una empresa con teclado y entrar a una empresa activa sin contraseña con un clic', async () => {
    const user = userEvent.setup()
    const { enter } = renderPicker([company()])
    const enterButton = await screen.findByRole('button', { name: 'Entrar a Café Laurel' })

    enterButton.focus()
    expect(enterButton).toHaveFocus()
    await user.keyboard('{Enter}')
    await waitFor(() => expect(enter).toHaveBeenCalledTimes(1))
    expect(enter).toHaveBeenCalledWith('empresa-1')
  })

  it('muestra empresas inactivas con una explicación y no permite entrar', async () => {
    const enter = vi.fn()
    render(<CompanyPickerView
      loadCompanies={() => Promise.resolve([company({ status: 'INACTIVE' })])}
      enter={enter}
      signOut={vi.fn()}
    />)

    expect(await screen.findByText('Café Laurel')).toBeVisible()
    expect(screen.getByText(/no está activa|no se encuentra activa/i)).toBeVisible()
    expect(screen.getByRole('button', { name: 'Entrar a Café Laurel' })).toBeDisabled()
    expect(enter).not.toHaveBeenCalled()
  })

  it('pide contraseña solo al elegir una empresa protegida y no entra con el campo vacío', async () => {
    const user = userEvent.setup()
    const { enter } = renderPicker([company({ passwordProtected: true })])
    const enterButton = await screen.findByRole('button', { name: 'Entrar a Café Laurel' })

    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeVisible()
    expect(screen.queryByLabelText('Contraseña de acceso a Café Laurel')).not.toBeInTheDocument()
    await user.click(enterButton)

    const password = screen.getByLabelText('Contraseña de acceso a Café Laurel')
    expect(password).toHaveAttribute('type', 'password')
    // Al mostrar el campo todavía no hay nada mal hecho: el foco va al campo y no hay error.
    expect(password).toHaveFocus()
    expect(password).not.toHaveAttribute('aria-invalid')
    expect(screen.queryByText('Escribe la contraseña de acceso.')).not.toBeInTheDocument()
    expect(enter).not.toHaveBeenCalled()

    // El error sale solo si se intenta entrar con el campo vacío, y el foco vuelve al campo.
    await user.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(password).toHaveAttribute('aria-invalid', 'true')
    const passwordError = screen.getByText('Escribe la contraseña de acceso.')
    expect(passwordError).toBeVisible()
    expect(passwordError.id).not.toBe('')
    expect(password.getAttribute('aria-describedby')).toContain(passwordError.id)
    expect(password).toHaveFocus()
    expect(enter).not.toHaveBeenCalled()
  })

  it('envía la contraseña de acceso y no la muestra como texto de la página', async () => {
    const user = userEvent.setup()
    const { enter } = renderPicker([company({ passwordProtected: true })])
    await user.click(await screen.findByRole('button', { name: 'Entrar a Café Laurel' }))
    const password = screen.getByLabelText('Contraseña de acceso a Café Laurel')
    await user.type(password, 'clave-empresa')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    await waitFor(() => expect(enter).toHaveBeenCalledWith('empresa-1', 'clave-empresa'))
    expect(document.body).not.toHaveTextContent('clave-empresa')
  })

  it('muestra estado de entrada, conserva sesión en curso y bloquea una segunda llamada', async () => {
    const user = userEvent.setup()
    const request = deferred<void>()
    const enter = vi.fn(() => request.promise)
    render(<CompanyPickerView loadCompanies={() => Promise.resolve([company()])} enter={enter} signOut={vi.fn()} />)
    const enterButton = await screen.findByRole('button', { name: 'Entrar a Café Laurel' })
    await user.click(enterButton)

    const loadingButton = await screen.findByRole('button', { name: 'Entrando a Café Laurel…' })
    expect(loadingButton).toBeDisabled()
    await user.keyboard('{Enter}')
    expect(enter).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeVisible()

    request.resolve(undefined)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Entrar a Café Laurel' })).toBeEnabled())
  })

  it.each([
    ['COMPANY_PASSWORD_INVALID', 'La contraseña no coincide. Te quedan dos intentos.', 'La contraseña no coincide. Te quedan dos intentos.'],
    ['COMPANY_PASSWORD_REQUIRED', 'Escribe la contraseña de acceso para continuar.', 'Escribe la contraseña de acceso para continuar.'],
  ])('muestra el mensaje de intentos del servicio para %s y limpia y enfoca la contraseña', async (code, backendMessage, expectedMessage) => {
    const user = userEvent.setup()
    const enter = vi.fn().mockRejectedValue(new ApiError(403, code, backendMessage))
    render(<CompanyPickerView loadCompanies={() => Promise.resolve([company({ passwordProtected: true })])} enter={enter} signOut={vi.fn()} />)
    await user.click(await screen.findByRole('button', { name: 'Entrar a Café Laurel' }))
    const password = screen.getByLabelText('Contraseña de acceso a Café Laurel')
    await user.type(password, 'clave-incorrecta')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(expectedMessage)
    expect(alert).not.toHaveTextContent(code)
    expect(password).toHaveValue('')
    expect(password).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Entrar a Café Laurel' })).toBeEnabled()
  })

  it.each([
    [new ApiError(429, 'TOO_MANY_ATTEMPTS', '429 TOO_MANY_ATTEMPTS'), 'Este acceso está bloqueado por unos minutos por demasiados intentos. Inténtalo más tarde.'],
    [new ApiError(403, 'INSUFFICIENT_PERMISSIONS', '403 INSUFFICIENT_PERMISSIONS'), 'No tienes acceso a esta empresa. Pide a tu administrador que te lo active.'],
    [new NetworkError(), 'No pudimos conectarnos. Revisa tu conexión e inténtalo de nuevo.'],
    [new Error('detalle interno'), 'No pudimos entrar a la empresa. Inténtalo de nuevo en un momento.'],
  ])('explica el error al entrar y no expone detalles técnicos', async (failure, expectedMessage) => {
    const user = userEvent.setup()
    const enter = vi.fn().mockRejectedValue(failure)
    render(<CompanyPickerView loadCompanies={() => Promise.resolve([company()])} enter={enter} signOut={vi.fn()} />)
    await user.click(await screen.findByRole('button', { name: 'Entrar a Café Laurel' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(expectedMessage)
    expect(alert).not.toHaveTextContent(/ApiError|NetworkError|TOO_MANY_ATTEMPTS|INSUFFICIENT_PERMISSIONS|detalle interno|429|403/)
    expect(screen.getByRole('button', { name: 'Entrar a Café Laurel' })).toBeEnabled()
  })

  it('mantiene disponible cerrar sesión mientras se muestran empresas', async () => {
    const user = userEvent.setup()
    const { signOut } = renderPicker([company()])
    await screen.findByRole('button', { name: 'Entrar a Café Laurel' })

    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }))
    expect(signOut).toHaveBeenCalledTimes(1)
  })
})
