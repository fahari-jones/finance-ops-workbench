import { connection } from 'next/server'
import { ReceivablesWorkbench } from '@/components/receivables-workbench'
import { todayIsoDate } from '@/lib/receivables'

export default async function Page() {
  // Render per request so "today" (and every derived due date) is always current.
  await connection()
  const todayIso = todayIsoDate()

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
        <ReceivablesWorkbench todayIso={todayIso} />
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
