import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import {
  computeHistory,
  computeMonth,
  historyThroughKey,
  monthKeyOf,
  rollupYears,
  yearTotalsForMonth,
  type Books,
  type Transaction,
} from '../lib/engine'
import { seedBooks } from '../lib/seed'

const D = (dollars: number) => dollars * 100
let passed = 0
function check(name: string, fn: () => void) {
  fn()
  passed += 1
  console.log(`ok - ${name}`)
}

// --- Sample company: current month still proves the Stage 2 numbers ---
const today = '2026-12-29'
const books = seedBooks(today)
const currentKey = monthKeyOf(today)
const current = computeMonth(books, currentKey, undefined, today)

check('sample current month beginning balances match Stage 2 proof', () => {
  assert.equal(current.beginning.cash, D(10000))
  assert.equal(current.beginning.ar, D(6250))
  assert.equal(current.beginning.inventory, D(5000))
  assert.equal(current.beginning.prepaid, D(2000))
  assert.equal(current.beginning.equipment, D(8000))
  assert.equal(current.beginning.ap, D(3000))
  assert.equal(current.beginning.accrued, D(1000))
  assert.equal(current.beginning.loan, D(12000))
  assert.equal(current.beginning.equity, D(15250))
})

check('sample current month proof numbers', () => {
  assert.equal(current.proof.income.revenue, D(20000))
  assert.equal(current.proof.income.cogs, D(6000))
  assert.equal(current.proof.income.opex, D(7000))
  assert.equal(current.proof.income.depreciation, D(1000))
  assert.equal(current.proof.income.net, D(6000))
  assert.equal(current.proof.bridge.ocf, D(3000))
  assert.equal(current.proof.bridge.change, D(-1000))
  assert.equal(current.proof.bridge.endingCash, D(9000))
  assert.equal(current.ending.ar, D(10250))
  assert.equal(current.ending.ap, D(4500))
  assert.equal(current.proof.balanceSheet.begin.assets, D(31250))
  assert.equal(current.proof.balanceSheet.end.assets, D(38250))
  assert.equal(current.proof.bank.difference, 0)
  assert.ok(current.proof.checks.every((c) => c.ok), JSON.stringify(current.proof.checks))
})

check('sample history spans at least 14 prior months and chains', () => {
  const history = computeHistory(books, currentKey)
  assert.ok(history.length >= 15, `expected >=15 months, got ${history.length}`)
  for (let i = 1; i < history.length; i += 1) {
    assert.deepEqual(history[i].beginning, history[i - 1].ending, `month ${history[i].monthKey}`)
  }
  for (const month of history) {
    assert.ok(month.proof.balanceSheet.beginBalances, month.monthKey)
    assert.ok(month.proof.balanceSheet.endBalances, month.monthKey)
  }
  const years = rollupYears(history)
  assert.ok(years.length >= 2)
  assert.equal(
    years.reduce((s, y) => s + y.netProfitCents, 0),
    history.reduce((s, m) => s + m.summary.netProfitCents, 0),
  )
})

check('sample transactions are labeled and cover daily activity', () => {
  assert.ok(books.transactions.length > 200)
  assert.ok(books.transactions.every((t) => t.sample))
  const months = new Set(books.transactions.map((t) => t.date.slice(0, 7)))
  assert.ok(months.size >= 15)
})

// --- Posting rules on a minimal set of books ---
function miniBooks(transactions: Transaction[]): Books {
  return {
    opening: {
      asOf: '2027-01-01',
      cash: '5000',
      inventory: '1000',
      prepaid: '0',
      equipment: '0',
      accrued: '0',
      loan: '0',
      equity: '6000',
    },
    transactions,
    bankByMonth: {},
  }
}
const txn = (partial: Partial<Transaction> & Pick<Transaction, 'id' | 'date' | 'type' | 'amount'>): Transaction => ({
  party: '',
  note: '',
  sample: false,
  ...partial,
})

check('invoice issued counts revenue and receivable exactly once', () => {
  const b = miniBooks([
    txn({ id: '1', date: '2027-01-05', type: 'invoice-issued', party: 'Customer X', amount: '1000', ref: 'INV-1', dueDate: '2027-02-04' }),
  ])
  const jan = computeMonth(b, '2027-01')
  assert.equal(jan.proof.income.revenue, D(1000)) // not 2000: no second manual entry exists
  assert.equal(jan.ending.ar, D(1000))
  assert.equal(jan.arReport.totalOpenCents, D(1000))
  assert.equal(jan.ending.cash, D(5000)) // no cash yet
  assert.equal(jan.proof.income.net, D(1000))
})

check('customer payment moves cash and receivable, adds no revenue', () => {
  const b = miniBooks([
    txn({ id: '1', date: '2027-01-05', type: 'invoice-issued', party: 'Customer X', amount: '1000', ref: 'INV-1', dueDate: '2027-02-04' }),
    txn({ id: '2', date: '2027-02-10', type: 'customer-payment', party: 'Customer X', amount: '1000', appliesTo: 'INV-1' }),
  ])
  const feb = computeMonth(b, '2027-02')
  assert.equal(feb.proof.income.revenue, 0)
  assert.equal(feb.proof.income.net, 0)
  assert.equal(feb.ending.ar, 0)
  assert.equal(feb.arReport.totalOpenCents, 0)
  assert.equal(feb.ending.cash, D(6000))
  assert.equal(feb.beginning.ar, D(1000))
})

check('partial payment leaves the remainder open', () => {
  const b = miniBooks([
    txn({ id: '1', date: '2027-01-05', type: 'invoice-issued', party: 'Customer X', amount: '1000', ref: 'INV-1', dueDate: '2027-01-20' }),
    txn({ id: '2', date: '2027-01-15', type: 'customer-payment', party: 'Customer X', amount: '400', appliesTo: 'INV-1' }),
  ])
  const jan = computeMonth(b, '2027-01')
  assert.equal(jan.ending.ar, D(600))
  assert.equal(jan.arReport.totalOpenCents, D(600))
  assert.equal(jan.arReport.totalOverdueCents, D(600))
})

check('vendor bill counts expense and payable exactly once', () => {
  const b = miniBooks([
    txn({ id: '1', date: '2027-01-06', type: 'vendor-bill', party: 'Landlord', amount: '1200', ref: 'BILL-1', dueDate: '2027-02-05', category: 'Rent' }),
  ])
  const jan = computeMonth(b, '2027-01')
  assert.equal(jan.proof.income.opex, D(1200))
  assert.equal(jan.ending.ap, D(1200))
  assert.equal(jan.apReport.totalOpenCents, D(1200))
  assert.equal(jan.ending.cash, D(5000))
})

check('bill payment moves payable and cash, adds no expense', () => {
  const b = miniBooks([
    txn({ id: '1', date: '2027-01-06', type: 'vendor-bill', party: 'Landlord', amount: '1200', ref: 'BILL-1', dueDate: '2027-02-05', category: 'Rent' }),
    txn({ id: '2', date: '2027-02-03', type: 'bill-payment', party: 'Landlord', amount: '1200', appliesTo: 'BILL-1' }),
  ])
  const feb = computeMonth(b, '2027-02')
  assert.equal(feb.proof.income.opex, 0)
  assert.equal(feb.ending.ap, 0)
  assert.equal(feb.ending.cash, D(3800))
})

check('inventory bill is not an expense until used', () => {
  const b = miniBooks([
    txn({ id: '1', date: '2027-01-06', type: 'vendor-bill', party: 'Supplier', amount: '2000', ref: 'BILL-2', dueDate: '2027-02-05', category: 'Inventory' }),
    txn({ id: '2', date: '2027-01-20', type: 'inventory-used', amount: '700' }),
  ])
  const jan = computeMonth(b, '2027-01')
  assert.equal(jan.proof.income.opex, 0)
  assert.equal(jan.proof.income.cogs, D(700))
  assert.equal(jan.ending.inventory, D(1000 + 2000 - 700))
  assert.equal(jan.ending.ap, D(2000))
})

check('voided transaction posts nothing; editing amount re-derives', () => {
  const base = [
    txn({ id: '1', date: '2027-01-05', type: 'invoice-issued', party: 'Customer X', amount: '1000', ref: 'INV-1', dueDate: '2027-02-04' }),
  ]
  const voided = computeMonth(miniBooks([{ ...base[0], voided: true }]), '2027-01')
  assert.equal(voided.proof.income.revenue, 0)
  assert.equal(voided.ending.ar, 0)
  const edited = computeMonth(miniBooks([{ ...base[0], amount: '1500' }]), '2027-01')
  assert.equal(edited.proof.income.revenue, D(1500))
  assert.equal(edited.ending.ar, D(1500))
})

check('unapplied payment is flagged instead of silently absorbed', () => {
  const b = miniBooks([
    txn({ id: '1', date: '2027-01-05', type: 'invoice-issued', party: 'Customer X', amount: '1000', ref: 'INV-1', dueDate: '2027-02-04' }),
    txn({ id: '2', date: '2027-01-15', type: 'customer-payment', party: 'Customer X', amount: '1000' }),
  ])
  const jan = computeMonth(b, '2027-01')
  const checkAr = jan.proof.checks.find((c) => c.id === 'ar-open')
  assert.equal(checkAr?.ok, false)
})

check('owner and loan flows are not revenue or expense', () => {
  const b = miniBooks([
    txn({ id: '1', date: '2027-01-03', type: 'owner-contribution', party: 'Owner', amount: '2000' }),
    txn({ id: '2', date: '2027-01-04', type: 'loan-borrowed', party: 'Bank', amount: '3000' }),
    txn({ id: '3', date: '2027-01-20', type: 'owner-draw', party: 'Owner', amount: '500' }),
    txn({ id: '4', date: '2027-01-21', type: 'loan-payment', party: 'Bank', amount: '250' }),
  ])
  const jan = computeMonth(b, '2027-01')
  assert.equal(jan.proof.income.revenue, 0)
  assert.equal(jan.proof.income.net, 0)
  assert.equal(jan.ending.cash, D(5000 + 2000 + 3000 - 500 - 250))
  assert.equal(jan.ending.loan, D(2750))
  assert.equal(jan.ending.equity, D(6000 + 2000 - 500))
  assert.ok(jan.proof.balanceSheet.endBalances)
  assert.equal(jan.proof.bridge.change, D(4250))
})

check('bridge identity holds with every transaction type in one month', () => {
  const b = miniBooks([
    txn({ id: 'a', date: '2027-01-02', type: 'cash-sale', party: 'Walk-ins', amount: '3000' }),
    txn({ id: 'b', date: '2027-01-03', type: 'invoice-issued', party: 'Customer X', amount: '2000', ref: 'INV-1', dueDate: '2027-02-02' }),
    txn({ id: 'c', date: '2027-01-10', type: 'customer-payment', party: 'Customer X', amount: '500', appliesTo: 'INV-1' }),
    txn({ id: 'd', date: '2027-01-04', type: 'vendor-bill', party: 'Supplier', amount: '1500', ref: 'BILL-1', dueDate: '2027-02-03', category: 'Inventory' }),
    txn({ id: 'e', date: '2027-01-12', type: 'bill-payment', party: 'Supplier', amount: '600', appliesTo: 'BILL-1' }),
    txn({ id: 'f', date: '2027-01-05', type: 'cash-expense', party: 'Utilities', amount: '300' }),
    txn({ id: 'g', date: '2027-01-06', type: 'inventory-purchase', party: 'Supplier', amount: '800' }),
    txn({ id: 'h', date: '2027-01-31', type: 'inventory-used', amount: '1100' }),
    txn({ id: 'i', date: '2027-01-07', type: 'prepaid-purchase', party: 'Insurance', amount: '1200' }),
    txn({ id: 'j', date: '2027-01-31', type: 'prepaid-used', party: 'Insurance', amount: '100' }),
    txn({ id: 'k', date: '2027-01-31', type: 'accrual', party: 'Payroll', amount: '400' }),
    txn({ id: 'l', date: '2027-01-15', type: 'equipment-purchase', party: 'Dealer', amount: '2500' }),
    txn({ id: 'm', date: '2027-01-31', type: 'depreciation', amount: '200' }),
    txn({ id: 'n', date: '2027-01-08', type: 'loan-borrowed', party: 'Bank', amount: '4000' }),
    txn({ id: 'o', date: '2027-01-20', type: 'loan-payment', party: 'Bank', amount: '350' }),
    txn({ id: 'p', date: '2027-01-09', type: 'owner-contribution', party: 'Owner', amount: '1000' }),
    txn({ id: 'q', date: '2027-01-25', type: 'owner-draw', party: 'Owner', amount: '450' }),
    txn({ id: 'r', date: '2027-01-26', type: 'note', amount: '0', note: 'Watch collections.' }),
  ])
  const jan = computeMonth(b, '2027-01')
  assert.ok(jan.proof.balanceSheet.beginBalances)
  assert.ok(jan.proof.balanceSheet.endBalances)
  const bridge = jan.proof.checks.find((c) => c.id === 'bridge-cash')
  assert.equal(bridge?.ok, true, bridge?.detail)
  assert.equal(jan.ending.cash - jan.beginning.cash, jan.proof.bridge.change)
})

check('history ends at the current month — no empty future month', () => {
  assert.equal(historyThroughKey(books, currentKey), currentKey)
  const history = computeHistory(books, historyThroughKey(books, currentKey), today)
  assert.equal(history[history.length - 1].monthKey, currentKey)
  assert.ok(!history.some((m) => m.monthKey > currentKey))
})

check('history overdue matches the Month page as-of for the current month', () => {
  const history = computeHistory(books, currentKey, today)
  const last = history[history.length - 1]
  assert.equal(last.asOfIso, today)
  assert.equal(last.summary.overdueCents, current.arReport.totalOverdueCents)
  assert.equal(last.summary.overdueCents, D(3050))
  // Closed months still age as of their own month-end.
  const november = history[history.length - 2]
  assert.equal(november.asOfIso, '2026-11-30')
})

check('year totals for the selected month total its year together', () => {
  const history = computeHistory(books, currentKey, today)
  const totals = yearTotalsForMonth(history, currentKey)
  assert.ok(totals)
  assert.equal(totals.year, '2026')
  assert.equal(totals.monthsThroughSelected, 12)
  assert.equal(totals.monthsRecorded, 12)
  assert.equal(totals.completeThroughLatest, true)
  const year2026 = rollupYears(history).find((y) => y.year === '2026')
  assert.ok(year2026)
  assert.equal(totals.netProfitCents, year2026.netProfitCents)
  assert.equal(totals.operatingCashFlowCents, year2026.operatingCashFlowCents)
  assert.equal(totals.changeInCashCents, year2026.changeInCashCents)
  assert.equal(totals.endingCashCents, D(9000))
  assert.equal(totals.overdueCents, D(3050))
  assert.equal(totals.fullYear.netProfitCents, totals.netProfitCents)
  // A mid-year month shows year-to-date through that month, full year beside it.
  const june = yearTotalsForMonth(history, '2026-06')
  assert.ok(june)
  assert.equal(june.monthsThroughSelected, 6)
  assert.equal(june.completeThroughLatest, false)
  assert.equal(june.fullYear.netProfitCents, totals.netProfitCents)
  assert.ok(june.netProfitCents !== june.fullYear.netProfitCents)
})

check('separate pages exist as routes over the shared books', () => {
  for (const route of ['today', 'month', 'history', 'records']) {
    assert.ok(existsSync(`app/${route}/page.tsx`), `missing app/${route}/page.tsx`)
  }
  assert.ok(existsSync('components/books-context.tsx'))
  assert.ok(existsSync('components/workbench-nav.tsx'))
  // Obsolete Stage 1 components must not come back.
  for (const stale of ['invoice-editor', 'receivables-workbench', 'scenario-picker']) {
    assert.ok(!existsSync(`components/${stale}.tsx`), `obsolete ${stale} present`)
  }
})

console.log(`\n${passed} checks passed`)
