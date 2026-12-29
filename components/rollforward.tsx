'use client'

import { CashEffect } from '@/components/proof-section'
import { MoneyInput } from '@/components/money-input'
import { formatMoney, formatSigned } from '@/lib/proof'

export function Rollforward({
  id,
  beginningLabel,
  beginningValue,
  beginningError,
  onBeginningChange,
  endingLabel,
  endingCents,
  endingNote,
  increaseLabel,
  increaseCents,
  bridgeEffectCents,
  explanation,
}: {
  id: string
  beginningLabel: string
  beginningValue: string
  beginningError?: string
  onBeginningChange: (value: string) => void
  endingLabel: string
  endingCents: number
  endingNote: string
  increaseLabel: string
  increaseCents: number
  bridgeEffectCents: number
  explanation: string
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 rounded-md border p-5 sm:grid-cols-3">
        <MoneyInput
          id={`${id}-beginning`}
          label={beginningLabel}
          value={beginningValue}
          error={beginningError}
          onChange={onBeginningChange}
          hint="Editable. Balance on the first day of the month."
        />
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">{endingLabel}</span>
          <span className="flex h-10 items-center font-mono text-xl tabular-nums">
            {formatMoney(endingCents)}
          </span>
          <span className="text-xs leading-relaxed text-muted-foreground">{endingNote}</span>
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">{increaseLabel}</span>
          <span className="flex h-10 items-center font-mono text-xl font-semibold tabular-nums">
            {formatSigned(increaseCents)}
          </span>
          <span className="flex flex-wrap items-center gap-x-1.5 text-xs leading-relaxed text-muted-foreground">
            Feeds the bridge as{' '}
            <span
              className={`font-mono ${bridgeEffectCents < 0 ? 'text-destructive' : 'text-primary'}`}
            >
              {formatSigned(bridgeEffectCents)}
            </span>
            <CashEffect cents={bridgeEffectCents} />
          </span>
        </div>
      </div>
      <p className="max-w-3xl border-l-2 border-primary pl-4 text-pretty leading-relaxed">
        {explanation}
      </p>
    </div>
  )
}
