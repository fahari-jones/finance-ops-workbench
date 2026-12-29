import { bucketLabel, formatCurrency, formatDate, type AgingReport } from '@/lib/receivables'

export function InvoiceTable({ report }: { report: AgingReport }) {
  let rank = 0
  const openInvoices = report.invoices.filter((inv) => !inv.paid)
  const paidInvoices = report.invoices.filter((inv) => inv.paid)
  const paidTotal = paidInvoices.reduce((sum, inv) => sum + inv.amountCents, 0)

  return (
    <section aria-labelledby="invoices-heading" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 id="invoices-heading" className="text-lg font-semibold">
          Invoices by collection priority
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Oldest overdue first; larger balances break ties. Paid invoices are collapsed below and
          excluded from every total.
        </p>
      </div>
      <div className="overflow-x-auto rounded-md border">
        <table className="w-full min-w-[40rem] border-collapse text-sm">
          <thead className="bg-muted text-left">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">
                <span className="sr-only">Priority</span>
                <span aria-hidden="true">#</span>
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Customer
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Amount
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Due date
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Days past due
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Bucket
              </th>
            </tr>
          </thead>
          <tbody>
            {openInvoices.length === 0 && (
              <tr className="border-t">
                <td colSpan={6} className="px-4 py-6 text-center text-muted-foreground">
                  No valid invoices to rank.
                </td>
              </tr>
            )}
            {openInvoices.map((inv) => {
              if (!inv.paid) rank += 1
              const isTop = !inv.paid && rank === 1 && inv.daysPastDue > 0
              return (
                <tr
                  key={inv.key}
                  className={`border-t ${inv.paid ? 'text-muted-foreground' : ''} ${
                    isTop ? 'bg-accent' : ''
                  }`}
                >
                  <td className="px-4 py-3 font-mono tabular-nums">{inv.paid ? '—' : rank}</td>
                  <th scope="row" className="px-4 py-3 text-left font-normal">
                    <div className="flex flex-col">
                      <span className={isTop ? 'font-semibold text-primary' : ''}>
                        {inv.customer}
                      </span>
                      <span className="font-mono text-xs text-muted-foreground">
                        {inv.number || 'No invoice #'}
                      </span>
                    </div>
                  </th>
                  <td
                    className={`px-4 py-3 text-right font-mono tabular-nums ${
                      inv.paid ? 'line-through' : ''
                    }`}
                  >
                    {formatCurrency(inv.amountCents)}
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums">
                    <time dateTime={inv.dueDate.toISOString().slice(0, 10)}>
                      {formatDate(inv.dueDate)}
                    </time>
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {inv.paid ? '—' : Math.max(inv.daysPastDue, 0)}
                  </td>
                  <td className="px-4 py-3">
                    {inv.paid ? (
                      <span className="rounded-sm border px-2 py-0.5 text-xs">Paid · excluded</span>
                    ) : (
                      bucketLabel(inv.bucket)
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {paidInvoices.length > 0 && (
        <details className="rounded-md border p-4">
          <summary className="cursor-pointer text-sm font-medium">
            Paid invoices ({paidInvoices.length}, {formatCurrency(paidTotal)}) — excluded from
            every total. Open only if you want the list.
          </summary>
          <ul className="mt-3 flex max-h-80 flex-col divide-y divide-border overflow-y-auto text-sm text-muted-foreground">
            {paidInvoices.map((inv) => (
              <li key={inv.key} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>
                  {inv.customer} · <span className="font-mono text-xs">{inv.number || 'No invoice #'}</span>
                </span>
                <span className="font-mono tabular-nums line-through">
                  {formatCurrency(inv.amountCents)}
                </span>
                <span className="font-mono tabular-nums">{formatDate(inv.dueDate)}</span>
                <span className="rounded-sm border px-2 py-0.5 text-xs">Paid · excluded</span>
              </li>
            ))}
          </ul>
        </details>
      )}
      {report.invalidCount > 0 && (
        <p className="text-sm leading-relaxed text-muted-foreground">
          {report.invalidCount === 1
            ? '1 invoice with errors is not ranked until it is fixed.'
            : `${report.invalidCount} invoices with errors are not ranked until they are fixed.`}
        </p>
      )}
    </section>
  )
}
