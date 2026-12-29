'use client'

import { useMemo, useState } from 'react'
import { Ban, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  TXN_TYPES,
  txnPosting,
  txnTypeLabel,
  type Transaction,
  type TxnType,
} from '@/lib/engine'
import { BILL_CATEGORIES } from '@/lib/payables'
import { formatMoney } from '@/lib/proof'
import { formatDate, parseAmountCents, parseIsoDate } from '@/lib/receivables'

export type OpenRefOption = { ref: string; party: string; remainingCents: number }

type Props = {
  transactions: Transaction[]
  monthKey: string
  monthLabel: string
  todayIso: string
  invoiceOptions: OpenRefOption[]
  billOptions: OpenRefOption[]
  onSave: (txn: Transaction) => void
  onVoidToggle: (txn: Transaction) => void
  onDelete: (txn: Transaction) => void
}

const inputClass =
  'h-10 rounded-lg border border-border bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50'

const needsRef = (type: TxnType) => type === 'invoice-issued' || type === 'vendor-bill'
const needsAppliesTo = (type: TxnType) => type === 'customer-payment' || type === 'bill-payment'

export function TransactionEditor({
  transactions,
  monthKey,
  monthLabel,
  todayIso,
  invoiceOptions,
  billOptions,
  onSave,
  onVoidToggle,
  onDelete,
}: Props) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [date, setDate] = useState(todayIso)
  const [type, setType] = useState<TxnType>('invoice-issued')
  const [party, setParty] = useState('')
  const [amount, setAmount] = useState('')
  const [ref, setRef] = useState('')
  const [dueDate, setDueDate] = useState(todayIso)
  const [category, setCategory] = useState<string>('Other')
  const [appliesTo, setAppliesTo] = useState('')
  const [opening, setOpening] = useState(false)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  const sortTxns = (list: Transaction[]) =>
    [...list].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
  const monthTxns = useMemo(
    () => sortTxns(transactions.filter((t) => !t.opening && t.date.slice(0, 7) === monthKey)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [transactions, monthKey],
  )
  const openingTxns = useMemo(
    () => sortTxns(transactions.filter((t) => t.opening)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [transactions],
  )
  const options = type === 'customer-payment' ? invoiceOptions : billOptions

  const resetForm = () => {
    setEditingId(null)
    setParty('')
    setAmount('')
    setRef('')
    setAppliesTo('')
    setOpening(false)
    setNote('')
    setError('')
  }

  const startEdit = (txn: Transaction) => {
    setEditingId(txn.id)
    setDate(txn.date)
    setType(txn.type)
    setParty(txn.party)
    setAmount(txn.amount)
    setRef(txn.ref ?? '')
    setDueDate(txn.dueDate ?? txn.date)
    setCategory(txn.category ?? 'Other')
    setAppliesTo(txn.appliesTo ?? '')
    setOpening(Boolean(txn.opening))
    setNote(txn.note)
    setError('')
  }

  const submit = () => {
    if (!parseIsoDate(date)) return setError('Enter a valid date.')
    if (type !== 'note') {
      const cents = parseAmountCents(amount)
      if (cents === null || cents <= 0) return setError('Enter an amount greater than zero.')
    }
    if (needsRef(type) && ref.trim() === '')
      return setError(
        type === 'invoice-issued'
          ? 'Enter the invoice number. Payments will apply to it.'
          : 'Enter the bill number. Payments will apply to it.',
      )
    if (needsAppliesTo(type) && appliesTo.trim() === '')
      return setError(
        type === 'customer-payment'
          ? 'Choose the invoice this payment pays. Enter the invoice first if it is missing.'
          : 'Choose the bill this payment pays. Enter the bill first if it is missing.',
      )
    const existing = editingId ? transactions.find((t) => t.id === editingId) : undefined
    onSave({
      id: editingId ?? `txn-${Date.now()}`,
      date,
      type,
      party: party.trim(),
      amount: type === 'note' ? '0' : amount.trim(),
      note: note.trim(),
      sample: existing?.sample ?? false,
      voided: existing?.voided,
      opening: needsRef(type) ? opening : undefined,
      ref: needsRef(type) ? ref.trim() : undefined,
      dueDate: needsRef(type) ? dueDate : undefined,
      category: type === 'vendor-bill' ? (category as Transaction['category']) : undefined,
      appliesTo: needsAppliesTo(type) ? appliesTo.trim() : undefined,
    })
    resetForm()
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="max-w-3xl text-pretty leading-relaxed text-muted-foreground">
        Enter each event <strong className="text-foreground">once</strong>, on the day it happens.
        The income statement, open invoices, open bills, balance sheet, bridge, and analyst read
        are all calculated from this list — there is no second place to type the same invoice or
        bill at month-end, so it cannot be counted twice.
      </p>

      <form
        className="grid gap-3 rounded-md border p-4 sm:grid-cols-2 lg:grid-cols-4"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <div className="flex flex-col gap-1">
          <label htmlFor="txn-date" className="text-sm font-medium">Date</label>
          <input id="txn-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="txn-type" className="text-sm font-medium">What happened</label>
          <select id="txn-type" value={type} onChange={(e) => setType(e.target.value as TxnType)} className={inputClass}>
            {TXN_TYPES.map((t) => (
              <option key={t.id} value={t.id}>{t.label}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="txn-party" className="text-sm font-medium">Customer / vendor / who</label>
          <input id="txn-party" value={party} onChange={(e) => setParty(e.target.value)} className={inputClass} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="txn-amount" className="text-sm font-medium">Amount</label>
          <input
            id="txn-amount" inputMode="decimal" value={amount}
            onChange={(e) => setAmount(e.target.value)} disabled={type === 'note'}
            className={inputClass} placeholder="1000"
          />
        </div>

        {needsRef(type) && (
          <>
            <div className="flex flex-col gap-1">
              <label htmlFor="txn-ref" className="text-sm font-medium">
                {type === 'invoice-issued' ? 'Invoice number' : 'Bill number'}
              </label>
              <input id="txn-ref" value={ref} onChange={(e) => setRef(e.target.value)} className={inputClass} placeholder={type === 'invoice-issued' ? 'INV-1010' : 'BILL-2210'} />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="txn-due" className="text-sm font-medium">Due date</label>
              <input id="txn-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputClass} />
            </div>
          </>
        )}
        {type === 'vendor-bill' && (
          <div className="flex flex-col gap-1">
            <label htmlFor="txn-category" className="text-sm font-medium">Bill is for</label>
            <select id="txn-category" value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
              {[...BILL_CATEGORIES, 'Equipment'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        )}
        {needsAppliesTo(type) && (
          <div className="flex flex-col gap-1">
            <label htmlFor="txn-applies" className="text-sm font-medium">
              {type === 'customer-payment' ? 'Pays invoice' : 'Pays bill'}
            </label>
            <select id="txn-applies" value={appliesTo} onChange={(e) => setAppliesTo(e.target.value)} className={inputClass}>
              <option value="">Choose…</option>
              {options.map((o) => (
                <option key={o.ref} value={o.ref}>
                  {o.ref} · {o.party} · {formatMoney(o.remainingCents)} open
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="flex flex-col gap-1">
          <label htmlFor="txn-note" className="text-sm font-medium">Note</label>
          <input id="txn-note" value={note} onChange={(e) => setNote(e.target.value)} className={inputClass} />
        </div>
        {needsRef(type) && (
          <label className="flex items-center gap-2 self-end pb-2 text-sm">
            <input
              type="checkbox" checked={opening}
              onChange={(e) => setOpening(e.target.checked)} className="size-4"
            />
            Already open when the books start (opening balance only)
          </label>
        )}

        <div className="flex flex-wrap items-end gap-2">
          <Button type="submit" className="h-10 px-4">
            {editingId ? <Pencil aria-hidden="true" /> : <Plus aria-hidden="true" />}
            {editingId ? 'Save correction' : 'Add transaction'}
          </Button>
          {editingId && (
            <Button type="button" variant="outline" onClick={resetForm} className="h-10 px-4">
              Cancel edit
            </Button>
          )}
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground sm:col-span-2 lg:col-span-4">
          <span className="font-medium text-foreground">Posting rule:</span> {txnPosting(type)}
        </p>
        {error && (
          <p role="alert" className="text-sm font-medium text-destructive sm:col-span-2 lg:col-span-4">
            {error}
          </p>
        )}
      </form>

      <div className="flex flex-col gap-2">
        <h3 className="text-lg font-semibold">
          {monthLabel} transactions
          <span className="ml-2 text-sm font-normal text-muted-foreground">
            (sample records labeled; opening items are collapsed below)
          </span>
        </h3>
        {monthTxns.length === 0 ? (
          <p className="text-sm text-muted-foreground">No transactions in {monthLabel} yet.</p>
        ) : (
          <ul className="flex max-h-[32rem] flex-col divide-y divide-border overflow-y-auto rounded-md border">
            {monthTxns.map((txn) => (
              <li
                key={txn.id}
                className={`flex flex-col gap-2 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between ${
                  txn.voided ? 'opacity-50' : ''
                }`}
              >
                <span className={txn.voided ? 'line-through' : ''}>
                  <span className="font-medium">
                    {formatDate(parseIsoDate(txn.date) ?? new Date())}
                  </span>{' '}
                  · {txnTypeLabel(txn.type)}
                  {txn.party ? ` · ${txn.party}` : ''}
                  {txn.type !== 'note'
                    ? ` · ${formatMoney(parseAmountCents(txn.amount) ?? 0)}`
                    : ''}
                  {txn.ref ? ` · ${txn.ref}` : ''}
                  {txn.appliesTo ? ` · pays ${txn.appliesTo}` : ''}
                  {txn.note ? ` · ${txn.note}` : ''}
                  {txn.opening ? (
                    <span className="ml-2 font-mono text-xs uppercase tracking-widest text-primary">Opening</span>
                  ) : null}
                  {txn.sample ? (
                    <span className="ml-2 font-mono text-xs uppercase tracking-widest text-primary">Sample</span>
                  ) : null}
                  {txn.voided ? (
                    <span className="ml-2 font-mono text-xs uppercase tracking-widest text-destructive">Void</span>
                  ) : null}
                </span>
                <span className="flex shrink-0 gap-1">
                  <Button type="button" variant="ghost" size="sm" onClick={() => startEdit(txn)} aria-label={`Edit ${txnTypeLabel(txn.type)} on ${txn.date}`}>
                    <Pencil aria-hidden="true" /> Edit
                  </Button>
                  <Button type="button" variant="ghost" size="sm" onClick={() => onVoidToggle(txn)} aria-label={`${txn.voided ? 'Unvoid' : 'Void'} ${txnTypeLabel(txn.type)} on ${txn.date}`}>
                    {txn.voided ? <RotateCcw aria-hidden="true" /> : <Ban aria-hidden="true" />}
                    {txn.voided ? 'Unvoid' : 'Void'}
                  </Button>
                  <Button type="button" variant="ghost" size="sm" onClick={() => onDelete(txn)} aria-label={`Delete ${txnTypeLabel(txn.type)} on ${txn.date}`}>
                    <Trash2 aria-hidden="true" />
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        )}

        {openingTxns.length > 0 && (
          <details className="rounded-md border p-4">
            <summary className="cursor-pointer text-sm font-medium">
              Opening open items ({openingTxns.length}) — already open when the books started.
              Open only to review or correct them.
            </summary>
            <ul className="mt-3 flex max-h-80 flex-col divide-y divide-border overflow-y-auto text-sm">
              {openingTxns.map((txn) => (
                <li
                  key={txn.id}
                  className={`flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between ${
                    txn.voided ? 'opacity-50' : ''
                  }`}
                >
                  <span className={txn.voided ? 'line-through' : ''}>
                    <span className="font-medium">
                      {formatDate(parseIsoDate(txn.date) ?? new Date())}
                    </span>{' '}
                    · {txnTypeLabel(txn.type)}
                    {txn.party ? ` · ${txn.party}` : ''}
                    {txn.type !== 'note'
                      ? ` · ${formatMoney(parseAmountCents(txn.amount) ?? 0)}`
                      : ''}
                    {txn.ref ? ` · ${txn.ref}` : ''}
                    <span className="ml-2 font-mono text-xs uppercase tracking-widest text-primary">Opening</span>
                    {txn.sample ? (
                      <span className="ml-2 font-mono text-xs uppercase tracking-widest text-primary">Sample</span>
                    ) : null}
                  </span>
                  <span className="flex shrink-0 gap-1">
                    <Button type="button" variant="ghost" size="sm" onClick={() => startEdit(txn)} aria-label={`Edit opening ${txnTypeLabel(txn.type)}`}>
                      <Pencil aria-hidden="true" /> Edit
                    </Button>
                    <Button type="button" variant="ghost" size="sm" onClick={() => onVoidToggle(txn)} aria-label={`${txn.voided ? 'Unvoid' : 'Void'} opening ${txnTypeLabel(txn.type)}`}>
                      {txn.voided ? <RotateCcw aria-hidden="true" /> : <Ban aria-hidden="true" />}
                      {txn.voided ? 'Unvoid' : 'Void'}
                    </Button>
                    <Button type="button" variant="ghost" size="sm" onClick={() => onDelete(txn)} aria-label={`Delete opening ${txnTypeLabel(txn.type)}`}>
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </span>
                </li>
              ))}
            </ul>
          </details>
        )}
        <p className="text-sm leading-relaxed text-muted-foreground">
          Corrections: edit a transaction and every month it touches recalculates. Void keeps the
          record visible but posts nothing — use it when an entry should not have happened.
          Delete removes it entirely.
        </p>
      </div>
    </div>
  )
}
