import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { ApiError } from '../api/http'
import { closePeriod, createAccount, createPeriod, getAccountMappings, getBalanceSheet, getGeneralLedger, getIncomeStatement, getTrialBalance, listAccounts, listEntries, listPeriods, postEntry, reverseEntry, saveAccountMapping, type AccountType, type AccountingAccount, type AccountingPeriod, type BalanceSheet, type GeneralLedgerRow, type IncomeStatement, type JournalEntry, type TrialBalanceRow } from '../api/accounting'
import type { CompanySession } from '../auth/session'
import type { AppRoute } from '../app/routes'
import './accounting.css'

type Props = { session: CompanySession; runCompany: <T>(request: (session: CompanySession) => Promise<T>) => Promise<T>; canManage: boolean; canRead: boolean; section?: AppRoute; onNavigate?: (route: AppRoute) => void }
type Mode = 'account' | 'period' | 'entry' | null
type Line = { accountCode: string; side: 'debit' | 'credit'; amount: string; branchId: string }
const accountTypes: [AccountType, string][] = [['ASSET','Activo'],['LIABILITY','Pasivo'],['EQUITY','Capital'],['INCOME','Ingreso'],['EXPENSE','Gasto']]
const mappingPurposes = [['CASH','Efectivo'],['SALES_INCOME','Ingresos por ventas'],['INVENTORY_ASSET','Inventario'],['COGS','Costo de mercancía'],['ACCOUNTS_RECEIVABLE','Cuentas por cobrar'],['ACCOUNTS_PAYABLE','Cuentas por pagar'],['EQUITY','Capital']] as const
const today = () => new Date().toISOString().slice(0, 10)
const startOfYear = () => `${new Date().getFullYear()}-01-01`

const accountingSections: { route: AppRoute; label: string }[] = [
  { route: 'contabilidad', label: 'Resumen' }, { route: 'contabilidadCuentas', label: 'Cuentas' },
  { route: 'contabilidadPeriodos', label: 'Períodos' }, { route: 'contabilidadAsientos', label: 'Asientos' },
  { route: 'contabilidadMayor', label: 'Libro mayor' }, { route: 'contabilidadBalanza', label: 'Balanza' },
  { route: 'contabilidadEstados', label: 'Estados financieros' }, { route: 'contabilidadEquivalencias', label: 'Equivalencias' },
]

export function AccountingView({ session, runCompany, canManage, canRead, section = 'contabilidad', onNavigate }: Props) {
  const [accounts, setAccounts] = useState<AccountingAccount[]>([])
  const [periods, setPeriods] = useState<AccountingPeriod[]>([])
  const [entries, setEntries] = useState<JournalEntry[]>([])
  const [balance, setBalance] = useState<TrialBalanceRow[]>([])
  const [mappingSelections, setMappingSelections] = useState<Record<string,string>>({})
  const [balanceSheet, setBalanceSheet] = useState<BalanceSheet>({ assets: 0, liabilities: 0, equity: 0, liabilitiesAndEquity: 0 })
  const [incomeStatement, setIncomeStatement] = useState<IncomeStatement>({ income: 0, expenses: 0, netResult: 0 })
  const [ledgerAccountCode, setLedgerAccountCode] = useState('')
  const [ledgerRows, setLedgerRows] = useState<GeneralLedgerRow[]>([])
  const [from, setFrom] = useState(startOfYear)
  const [to, setTo] = useState(today)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  const [mode, setMode] = useState<Mode>(null)
  const [saving, setSaving] = useState(false)
  const [closingPeriodId, setClosingPeriodId] = useState('')
  const [confirmReversalId, setConfirmReversalId] = useState('')
  const [reversingEntryId, setReversingEntryId] = useState('')
  const reversalKeys = useRef<Record<string, string>>({})
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [type, setType] = useState<AccountType>('ASSET')
  const [periodName, setPeriodName] = useState('')
  const [periodStart, setPeriodStart] = useState(startOfYear)
  const [periodEnd, setPeriodEnd] = useState(today)
  const [description, setDescription] = useState('')
  const [entryDate, setEntryDate] = useState(today)
  const [lines, setLines] = useState<Line[]>([
    { accountCode: '', side: 'debit', amount: '', branchId: '' },
    { accountCode: '', side: 'credit', amount: '', branchId: '' },
  ])

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const data = await runCompany(async (current) => Promise.all([
        listAccounts(window.fetch.bind(window), current.companyId, current.companyToken),
        listPeriods(window.fetch.bind(window), current.companyId, current.companyToken),
        listEntries(window.fetch.bind(window), current.companyId, current.companyToken),
        getTrialBalance(window.fetch.bind(window), current.companyId, current.companyToken, from, to),
        getAccountMappings(window.fetch.bind(window), current.companyId, current.companyToken),
        getBalanceSheet(window.fetch.bind(window), current.companyId, current.companyToken, to),
        getIncomeStatement(window.fetch.bind(window), current.companyId, current.companyToken, from, to),
      ]))
      setAccounts(data[0].data); setPeriods(data[1].data); setEntries(data[2].data); setBalance(data[3].data)
      setBalanceSheet(data[5].data); setIncomeStatement(data[6].data)
      setMappingSelections(Object.fromEntries(data[4].data.map((mapping) => [mapping.purpose,mapping.accountCode])))
    } catch (reason) {
      setError(reason instanceof ApiError && reason.status === 403 ? 'No tienes acceso a la contabilidad de esta empresa.' : 'No pudimos cargar la contabilidad. Revisa tu conexión e inténtalo de nuevo.')
    } finally { setLoading(false) }
  }, [from, to, runCompany])
  const loadRef = useRef(load)
  useEffect(() => { loadRef.current = load }, [load])
  useEffect(() => { void loadRef.current() }, [session.companyId,from,to])

  useEffect(() => {
    if (section !== 'contabilidadMayor' || !ledgerAccountCode) return
    let active = true
    void runCompany(async (current) => getGeneralLedger(window.fetch.bind(window), current.companyId, current.companyToken, ledgerAccountCode, from, to))
      .then((response) => { if (active) setLedgerRows(response.data) })
      .catch(() => { if (active) setError('No pudimos consultar el libro mayor. Revisa el período y vuelve a intentarlo.') })
    return () => { active = false }
  }, [section, ledgerAccountCode, from, to, runCompany])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (saving || !mode) return
    setSaving(true); setError(''); setFeedback('')
    try {
      await runCompany(async (current) => {
        if (mode === 'account') return createAccount(window.fetch.bind(window), current.companyId, current.companyToken, { code: code.trim(), name: name.trim(), type })
        if (mode === 'period') return createPeriod(window.fetch.bind(window), current.companyId, current.companyToken, { name: periodName.trim(), startDate: periodStart, endDate: periodEnd })
        const entryLines = lines.map((line) => ({ accountCode: line.accountCode, branchId: line.branchId || null,
          debit: line.side === 'debit' ? Number(line.amount) : 0, credit: line.side === 'credit' ? Number(line.amount) : 0 }))
        return postEntry(window.fetch.bind(window), current.companyId, current.companyToken, crypto.randomUUID(), {
          description: description.trim(), date: entryDate, currency: 'MXN', lines: entryLines,
        })
      })
      setFeedback(mode === 'account' ? 'Cuenta agregada.' : mode === 'period' ? 'Período contable creado.' : 'Asiento registrado.')
      setMode(null); setCode(''); setName(''); setPeriodName(''); setDescription('')
      await load()
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'No pudimos guardar. Revisa los datos e inténtalo de nuevo.')
    } finally { setSaving(false) }
  }
  async function saveMapping(purpose: string, accountCode: string) {
    setError(''); setFeedback('')
    try {
      await runCompany((current) => saveAccountMapping(window.fetch.bind(window), current.companyId, current.companyToken, purpose, accountCode))
      setFeedback('Equivalencia contable guardada.')
      await load()
    } catch (reason) { setError(reason instanceof ApiError ? reason.message : 'No pudimos guardar la equivalencia contable.') }
  }

  async function closeAccountingPeriod(period: AccountingPeriod) {
    if (!period.id || closingPeriodId) return
    setClosingPeriodId(period.id); setError(''); setFeedback('')
    try {
      await runCompany((current) => closePeriod(window.fetch.bind(window), current.companyId, current.companyToken, period.id!))
      setFeedback(`Período ${period.name} cerrado.`)
      await load()
    } catch (reason) { setError(reason instanceof ApiError ? reason.message : 'No pudimos cerrar el período. Revisa si hay movimientos pendientes.') }
    finally { setClosingPeriodId('') }
  }

  async function reverseJournalEntry(entry: JournalEntry) {
    if (reversingEntryId) return
    const key = reversalKeys.current[entry.id] ?? crypto.randomUUID()
    reversalKeys.current[entry.id] = key
    setReversingEntryId(entry.id); setError(''); setFeedback('')
    try {
      await runCompany((current) => reverseEntry(window.fetch.bind(window), current.companyId, current.companyToken, entry.id, today(), key))
      reversalKeys.current[entry.id] = ''
      setConfirmReversalId('')
      setFeedback(`Asiento ${entry.folio} revertido.`)
      await load()
    } catch (reason) { setError(reason instanceof ApiError ? reason.message : 'No pudimos revertir el asiento. Revisa su período y vuelve a intentarlo.') }
    finally { setReversingEntryId('') }
  }

  const totalDebit = balance.reduce((sum, row) => sum + Number(row.debit), 0)
  const totalCredit = balance.reduce((sum, row) => sum + Number(row.credit), 0)
  const openPeriods = periods.filter((period) => !period.closed)
  const is = (...sections: AppRoute[]) => sections.includes(section)
  const sectionTitle = accountingSections.find((item) => item.route === section)?.label ?? 'Resumen'
  const sectionDescription: Partial<Record<AppRoute, string>> = {
    contabilidad: 'Revisa los saldos y movimientos recientes de tu negocio.', contabilidadCuentas: 'Organiza las cuentas que usa tu negocio.',
    contabilidadPeriodos: 'Define los períodos y cierra los que ya revisaste.', contabilidadAsientos: 'Registra, consulta y corrige los movimientos contables.',
    contabilidadMayor: 'Consulta cada movimiento y el saldo progresivo de una cuenta.', contabilidadBalanza: 'Comprueba que los cargos y abonos estén equilibrados.',
    contabilidadEstados: 'Revisa activos, pasivos, capital, ingresos y gastos del período.', contabilidadEquivalencias: 'Indica qué cuenta corresponde a cada uso del negocio.',
  }
  if (!canRead) return <section aria-labelledby="accounting-title"><h1 id="accounting-title">Contabilidad</h1><p>No tienes acceso a la contabilidad de esta empresa.</p></section>
  return <section className="accounting-view" aria-labelledby="accounting-title">
    <header className="accounting-header"><div><p className="eyebrow">Contabilidad</p><h1 id="accounting-title">{sectionTitle}</h1><p>{sectionDescription[section]}</p></div>
      {canManage && <div className="accounting-actions"><button className="text-button" type="button" onClick={() => setMode('account')}>Agregar cuenta</button><button className="text-button" type="button" onClick={() => setMode('period')}>Nuevo período</button><button className="button button-primary" type="button" onClick={() => setMode('entry')}>Registrar asiento</button></div>}
    </header>
    <nav aria-label="Secciones de contabilidad" className="accounting-section-nav">{accountingSections.map((item) => <button aria-current={section === item.route ? 'page' : undefined} className={section === item.route ? 'is-active' : ''} key={item.route} onClick={() => onNavigate?.(item.route)} type="button">{item.label}</button>)}</nav>
    {feedback && <p className="accounting-feedback" role="status">{feedback}</p>}
    {error && <div className="accounting-error" role="alert"><p>{error}</p><button className="text-button" type="button" onClick={() => void load()}>Reintentar</button></div>}
    {mode && <form className="accounting-form" onSubmit={(event) => void submit(event)}>
      <div className="accounting-form-heading"><h2>{mode === 'account' ? 'Agregar cuenta' : mode === 'period' ? 'Nuevo período contable' : 'Registrar asiento'}</h2><button className="text-button" type="button" onClick={() => setMode(null)}>Cerrar</button></div>
      {mode === 'account' && <><label><span>Código</span><input autoComplete="off" maxLength={20} onChange={(event) => setCode(event.target.value)} required value={code} /></label><label><span>Nombre de la cuenta</span><input onChange={(event) => setName(event.target.value)} required value={name} /></label><label><span>Tipo de cuenta</span><select onChange={(event) => setType(event.target.value as AccountType)} value={type}>{accountTypes.map(([key,label]) => <option key={key} value={key}>{label}</option>)}</select></label></>}
      {mode === 'period' && <><label><span>Nombre</span><input placeholder="Ejemplo: Enero 2027" onChange={(event) => setPeriodName(event.target.value)} required value={periodName} /></label><label><span>Desde</span><input type="date" onChange={(event) => setPeriodStart(event.target.value)} required value={periodStart} /></label><label><span>Hasta</span><input type="date" onChange={(event) => setPeriodEnd(event.target.value)} required value={periodEnd} /></label></>}
      {mode === 'entry' && <><label><span>Descripción</span><input onChange={(event) => setDescription(event.target.value)} required value={description} /></label><label><span>Fecha</span><input type="date" onChange={(event) => setEntryDate(event.target.value)} required value={entryDate} /></label>
        {lines.map((line, index) => <div className="accounting-line-form" key={index}><label><span>Cuenta {index + 1}</span><select required value={line.accountCode} onChange={(event) => setLines((rows) => rows.map((row, rowIndex) => rowIndex === index ? { ...row, accountCode: event.target.value } : row))}><option value="">Elige una cuenta</option>{accounts.filter((account) => account.active).map((account) => <option key={account.code} value={account.code}>{account.code} · {account.name}</option>)}</select></label><label><span>Movimiento</span><select value={line.side} onChange={(event) => setLines((rows) => rows.map((row, rowIndex) => rowIndex === index ? { ...row, side: event.target.value as Line['side'] } : row))}><option value="debit">Debe</option><option value="credit">Haber</option></select></label><label><span>Monto (MXN)</span><input inputMode="decimal" min="0.01" onChange={(event) => setLines((rows) => rows.map((row, rowIndex) => rowIndex === index ? { ...row, amount: event.target.value } : row))} required type="number" value={line.amount} /></label><label><span>Sucursal (opcional)</span><select value={line.branchId} onChange={(event) => setLines((rows) => rows.map((row, rowIndex) => rowIndex === index ? { ...row, branchId: event.target.value } : row))}><option value="">Empresa</option>{session.branchIds.map((branch,index) => <option key={branch} value={branch}>Sucursal {index + 1}</option>)}</select></label>{lines.length > 2 && <button className="text-button" aria-label={`Quitar cuenta ${index + 1}`} onClick={() => setLines((rows) => rows.filter((_,rowIndex) => rowIndex !== index))} type="button">Quitar</button>}</div>)}
        <button className="text-button accounting-add-line" onClick={() => setLines((rows) => [...rows,{accountCode:'',side:'credit',amount:'',branchId:''}])} type="button">Agregar otra cuenta al asiento</button>
        {!openPeriods.length && <p className="accounting-note">Primero crea un período contable abierto para la fecha del asiento.</p>}
      </>}
      <div className="accounting-form-actions"><button className="button button-primary" disabled={saving || (mode === 'entry' && (!openPeriods.length || accounts.length < 2))} type="submit">{saving ? 'Guardando…' : mode === 'account' ? 'Guardar cuenta' : mode === 'period' ? 'Crear período' : 'Guardar asiento'}</button></div>
    </form>}
    {loading ? <p role="status">Cargando contabilidad…</p> : !error && <>
      {is('contabilidad','contabilidadEquivalencias') && <details className="accounting-mappings" open={section === 'contabilidadEquivalencias'}><summary>Equivalencias de cuentas</summary><p>Indica qué cuenta corresponde a cada uso del negocio.</p>
        {mappingPurposes.map(([purpose,label]) => <div className="accounting-mapping-row" key={purpose}><span>{label}</span><select aria-label={`Cuenta para ${label}`} value={mappingSelections[purpose] ?? ''} onChange={(event) => setMappingSelections((current) => ({...current,[purpose]:event.target.value}))}><option value="">Sin asignar</option>{accounts.filter((account) => account.active).map((account) => <option key={account.code} value={account.code}>{account.code} · {account.name}</option>)}</select><button aria-label={`Guardar equivalencia de ${label}`} className="text-button" disabled={!canManage || !mappingSelections[purpose]} onClick={() => void saveMapping(purpose,mappingSelections[purpose])} type="button">Guardar</button></div>)}
      </details>}
      {is('contabilidad','contabilidadCuentas') && <section className="accounting-section"><h2>Catálogo de cuentas</h2>{accounts.length ? <div className="accounting-table-wrap"><table><thead><tr><th>Código</th><th>Cuenta</th><th>Tipo</th><th>Estado</th></tr></thead><tbody>{accounts.map((account) => <tr key={account.code}><td><code>{account.code}</code></td><td>{account.name}</td><td>{accountTypes.find(([type]) => type === account.type)?.[1] ?? account.type}</td><td>{account.active ? 'Activa' : 'Inactiva'}</td></tr>)}</tbody></table></div> : <p>Aún no hay cuentas. Agrega las cuentas que usa tu negocio para organizar los movimientos.</p>}</section>}
      {is('contabilidad','contabilidadPeriodos') && <section className="accounting-section"><h2>Períodos</h2>{periods.length ? <ul className="accounting-periods">{periods.map((period) => <li key={period.id ?? period.name}><strong>{period.name}</strong><span>{period.startDate} — {period.endDate}</span><span>{period.closed ? 'Cerrado' : 'Abierto'}</span>{canManage && !period.closed && period.id && <button className="text-button" disabled={Boolean(closingPeriodId)} onClick={() => void closeAccountingPeriod(period)} type="button">{closingPeriodId === period.id ? 'Cerrando período…' : `Cerrar período ${period.name}`}</button>}</li>)}</ul> : <p>Aún no hay períodos contables.</p>}</section>}
      {is('contabilidad','contabilidadBalanza') && <section className="accounting-section"><div className="accounting-section-heading"><h2>Balanza de comprobación</h2><div className="accounting-dates"><label><span>Desde</span><input type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></label><label><span>Hasta</span><input type="date" value={to} onChange={(event) => setTo(event.target.value)} /></label></div></div>
        {balance.length ? <div className="accounting-table-wrap"><table><thead><tr><th>Cuenta</th><th>Tipo</th><th>Debe</th><th>Haber</th></tr></thead><tbody>{balance.map((row) => <tr key={row.accountCode}><td><code>{row.accountCode}</code> {row.name}</td><td>{accountTypes.find(([type]) => type === row.type)?.[1] ?? row.type}</td><td>{Number(row.debit).toFixed(2)}</td><td>{Number(row.credit).toFixed(2)}</td></tr>)}</tbody><tfoot><tr><th colSpan={2}>Totales</th><th>{totalDebit.toFixed(2)}</th><th>{totalCredit.toFixed(2)}</th></tr></tfoot></table></div> : <p>La balanza aparecerá cuando registres movimientos en el período elegido.</p>}
      </section>}
      {is('contabilidad','contabilidadEstados') && <><section className="accounting-section"><h2>Balance general al {to}</h2><dl className="accounting-summary"><div><dt>Activos</dt><dd>{Number(balanceSheet.assets).toFixed(2)} MXN</dd></div><div><dt>Pasivos</dt><dd>{Number(balanceSheet.liabilities).toFixed(2)} MXN</dd></div><div><dt>Capital</dt><dd>{Number(balanceSheet.equity).toFixed(2)} MXN</dd></div><div><dt>Pasivo y capital</dt><dd>{Number(balanceSheet.liabilitiesAndEquity).toFixed(2)} MXN</dd></div></dl></section>
      <section className="accounting-section"><h2>Estado de resultados</h2><dl className="accounting-summary"><div><dt>Ingresos</dt><dd>{Number(incomeStatement.income).toFixed(2)} MXN</dd></div><div><dt>Gastos</dt><dd>{Number(incomeStatement.expenses).toFixed(2)} MXN</dd></div><div><dt>Resultado</dt><dd>{Number(incomeStatement.netResult).toFixed(2)} MXN</dd></div></dl></section></>}
      {is('contabilidad','contabilidadAsientos') && <section className="accounting-section"><h2>Asientos recientes</h2>{entries.length ? <ul className="accounting-entries">{entries.slice(0,10).map((entry) => <li key={entry.id}><div><code>{entry.folio}</code><strong>{entry.description}</strong></div><span>{entry.date} · {entry.currency}</span>{canManage && entry.status === 'POSTED' && <div className="accounting-reversal">{confirmReversalId === entry.id ? <><p>Se agregará un contraasiento y el original quedará en el historial.</p><button className="button button-secondary" disabled={Boolean(reversingEntryId)} onClick={() => void reverseJournalEntry(entry)} type="button">{reversingEntryId === entry.id ? 'Revirtiendo…' : `Confirmar reversa ${entry.folio}`}</button><button className="text-button" onClick={() => setConfirmReversalId('')} type="button">Cancelar</button></> : <button className="text-button" onClick={() => setConfirmReversalId(entry.id)} type="button">Revertir asiento {entry.folio}</button>}</div>}</li>)}</ul> : <p>Aún no hay asientos registrados.</p>}</section>}
      {is('contabilidadMayor') && <section className="accounting-section"><h2>Libro mayor</h2><div className="accounting-ledger-filters"><label><span>Cuenta</span><select aria-label="Cuenta del libro mayor" onChange={(event) => setLedgerAccountCode(event.target.value)} value={ledgerAccountCode}><option value="">Elige una cuenta</option>{accounts.map((account) => <option key={account.code} value={account.code}>{account.code} · {account.name}</option>)}</select></label><label><span>Desde</span><input aria-label="Desde" type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></label><label><span>Hasta</span><input aria-label="Hasta" type="date" value={to} onChange={(event) => setTo(event.target.value)} /></label></div>{!ledgerAccountCode ? <p>Elige una cuenta para consultar sus movimientos y saldo acumulado.</p> : ledgerRows.length ? <div className="accounting-table-wrap"><table><thead><tr><th>Fecha y folio</th><th>Movimiento</th><th>Debe</th><th>Haber</th><th>Saldo</th></tr></thead><tbody>{ledgerRows.map((row,index) => <tr key={`${row.folio}-${index}`}><td>{row.date}<br /><code>{row.folio}</code></td><td>{row.description}</td><td>{Number(row.debit).toFixed(2)}</td><td>{Number(row.credit).toFixed(2)}</td><td>Saldo: ${Number(row.balance).toFixed(2)} MXN</td></tr>)}</tbody></table></div> : <p>Aún no hay movimientos en esta cuenta para el período elegido.</p>}</section>}
      {is('contabilidadEstados') && <section aria-label="Gráficas de estados financieros" className="accounting-charts"><figure aria-label="Composición del balance general" role="img"><div className="accounting-chart-track"><span style={{ width: `${balanceSheet.liabilitiesAndEquity ? Math.min(100, Number(balanceSheet.liabilities) / Number(balanceSheet.liabilitiesAndEquity) * 100) : 0}%` }} /><span style={{ width: `${balanceSheet.liabilitiesAndEquity ? Math.min(100, Number(balanceSheet.equity) / Number(balanceSheet.liabilitiesAndEquity) * 100) : 0}%` }} /></div></figure><ul className="accounting-chart-values"><li>Activos: ${Number(balanceSheet.assets).toFixed(2)} MXN</li><li>Pasivos: ${Number(balanceSheet.liabilities).toFixed(2)} MXN</li><li>Capital: ${Number(balanceSheet.equity).toFixed(2)} MXN</li></ul><figure aria-label="Ingresos, gastos y resultado del período" role="img" className="accounting-bar-chart">{[['Ingresos',incomeStatement.income],['Gastos',incomeStatement.expenses],['Resultado',incomeStatement.netResult]].map(([label,value]) => <div key={label as string}><span>{label}</span><i style={{ width: `${Math.min(100, Math.abs(Number(value)) / Math.max(1, Number(incomeStatement.income), Number(incomeStatement.expenses), Math.abs(Number(incomeStatement.netResult))) * 100)}%` }} /></div>)}</figure><ul className="accounting-chart-values"><li>Ingresos: ${Number(incomeStatement.income).toFixed(2)} MXN</li><li>Gastos: ${Number(incomeStatement.expenses).toFixed(2)} MXN</li><li>Resultado: ${Number(incomeStatement.netResult).toFixed(2)} MXN</li></ul></section>}
    </>}
  </section>
}
