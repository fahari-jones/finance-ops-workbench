import { connection } from 'next/server'
import { ProofWorkbench } from '@/components/proof-workbench'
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
            Finance Operations Workbench
          </p>
          <h1 className="text-balance text-4xl font-bold tracking-tight md:text-5xl">
            {"Why Profit Isn't Cash"}
          </h1>
          <p className="max-w-2xl text-pretty text-lg leading-relaxed text-muted-foreground">
            Built for the person who has to decide, using the numbers accounting keeps honest.
          </p>
        </div>
      </header>

      <main className="mx-auto flex max-w-5xl flex-col gap-12 px-4 py-10 md:px-6">
        <ProofWorkbench todayIso={todayIso} />
      </main>

      <footer className="border-t">
        <div className="mx-auto max-w-5xl px-4 py-8 md:px-6">
          <p className="text-sm leading-relaxed text-muted-foreground">
            {
              "Sample records are labeled. Enter each event once; every report is calculated from the transaction list. Records stay only in this browser on this device and do not sync; export a backup to keep them. Built to prove why profit isn't cash."
            }
          </p>
        </div>
      </footer>
    </div>
  )
}
