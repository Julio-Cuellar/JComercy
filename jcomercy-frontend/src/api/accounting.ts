import { requestJson, type Fetcher } from './http'

const root = (companyId: string) => `/api/v1/companies/${encodeURIComponent(companyId)}/accounting`
export type AccountType = 'ASSET' | 'LIABILITY' | 'EQUITY' | 'INCOME' | 'EXPENSE'
export interface AccountingAccount { code: string; name: string; type: AccountType; active: boolean }
export interface AccountingPeriod { id?: string; name: string; startDate: string; endDate: string; closed: boolean }
export interface JournalLineRequest { accountCode: string; branchId?: string | null; debit: number; credit: number }
export interface JournalEntry { id: string; folio: string; description: string; date: string; currency: string; status: string; lines: JournalLineRequest[] }
export interface TrialBalanceRow { accountCode: string; name: string; type: AccountType; debit: number; credit: number }
export interface AccountingMapping { purpose: string; accountCode: string; accountName: string; updatedAt: string }
export interface BalanceSheet { assets: number; liabilities: number; equity: number; liabilitiesAndEquity: number }
export interface IncomeStatement { income: number; expenses: number; netResult: number }
export interface GeneralLedgerRow { date: string; folio: string; description: string; branchId: string | null; debit: number; credit: number; balance: number }

export const listAccounts = (fetcher: Fetcher, companyId: string, token: string) => requestJson<AccountingAccount[]>(fetcher, 'accounting', `${root(companyId)}/accounts`, { token })
export const createAccount = (fetcher: Fetcher, companyId: string, token: string, body: Omit<AccountingAccount, 'active'>) => requestJson<AccountingAccount>(fetcher, 'accounting', `${root(companyId)}/accounts`, { method: 'POST', token, body })
export const listPeriods = (fetcher: Fetcher, companyId: string, token: string) => requestJson<AccountingPeriod[]>(fetcher, 'accounting', `${root(companyId)}/periods`, { token })
export const createPeriod = (fetcher: Fetcher, companyId: string, token: string, body: Omit<AccountingPeriod, 'id' | 'closed'>) => requestJson<AccountingPeriod>(fetcher, 'accounting', `${root(companyId)}/periods`, { method: 'POST', token, body })
export const closePeriod = (fetcher: Fetcher, companyId: string, token: string, periodId: string) => requestJson<void>(fetcher, 'accounting', `${root(companyId)}/periods/${encodeURIComponent(periodId)}/close`, { method: 'POST', token })
export const reverseEntry = (fetcher: Fetcher, companyId: string, token: string, entryId: string, date: string, key: string) => requestJson<JournalEntry>(fetcher, 'accounting', `${root(companyId)}/entries/${encodeURIComponent(entryId)}/reverse`, { method: 'POST', token, idempotencyKey: key, body: { date } })
export const listEntries = (fetcher: Fetcher, companyId: string, token: string) => requestJson<JournalEntry[]>(fetcher, 'accounting', `${root(companyId)}/entries`, { token })
export const postEntry = (fetcher: Fetcher, companyId: string, token: string, key: string, body: { description: string; date: string; currency: string; lines: JournalLineRequest[] }) => requestJson<JournalEntry>(fetcher, 'accounting', `${root(companyId)}/entries`, { method: 'POST', token, idempotencyKey: key, body })
export const getTrialBalance = (fetcher: Fetcher, companyId: string, token: string, from: string, to: string) => requestJson<TrialBalanceRow[]>(fetcher, 'accounting', `${root(companyId)}/reports/trial-balance?from=${from}&to=${to}`, { token })
export const getAccountMappings = (fetcher: Fetcher, companyId: string, token: string) => requestJson<AccountingMapping[]>(fetcher, 'accounting', `${root(companyId)}/account-mappings`, { token })
export const saveAccountMapping = (fetcher: Fetcher, companyId: string, token: string, purpose: string, accountCode: string) => requestJson<void>(fetcher, 'accounting', `${root(companyId)}/account-mappings`, { method: 'PUT', token, body: { purpose, accountCode } })
export const getBalanceSheet = (fetcher: Fetcher, companyId: string, token: string, asOf: string) => requestJson<BalanceSheet>(fetcher, 'accounting', `${root(companyId)}/reports/balance-sheet?asOf=${asOf}`, { token })
export const getIncomeStatement = (fetcher: Fetcher, companyId: string, token: string, from: string, to: string) => requestJson<IncomeStatement>(fetcher, 'accounting', `${root(companyId)}/reports/income-statement?from=${from}&to=${to}`, { token })
export const getGeneralLedger = (fetcher: Fetcher, companyId: string, token: string, accountCode: string, from: string, to: string) => requestJson<GeneralLedgerRow[]>(fetcher, 'accounting', `${root(companyId)}/reports/general-ledger?accountCode=${encodeURIComponent(accountCode)}&from=${from}&to=${to}`, { token })
