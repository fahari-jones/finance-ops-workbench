'use client'

import { useMemo, useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AnswerCards } from '@/components/answer-cards'
import { BalanceSheet } from '@/components/balance-sheet'
import { BankProof } from '@/components/bank-proof'
import { BillEditor } from '@/components/bill-editor'
import { BridgeTable } from '@/components/bridge-table'
import { DecisionCards } from '@/components/decision-cards'
import { IncomeStatement } from '@/components/income-statement'
import { PayablesBuckets } from '@/components/payables-buckets'
import { ProofNote } from '@/components/proof-note'
import { ProofSection } from '@/components/proof-section'
import { ReceivablesWorkbench } from '@/components/receivables-workbench'
import { Rollforward } from '@/components/rollforward'
import { WhatIf } from '@/components/what-if'
import { buildPayablesReport, sampleBills, type BillDraft } from '@/lib/payables'
import { computeProof, sampleProofInputs, type ProofField, type ProofInputs } from '@/lib/proof'
import {
  buildAgingReport,
  DEFAULT_SCENARIO,
  formatDate,
  parseIsoDate,
  sampleInvoices,
  SCENARIOS,
  type InvoiceDraft,
  type ScenarioId,
} from '@/lib/receivables'

export function ProofWorkbench({ todayIso }: { todayIso: string }) {
  const [inputs, setInputs] = useState<ProofInputs>(sampleProofInputs)
  const [scenario, setScenario] = useState<ScenarioId>(DEFAULT_SCENARIO)
  const [invoices, setInvoices] = useState<InvoiceDraft[]>(() =>
    sampleInvoices(todayIso, DEFAULT_SCENARIO),
  )
  const [bills, setBills] = useState<BillDraft[]>(() => sampleBills(todayIso))
  const [billFocus, setBillFocus] = useState<string | null>(null)
  const nextBillId = useRef(1)

  const arReport = useMemo(() => buildAgingReport(invoices, todayIso), [invoices, todayIso])
  const apReport = useMemo(() => buildPayablesReport(bills, todayIso), [bills, todayIso])
  const proof = useMemo(
    () =>
      computeProof(
        inputs,
        {
          endingCents: arReport.totalOpenCents,
          invalidCount: arReport.invalidCount,
          bucketsReconcile: arReport.bucketsReconcile,
        },
        {
          endingCents: apReport.totalOpenCents,
          invalidCount: apReport.invalidCount,
          bucketsReconcile: apReport.bucketsReconcile,
          duplicateCount: apReport.duplicateKeys.size,
        },
      ),
    [inputs, arReport, apReport],
  )

  const setField = (field: ProofField, value: string) =>
    setInputs((current) => ({ ...current, [field]: value }))

  const selectScenario = (id: ScenarioId) => {
    setScenario(id)
    setInvoices(sampleInvoices(todayIso, id))
  }

  const updateBill = (key: string, patch: Partial<BillDraft>) =>
    setBills((current) => current.map((b) => (b.key === key ? { ...b, ...patch } : b)))

  const addBill = () => {
    const key = `new-bill-${nextBillId.current++}`
    const highest = bills.reduce((max, b) => {
      const n = Number(/(\d+)$/.exec(b.number)?.[1] ?? 0)
      return Number.isFinite(n) && n > max ? n : max
    }, 2200)
    setBills((current) => [
      ...current,
      {
        key,
        vendor: '',
        number: `BILL-${highest + 1}`,
        amount: '',
        dueDate: todayIso,
        category: 'Other',
        paid: false,
      },
    ])
    setBillFocus(key)
  }

  const removeBill = (key: string) => {
    setBills((current) => current.filter((b) => b.key !== key))
    setBillFocus(null)
  }

  const resetBills = () => {
    setBills(sampleBills(todayIso))
    setBillFocus(null)
  }

  const resetMonth = () => {
    setInputs(sampleProofInputs())
    setScenario(DEFAULT_SCENARIO)
    setInvoices(sampleInvoices(todayIso, DEFAULT_SCENARIO))
    resetBills()
  }

  const monthEnd = formatDate(parseIsoDate(todayIso) ?? new Date())
  const scenarioLabel = SCENARIOS.find((s) => s.id === scenario)?.label

  return (
    <>
      <div className="flex flex-col gap-4 rounded-md border-2 border-primary p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <p className="font-mono text-xs font-medium uppercase tracking-widest text-primary">
            Sample company · month ending <time dateTime={todayIso}>{monthEnd}</time>
          </p>
          <p className="text-pretty font-medium leading-relaxed">
            Sample company data — edit the numbers and the analysis updates.
          </p>
        </div>
        <Button type="button" variant="outline" onClick={resetMonth} className="h-10 shrink-0 px-4">
          <RotateCcw aria-hidden="true" />
          Reset sample month
        </Button>
      </div>

      <ProofSection
        id="answer"
        title="The answer first"
        lead="Profit earned versus cash moved this month."
      >
        <AnswerCards proof={proof} />
      </ProofSection>

      <ProofSection
        id="bridge"
        title="Profit-to-cash bridge"
        lead="Net profit adjusted for timing differences. Linked lines are edited below."
      >
        <BridgeTable proof={proof} inputs={inputs} onField={setField} />
      </ProofSection>

      <ProofSection
        id="income"
        title="Where the profit came from"
        lead="Net profit and depreciation feed the bridge."
      >
        <IncomeStatement proof={proof} inputs={inputs} onField={setField} />
      </ProofSection>

      <ProofSection
        id="receivables"
        title="Accounts receivable — profit waiting to become cash"
        lead="Open invoices set ending receivables and feed the bridge."
      >
        <Rollforward
          id="ar"
          beginningLabel="Beginning accounts receivable"
          beginningValue={inputs.begAR}
          beginningError={proof.errors.begAR}
          onBeginningChange={(v) => setField('begAR', v)}
          endingLabel="Ending accounts receivable"
          endingCents={proof.ar.ending}
          endingNote={`Open invoices below · ${scenarioLabel}`}
          increaseLabel="Increase in accounts receivable"
          increaseCents={proof.ar.increase}
          bridgeEffectCents={-proof.ar.increase}
          explanation="Sales were counted in profit before all the customer cash arrived."
        />
        <ReceivablesWorkbench
          todayIso={todayIso}
          scenario={scenario}
          drafts={invoices}
          report={arReport}
          onScenarioChange={selectScenario}
          onDraftsChange={setInvoices}
        />
      </ProofSection>

      <ProofSection
        id="payables"
        title="Bills / accounts payable — expenses waiting to take cash"
        lead="Open bills set ending payables and feed the bridge."
      >
        <Rollforward
          id="ap"
          beginningLabel="Beginning accounts payable"
          beginningValue={inputs.begAP}
          beginningError={proof.errors.begAP}
          onBeginningChange={(v) => setField('begAP', v)}
          endingLabel="Ending accounts payable"
          endingCents={proof.ap.ending}
          endingNote="Open bills below"
          increaseLabel="Increase in accounts payable"
          increaseCents={proof.ap.increase}
          bridgeEffectCents={proof.ap.increase}
          explanation="Bills were recognized before the cash left, so unpaid bills temporarily protected cash — but that cash is already spoken for."
        />
        <BillEditor
          drafts={bills}
          report={apReport}
          focusKey={billFocus}
          onChange={updateBill}
          onAdd={addBill}
          onRemove={removeBill}
          onReset={resetBills}
        />
        <PayablesBuckets report={apReport} />
      </ProofSection>

      <ProofSection
        id="balance-sheet"
        title="Balance sheet changes behind the bridge"
        lead="Account movements behind the bridge."
      >
        <BalanceSheet proof={proof} inputs={inputs} onField={setField} />
      </ProofSection>

      <ProofSection
        id="bank"
        title="Bank proof"
        lead="Calculated cash compared with the bank statement."
      >
        <BankProof proof={proof} value={inputs.bankEnding} onChange={(v) => setField('bankEnding', v)} />
      </ProofSection>

      <ProofSection
        id="decisions"
        title="Analyst read: what to do first"
        lead="Generated from the inputs above and ranked for action."
      >
        <ProofNote proof={proof} />
        <DecisionCards proof={proof} ar={arReport} ap={apReport} />
      </ProofSection>

      <ProofSection
        id="what-if"
        title="What if we acted?"
        lead="Timing choices that change cash without changing profit."
      >
        <WhatIf proof={proof} inputs={inputs} onField={setField} />
      </ProofSection>
    </>
  )
}
