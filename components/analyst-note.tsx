import { bucketLabel, formatCurrency, formatShare, type AgingReport } from '@/lib/receivables'

export function AnalystNote({ report }: { report: AgingReport }) {
  const { totalOpenCents, totalOverdueCents, buckets } = report
  const top = report.invoices.find((inv) => !inv.paid && inv.daysPastDue > 0)
  const over60 = buckets
    .filter((b) => b.id === '61-90' || b.id === '90+')
    .reduce((sum, b) => sum + b.amountCents, 0)
  const share = (cents: number) => (totalOpenCents === 0 ? 0 : cents / totalOpenCents)

  return (
    <section
      aria-labelledby="note-heading"
      className="flex flex-col gap-3 rounded-md border-t-4 border-primary bg-muted p-6"
    >
      <h2 id="note-heading" className="text-lg font-semibold">
        Analyst note
      </h2>
      {top ? (
        <div className="flex max-w-prose flex-col gap-3 leading-relaxed">
          <p>
            <strong className="text-primary">Call {top.customer} first.</strong> Their{' '}
            {formatCurrency(top.amountCents)} invoice is {top.daysPastDue} days past due (
            {bucketLabel(top.bucket)}) and makes up {formatShare(share(top.amountCents))} of
            everything customers owe us. It is both the oldest and the largest open balance, and the
            longer a receivable ages, the less likely it is to be collected in full.
          </p>
          <p>
            Overall, {formatCurrency(totalOverdueCents)} of {formatCurrency(totalOpenCents)} in
            open receivables is late, and {formatCurrency(over60)} (
            {formatShare(share(over60))}) is more than 60 days old. The income statement already
            counted this revenue as profit — none of it is cash until it is collected.
          </p>
        </div>
      ) : (
        <p className="leading-relaxed">Nothing is overdue. No collection action needed today.</p>
      )}
    </section>
  )
}
