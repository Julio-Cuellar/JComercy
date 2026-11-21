import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { CompanySession } from '../auth/session'
import { InventoryView } from './InventoryView'

const session: CompanySession = {
  state: 'company', accountId: 'acct-1', accountToken: 'account-token', refreshToken: 'refresh', accountExpiresAt: 9_999_999_999_999,
  companyToken: 'company-token', companyId: 'company-1', branchIds: ['branch-1'], permissions: ['*'], expiresAt: 9_999_999_999_999,
}

function backend() {
  const fetcher = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    if (url.endsWith('/products')) return Response.json([{ id: 'p1', publicProductId: 'public-p1', companyId: 'company-1', sku: 'CAFE-1', name: 'Café', categoryId: null, stockUnitCode: 'PZA', purchaseUnitCode: 'PZA', saleUnitCode: 'PZA', netQuantity: null, netQuantityUnitCode: null, trackingMode: 'NONE', allowNegativeStock: false, status: 'ACTIVE' }])
    if (url.endsWith('/branches/branch-1/warehouses')) return Response.json([{ id: 'wh-1', companyId: 'company-1', scope: 'BRANCH_OWNED', branchId: 'branch-1', code: 'CENTRO', name: 'Almacén Centro', status: 'ACTIVE' }])
    if (url.includes('/stock/balances')) return Response.json([{ id: 'bal-1', companyId: 'company-1', branchId: 'branch-1', warehouseId: 'wh-1', locationId: 'loc-1', productId: 'p1', lotId: null, serialNumber: null, expirationDate: null, inventoryStatus: 'AVAILABLE', onHand: 12, reserved: 2, available: 10, unitCost: null, costingMethod: 'FIFO', version: 1 }])
    if (url.includes('/stock/movements')) return Response.json([{ id: 'mv-1', publicMovementId: 'folio-1', companyId: 'company-1', branchId: 'branch-1', warehouseId: 'wh-1', locationId: 'loc-1', productId: 'p1', type: 'RECEIPT', quantity: 12, unitCode: 'PZA', unitCost: null, totalCost: null, lotId: null, serialNumber: null, expirationDate: null, referenceType: 'PURCHASE', referenceId: 'COMPRA-1', reason: null, occurredAt: '2026-11-19T15:00:00Z', actorUserId: 'user-1', correlationId: 'cor-1', createdAt: '2026-11-19T15:00:00Z' }])
    if (url.endsWith('/warehouses/wh-1/locations')) return Response.json([{ id: 'loc-1', warehouseId: 'wh-1', parentLocationId: null, code: 'PASILLO-A', name: 'Pasillo A', type: 'INTERNAL', status: 'ACTIVE' }])
    if (url.endsWith('/stock/receipts') && init?.method === 'POST') return Response.json({ movement: {}, balance: {} }, { status: 201 })
    throw new Error(`Ruta inesperada: ${url}`)
  })
  vi.stubGlobal('fetch', fetcher)
  const runCompany = <T,>(request: (current: CompanySession) => Promise<T>) => request(session)
  return { fetcher, runCompany }
}

describe('InventoryView', () => {
  it('muestra saldos y kárdex con nombres comerciales y estado de solo lectura', async () => {
    const { runCompany } = backend()
    render(<InventoryView session={session} runCompany={runCompany} branchId="branch-1" canWrite={false} canAdjust={false} canRead />)
    expect(await screen.findByRole('heading', { name: 'Café' })).toBeVisible()
    expect(screen.getByText('Existe')).toBeVisible()
    expect(screen.getByText('12', { exact: true })).toBeVisible()
    expect(screen.getByText('2', { exact: true })).toBeVisible()
    expect(screen.getByText('10', { exact: true })).toBeVisible()
    expect(await screen.findByText('Entrada')).toBeVisible()
    expect(screen.getByText('COMPRA-1')).toBeVisible()
    expect(screen.getByText('Solo lectura')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Recibir mercancía' })).not.toBeInTheDocument()
  })

  it('recibe mercancía con ubicación y actualiza el saldo', async () => {
    const { fetcher, runCompany } = backend()
    const user = userEvent.setup()
    render(<InventoryView session={session} runCompany={runCompany} branchId="branch-1" canWrite canAdjust canRead />)
    await user.click(await screen.findByRole('button', { name: 'Recibir mercancía' }))
    await screen.findByRole('option', { name: 'Pasillo A' })
    await user.selectOptions(screen.getAllByLabelText('Producto')[0], 'p1')
    await user.type(screen.getByLabelText('Cantidad'), '3')
    await user.click(screen.getByRole('button', { name: 'Guardar entrada' }))

    expect(await screen.findByText('Listo, entraron 3 PZA a Almacén Centro.')).toBeVisible()
    const call = fetcher.mock.calls.find(([url, init]) => String(url).endsWith('/stock/receipts') && init?.method === 'POST')
    expect(call).toBeDefined()
    expect(new Headers(call?.[1]?.headers).get('idempotency-key')).toBeTruthy()
    expect(JSON.parse(String(call?.[1]?.body))).toMatchObject({ warehouseId: 'wh-1', locationId: 'loc-1', productId: 'p1', quantity: 3, unitCode: 'PZA' })
  })
})
