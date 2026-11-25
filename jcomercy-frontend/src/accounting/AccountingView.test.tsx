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
})
