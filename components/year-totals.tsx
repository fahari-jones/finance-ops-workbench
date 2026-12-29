import Link from 'next/link'
import type { YearTotals } from '@/lib/engine'
import { formatMoney, formatSigned } from '@/lib/proof'

/**
 * The selected month's year, totalled: year-to-date through the selected
 * month beside the full recorded year. Profit, operating cash flow, and
 * change in cash are sums; ending cash and overdue are balances at the
 * selected month (and at the latest recorded month for the full year).
 */
export function YearTotalsCard({
  totals,
  monthLabel,
  asOfLabel,
}: {
  totals: YearTotals
  monthLabel: string
  asOfLabel: string
}) {
  const rows: { label: string; ytd: string; full: string }[] = [
    {
      label: 'Net profit',
      ytd: formatMoney(totals.netProfitCents),
      full: formatMoney(totals.fullYear.netProfitCents),
    },
    {
      label: 'Operating cash flow',
      ytd: formatMoney(totals.operatingCashFlowCents),
      full: formatMoney(totals.fullYear.operatingCashFlowCents),
    },
    {
      label: 'Change in cash',
      ytd: formatSigned(totals.changeInCashCents),
      full: formatSigned(totals.fullYear.changeInCashCents),
    },
    {
      label: 'Ending cash',
      ytd: formatMoney(totals.endingCashCents),
      full: formatMoney(totals.fullYear.endingCashCents),
    },
    {
      label: 'Overdue',
      ytd: formatMoney(totals.overdueCents),
      full: formatMoney(totals.fullYear.overdueCents),
    },
  ]
  return (
    <section aria-labelledby="year-totals-heading" className="rounded-md border p-5">
      <div className="flex flex-col gap-1">
        <h3 id="year-totals-heading" className="text-lg font-semibold tracking-tight">
          {totals.year} together — all months totalled
        </h3>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Year to date runs January through {monthLabel} ({totals.monthsThroughSelected}{' '}
          {totals.monthsThroughSelected === 1 ? 'month' : 'months'}). Ending cash and overdue are
          balances as of {asOfLabel}, not sums.
          {totals.completeThroughLatest
            ? ' The full recorded year currently ends at this month.'
            : ` The full recorded year covers ${totals.monthsRecorded} months.`}{' '}
          Month-by-month detail is on the{' '}
          <Link href="/history" className="font-medium text-primary underline-offset-4 hover:underline">
            History page
          </Link>
          .
        </p>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[30rem] text-sm">
          <thead>
            <tr className="border-b text-left">
              <th scope="col" className="py-2 pr-4 font-medium">
                {totals.year}
              </th>
              <th scope="col" className="py-2 pr-4 text-right font-medium">
                Year to date
              </th>
              <th scope="col" className="py-2 text-right font-medium">
                Full recorded year
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="border-b last:border-b-0">
                <th scope="row" className="py-2 pr-4 text-left font-medium">
                  {row.label}
                </th>
                <td className="py-2 pr-4 text-right font-mono tabular-nums">{row.ytd}</td>
                <td className="py-2 text-right font-mono tabular-nums">{row.full}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
