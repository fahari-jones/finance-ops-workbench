'use client'

import { Download, RotateCcw, Upload } from 'lucide-react'
import { useBooks } from '@/components/books-context'
import { Button } from '@/components/ui/button'

export function RecordsView() {
  const state = useBooks()

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h2 className="text-balance text-2xl font-semibold tracking-tight">
          Records — backup and storage
        </h2>
        <p className="max-w-3xl text-pretty leading-relaxed text-muted-foreground">
          Records live in this browser on this device. Export a backup to keep years of records
          safe, and import it here to restore them.
        </p>
        {state.storageNote ? (
          <p className="text-sm font-medium">{state.storageNote}</p>
        ) : null}
        <p aria-live="polite" className="min-h-5 text-sm text-muted-foreground">
          {state.loaded ? state.status : 'Loading records from this browser…'}
        </p>
      </div>

      <section aria-labelledby="backup-heading" className="rounded-md border p-5">
        <h3 id="backup-heading" className="text-lg font-semibold tracking-tight">
          Backup, export, and import
        </h3>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          The JSON backup holds the opening balances and every transaction — it is the file that
          restores the whole set of books. The CSV is the transaction list for a spreadsheet.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button type="button" variant="outline" onClick={state.exportBackup} disabled={!state.loaded} className="h-10 px-4">
            <Download aria-hidden="true" />
            Export backup (JSON)
          </Button>
          <Button type="button" variant="outline" onClick={state.exportCsv} disabled={!state.loaded} className="h-10 px-4">
            <Download aria-hidden="true" />
            Export transactions (CSV)
          </Button>
          <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-4 text-sm font-medium hover:bg-muted">
            <Upload aria-hidden="true" className="size-4" />
            Import backup
            <input
              type="file"
              accept="application/json,.json"
              className="sr-only"
              disabled={!state.loaded}
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void state.importBackup(file)
                e.target.value = ''
              }}
            />
          </label>
        </div>
      </section>

      <details className="rounded-md border p-5">
        <summary className="cursor-pointer font-medium">How browser storage works here</summary>
        <div className="mt-3 flex max-w-3xl flex-col gap-3 text-sm leading-relaxed text-muted-foreground">
          <p>
            Records are kept in this browser&apos;s own storage (IndexedDB), so they are still
            here when you come back — even after closing the browser or turning the computer off.
            They are not sent to Fahari, GitHub, or Vercel and do not sync across devices.
          </p>
          <p>
            Clearing this site&apos;s browser data, using a different browser, or private
            browsing can remove them. Persistent storage, when the browser grants it, protects
            against automatic cleanup; when it is not granted, the exported backup is the
            long-term safety copy.
          </p>
          <p>
            There is no account or server copy yet. The backup file is how records move between
            devices today.
          </p>
        </div>
      </details>

      <section aria-labelledby="reset-heading" className="rounded-md border p-5">
        <h3 id="reset-heading" className="text-lg font-semibold tracking-tight">
          Sample books
        </h3>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          Replace the records in this browser with the labeled sample books. Export a backup
          first if these records matter.
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={state.resetSample}
          disabled={!state.loaded}
          className="mt-4 h-10 px-4"
        >
          <RotateCcw aria-hidden="true" />
          Reset sample books
        </Button>
      </section>
    </div>
  )
}
