const DAY_MS = 86_400_000
const MAX_AMOUNT_CENTS = 100_000_000_000_00

export type BucketId = 'current' | '1-30' | '31-60' | '61-90' | '90+'

export const BUCKETS: { id: BucketId; label: string }[] = [
  { id: 'current', label: 'Current' },
  { id: '1-30', label: '1–30 days' },
  { id: '31-60', label: '31–60 days' },
  { id: '61-90', label: '61–90 days' },
  { id: '90+', label: '90+ days' },
]

export type InvoiceDraft = {
  key: string
  customer: string
  number: string
  amount: string
  dueDate: string
  paid: boolean
}

export type DraftField = 'customer' | 'amount' | 'dueDate'
export type DraftError = { field: DraftField; message: string }

export type ScenarioId = 'typical' | 'stress'

type SampleInvoice = {
  number: string
  customer: string
  amount: string
  dueOffsetDays: number
  paid: boolean
}

// Due dates are expressed relative to today so the demo never goes stale.
// Negative offset = due that many days ago.
export const SCENARIOS: { id: ScenarioId; label: string; invoices: SampleInvoice[] }[] = [
  {
    id: 'typical',
    label: 'Typical month',
    invoices: [
      { number: 'INV-1001', customer: 'Customer A', amount: '3200', dueOffsetDays: 7, paid: false },
      { number: 'INV-1002', customer: 'Customer B', amount: '2400', dueOffsetDays: 14, paid: false },
      { number: 'INV-1003', customer: 'Customer C', amount: '1600', dueOffsetDays: 0, paid: false },
      { number: 'INV-1004', customer: 'Customer D', amount: '900', dueOffsetDays: -8, paid: false },
      { number: 'INV-1005', customer: 'Customer E', amount: '600', dueOffsetDays: -21, paid: false },
      { number: 'INV-1006', customer: 'Customer F', amount: '900', dueOffsetDays: -38, paid: false },
      { number: 'INV-1007', customer: 'Customer G', amount: '400', dueOffsetDays: -72, paid: false },
      { number: 'INV-1008', customer: 'Customer H', amount: '250', dueOffsetDays: -104, paid: false },
      { number: 'INV-1009', customer: 'Customer I', amount: '900', dueOffsetDays: -18, paid: true },
    ],
  },
  {
    id: 'stress',
    label: 'Stress test',
    invoices: [
      { number: 'INV-1001', customer: 'Customer A', amount: '1200', dueOffsetDays: 7, paid: false },
      { number: 'INV-1002', customer: 'Customer B', amount: '800', dueOffsetDays: -13, paid: false },
      { number: 'INV-1003', customer: 'Customer C', amount: '2500', dueOffsetDays: -38, paid: false },
      { number: 'INV-1004', customer: 'Customer D', amount: '600', dueOffsetDays: -79, paid: false },
      { number: 'INV-1005', customer: 'Customer E', amount: '4000', dueOffsetDays: -125, paid: false },
      { number: 'INV-1006', customer: 'Customer F', amount: '900', dueOffsetDays: -52, paid: true },
    ],
  },
]

export const DEFAULT_SCENARIO: ScenarioId = 'typical'

export function toIsoDate(date: Date) {
  return date.toISOString().slice(0, 10)
}

export function todayIsoDate(now: Date = new Date()) {
  return toIsoDate(now)
}

export function parseIsoDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null
  const [, y, m, d] = match.map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
    return null
  }
  return date
}

export function sampleInvoices(todayIso: string, scenarioId: ScenarioId): InvoiceDraft[] {
  const today = parseIsoDate(todayIso) ?? parseIsoDate(todayIsoDate())!
  const scenario = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0]
  return scenario.invoices.map((inv, i) => ({
    key: `${scenario.id}-${i + 1}`,
    customer: inv.customer,
    number: inv.number,
    amount: inv.amount,
    dueDate: toIsoDate(new Date(today.getTime() + inv.dueOffsetDays * DAY_MS)),
    paid: inv.paid,
  }))
}

export function parseAmountCents(value: string): number | null {
  const cleaned = value.trim().replace(/[$,\s]/g, '')
  if (!/^-?\d+(\.\d{1,2})?$/.test(cleaned)) return null
  const [whole, fraction = ''] = cleaned.replace('-', '').split('.')
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  if (!Number.isSafeInteger(cents)) return null
  return cleaned.startsWith('-') ? -cents : cents
}

export function validateDraft(draft: InvoiceDraft): DraftError[] {
  const errors: DraftError[] = []
  if (draft.customer.trim() === '') {
    errors.push({ field: 'customer', message: 'Enter a customer name.' })
  }
  if (draft.amount.trim() === '') {
    errors.push({ field: 'amount', message: 'Enter an amount.' })
  } else {
    const cents = parseAmountCents(draft.amount)
    if (cents === null) {
      errors.push({ field: 'amount', message: 'Amount must be a number, like 1200 or 1200.50.' })
    } else if (cents <= 0) {
      errors.push({ field: 'amount', message: 'Amount must be greater than zero.' })
    } else if (cents > MAX_AMOUNT_CENTS) {
      errors.push({ field: 'amount', message: 'Amount is too large.' })
    }
  }
  if (draft.dueDate === '') {
    errors.push({ field: 'dueDate', message: 'Enter a due date.' })
  } else if (!parseIsoDate(draft.dueDate)) {
    errors.push({ field: 'dueDate', message: 'Enter a valid due date.' })
  }
  return errors
}

export type AgedInvoice = {
  key: string
  number: string
  customer: string
  amountCents: number
  dueDate: Date
  daysPastDue: number
  bucket: BucketId
  paid: boolean
}

export type BucketRow = {
  id: BucketId
  label: string
  amountCents: number
  count: number
  share: number
}

export type AgingReport = {
  asOf: Date
  invoices: AgedInvoice[]
  buckets: BucketRow[]
  totalOpenCents: number
  totalOverdueCents: number
  currentCents: number
  invalidCount: number
  bucketsReconcile: boolean
}

export function bucketFor(daysPastDue: number): BucketId {
  if (daysPastDue <= 0) return 'current'
  if (daysPastDue <= 30) return '1-30'
  if (daysPastDue <= 60) return '31-60'
  if (daysPastDue <= 90) return '61-90'
  return '90+'
}

export function buildAgingReport(drafts: InvoiceDraft[], todayIso: string): AgingReport {
  const today = parseIsoDate(todayIso) ?? parseIsoDate(todayIsoDate())!

  const invoices: AgedInvoice[] = []
  let invalidCount = 0
  for (const draft of drafts) {
    const amountCents = parseAmountCents(draft.amount)
    const dueDate = parseIsoDate(draft.dueDate)
    if (validateDraft(draft).length > 0 || amountCents === null || dueDate === null) {
      invalidCount += 1
      continue
    }
    // Days past due is measured from the due date, never the invoice date.
    const daysPastDue = Math.round((today.getTime() - dueDate.getTime()) / DAY_MS)
    invoices.push({
      key: draft.key,
      number: draft.number.trim(),
      customer: draft.customer.trim(),
      amountCents,
      dueDate,
      daysPastDue,
      bucket: bucketFor(daysPastDue),
      paid: draft.paid,
    })
  }

  const open = invoices.filter((inv) => !inv.paid)
  const totalOpenCents = open.reduce((sum, inv) => sum + inv.amountCents, 0)

  const buckets: BucketRow[] = BUCKETS.map(({ id, label }) => {
    const inBucket = open.filter((inv) => inv.bucket === id)
    const amountCents = inBucket.reduce((sum, inv) => sum + inv.amountCents, 0)
    return {
      id,
      label,
      amountCents,
      count: inBucket.length,
      share: totalOpenCents === 0 ? 0 : amountCents / totalOpenCents,
    }
  })

  const currentCents = buckets.find((b) => b.id === 'current')?.amountCents ?? 0
  const totalOverdueCents = open
    .filter((inv) => inv.daysPastDue > 0)
    .reduce((sum, inv) => sum + inv.amountCents, 0)
  const bucketSum = buckets.reduce((sum, b) => sum + b.amountCents, 0)

  // Collection priority: open before paid, oldest overdue first, larger amount breaks ties.
  const sorted = [...invoices].sort((a, b) => {
    if (a.paid !== b.paid) return a.paid ? 1 : -1
    if (b.daysPastDue !== a.daysPastDue) return b.daysPastDue - a.daysPastDue
    return b.amountCents - a.amountCents
  })

  return {
    asOf: today,
    invoices: sorted,
    buckets,
    totalOpenCents,
    totalOverdueCents,
    currentCents,
    invalidCount,
    bucketsReconcile:
      bucketSum === totalOpenCents && currentCents + totalOverdueCents === totalOpenCents,
  }
}

const wholeDollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

const withCents = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

export const formatCurrency = (cents: number) =>
  cents % 100 === 0 ? wholeDollars.format(cents / 100) : withCents.format(cents / 100)
export const formatDate = (date: Date) => dateFormatter.format(date)
export const formatShare = (share: number) => `${(share * 100).toFixed(1)}%`
export const bucketLabel = (id: BucketId) => BUCKETS.find((b) => b.id === id)?.label ?? id
export const daysLabel = (days: number) => `${days} ${days === 1 ? 'day' : 'days'}`
