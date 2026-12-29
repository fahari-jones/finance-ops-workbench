'use client'

import { MoneyInput } from '@/components/money-input'
import { FIELDS, formatMoney, formatSigned, type Proof, type ProofField, type ProofInputs } from '@/lib/proof'

export function WhatIf({
  proof,
  inputs,
  onField,
}: {
  proof: Proof
  inputs: ProofInputs
  onField: (field: ProofField, value: string) => void
}) {
  const { levers, totalCash, endingCash } = proof.whatIf
  const baseline = proof.bridge.endingCash

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {levers.map((lever) => (
          <div key={lever.id} className="flex flex-col gap-2 rounded-md border p-4">
            <MoneyInput
              id={`whatif-${lever.field}`}
              label={FIELDS[lever.field].label}
              value={inputs[lever.field]}
              error={proof.errors[lever.field] ?? lever.error ?? undefined}
              onChange={(v) => onField(lever.field, v)}
            />
            <p className="text-xs leading-relaxed text-muted-foreground">
              <span className="font-medium text-foreground">Assumption:</span> {lever.assumption}
            </p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-md border">
        <table className="w-full min-w-[32rem] border-collapse text-sm">
          <caption className="sr-only">Effect of each what-if choice on ending cash and net profit</caption>
          <thead className="bg-muted">
            <tr>
              <th scope="col" className="px-4 py-3 text-left font-medium">Choice</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Ending cash effect</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Net profit effect</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t">
              <th scope="row" className="px-4 py-3 text-left font-normal">
                Ending cash per the books
              </th>
              <td className="px-4 py-3 text-right font-mono tabular-nums">{formatMoney(baseline)}</td>
              <td className="px-4 py-3 text-right font-mono tabular-nums">
                {formatMoney(proof.income.net)}
              </td>
            </tr>
            {levers.map((lever) => (
              <tr key={lever.id} className="border-t">
                <th scope="row" className="px-4 py-3 text-left font-normal">
                  {lever.label}
                </th>
                <td
                  className={`px-4 py-3 text-right font-mono tabular-nums ${
                    lever.cashCents > 0 ? 'text-primary' : 'text-muted-foreground'
                  }`}
                >
                  {formatSigned(lever.cashCents)}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-muted-foreground">
                  {formatSigned(0)}
                </td>
              </tr>
            ))}
            <tr className="border-t-2 border-foreground bg-accent font-semibold">
              <th scope="row" className="px-4 py-3 text-left">
                With these choices
              </th>
              <td className={`px-4 py-3 text-right font-mono tabular-nums ${endingCash < 0 ? 'text-destructive' : ''}`}>
                {formatMoney(endingCash)}
              </td>
              <td className="px-4 py-3 text-right font-mono tabular-nums">
                {formatMoney(proof.income.net)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p aria-live="polite" className="max-w-3xl text-pretty leading-relaxed">
        {totalCash === 0
          ? 'Enter an amount to compare ending cash. Net profit does not change.'
          : `Ending cash moves from ${formatMoney(baseline)} to ${formatMoney(endingCash)}. Net profit stays ${formatMoney(proof.income.net)}.`}
      </p>
    </div>
  )
}
