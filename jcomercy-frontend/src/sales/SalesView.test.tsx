import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { CompanySession } from '../auth/session'
import { SalesView } from './SalesView'

const session: CompanySession = {
  state: 'company', accountId: 'acct-1', accountToken: 'account-token', refreshToken: 'refresh', accountExpiresAt: 9_999_999_999_999,
  companyToken: 'company-token', companyId: 'company-1', branchIds: ['branch-1'], permissions: ['*'], expiresAt: 9_999_999_999_999,
}
const sale = {
  saleId: 'sale-1', folio: 'VTA-0001', channel: 'MOSTRADOR', externalReference: null, status: 'COMPLETED', branchId: 'branch-1', warehouseId: 'wh-1', currency: 'MXN', total: 25, received: 30, change: 5,
  lines: [{ lineNumber: 1, productId: 'p1', sku: 'CAF-1', name: 'Café', quantity: 1, unitPrice: 25, lineTotal: 25 }],
  payments: [{ method: 'CASH', amount: 30, reference: null }], actorUserId: 'acct-1', createdAt: '2026-11-19T15:00:00Z', completedAt: '2026-11-19T15:00:00Z', cancelledAt: null, cancelReason: null,
}
function backend() {
  const fetcher = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    if (url.endsWith('/branches/branch-1/sales') && init?.method !== 'POST') return Response.json([sale])
    if (url.endsWith('/sales/sale-1') && !url.endsWith('/cancellation')) return Response.json(sale)
    if (url.endsWith('/sales/sale-1/cancellation')) {
      const request = JSON.parse(String(init?.body)) as { reason: string }
      return Response.json({ ...sale, status: 'CANCELLED', cancelledAt: '2026-11-19T16:00:00Z', cancelReason: request.reason })
    }
    throw new Error(`Ruta inesperada: ${url}`)
  })
  vi.stubGlobal('fetch', fetcher)
  const runCompany = <T,>(request: (current: CompanySession) => Promise<T>) => request(session)
  return { fetcher, runCompany }
}

describe('SalesView', () => {
  it('muestra el historial y el detalle como un ticket', async () => {
    const { runCompany } = backend()
    render(<SalesView session={session} runCompany={runCompany} branchId="branch-1" canCancel={false} />)
    await userEvent.click(await screen.findByRole('button', { name: /VTA-0001/ }))
    expect(await screen.findByRole('heading', { name: 'Detalle de venta' })).toBeVisible()
    expect(screen.getByText('Tú')).toBeVisible()
    expect(screen.getByText('Café')).toBeVisible()
    expect(screen.getByText('Efectivo')).toBeVisible()
    expect(screen.getByText('Cambio')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Cancelar venta' })).not.toBeInTheDocument()
  })

  it('pide un motivo antes de cancelar y refleja que la mercancía vuelve al inventario', async () => {
    const { runCompany, fetcher } = backend()
    const user = userEvent.setup()
    render(<SalesView session={session} runCompany={runCompany} branchId="branch-1" canCancel />)
    await user.click(await screen.findByRole('button', { name: /VTA-0001/ }))
    await user.click(await screen.findByRole('button', { name: 'Cancelar venta' }))
    expect(screen.getByText(/La mercancía de esta venta volverá al inventario/)).toBeVisible()
    await user.type(screen.getByLabelText('Motivo de cancelación'), 'Cobro duplicado')
    await user.click(screen.getByRole('button', { name: 'Confirmar cancelación' }))
    expect(await screen.findByText('Venta cancelada. La mercancía volvió al inventario.')).toBeVisible()
    await waitFor(() => expect(fetcher.mock.calls.find(([url, init]) => String(url).endsWith('/sales/sale-1/cancellation') && init?.method === 'POST')?.[1]?.body).toBe(JSON.stringify({ reason: 'Cobro duplicado' })))
    expect(fetcher).toHaveBeenCalled()
  })
})
