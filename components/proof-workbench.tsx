'use client'

import { useEffect, useMemo, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AnalystNote } from '@/components/analyst-note'
import { AnswerCards } from '@/components/answer-cards'
import { BalanceSheet } from '@/components/balance-sheet'
import { BankProof } from '@/components/bank-proof'
import { BridgeTable } from '@/components/bridge-table'
import { BucketTable } from '@/components/bucket-table'
import { DecisionCards } from '@/components/decision-cards'
import { HistoryPanel } from '@/components/history-panel'
import { IncomeStatement } from '@/components/income-statement'
import { InvoiceTable } from '@/components/invoice-table'
import { OpeningBalances } from '@/components/opening-balances'
import { PayablesBuckets } from '@/components/payables-buckets'
import { ProofNote } from '@/components/proof-note'
import { ProofSection } from '@/components/proof-section'
import { Rollforward } from '@/components/rollforward'
import { SummaryCards } from '@/components/summary-cards'
import { TransactionEditor, type OpenRefOption } from '@/components/transaction-editor'
import { WhatIf } from '@/components/what-if'
import { loadBooks, requestPersistentStorage, storeBooks } from '@/lib/browser-store'
import {
  addMonths,
  computeHistory,
  computeMonth,
  emptyWhatIf,
  isBooks,
  monthKeyOf,
  transactionsToCsv,
  type Books,
  type Transaction,
  type WhatIfInputs,
} from '@/lib/engine'
import { sampleProofInputs, type ProofField } from '@/lib/proof'
import { formatDate, parseAmountCents, parseIsoDate } from '@/lib/receivables'
import { seedBooks } from '@/lib/seed'

export function ProofWorkbench({ todayIso }: { todayIso: string }) {
  const currentKey = monthKeyOf(todayIso)
  const [books, setBooks] = useState<Books>(() => seedBooks(todayIso))
  const [loaded, setLoaded] = useState(false)
  const [selectedKey, setSelectedKey] = useState(currentKey)
  const [whatIf, setWhatIf] = useState<WhatIfInputs>(emptyWhatIf)
  const [status, setStatus] = useState('')
  const [storageNote, setStorageNote] = useState('')

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const storage = await requestPersistentStorage()
      if (!cancelled) {
        setStorageNote(
          storage.persistent
            ? 'This browser has granted persistent storage, which protects these records from automatic cleanup.'
            : 'This browser has not granted persistent storage, so export a backup regularly to protect long-term records.',
        )
      }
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

  const persist = (next: Books, message: string) => {
    setBooks(next)
    setStatus(message)
    storeBooks(next).catch(() =>
      setStatus('This browser would not store the records. Nothing was sent anywhere.'),
    )
  }

  // History runs from the books' first month through next month, so a new
  // month can be started simply by entering its first transaction.
  const throughKey = useMemo(() => {
    const latestTxn = books.transactions.reduce(
      (max, t) => (t.date.slice(0, 7) > max ? t.date.slice(0, 7) : max),
      currentKey,
    )
    return addMonths(latestTxn > currentKey ? latestTxn : currentKey, 1)
  }, [books.transactions, currentKey])

  const history = useMemo(() => computeHistory(books, throughKey), [books, throughKey])
  const month = useMemo(
    () => computeMonth(books, selectedKey, whatIf, todayIso),
    [books, selectedKey, whatIf, todayIso],
  )
  const proof = month.proof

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

  const openingAr = books.transactions
    .filter((t) => t.opening && !t.voided && t.type === 'invoice-issued')
    .reduce((s, t) => s + (parseAmountCents(t.amount) ?? 0), 0)
  const openingAp = books.transactions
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

  const whatIfInputs = { ...sampleProofInputs(), ...whatIf }
  const setWhatIfField = (field: ProofField, value: string) => {
    if (field in whatIf) setWhatIf((current) => ({ ...current, [field]: value }))
  }

  const asOfLabel = formatDate(parseIsoDate(month.asOfIso) ?? new Date())

  return (
    <>
      <div className="flex flex-col gap-4 rounded-md border-2 border-primary p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <p className="font-mono text-xs font-medium uppercase tracking-widest text-primary">
            {month.label} · as of <time dateTime={month.asOfIso}>{asOfLabel}</time>
          </p>
          <p className="text-pretty font-medium leading-relaxed">
            One entry per event. Every number below is calculated from the transaction list —
            nothing is typed twice.
          </p>
        </div>
        <Button type="button" variant="outline" onClick={resetSample} className="h-10 shrink-0 px-4">
          <RotateCcw aria-hidden="true" />
          Reset sample books
        </Button>
      </div>

      <HistoryPanel
        history={history}
        selectedKey={selectedKey}
        loaded={loaded}
        status={status}
        storageNote={storageNote}
        onSelectMonth={setSelectedKey}
        onResetSample={resetSample}
        onExportBackup={exportBackup}
        onExportCsv={exportCsv}
        onImportBackup={importBackup}
      />

      <ProofSection id="answer" title="The answer first" lead="Profit earned versus cash moved this month.">
        <AnswerCards proof={proof} />
      </ProofSection>

      <ProofSection
        id="bridge"
        title="Profit-to-cash bridge"
        lead="Net profit adjusted for timing differences. Every line is derived; links show where it comes from."
      >
        <BridgeTable proof={proof} />
      </ProofSection>

      <ProofSection
        id="income"
        title="Where the profit came from"
        lead="Calculated from this month’s transactions. Net profit and depreciation feed the bridge."
      >
        <IncomeStatement proof={proof} />
      </ProofSection>

      <ProofSection
        id="receivables"
        title="Accounts receivable — profit waiting to become cash"
        lead="Open invoices are what remains of invoices issued minus payments applied to them."
      >
        <Rollforward
          beginningLabel="Beginning accounts receivable"
          beginningCents={proof.ar.beginning}
          endingLabel="Ending accounts receivable"
          endingCents={proof.ar.ending}
          endingNote="Sum of open invoices below"
          increaseLabel="Increase in accounts receivable"
          increaseCents={proof.ar.increase}
          bridgeEffectCents={-proof.ar.increase}
          explanation="Sales were counted in profit before all the customer cash arrived. An invoice entered once raises revenue and receivables together; its payment later moves cash without counting the sale again."
        />
        <div className="flex flex-col gap-10">
          <SummaryCards report={month.arReport} />
          <BucketTable report={month.arReport} />
          <InvoiceTable report={month.arReport} />
          <AnalystNote report={month.arReport} />
        </div>
      </ProofSection>

      <ProofSection
        id="payables"
        title="Bills / accounts payable — expenses waiting to take cash"
        lead="Open bills are what remains of bills received minus payments applied to them."
      >
        <Rollforward
          beginningLabel="Beginning accounts payable"
          beginningCents={proof.ap.beginning}
          endingLabel="Ending accounts payable"
          endingCents={proof.ap.ending}
          endingNote="Sum of open bills below"
          increaseLabel="Increase in accounts payable"
          increaseCents={proof.ap.increase}
          bridgeEffectCents={proof.ap.increase}
          explanation="Bills were recognized before the cash left, so unpaid bills temporarily protected cash — but that cash is already spoken for. A bill entered once raises the expense and the payable together; paying it later moves cash without counting the expense again."
        />
        <PayablesBuckets report={month.apReport} />
      </ProofSection>

      <ProofSection
        id="balance-sheet"
        title="Balance sheet changes behind the bridge"
        lead="Beginning balances carry from last month. Every change comes from a transaction."
      >
        <BalanceSheet proof={proof} />
      </ProofSection>

      <ProofSection id="bank" title="Bank proof" lead="Calculated cash compared with the bank statement.">
        <BankProof
          proof={proof}
          value={books.bankByMonth[selectedKey] ?? String(proof.bridge.endingCash / 100)}
          onChange={(v) =>
            persist(
              { ...books, bankByMonth: { ...books.bankByMonth, [selectedKey]: v } },
              'Bank statement balance saved for this month.',
            )
          }
        />
      </ProofSection>

      <ProofSection
        id="decisions"
        title="Analyst read: what to do first"
        lead="Generated from the transactions above and ranked for action."
      >
        <ProofNote proof={proof} />
        <DecisionCards proof={proof} ar={month.arReport} ap={month.apReport} />
      </ProofSection>

      <ProofSection
        id="what-if"
        title="What if we acted?"
        lead="Timing choices that change cash without changing profit."
      >
        <WhatIf proof={proof} inputs={whatIfInputs} onField={setWhatIfField} />
      </ProofSection>

      <ProofSection
        id="transactions"
        title="Daily transactions — enter once"
        lead="The analyst records what happened each day. Monthly analysis and yearly history build themselves from this list."
      >
        <div className="flex flex-col gap-6">
          <OpeningBalances
            opening={books.opening}
            openingArCents={openingAr}
            openingApCents={openingAp}
            onChange={(opening) => persist({ ...books, opening }, 'Opening balances saved.')}
          />
          <TransactionEditor
            transactions={books.transactions}
            monthKey={selectedKey}
            monthLabel={month.label}
            todayIso={todayIso}
            invoiceOptions={invoiceOptions}
            billOptions={billOptions}
            onSave={saveTransaction}
            onVoidToggle={voidToggle}
            onDelete={deleteTransaction}
          />
        </div>
      </ProofSection>
    </>
  )
}
