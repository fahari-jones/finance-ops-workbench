'use client'

import { useBooks } from '@/components/books-context'

export function StorageNotice() {
  const { loaded, persistent } = useBooks()

  const persistentStatus = !loaded || persistent === null
    ? 'Checking whether this browser has granted persistent storage…'
    : persistent
      ? 'This browser has granted persistent storage, which helps protect these records from automatic cleanup.'
      : 'This browser has not granted persistent storage, so export a backup regularly to protect long-term records.'

  return (
    <aside
      aria-label="How records are stored"
      className="rounded-md border border-emerald-300 bg-emerald-50 p-4 text-sm leading-relaxed text-emerald-950 lg:max-w-md"
    >
      <h2 className="font-semibold">Your records stay in this browser</h2>
      <p className="mt-2">
        This is an interactive workbench: enter transactions, review the updated reports, and
        return later to the same records. Records are kept in this browser&apos;s own storage
        (IndexedDB), so they are still here when you come back—even after closing the browser or
        turning the computer off. They are not sent to Fahari, GitHub, or Vercel and do not sync
        across devices.
      </p>
      <p className="mt-2">
        Clearing this site&apos;s browser data, using a different browser, or private browsing can
        remove them, so export a backup to keep years of records safe. {persistentStatus}
      </p>
    </aside>
  )
}
