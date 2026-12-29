import { TriangleAlert } from 'lucide-react'
import { formatShare } from '@/lib/receivables'
import { formatMoney } from '@/lib/proof'
import type { PayablesReport } from '@/lib/payables'

export function PayablesBuckets({ report }: { report: PayablesReport }) {
  const openCount = report.buckets.reduce((s, b) => s + b.count, 0)

  return (
    <div className="flex flex-col gap-4">
      {report.duplicateGroups.length > 0 && (
        <div className="flex items-start gap-3 rounded-md border border-destructive bg-negative-surface p-4">
          <TriangleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-destructive" />
          <div className="flex flex-col gap-1 text-sm leading-relaxed">
            <p className="font-semibold">Duplicate bill warning</p>
            <ul className="flex flex-col gap-1">
              {report.duplicateGroups.map((g) => (
                <li key={g.keys.join('-')}>
                  {g.vendor} · <span className="font-mono">{g.number || '(no number)'}</span> ·{' '}
                  <span className="font-mono">{formatMoney(g.amountCents)}</span> appears{' '}
                  {g.keys.length} times. Pay it once, and remove the extra entry if it is a
                  duplicate.
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <h3 className="text-lg font-semibold">Payables due buckets</h3>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Days until due = due date minus today. A bill due today counts as due in 1–7 days.
        </p>
      </div>
      <div className="overflow-x-auto rounded-md border">
        <table className="w-full min-w-[32rem] border-collapse text-sm">
          <caption className="sr-only">Open accounts payable by due bucket</caption>
          <thead className="bg-muted">
            <tr>
              <th scope="col" className="px-4 py-3 text-left font-medium">Bucket</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Bills</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Amount</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Share of open</th>
            </tr>
          </thead>
          <tbody>
            {report.buckets.map((b) => (
              <tr key={b.id} className="border-t">
                <th scope="row" className="px-4 py-3 text-left font-normal">
                  {b.label}
                </th>
                <td className="px-4 py-3 text-right font-mono tabular-nums">{b.count}</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">
                  {formatMoney(b.amountCents)}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">
                  {formatShare(b.share)}
                </td>
              </tr>
            ))}
            <tr className="border-t-2 border-foreground font-semibold">
              <th scope="row" className="px-4 py-3 text-left">
                Total open payables
              </th>
              <td className="px-4 py-3 text-right font-mono tabular-nums">{openCount}</td>
              <td className="px-4 py-3 text-right font-mono tabular-nums">
                {formatMoney(report.totalOpenCents)}
              </td>
              <td className="px-4 py-3 text-right font-mono tabular-nums">
                {report.totalOpenCents === 0 ? '0.0%' : '100.0%'}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="font-mono text-xs text-muted-foreground">
        {report.bucketsReconcile
          ? 'Check: bucket totals reconcile to total open payables.'
          : 'Check failed: bucket totals do not match total open payables.'}
        {report.invalidCount > 0 &&
          ` ${report.invalidCount} ${report.invalidCount === 1 ? 'bill is' : 'bills are'} excluded until fixed.`}
      </p>
    </div>
  )
}
