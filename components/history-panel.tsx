'use client'

import { Download, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { rollupYears, type MonthResult } from '@/lib/engine'
import { formatMoney, formatSigned } from '@/lib/proof'

type Props = {
  history: MonthResult[]
  selectedKey: string
  loaded: boolean
  status: string
  storageNote: string
  onSelectMonth: (monthKey: string) => void
  onResetSample: () => void
  onExportBackup: () => void
  onExportCsv: () => void
  onImportBackup: (file: File) => void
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

export function HistoryPanel({
  history,
  selectedKey,
  loaded,
  status,
  storageNote,
  onSelectMonth,
  onResetSample,
  onExportBackup,
  onExportCsv,
  onImportBackup,
}: Props) {
  const years = rollupYears(history)
  return (
    <section aria-labelledby="history-heading" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="history-heading" className="text-balance text-2xl font-semibold tracking-tight">
          Monthly analysis, yearly history
        </h2>
        <p className="max-w-2xl text-pretty leading-relaxed text-muted-foreground">
          Every month below is calculated from the same daily transactions. Pick a month to review
          it; beginning balances always carry from the month before, across years.
        </p>
        <p className="max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground">
          Records are kept in this browser&apos;s own storage (IndexedDB), so they are still here
          when you come back — even after closing the browser or turning the computer off. They
          are not sent to Fahari, GitHub, or Vercel and do not sync across devices. Clearing this
          site&apos;s browser data, using a different browser, or private browsing can remove
          them, so export a backup to keep years of records safe.
        </p>
        {storageNote ? (
          <p className="max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground">
            {storageNote}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="month-picker" className="text-sm font-medium">
            Month to review
          </label>
          <select
            id="month-picker"
            value={selectedKey}
            onChange={(e) => onSelectMonth(e.target.value)}
            className="h-10 rounded-lg border border-border bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {history.map((m) => (
              <option key={m.monthKey} value={m.monthKey}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
        <Button type="button" variant="outline" onClick={onExportBackup} disabled={!loaded} className="h-10 px-4">
          <Download aria-hidden="true" />
          Export backup (JSON)
        </Button>
        <Button type="button" variant="outline" onClick={onExportCsv} disabled={!loaded} className="h-10 px-4">
          <Download aria-hidden="true" />
          Export transactions (CSV)
        </Button>
        <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-4 text-sm font-medium hover:bg-muted">
          <Upload aria-hidden="true" className="size-4" />
          Import backup
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            disabled={!loaded}
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) onImportBackup(file)
              e.target.value = ''
            }}
          />
        </label>
        <Button type="button" variant="outline" onClick={onResetSample} disabled={!loaded} className="h-10 px-4">
          Reset sample books
        </Button>
      </div>

      <p aria-live="polite" className="min-h-5 text-sm text-muted-foreground">
        {loaded ? status : 'Loading records from this browser…'}
      </p>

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
    </section>
  )
}
