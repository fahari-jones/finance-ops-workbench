const DAY_MS = 86_400_000

export type BucketId = 'current' | '1-30' | '31-60' | '61-90' | '90+'

export const BUCKETS: { id: BucketId; label: string }[] = [
  { id: 'current', label: 'Current' },
  { id: '1-30', label: '1–30 days' },
  { id: '31-60', label: '31–60 days' },
  { id: '61-90', label: '61–90 days' },
  { id: '90+', label: '90+ days' },
]

type SampleInvoice = {
  id: string
  customer: string
  amountCents: number
  dueOffsetDays: number
  paid: boolean
}

// Due dates are expressed relative to today so the demo never goes stale.
// Negative offset = due that many days ago.
const SAMPLE_INVOICES: SampleInvoice[] = [
  { id: 'INV-1001', customer: 'Customer A', amountCents: 120_000, dueOffsetDays: 7, paid: false },
  { id: 'INV-1002', customer: 'Customer B', amountCents: 80_000, dueOffsetDays: -13, paid: false },
  { id: 'INV-1003', customer: 'Customer C', amountCents: 250_000, dueOffsetDays: -38, paid: false },
  { id: 'INV-1004', customer: 'Customer D', amountCents: 60_000, dueOffsetDays: -79, paid: false },
  { id: 'INV-1005', customer: 'Customer E', amountCents: 400_000, dueOffsetDays: -125, paid: false },
  { id: 'INV-1006', customer: 'Customer F', amountCents: 90_000, dueOffsetDays: -52, paid: true },
]

export type AgedInvoice = {
  id: string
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
  bucketsReconcile: boolean
}

function startOfUtcDay(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
}

export function bucketFor(daysPastDue: number): BucketId {
  if (daysPastDue <= 0) return 'current'
  if (daysPastDue <= 30) return '1-30'
  if (daysPastDue <= 60) return '31-60'
  if (daysPastDue <= 90) return '61-90'
  return '90+'
}

export function buildAgingReport(now: Date = new Date()): AgingReport {
  const today = startOfUtcDay(now)

  const invoices: AgedInvoice[] = SAMPLE_INVOICES.map((inv) => {
    const dueDate = new Date(today.getTime() + inv.dueOffsetDays * DAY_MS)
    // Days past due is measured from the due date, never the invoice date.
    const daysPastDue = Math.round((today.getTime() - dueDate.getTime()) / DAY_MS)
    return {
      id: inv.id,
      customer: inv.customer,
      amountCents: inv.amountCents,
      dueDate,
      daysPastDue,
      bucket: bucketFor(daysPastDue),
      paid: inv.paid,
    }
  })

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
    bucketsReconcile: bucketSum === totalOpenCents && currentCents + totalOverdueCents === totalOpenCents,
  }
}

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

export const formatCurrency = (cents: number) => currencyFormatter.format(cents / 100)
export const formatDate = (date: Date) => dateFormatter.format(date)
export const formatShare = (share: number) => `${(share * 100).toFixed(1)}%`
export const bucketLabel = (id: BucketId) => BUCKETS.find((b) => b.id === id)?.label ?? id
