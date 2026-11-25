import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { CompanySession } from '../auth/session'
import { PointOfSaleView } from './PointOfSaleView'

const session: CompanySession = {
  state: 'company', accountId: 'acct-1', accountToken: 'account-token', refreshToken: 'refresh', accountExpiresAt: 9_999_999_999_999,
  companyToken: 'company-token', companyId: 'company-1', branchIds: ['branch-1'], permissions: ['*'], expiresAt: 9_999_999_999_999,
}

const catalogProducts = [
  { id: 'p1', publicProductId: 'pub-1', companyId: 'company-1', sku: 'CAF-1', name: 'Café', categoryId: null, stockUnitCode: 'PZA', purchaseUnitCode: 'PZA', saleUnitCode: 'PZA', netQuantity: null, netQuantityUnitCode: null, trackingMode: 'NONE', allowNegativeStock: false, status: 'ACTIVE' },
  { id: 'p2', publicProductId: 'pub-2', companyId: 'company-1', sku: 'TE-1', name: 'Té', categoryId: null, stockUnitCode: 'PZA', purchaseUnitCode: 'PZA', saleUnitCode: 'PZA', netQuantity: null, netQuantityUnitCode: null, trackingMode: 'NONE', allowNegativeStock: false, status: 'INACTIVE' },
  { id: 'p3', publicProductId: 'pub-3', companyId: 'company-1', sku: 'SER-1', name: 'Serie', categoryId: null, stockUnitCode: 'PZA', purchaseUnitCode: 'PZA', saleUnitCode: 'PZA', netQuantity: null, netQuantityUnitCode: null, trackingMode: 'SERIAL', allowNegativeStock: false, status: 'ACTIVE' },
  { id: 'p4', publicProductId: 'pub-4', companyId: 'company-1', sku: 'AZU-1', name: 'Azúcar', categoryId: null, stockUnitCode: 'PZA', purchaseUnitCode: 'PZA', saleUnitCode: 'PZA', netQuantity: null, netQuantityUnitCode: null, trackingMode: 'NONE', allowNegativeStock: false, status: 'ACTIVE' },
]

const sale = { saleId: 'sale-1', folio: 'VTA-0001', channel: 'MOSTRADOR', externalReference: null, status: 'COMPLETED', branchId: 'branch-1', warehouseId: 'wh-1', currency: 'MXN', total: 25, received: 25, change: 0, lines: [{ lineNumber: 1, productId: 'p1', sku: 'CAF-1', name: 'Café', quantity: 1, unitPrice: 25, lineTotal: 25 }], payments: [{ method: 'CASH', amount: 25, reference: null }], actorUserId: 'acct-1', createdAt: '2026-11-19T15:00:00Z', completedAt: '2026-11-19T15:00:00Z', cancelledAt: null, cancelReason: null }

function backend({ failFirstSale = false } = {}) {
  const keys: string[] = []
  const bodies: string[] = []
  let saleCalls = 0
  const fetcher = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    if (url.endsWith('/products')) return Response.json(catalogProducts)
    if (url.endsWith('/prices')) return Response.json([{ productId: 'p1', amount: 25, currency: 'MXN', updatedAt: '2026-11-19T12:00:00Z' }, { productId: 'p2', amount: 4, currency: 'MXN', updatedAt: '2026-11-19T12:00:00Z' }, { productId: 'p3', amount: 9, currency: 'MXN', updatedAt: '2026-11-19T12:00:00Z' }])
    if (url.endsWith('/branches/branch-1/warehouses')) return Response.json([{ id: 'wh-1', companyId: 'company-1', scope: 'BRANCH_OWNED', branchId: 'branch-1', code: 'CENTRO', name: 'Almacén Centro', status: 'ACTIVE' }])
    if (url.endsWith('/stock/availability')) return Response.json([{ warehouseId: 'wh-1', productId: 'p1', onHand: 0, reserved: 0, available: 0 }])
    if (url.endsWith('/branches/branch-1/sales') && init?.method === 'POST') {
      saleCalls += 1
      keys.push(new Headers(init.headers).get('idempotency-key') ?? '')
      bodies.push(String(init.body))
      if (failFirstSale && saleCalls === 1) throw new TypeError('network error')
      const request = JSON.parse(String(init.body))
      const received = request.payments.reduce((total: number, payment: { amount: number }) => total + payment.amount, 0)
      return Response.json({ ...sale, received, change: received - sale.total }, { status: saleCalls === 1 ? 201 : 200 })
    }
    throw new Error(`Ruta inesperada: ${url}`)
  })
  vi.stubGlobal('fetch', fetcher)
  const runCompany = <T,>(request: (current: CompanySession) => Promise<T>) => request(session)
  return { fetcher, runCompany, keys, bodies }
}

describe('PointOfSaleView', () => {
  beforeEach(() => localStorage.removeItem('pos-drafts:acct-1:company-1:branch-1'))
  it('permite buscar y agregar productos vendibles, y explica los que están apagados', async () => {
    const { runCompany } = backend()
    const user = userEvent.setup()
    render(<PointOfSaleView session={session} runCompany={runCompany} branchId="branch-1" canReadStock onNavigate={vi.fn()} />)
    expect(await screen.findByRole('button', { name: 'Agregar Café' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Agregar Café' }))
    expect(await screen.findByText(/Solo hay 0 de Café en este almacén/)).toBeVisible()
    expect(screen.getByText(/Este producto está inactivo/)).toBeVisible()
    expect(screen.getByText(/requiere control por lote o serie/)).toBeVisible()
    expect(screen.getByText(/no tiene precio/)).toBeVisible()
    await user.type(screen.getByRole('textbox', { name: 'Buscar producto' }), 'CAF')
    expect(screen.getByRole('button', { name: 'Agregar Café' })).toBeVisible()
    expect(screen.queryByText('Té')).not.toBeInTheDocument()
  })

  it('cobra en efectivo y muestra el folio, total, recibido y cambio', async () => {
    const { fetcher, runCompany, keys } = backend()
    const user = userEvent.setup()
    render(<PointOfSaleView session={session} runCompany={runCompany} branchId="branch-1" canReadStock onNavigate={vi.fn()} />)
    await user.click(await screen.findByRole('button', { name: 'Agregar Café' }))
    await user.type(screen.getByLabelText('Importe de efectivo'), '30')
    await user.click(screen.getByRole('button', { name: 'Cobrar $25.00' }))

    expect(await screen.findByText('VTA-0001')).toBeVisible()
    expect(screen.getAllByText('$25.00')).toHaveLength(2)
    expect(screen.getByText('$30.00')).toBeVisible()
    expect(screen.getByText('$5.00')).toBeVisible()
    const call = fetcher.mock.calls.find(([url, init]) => String(url).endsWith('/sales') && init?.method === 'POST')
    expect(call).toBeDefined()
    expect(keys).toHaveLength(1)
    expect(JSON.parse(String(call?.[1]?.body))).toMatchObject({ warehouseId: 'wh-1', lines: [{ productId: 'p1', quantity: 1 }], payments: [{ method: 'CASH', amount: 30 }] })
  })

  it('deja el ticket sin cambios ante una respuesta dudosa y reintenta con la misma llave y cuerpo', async () => {
    const { keys, bodies, runCompany } = backend({ failFirstSale: true })
    const user = userEvent.setup()
    render(<PointOfSaleView session={session} runCompany={runCompany} branchId="branch-1" canReadStock onNavigate={vi.fn()} />)
    await user.click(await screen.findByRole('button', { name: 'Agregar Café' }))
    await user.type(screen.getByLabelText('Importe de efectivo'), '25')
    await user.click(screen.getByRole('button', { name: 'Cobrar $25.00' }))
    expect(await screen.findByText(/por confirmar/)).toBeVisible()
    expect(screen.getByRole('button', { name: 'Reintentar confirmación' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Agregar Café' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Reintentar confirmación' }))
    expect(await screen.findByText('VTA-0001')).toBeVisible()
    await waitFor(() => expect(keys).toHaveLength(2))
    expect(keys[1]).toBe(keys[0])
    expect(bodies[1]).toBe(bodies[0])
  })

  it('permite alternar entre tickets abiertos y conserva cada borrador por sucursal', async () => {
    const { runCompany } = backend()
    const user = userEvent.setup()
    render(<PointOfSaleView session={session} runCompany={runCompany} branchId="branch-1" canReadStock onNavigate={vi.fn()} />)
    await screen.findByRole('button', { name: 'Agregar Café' })
    await user.click(screen.getByRole('button', { name: 'Abrir otro ticket' }))
    await user.click(screen.getByRole('button', { name: 'Agregar Café' }))
    expect(screen.getByText('1 producto')).toBeVisible()
    await user.click(screen.getByRole('button', { name: /Ticket 1/ }))
    expect(screen.getByText('Venta nueva')).toBeVisible()
    await user.click(screen.getByRole('button', { name: /Ticket 2/ }))
    expect(screen.getByText('1 producto')).toBeVisible()
    expect(localStorage.getItem('pos-drafts:acct-1:company-1:branch-1')).toContain('p1')
  })
})
