'use client'

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { OpenRefOption } from '@/components/transaction-editor'
import { loadBooks, requestPersistentStorage, storeBooks } from '@/lib/browser-store'
import {
  computeHistory,
  computeMonth,
  emptyWhatIf,
  historyThroughKey,
  isBooks,
  monthKeyOf,
  transactionsToCsv,
  type Books,
  type MonthResult,
  type Transaction,
  type WhatIfInputs,
} from '@/lib/engine'
import { sampleProofInputs, type ProofField } from '@/lib/proof'
import { parseAmountCents } from '@/lib/receivables'
import { seedBooks } from '@/lib/seed'

export type BooksState = {
  todayIso: string
  currentKey: string
  books: Books
  loaded: boolean
  status: string
  storageNote: string
  persistent: boolean | null
  selectedKey: string
  setSelectedKey: (key: string) => void
  history: MonthResult[]
  month: MonthResult
  currentMonth: MonthResult
  invoiceOptions: OpenRefOption[]
  billOptions: OpenRefOption[]
  openingArCents: number
  openingApCents: number
  whatIfInputs: ReturnType<typeof sampleProofInputs>
  setWhatIfField: (field: ProofField, value: string) => void
  saveTransaction: (txn: Transaction) => void
  voidToggle: (txn: Transaction) => void
  deleteTransaction: (txn: Transaction) => void
  resetSample: () => void
  exportBackup: () => void
  exportCsv: () => void
  importBackup: (file: File) => Promise<void>
  setBankBalance: (monthKey: string, value: string) => void
  setOpening: (opening: Books['opening']) => void
}

const BooksContext = createContext<BooksState | null>(null)

export function useBooks(): BooksState {
  const state = useContext(BooksContext)
  if (!state) throw new Error('useBooks must be used inside BooksProvider')
  return state
}

/**
 * One shared set of books for every page. Today, Month, History, and Records
 * are separate routes over this single provider, so an entry made on Today is
 * already in the Month analysis and the History tables — same IndexedDB
 * records, same one-entry engine, no second copy of the data.
 */
export function BooksProvider({ todayIso, children }: { todayIso: string; children: ReactNode }) {
  const currentKey = monthKeyOf(todayIso)
  const [books, setBooks] = useState<Books>(() => seedBooks(todayIso))
  const [loaded, setLoaded] = useState(false)
  const [selectedKey, setSelectedKey] = useState(currentKey)
  const [whatIf, setWhatIf] = useState<WhatIfInputs>(emptyWhatIf)
  const [status, setStatus] = useState('')
  const [persistent, setPersistent] = useState<boolean | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const storage = await requestPersistentStorage()
      if (!cancelled) setPersistent(storage.persistent)
      try {
        const stored = await loadBooks()
        if (cancelled) return
        if (stored) {
          setBooks(stored)
          setStatus('Your records were restored from this browser.')
        } else {
          const sample = seedBooks(todayIso)
          setBooks(sample)
          await storeBooks(sample)
          if (!cancelled)
            setStatus(
              'Sample books loaded: 14 prior months plus the current month, every record labeled sample. Enter a transaction once and every report updates.',
            )
        }
      } catch {
        if (!cancelled) setStatus('Browser storage could not be read, so sample books are shown.')
      }
      if (!cancelled) setLoaded(true)
    })()
    return () => {
      cancelled = true
    }
  }, [todayIso])

  const storageNote =
    persistent === null
      ? ''
      : persistent
        ? 'Persistent storage granted — this browser protects these records from automatic cleanup.'
        : 'Persistent storage not granted — export a backup regularly (Records page).'

  const persist = (next: Books, message: string) => {
    setBooks(next)
    setStatus(message)
    storeBooks(next).catch(() =>
      setStatus('This browser would not store the records. Nothing was sent anywhere.'),
    )
  }

  // History ends at the current month (or the latest month that actually has
  // entries). No empty future month is presented as history.
  const throughKey = useMemo(
    () => historyThroughKey(books, currentKey),
    [books, currentKey],
  )
  const history = useMemo(
    () => computeHistory(books, throughKey, todayIso),
    [books, throughKey, todayIso],
  )
  const month = useMemo(
    () => computeMonth(books, selectedKey, whatIf, todayIso),
    [books, selectedKey, whatIf, todayIso],
  )
  const currentMonth = useMemo(
    () => computeMonth(books, currentKey, emptyWhatIf(), todayIso),
    [books, currentKey, todayIso],
  )

  const openOptions = (kind: 'invoice-issued' | 'vendor-bill', payment: string): OpenRefOption[] => {
    const items = new Map<string, OpenRefOption>()
    for (const txn of books.transactions) {
      if (txn.voided) continue
      if (txn.type === kind && txn.ref) {
        const existing = items.get(txn.ref)
        if (existing) existing.remainingCents += parseAmountCents(txn.amount) ?? 0
        else
          items.set(txn.ref, {
            ref: txn.ref,
            party: txn.party,
            remainingCents: parseAmountCents(txn.amount) ?? 0,
          })
      }
    }
    for (const txn of books.transactions) {
      if (txn.voided || txn.type !== payment || !txn.appliesTo) continue
      const target = items.get(txn.appliesTo)
      if (target) target.remainingCents -= parseAmountCents(txn.amount) ?? 0
    }
    return [...items.values()]
      .filter((o) => o.remainingCents > 0)
      .sort((a, b) => a.ref.localeCompare(b.ref))
  }
  const invoiceOptions = useMemo(
    () => openOptions('invoice-issued', 'customer-payment'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [books.transactions],
  )
  const billOptions = useMemo(
    () => openOptions('vendor-bill', 'bill-payment'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [books.transactions],
  )

  const openingArCents = books.transactions
    .filter((t) => t.opening && !t.voided && t.type === 'invoice-issued')
    .reduce((s, t) => s + (parseAmountCents(t.amount) ?? 0), 0)
  const openingApCents = books.transactions
    .filter((t) => t.opening && !t.voided && t.type === 'vendor-bill')
    .reduce((s, t) => s + (parseAmountCents(t.amount) ?? 0), 0)

  const saveTransaction = (txn: Transaction) => {
    const exists = books.transactions.some((t) => t.id === txn.id)
    const transactions = exists
      ? books.transactions.map((t) => (t.id === txn.id ? txn : t))
      : [...books.transactions, txn]
    persist(
      { ...books, transactions },
      exists
        ? 'Correction saved. Every report it touches has recalculated.'
        : 'Transaction saved in this browser. Every report has recalculated from it.',
    )
    setSelectedKey(monthKeyOf(txn.date))
  }

  const voidToggle = (txn: Transaction) => {
    persist(
      {
        ...books,
        transactions: books.transactions.map((t) =>
          t.id === txn.id ? { ...t, voided: !t.voided } : t,
        ),
      },
      txn.voided ? 'Transaction unvoided and posting again.' : 'Transaction voided. It posts nothing now.',
    )
  }

  const deleteTransaction = (txn: Transaction) => {
    if (!window.confirm('Delete this transaction from this browser? This cannot be undone.')) return
    persist(
      { ...books, transactions: books.transactions.filter((t) => t.id !== txn.id) },
      'Transaction deleted from this browser.',
    )
  }

  const resetSample = () => {
    if (!window.confirm('Replace the records in this browser with the sample books?')) return
    persist(seedBooks(todayIso), 'Sample books restored on this device.')
    setSelectedKey(currentKey)
    setWhatIf(emptyWhatIf())
  }

  const download = (filename: string, text: string, type: string) => {
    const url = URL.createObjectURL(new Blob([text], { type }))
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
  }

  const exportBackup = () => {
    download(
      'finance-ops-workbench-backup.json',
      JSON.stringify({ version: 2, exportedAt: new Date().toISOString(), books }, null, 2),
      'application/json',
    )
    setStatus('Backup exported. Keep the file somewhere safe; it holds the opening balances and every transaction.')
  }

  const exportCsv = () => {
    download('finance-ops-workbench-transactions.csv', transactionsToCsv(books.transactions), 'text/csv')
    setStatus('Transactions exported as CSV.')
  }

  const importBackup = async (file: File) => {
    try {
      const parsed: unknown = JSON.parse(await file.text())
      const candidate =
        typeof parsed === 'object' && parsed !== null && 'books' in parsed
          ? (parsed as { books: unknown }).books
          : parsed
      if (!isBooks(candidate)) {
        setStatus('That file does not contain unified Workbench books. Nothing was changed.')
        return
      }
      if (
        !window.confirm(
          `Replace records in this browser with ${candidate.transactions.length} transactions from the backup?`,
        )
      )
        return
      persist(candidate, 'Backup imported into this browser.')
      setSelectedKey(currentKey)
    } catch {
      setStatus('That backup file could not be read. Nothing was changed.')
    }
  }

  const value: BooksState = {
    todayIso,
    currentKey,
    books,
    loaded,
    status,
    storageNote,
    persistent,
    selectedKey,
    setSelectedKey,
    history,
    month,
    currentMonth,
    invoiceOptions,
    billOptions,
    openingArCents,
    openingApCents,
    whatIfInputs: { ...sampleProofInputs(), ...whatIf },
    setWhatIfField: (field, v) => {
      if (field in whatIf) setWhatIf((current) => ({ ...current, [field]: v }))
    },
    saveTransaction,
    voidToggle,
    deleteTransaction,
    resetSample,
    exportBackup,
    exportCsv,
    importBackup,
    setBankBalance: (monthKey, v) =>
      persist(
        { ...books, bankByMonth: { ...books.bankByMonth, [monthKey]: v } },
        'Bank statement balance saved for this month.',
      ),
    setOpening: (opening) => persist({ ...books, opening }, 'Opening balances saved.'),
  }

  return <BooksContext.Provider value={value}>{children}</BooksContext.Provider>
}
