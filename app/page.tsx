import { connection } from 'next/server'
import { AnalystNote } from '@/components/analyst-note'
import { BucketTable } from '@/components/bucket-table'
import { InvoiceTable } from '@/components/invoice-table'
import { SummaryCards } from '@/components/summary-cards'
import { buildAgingReport, formatDate } from '@/lib/receivables'

export default async function Page() {
  // Render per request so "today" (and every derived due date) is always current.
  await connection()
  const report = buildAgingReport()

  return (
    <div className="min-h-screen">
      <header className="border-b">
        <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-10 md:px-6 md:py-14">
          <p className="font-mono text-xs uppercase tracking-widest text-primary">
            Finance Operations Workbench · Stage 1
          </p>
          <h1 className="text-balance text-4xl font-bold tracking-tight md:text-5xl">
            {"Why Profit Isn't Cash"}
          </h1>
          <p className="max-w-2xl text-pretty text-lg leading-relaxed text-muted-foreground">
            Built for the person who has to decide, using the numbers accounting keeps honest.
          </p>
        </div>
      </header>

      <main className="mx-auto flex max-w-5xl flex-col gap-10 px-4 py-10 md:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1">
            <h2 className="text-2xl font-semibold">Accounts receivable aging</h2>
            <p className="text-sm text-muted-foreground">
              As of{' '}
              <time dateTime={report.asOf.toISOString().slice(0, 10)} className="font-mono">
                {formatDate(report.asOf)}
              </time>
            </p>
          </div>
          <p className="self-start rounded-sm border-2 border-primary px-3 py-1 font-mono text-xs font-medium uppercase tracking-widest text-primary sm:self-auto">
            Sample data
          </p>
        </div>

        <SummaryCards report={report} />
        <BucketTable report={report} />
        <InvoiceTable report={report} />
        <AnalystNote report={report} />
      </main>

      <footer className="border-t">
        <div className="mx-auto max-w-5xl px-4 py-8 md:px-6">
          <p className="text-sm leading-relaxed text-muted-foreground">
            Stage 1 of a workbench being built in versions. Stage 2: payables and the
            profit-to-cash bridge. Stage 3: what-if scenarios.
          </p>
        </div>
      </footer>
    </div>
  )
}
