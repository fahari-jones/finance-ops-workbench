'use client'

import { CollapsibleSection } from '@/components/collapsible-section'
import { rollupYears, type MonthResult } from '@/lib/engine'
import { formatMoney, formatSigned } from '@/lib/proof'
import { formatCurrency, formatDate } from '@/lib/receivables'

type Props = {
  history: MonthResult[]
  selectedKey: string
  onSelectMonth: (monthKey: string) => void
}

const COLUMNS: { label: string; value: (m: MonthResult) => string }[] = [
  { label: 'Net profit', value: (m) => formatMoney(m.summary.netProfitCents) },
  { label: 'Operating cash flow', value: (m) => formatMoney(m.summary.operatingCashFlowCents) },
  { label: 'Change in cash', value: (m) => formatSigned(m.summary.changeInCashCents) },
  { label: 'Ending cash', value: (m) => formatMoney(m.summary.endingCashCents) },
  { label: 'Accounts receivable', value: (m) => formatMoney(m.summary.accountsReceivableCents) },
  { label: 'Accounts payable', value: (m) => formatMoney(m.summary.accountsPayableCents) },
  { label: 'Overdue', value: (m) => formatMoney(m.summary.overdueCents) },
]

/**
 * History tables only — storage and backup controls live on Records.
 * Everything long starts collapsed; the reader opens what they want.
 * Overdue uses each month's as-of date: month-end for closed months,
 * today for the current month — the same date the Month page uses.
 */
export function HistoryPanel({ history, selectedKey, onSelectMonth }: Props) {
  const years = rollupYears(history)
  const latest = history[history.length - 1]
  const paidInvoices = latest ? latest.arReport.invoices.filter((inv) => inv.paid) : []
  const paidTotal = paidInvoices.reduce((s, inv) => s + inv.amountCents, 0)
  const first = history[0]

  return (
    <div className="flex flex-col gap-6">
      <CollapsibleSection
        id="month-over-month"
        title="Month-over-month comparison"
        summary={
          first && latest
            ? `${history.length} months, ${first.label} through ${latest.label}. Overdue is as of each month-end, and as of today for the current month. Open to compare, or pick a month to review it on the Month page.`
            : 'No months yet.'
        }
      >
        <div className="overflow-x-auto rounded-md border">
          <table className="w-full min-w-[760px] text-sm">
            <caption className="px-4 py-3 text-left font-medium">Month-over-month comparison</caption>
            <thead>
              <tr className="border-y bg-muted/50 text-left">
                <th scope="col" className="px-4 py-2 font-medium">Month</th>
                {COLUMNS.map((col) => (
                  <th key={col.label} scope="col" className="px-4 py-2 text-right font-medium">
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {history.map((month) => (
                <tr
                  key={month.monthKey}
                  className={`border-b last:border-b-0 ${
                    month.monthKey === selectedKey ? 'bg-accent font-medium' : ''
                  }`}
                >
                  <th scope="row" className="px-4 py-2 text-left font-medium">
                    <button
                      type="button"
                      className="underline-offset-4 hover:underline"
                      onClick={() => onSelectMonth(month.monthKey)}
                    >
                      {month.label}
                    </button>
                  </th>
                  {COLUMNS.map((col) => (
                    <td key={col.label} className="px-4 py-2 text-right tabular-nums">
                      {col.value(month)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        id="history-by-year"
        title="History by year"
        summary={`${years.length} ${years.length === 1 ? 'year' : 'years'} totalled. The Month page also shows its year's totals beside the selected month.`}
      >
        <div className="overflow-x-auto rounded-md border">
          <table className="w-full min-w-[640px] text-sm">
            <caption className="px-4 py-3 text-left font-medium">History by year</caption>
            <thead>
              <tr className="border-y bg-muted/50 text-left">
                <th scope="col" className="px-4 py-2 font-medium">Year</th>
                <th scope="col" className="px-4 py-2 text-right font-medium">Months</th>
                <th scope="col" className="px-4 py-2 text-right font-medium">Net profit</th>
                <th scope="col" className="px-4 py-2 text-right font-medium">Operating cash flow</th>
                <th scope="col" className="px-4 py-2 text-right font-medium">Change in cash</th>
                <th scope="col" className="px-4 py-2 text-right font-medium">Latest ending cash</th>
                <th scope="col" className="px-4 py-2 text-right font-medium">Latest overdue</th>
              </tr>
            </thead>
            <tbody>
              {years.map((year) => (
                <tr key={year.year} className="border-b last:border-b-0">
                  <th scope="row" className="px-4 py-2 text-left font-medium">{year.year}</th>
                  <td className="px-4 py-2 text-right tabular-nums">{year.months}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{formatMoney(year.netProfitCents)}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{formatMoney(year.operatingCashFlowCents)}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{formatSigned(year.changeInCashCents)}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{formatMoney(year.endingCashCents)}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{formatMoney(year.overdueCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        id="paid-history"
        title="Paid invoice history"
        summary={`${paidInvoices.length} paid invoices totalling ${formatCurrency(paidTotal)}, excluded from every open total. Open only if you want the list.`}
      >
        {paidInvoices.length === 0 ? (
          <p className="text-sm text-muted-foreground">No paid invoices yet.</p>
        ) : (
          <div className="max-h-[28rem] overflow-y-auto rounded-md border">
            <table className="w-full min-w-[32rem] border-collapse text-sm">
              <thead className="bg-muted text-left">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Customer</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Amount</th>
                  <th scope="col" className="px-4 py-3 font-medium">Due date</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {paidInvoices.map((inv) => (
                  <tr key={inv.key} className="border-t text-muted-foreground">
                    <th scope="row" className="px-4 py-3 text-left font-normal">
                      <span className="flex flex-col">
                        <span>{inv.customer}</span>
                        <span className="font-mono text-xs">{inv.number || 'No invoice #'}</span>
                      </span>
                    </th>
                    <td className="px-4 py-3 text-right font-mono tabular-nums line-through">
                      {formatCurrency(inv.amountCents)}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums">{formatDate(inv.dueDate)}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-sm border px-2 py-0.5 text-xs">Paid · excluded</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CollapsibleSection>
    </div>
  )
}
