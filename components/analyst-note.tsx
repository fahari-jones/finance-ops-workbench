import {
  bucketLabel,
  daysLabel,
  formatCurrency,
  formatShare,
  type AgingReport,
} from '@/lib/receivables'

export function AnalystNote({ report }: { report: AgingReport }) {
  const { totalOpenCents, totalOverdueCents, buckets, invalidCount } = report
  const open = report.invoices.filter((inv) => !inv.paid)
  const top = open.find((inv) => inv.daysPastDue > 0)
  const largest = open.reduce<(typeof open)[number] | undefined>(
    (max, inv) => (!max || inv.amountCents > max.amountCents ? inv : max),
    undefined,
  )
  const over60 = buckets
    .filter((b) => b.id === '61-90' || b.id === '90+')
    .reduce((sum, b) => sum + b.amountCents, 0)
  const share = (cents: number) => (totalOpenCents === 0 ? 0 : cents / totalOpenCents)
  const topIsLargest = top && largest && top.amountCents >= largest.amountCents

  return (
    <section
      aria-labelledby="note-heading"
      className="flex flex-col gap-3 rounded-md border-t-4 border-primary bg-muted p-6"
    >
      <h2 id="note-heading" className="text-lg font-semibold">
        Analyst note
      </h2>
      <div className="flex max-w-prose flex-col gap-3 leading-relaxed">
        {top ? (
          <>
            <p>
              <strong className="text-primary">Call {top.customer} first.</strong> Their{' '}
              {formatCurrency(top.amountCents)} invoice is {daysLabel(top.daysPastDue)} past due (
              {bucketLabel(top.bucket)}) and makes up {formatShare(share(top.amountCents))} of
              everything customers owe us.{' '}
              {topIsLargest
                ? 'It is both the oldest and the largest open balance'
                : `It is the oldest open balance, though not the largest — ${largest?.customer} owes ${formatCurrency(largest?.amountCents ?? 0)}`}
              , and the longer a receivable ages, the less likely it is to be collected in full.
            </p>
            <p>
              Overall, {formatCurrency(totalOverdueCents)} of {formatCurrency(totalOpenCents)} in
              open receivables is late, and{' '}
              {over60 > 0
                ? `${formatCurrency(over60)} (${formatShare(share(over60))}) is more than 60 days old`
                : 'none of it is more than 60 days old'}
              . The income statement already counted this revenue as profit — none of it is cash
              until it is collected.
            </p>
          </>
        ) : totalOpenCents > 0 ? (
          <p>
            <strong>Nothing is overdue.</strong> All {formatCurrency(totalOpenCents)} in open
            receivables is current, so there is no collection priority today. It is still profit,
            not cash, until customers pay.
          </p>
        ) : (
          <p>
            <strong>No open receivables.</strong> There is nothing to collect and no collection
            priority.
          </p>
        )}
        {invalidCount > 0 && (
          <p className="text-sm text-muted-foreground">
            {invalidCount === 1 ? '1 invoice has' : `${invalidCount} invoices have`} errors and{' '}
            {invalidCount === 1 ? 'is' : 'are'} left out of these figures until fixed.
          </p>
        )}
      </div>
    </section>
  )
}
