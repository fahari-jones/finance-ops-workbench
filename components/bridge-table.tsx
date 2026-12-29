'use client'

import { CashEffect } from '@/components/proof-section'
import { MoneyInput } from '@/components/money-input'
import {
  FIELDS,
  formatMoney,
  formatSigned,
  type BridgeLine,
  type Proof,
  type ProofField,
  type ProofInputs,
} from '@/lib/proof'

export function BridgeTable({
  proof,
  inputs,
  onField,
}: {
  proof: Proof
  inputs: ProofInputs
  onField: (field: ProofField, value: string) => void
}) {
  return (
    <div className="overflow-x-auto rounded-md border">
      <table className="w-full min-w-[36rem] border-collapse text-sm">
        <caption className="sr-only">
          Profit-to-cash bridge. Positive amounts add cash; negative amounts absorb cash.
        </caption>
        <thead className="bg-muted">
          <tr>
            <th scope="col" className="px-4 py-3 text-left font-medium">Line</th>
            <th scope="col" className="w-48 px-4 py-3 text-left font-medium">Input</th>
            <th scope="col" className="w-36 px-4 py-3 text-right font-medium">Amount</th>
          </tr>
        </thead>
        <tbody>
          {proof.bridge.lines.map((line) => (
            <BridgeRow
              key={line.id}
              line={line}
              value={line.field ? inputs[line.field] : ''}
              error={line.field ? proof.errors[line.field] : undefined}
              onField={onField}
            />
          ))}
        </tbody>
      </table>
    </div>
  )
}

function BridgeRow({
  line,
  value,
  error,
  onField,
}: {
  line: BridgeLine
  value: string
  error?: string
  onField: (field: ProofField, value: string) => void
}) {
  const isSum = line.kind === 'subtotal' || line.kind === 'total'
  const rowClass = isSum
    ? `border-t-2 border-foreground font-semibold ${line.kind === 'total' ? 'bg-accent' : ''}`
    : 'border-t'
  const negative = line.cents < 0

  return (
    <tr className={rowClass}>
      <th scope="row" className="px-4 py-3 text-left align-top font-[inherit]">
        {line.label}
      </th>
      <td className="px-4 py-2 align-top">
        {line.field ? (
          <MoneyInput
            id={`bridge-${line.field}`}
            label={FIELDS[line.field].label}
            hideLabel
            value={value}
            error={error}
            allowNegative={FIELDS[line.field].allowNegative}
            onChange={(v) => onField(line.field!, v)}
          />
        ) : line.link ? (
          <a
            href={line.link.href}
            className="inline-block py-1 text-sm font-normal text-primary underline underline-offset-4 hover:no-underline"
          >
            {line.link.text}
          </a>
        ) : (
          <span className="inline-block py-1 text-xs font-normal text-muted-foreground">
            Calculated
          </span>
        )}
      </td>
      <td className="px-4 py-3 text-right align-top">
        <div className="flex flex-col items-end gap-0.5">
          <span
            className={`font-mono tabular-nums ${isSum ? 'text-base' : ''} ${
              negative ? 'text-destructive' : ''
            }`}
          >
            {line.kind === 'adjustment' || line.id === 'change'
              ? formatSigned(line.cents)
              : formatMoney(line.cents)}
          </span>
          {line.kind === 'adjustment' && <CashEffect cents={line.cents} />}
        </div>
      </td>
    </tr>
  )
}
