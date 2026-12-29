import { buildConclusion, formatMoney, formatSigned, type Proof } from '@/lib/proof'

export function AnswerCards({ proof }: { proof: Proof }) {
  const { net } = proof.income
  const { ocf, change, endingCash, beginningCash } = proof.bridge

  const cards = [
    { label: 'Net profit earned', value: formatMoney(net), cents: net, detail: 'What the income statement says the month earned.' },
    { label: 'Operating cash flow', value: formatMoney(ocf), cents: ocf, detail: 'Cash the day-to-day business produced.' },
    {
      label: 'Change in cash',
      value: formatSigned(change),
      cents: change,
      detail: change < 0 ? 'Cash fell this month.' : change > 0 ? 'Cash rose this month.' : 'Cash did not move.',
      emphasis: true,
    },
    { label: 'Ending cash', value: formatMoney(endingCash), cents: endingCash, detail: `Started the month at ${formatMoney(beginningCash)}.` },
  ]


  return (
    <div className="flex flex-col gap-6">
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const negative = card.cents < 0
          return (
            <div
              key={card.label}
              className={`flex flex-col gap-2 rounded-md border p-5 ${
                card.emphasis && negative ? 'border-destructive bg-negative-surface' : 'bg-card'
              }`}
            >
              <dt className="text-sm font-medium text-muted-foreground">{card.label}</dt>
              <dd
                className={`font-mono text-3xl font-medium tabular-nums ${
                  negative ? 'text-destructive' : 'text-foreground'
                }`}
              >
                {card.value}
              </dd>
              <dd className="text-sm leading-relaxed text-muted-foreground">{card.detail}</dd>
            </div>
          )
        })}
      </dl>

      <p aria-live="polite" className="max-w-3xl text-pretty text-lg leading-relaxed">
        {buildConclusion(proof)}
      </p>

    </div>
  )
}
