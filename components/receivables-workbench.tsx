'use client'

import { useMemo, useRef, useState } from 'react'
import { AnalystNote } from '@/components/analyst-note'
import { BucketTable } from '@/components/bucket-table'
import { InvoiceEditor } from '@/components/invoice-editor'
import { InvoiceTable } from '@/components/invoice-table'
import { ScenarioPicker } from '@/components/scenario-picker'
import { SummaryCards } from '@/components/summary-cards'
import {
  buildAgingReport,
  DEFAULT_SCENARIO,
  formatDate,
  sampleInvoices,
  SCENARIOS,
  type InvoiceDraft,
  type ScenarioId,
} from '@/lib/receivables'

export function ReceivablesWorkbench({ todayIso }: { todayIso: string }) {
  const [scenario, setScenario] = useState<ScenarioId>(DEFAULT_SCENARIO)
  const [drafts, setDrafts] = useState<InvoiceDraft[]>(() =>
    sampleInvoices(todayIso, DEFAULT_SCENARIO),
  )
  const [focusKey, setFocusKey] = useState<string | null>(null)
  const nextId = useRef(1)

  const report = useMemo(() => buildAgingReport(drafts, todayIso), [drafts, todayIso])

  const updateDraft = (key: string, patch: Partial<InvoiceDraft>) =>
    setDrafts((current) => current.map((d) => (d.key === key ? { ...d, ...patch } : d)))

  const addDraft = () => {
    const key = `new-${nextId.current++}`
    const highest = drafts.reduce((max, d) => {
      const n = Number(/(\d+)$/.exec(d.number)?.[1] ?? 0)
      return Number.isFinite(n) && n > max ? n : max
    }, 1000)
    setDrafts((current) => [
      ...current,
      { key, customer: '', number: `INV-${highest + 1}`, amount: '', dueDate: todayIso, paid: false },
    ])
    setFocusKey(key)
  }

  const removeDraft = (key: string) => {
    setDrafts((current) => current.filter((d) => d.key !== key))
    setFocusKey(null)
  }

  const resetDrafts = () => {
    setDrafts(sampleInvoices(todayIso, scenario))
    setFocusKey(null)
  }

  const selectScenario = (id: ScenarioId) => {
    setScenario(id)
    setDrafts(sampleInvoices(todayIso, id))
    setFocusKey(null)
  }

  const scenarioLabel = SCENARIOS.find((s) => s.id === scenario)?.label

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="text-2xl font-semibold">Accounts receivable aging</h2>
          <p className="text-sm text-muted-foreground">
            As of{' '}
            <time dateTime={todayIso} className="font-mono">
              {formatDate(report.asOf)}
            </time>
          </p>
        </div>
        <p className="self-start rounded-sm border-2 border-primary px-3 py-1 font-mono text-xs font-medium uppercase tracking-widest text-primary sm:self-auto">
          Sample data · {scenarioLabel}
        </p>
      </div>

      <ScenarioPicker selected={scenario} onSelect={selectScenario} />

      <InvoiceEditor
        drafts={drafts}
        focusKey={focusKey}
        onChange={updateDraft}
        onAdd={addDraft}
        onRemove={removeDraft}
        onReset={resetDrafts}
      />

      <div aria-live="polite" className="flex flex-col gap-10">
        <SummaryCards report={report} />
        <BucketTable report={report} />
        <InvoiceTable report={report} />
        <AnalystNote report={report} />
      </div>
    </>
  )
}
