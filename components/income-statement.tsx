'use client'

import { MoneyInput } from '@/components/money-input'
import { FIELDS, formatMoney, type Proof, type ProofField, type ProofInputs } from '@/lib/proof'

export function IncomeStatement({
  proof,
  inputs,
  onField,
}: {
  proof: Proof
  inputs: ProofInputs
  onField: (field: ProofField, value: string) => void
}) {
  const { gross, net } = proof.income

  const inputRow = (field: ProofField, hint: string, sign?: string) => (
    <li className="flex flex-col gap-2 border-t px-4 py-4 first:border-t-0 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
      <div className="flex flex-col gap-0.5 pt-2">
        <span className="text-sm font-medium">
          {sign && (
            <span aria-hidden="true" className="mr-1 font-mono text-muted-foreground">
              {sign}
            </span>
          )}
          {FIELDS[field].label}
        </span>
        <span className="text-xs leading-relaxed text-muted-foreground">{hint}</span>
      </div>
      <div className="w-full sm:w-52">
        <MoneyInput
          id={`income-${field}`}
          label={FIELDS[field].label}
          hideLabel
          value={inputs[field]}
          error={proof.errors[field]}
          onChange={(v) => onField(field, v)}
        />
      </div>
    </li>
  )

  const calcRow = (label: string, cents: number, hint: string, total = false) => (
    <li
      className={`flex items-start justify-between gap-6 border-t-2 border-foreground px-4 py-4 ${
        total ? 'bg-accent' : ''
      }`}
    >
      <div className="flex flex-col gap-0.5">
        <span className="font-semibold">
          <span aria-hidden="true" className="mr-1 font-mono text-muted-foreground">
            =
          </span>
          {label}
        </span>
        <span className="text-xs leading-relaxed text-muted-foreground">{hint}</span>
      </div>
      <span
        className={`font-mono text-lg font-semibold tabular-nums ${cents < 0 ? 'text-destructive' : ''}`}
      >
        {formatMoney(cents)}
      </span>
    </li>
  )

  return (
    <ul className="flex flex-col rounded-md border">
      {inputRow('revenue', 'Counted when the sale is made, paid or not.')}
      {inputRow('cogs', 'What the goods that were sold cost.', '−')}
      {calcRow('Gross profit', gross, 'Revenue minus cost of goods sold.')}
      {inputRow('opex', 'Rent, wages, utilities, and other running costs.', '−')}
      {inputRow('depreciation', 'Feeds the bridge as an add-back: no cash left for it this month.', '−')}
      {calcRow(
        'Net profit',
        net,
        'Feeds the bridge as its starting line and raises equity on the balance sheet.',
        true,
      )}
    </ul>
  )
}
