'use client'

import { CircleAlert, CircleCheck } from 'lucide-react'
import { MoneyInput } from '@/components/money-input'
import {
  FIELDS,
  formatMoney,
  formatSigned,
  type BsGroup,
  type Proof,
  type ProofField,
  type ProofInputs,
} from '@/lib/proof'

const GROUPS: { id: BsGroup; label: string }[] = [
  { id: 'assets', label: 'Assets' },
  { id: 'liabilities', label: 'Liabilities' },
  { id: 'equity', label: 'Equity' },
]

export function BalanceSheet({
  proof,
  inputs,
  onField,
}: {
  proof: Proof
  inputs: ProofInputs
  onField: (field: ProofField, value: string) => void
}) {
  const { rows, begin, end, beginBalances, endBalances } = proof.balanceSheet
  const balances = beginBalances && endBalances

  const totalRow = (label: string, b: number, e: number, strong = false) => (
    <tr className={`border-t-2 border-foreground ${strong ? 'bg-accent' : ''} font-semibold`}>
      <th scope="row" className="px-4 py-3 text-left">
        {label}
      </th>
      <td className="px-4 py-3 text-right font-mono tabular-nums">{formatMoney(b)}</td>
      <td className="px-4 py-3 text-right font-mono tabular-nums">{formatMoney(e)}</td>
      <td className={`px-4 py-3 text-right font-mono tabular-nums ${e - b < 0 ? 'text-destructive' : ''}`}>
        {formatSigned(e - b)}
      </td>
    </tr>
  )

  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-x-auto rounded-md border">
        <table className="w-full min-w-[42rem] border-collapse text-sm">
          <caption className="sr-only">
            Balance sheet at the beginning and end of the month. Beginning balances are editable.
          </caption>
          <thead className="bg-muted">
            <tr>
              <th scope="col" className="px-4 py-3 text-left font-medium">Account</th>
              <th scope="col" className="w-44 px-4 py-3 text-right font-medium">Beginning</th>
              <th scope="col" className="w-32 px-4 py-3 text-right font-medium">Ending</th>
              <th scope="col" className="w-32 px-4 py-3 text-right font-medium">Change</th>
            </tr>
          </thead>
          {GROUPS.map((group) => (
            <tbody key={group.id}>
              <tr className="border-t">
                <th
                  scope="colgroup"
                  colSpan={4}
                  className="bg-muted/50 px-4 py-2 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  {group.label}
                </th>
              </tr>
              {rows
                .filter((r) => r.group === group.id)
                .map((row) => {
                  const delta = row.ending - row.beginning
                  return (
                    <tr key={row.id} className="border-t">
                      <th scope="row" className="px-4 py-3 text-left align-top font-normal">
                        <span className="flex flex-col gap-0.5">
                          <span className="font-medium">{row.label}</span>
                          <span className="text-xs text-muted-foreground">{row.note}</span>
                        </span>
                      </th>
                      <td className="px-4 py-2 align-top">
                        <MoneyInput
                          id={`bs-${row.field}`}
                          label={FIELDS[row.field].label}
                          hideLabel
                          value={inputs[row.field]}
                          error={proof.errors[row.field]}
                          allowNegative={FIELDS[row.field].allowNegative}
                          onChange={(v) => onField(row.field, v)}
                        />
                      </td>
                      <td
                        className={`px-4 py-3 text-right align-top font-mono tabular-nums ${
                          row.ending < 0 ? 'text-destructive' : ''
                        }`}
                      >
                        {formatMoney(row.ending)}
                      </td>
                      <td
                        className={`px-4 py-3 text-right align-top font-mono tabular-nums ${
                          delta < 0 ? 'text-destructive' : delta === 0 ? 'text-muted-foreground' : ''
                        }`}
                      >
                        {formatSigned(delta)}
                      </td>
                    </tr>
                  )
                })}
              {group.id === 'assets' && totalRow('Total assets', begin.assets, end.assets)}
              {group.id === 'liabilities' &&
                totalRow('Total liabilities', begin.liabilities, end.liabilities)}
              {group.id === 'equity' &&
                totalRow(
                  'Total liabilities + equity',
                  begin.liabilitiesAndEquity,
                  end.liabilitiesAndEquity,
                  true,
                )}
            </tbody>
          ))}
        </table>
      </div>

      <div
        className={`flex items-start gap-3 rounded-md border p-4 ${
          balances ? 'border-primary bg-accent' : 'border-destructive bg-negative-surface'
        }`}
      >
        {balances ? (
          <CircleCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
        ) : (
          <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-destructive" />
        )}
        <div className="flex flex-col gap-1 text-sm leading-relaxed">
          <p className="font-semibold">
            {balances ? 'Balance sheet balances' : 'Balance sheet does not balance'}
          </p>
          <p>
            Beginning: {formatMoney(begin.assets)} assets{' '}
            {beginBalances ? '=' : '≠'} {formatMoney(begin.liabilitiesAndEquity)} liabilities +
            equity. Ending: {formatMoney(end.assets)} {endBalances ? '=' : '≠'}{' '}
            {formatMoney(end.liabilitiesAndEquity)}.
          </p>
          {!balances && (
            <p>
              Beginning is off by {formatSigned(begin.assets - begin.liabilitiesAndEquity)}. Every
              movement in the month is two-sided, so fix the beginning balances and the end will
              follow.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
