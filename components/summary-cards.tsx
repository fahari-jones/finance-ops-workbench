import { formatCurrency, formatShare, type AgingReport } from '@/lib/receivables'

export function SummaryCards({ report }: { report: AgingReport }) {
  const { totalOpenCents, totalOverdueCents, currentCents } = report
  const share = (cents: number) => (totalOpenCents === 0 ? 0 : cents / totalOpenCents)

  const cards = [
    {
      label: 'Total open receivables',
      value: formatCurrency(totalOpenCents),
      detail: 'All unpaid invoices. Paid invoices excluded.',
      emphasis: false,
    },
    {
      label: 'Total overdue',
      value: formatCurrency(totalOverdueCents),
      detail: `${formatShare(share(totalOverdueCents))} of open receivables are past due.`,
      emphasis: true,
    },
    {
      label: 'Current',
      value: formatCurrency(currentCents),
      detail: `${formatShare(share(currentCents))} of open receivables are due today or later.`,
      emphasis: false,
    },
  ]

  return (
    <section aria-labelledby="summary-heading" className="flex flex-col gap-4">
      <h2 id="summary-heading" className="sr-only">
        Summary
      </h2>
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {cards.map((card) => (
          <div
            key={card.label}
            className={`flex flex-col gap-2 rounded-md border p-5 ${
              card.emphasis ? 'border-primary bg-accent' : 'bg-card'
            }`}
          >
            <dt className="text-sm font-medium text-muted-foreground">{card.label}</dt>
            <dd
              className={`font-mono text-3xl font-medium tabular-nums ${
                card.emphasis ? 'text-primary' : 'text-foreground'
              }`}
            >
              {card.value}
            </dd>
            <dd className="text-sm leading-relaxed text-muted-foreground">{card.detail}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
