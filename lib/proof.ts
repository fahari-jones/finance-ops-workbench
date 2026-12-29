import { formatCurrency, parseAmountCents } from '@/lib/receivables'

const MAX_CENTS = 100_000_000_000

export type ProofField =
  | 'revenue'
  | 'cogs'
  | 'opex'
  | 'depreciation'
  | 'inventoryIncrease'
  | 'accruedIncrease'
  | 'equipmentPurchase'
  | 'loanPayment'
  | 'begCash'
  | 'begAR'
  | 'begInventory'
  | 'begPrepaid'
  | 'begEquipment'
  | 'begAP'
  | 'begAccrued'
  | 'begLoan'
  | 'begEquity'
  | 'bankEnding'
  | 'wiCollect'
  | 'wiDelayInventory'
  | 'wiDeposits'
  | 'wiDelayEquipment'

type FieldSpec = { label: string; sample: string; allowNegative?: boolean }

export const FIELDS: Record<ProofField, FieldSpec> = {
  revenue: { label: 'Revenue', sample: '20000' },
  cogs: { label: 'Cost of goods sold', sample: '6000' },
  opex: { label: 'Operating expenses excluding depreciation', sample: '7000' },
  depreciation: { label: 'Depreciation', sample: '1000' },
  inventoryIncrease: { label: 'Increase in inventory', sample: '2000', allowNegative: true },
  accruedIncrease: { label: 'Increase in accrued payroll', sample: '500', allowNegative: true },
  equipmentPurchase: { label: 'Equipment purchase', sample: '3000' },
  loanPayment: { label: 'Loan principal payment', sample: '1000' },
  begCash: { label: 'Beginning cash', sample: '10000', allowNegative: true },
  begAR: { label: 'Beginning accounts receivable', sample: '6250' },
  begInventory: { label: 'Beginning inventory', sample: '5000' },
  begPrepaid: { label: 'Beginning prepaid expenses', sample: '2000' },
  begEquipment: { label: 'Beginning equipment, net', sample: '8000' },
  begAP: { label: 'Beginning accounts payable', sample: '3000' },
  begAccrued: { label: 'Beginning accrued payroll', sample: '1000' },
  begLoan: { label: 'Beginning loan payable', sample: '12000' },
  begEquity: { label: 'Beginning equity', sample: '15250', allowNegative: true },
  bankEnding: { label: 'Bank statement ending balance', sample: '9000', allowNegative: true },
  wiCollect: { label: 'Collect an additional amount from customers', sample: '0' },
  wiDelayInventory: { label: 'Delay an inventory purchase', sample: '0' },
  wiDeposits: { label: 'Require customer deposits', sample: '0' },
  wiDelayEquipment: { label: 'Delay an equipment purchase', sample: '0' },
}

export type ProofInputs = Record<ProofField, string>
export const PROOF_FIELDS = Object.keys(FIELDS) as ProofField[]

export function sampleProofInputs(): ProofInputs {
  return Object.fromEntries(PROOF_FIELDS.map((f) => [f, FIELDS[f].sample])) as ProofInputs
}

export function amountError(value: string, allowNegative = false): string | null {
  if (value.trim() === '') return 'Enter an amount (use 0 for none).'
  const cents = parseAmountCents(value)
  if (cents === null) return 'Must be a number, like 1200 or 1200.50.'
  if (!allowNegative && cents < 0) return 'Cannot be negative.'
  if (Math.abs(cents) > MAX_CENTS) return 'Amount is too large.'
  return null
}

export type LedgerSummary = {
  endingCents: number
  invalidCount: number
  bucketsReconcile: boolean
}

export type BridgeLine = {
  id: string
  label: string
  cents: number
  meaning: string
  kind: 'start' | 'adjustment' | 'subtotal' | 'total'
  field?: ProofField
  link?: { href: string; text: string }
  reason?: string
}

export type BsGroup = 'assets' | 'liabilities' | 'equity'

export type BsRow = {
  id: string
  label: string
  group: BsGroup
  field: ProofField
  beginning: number
  ending: number
  note: string
}

export type BsTotals = {
  assets: number
  liabilities: number
  equity: number
  liabilitiesAndEquity: number
}

export type Lever = {
  id: string
  field: ProofField
  label: string
  cashCents: number
  error: string | null
  assumption: string
}

export type Check = { id: string; label: string; ok: boolean; detail: string }

export type Proof = {
  values: Record<ProofField, number>
  errors: Partial<Record<ProofField, string>>
  invalidFields: string[]
  income: {
    revenue: number
    cogs: number
    gross: number
    opex: number
    depreciation: number
    net: number
  }
  ar: { beginning: number; ending: number; increase: number }
  ap: { beginning: number; ending: number; increase: number }
  bridge: {
    lines: BridgeLine[]
    ocf: number
    change: number
    beginningCash: number
    endingCash: number
  }
  balanceSheet: {
    rows: BsRow[]
    begin: BsTotals
    end: BsTotals
    beginBalances: boolean
    endBalances: boolean
    equityChange: number
    negativeEnding: string[]
  }
  bank: { statement: number; calculated: number; difference: number }
  whatIf: { levers: Lever[]; totalCash: number; endingCash: number }
  checks: Check[]
}

export const formatMoney = (cents: number) =>
  cents < 0 ? `−${formatCurrency(-cents)}` : formatCurrency(cents)

export const formatSigned = (cents: number) =>
  cents > 0
    ? `+${formatCurrency(cents)}`
    : cents < 0
      ? `−${formatCurrency(-cents)}`
      : formatCurrency(0)

export const formatPercent = (ratio: number) => `${(ratio * 100).toFixed(1)}%`

export function computeProof(
  inputs: ProofInputs,
  ar: LedgerSummary,
  ap: LedgerSummary & { duplicateCount: number },
): Proof {
  const errors: Partial<Record<ProofField, string>> = {}
  const v = {} as Record<ProofField, number>
  for (const field of PROOF_FIELDS) {
    const error = amountError(inputs[field], FIELDS[field].allowNegative)
    if (error) {
      errors[field] = error
      v[field] = 0
    } else {
      v[field] = parseAmountCents(inputs[field]) ?? 0
    }
  }
  const invalidFields = PROOF_FIELDS.filter((f) => errors[f]).map((f) => FIELDS[f].label)

  const gross = v.revenue - v.cogs
  const net = gross - v.opex - v.depreciation

  const arIncrease = ar.endingCents - v.begAR
  const apIncrease = ap.endingCents - v.begAP

  const ocf =
    net + v.depreciation - arIncrease - v.inventoryIncrease + apIncrease + v.accruedIncrease
  const change = ocf - v.equipmentPurchase - v.loanPayment
  const endingCash = v.begCash + change

  const lines: BridgeLine[] = [
    {
      id: 'net',
      label: 'Net profit',
      cents: net,
      kind: 'start',
      link: { href: '#income', text: 'From income statement' },
      meaning: 'What the month earned on paper, after every expense.',
    },
    {
      id: 'depreciation',
      label: 'Add back depreciation',
      cents: v.depreciation,
      kind: 'adjustment',
      link: { href: '#income', text: 'From income statement' },
      meaning: 'An expense that lowered profit but spent no cash this month.',
      reason: 'Depreciation, a non-cash expense',
    },
    {
      id: 'ar',
      label: 'Increase in accounts receivable',
      cents: -arIncrease,
      kind: 'adjustment',
      link: { href: '#receivables', text: 'From open invoices' },
      meaning:
        arIncrease >= 0
          ? 'Sales counted in profit that customers have not paid for yet.'
          : 'Customers paid down older balances, bringing in more than this month’s sales.',
      reason: arIncrease >= 0 ? 'Customers still owe more' : 'Customers paid down older balances',
    },
    {
      id: 'inventory',
      label: 'Increase in inventory',
      cents: -v.inventoryIncrease,
      kind: 'adjustment',
      field: 'inventoryIncrease',
      meaning:
        v.inventoryIncrease >= 0
          ? 'Cash spent on stock still sitting on the shelf.'
          : 'Stock was sold off the shelf without being replaced, freeing cash.',
      reason: v.inventoryIncrease >= 0 ? 'Inventory build' : 'Inventory drawn down',
    },
    {
      id: 'ap',
      label: 'Increase in accounts payable',
      cents: apIncrease,
      kind: 'adjustment',
      link: { href: '#payables', text: 'From open bills' },
      meaning:
        apIncrease >= 0
          ? 'Expenses recorded but bills not paid yet — cash still in the bank, already spoken for.'
          : 'Bills were paid down faster than new ones arrived.',
      reason: apIncrease >= 0 ? 'Unpaid bills' : 'Bills paid down',
    },
    {
      id: 'accrued',
      label: 'Increase in accrued payroll',
      cents: v.accruedIncrease,
      kind: 'adjustment',
      field: 'accruedIncrease',
      meaning:
        v.accruedIncrease >= 0
          ? 'Wages staff have earned but have not been paid yet.'
          : 'Wages owed from an earlier period were paid out.',
      reason: v.accruedIncrease >= 0 ? 'Accrued payroll not yet paid' : 'Owed payroll paid out',
    },
    {
      id: 'ocf',
      label: 'Operating cash flow',
      cents: ocf,
      kind: 'subtotal',
      meaning: 'Cash the day-to-day business actually produced.',
    },
    {
      id: 'equipment',
      label: 'Equipment purchase',
      cents: -v.equipmentPurchase,
      kind: 'adjustment',
      field: 'equipmentPurchase',
      meaning: 'Cash spent on a long-lived asset. It reaches profit slowly, through depreciation.',
      reason: 'Equipment purchase',
    },
    {
      id: 'loan',
      label: 'Loan principal payment',
      cents: -v.loanPayment,
      kind: 'adjustment',
      field: 'loanPayment',
      meaning: 'Repaying borrowed money uses cash but is not an expense.',
      reason: 'Loan principal repaid',
    },
    {
      id: 'change',
      label: 'Change in cash',
      cents: change,
      kind: 'subtotal',
      meaning: 'Net movement in the bank this month.',
    },
    {
      id: 'begCash',
      label: 'Beginning cash',
      cents: v.begCash,
      kind: 'start',
      field: 'begCash',
      meaning: 'Cash in the bank on the first day of the month.',
    },
    {
      id: 'endCash',
      label: 'Ending cash',
      cents: endingCash,
      kind: 'total',
      meaning: 'Cash in the bank at month-end, according to the books.',
    },
  ]

  const rows: BsRow[] = [
    { id: 'cash', label: 'Cash', group: 'assets', field: 'begCash', beginning: v.begCash, ending: endingCash, note: 'Ending from the bridge' },
    { id: 'ar', label: 'Accounts receivable', group: 'assets', field: 'begAR', beginning: v.begAR, ending: ar.endingCents, note: 'Ending from open invoices' },
    { id: 'inventory', label: 'Inventory', group: 'assets', field: 'begInventory', beginning: v.begInventory, ending: v.begInventory + v.inventoryIncrease, note: 'Plus the inventory increase' },
    { id: 'prepaid', label: 'Prepaid expenses', group: 'assets', field: 'begPrepaid', beginning: v.begPrepaid, ending: v.begPrepaid, note: 'No change this month' },
    { id: 'equipment', label: 'Equipment, net of depreciation', group: 'assets', field: 'begEquipment', beginning: v.begEquipment, ending: v.begEquipment + v.equipmentPurchase - v.depreciation, note: 'Plus purchase, minus depreciation' },
    { id: 'ap', label: 'Accounts payable', group: 'liabilities', field: 'begAP', beginning: v.begAP, ending: ap.endingCents, note: 'Ending from open bills' },
    { id: 'accrued', label: 'Accrued payroll', group: 'liabilities', field: 'begAccrued', beginning: v.begAccrued, ending: v.begAccrued + v.accruedIncrease, note: 'Plus the accrued payroll increase' },
    { id: 'loan', label: 'Loan payable', group: 'liabilities', field: 'begLoan', beginning: v.begLoan, ending: v.begLoan - v.loanPayment, note: 'Minus principal repaid' },
    { id: 'equity', label: 'Equity', group: 'equity', field: 'begEquity', beginning: v.begEquity, ending: v.begEquity + net, note: 'Plus net profit (no owner contributions or draws)' },
  ]

  const totalsFor = (key: 'beginning' | 'ending'): BsTotals => {
    const sum = (group: BsGroup) =>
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
  const equityRow = rows.find((r) => r.id === 'equity')!
  const equityChange = equityRow.ending - equityRow.beginning
  const negativeEnding = rows
    .filter((r) => r.group !== 'equity' && r.id !== 'cash' && r.ending < 0)
    .map((r) => r.label)

  const difference = v.bankEnding - endingCash

  const leverLimit = (field: ProofField, limit: number, message: string) =>
    !errors[field] && v[field] > limit ? message : null
  const leverDefinitions: Lever[] = [
    {
      id: 'collect',
      field: 'wiCollect',
      label: 'Collect more from customers',
      error: leverLimit(
        'wiCollect',
        ar.endingCents,
        `Cannot exceed open receivables of ${formatMoney(ar.endingCents)}.`,
      ),
      cashCents: 0,
      assumption: 'Moves money from receivables into the bank. The sale was already in profit.',
    },
    {
      id: 'inventory',
      field: 'wiDelayInventory',
      label: 'Delay an inventory purchase',
      error: leverLimit(
        'wiDelayInventory',
        Math.max(v.inventoryIncrease, 0),
        `Cannot exceed this month’s inventory increase of ${formatMoney(Math.max(v.inventoryIncrease, 0))}.`,
      ),
      cashCents: 0,
      assumption:
        'Assumes the stock was paid in cash and not needed for this month’s sales, so cost of goods sold is unchanged.',
    },
    {
      id: 'deposits',
      field: 'wiDeposits',
      label: 'Require customer deposits',
      error: null,
      cashCents: 0,
      assumption:
        'Cash arrives before the sale is earned. It is recorded as a liability (customer deposits), not revenue.',
    },
    {
      id: 'equipment',
      field: 'wiDelayEquipment',
      label: 'Delay an equipment purchase',
      error: leverLimit(
        'wiDelayEquipment',
        v.equipmentPurchase,
        `Cannot exceed this month’s equipment purchase of ${formatMoney(v.equipmentPurchase)}.`,
      ),
      cashCents: 0,
      assumption:
        'Assumes the new equipment would not have been depreciated this month, so profit is unchanged.',
    },
  ]
  const levers: Lever[] = leverDefinitions.map((lever) => ({
    ...lever,
    cashCents: lever.error || errors[lever.field] ? 0 : v[lever.field],
  }))
  const whatIfCash = levers.reduce((s, l) => s + l.cashCents, 0)

  const invalidRecordCount = invalidFields.length + ar.invalidCount + ap.invalidCount
  const checks: Check[] = [
    {
      id: 'inputs',
      label: 'Every amount and date is valid',
      ok: invalidRecordCount === 0,
      detail:
        invalidRecordCount === 0
          ? 'No inputs are excluded.'
          : `${invalidRecordCount} ${invalidRecordCount === 1 ? 'entry needs' : 'entries need'} fixing; invalid entries count as zero.`,
    },
    {
      id: 'bs-begin',
      label: 'Beginning balance sheet balances',
      ok: beginBalances,
      detail: beginBalances
        ? `${formatMoney(begin.assets)} assets = ${formatMoney(begin.liabilitiesAndEquity)} liabilities + equity.`
        : `Off by ${formatSigned(begin.assets - begin.liabilitiesAndEquity)}.`,
    },
    {
      id: 'bs-end',
      label: 'Ending balance sheet balances',
      ok: endBalances,
      detail: endBalances
        ? `${formatMoney(end.assets)} assets = ${formatMoney(end.liabilitiesAndEquity)} liabilities + equity.`
        : `Off by ${formatSigned(end.assets - end.liabilitiesAndEquity)}.`,
    },
    {
      id: 'equity',
      label: 'Equity rose by net profit',
      ok: equityChange === net,
      detail: `Equity changed ${formatSigned(equityChange)}; net profit was ${formatMoney(net)}.`,
    },
    {
      id: 'no-negative',
      label: 'No impossible negative balances',
      ok: negativeEnding.length === 0,
      detail:
        negativeEnding.length === 0
          ? 'Every ending asset and liability is zero or more.'
          : `Negative at month-end: ${negativeEnding.join(', ')}.`,
    },
    {
      id: 'ar-buckets',
      label: 'Receivable buckets reconcile',
      ok: ar.bucketsReconcile,
      detail: `Buckets total ${formatMoney(ar.endingCents)} of open receivables.`,
    },
    {
      id: 'ap-buckets',
      label: 'Payable buckets reconcile',
      ok: ap.bucketsReconcile,
      detail: `Buckets total ${formatMoney(ap.endingCents)} of open payables.`,
    },
    {
      id: 'duplicates',
      label: 'No duplicate bills',
      ok: ap.duplicateCount === 0,
      detail:
        ap.duplicateCount === 0
          ? 'No bill repeats the same vendor, number, and amount.'
          : `${ap.duplicateCount} possible duplicate ${ap.duplicateCount === 1 ? 'bill' : 'bills'} to confirm.`,
    },
    {
      id: 'bank',
      label: 'Cash reconciles to the bank',
      ok: difference === 0,
      detail:
        difference === 0
          ? `Books and bank both show ${formatMoney(endingCash)}.`
          : `Bank differs from the books by ${formatSigned(difference)}.`,
    },
  ]

  return {
    values: v,
    errors,
    invalidFields,
    income: {
      revenue: v.revenue,
      cogs: v.cogs,
      gross,
      opex: v.opex,
      depreciation: v.depreciation,
      net,
    },
    ar: { beginning: v.begAR, ending: ar.endingCents, increase: arIncrease },
    ap: { beginning: v.begAP, ending: ap.endingCents, increase: apIncrease },
    bridge: { lines, ocf, change, beginningCash: v.begCash, endingCash },
    balanceSheet: {
      rows,
      begin,
      end,
      beginBalances,
      endBalances,
      equityChange,
      negativeEnding,
    },
    bank: { statement: v.bankEnding, calculated: endingCash, difference },
    whatIf: { levers, totalCash: whatIfCash, endingCash: endingCash + whatIfCash },
    checks,
  }
}

function joinList(items: string[]) {
  if (items.length <= 1) return items.join('')
  if (items.length === 2) return `${items[0]} and ${items[1]}`
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function buildConclusion(proof: Proof): string {
  const { net } = proof.income
  const { change } = proof.bridge
  const v = proof.values
  const arInc = proof.ar.increase
  const apInc = proof.ap.increase

  const earned =
    net >= 0 ? `The business earned ${formatMoney(net)}` : `The business lost ${formatMoney(-net)}`
  let opening: string
  if (change < 0) opening = `${earned}, but cash fell by ${formatMoney(-change)}.`
  else if (change < net) opening = `${earned}, but cash rose by only ${formatMoney(change)}.`
  else if (change === net) opening = `${earned}, and cash rose by the same ${formatMoney(change)}.`
  else opening = `${earned}, and cash rose by ${formatMoney(change)}.`

  const drains: string[] = []
  const delays: string[] = []
  const sources: string[] = []
  if (arInc > 0) drains.push('customers still owe more')
  if (arInc < 0) sources.push('customers paid down older balances')
  if (v.inventoryIncrease > 0) drains.push('inventory absorbed cash')
  if (v.inventoryIncrease < 0) sources.push('inventory was drawn down')
  if (v.equipmentPurchase > 0) drains.push('equipment was purchased')
  if (v.loanPayment > 0) drains.push('loan principal was repaid')
  if (apInc < 0) drains.push('bills were paid down')
  if (v.accruedIncrease < 0) drains.push('owed payroll was paid out')
  if (apInc > 0) delays.push('unpaid bills')
  if (v.accruedIncrease > 0) delays.push('accrued payroll')

  const parts = [opening]
  if (drains.length) parts.push(`${capitalize(joinList(drains))}.`)
  if (sources.length) parts.push(`${capitalize(joinList(sources))}, bringing cash in.`)
  if (delays.length) parts.push(`${capitalize(joinList(delays))} delayed some cash outflows.`)
  return parts.join(' ')
}
