'use client'

import { useRouter } from 'next/navigation'
import { useBooks } from '@/components/books-context'
import { HistoryPanel } from '@/components/history-panel'

export function HistoryView() {
  const state = useBooks()
  const router = useRouter()

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h2 className="text-balance text-2xl font-semibold tracking-tight">
          History — months and years
        </h2>
        <p className="max-w-3xl text-pretty leading-relaxed text-muted-foreground">
          Every month is calculated from the same daily transactions, and beginning balances carry
          from the month before, across years. The tables start collapsed — open the one you want.
          Picking a month opens it on the Month page, with that month&apos;s year totalled beside
          it.
        </p>
        <p aria-live="polite" className="min-h-5 text-sm text-muted-foreground">
          {state.loaded ? state.status : 'Loading records from this browser…'}
        </p>
      </div>

      <HistoryPanel
        history={state.history}
        selectedKey={state.selectedKey}
        onSelectMonth={(key) => {
          state.setSelectedKey(key)
          router.push('/month')
        }}
      />
    </div>
  )
}
