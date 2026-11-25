import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { claims, jsonResponse, jwt } from './auth/testHelpers'

const accountToken = jwt(claims())
const companyToken = jwt(claims({ ctx: 'company_1', companyIds: ['company_1'], branchIds: ['branch_1'], permissions: 'sales.create' }))
const companyInventoryToken = jwt(claims({ ctx: 'company_1', companyIds: ['company_1'], branchIds: ['branch_1'], permissions: 'inventory.stock.read' }))
const companySalesToken = jwt(claims({ ctx: 'company_1', companyIds: ['company_1'], branchIds: ['branch_1'], permissions: 'sales.read sales.cancel' }))
const companyProductsToken = jwt(claims({ ctx: 'company_1', companyIds: ['company_1'], branchIds: ['branch_1'], permissions: 'inventory.products.read' }))
const companyOwnerToken = jwt(claims({ ctx: 'company_1', companyIds: ['company_1'], branchIds: ['branch_1'], permissions: '*' }))
const companyBranchesReadToken = jwt(claims({ ctx: 'company_1', companyIds: ['company_1'], branchIds: ['branch_1', 'branch_2'], permissions: 'branches.read inventory.stock.read' }))
const companyWarehousesReadToken = jwt(claims({ ctx: 'company_1', companyIds: ['company_1'], branchIds: ['branch_1', 'branch_2'], permissions: 'inventory.warehouses.read' }))
const companyAccess = [{ publicCompanyId: 'company_1', tradeName: 'Pan del Centro', logoUrl: '', status: 'ACTIVE', relationship: 'OWNER', roles: [], passwordProtected: false }]

function mockBackend(selectedCompanyToken = companyToken, options: {
  branches?: { publicBranchId: string; name: string }[]
  warehousesByBranch?: Record<string, { id: string; companyId: string; scope: string; branchId: string | null; code: string; name: string; status: string }[]>
  companyWarehouses?: { id: string; companyId: string; scope: string; branchId: string | null; code: string; name: string; status: string }[]
} = {}) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, _init?: RequestInit) => {
    const path = new URL(String(input), window.location.origin).pathname
    if (path.endsWith('/auth/login')) return jsonResponse({ accessToken: accountToken, refreshToken: 'refresh', tokenType: 'Bearer', expiresIn: 3600 })
    if (path.endsWith('/company-accesses')) return jsonResponse(companyAccess)
    if (path.endsWith('/company_1/session')) return jsonResponse({ accessToken: selectedCompanyToken, tokenType: 'Bearer', expiresIn: 3600, publicCompanyId: 'company_1' })
    if (path.endsWith('/companies/company_1/branches')) return jsonResponse({ items: options.branches ?? [], page: { limit: 20, nextCursor: null } })
    if (path.endsWith('/companies/company_1/branches/branch_1')) return jsonResponse({
      publicBranchId: 'branch_1', publicCompanyId: 'company_1', name: 'Matriz', type: 'MATRIZ', status: 'ACTIVE',
      phoneNumber: '5512345678', timeZone: 'America/Mexico_City', moneda: 'MXN',
      domicilio: { calle: 'Reforma', numeroExterior: '100', numeroInterior: '', colonia: 'Juárez', codigoPostal: '06600', municipioAlcaldia: 'Cuauhtémoc', estado: 'CDMX', pais: 'México' },
    })
    if (path === '/api/v1/companies/company_1') return jsonResponse({
      publicCompanyId: 'company_1', publicAccountId: 'account_1', legalName: 'Pan Centro SA', tradeName: 'Pan del Centro',
      rfc: 'PAN900101AA1', taxRegime: '601', incorporationDate: '2020-01-15', phone: '5512345678',
      email: 'hola@pan.test', website: '', logoUrl: '', status: 'ACTIVE', fiscalAddress: {
        calle: 'Reforma', numeroExterior: '100', numeroInterior: '', colonia: 'Juárez', codigoPostal: '06600',
        municipioAlcaldia: 'Cuauhtémoc', estado: 'CDMX', pais: 'México',
      },
    })
    if (path.endsWith('/companies/company_1/products')) return jsonResponse([])
    if (path.endsWith('/companies/company_1/warehouses')) return jsonResponse(options.companyWarehouses ?? [])
    if (path.endsWith('/warehouses/warehouse-1/locations')) return jsonResponse([])
    if (path.endsWith('/companies/company_1/stock/availability')) return jsonResponse([])
    if (path.endsWith('/companies/company_1/prices')) return jsonResponse([])
    if (path.endsWith('/branches/branch_1/warehouses')) return jsonResponse(options.warehousesByBranch?.branch_1 ?? [])
    if (path.endsWith('/branches/branch_2/warehouses')) return jsonResponse(options.warehousesByBranch?.branch_2 ?? [])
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

  it.each([
    ['/productos', companyProductsToken, 'Productos'],
    ['/almacenes', companyWarehousesReadToken, 'Almacenes'],
    ['/inventario', companyInventoryToken, 'Inventario'],
    ['/vender', companyToken, 'Punto de venta'],
    ['/ventas', companySalesToken, 'Ventas'],
  ])('muestra %s con el permiso de su ruta', async (path, token, heading) => {
    mockBackend(token)
    window.history.replaceState(null, '', path)
    render(<App />)
    await enterCompany()

    await waitFor(() => expect(screen.getByRole('heading', { name: heading })).toBeVisible())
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

  it('permite a la dueña editar los datos de la empresa y la sucursal activa', async () => {
    const fetchMock = mockBackend(companyOwnerToken)
    render(<App />)
    const user = await enterCompany()
    await user.click(screen.getAllByRole('button', { name: 'Configuración' })[0])

    expect(await screen.findByRole('heading', { name: 'Configuración' })).toBeVisible()
    const tradeName = await screen.findByRole('textbox', { name: 'Nombre comercial' })
    await user.clear(tradeName)
    await user.type(tradeName, 'Pan del Centro Nuevo')
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Listo, guardado.')
    expect(fetchMock.mock.calls.some(([input, init]) => String(input).endsWith('/companies/company_1') && init?.method === 'PATCH')).toBe(true)

    await user.click(screen.getByRole('tab', { name: 'Sucursal' }))
    const branchName = await screen.findByRole('textbox', { name: 'Nombre de la sucursal' })
    await user.clear(branchName)
    await user.type(branchName, 'Matriz Centro')
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Listo, guardado.')
    expect(fetchMock.mock.calls.some(([input, init]) => String(input).endsWith('/companies/company_1/branches/branch_1') && init?.method === 'PATCH')).toBe(true)
  })

  it('bloquea una ruta directa si el token no concede permiso', async () => {
    mockBackend()
    window.history.replaceState(null, '', '/almacenes')
    render(<App />)
    await enterCompany()

    await waitFor(() => expect(screen.getByRole('heading', { name: 'No tienes acceso a esto' })).toBeVisible())
    expect(screen.getByText('Pide acceso a quien administra la cuenta.')).toBeVisible()
  })

  it.each([
    ['el nombre del almacén', 'Almacén Matriz'],
    ['la acción Ver almacén', 'Ver almacén Almacén Matriz'],
  ])('abre el detalle al pulsar %s', async (_description, buttonName) => {
    mockBackend(companyWarehousesReadToken, {
      companyWarehouses: [{ id: 'warehouse-1', companyId: 'company_1', scope: 'COMPANY_SHARED', branchId: null, code: 'ALM-1', name: 'Almacén Matriz', status: 'ACTIVE' }],
    })
    render(<App />)
    const user = await enterCompany()
    await user.click(screen.getAllByRole('button', { name: 'Almacenes' })[0])
    expect(await screen.findByRole('button', { name: buttonName })).toBeVisible()
    await user.click(screen.getByRole('button', { name: buttonName }))
    expect(await screen.findByRole('heading', { name: 'Estructura del almacén' })).toBeVisible()
    expect(window.location.pathname).toBe('/almacenes/warehouse-1')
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

  it('muestra los nombres reales de sucursal con branches.read y carga una sola vez', async () => {
    const fetchMock = mockBackend(companyBranchesReadToken, {
      branches: [
        { publicBranchId: 'branch_1', name: 'Sucursal Centro' },
        { publicBranchId: 'branch_2', name: 'Sucursal Norte' },
      ],
    })
    render(<App />)
    await enterCompany()

    const selector = await screen.findByRole('combobox', { name: 'Sucursal activa' })
    expect(selector).toHaveDisplayValue('Sucursal Centro')
    expect(screen.getByRole('option', { name: 'Sucursal Norte' })).toBeInTheDocument()
    expect(fetchMock.mock.calls.filter(([input]) => String(input).includes('/companies/company_1/branches'))).toHaveLength(1)

    await userEvent.setup().selectOptions(selector, 'branch_2')
    expect(fetchMock.mock.calls.filter(([input]) => String(input).includes('/companies/company_1/branches'))).toHaveLength(1)
  })

  it('usa el almacén como nombre de sucursal sin branches.read y luego Sucursal N', async () => {
    const fetchMock = mockBackend(companyWarehousesReadToken, {
      warehousesByBranch: {
        branch_1: [{ id: 'warehouse-1', companyId: 'company_1', scope: 'BRANCH_OWNED', branchId: 'branch_1', code: 'ALM-1', name: 'Almacén Centro', status: 'ACTIVE' }],
      },
    })
    render(<App />)
    await enterCompany()

    const selector = await screen.findByRole('combobox', { name: 'Sucursal activa' })
    expect(await screen.findByRole('option', { name: 'Almacén Centro' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Sucursal 2' })).toBeInTheDocument()
    expect(fetchMock.mock.calls.filter(([input]) => String(input).includes('/companies/company_1/branches'))).toHaveLength(0)
    expect(fetchMock.mock.calls.filter(([input]) => String(input).includes('/branches/branch_'))).toHaveLength(2)
    expect(selector).toHaveValue('branch_1')
  })
})
