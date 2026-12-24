import { formatCurrency, formatShare, type AgingReport } from '@/lib/receivables'

export function BucketTable({ report }: { report: AgingReport }) {
  const { buckets, totalOpenCents, bucketsReconcile } = report
  const totalCount = buckets.reduce((sum, b) => sum + b.count, 0)
  const totalShare = buckets.reduce((sum, b) => sum + b.share, 0)

  return (
    <section aria-labelledby="buckets-heading" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 id="buckets-heading" className="text-lg font-semibold">
          Aging buckets
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Days past due = today minus due date. Current means due today or later.
        </p>
      </div>
      <div className="overflow-x-auto rounded-md border">
        <table className="w-full min-w-[28rem] border-collapse text-sm">
          <thead className="bg-muted text-left">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">
                Bucket
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Invoices
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Amount
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Share of open
              </th>
            </tr>
          </thead>
          <tbody>
            {buckets.map((b) => (
              <tr key={b.id} className="border-t">
                <th scope="row" className="px-4 py-3 text-left font-normal">
                  {b.label}
                </th>
                <td className="px-4 py-3 text-right font-mono tabular-nums">{b.count}</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">
                  {formatCurrency(b.amountCents)}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">
                  <div className="flex items-center justify-end gap-3">
                    <span
                      aria-hidden="true"
                      className="hidden h-2 w-24 overflow-hidden rounded-sm bg-muted sm:block"
                    >
                      <span
                        className="block h-full bg-primary"
                        style={{ width: `${(b.share * 100).toFixed(1)}%` }}
                      />
                    </span>
                    <span className="w-14 text-right">{formatShare(b.share)}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-foreground font-semibold">
              <th scope="row" className="px-4 py-3 text-left">
                Total open
              </th>
              <td className="px-4 py-3 text-right font-mono tabular-nums">{totalCount}</td>
              <td className="px-4 py-3 text-right font-mono tabular-nums">
                {formatCurrency(totalOpenCents)}
              </td>
              <td className="px-4 py-3 text-right font-mono tabular-nums">
                {formatShare(totalShare)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="font-mono text-xs text-muted-foreground">
        {bucketsReconcile
          ? 'Check: bucket totals reconcile to total open receivables.'
          : 'Check failed: bucket totals do not reconcile to total open receivables.'}
      </p>
    </section>
  )
}
