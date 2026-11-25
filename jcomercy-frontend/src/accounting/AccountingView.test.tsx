import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { CompanySession } from '../auth/session'
import { AccountingView } from './AccountingView'

const session: CompanySession = {
  state: 'company', accountId: 'acct-1', accountToken: 'account-token', refreshToken: 'refresh', accountExpiresAt: 9_999_999_999_999,
  companyToken: 'company-token', companyId: 'company-1', branchIds: ['branch-1'], permissions: ['accounting.read', 'accounting.manage'], expiresAt: 9_999_999_999_999,
}

describe('AccountingView', () => {
  it('registra una cuenta del catálogo y muestra una confirmación', async () => {
    const fetcher = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith('/accounts') && init?.method === 'POST') return Response.json({ code: '1100', name: 'Caja', type: 'ASSET', active: true }, { status: 201 })
      if (url.endsWith('/accounts')) return Response.json([])
      if (url.endsWith('/periods')) return Response.json([])
      if (url.endsWith('/entries')) return Response.json([])
      if (url.includes('/reports/trial-balance')) return Response.json([])
      if (url.endsWith('/account-mappings')) return Response.json([])
      if (url.includes('/reports/balance-sheet')) return Response.json({ assets: 0, liabilities: 0, equity: 0, liabilitiesAndEquity: 0 })
      if (url.includes('/reports/income-statement')) return Response.json({ income: 0, expenses: 0, netResult: 0 })
      throw new Error(`Ruta inesperada: ${url}`)
    })
    vi.stubGlobal('fetch', fetcher)
    const runCompany = <T,>(request: (current: CompanySession) => Promise<T>) => request(session)
    const user = userEvent.setup()
    render(<AccountingView session={session} runCompany={runCompany} canManage canRead />)
    await user.click(await screen.findByRole('button', { name: 'Agregar cuenta' }))
    await user.type(screen.getByLabelText('Código'), '1100')
    await user.type(screen.getByLabelText('Nombre de la cuenta'), 'Caja')
    await user.selectOptions(screen.getByLabelText('Tipo de cuenta'), 'ASSET')
    await user.click(screen.getByRole('button', { name: 'Guardar cuenta' }))

    expect(await screen.findByText('Cuenta agregada.')).toBeVisible()
    expect(fetcher.mock.calls.find(([, init]) => init?.method === 'POST')?.[0]).toContain('/accounting/accounts')
  })

  it('consulta el libro mayor de una cuenta con saldo progresivo y período', async () => {
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/accounts')) return Response.json([{ code: '1100', name: 'Caja', type: 'ASSET', active: true }])
      if (url.endsWith('/periods') || url.endsWith('/entries') || url.includes('/trial-balance') || url.endsWith('/account-mappings')) return Response.json([])
      if (url.includes('/balance-sheet')) return Response.json({ assets: 10, liabilities: 0, equity: 10, liabilitiesAndEquity: 10 })
      if (url.includes('/income-statement')) return Response.json({ income: 0, expenses: 0, netResult: 0 })
      if (url.includes('/reports/general-ledger')) return Response.json([{ date: '2026-11-25', folio: 'ASI-1', description: 'Venta', branchId: 'branch-1', debit: 10, credit: 0, balance: 10 }])
      throw new Error(`Ruta inesperada: ${url}`)
    })
    vi.stubGlobal('fetch', fetcher)
    const runCompany = <T,>(request: (current: CompanySession) => Promise<T>) => request(session)
    const user = userEvent.setup()
    render(<AccountingView session={session} runCompany={runCompany} canManage canRead section="contabilidadMayor" />)
    expect(screen.getByRole('heading', { name: 'Libro mayor', level: 1 })).toBeVisible()
    await user.selectOptions(await screen.findByRole('combobox', { name: 'Cuenta del libro mayor' }), '1100')

    expect(await screen.findByText('Saldo: $10.00 MXN')).toBeVisible()
    expect(fetcher.mock.calls.some(([url]) => String(url).includes('/reports/general-ledger?accountCode=1100'))).toBe(true)
  })

  it('presenta un gráfico accesible con cifras reales del estado financiero', async () => {
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/accounts') || url.endsWith('/periods') || url.endsWith('/entries') || url.includes('/trial-balance') || url.endsWith('/account-mappings')) return Response.json([])
      if (url.includes('/balance-sheet')) return Response.json({ assets: 80, liabilities: 20, equity: 60, liabilitiesAndEquity: 80 })
      if (url.includes('/income-statement')) return Response.json({ income: 100, expenses: 40, netResult: 60 })
      throw new Error(`Ruta inesperada: ${url}`)
    })
    vi.stubGlobal('fetch', fetcher)
    const runCompany = <T,>(request: (current: CompanySession) => Promise<T>) => request(session)
    render(<AccountingView session={session} runCompany={runCompany} canManage={false} canRead section="contabilidadEstados" />)

    expect(await screen.findByRole('img', { name: 'Composición del balance general' })).toBeVisible()
    expect(screen.getByText('Activos: $80.00 MXN')).toBeVisible()
    expect(screen.getByText('Pasivos: $20.00 MXN')).toBeVisible()
  })

  it('permite cerrar un período abierto y actualiza su estado', async () => {
    let closed = false
    const fetcher = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith('/accounts') || url.endsWith('/entries') || url.includes('/trial-balance') || url.endsWith('/account-mappings')) return Response.json([])
      if (url.endsWith('/periods/period-1/close') && init?.method === 'POST') { closed = true; return new Response(null, { status: 204 }) }
      if (url.endsWith('/periods')) return Response.json([{ id: 'period-1', name: 'Noviembre 2026', startDate: '2026-11-01', endDate: '2026-11-30', closed }])
      if (url.includes('/balance-sheet')) return Response.json({ assets: 0, liabilities: 0, equity: 0, liabilitiesAndEquity: 0 })
      if (url.includes('/income-statement')) return Response.json({ income: 0, expenses: 0, netResult: 0 })
      throw new Error(`Ruta inesperada: ${url}`)
    })
    vi.stubGlobal('fetch', fetcher)
    const runCompany = <T,>(request: (current: CompanySession) => Promise<T>) => request(session)
    const user = userEvent.setup()
    render(<AccountingView session={session} runCompany={runCompany} canManage canRead section="contabilidadPeriodos" />)
    await user.click(await screen.findByRole('button', { name: 'Cerrar período Noviembre 2026' }))

    expect(await screen.findByText('Cerrado')).toBeVisible()
    expect(fetcher.mock.calls.some(([url, init]) => String(url).endsWith('/periods/period-1/close') && init?.method === 'POST')).toBe(true)
  })

  it('permite revertir un asiento con un nuevo folio y registra la petición idempotente', async () => {
    const fetcher = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith('/accounts') || url.endsWith('/periods') || url.includes('/trial-balance') || url.endsWith('/account-mappings')) return Response.json([])
      if (url.endsWith('/entries/entry-1/reverse') && init?.method === 'POST') return Response.json({ id: 'entry-2', folio: 'ASI-0002', description: 'Reversa de ASI-0001', date: '2026-11-25', currency: 'MXN', status: 'POSTED', lines: [] }, { status: 201 })
      if (url.endsWith('/entries')) return Response.json([{ id: 'entry-1', folio: 'ASI-0001', description: 'Apertura de caja', date: '2026-11-25', currency: 'MXN', status: 'POSTED', lines: [] }])
      if (url.includes('/balance-sheet')) return Response.json({ assets: 0, liabilities: 0, equity: 0, liabilitiesAndEquity: 0 })
      if (url.includes('/income-statement')) return Response.json({ income: 0, expenses: 0, netResult: 0 })
      throw new Error(`Ruta inesperada: ${url}`)
    })
    vi.stubGlobal('fetch', fetcher)
    const runCompany = <T,>(request: (current: CompanySession) => Promise<T>) => request(session)
    const user = userEvent.setup()
    render(<AccountingView session={session} runCompany={runCompany} canManage canRead section="contabilidadAsientos" />)
    await user.click(await screen.findByRole('button', { name: 'Revertir asiento ASI-0001' }))
    await user.click(screen.getByRole('button', { name: 'Confirmar reversa ASI-0001' }))

    expect(await screen.findByText('Asiento ASI-0001 revertido.')).toBeVisible()
    const reverseCall = fetcher.mock.calls.find(([url, init]) => String(url).endsWith('/entries/entry-1/reverse') && init?.method === 'POST')
    expect(reverseCall).toBeDefined()
    expect(new Headers(reverseCall?.[1]?.headers).get('idempotency-key')).toBeTruthy()
    expect(JSON.parse(String(reverseCall?.[1]?.body))).toHaveProperty('date')
  })
})
