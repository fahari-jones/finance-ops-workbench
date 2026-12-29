# Finance Operations Workbench

## Why Profit Isn't Cash

**Live demo:** https://finance-ops-workbench.vercel.app

Daily bookkeeping and monthly profit-to-cash analysis for small businesses.

I am a Finance and Data Analytics student building this workbench in public stages. It connects daily transaction entry with monthly financial reporting and analysis for the owner, finance, sales, and operations.

A business can show profit and still not have cash. Revenue may already be counted while customers have not paid yet. This project reconciles that gap and identifies the operational actions behind it.

The current sample starts with a sample month that earned **$6,000** of net profit while cash fell by **$1,000**, from **$10,000** to **$9,000**. The reports reconcile the difference through the income statement, accounts receivable, bills/accounts payable, inventory, accrued payroll, equipment and depreciation, loan principal, balance-sheet changes, and a bank reconciliation.

## Stage 1: Accounts Receivable Aging

Stage 1 starts with clearly labeled sample data. Visitors can edit the sample invoices or replace them with their own numbers. It shows:

- Total open receivables
- Total overdue receivables
- Current receivables
- Aging buckets: Current, 1–30, 31–60, 61–90, and 90+ days past due
- Invoices sorted by collection priority
- A short analyst note naming who to call first and why

Visitors can edit customer names, invoice numbers, amounts, due dates, and paid status. They can also add or remove invoices and reset back to the sample data. Every total recalculates immediately in the browser. No account is required and financial information is not sent to a server.

### Rules I set for this stage

- Days past due are calculated from the **due date**, not the invoice date.
- An invoice due today or later is **Current**, not overdue.
- Paid invoices are excluded from every total.
- Bucket totals must reconcile to total open receivables.
- Sample due dates move relative to today so the demo stays valid over time.
- Totals are calculated in code instead of hard-coded.
- Sample data is labeled on the page. No real customer or company data is used.

### Stage 1 sample scenarios

Two labeled sample scenarios can be switched with buttons. Typical month loads by default. Typical month shows an early warning. Stress test shows what happens when nobody acts.

**Typical month**

- Total open receivables: **$10,250**
- Total overdue: **$3,050**
- Current: **$7,200**
- Oldest balance: Customer H, **$250**, in the 90+ day bucket
- Emerging risk: Customer F, **$900**, 38 days past due, before it crosses 60 days

**Stress test**

- Total open receivables: **$9,100**
- Total overdue: **$7,900**
- Current: **$1,200**
- Largest collection priority: Customer E, **$4,000**, in the 90+ day bucket (44% of open receivables)

The income statement already counted this revenue as profit. None of it is cash until it is collected.

## Stage 2: Bills, Payables, and the Profit-to-Cash Bridge

Stage 2 expands the same sample company around the original question. It adds:

- An editable income statement whose net profit and depreciation feed the bridge
- A profit-to-cash bridge from net profit to operating cash flow and ending cash
- Beginning and ending accounts receivable, with the increase feeding the bridge
- Editable vendor bills and accounts payable due buckets: Overdue, Due in 1–7 days, Due in 8–30 days, and Due after 30 days
- Paid-bill exclusion and duplicate-bill warnings
- Beginning and ending balance-sheet changes that must balance
- A bank reconciliation comparing calculated ending cash with the bank statement
- An analyst note and decision cards for Accounting, Sales, Operations, Finance, and the Owner
- What-if controls for collecting more, delaying inventory, requiring deposits, and delaying equipment

In the default Typical month, both balance sheets balance, equity rises by net profit, receivable and payable buckets reconcile, there are no duplicate bills, and cash reconciles to the bank.

## Stage 3 preview: one-entry unified engine, separate pages

The transitional daily-entry preview had a real flaw: a $1,000 invoice entered in the daily log could also be typed into revenue and open invoices at month-end, counting it twice. This private copy removes the second system. There is one transaction list, and every report is derived from opening balances plus those transactions:

- **Invoice issued** raises revenue and accounts receivable once. Its **payment** later raises cash and lowers receivables, with no new revenue.
- **Vendor bill received** raises the expense (or inventory/equipment) and accounts payable once. **Paying it** lowers payables and cash, with no new expense.
- Cash sales, cash expenses, inventory purchases and use, prepaid purchases and use, accruals and accrual payments, equipment purchases, depreciation, loan borrowing and principal payments, owner contributions and draws, and analyst notes each have one explicit posting rule shown in the entry form.
- The income statement, open-invoice and open-bill aging, balance-sheet changes, profit-to-cash bridge, bank reconciliation, analyst review, department actions, month-over-month comparison, and yearly rollups are all calculated. The only month-end number typed by hand is the bank statement balance, because it comes from outside the books.
- Opening accounts receivable/payable are the sum of opening open invoices/bills, so the list and the balance cannot disagree. Corrections edit a transaction and every affected month recalculates; void keeps a record visible while posting nothing.
- The labeled sample company carries 14 prior months of daily transactions into the current month, which still proves $6,000 net profit, $3,000 operating cash flow, cash down $1,000 to $9,000, receivables $6,250 to $10,250, payables $3,000 to $4,500, balance sheet $31,250 to $38,250, and a $0 bank difference. Posting-rule and double-count tests run with `npm test`.

The workbench is organized as connected pages over one shared set of books, instead of one long page:

- **Today** (`/today`) — daily transaction entry at the top, the current month's transactions, and opening balances collapsed. Opening open items are collapsed separately.
- **Month** (`/month`) — the monthly summary, that month's year totalled together (year-to-date and full recorded year: profit, operating cash flow, change in cash, ending cash, overdue), the analyst read and department cards, and the profit-to-cash bridge. Income statement, receivables, payables, balance sheet, bank reconciliation, and what-if detail start collapsed; paid invoices stay collapsed inside receivables.
- **History** (`/history`) — month-over-month comparison, history by year, and paid invoice history, all collapsed until opened. History ends at the current month; no empty future month is shown as history. Overdue is as of each month-end, and as of today for the current month — the same as-of date the Month page uses, so the two pages cannot disagree.
- **Records** (`/records`) — storage status, JSON backup export/import, CSV export, and the one reset for the sample books.

This is an interactive workbench: users can enter transactions, review updated reports, and return later to the same records. Records are kept in this browser's own storage (IndexedDB, with a localStorage fallback), so they are still there after closing the browser or turning the computer off. They are not sent to Fahari, GitHub, or Vercel and do not sync across devices. Clearing the site's browser data, using a different browser, or private browsing can remove them, so export a backup to keep years of records safe. The site also reports whether the browser has granted persistent storage; when it has not, regular backups are especially important. Records includes JSON backup export/import for the full books and CSV export for transactions. This is not an account system yet; a server database later would store the same transaction model per user so records follow the business across devices.

## Roadmap

### Next: Prevention

- Customer-level exposure and credit limits
- Reasons an invoice went late
- Terms, invoice timing, deposits, and pause/hold decisions
- Department owners and next actions before balances age further

### Later: Month-End Close

- Bank reconciliation detail
- Close checklist and supporting-document readiness
- Additional what-if scenarios tied to documented cash-timing decisions

## Decision Log

### December 23, 2026 — Choose the hook

I rejected a standalone accounts receivable tracker as too ordinary. AR aging became Stage 1 of a larger workbench organized around one question: **Why profit isn't cash?**

### December 23, 2026 — Name the decision-maker

Accounting supplies the truth. The owner, finance, sales, and operations make the decisions. Every module must end in a decision for a named seat, not just a report.

### December 24, 2026 — Review before public

The repository started private while I reviewed the generated code, permissions, and terms. Public visibility is a decision, not a default.

### December 24, 2026 — Make it usable before presenting it

Stage 1 began as a view-only sample. Before presenting the project publicly, I added editable invoice inputs so visitors can test the calculations themselves without creating an account or sending financial data anywhere.

### December 29, 2026 — Enter once, derive everything

Daily entry beside editable month-end inputs invited double-counting: the same invoice could be entered in both places. I unified them into one transaction source with explicit posting rules. Reports are calculated, never typed, so an event cannot be counted twice. The tool remains focused on profit-to-cash accounting and analysis; it is not yet a general accounting suite.

### December 29, 2026 — Separate pages, shared records

Daily entry at the bottom of one long report made the tool hard to use every day, and years of paid invoices forced a long scroll. I split the workbench into Today, Month, History, and Records pages over the same shared books, collapsed long detail until it is opened, and put each month's year totals on the Month page so a month is never read without its year. Separate pages do not mean separate data.

### December 29, 2026 — Keep the scope focused

I rejected expanding into a general accounting suite. Every module must support the profit-to-cash analysis. Bills/accounts payable, the bridge, balance-sheet changes, bank reconciliation, department actions, and what-if controls were added for that purpose.

## How AI Was Used

AI generated code from detailed prompts. I set the concept, accounting rules, sample-data boundaries, tests, naming, permissions, and licensing decisions, then checked the result against those rules.

AI use is disclosed so the accounting rules, testing, and product decisions can be evaluated directly.

## Terms

Copyright © 2026 Fahari Jones. All rights reserved.

This repository is public for viewing and learning. You may link to the live demo or this repository.

No permission is granted to copy, redistribute, resell, sublicense, or offer this code, wording, design, or documentation as your own product or service. No open-source license is granted.
