import {
  buildAgingReport,
  parseAmountCents,
  parseIsoDate,
  toIsoDate,
  type AgingReport,
  type InvoiceDraft,
} from './receivables'
import { buildPayablesReport, type BillCategory, type BillDraft, type PayablesReport } from './payables'
import {
  formatMoney,
  formatSigned,
  type BridgeLine,
  type BsRow,
  type BsTotals,
  type Check,
  type Lever,
  type Proof,
  type ProofField,
} from './proof'

/**
 * Unified one-entry engine.
 *
 * There is exactly one place an event is entered: the transaction list.
 * Every report — income statement, open invoices, open bills, balance
 * sheet, profit-to-cash bridge, analyst read, monthly history, yearly
 * rollups — is derived from opening balances plus those transactions.
 * Because an invoice is entered once as `invoice-issued`, it can never
 * also be typed into revenue or open invoices at month-end: those are
 * calculated, not entered. That is the double-count prevention.
 */

export const TXN_TYPES = [
  {
    id: 'invoice-issued',
    label: 'Customer invoice issued',
    posting: 'Revenue up and accounts receivable up — counted once, here.',
  },
  {
    id: 'customer-payment',
    label: 'Customer payment received',
    posting: 'Cash up and accounts receivable down. No new revenue: the sale was counted when invoiced.',
  },
  {
    id: 'cash-sale',
    label: 'Cash sale / receipt',
    posting: 'Cash up and revenue up, because no invoice was issued.',
  },
  {
    id: 'vendor-bill',
    label: 'Vendor bill received',
    posting: 'Expense (or inventory/equipment) up and accounts payable up — counted once, here.',
  },
  {
    id: 'bill-payment',
    label: 'Vendor bill paid',
    posting: 'Accounts payable down and cash down. No new expense: it was counted when the bill arrived.',
  },
  {
    id: 'cash-expense',
    label: 'Cash expense paid',
    posting: 'Operating expense up and cash down.',
  },
  {
    id: 'inventory-purchase',
    label: 'Inventory bought for cash',
    posting: 'Inventory up and cash down. Not an expense until the stock is used or sold.',
  },
  {
    id: 'inventory-used',
    label: 'Inventory used / sold (cost of goods sold)',
    posting: 'Cost of goods sold up and inventory down. No cash moves.',
  },
  {
    id: 'prepaid-purchase',
    label: 'Prepaid expense bought',
    posting: 'Prepaid expenses up and cash down. Not an expense yet.',
  },
  {
    id: 'prepaid-used',
    label: 'Prepaid expense used up',
    posting: 'Operating expense up and prepaid expenses down. No cash moves.',
  },
  {
    id: 'accrual',
    label: 'Wages / costs accrued (owed, not paid)',
    posting: 'Operating expense up and accrued payroll up. Cash has not left yet.',
  },
  {
    id: 'accrual-paid',
    label: 'Accrued wages / costs paid',
    posting: 'Accrued payroll down and cash down. No new expense.',
  },
  {
    id: 'equipment-purchase',
    label: 'Equipment bought for cash',
    posting: 'Equipment up and cash down. It reaches profit slowly, through depreciation.',
  },
  {
    id: 'depreciation',
    label: 'Depreciation',
    posting: 'Depreciation expense up and equipment (net) down. No cash moves.',
  },
  {
    id: 'loan-borrowed',
    label: 'Loan money borrowed',
    posting: 'Cash up and loan payable up. Borrowed money is not revenue.',
  },
  {
    id: 'loan-payment',
    label: 'Loan principal paid',
    posting: 'Loan payable down and cash down. Repaying principal is not an expense.',
  },
  {
    id: 'owner-contribution',
    label: 'Owner money put in',
    posting: 'Cash up and equity up. Not revenue.',
  },
  {
    id: 'owner-draw',
    label: 'Owner draw taken out',
    posting: 'Equity down and cash down. Not an expense.',
  },
  {
    id: 'note',
    label: 'Analyst note',
    posting: 'Words only. No numbers move.',
  },
] as const

export type TxnType = (typeof TXN_TYPES)[number]['id']

export const txnTypeLabel = (type: TxnType) =>
  TXN_TYPES.find((t) => t.id === type)?.label ?? type
export const txnPosting = (type: TxnType) => TXN_TYPES.find((t) => t.id === type)?.posting ?? ''

export type Transaction = {
  id: string
  date: string // ISO yyyy-mm-dd
  type: TxnType
  party: string
  amount: string // dollars as typed; ignored for notes
  note: string
  sample: boolean
  /** Voided transactions stay visible but post nothing. */
  voided?: boolean
  /**
   * Opening open item: an invoice/bill that was already open when the
   * books start. It sets the opening receivable/payable balance; its
   * revenue/expense belonged to a period before these books.
   */
  opening?: boolean
  /** Invoice or bill number (invoice-issued / vendor-bill). */
  ref?: string
  /** Due date (invoice-issued / vendor-bill). */
  dueDate?: string
  /** Vendor-bill category decides what the bill debits. */
  category?: BillCategory | 'Equipment'
  /** Invoice/bill number a payment applies to. */
  appliesTo?: string
}

export type OpeningBalances = {
  /** First day of the books. Transactions on/after this date post to income. */
  asOf: string
  cash: string
  inventory: string
  prepaid: string
  equipment: string
  accrued: string
  loan: string
  equity: string
  // Accounts receivable / payable openings are not typed here: they are
  // the sum of the opening open invoices / bills, so they cannot disagree.
}

export type Books = {
  opening: OpeningBalances
  transactions: Transaction[]
  /** Bank statement ending balance per month key (yyyy-mm), as typed. */
  bankByMonth: Record<string, string>
}

export function isTransaction(value: unknown): value is Transaction {
  if (typeof value !== 'object' || value === null) return false
  const t = value as Partial<Transaction>
  return (
    typeof t.id === 'string' &&
    typeof t.date === 'string' &&
    parseIsoDate(t.date) !== null &&
    typeof t.type === 'string' &&
    TXN_TYPES.some((x) => x.id === t.type) &&
    typeof t.party === 'string' &&
    typeof t.amount === 'string'
  )
}

export function isBooks(value: unknown): value is Books {
  if (typeof value !== 'object' || value === null) return false
  const b = value as Partial<Books>
  return (
    typeof b.opening === 'object' &&
    b.opening !== null &&
    typeof (b.opening as OpeningBalances).asOf === 'string' &&
    Array.isArray(b.transactions) &&
    b.transactions.every(isTransaction) &&
    typeof b.bankByMonth === 'object' &&
    b.bankByMonth !== null
  )
}

export const monthKeyOf = (iso: string) => iso.slice(0, 7)

export function monthEndIso(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number)
  return toIsoDate(new Date(Date.UTC(y, m, 0)))
}

export function monthStartIso(monthKey: string): string {
  return `${monthKey}-01`
}

export function addMonths(monthKey: string, offset: number): string {
  const [y, m] = monthKey.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + offset, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

const monthName = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

export function monthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number)
  return monthName.format(new Date(Date.UTC(y, m - 1, 1)))
}

/** Every month from the books' first month through `throughKey`, inclusive. */
export function monthKeys(books: Books, throughKey: string): string[] {
  const first = monthKeyOf(books.opening.asOf)
  const keys: string[] = []
  let key = first
  // Guard against a bad opening date producing an endless list.
  for (let i = 0; i < 600 && key <= throughKey; i += 1) {
    keys.push(key)
    key = addMonths(key, 1)
  }
  return keys.length > 0 ? keys : [throughKey]
}

const cents = (value: string) => parseAmountCents(value) ?? 0

export type Accounts = {
  cash: number
  ar: number
  inventory: number
  prepaid: number
  equipment: number
  ap: number
  accrued: number
  loan: number
  equity: number
}

type IncomeParts = {
  revenue: number
  cogs: number
  opex: number
  depreciation: number
}

const emptyIncome = (): IncomeParts => ({ revenue: 0, cogs: 0, opex: 0, depreciation: 0 })

function incomeOf(txn: Transaction, amount: number, into: IncomeParts) {
  switch (txn.type) {
    case 'invoice-issued':
    case 'cash-sale':
      into.revenue += amount
      break
    case 'inventory-used':
      into.cogs += amount
      break
    case 'vendor-bill':
      if (txn.category !== 'Inventory' && txn.category !== 'Equipment') into.opex += amount
      break
    case 'cash-expense':
    case 'prepaid-used':
    case 'accrual':
      into.opex += amount
      break
    case 'depreciation':
      into.depreciation += amount
      break
    default:
      break
  }
}

/** Balance-sheet effect of one transaction (equity handled via profit). */
function postBalance(txn: Transaction, amount: number, into: Accounts) {
  switch (txn.type) {
    case 'invoice-issued':
      into.ar += amount
      break
    case 'customer-payment':
      into.cash += amount
      into.ar -= amount
      break
    case 'cash-sale':
      into.cash += amount
      break
    case 'vendor-bill':
      into.ap += amount
      if (txn.category === 'Inventory') into.inventory += amount
      else if (txn.category === 'Equipment') into.equipment += amount
      break
    case 'bill-payment':
      into.ap -= amount
      into.cash -= amount
      break
    case 'cash-expense':
      into.cash -= amount
      break
    case 'inventory-purchase':
      into.inventory += amount
      into.cash -= amount
      break
    case 'inventory-used':
      into.inventory -= amount
      break
    case 'prepaid-purchase':
      into.prepaid += amount
      into.cash -= amount
      break
    case 'prepaid-used':
      into.prepaid -= amount
      break
    case 'accrual':
      into.accrued += amount
      break
    case 'accrual-paid':
      into.accrued -= amount
      into.cash -= amount
      break
    case 'equipment-purchase':
      into.equipment += amount
      into.cash -= amount
      break
    case 'depreciation':
      into.equipment -= amount
      break
    case 'loan-borrowed':
      into.cash += amount
      into.loan += amount
      break
    case 'loan-payment':
      into.loan -= amount
      into.cash -= amount
      break
    case 'owner-contribution':
      into.cash += amount
      into.equity += amount
      break
    case 'owner-draw':
      into.cash -= amount
      into.equity -= amount
      break
    case 'note':
      break
  }
}

const active = (books: Books) =>
  books.transactions
    .filter((t) => !t.voided)
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))

function openingAccounts(books: Books): Accounts {
  const o = books.opening
  const accounts: Accounts = {
    cash: cents(o.cash),
    ar: 0,
    inventory: cents(o.inventory),
    prepaid: cents(o.prepaid),
    equipment: cents(o.equipment),
    ap: 0,
    accrued: cents(o.accrued),
    loan: cents(o.loan),
    equity: cents(o.equity),
  }
  // Opening open invoices/bills set opening AR/AP. Nothing else about
  // them posts: their revenue/expense predates these books.
  for (const txn of active(books)) {
    if (!txn.opening) continue
    if (txn.type === 'invoice-issued') accounts.ar += cents(txn.amount)
    if (txn.type === 'vendor-bill') accounts.ap += cents(txn.amount)
  }
  return accounts
}

export type OpenItem = {
  ref: string
  party: string
  issuedDate: string
  dueDate: string
  originalCents: number
  remainingCents: number
  category?: string
  opening: boolean
  sample: boolean
}

/** Open invoices/bills as of a date, from issued items minus applied payments. */
function openItems(
  books: Books,
  asOfIso: string,
  kind: 'invoice-issued' | 'vendor-bill',
  paymentType: 'customer-payment' | 'bill-payment',
): { items: OpenItem[]; unappliedCents: number; overpaidRefs: string[] } {
  const issued = new Map<string, OpenItem>()
  let unappliedCents = 0
  const payments: Transaction[] = []
  for (const txn of active(books)) {
    if (txn.date > asOfIso) continue
    if (txn.type === kind) {
      const ref = (txn.ref ?? '').trim() || txn.id
      const existing = issued.get(ref)
      if (existing) {
        existing.originalCents += cents(txn.amount)
        existing.remainingCents += cents(txn.amount)
      } else {
        issued.set(ref, {
          ref,
          party: txn.party,
          issuedDate: txn.date,
          dueDate: txn.dueDate && parseIsoDate(txn.dueDate) ? txn.dueDate : txn.date,
          originalCents: cents(txn.amount),
          remainingCents: cents(txn.amount),
          category: txn.category,
          opening: Boolean(txn.opening),
          sample: txn.sample,
        })
      }
    } else if (txn.type === paymentType) {
      payments.push(txn)
    }
  }
  for (const payment of payments) {
    const amount = cents(payment.amount)
    const target = payment.appliesTo ? issued.get(payment.appliesTo.trim()) : undefined
    if (target) target.remainingCents -= amount
    else unappliedCents += amount
  }
  const items = [...issued.values()]
  return {
    items,
    unappliedCents,
    overpaidRefs: items.filter((i) => i.remainingCents < 0).map((i) => i.ref),
  }
}

export type MonthResult = {
  monthKey: string
  label: string
  asOfIso: string
  proof: Proof
  arReport: AgingReport
  apReport: PayablesReport
  beginning: Accounts
  ending: Accounts
  monthTransactions: Transaction[]
  summary: {
    netProfitCents: number
    operatingCashFlowCents: number
    changeInCashCents: number
    endingCashCents: number
    accountsReceivableCents: number
    accountsPayableCents: number
    overdueCents: number
  }
}

export type WhatIfInputs = Record<'wiCollect' | 'wiDelayInventory' | 'wiDeposits' | 'wiDelayEquipment', string>

export const emptyWhatIf = (): WhatIfInputs => ({
  wiCollect: '0',
  wiDelayInventory: '0',
  wiDeposits: '0',
  wiDelayEquipment: '0',
})

export function computeMonth(
  books: Books,
  monthKey: string,
  whatIf: WhatIfInputs = emptyWhatIf(),
  asOfOverride?: string,
): MonthResult {
  const startIso = monthStartIso(monthKey)
  const endIso = monthEndIso(monthKey)
  // Aging is measured as of today for the current month, month-end for
  // closed months. Balances always include the whole month's entries.
  const agingAsOf =
    asOfOverride && asOfOverride >= startIso && asOfOverride <= endIso ? asOfOverride : endIso
  const booksStart = books.opening.asOf

  const beginning = openingAccounts(books)
  const ending: Accounts = { ...beginning }
  const monthIncome = emptyIncome()
  let profitBefore = 0
  let equityFlowBefore = 0 // contributions - draws, already in postBalance
  let equipmentCashPurchases = 0
  let equipmentCreditPurchases = 0
  let inventoryCashPurchases = 0
  let loanBorrowed = 0
  let loanPaid = 0
  let ownerIn = 0
  let ownerOut = 0
  const monthTransactions: Transaction[] = []

  for (const txn of active(books)) {
    if (txn.opening) continue // already in opening AR/AP; income predates books
    const amount = txn.type === 'note' ? 0 : cents(txn.amount)
    if (txn.date < startIso) {
      postBalance(txn, amount, beginning)
      postBalance(txn, amount, ending)
      if (txn.date >= booksStart) {
        const inc = emptyIncome()
        incomeOf(txn, amount, inc)
        profitBefore += inc.revenue - inc.cogs - inc.opex - inc.depreciation
      }
      if (txn.type === 'owner-contribution') equityFlowBefore += amount
      if (txn.type === 'owner-draw') equityFlowBefore -= amount
    } else if (txn.date <= endIso) {
      monthTransactions.push(txn)
      postBalance(txn, amount, ending)
      incomeOf(txn, amount, monthIncome)
      if (txn.type === 'equipment-purchase') equipmentCashPurchases += amount
      if (txn.type === 'vendor-bill' && txn.category === 'Equipment')
        equipmentCreditPurchases += amount
      if (txn.type === 'inventory-purchase') inventoryCashPurchases += amount
      if (txn.type === 'loan-borrowed') loanBorrowed += amount
      if (txn.type === 'loan-payment') loanPaid += amount
      if (txn.type === 'owner-contribution') ownerIn += amount
      if (txn.type === 'owner-draw') ownerOut += amount
    }
  }
  // Equity: opening + all profit earned in these books + owner flows.
  // postBalance already added owner flows; add profit.
  const gross = monthIncome.revenue - monthIncome.cogs
  const net = gross - monthIncome.opex - monthIncome.depreciation
  beginning.equity += profitBefore
  ending.equity += profitBefore + net
  void equityFlowBefore

  const arOpen = openItems(books, endIso, 'invoice-issued', 'customer-payment')
  const apOpen = openItems(books, endIso, 'vendor-bill', 'bill-payment')

  const invoiceDrafts: InvoiceDraft[] = arOpen.items.map((item) => ({
    key: item.ref,
    customer: item.party,
    number: item.ref,
    amount: String((item.remainingCents > 0 ? item.remainingCents : item.originalCents) / 100),
    dueDate: item.dueDate,
    paid: item.remainingCents <= 0,
  }))
  const billDrafts: BillDraft[] = apOpen.items.map((item) => ({
    key: item.ref,
    vendor: item.party,
    number: item.ref,
    amount: String((item.remainingCents > 0 ? item.remainingCents : item.originalCents) / 100),
    dueDate: item.dueDate,
    category: (['Inventory', 'Rent', 'Utilities', 'Professional services', 'Supplies', 'Other'].includes(
      item.category ?? '',
    )
      ? item.category
      : 'Other') as BillCategory,
    paid: item.remainingCents <= 0,
  }))
  const arReport = buildAgingReport(invoiceDrafts, agingAsOf)
  const apReport = buildPayablesReport(billDrafts, agingAsOf)

  const dAr = ending.ar - beginning.ar
  const dInv = ending.inventory - beginning.inventory
  const dPrepaid = ending.prepaid - beginning.prepaid
  const dAp = ending.ap - beginning.ap
  const dAccrued = ending.accrued - beginning.accrued

  const ocf =
    net + monthIncome.depreciation - dAr - dInv - dPrepaid + dAp + dAccrued
  const change = ending.cash - beginning.cash

  const lines: BridgeLine[] = [
    {
      id: 'net', label: 'Net profit', cents: net, kind: 'start',
      link: { href: '#income', text: 'From income statement' },
      meaning: 'What the month earned on paper, after every expense.',
    },
    {
      id: 'depreciation', label: 'Add back depreciation', cents: monthIncome.depreciation,
      kind: 'adjustment', link: { href: '#income', text: 'From income statement' },
      meaning: 'An expense that lowered profit but spent no cash this month.',
      reason: 'Depreciation, a non-cash expense',
    },
    {
      id: 'ar', label: dAr >= 0 ? 'Increase in accounts receivable' : 'Decrease in accounts receivable',
      cents: -dAr, kind: 'adjustment', link: { href: '#receivables', text: 'From open invoices' },
      meaning: dAr >= 0
        ? 'Sales counted in profit that customers have not paid for yet.'
        : 'Customers paid down older balances, bringing in more than this month’s sales.',
      reason: dAr >= 0 ? 'Customers still owe more' : 'Customers paid down older balances',
    },
    {
      id: 'inventory', label: dInv >= 0 ? 'Increase in inventory' : 'Decrease in inventory',
      cents: -dInv, kind: 'adjustment', link: { href: '/today', text: 'From daily transactions' },
      meaning: dInv >= 0
        ? 'Cash spent on stock still sitting on the shelf.'
        : 'Stock was sold off the shelf without being replaced, freeing cash.',
      reason: dInv >= 0 ? 'Inventory build' : 'Inventory drawn down',
    },
    {
      id: 'prepaid', label: dPrepaid >= 0 ? 'Increase in prepaid expenses' : 'Decrease in prepaid expenses',
      cents: -dPrepaid, kind: 'adjustment', link: { href: '/today', text: 'From daily transactions' },
      meaning: dPrepaid >= 0
        ? 'Cash paid ahead for costs not yet expensed.'
        : 'Earlier prepayments were used up without new cash leaving.',
      reason: dPrepaid >= 0 ? 'Prepaid expenses' : 'Prepayments used up',
    },
    {
      id: 'ap', label: dAp >= 0 ? 'Increase in accounts payable' : 'Decrease in accounts payable',
      cents: dAp, kind: 'adjustment', link: { href: '#payables', text: 'From open bills' },
      meaning: dAp >= 0
        ? 'Expenses recorded but bills not paid yet — cash still in the bank, already spoken for.'
        : 'Bills were paid down faster than new ones arrived.',
      reason: dAp >= 0 ? 'Unpaid bills' : 'Bills paid down',
    },
    {
      id: 'accrued', label: dAccrued >= 0 ? 'Increase in accrued payroll' : 'Decrease in accrued payroll',
      cents: dAccrued, kind: 'adjustment', link: { href: '/today', text: 'From daily transactions' },
      meaning: dAccrued >= 0
        ? 'Wages staff have earned but have not been paid yet.'
        : 'Wages owed from an earlier period were paid out.',
      reason: dAccrued >= 0 ? 'Accrued payroll not yet paid' : 'Owed payroll paid out',
    },
    {
      id: 'ocf', label: 'Operating cash flow', cents: ocf, kind: 'subtotal',
      meaning: 'Cash the day-to-day business actually produced.',
    },
  ]
  if (equipmentCashPurchases !== 0)
    lines.push({
      id: 'equipment', label: 'Equipment bought for cash', cents: -equipmentCashPurchases,
      kind: 'adjustment', link: { href: '/today', text: 'From daily transactions' },
      meaning: 'Cash spent on a long-lived asset. It reaches profit slowly, through depreciation.',
      reason: 'Equipment purchase',
    })
  if (loanBorrowed !== 0)
    lines.push({
      id: 'loan-borrowed', label: 'Loan money borrowed', cents: loanBorrowed,
      kind: 'adjustment', link: { href: '/today', text: 'From daily transactions' },
      meaning: 'Borrowed cash arrived. It is a liability, not revenue.',
      reason: 'Loan borrowed',
    })
  if (loanPaid !== 0)
    lines.push({
      id: 'loan', label: 'Loan principal payment', cents: -loanPaid,
      kind: 'adjustment', link: { href: '/today', text: 'From daily transactions' },
      meaning: 'Repaying borrowed money uses cash but is not an expense.',
      reason: 'Loan principal repaid',
    })
  if (ownerIn !== 0)
    lines.push({
      id: 'owner-in', label: 'Owner money put in', cents: ownerIn,
      kind: 'adjustment', link: { href: '/today', text: 'From daily transactions' },
      meaning: 'The owner funded the business. It is equity, not revenue.',
      reason: 'Owner contribution',
    })
  if (ownerOut !== 0)
    lines.push({
      id: 'owner-out', label: 'Owner draws', cents: -ownerOut,
      kind: 'adjustment', link: { href: '/today', text: 'From daily transactions' },
      meaning: 'The owner took cash out. It is equity, not an expense.',
      reason: 'Owner draws',
    })
  lines.push(
    {
      id: 'change', label: 'Change in cash', cents: change, kind: 'subtotal',
      meaning: 'Net movement in the bank this month.',
    },
    {
      id: 'begCash', label: 'Beginning cash', cents: beginning.cash, kind: 'start',
      meaning: 'Cash in the bank on the first day of the month, carried from last month.',
    },
    {
      id: 'endCash', label: 'Ending cash', cents: ending.cash, kind: 'total',
      meaning: 'Cash in the bank at month-end, according to the books.',
    },
  )

  const rows: BsRow[] = [
    { id: 'cash', label: 'Cash', group: 'assets', field: 'begCash', beginning: beginning.cash, ending: ending.cash, note: 'Ending from the bridge' },
    { id: 'ar', label: 'Accounts receivable', group: 'assets', field: 'begAR', beginning: beginning.ar, ending: ending.ar, note: 'Open invoices, derived' },
    { id: 'inventory', label: 'Inventory', group: 'assets', field: 'begInventory', beginning: beginning.inventory, ending: ending.inventory, note: 'Purchases minus cost of goods sold' },
    { id: 'prepaid', label: 'Prepaid expenses', group: 'assets', field: 'begPrepaid', beginning: beginning.prepaid, ending: ending.prepaid, note: 'Bought minus used up' },
    { id: 'equipment', label: 'Equipment, net of depreciation', group: 'assets', field: 'begEquipment', beginning: beginning.equipment, ending: ending.equipment, note: 'Plus purchases, minus depreciation' },
    { id: 'ap', label: 'Accounts payable', group: 'liabilities', field: 'begAP', beginning: beginning.ap, ending: ending.ap, note: 'Open bills, derived' },
    { id: 'accrued', label: 'Accrued payroll', group: 'liabilities', field: 'begAccrued', beginning: beginning.accrued, ending: ending.accrued, note: 'Accrued minus paid' },
    { id: 'loan', label: 'Loan payable', group: 'liabilities', field: 'begLoan', beginning: beginning.loan, ending: ending.loan, note: 'Borrowed minus principal repaid' },
    { id: 'equity', label: 'Equity', group: 'equity', field: 'begEquity', beginning: beginning.equity, ending: ending.equity, note: 'Plus net profit and owner money in, minus draws' },
  ]
  const totalsFor = (key: 'beginning' | 'ending'): BsTotals => {
    const sum = (group: BsRow['group']) =>
      rows.filter((r) => r.group === group).reduce((s, r) => s + r[key], 0)
    const assets = sum('assets')
    const liabilities = sum('liabilities')
    const equity = sum('equity')
    return { assets, liabilities, equity, liabilitiesAndEquity: liabilities + equity }
  }
  const begin = totalsFor('beginning')
  const end = totalsFor('ending')
  const beginBalances = begin.assets === begin.liabilitiesAndEquity
  const endBalances = end.assets === end.liabilitiesAndEquity
  const negativeEnding = rows
    .filter((r) => r.group !== 'equity' && r.id !== 'cash' && r.ending < 0)
    .map((r) => r.label)

  const bankRaw = books.bankByMonth[monthKey]
  const bankStatement = bankRaw === undefined ? ending.cash : cents(bankRaw)
  const bankError =
    bankRaw !== undefined && parseAmountCents(bankRaw) === null
      ? 'Must be a number, like 9000 or 9000.50.'
      : undefined
  const difference = bankStatement - ending.cash

  const wiValue = (field: keyof WhatIfInputs) => Math.max(0, cents(whatIf[field]))
  const leverDefs: (Omit<Lever, 'cashCents'> & { limit: number; limitMessage: string })[] = [
    {
      id: 'collect', field: 'wiCollect', label: 'Collect more from customers',
      limit: Math.max(ending.ar, 0),
      limitMessage: `Cannot exceed open receivables of ${formatMoney(Math.max(ending.ar, 0))}.`,
      error: null,
      assumption: 'Moves money from receivables into the bank. The sale was already in profit.',
    },
    {
      id: 'inventory', field: 'wiDelayInventory', label: 'Delay an inventory purchase',
      limit: inventoryCashPurchases,
      limitMessage: `Cannot exceed this month’s cash inventory purchases of ${formatMoney(inventoryCashPurchases)}.`,
      error: null,
      assumption: 'Assumes the stock was paid in cash and not needed for this month’s sales, so cost of goods sold is unchanged.',
    },
    {
      id: 'deposits', field: 'wiDeposits', label: 'Require customer deposits',
      limit: Number.MAX_SAFE_INTEGER, limitMessage: '', error: null,
      assumption: 'Cash arrives before the sale is earned. It is recorded as a liability (customer deposits), not revenue.',
    },
    {
      id: 'equipment', field: 'wiDelayEquipment', label: 'Delay an equipment purchase',
      limit: equipmentCashPurchases,
      limitMessage: `Cannot exceed this month’s cash equipment purchases of ${formatMoney(equipmentCashPurchases)}.`,
      error: null,
      assumption: 'Assumes the new equipment would not have been depreciated this month, so profit is unchanged.',
    },
  ]
  const levers: Lever[] = leverDefs.map((lever) => {
    const value = wiValue(lever.field as keyof WhatIfInputs)
    const error = value > lever.limit ? lever.limitMessage : null
    const { limit: _limit, limitMessage: _msg, ...rest } = lever
    return { ...rest, error, cashCents: error ? 0 : value }
  })
  const whatIfCash = levers.reduce((s, l) => s + l.cashCents, 0)

  const bridgeCashCheck =
    ocf - equipmentCashPurchases + loanBorrowed - loanPaid + ownerIn - ownerOut
  const checks: Check[] = [
    {
      id: 'bs-begin', label: 'Beginning balance sheet balances', ok: beginBalances,
      detail: beginBalances
        ? `${formatMoney(begin.assets)} assets = ${formatMoney(begin.liabilitiesAndEquity)} liabilities + equity.`
        : `Off by ${formatSigned(begin.assets - begin.liabilitiesAndEquity)}. Fix the opening balances; every transaction after that is two-sided.`,
    },
    {
      id: 'bs-end', label: 'Ending balance sheet balances', ok: endBalances,
      detail: endBalances
        ? `${formatMoney(end.assets)} assets = ${formatMoney(end.liabilitiesAndEquity)} liabilities + equity.`
        : `Off by ${formatSigned(end.assets - end.liabilitiesAndEquity)}.`,
    },
    {
      id: 'bridge-cash', label: 'Bridge explains the cash movement', ok: bridgeCashCheck === change,
      detail:
        bridgeCashCheck === change
          ? `Operating cash flow plus investing and financing equals the ${formatSigned(change)} change in cash.`
          : `Bridge gives ${formatSigned(bridgeCashCheck)}; cash moved ${formatSigned(change)}.`,
    },
    {
      id: 'ar-open', label: 'Open invoices equal accounts receivable',
      ok: arReport.totalOpenCents === ending.ar && arOpen.unappliedCents === 0,
      detail:
        arOpen.unappliedCents !== 0
          ? `${formatMoney(arOpen.unappliedCents)} of customer payments are not applied to an invoice. Apply each payment to the invoice it pays.`
          : `Open invoices total ${formatMoney(arReport.totalOpenCents)}; receivables are ${formatMoney(ending.ar)}.`,
    },
    {
      id: 'ap-open', label: 'Open bills equal accounts payable',
      ok: apReport.totalOpenCents === ending.ap && apOpen.unappliedCents === 0,
      detail:
        apOpen.unappliedCents !== 0
          ? `${formatMoney(apOpen.unappliedCents)} of bill payments are not applied to a bill. Apply each payment to the bill it pays.`
          : `Open bills total ${formatMoney(apReport.totalOpenCents)}; payables are ${formatMoney(ending.ap)}.`,
    },
    {
      id: 'overpaid', label: 'No invoice or bill overpaid',
      ok: arOpen.overpaidRefs.length === 0 && apOpen.overpaidRefs.length === 0,
      detail:
        arOpen.overpaidRefs.length + apOpen.overpaidRefs.length === 0
          ? 'Payments never exceed the invoice or bill they apply to.'
          : `Overpaid: ${[...arOpen.overpaidRefs, ...apOpen.overpaidRefs].join(', ')}.`,
    },
    {
      id: 'duplicates', label: 'No duplicate bills', ok: apReport.duplicateKeys.size === 0,
      detail:
        apReport.duplicateKeys.size === 0
          ? 'No bill repeats the same vendor, number, and amount.'
          : 'A vendor bill number repeats with the same amount. Confirm it is not entered twice.',
    },
    {
      id: 'no-negative', label: 'No impossible negative balances', ok: negativeEnding.length === 0,
      detail:
        negativeEnding.length === 0
          ? 'Every ending asset and liability is zero or more.'
          : `Negative at month-end: ${negativeEnding.join(', ')}.`,
    },
    {
      id: 'bank', label: 'Cash reconciles to the bank', ok: difference === 0 && !bankError,
      detail: bankError
        ? 'Enter the bank statement ending balance as a number.'
        : difference === 0
          ? `Books and bank both show ${formatMoney(ending.cash)}.`
          : `Bank differs from the books by ${formatSigned(difference)}.`,
    },
  ]

  const values = {
    revenue: monthIncome.revenue,
    cogs: monthIncome.cogs,
    opex: monthIncome.opex,
    depreciation: monthIncome.depreciation,
    inventoryIncrease: dInv,
    accruedIncrease: dAccrued,
    equipmentPurchase: equipmentCashPurchases + equipmentCreditPurchases,
    loanPayment: loanPaid,
    begCash: beginning.cash,
    begAR: beginning.ar,
    begInventory: beginning.inventory,
    begPrepaid: beginning.prepaid,
    begEquipment: beginning.equipment,
    begAP: beginning.ap,
    begAccrued: beginning.accrued,
    begLoan: beginning.loan,
    begEquity: beginning.equity,
    bankEnding: bankStatement,
    wiCollect: wiValue('wiCollect'),
    wiDelayInventory: wiValue('wiDelayInventory'),
    wiDeposits: wiValue('wiDeposits'),
    wiDelayEquipment: wiValue('wiDelayEquipment'),
  } satisfies Record<ProofField, number>

  const proof: Proof = {
    values,
    errors: bankError ? { bankEnding: bankError } : {},
    invalidFields: bankError ? ['Bank statement ending balance'] : [],
    income: { ...monthIncome, gross, net },
    ar: { beginning: beginning.ar, ending: ending.ar, increase: dAr },
    ap: { beginning: beginning.ap, ending: ending.ap, increase: dAp },
    bridge: { lines, ocf, change, beginningCash: beginning.cash, endingCash: ending.cash },
    balanceSheet: {
      rows, begin, end, beginBalances, endBalances,
      equityChange: ending.equity - beginning.equity,
      negativeEnding,
    },
    bank: { statement: bankStatement, calculated: ending.cash, difference },
    whatIf: { levers, totalCash: whatIfCash, endingCash: ending.cash + whatIfCash },
    checks,
  }

  return {
    monthKey,
    label: monthLabel(monthKey),
    asOfIso: agingAsOf,
    proof,
    arReport,
    apReport,
    beginning,
    ending,
    monthTransactions,
    summary: {
      netProfitCents: net,
      operatingCashFlowCents: ocf,
      changeInCashCents: change,
      endingCashCents: ending.cash,
      accountsReceivableCents: ending.ar,
      accountsPayableCents: ending.ap,
      overdueCents: arReport.totalOverdueCents,
    },
  }
}

/**
 * Last month that belongs in history: the current month, or a later month
 * only when entries actually exist there. An empty future month is never
 * presented as history.
 */
export function historyThroughKey(books: Books, currentKey: string): string {
  return books.transactions.reduce(
    (max, t) => (t.date.slice(0, 7) > max ? t.date.slice(0, 7) : max),
    currentKey,
  )
}

/**
 * Month-by-month history. When asOfIso is given, the month containing it
 * ages receivables as of that date — the same as-of the Month page uses —
 * so History overdue and Month overdue can never disagree. Closed months
 * age as of their month-end.
 */
export function computeHistory(books: Books, throughKey: string, asOfIso?: string): MonthResult[] {
  return monthKeys(books, throughKey).map((key) =>
    computeMonth(books, key, emptyWhatIf(), asOfIso && monthKeyOf(asOfIso) === key ? asOfIso : undefined),
  )
}

export type YearTotals = {
  year: string
  /** Months of this year included, January through the selected month. */
  monthsThroughSelected: number
  /** Months of this year present in the books in total. */
  monthsRecorded: number
  /** True when the selected month is the latest recorded month of the year. */
  completeThroughLatest: boolean
  netProfitCents: number
  operatingCashFlowCents: number
  changeInCashCents: number
  /** Ending cash of the selected month (a balance, not a sum). */
  endingCashCents: number
  /** Overdue as of the selected month's as-of date (a balance, not a sum). */
  overdueCents: number
  /** Same totals across every recorded month of the year. */
  fullYear: {
    netProfitCents: number
    operatingCashFlowCents: number
    changeInCashCents: number
    endingCashCents: number
    overdueCents: number
  }
}

/**
 * Year totals for the selected month's year: year-to-date through the
 * selected month, plus the full recorded year, so the Month page can show
 * the month and its year together without opening History.
 */
export function yearTotalsForMonth(history: MonthResult[], selectedKey: string): YearTotals | null {
  const year = selectedKey.slice(0, 4)
  const yearMonths = history.filter((m) => m.monthKey.startsWith(year))
  const selected = yearMonths.find((m) => m.monthKey === selectedKey)
  if (!selected) return null
  const through = yearMonths.filter((m) => m.monthKey <= selectedKey)
  const sum = (months: MonthResult[], pick: (m: MonthResult) => number) =>
    months.reduce((total, m) => total + pick(m), 0)
  const latest = yearMonths[yearMonths.length - 1]
  return {
    year,
    monthsThroughSelected: through.length,
    monthsRecorded: yearMonths.length,
    completeThroughLatest: selected.monthKey === latest.monthKey,
    netProfitCents: sum(through, (m) => m.summary.netProfitCents),
    operatingCashFlowCents: sum(through, (m) => m.summary.operatingCashFlowCents),
    changeInCashCents: sum(through, (m) => m.summary.changeInCashCents),
    endingCashCents: selected.summary.endingCashCents,
    overdueCents: selected.summary.overdueCents,
    fullYear: {
      netProfitCents: sum(yearMonths, (m) => m.summary.netProfitCents),
      operatingCashFlowCents: sum(yearMonths, (m) => m.summary.operatingCashFlowCents),
      changeInCashCents: sum(yearMonths, (m) => m.summary.changeInCashCents),
      endingCashCents: latest.summary.endingCashCents,
      overdueCents: latest.summary.overdueCents,
    },
  }
}

export type YearRollup = {
  year: string
  months: number
  netProfitCents: number
  operatingCashFlowCents: number
  changeInCashCents: number
  endingCashCents: number
  overdueCents: number
}

export function rollupYears(history: MonthResult[]): YearRollup[] {
  const years = new Map<string, MonthResult[]>()
  for (const month of history) {
    const year = month.monthKey.slice(0, 4)
    years.set(year, [...(years.get(year) ?? []), month])
  }
  return [...years.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([year, months]) => {
      const latest = months[months.length - 1]
      return {
        year,
        months: months.length,
        netProfitCents: months.reduce((s, m) => s + m.summary.netProfitCents, 0),
        operatingCashFlowCents: months.reduce((s, m) => s + m.summary.operatingCashFlowCents, 0),
        changeInCashCents: months.reduce((s, m) => s + m.summary.changeInCashCents, 0),
        endingCashCents: latest.summary.endingCashCents,
        overdueCents: latest.summary.overdueCents,
      }
    })
}

export function transactionsToCsv(transactions: Transaction[]): string {
  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`
  const rows = [...transactions]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((t) =>
      [
        t.date,
        txnTypeLabel(t.type),
        t.party,
        t.type === 'note' ? '' : t.amount,
        t.ref ?? '',
        t.appliesTo ?? '',
        t.dueDate ?? '',
        t.category ?? '',
        t.note,
        t.opening ? 'opening' : '',
        t.voided ? 'void' : '',
        t.sample ? 'sample' : '',
      ]
        .map(escape)
        .join(','),
    )
  return [
    'date,type,party,amount,ref,applies_to,due_date,category,note,opening,void,sample',
    ...rows,
  ].join('\n')
}
