import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { CompanySession } from '../auth/session'
import type { Warehouse } from '../api/types'
import { WarehousesView } from './WarehousesView'

const session: CompanySession = {
  state: 'company', accountId: 'acct-1', accountToken: 'account-token', refreshToken: 'refresh', accountExpiresAt: 9_999_999_999_999,
  companyToken: 'company-token', companyId: 'company-1', branchIds: ['branch-1', 'branch-2'], permissions: ['*'], expiresAt: 9_999_999_999_999,
}

function backend() {
  let warehouses: Warehouse[] = []
  const fetcher = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    if (url.endsWith('/warehouses') && init?.method === 'POST') {
      const body = JSON.parse(String(init.body))
      const warehouse: Warehouse = { id: `wh-${warehouses.length + 1}`, companyId: 'company-1', branchId: body.branchId ?? null, scope: body.scope ?? 'BRANCH_OWNED', code: body.code, name: body.name, status: 'INACTIVE' }
      warehouses = [...warehouses, warehouse]
      return Response.json(warehouse, { status: 201 })
    }
    if (url.endsWith('/warehouses')) return Response.json(warehouses)
    if (url.endsWith('/activate')) {
      const id = url.split('/').at(-2)
      warehouses = warehouses.map((warehouse) => warehouse.id === id ? { ...warehouse, status: 'ACTIVE' } : warehouse)
      return Response.json(warehouses.find((warehouse) => warehouse.id === id))
    }
    if (url.endsWith('/branches') && init?.method === 'POST') return Response.json({ branchId: 'branch-2' }, { status: 201 })
    throw new Error(`Ruta inesperada: ${url}`)
  })
  vi.stubGlobal('fetch', fetcher)
  const runCompany = <T,>(request: (current: CompanySession) => Promise<T>) => request(session)
  return { fetcher, runCompany }
}

describe('WarehousesView', () => {
  it('invita a crear el primer almacén y permite hacerlo de una sucursal', async () => {
    const { fetcher, runCompany } = backend()
    const user = userEvent.setup()
    render(<WarehousesView session={session} runCompany={runCompany} canManage />)
    expect(await screen.findByText('Aún no tienes almacenes registrados.')).toBeVisible()
    await user.click(screen.getAllByRole('button', { name: 'Agregar almacén' })[0])
    await user.type(screen.getByLabelText('Nombre'), 'Almacén Centro')
    await user.type(screen.getByLabelText('Código'), 'CENTRO')
    await user.selectOptions(screen.getByLabelText('Para'), 'branch')
    await user.selectOptions(screen.getByLabelText('Sucursal'), 'branch-1')
    await user.click(screen.getByRole('button', { name: 'Crear almacén' }))

    expect(await screen.findByText('Listo, almacén agregado.')).toBeVisible()
    expect(screen.getByText('Almacén Centro')).toBeVisible()
    const call = fetcher.mock.calls.find(([url, init]) => String(url).includes('/branches/branch-1/warehouses') && init?.method === 'POST')
    expect(call).toBeDefined()
    expect(new Headers(call?.[1]?.headers).get('idempotency-key')).toBeTruthy()
    expect(JSON.parse(String(call?.[1]?.body))).toMatchObject({ code: 'CENTRO', name: 'Almacén Centro', type: 'GENERAL', currency: 'MXN' })
  })

  it('activa un almacén y deja la lista en solo lectura sin permiso de gestión', async () => {
    const { fetcher, runCompany } = backend()
    const user = userEvent.setup()
    const view = render(<WarehousesView session={session} runCompany={runCompany} canManage />)
    await user.click(await screen.findByRole('button', { name: 'Agregar almacén' }))
    await user.type(screen.getByLabelText('Nombre'), 'Almacén central')
    await user.type(screen.getByLabelText('Código'), 'CENTRAL')
    await user.selectOptions(screen.getByLabelText('Para'), 'company')
    await user.click(screen.getByRole('button', { name: 'Crear almacén' }))
    await screen.findByText('Almacén central')
    await user.click(screen.getByRole('button', { name: 'Activar Almacén central' }))
    expect(await screen.findByText('Activo')).toBeVisible()
    const activation = fetcher.mock.calls.find(([url]) => String(url).endsWith('/wh-1/activate'))
    expect(new Headers(activation?.[1]?.headers).get('idempotency-key')).toBeTruthy()

    view.rerender(<WarehousesView session={session} runCompany={runCompany} canManage={false} />)
    expect(await screen.findByText('Solo lectura')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Agregar almacén' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Activar Almacén central' })).not.toBeInTheDocument()
  })

  it('permite autorizar una sucursal en un almacén compartido desde Más opciones', async () => {
    const { fetcher, runCompany } = backend()
    const user = userEvent.setup()
    render(<WarehousesView session={session} runCompany={runCompany} canManage />)
    await user.click(screen.getAllByRole('button', { name: 'Agregar almacén' })[0])
    await user.type(screen.getByLabelText('Nombre'), 'Almacén central')
    await user.type(screen.getByLabelText('Código'), 'CENTRAL')
    await user.selectOptions(screen.getByLabelText('Para'), 'company')
    await user.click(screen.getByRole('button', { name: 'Crear almacén' }))
    await screen.findByText('Almacén central')
    await user.click(screen.getByText('Más opciones'))
    await user.selectOptions(screen.getByLabelText('Sucursal para Almacén central'), 'branch-2')
    await user.click(screen.getByRole('button', { name: 'Dar acceso a sucursal' }))

    expect(await screen.findByText('Listo, la sucursal 2 ya puede usar Almacén central.')).toBeVisible()
    const call = fetcher.mock.calls.find(([url, init]) => String(url).endsWith('/warehouses/wh-1/branches') && init?.method === 'POST')
    expect(call).toBeDefined()
    expect(JSON.parse(String(call?.[1]?.body))).toEqual({ branchId: 'branch-2', assignedBy: 'acct-1' })
  })
})
