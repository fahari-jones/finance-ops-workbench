import { formatMoney, type Proof } from '@/lib/proof'

/** Read-only: derived from the month's transactions, entered once below. */
export function IncomeStatement({ proof }: { proof: Proof }) {
  const { revenue, cogs, gross, opex, depreciation, net } = proof.income

  const row = (
    label: string,
    cents: number,
    hint: string,
    opts: { sign?: string; total?: boolean } = {},
  ) => (
    <li
      className={`flex items-start justify-between gap-6 px-4 py-4 ${
        opts.total ? 'border-t-2 border-foreground bg-accent' : 'border-t first:border-t-0'
      }`}
    >
      <div className="flex flex-col gap-0.5">
        <span className={opts.total ? 'font-semibold' : 'text-sm font-medium'}>
          {opts.sign && (
            <span aria-hidden="true" className="mr-1 font-mono text-muted-foreground">
              {opts.sign}
            </span>
          )}
          {label}
        </span>
        <span className="text-xs leading-relaxed text-muted-foreground">{hint}</span>
      </div>
      <span
        className={`font-mono tabular-nums ${opts.total ? 'text-lg font-semibold' : ''} ${
          cents < 0 ? 'text-destructive' : ''
        }`}
      >
        {formatMoney(cents)}
      </span>
    </li>
  )

  return (
    <ul className="flex flex-col rounded-md border">
      {row('Revenue', revenue, 'Invoices issued plus cash sales this month. Counted once, when entered.')}
      {row('Cost of goods sold', cogs, 'Inventory used or sold this month.', { sign: '−' })}
      {row('Gross profit', gross, 'Revenue minus cost of goods sold.', { sign: '=', total: true })}
      {row(
        'Operating expenses excluding depreciation',
        opex,
        'Vendor bills (except inventory/equipment), cash expenses, prepaid used up, and accruals.',
        { sign: '−' },
      )}
      {row('Depreciation', depreciation, 'Feeds the bridge as an add-back: no cash left for it this month.', {
        sign: '−',
      })}
      {row('Net profit', net, 'Feeds the bridge as its starting line and raises equity.', {
        sign: '=',
        total: true,
      })}
    </ul>
  )
}
