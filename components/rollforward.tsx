import { CashEffect } from '@/components/proof-section'
import { formatMoney, formatSigned } from '@/lib/proof'

/** Read-only beginning -> ending summary, both derived from transactions. */
export function Rollforward({
  beginningLabel,
  beginningCents,
  endingLabel,
  endingCents,
  endingNote,
  increaseLabel,
  increaseCents,
  bridgeEffectCents,
  explanation,
}: {
  beginningLabel: string
  beginningCents: number
  endingLabel: string
  endingCents: number
  endingNote: string
  increaseLabel: string
  increaseCents: number
  bridgeEffectCents: number
  explanation: string
}) {
  const cell = (label: string, value: string, note: React.ReactNode, strong = false) => (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      <span className={`flex h-10 items-center font-mono text-xl tabular-nums ${strong ? 'font-semibold' : ''}`}>
        {value}
      </span>
      <span className="text-xs leading-relaxed text-muted-foreground">{note}</span>
    </div>
  )

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 rounded-md border p-5 sm:grid-cols-3">
        {cell(beginningLabel, formatMoney(beginningCents), 'Carried from last month’s ending balance.')}
        {cell(endingLabel, formatMoney(endingCents), endingNote)}
        {cell(
          increaseLabel,
          formatSigned(increaseCents),
          <>
            Feeds the bridge as{' '}
            <span className={`font-mono ${bridgeEffectCents < 0 ? 'text-destructive' : 'text-primary'}`}>
              {formatSigned(bridgeEffectCents)}
            </span>{' '}
            <CashEffect cents={bridgeEffectCents} />
          </>,
          true,
        )}
      </div>
      <p className="max-w-3xl border-l-2 border-primary pl-4 text-pretty leading-relaxed">
        {explanation}
      </p>
    </div>
  )
}
