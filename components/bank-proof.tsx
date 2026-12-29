'use client'

import { CircleAlert, CircleCheck } from 'lucide-react'
import { MoneyInput } from '@/components/money-input'
import { FIELDS, formatMoney, formatSigned, type Proof } from '@/lib/proof'

export function BankProof({
  proof,
  value,
  onChange,
}: {
  proof: Proof
  value: string
  onChange: (value: string) => void
}) {
  const { statement, calculated, difference } = proof.bank
  const reconciles = difference === 0 && !proof.errors.bankEnding

  const row = (label: string, display: string, negative = false, strong = false) => (
    <div
      className={`flex items-center justify-between gap-6 px-4 py-3 ${
        strong ? 'border-t-2 border-foreground font-semibold' : 'border-t first:border-t-0'
      }`}
    >
      <dt className="text-sm">{label}</dt>
      <dd className={`font-mono tabular-nums ${negative ? 'text-destructive' : ''}`}>{display}</dd>
    </div>
  )

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <dl className="flex flex-col rounded-md border">
        {row('Beginning bank cash', formatMoney(proof.bridge.beginningCash))}
        {row('Change in cash from the bridge', formatSigned(proof.bridge.change), proof.bridge.change < 0)}
        {row('Calculated ending cash', formatMoney(calculated), calculated < 0, true)}
        <div className="flex flex-col gap-2 border-t px-4 py-3 sm:flex-row sm:items-start sm:justify-between">
          <span className="pt-2 text-sm">Bank statement ending balance</span>
          <div className="w-full sm:w-52">
            <MoneyInput
              id="bank-ending"
              label={FIELDS.bankEnding.label}
              hideLabel
              allowNegative
              value={value}
              error={proof.errors.bankEnding}
              onChange={onChange}
            />
          </div>
        </div>
        {row('Difference (bank minus books)', formatSigned(difference), difference !== 0, true)}
      </dl>

      <div
        aria-live="polite"
        className={`flex items-start gap-3 self-start rounded-md border p-5 ${
          reconciles ? 'border-primary bg-accent' : 'border-destructive bg-negative-surface'
        }`}
      >
        {reconciles ? (
          <CircleCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
        ) : (
          <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-destructive" />
        )}
        <div className="flex flex-col gap-2 leading-relaxed">
          <p className="font-semibold">
            {reconciles ? 'Cash reconciles to the bank' : 'Cash does not reconcile to the bank'}
          </p>
          <p className="text-sm">
            {reconciles
              ? `The books and the bank statement both show ${formatMoney(calculated)}. The calculated cash balance agrees with the bank statement.`
              : `The bank shows ${formatMoney(statement)}; the books show ${formatMoney(calculated)}. The difference is ${formatSigned(difference)}. This difference needs to be investigated — look for deposits in transit, uncleared checks, bank fees, or a missing entry.`}
          </p>
        </div>
      </div>
    </div>
  )
}
