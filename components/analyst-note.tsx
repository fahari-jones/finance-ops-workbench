import {
  bucketLabel,
  daysLabel,
  formatCurrency,
  formatShare,
  type AgingReport,
} from '@/lib/receivables'

// One customer holding this share of open receivables is a concentration risk.
const CONCENTRATION_SHARE = 0.3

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
  const under60Overdue = buckets
    .filter((b) => b.id === '1-30' || b.id === '31-60')
    .reduce((sum, b) => sum + b.amountCents, 0)
  const share = (cents: number) => (totalOpenCents === 0 ? 0 : cents / totalOpenCents)
  const topIsLargest = top && largest && top.amountCents >= largest.amountCents

  const topCustomerCents = top
    ? open
        .filter((inv) => inv.customer === top.customer)
        .reduce((sum, inv) => sum + inv.amountCents, 0)
    : 0
  const concentrated = top && share(topCustomerCents) >= CONCENTRATION_SHARE

  // Emerging risk: a larger overdue balance that has not yet crossed 60 days.
  const emerging = top
    ? open
        .filter(
          (inv) =>
            inv.key !== top.key &&
            inv.daysPastDue > 0 &&
            inv.daysPastDue <= 60 &&
            inv.amountCents > top.amountCents,
        )
        .sort((a, b) => b.amountCents - a.amountCents || b.daysPastDue - a.daysPastDue)[0]
    : undefined

  return (
    <section
      aria-labelledby="note-heading"
      className="flex flex-col gap-3 rounded-md border-t-4 border-primary bg-muted p-6"
    >
      <h2 id="note-heading" className="text-lg font-semibold">
        Collections note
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
.
            </p>
            {concentrated && (
              <p>
                <strong>This is a severe concentration.</strong> {top.customer} alone accounts for{' '}
                {formatCurrency(topCustomerCents)}, or {formatShare(share(topCustomerCents))} of
                open receivables. If they do not pay, a large part of the cash we are counting on
                is gone. Escalate now: stop further credit and agree on a payment date this week.
              </p>
            )}
            {emerging && (
              <p>
                <strong>The bigger risk is newer.</strong> {emerging.customer} owes{' '}
                {formatCurrency(emerging.amountCents)}, {daysLabel(emerging.daysPastDue)} past due
                — larger than the oldest balance — and moves past 60 days in{' '}
                {daysLabel(61 - emerging.daysPastDue)}. In total,{' '}
                {formatCurrency(under60Overdue)} ({formatShare(share(under60Overdue))}) is 1–60
                days late. Follow up on these now, while they are still easy to collect.
              </p>
            )}
          </>
        ) : totalOpenCents > 0 ? (
          <p>
            <strong>Nothing is overdue.</strong> All {formatCurrency(totalOpenCents)} in open
            receivables is current, so there is no collection priority today.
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
