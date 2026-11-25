import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CompanyPickerView } from './auth/CompanyPickerView'
import { EmployeeInvitationView } from './auth/EmployeeInvitationView'
import {
  signIn,
  loadCompanies,
  enterCompanySession,
  reenterCompany,
  signOut,
  can,
  type AccountSession,
  type CompanySession,
  type Session,
} from './auth/session'
import type { CompanyAccess } from './api/types'
import { acceptEmployeeInvitation, activateCompany, createCompanyOnboarding, getEmployeeInvitation, listBranches, registerAccount } from './api/companyManagement'
import type { CompanyOnboardingRequest } from './api/types'
import { listBranchWarehouses } from './api/inventory'
import { branchLabel } from './ventas/catalog'
import { allowedRoute, menuFor, routeForPath, routePath, warehouseIdForPath, type AppRoute } from './app/routes'
import { runWithCompanySession } from './auth/companyRequest'
import { SignInView } from './auth/SignInView'
import { ProductsView } from './products/ProductsView'
import { WarehousesView } from './warehouses/WarehousesView'
import { InventoryView } from './inventory/InventoryView'
import { PointOfSaleView } from './pos/PointOfSaleView'
import { SalesView } from './sales/SalesView'
import { CompanySettingsView } from './settings/CompanySettingsView'
import { AccountingView } from './accounting/AccountingView'
import './App.css'

const fetcher = (input: RequestInfo | URL, init?: RequestInit) => window.fetch(input, init)
const branchPreferenceKey = (companyId: string) => `jcomercy.branch.${companyId}`
const routeTitles: Partial<Record<AppRoute, string>> = {
  almacenDetalle: 'Detalle del almacén', contabilidadCuentas: 'Catálogo de cuentas', contabilidadPeriodos: 'Períodos contables',
  contabilidadAsientos: 'Asientos', contabilidadMayor: 'Libro mayor', contabilidadBalanza: 'Balanza de comprobación',
  contabilidadEstados: 'Estados financieros', contabilidadEquivalencias: 'Equivalencias de cuentas',
}

function accountFrom(session: CompanySession): AccountSession {
  return {
    state: 'account',
    accountId: session.accountId,
    accountToken: session.accountToken,
    refreshToken: session.refreshToken,
    accountExpiresAt: session.accountExpiresAt,
  }
}

async function loadBranchLabels(session: CompanySession): Promise<Record<string, string>> {
  if (can(session, 'branches.read')) {
    try {
      const response = await listBranches(fetcher, session.companyId, session.companyToken)
      return Object.fromEntries(
        response.data.items
          .map((branch) => [branch.publicBranchId, branch.name?.trim() ?? ''] as const)
          .filter(([branchId, name]) => session.branchIds.includes(branchId) && name)
      )
    } catch {
      return {}
    }
  }

  if (!can(session, 'inventory.warehouses.read')) return {}

  const labels = await Promise.all(
    session.branchIds.map(async (branchId) => {
      try {
        const response = await listBranchWarehouses(fetcher, branchId, session.companyToken)
        const label = branchLabel(response.data, branchId)
        return label === 'Tu sucursal' ? null : ([branchId, label] as const)
      } catch {
        return null
      }
    })
  )
  return Object.fromEntries(labels.filter((label): label is readonly [string, string] => label !== null))
}

function Brand() {
  return (
    <div className="brand-lockup">
      <svg aria-hidden="true" className="tag-mark" viewBox="0 0 32 32">
        <rect fill="var(--azul)" height="18" rx="5" transform="rotate(45 16 16)" width="18" x="7" y="7" />
        <circle cx="16" cy="9.5" fill="var(--papel)" r="2" />
      </svg>
      <span>JComercy</span>
    </div>
  )
}

function App() {
  const [session, setSession] = useState<Session>({ state: 'signed-out' })
  const pendingCompanyCreation = useRef<{ request: string; idempotencyKey: string; companyId?: string } | null>(null)
  const [activeCompany, setActiveCompany] = useState<CompanyAccess | null>(null)
  const [route, setRoute] = useState<AppRoute>(() => routeForPath(window.location.pathname))
  const [branchId, setBranchId] = useState('')
  const [branchLabels, setBranchLabels] = useState<Record<string, string>>({})

  useEffect(() => {
    const onPopState = () => setRoute(routeForPath(window.location.pathname))
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    if (session.state !== 'company') return
    if (!allowedRoute(route, session)) {
      const path = routePath(route)
      if (window.location.pathname !== path) window.history.replaceState(null, '', path)
    }
  }, [route, session])

  const visibleItems = useMemo(() => menuFor(session), [session])

  const runCompany = useCallback(
    async <T,>(request: (current: CompanySession) => Promise<T>): Promise<T> => {
      if (session.state !== 'company') throw new Error('Necesitas entrar a una empresa para continuar.')
      const result = await runWithCompanySession(session, request, (current) => reenterCompany(fetcher, current))
      if (result.session !== session) setSession(result.session)
      return result.data
    },
    [session]
  )

  async function handleSignIn(credentials: { email: string; password: string }) {
    setSession(await signIn(fetcher, credentials))
  }

  const handleInvitationSignIn = useCallback(
    (credentials: { email: string; password: string }) => signIn(fetcher, credentials),
    []
  )

  const loadInvitation = useCallback(
    async (code: string) => (await getEmployeeInvitation(fetcher, code)).data,
    []
  )

  const handleAcceptInvitation = useCallback(
    async (code: string, password?: string, accountToken?: string) => {
      await acceptEmployeeInvitation(fetcher, code, { password, accountToken })
    },
    []
  )

  const finishInvitation = useCallback((account: AccountSession) => {
    window.history.replaceState(null, '', '/')
    setRoute('inicio')
    setSession(account)
  }, [])

  async function handleRegister(request: Parameters<typeof registerAccount>[1]) {
    await registerAccount(fetcher, request, window.crypto.randomUUID())
  }

  async function handleCreateCompany(request: CompanyOnboardingRequest) {
    if (session.state !== 'account') throw new Error('Inicia sesión para crear tu empresa.')
    const requestFingerprint = JSON.stringify(request)
    let pending = pendingCompanyCreation.current
    if (!pending || (!pending.companyId && pending.request !== requestFingerprint)) {
      pending = { request: requestFingerprint, idempotencyKey: window.crypto.randomUUID() }
      pendingCompanyCreation.current = pending
    }
    if (!pending.companyId) {
      const created = await createCompanyOnboarding(fetcher, session.accountId, session.accountToken, request, pending.idempotencyKey)
      pending.companyId = created.data.company.publicCompanyId
    }
    await activateCompany(fetcher, session.accountId, pending.companyId, session.accountToken, `${pending.idempotencyKey}-activation`)
    pendingCompanyCreation.current = null
  }

  async function handleActivateCompany(companyId: string) {
    if (session.state !== 'account') throw new Error('Inicia sesión en tu cuenta para activar la empresa.')
    await activateCompany(fetcher, session.accountId, companyId, session.accountToken, window.crypto.randomUUID())
  }

  async function handleEnter(companyId: string, password?: string) {
    if (session.state === 'signed-out') throw new Error('La sesión terminó. Entra de nuevo.')
    const selected = (await loadCompanies(fetcher, session)).find((company) => company.publicCompanyId === companyId)
    if (!selected) throw new Error('Ya no tienes acceso a esta empresa. Actualiza la lista e inténtalo de nuevo.')
    const entered = await enterCompanySession(fetcher, session, companyId, password === undefined ? {} : { password })
    const labels = await loadBranchLabels(entered)
    const savedBranch = window.localStorage.getItem(branchPreferenceKey(entered.companyId))
    setBranchId(savedBranch && entered.branchIds.includes(savedBranch) ? savedBranch : (entered.branchIds[0] ?? ''))
    setBranchLabels(labels)
    setActiveCompany(selected)
    setSession(entered)
  }

  function navigate(next: AppRoute, warehouseId?: string) {
    setRoute(next)
    const path = routePath(next, warehouseId)
    if (window.location.pathname !== path) window.history.pushState(null, '', path)
  }

  function chooseBranch(next: string) {
    setBranchId(next)
    if (session.state === 'company') window.localStorage.setItem(branchPreferenceKey(session.companyId), next)
  }

  function returnToPicker() {
    if (session.state === 'company') setSession(accountFrom(session))
    setActiveCompany(null)
    setBranchId('')
    setBranchLabels({})
  }

  function closeSession() {
    if (session.state === 'company') window.localStorage.removeItem(branchPreferenceKey(session.companyId))
    setSession(signOut())
    setActiveCompany(null)
    setBranchId('')
    setBranchLabels({})
    navigate('inicio')
  }

  if (window.location.pathname === '/activar-acceso') {
    const code = new URLSearchParams(window.location.search).get('codigo') ?? ''
    return <EmployeeInvitationView
      acceptInvitation={handleAcceptInvitation}
      code={code}
      loadInvitation={loadInvitation}
      onAccepted={finishInvitation}
      signIn={handleInvitationSignIn}
    />
  }

  if (session.state === 'signed-out') {
    return <SignInView continueToCompany={handleSignIn} signIn={handleSignIn} register={handleRegister} />
  }

  if (session.state === 'account') {
    return <CompanyPickerView activateCompany={handleActivateCompany} createCompany={handleCreateCompany} enter={handleEnter} loadCompanies={() => loadCompanies(fetcher, session)} signOut={closeSession} />
  }

  const canChooseBranch = session.branchIds.length > 1
  const pageTitle = visibleItems.find((item) => item.route === route)?.label ?? routeTitles[route]

  function renderRoute(currentRoute: AppRoute, currentSession: CompanySession) {
    switch (currentRoute) {
      case 'inicio':
        return <HomeView items={visibleItems} onNavigate={navigate} />
      case 'productos':
        return (
          <ProductsView
            session={currentSession}
            runCompany={runCompany}
            canCreate={can(currentSession, 'inventory.products.manage')}
            canSetPrice={can(currentSession, 'sales.prices.write')}
            canReadPrice={can(currentSession, 'sales.read')}
            canReadStock={can(currentSession, 'inventory.stock.read')}
          />
        )
      case 'almacenes':
        return (
          <WarehousesView
            session={currentSession}
            runCompany={runCompany}
            canManage={can(currentSession, 'inventory.warehouses.manage')}
            canRead={can(currentSession, 'inventory.warehouses.read')}
            canReadStock={can(currentSession, 'inventory.stock.read')}
            onNavigate={navigate}
          />
        )
      case 'almacenDetalle':
        return (
          <WarehousesView
            session={currentSession}
            runCompany={runCompany}
            canManage={can(currentSession, 'inventory.warehouses.manage')}
            canRead={can(currentSession, 'inventory.warehouses.read')}
            canReadStock={can(currentSession, 'inventory.stock.read')}
            warehouseId={warehouseIdForPath(window.location.pathname) ?? ''}
            onNavigate={navigate}
          />
        )
      case 'inventario':
        return (
          <InventoryView
            session={currentSession}
            runCompany={runCompany}
            branchId={branchId}
            canRead={can(currentSession, 'inventory.stock.read')}
            canWrite={can(currentSession, 'inventory.stock.write')}
            canAdjust={can(currentSession, 'inventory.stock.adjust')}
          />
        )
      case 'vender':
        return (
          <PointOfSaleView
            session={currentSession}
            runCompany={runCompany}
            branchId={branchId}
            canReadStock={can(currentSession, 'inventory.stock.read')}
            onNavigate={navigate}
          />
        )
      case 'ventas':
        return (
          <SalesView
            session={currentSession}
            runCompany={runCompany}
            branchId={branchId}
            canCancel={can(currentSession, 'sales.cancel')}
          />
        )
      case 'contabilidad':
      case 'contabilidadCuentas':
      case 'contabilidadPeriodos':
      case 'contabilidadAsientos':
      case 'contabilidadMayor':
      case 'contabilidadBalanza':
      case 'contabilidadEstados':
      case 'contabilidadEquivalencias':
        return <AccountingView session={currentSession} runCompany={runCompany} canManage={can(currentSession, 'accounting.manage')} canRead={can(currentSession, 'accounting.read')} section={currentRoute} onNavigate={navigate} />
      case 'configuracion':
        return <CompanySettingsView session={currentSession} branchId={branchId} />
      default:
        return <ComingSoon route={currentRoute} />
    }
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Saltar al contenido
      </a>
      <aside className="sidebar">
        <Brand />
        <button className="company-switcher" onClick={returnToPicker} type="button">
          {activeCompany?.logoUrl ? (
            <img alt="" className="company-avatar" src={activeCompany.logoUrl} />
          ) : (
            <span aria-hidden="true" className="company-avatar">
              {activeCompany?.tradeName.slice(0, 1).toLocaleUpperCase('es') ?? 'J'}
            </span>
          )}
          <span className="company-switcher-copy">
            <small>Empresa activa</small>
            <strong>{activeCompany?.tradeName ?? 'Tu empresa'}</strong>
          </span>
          <span aria-hidden="true" className="switch-mark">
            ⌄
          </span>
        </button>
        <nav aria-label="Navegación principal" className="primary-nav">
          {visibleItems.map((item) => (
            <button
              aria-current={route === item.route || (item.route === 'almacenes' && route === 'almacenDetalle') || (item.route === 'contabilidad' && route.startsWith('contabilidad')) ? 'page' : undefined}
              className={`nav-item ${route === item.route || (item.route === 'almacenes' && route === 'almacenDetalle') || (item.route === 'contabilidad' && route.startsWith('contabilidad')) ? 'is-active' : ''}`}
              key={item.route}
              onClick={() => navigate(item.route)}
              type="button"
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <p className="access-label">{activeCompany?.relationship === 'OWNER' ? 'Dueña o dueño' : 'Tu acceso'}</p>
          <button className="nav-item quiet-action" onClick={returnToPicker} type="button">
            Cambiar empresa
          </button>
          <button className="nav-item quiet-action" onClick={closeSession} type="button">
            Cerrar sesión
          </button>
        </div>
      </aside>
      <main className="main-shell" id="main-content">
        <header className="topbar">
          <div className="topbar-context">
            <span>{activeCompany?.tradeName ?? 'JComercy'}</span>
            <strong>{pageTitle ?? 'Acceso'}</strong>
          </div>
          {canChooseBranch ? (
            <label className="branch-select">
              <span>Sucursal activa</span>
              <select aria-label="Sucursal activa" onChange={(event) => chooseBranch(event.target.value)} value={branchId}>
                {session.branchIds.map((id, index) => (
                  <option key={id} value={id}>
                    {branchLabels[id] ?? `Sucursal ${index + 1}`}
                  </option>
                ))}
              </select>
            </label>
          ) : session.branchIds.length === 1 ? (
            <p className="branch-single">Sucursal activa · 1 asignada</p>
          ) : null}
        </header>
        <section className="content-area">
          {allowedRoute(route, session) ? renderRoute(route, session) : <AccessDenied onHome={() => navigate('inicio')} />}
        </section>
      </main>
    </div>
  )
}

function HomeView({ items, onNavigate }: { items: ReturnType<typeof menuFor>; onNavigate: (route: AppRoute) => void }) {
  return (
    <section className="home-view" aria-labelledby="home-title">
      <p className="eyebrow">Tu operación</p>
      <h1 id="home-title">¿Qué necesitas hacer?</h1>
      <p className="home-intro">Elige una parte de tu negocio para continuar.</p>
      <nav aria-label="Accesos disponibles" className="shortcut-list">
        {items
          .filter((item) => item.route !== 'inicio')
          .map((item) => (
            <button className="shortcut-row" key={item.route} onClick={() => onNavigate(item.route)} type="button">
              <span>{item.label}</span>
              <span aria-hidden="true">›</span>
            </button>
          ))}
      </nav>
      {items.length === 1 && (
        <p className="empty-access">
          No hay otras áreas disponibles para tu acceso. Pide a quien administra la cuenta que te dé acceso si lo necesitas.
        </p>
      )}
    </section>
  )
}

function ComingSoon({ route }: { route: AppRoute }) {
  const title = menuItemsLabel(route)
  return (
    <section className="simple-view" aria-labelledby="page-title">
      <p className="eyebrow">Tu operación</p>
      <h1 id="page-title">{title}</h1>
      <p>Esta parte estará disponible en una siguiente etapa.</p>
    </section>
  )
}

function menuItemsLabel(route: AppRoute) {
  const labels: Partial<Record<AppRoute, string>> = {
      inicio: 'Inicio',
      productos: 'Productos',
      almacenes: 'Almacenes',
      inventario: 'Inventario',
      vender: 'Punto de venta',
      ventas: 'Ventas',
      contabilidad: 'Contabilidad',
      configuracion: 'Configuración',
  }
  return routeTitles[route] ?? labels[route] ?? 'JComercy'
}

function AccessDenied({ onHome }: { onHome: () => void }) {
  return (
    <section className="simple-view access-denied" aria-labelledby="denied-title">
      <h1 id="denied-title">No tienes acceso a esto</h1>
      <p>Pide acceso a quien administra la cuenta.</p>
      <button className="button button-primary" onClick={onHome} type="button">
        Volver a Inicio
      </button>
    </section>
  )
}

export default App
