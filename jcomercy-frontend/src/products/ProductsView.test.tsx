import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { CompanySession } from '../auth/session'
import { ProductsView } from './ProductsView'

const session: CompanySession = {
  state: 'company', accountId: 'acct-1', accountToken: 'account-token', refreshToken: 'refresh', accountExpiresAt: 9_999_999_999_999,
  companyToken: 'company-token', companyId: 'company-1', branchIds: ['branch-1'], permissions: ['*'], expiresAt: 9_999_999_999_999,
}

const product = { id: 'product-1', publicProductId: 'public-product-1', companyId: 'company-1', sku: 'CAF-250', name: 'Café molido', categoryId: null, stockUnitCode: 'PZA', purchaseUnitCode: 'PZA', saleUnitCode: 'PZA', netQuantity: null, netQuantityUnitCode: null, trackingMode: 'NONE', allowNegativeStock: false, status: 'ACTIVE' }

function backend() {
  let products = [product]
  const fetcher = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    if (url.endsWith('/units-of-measure')) return Response.json([{ code: 'PZA', name: 'Pieza', symbol: 'pza', dimension: 'COUNT' }])
    if (url.endsWith('/products') && init?.method === 'POST') {
      const body = JSON.parse(String(init.body))
      if (body.sku === 'CAF-250') return Response.json({ code: 'PRODUCT_ALREADY_EXISTS' }, { status: 409 })
      const created = { ...product, ...body, id: 'product-2', publicProductId: 'public-product-2' }
      products = [...products, created]
      return Response.json(created, { status: 201 })
    }
    if (url.endsWith('/products')) return Response.json(products)
    if (url.endsWith('/prices') && init?.method === 'GET') return Response.json([{ productId: 'product-1', amount: 45.5, currency: 'MXN', updatedAt: '2026-11-19T12:00:00Z' }])
    if (url.endsWith('/price') && init?.method === 'PUT') return Response.json({ productId: 'product-1', ...JSON.parse(String(init.body)), updatedAt: '2026-11-19T12:00:00Z' })
    if (url.endsWith('/stock/availability')) return Response.json([{ warehouseId: 'warehouse-1', productId: 'product-1', onHand: 10, reserved: 2, available: 8 }])
    throw new Error(`Ruta inesperada: ${url}`)
  })
  vi.stubGlobal('fetch', fetcher)
  const runCompany = <T,>(request: (current: CompanySession) => Promise<T>) => request(session)
  return { fetcher, runCompany }
}

describe('ProductsView', () => {
  it('muestra productos, precio, existencia y búsqueda; el permiso ausente deja la lista en solo lectura', async () => {
    const { runCompany } = backend()
    render(<ProductsView session={session} runCompany={runCompany} canCreate={false} canSetPrice={false} canReadPrice canReadStock />)

    expect(await screen.findByText('Café molido')).toBeVisible()
    expect(screen.getByText('$45.50')).toBeVisible()
    expect(screen.getByText('8 disponibles')).toBeVisible()
    expect(screen.getByText('Solo lectura')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Agregar producto' })).not.toBeInTheDocument()
    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar producto' }), 'CAF-')
    expect(screen.getByText('Café molido')).toBeVisible()
    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar producto' }), { target: { value: 'azúcar' } })
    expect(screen.queryByText('Café molido')).not.toBeInTheDocument()
  })

  it('crea producto con unidades, informa el éxito y mantiene la existencia negativa en opciones avanzadas', async () => {
    const { fetcher, runCompany } = backend()
    const user = userEvent.setup()
    render(<ProductsView session={session} runCompany={runCompany} canCreate canSetPrice canReadPrice canReadStock />)
    await user.click(await screen.findByRole('button', { name: 'Agregar producto' }))
    await user.type(screen.getByLabelText('Nombre'), 'Té verde')
    await user.type(screen.getByLabelText('Código (SKU)'), 'TE-01')
    await user.selectOptions(screen.getByLabelText('Unidad de existencias'), 'PZA')
    await user.selectOptions(screen.getByLabelText('Unidad de venta'), 'PZA')
    expect(screen.getByLabelText('Permitir existencia negativa')).not.toBeVisible()
    await user.click(screen.getByText('Opciones avanzadas'))
    expect(screen.getByLabelText('Permitir existencia negativa')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Guardar producto' }))

    expect(await screen.findByText('Listo, producto agregado.')).toBeVisible()
    expect(screen.getByText('Té verde')).toBeVisible()
    const createCall = fetcher.mock.calls.find(([, init]) => init?.method === 'POST')
    expect(createCall).toBeDefined()
    expect(new Headers(createCall?.[1]?.headers).get('idempotency-key')).toBeTruthy()
    expect(JSON.parse(String(createCall?.[1]?.body))).toMatchObject({ sku: 'TE-01', name: 'Té verde', stockUnitCode: 'PZA', saleUnitCode: 'PZA', trackingMode: 'NONE', allowNegativeStock: false })

    await user.click(screen.getByRole('button', { name: 'Agregar producto' }))
    await user.type(screen.getByLabelText('Nombre'), 'Café duplicado')
    await user.type(screen.getByLabelText('Código (SKU)'), 'CAF-250')
    await user.click(screen.getByRole('button', { name: 'Guardar producto' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Ya tienes un producto con ese código.')
  })

  it('fija precio en centavos exactos y traduce un conflicto de SKU', async () => {
    const { fetcher, runCompany } = backend()
    const user = userEvent.setup()
    render(<ProductsView session={session} runCompany={runCompany} canCreate canSetPrice canReadPrice canReadStock />)
    await user.click(await screen.findByRole('button', { name: 'Cambiar precio para Café molido' }))
    const priceInput = screen.getByLabelText('Precio para Café molido')
    await user.clear(priceInput)
    await user.type(priceInput, '99.90')
    await user.click(screen.getByRole('button', { name: 'Guardar precio' }))
    await waitFor(() => expect(fetcher.mock.calls.map(([url, init]) => [String(url), init?.method])).toContainEqual(['/api/sales/api/v1/companies/company-1/products/product-1/price', 'PUT']))
    const priceCall = fetcher.mock.calls.find(([url, init]) => String(url).endsWith('/price') && init?.method === 'PUT')
    expect(JSON.parse(String(priceCall?.[1]?.body))).toEqual({ amount: 99.9, currency: 'MXN' })
    expect(await screen.findByText('$99.90')).toBeVisible()
  })
})
