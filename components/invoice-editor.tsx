'use client'

import { CircleAlert, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { validateDraft, type DraftField, type InvoiceDraft } from '@/lib/receivables'

type InvoiceEditorProps = {
  drafts: InvoiceDraft[]
  focusKey: string | null
  onChange: (key: string, patch: Partial<InvoiceDraft>) => void
  onAdd: () => void
  onRemove: (key: string) => void
  onReset: () => void
}

const inputClass =
  'h-10 w-full min-w-0 rounded-sm border border-input bg-background px-3 text-base text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 aria-invalid:border-foreground aria-invalid:border-dashed md:text-sm'

const labelClass = 'text-xs font-medium text-muted-foreground md:sr-only'

export function InvoiceEditor({
  drafts,
  focusKey,
  onChange,
  onAdd,
  onRemove,
  onReset,
}: InvoiceEditorProps) {
  return (
    <section aria-labelledby="editor-heading" className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h2 id="editor-heading" className="text-lg font-semibold">
            Sample data — edit it
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Your edits stay in this browser. Nothing is saved or sent anywhere.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={onAdd} className="h-10 px-4">
            <Plus aria-hidden="true" />
            Add invoice
          </Button>
          <Button type="button" variant="outline" onClick={onReset} className="h-10 px-4">
            <RotateCcw aria-hidden="true" />
            Reset sample data
          </Button>
        </div>
      </div>

      <div className="rounded-md border">
        <div
          aria-hidden="true"
          className="hidden grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,0.9fr)_2.5rem] gap-3 border-b bg-muted px-4 py-3 text-sm font-medium md:grid"
        >
          <span>Customer</span>
          <span>Invoice #</span>
          <span>Amount (USD)</span>
          <span>Due date</span>
          <span>Status</span>
          <span className="sr-only">Remove</span>
        </div>

        {drafts.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm leading-relaxed text-muted-foreground">
            No invoices. Add one, or reset to the sample data.
          </p>
        ) : (
          <ul className="flex flex-col">
            {drafts.map((draft, index) => (
              <EditorRow
                key={draft.key}
                draft={draft}
                index={index}
                autoFocus={draft.key === focusKey}
                onChange={onChange}
                onRemove={onRemove}
              />
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

function EditorRow({
  draft,
  index,
  autoFocus,
  onChange,
  onRemove,
}: {
  draft: InvoiceDraft
  index: number
  autoFocus: boolean
  onChange: InvoiceEditorProps['onChange']
  onRemove: InvoiceEditorProps['onRemove']
}) {
  const errors = validateDraft(draft)
  const id = (field: string) => `${draft.key}-${field}`
  const errorId = id('errors')
  const hasError = (field: DraftField) => errors.some((e) => e.field === field)
  const rowName = draft.customer.trim() || draft.number.trim() || `row ${index + 1}`

  const fieldProps = (field: DraftField) => ({
    'aria-invalid': hasError(field) || undefined,
    'aria-describedby': hasError(field) ? errorId : undefined,
  })

  return (
    <li
      className={`flex flex-col gap-2 border-t px-4 py-4 first:border-t-0 md:py-3 ${
        draft.paid ? 'bg-muted/60' : ''
      }`}
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,0.9fr)_2.5rem] md:items-center">
        <div className="col-span-2 flex flex-col gap-1 md:col-span-1">
          <label htmlFor={id('customer')} className={labelClass}>
            Customer
          </label>
          <input
            id={id('customer')}
            type="text"
            autoComplete="off"
            autoFocus={autoFocus}
            value={draft.customer}
            onChange={(e) => onChange(draft.key, { customer: e.target.value })}
            className={inputClass}
            {...fieldProps('customer')}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor={id('number')} className={labelClass}>
            Invoice #
          </label>
          <input
            id={id('number')}
            type="text"
            autoComplete="off"
            value={draft.number}
            onChange={(e) => onChange(draft.key, { number: e.target.value })}
            className={`${inputClass} font-mono`}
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
            className={`${inputClass} text-right font-mono tabular-nums`}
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
            className={`${inputClass} font-mono tabular-nums`}
            {...fieldProps('dueDate')}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor={id('status')} className={labelClass}>
            Status
          </label>
          <select
            id={id('status')}
            value={draft.paid ? 'paid' : 'unpaid'}
            onChange={(e) => onChange(draft.key, { paid: e.target.value === 'paid' })}
            className={inputClass}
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
            aria-label={`Remove invoice for ${rowName}`}
            className="h-10 gap-2 px-3 md:w-10 md:px-0"
          >
            <Trash2 aria-hidden="true" />
            <span className="md:sr-only">Remove</span>
          </Button>
        </div>
      </div>

      {errors.length > 0 && (
        <div id={errorId} className="flex items-start gap-2 text-sm leading-relaxed text-foreground">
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
