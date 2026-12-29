'use client'

import { useBooks } from '@/components/books-context'

export function StorageNotice() {
  const { loaded, persistent } = useBooks()

  const persistentStatus = !loaded || persistent === null
    ? 'Checking whether this browser has granted persistent storage…'
    : persistent
      ? 'This browser has granted persistent storage, which protects these records from automatic cleanup.'
      : 'This browser has not granted persistent storage, so export a backup regularly to protect long-term records.'

  return (
    <aside
      aria-label="How records are stored"
      className="rounded-md border border-emerald-300 bg-emerald-50 p-4 text-sm leading-relaxed text-emerald-950 lg:max-w-md"
    >
      <p>
        Records are kept in this browser&apos;s own storage (IndexedDB), so they are still here
        when you come back — even after closing the browser or turning the computer off. They
        are not sent to Fahari, GitHub, or Vercel and do not sync across devices. Clearing this
        site&apos;s browser data, using a different browser, or private browsing can remove
        them, so export a backup to keep years of records safe.
      </p>
      <p className="mt-3">{persistentStatus}</p>
      <p className="mt-3">
        There is no account or server copy yet. The backup file is how records move between
        devices today.
      </p>
    </aside>
  )
}
