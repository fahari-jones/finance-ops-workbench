import { formatMoney, formatSigned, type Proof } from '@/lib/proof'

export function ProofNote({ proof }: { proof: Proof }) {
  const { net } = proof.income
  const { change, endingCash } = proof.bridge
  const drains = proof.bridge.lines
    .filter((line) => line.kind === 'adjustment' && line.cents < 0)
    .sort((a, b) => Math.abs(b.cents) - Math.abs(a.cents))
  const topDrain = drains[0]
  const apEnd = proof.ap.ending
  const accruedEnd = proof.balanceSheet.rows.find((row) => row.id === 'accrued')?.ending ?? 0
  const uncommitted = endingCash - apEnd - accruedEnd
  const nextLoan = proof.values.loanPayment
  const afterNextLoan = uncommitted - nextLoan

  return (
    <section
      aria-labelledby="proof-note-heading"
      className="flex flex-col gap-3 rounded-md border-t-4 border-primary bg-muted p-6"
    >
      <h3 id="proof-note-heading" className="text-lg font-semibold">
        Analyst review
      </h3>
      <div className="flex max-w-prose flex-col gap-3 leading-relaxed">
        <p>
          Profit was <strong>{formatMoney(net)}</strong>; cash changed by{' '}
          <strong className={change < 0 ? 'text-destructive' : ''}>{formatSigned(change)}</strong>.
          {topDrain && (
            <>
              {' '}
              Start with <strong>{topDrain.reason?.toLowerCase()}</strong>, the largest cash drain
              at {formatSigned(topDrain.cents)}.
            </>
          )}
        </p>
        <p>
          Of the {formatMoney(endingCash)} in the bank, {formatMoney(apEnd)} is owed on open bills
          and {formatMoney(accruedEnd)} is accrued payroll, leaving{' '}
          <strong className={uncommitted < 0 ? 'text-destructive' : ''}>
            {formatMoney(uncommitted)}
          </strong>{' '}
          uncommitted before the assumed {formatMoney(nextLoan)} next loan payment, and{' '}
          <strong className={afterNextLoan < 0 ? 'text-destructive' : ''}>
            {formatMoney(afterNextLoan)}
          </strong>{' '}
          after that payment.
        </p>
      </div>
    </section>
  )
}
