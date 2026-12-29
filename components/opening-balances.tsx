'use client'

import { MoneyInput } from '@/components/money-input'
import type { OpeningBalances as Opening } from '@/lib/engine'
import { formatMoney } from '@/lib/proof'

const FIELDS: { key: keyof Omit<Opening, 'asOf'>; label: string; allowNegative?: boolean }[] = [
  { key: 'cash', label: 'Opening cash', allowNegative: true },
  { key: 'inventory', label: 'Opening inventory' },
  { key: 'prepaid', label: 'Opening prepaid expenses' },
  { key: 'equipment', label: 'Opening equipment, net' },
  { key: 'accrued', label: 'Opening accrued payroll' },
  { key: 'loan', label: 'Opening loan payable' },
  { key: 'equity', label: 'Opening equity', allowNegative: true },
]

export function OpeningBalances({
  opening,
  openingArCents,
  openingApCents,
  onChange,
}: {
  opening: Opening
  openingArCents: number
  openingApCents: number
  onChange: (opening: Opening) => void
}) {
  return (
    <details className="rounded-md border p-4">
      <summary className="cursor-pointer font-medium">
        Opening balances — where the books start
      </summary>
      <div className="mt-4 flex flex-col gap-4">
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
          These are the balances on the first day of the books. After that day, nothing is typed
          into a report again: every balance carries forward from transactions. Opening accounts
          receivable ({formatMoney(openingArCents)}) and accounts payable ({formatMoney(openingApCents)})
          are not typed here — they are the sum of the opening open invoices and bills in the
          transaction list, so the list and the balance can never disagree.
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-1">
            <label htmlFor="opening-asof" className="text-sm font-medium">
              Books start
            </label>
            <input
              id="opening-asof"
              type="date"
              value={opening.asOf}
              onChange={(e) => onChange({ ...opening, asOf: e.target.value })}
              className="h-10 rounded-lg border border-border bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </div>
          {FIELDS.map((field) => (
            <MoneyInput
              key={field.key}
              id={`opening-${field.key}`}
              label={field.label}
              value={opening[field.key]}
              allowNegative={field.allowNegative}
              onChange={(v) => onChange({ ...opening, [field.key]: v })}
            />
          ))}
        </div>
      </div>
    </details>
  )
}
