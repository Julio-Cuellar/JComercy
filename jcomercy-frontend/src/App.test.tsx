import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { claims, jsonResponse, jwt } from './auth/testHelpers'

const accountToken = jwt(claims())
const companyToken = jwt(claims({ ctx: 'company_1', companyIds: ['company_1'], branchIds: ['branch_1'], permissions: 'sales.create' }))
const companyInventoryToken = jwt(claims({ ctx: 'company_1', companyIds: ['company_1'], branchIds: ['branch_1'], permissions: 'inventory.stock.read' }))
const companySalesToken = jwt(claims({ ctx: 'company_1', companyIds: ['company_1'], branchIds: ['branch_1'], permissions: 'sales.read sales.cancel' }))
const companyAccess = [{ publicCompanyId: 'company_1', tradeName: 'Pan del Centro', logoUrl: '', status: 'ACTIVE', relationship: 'OWNER', roles: [], passwordProtected: false }]

function mockBackend(selectedCompanyToken = companyToken) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const path = new URL(String(input), window.location.origin).pathname
    if (path.endsWith('/auth/login')) return jsonResponse({ accessToken: accountToken, refreshToken: 'refresh', tokenType: 'Bearer', expiresIn: 3600 })
    if (path.endsWith('/company-accesses')) return jsonResponse(companyAccess)
    if (path.endsWith('/company_1/session')) return jsonResponse({ accessToken: selectedCompanyToken, tokenType: 'Bearer', expiresIn: 3600, publicCompanyId: 'company_1' })
    if (path.endsWith('/companies/company_1/products')) return jsonResponse([])
    if (path.endsWith('/branches/branch_1/warehouses')) return jsonResponse([])
    if (path.endsWith('/companies/company_1/stock/balances')) return jsonResponse([])
    if (path.endsWith('/companies/company_1/stock/movements')) return jsonResponse([])
    if (path.endsWith('/branches/branch_1/sales')) return jsonResponse([])
    throw new Error(`Ruta inesperada: ${path}`)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

async function enterCompany() {
  const user = userEvent.setup()
  await user.type(screen.getByRole('textbox', { name: 'Correo' }), 'caja@example.com')
  await user.type(screen.getByLabelText('Contraseña'), 'clave')
  await user.click(screen.getByRole('button', { name: 'Entrar' }))
  await user.click(await screen.findByRole('button', { name: 'Entrar a Pan del Centro' }))
  return user
}

describe('aplicación', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    window.localStorage.clear()
    window.history.replaceState(null, '', '/')
  })

  it('entra al negocio, muestra solo lo permitido y cierra la sesión completa', async () => {
    mockBackend()
    render(<App />)
    const user = await enterCompany()

    expect(await screen.findByRole('heading', { name: '¿Qué necesitas hacer?' })).toBeVisible()
    expect(screen.getAllByRole('button', { name: 'Punto de venta' })).toHaveLength(2)
    expect(screen.queryByRole('button', { name: 'Almacenes' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }))
    expect(await screen.findByRole('heading', { name: 'Inicia sesión' })).toBeVisible()
    expect(screen.queryByText('Pan del Centro')).not.toBeInTheDocument()
  })

  it('bloquea una ruta directa si el token no concede permiso', async () => {
    mockBackend()
    window.history.replaceState(null, '', '/almacenes')
    render(<App />)
    await enterCompany()

    await waitFor(() => expect(screen.getByRole('heading', { name: 'No tienes acceso a esto' })).toBeVisible())
    expect(screen.getByText('Pide acceso a quien administra la cuenta.')).toBeVisible()
  })

  it('muestra inventario y respeta el permiso de consulta', async () => {
    mockBackend(companyInventoryToken)
    render(<App />)
    const user = await enterCompany()
    await user.click(screen.getAllByRole('button', { name: 'Inventario' })[0])
    expect(await screen.findByRole('heading', { name: 'Inventario' })).toBeVisible()
    expect(await screen.findByText('Aún no hay productos registrados.')).toBeVisible()
    expect(screen.getByText('Solo lectura')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Ajustar existencias' })).not.toBeInTheDocument()
  })

  it('muestra el historial de ventas con el permiso correspondiente', async () => {
    mockBackend(companySalesToken)
    render(<App />)
    const user = await enterCompany()
    await user.click(screen.getAllByRole('button', { name: 'Ventas' })[0])
    expect(await screen.findByRole('heading', { name: 'Ventas' })).toBeVisible()
    expect(await screen.findByText('Aún no hay ventas')).toBeVisible()
  })
})
