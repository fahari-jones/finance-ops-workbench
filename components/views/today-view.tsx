'use client'

import Link from 'next/link'
import { useBooks } from '@/components/books-context'
import { RotateCcw } from 'lucide-react'
import { OpeningBalances } from '@/components/opening-balances'
import { TransactionEditor } from '@/components/transaction-editor'
import { Button } from '@/components/ui/button'
import { formatMoney, formatSigned } from '@/lib/proof'

export function TodayView() {
  const state = useBooks()
  const { currentMonth } = state
  const proof = currentMonth.proof

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h2 className="text-balance text-2xl font-semibold tracking-tight">
          Today — daily transactions
        </h2>
        <p className="max-w-3xl text-pretty leading-relaxed text-muted-foreground">
          Record invoices, payments, bills, expenses, and other daily activity. Monthly reports
          and history update from these transactions, so the same event does not need to be
          entered again at month-end.
        </p>
        <p aria-live="polite" className="min-h-5 text-sm text-muted-foreground">
          {state.loaded ? state.status : 'Loading records from this browser…'}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border bg-muted/40 p-4">
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
          <strong className="text-foreground">Sample data is available.</strong> Load 14 prior
          months plus the current month to explore the reports. Every sample record is labeled.
        </p>
        <Button type="button" variant="outline" onClick={state.resetSample} disabled={!state.loaded} className="h-10 px-4">
          <RotateCcw aria-hidden="true" />
          Use sample data
        </Button>
      </div>

      <TransactionEditor
        transactions={state.books.transactions}
        monthKey={state.currentKey}
        monthLabel={currentMonth.label}
        todayIso={state.todayIso}
        invoiceOptions={state.invoiceOptions}
        billOptions={state.billOptions}
        onSave={state.saveTransaction}
        onVoidToggle={state.voidToggle}
        onDelete={state.deleteTransaction}
      />

      <div className="rounded-md border-2 border-primary p-5">
        <p className="font-mono text-xs font-medium uppercase tracking-widest text-primary">
          {currentMonth.label} so far
        </p>
        <p className="mt-2 text-pretty leading-relaxed">
          Profit {formatMoney(proof.income.net)} · operating cash flow{' '}
          {formatMoney(proof.bridge.ocf)} · cash {formatSigned(proof.bridge.change)} to{' '}
          {formatMoney(proof.bridge.endingCash)} · overdue{' '}
          {formatMoney(currentMonth.arReport.totalOverdueCents)}.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          <Link href="/month" className="font-medium text-primary underline-offset-4 hover:underline">
            See the Month analysis
          </Link>{' '}
          for the monthly summary, profit-to-cash bridge, and recommended actions.
        </p>
      </div>

      <OpeningBalances
        opening={state.books.opening}
        openingArCents={state.openingArCents}
        openingApCents={state.openingApCents}
        onChange={state.setOpening}
      />
    </div>
  )
}
