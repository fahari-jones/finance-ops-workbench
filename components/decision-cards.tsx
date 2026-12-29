import { daysLabel, type AgingReport } from '@/lib/receivables'
import { formatMoney, formatPercent, formatSigned, type Proof } from '@/lib/proof'
import type { PayablesReport } from '@/lib/payables'

export function DecisionCards({
  proof,
  ar,
  ap,
}: {
  proof: Proof
  ar: AgingReport
  ap: PayablesReport
}) {
  const v = proof.values
  const failing = proof.checks.filter((c) => !c.ok)
  const overdue = ar.invoices.filter((inv) => !inv.paid && inv.daysPastDue > 0)
  const over60 = overdue.filter((inv) => inv.daysPastDue > 60)
  const over30 = overdue.filter((inv) => inv.daysPastDue > 30)
  const over30Cents = over30.reduce((s, inv) => s + inv.amountCents, 0)

  const inventoryEnd = v.begInventory + v.inventoryIncrease
  const inventoryGrowth = v.begInventory === 0 ? 0 : v.inventoryIncrease / v.begInventory

  const accruedEnd = v.begAccrued + v.accruedIncrease
  const nextLoan = v.loanPayment
  const committed = ap.totalOpenCents + accruedEnd + nextLoan
  const free = proof.bridge.endingCash - committed

  const whatIfMoved = proof.whatIf.totalCash !== 0

  const cards = [
    {
      team: 'Accounting',
      question: 'Records to fix or support',
      answer:
        failing.length === 0
          ? 'Records reconcile. Keep the bank statement, open invoices, and open bills with the close file.'
          : `Fix these first: ${failing.map((c) => `${c.label.toLowerCase()} (${c.detail.replace(/\.$/, '')})`).join('; ')}.`,
    },
    {
      team: 'Sales',
      question: 'Collections and credit',
      answer:
        overdue.length === 0
          ? 'No customer is late. Keep current terms.'
          : `Start with ${overdue
              .slice(0, 3)
              .map((inv) => `${inv.customer} (${formatMoney(inv.amountCents)}, ${daysLabel(inv.daysPastDue)} late)`)
              .join(', ')}.${
              over60.length > 0
                ? ` Hold new credit for ${[...new Set(over60.map((inv) => inv.customer))].join(' and ')} until they pay — they are more than 60 days late.`
                : ' No one is past 60 days yet, so a reminder call should be enough.'
            }`,
    },
    {
      team: 'Operations',
      question: 'Inventory and payment delays',
      answer: `${
        v.inventoryIncrease > 0
          ? `Inventory grew ${formatMoney(v.inventoryIncrease)} (${formatPercent(inventoryGrowth)}) to ${formatMoney(inventoryEnd)}, while the goods actually sold cost ${formatMoney(v.cogs)}. The business bought more than it sold.`
          : v.inventoryIncrease < 0
            ? `Inventory fell ${formatMoney(-v.inventoryIncrease)} to ${formatMoney(inventoryEnd)}; stock is not building.`
            : 'Inventory did not change; purchases matched what was sold.'
      } ${
        over30.length > 0
          ? `${over30.length} ${over30.length === 1 ? 'invoice' : 'invoices'} worth ${formatMoney(over30Cents)} ${over30.length === 1 ? 'is' : 'are'} more than 30 days late — confirm there is no dispute or delivery problem behind ${over30.length === 1 ? 'it' : 'them'}.`
          : 'No invoice is more than 30 days late, so disputes are not visibly delaying payment.'
      }`,
    },
    {
      team: 'Finance',
      question: 'Cash already committed',
      answer: `Of ${formatMoney(proof.bridge.endingCash)} in the bank, ${formatMoney(committed)} is already committed: ${formatMoney(ap.totalOpenCents)} in open bills (${formatMoney(ap.overdueCents + ap.dueWithin7Cents)} overdue or due within 7 days), ${formatMoney(accruedEnd)} in accrued payroll, and an assumed ${formatMoney(nextLoan)} next loan payment. That leaves ${formatMoney(free)} available before other commitments. Equipment (${formatMoney(v.equipmentPurchase)}) and loan principal (${formatMoney(v.loanPayment)}) already left this month.`,
      negative: free < 0,
    },
    {
      team: 'Owner',
      question: 'Owner decision',
      answer: `${
        overdue.length > 0
          ? `Collecting the ${formatMoney(overdue.reduce((s, inv) => s + inv.amountCents, 0))} already overdue is the cleanest lever: it is earned, and only needs collecting.`
          : 'There is no overdue balance to collect, so the levers are purchases, deposits, and timing of spending.'
      } ${
        whatIfMoved
          ? `Your current what-if choices change ending cash by ${formatSigned(proof.whatIf.totalCash)} to ${formatMoney(proof.whatIf.endingCash)}, with net profit unchanged at ${formatMoney(proof.income.net)}.`
          : `Without action, uncommitted cash is ${formatMoney(free)} after the assumed next loan payment.`
      }`,
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {cards.map((card) => (
        <article
          key={card.team}
          className="flex flex-col gap-3 rounded-md border bg-card p-5 last:md:col-span-2"
        >
          <h3 className="font-mono text-xs font-medium uppercase tracking-widest text-primary">
            {card.team}
          </h3>
          <p className="text-pretty font-semibold leading-relaxed">{card.question}</p>
          <p
            className={`text-pretty text-sm leading-relaxed ${
              card.negative ? 'text-destructive' : 'text-muted-foreground'
            }`}
          >
            {card.answer}
          </p>
        </article>
      ))}
    </div>
  )
}
