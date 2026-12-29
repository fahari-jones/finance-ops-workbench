import { parseAmountCents, parseIsoDate, toIsoDate, todayIsoDate } from '@/lib/receivables'

const DAY_MS = 86_400_000
const MAX_CENTS = 100_000_000_000

export const BILL_CATEGORIES = [
  'Inventory',
  'Rent',
  'Utilities',
  'Professional services',
  'Supplies',
  'Other',
] as const
export type BillCategory = (typeof BILL_CATEGORIES)[number]

export type BillDraft = {
  key: string
  vendor: string
  number: string
  amount: string
  dueDate: string
  category: BillCategory
  paid: boolean
}

export type BillField = 'vendor' | 'amount' | 'dueDate'
export type BillError = { field: BillField; message: string }

export type ApBucketId = 'overdue' | 'due-7' | 'due-30' | 'later'

export const AP_BUCKETS: { id: ApBucketId; label: string }[] = [
  { id: 'overdue', label: 'Overdue' },
  { id: 'due-7', label: 'Due in 1–7 days' },
  { id: 'due-30', label: 'Due in 8–30 days' },
  { id: 'later', label: 'Due after 30 days' },
]

// Offsets are relative to today so the sample never goes stale. Negative = already past due.
const SAMPLE: (Omit<BillDraft, 'key' | 'dueDate'> & { dueOffsetDays: number })[] = [
  { vendor: 'Northwind Supply', number: 'BILL-2201', amount: '1800', dueOffsetDays: 12, category: 'Inventory', paid: false },
  { vendor: 'Harbor Property', number: 'BILL-2202', amount: '1200', dueOffsetDays: 5, category: 'Rent', paid: false },
  { vendor: 'City Power & Water', number: 'BILL-2203', amount: '350', dueOffsetDays: -4, category: 'Utilities', paid: false },
  { vendor: 'Ledgerline Bookkeeping', number: 'BILL-2204', amount: '650', dueOffsetDays: 40, category: 'Professional services', paid: false },
  { vendor: 'Packwell Packaging', number: 'BILL-2205', amount: '500', dueOffsetDays: 20, category: 'Supplies', paid: false },
  { vendor: 'Northwind Supply', number: 'BILL-2190', amount: '900', dueOffsetDays: -10, category: 'Inventory', paid: true },
]

export function sampleBills(todayIso: string): BillDraft[] {
  const today = parseIsoDate(todayIso) ?? parseIsoDate(todayIsoDate())!
  return SAMPLE.map(({ dueOffsetDays, ...bill }, i) => ({
    ...bill,
    key: `bill-${i + 1}`,
    dueDate: toIsoDate(new Date(today.getTime() + dueOffsetDays * DAY_MS)),
  }))
}

export function validateBill(draft: BillDraft): BillError[] {
  const errors: BillError[] = []
  if (draft.vendor.trim() === '') errors.push({ field: 'vendor', message: 'Enter a vendor name.' })
  if (draft.amount.trim() === '') {
    errors.push({ field: 'amount', message: 'Enter an amount.' })
  } else {
    const cents = parseAmountCents(draft.amount)
    if (cents === null) {
      errors.push({ field: 'amount', message: 'Amount must be a number, like 450 or 450.25.' })
    } else if (cents <= 0) {
      errors.push({ field: 'amount', message: 'Amount must be greater than zero.' })
    } else if (cents > MAX_CENTS) {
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

export function apBucketFor(daysUntilDue: number): ApBucketId {
  if (daysUntilDue < 0) return 'overdue'
  if (daysUntilDue <= 7) return 'due-7'
  if (daysUntilDue <= 30) return 'due-30'
  return 'later'
}

export type AgedBill = {
  key: string
  vendor: string
  number: string
  amountCents: number
  dueDate: Date
  daysUntilDue: number
  bucket: ApBucketId
  category: BillCategory
  paid: boolean
}

export type ApBucketRow = {
  id: ApBucketId
  label: string
  amountCents: number
  count: number
  share: number
}

export type DuplicateGroup = { vendor: string; number: string; amountCents: number; keys: string[] }

export type PayablesReport = {
  bills: AgedBill[]
  byKey: Record<string, AgedBill>
  buckets: ApBucketRow[]
  totalOpenCents: number
  overdueCents: number
  dueWithin7Cents: number
  invalidCount: number
  bucketsReconcile: boolean
  duplicateGroups: DuplicateGroup[]
  duplicateKeys: Set<string>
}

export function buildPayablesReport(drafts: BillDraft[], todayIso: string): PayablesReport {
  const today = parseIsoDate(todayIso) ?? parseIsoDate(todayIsoDate())!
  const bills: AgedBill[] = []
  let invalidCount = 0

  for (const draft of drafts) {
    const amountCents = parseAmountCents(draft.amount)
    const dueDate = parseIsoDate(draft.dueDate)
    if (validateBill(draft).length > 0 || amountCents === null || dueDate === null) {
      invalidCount += 1
      continue
    }
    const daysUntilDue = Math.round((dueDate.getTime() - today.getTime()) / DAY_MS)
    bills.push({
      key: draft.key,
      vendor: draft.vendor.trim(),
      number: draft.number.trim(),
      amountCents,
      dueDate,
      daysUntilDue,
      bucket: apBucketFor(daysUntilDue),
      category: draft.category,
      paid: draft.paid,
    })
  }

  const open = bills.filter((b) => !b.paid)
  const totalOpenCents = open.reduce((s, b) => s + b.amountCents, 0)
  const buckets = AP_BUCKETS.map(({ id, label }) => {
    const inBucket = open.filter((b) => b.bucket === id)
    const amountCents = inBucket.reduce((s, b) => s + b.amountCents, 0)
    return {
      id,
      label,
      amountCents,
      count: inBucket.length,
      share: totalOpenCents === 0 ? 0 : amountCents / totalOpenCents,
    }
  })
  const bucketSum = buckets.reduce((s, b) => s + b.amountCents, 0)
  const overdueCents = buckets.find((b) => b.id === 'overdue')!.amountCents
  const dueWithin7Cents = buckets.find((b) => b.id === 'due-7')!.amountCents

  // Paid bills are included: paying the same bill twice is exactly the risk.
  const groups = new Map<string, DuplicateGroup>()
  for (const bill of bills) {
    const id = `${bill.vendor.toLowerCase()}|${bill.number.toLowerCase()}|${bill.amountCents}`
    const group = groups.get(id)
    if (group) group.keys.push(bill.key)
    else
      groups.set(id, {
        vendor: bill.vendor,
        number: bill.number,
        amountCents: bill.amountCents,
        keys: [bill.key],
      })
  }
  const duplicateGroups = [...groups.values()].filter((g) => g.keys.length > 1)

  return {
    bills,
    byKey: Object.fromEntries(bills.map((b) => [b.key, b])),
    buckets,
    totalOpenCents,
    overdueCents,
    dueWithin7Cents,
    invalidCount,
    bucketsReconcile: bucketSum === totalOpenCents,
    duplicateGroups,
    duplicateKeys: new Set(duplicateGroups.flatMap((g) => g.keys)),
  }
}

export function dueText(daysUntilDue: number) {
  if (daysUntilDue < 0) {
    const n = -daysUntilDue
    return `${n} ${n === 1 ? 'day' : 'days'} past due`
  }
  if (daysUntilDue === 0) return 'Due today'
  return `Due in ${daysUntilDue} ${daysUntilDue === 1 ? 'day' : 'days'}`
}
