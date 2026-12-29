'use client'

import { CircleAlert, Copy, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { fieldInputClass } from '@/components/money-input'
import {
  AP_BUCKETS,
  BILL_CATEGORIES,
  dueText,
  validateBill,
  type BillCategory,
  type BillDraft,
  type BillField,
  type PayablesReport,
} from '@/lib/payables'

type BillEditorProps = {
  drafts: BillDraft[]
  report: PayablesReport
  focusKey: string | null
  onChange: (key: string, patch: Partial<BillDraft>) => void
  onAdd: () => void
  onRemove: (key: string) => void
  onReset: () => void
}

const labelClass = 'text-xs font-medium text-muted-foreground md:sr-only'
const gridCols =
  'md:grid-cols-[minmax(0,1.4fr)_minmax(0,0.95fr)_minmax(0,0.85fr)_minmax(0,1.1fr)_minmax(0,1.1fr)_minmax(0,0.85fr)_2.5rem]'

export function BillEditor({
  drafts,
  report,
  focusKey,
  onChange,
  onAdd,
  onRemove,
  onReset,
}: BillEditorProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h3 className="text-lg font-semibold">Vendor bills — edit them</h3>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Paid bills stay listed but are excluded from open totals.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={onAdd} className="h-10 px-4">
            <Plus aria-hidden="true" />
            Add bill
          </Button>
          <Button type="button" variant="outline" onClick={onReset} className="h-10 px-4">
            <RotateCcw aria-hidden="true" />
            Reset bills
          </Button>
        </div>
      </div>

      <div className="rounded-md border">
        <div
          aria-hidden="true"
          className={`hidden gap-3 border-b bg-muted px-4 py-3 text-sm font-medium md:grid ${gridCols}`}
        >
          <span>Vendor</span>
          <span>Bill #</span>
          <span>Amount (USD)</span>
          <span>Due date</span>
          <span>Category</span>
          <span>Status</span>
          <span className="sr-only">Remove</span>
        </div>
        {drafts.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm leading-relaxed text-muted-foreground">
            No bills. Add one, or reset to the sample bills.
          </p>
        ) : (
          <ul className="flex flex-col">
            {drafts.map((draft, index) => (
              <BillRow
                key={draft.key}
                draft={draft}
                index={index}
                report={report}
                autoFocus={draft.key === focusKey}
                onChange={onChange}
                onRemove={onRemove}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function BillRow({
  draft,
  index,
  report,
  autoFocus,
  onChange,
  onRemove,
}: {
  draft: BillDraft
  index: number
  report: PayablesReport
  autoFocus: boolean
  onChange: BillEditorProps['onChange']
  onRemove: BillEditorProps['onRemove']
}) {
  const errors = validateBill(draft)
  const aged = report.byKey[draft.key]
  const duplicate = report.duplicateKeys.has(draft.key)
  const id = (field: string) => `${draft.key}-${field}`
  const errorId = id('errors')
  const statusId = id('status-line')
  const hasError = (field: BillField) => errors.some((e) => e.field === field)
  const rowName = draft.vendor.trim() || draft.number.trim() || `row ${index + 1}`
  const fieldProps = (field: BillField) => ({
    'aria-invalid': hasError(field) || undefined,
    'aria-describedby': hasError(field) ? errorId : undefined,
  })
  const bucketLabel = aged ? AP_BUCKETS.find((b) => b.id === aged.bucket)?.label : undefined

  return (
    <li
      className={`flex flex-col gap-2 border-t px-4 py-4 first:border-t-0 md:py-3 ${
        draft.paid ? 'bg-muted/60' : ''
      }`}
    >
      <div className={`grid grid-cols-2 gap-3 md:items-center ${gridCols}`}>
        <div className="col-span-2 flex flex-col gap-1 md:col-span-1">
          <label htmlFor={id('vendor')} className={labelClass}>
            Vendor
          </label>
          <input
            id={id('vendor')}
            type="text"
            autoComplete="off"
            autoFocus={autoFocus}
            value={draft.vendor}
            onChange={(e) => onChange(draft.key, { vendor: e.target.value })}
            className={fieldInputClass}
            {...fieldProps('vendor')}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={id('number')} className={labelClass}>
            Bill #
          </label>
          <input
            id={id('number')}
            type="text"
            autoComplete="off"
            value={draft.number}
            onChange={(e) => onChange(draft.key, { number: e.target.value })}
            className={`${fieldInputClass} font-mono`}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={id('amount')} className={labelClass}>
            Amount (USD)
          </label>
          <input
            id={id('amount')}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={draft.amount}
            onChange={(e) => onChange(draft.key, { amount: e.target.value })}
            className={`${fieldInputClass} text-right font-mono tabular-nums`}
            {...fieldProps('amount')}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={id('dueDate')} className={labelClass}>
            Due date
          </label>
          <input
            id={id('dueDate')}
            type="date"
            value={draft.dueDate}
            onChange={(e) => onChange(draft.key, { dueDate: e.target.value })}
            className={`${fieldInputClass} font-mono tabular-nums`}
            {...fieldProps('dueDate')}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={id('category')} className={labelClass}>
            Category
          </label>
          <select
            id={id('category')}
            value={draft.category}
            onChange={(e) => onChange(draft.key, { category: e.target.value as BillCategory })}
            className={fieldInputClass}
          >
            {BILL_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={id('paid')} className={labelClass}>
            Status
          </label>
          <select
            id={id('paid')}
            value={draft.paid ? 'paid' : 'unpaid'}
            onChange={(e) => onChange(draft.key, { paid: e.target.value === 'paid' })}
            className={fieldInputClass}
          >
            <option value="unpaid">Unpaid</option>
            <option value="paid">Paid</option>
          </select>
        </div>
        <div className="col-span-2 flex justify-end md:col-span-1">
          <Button
            type="button"
            variant="ghost"
            onClick={() => onRemove(draft.key)}
            aria-label={`Remove bill from ${rowName}`}
            className="h-10 gap-2 px-3 md:w-10 md:px-0"
          >
            <Trash2 aria-hidden="true" />
            <span className="md:sr-only">Remove</span>
          </Button>
        </div>
      </div>

      {aged && (
        <p id={statusId} className="font-mono text-xs text-muted-foreground">
          {draft.paid
            ? 'Paid · excluded from open payables'
            : `${dueText(aged.daysUntilDue)} · ${bucketLabel}`}
        </p>
      )}

      {duplicate && (
        <p className="flex items-start gap-2 text-sm leading-relaxed text-destructive">
          <Copy aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>
            <span className="font-medium">Possible duplicate:</span> another bill has the same
            vendor, bill number, and amount. Confirm before paying.
          </span>
        </p>
      )}

      {errors.length > 0 && (
        <div id={errorId} className="flex items-start gap-2 text-sm leading-relaxed text-destructive">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <p>
            <span className="font-medium">Excluded from totals until fixed:</span>{' '}
            {errors.map((e) => e.message).join(' ')}
          </p>
        </div>
      )}
    </li>
  )
}
