# Finance Operations Workbench

## Why Profit Isn't Cash

**Live demo:** https://finance-ops-workbench.vercel.app

Built for the person who has to decide, using the numbers accounting keeps honest.

I am a Finance and Data Analytics student building this workbench in public stages. The theme is a data analyst inside the accounting department. Accounting keeps the records true. My layer translates those records into decisions for the owner, finance, sales, and operations.

A business can show profit and still not have cash. Revenue may already be counted while customers have not paid yet. This project follows that gap and turns it into a plain-English next step.

## Stage 1: Accounts Receivable Aging

Stage 1 starts with clearly labeled sample data. Visitors can edit the sample invoices or replace them with their own numbers. It shows:

- Total open receivables
- Total overdue receivables
- Current receivables
- Aging buckets: Current, 1–30, 31–60, 61–90, and 90+ days past due
- Invoices sorted by collection priority
- A short analyst note naming who to call first and why

Visitors can edit customer names, invoice numbers, amounts, due dates, and paid status. They can also add or remove invoices and reset back to the sample data. Every total recalculates immediately in the browser. No account is required, edits are not saved, and financial information is not sent to a server.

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

## Roadmap

### Stage 2: Payables and the Profit-to-Cash Bridge

- Accounts payable due dates and overdue bills
- Duplicate-invoice warnings
- Cash on hand plus expected collections, minus bills due and planned expenses
- A clear answer to: can we breathe next month?

### Stage 3: What-If Scenarios

- Customers pay late
- The oldest invoice never pays
- A bill is delayed or renegotiated
- Plain-English analyst notes with visible, adjustable assumptions

## Decision Log

### December 23, 2026 — Choose the hook

I rejected a standalone accounts receivable tracker as too ordinary. AR aging became Stage 1 of a larger workbench organized around one question: **Why profit isn't cash?**

### December 23, 2026 — Name the decision-maker

Accounting supplies the truth. The owner, finance, sales, and operations make the decisions. Every module must end in a decision for a named seat, not just a report.

### December 24, 2026 — Review before public

The repository started private while I reviewed the generated code, permissions, and terms. Public visibility is a decision, not a default.

### December 24, 2026 — Make it usable before presenting it

Stage 1 began as a view-only sample. Before presenting the project publicly, I added editable invoice inputs so visitors can test the calculations themselves without creating an account or sending financial data anywhere.

## How AI Was Used

AI generated the Stage 1 code from detailed prompts. I set the concept, accounting rules, sample-data boundaries, tests, naming, permissions, and licensing decisions, then checked the result against those rules.

The point is not to hide the AI. The point is to show the judgment around it.

## Terms

Copyright © 2026 Fahari Jones. All rights reserved.

This repository is public for viewing and learning. You may link to the live demo or this repository.

No permission is granted to copy, redistribute, resell, sublicense, or offer this code, wording, design, or documentation as your own product or service. No open-source license is granted.
