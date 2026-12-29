'use client'

import { AnalystNote } from '@/components/analyst-note'
import { AnswerCards } from '@/components/answer-cards'
import { BalanceSheet } from '@/components/balance-sheet'
import { BankProof } from '@/components/bank-proof'
import { useBooks } from '@/components/books-context'
import { BridgeTable } from '@/components/bridge-table'
import { BucketTable } from '@/components/bucket-table'
import { CollapsibleSection } from '@/components/collapsible-section'
import { DecisionCards } from '@/components/decision-cards'
import { IncomeStatement } from '@/components/income-statement'
import { InvoiceTable } from '@/components/invoice-table'
import { PayablesBuckets } from '@/components/payables-buckets'
import { ProofNote } from '@/components/proof-note'
import { ProofSection } from '@/components/proof-section'
import { Rollforward } from '@/components/rollforward'
import { SummaryCards } from '@/components/summary-cards'
import { WhatIf } from '@/components/what-if'
import { YearTotalsCard } from '@/components/year-totals'
import { yearTotalsForMonth } from '@/lib/engine'
import { formatMoney } from '@/lib/proof'
import { formatDate, parseIsoDate } from '@/lib/receivables'

export function MonthView() {
  const state = useBooks()
  const { month } = state
  const proof = month.proof
  const asOfLabel = formatDate(parseIsoDate(month.asOfIso) ?? new Date())
  const yearTotals = yearTotalsForMonth(state.history, state.selectedKey)

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-4 rounded-md border-2 border-primary p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <p className="font-mono text-xs font-medium uppercase tracking-widest text-primary">
            {month.label} · as of <time dateTime={month.asOfIso}>{asOfLabel}</time>
          </p>
          <p className="text-pretty font-medium leading-relaxed">
            One entry per event. Every number here is calculated from the transaction list —
            nothing is typed twice.
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-1">
          <label htmlFor="month-picker" className="text-sm font-medium">
            Month to review
          </label>
          <select
            id="month-picker"
            value={state.selectedKey}
            onChange={(e) => state.setSelectedKey(e.target.value)}
            className="h-10 rounded-lg border border-border bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {state.history.map((m) => (
              <option key={m.monthKey} value={m.monthKey}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <ProofSection id="answer" title="Monthly summary" lead="Net profit, operating cash flow, and the change in cash for the selected month.">
        <AnswerCards proof={proof} />
      </ProofSection>

      {yearTotals ? (
        <YearTotalsCard totals={yearTotals} monthLabel={month.label} asOfLabel={asOfLabel} />
      ) : null}

      <ProofSection
        id="decisions"
        title="Analyst review and recommended actions"
        lead="Generated from this month’s transactions and ranked for action."
      >
        <ProofNote proof={proof} />
        <DecisionCards proof={proof} ar={month.arReport} ap={month.apReport} />
      </ProofSection>

      <ProofSection
        id="bridge"
        title="Profit-to-cash bridge"
        lead="Net profit adjusted for timing differences. Every line is derived; links show where it comes from."
      >
        <BridgeTable proof={proof} />
      </ProofSection>

      <CollapsibleSection
        id="income"
        title="Where the profit came from"
        summary={`Revenue ${formatMoney(proof.income.revenue)} · gross profit ${formatMoney(proof.income.gross)} · net profit ${formatMoney(proof.income.net)}. Income statement detail is inside.`}
      >
        <IncomeStatement proof={proof} />
      </CollapsibleSection>

      <CollapsibleSection
        id="receivables"
        title="Accounts receivable — profit waiting to become cash"
        summary={`Open ${formatMoney(month.arReport.totalOpenCents)} · overdue ${formatMoney(month.arReport.totalOverdueCents)} as of ${asOfLabel} · current ${formatMoney(month.arReport.currentCents)}. Aging, collection priority, and the collections note are inside. Paid invoices stay collapsed inside.`}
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
        <SummaryCards report={month.arReport} />
        <BucketTable report={month.arReport} />
        <InvoiceTable report={month.arReport} />
        <AnalystNote report={month.arReport} />
      </CollapsibleSection>

      <CollapsibleSection
        id="payables"
        title="Bills / accounts payable — expenses waiting to take cash"
        summary={`Open bills ${formatMoney(proof.ap.ending)}, up ${formatMoney(proof.ap.increase)} this month. Due buckets are inside.`}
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
          explanation="Bills were recognized before the cash left, so unpaid bills temporarily preserved cash, although that cash is committed to the unpaid bills. A bill entered once raises the expense and the payable together; paying it later moves cash without counting the expense again."
        />
        <PayablesBuckets report={month.apReport} />
      </CollapsibleSection>

      <CollapsibleSection
        id="balance-sheet"
        title="Balance sheet changes behind the bridge"
        summary={`Assets ${formatMoney(proof.balanceSheet.begin.assets)} to ${formatMoney(proof.balanceSheet.end.assets)}. Every account is inside.`}
      >
        <BalanceSheet proof={proof} />
      </CollapsibleSection>

      <CollapsibleSection
        id="bank"
        title="Bank reconciliation"
        summary={`Calculated ending cash ${formatMoney(proof.bank.calculated)} · difference ${formatMoney(proof.bank.difference)}. Enter the bank statement balance inside.`}
      >
        <BankProof
          proof={proof}
          value={state.books.bankByMonth[state.selectedKey] ?? String(proof.bridge.endingCash / 100)}
          onChange={(v) => state.setBankBalance(state.selectedKey, v)}
        />
      </CollapsibleSection>

      <CollapsibleSection
        id="what-if"
        title="What if we acted?"
        summary="Timing choices that change cash without changing profit. Try amounts inside."
      >
        <WhatIf proof={proof} inputs={state.whatIfInputs} onField={state.setWhatIfField} />
      </CollapsibleSection>
    </div>
  )
}
