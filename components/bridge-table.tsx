import { CashEffect } from '@/components/proof-section'
import { formatSigned, type Proof } from '@/lib/proof'

/**
 * Read-only: every bridge line is derived from the transaction list.
 * There is nothing to type here, so nothing can be counted twice.
 */
export function BridgeTable({ proof }: { proof: Proof }) {
  return (
    <div className="overflow-x-auto rounded-md border">
      <table className="w-full min-w-[36rem] border-collapse text-sm">
        <caption className="sr-only">
          Profit-to-cash bridge. Positive amounts add cash; negative amounts absorb cash.
        </caption>
        <thead className="bg-muted">
          <tr>
            <th scope="col" className="px-4 py-3 text-left font-medium">Line</th>
            <th scope="col" className="w-56 px-4 py-3 text-left font-medium">Where it comes from</th>
            <th scope="col" className="w-36 px-4 py-3 text-right font-medium">Amount</th>
          </tr>
        </thead>
        <tbody>
          {proof.bridge.lines.map((line) => {
            const isSum = line.kind === 'subtotal' || line.kind === 'total'
            return (
              <tr
                key={line.id}
                className={
                  isSum
                    ? `border-t-2 border-foreground font-semibold ${line.kind === 'total' ? 'bg-accent' : ''}`
                    : 'border-t'
                }
              >
                <th scope="row" className="px-4 py-3 text-left align-top font-[inherit]">
                  <span className="flex flex-col gap-0.5">
                    <span>{line.label}</span>
                    <span className="text-xs font-normal leading-relaxed text-muted-foreground">
                      {line.meaning}
                    </span>
                  </span>
                </th>
                <td className="px-4 py-3 align-top text-muted-foreground">
                  {line.link ? (
                    <a href={line.link.href} className="underline underline-offset-4">
                      {line.link.text}
                    </a>
                  ) : (
                    'Calculated'
                  )}
                  {line.kind === 'adjustment' ? (
                    <span className="mt-0.5 block">
                      <CashEffect cents={line.cents} />
                    </span>
                  ) : null}
                </td>
                <td
                  className={`px-4 py-3 text-right align-top font-mono tabular-nums ${
                    line.cents < 0 ? 'text-destructive' : ''
                  }`}
                >
                  {formatSigned(line.cents)}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
