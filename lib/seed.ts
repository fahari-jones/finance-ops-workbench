import {
  addMonths,
  computeMonth,
  monthKeyOf,
  type Books,
  type Transaction,
  type TxnType,
} from './engine'
import { parseIsoDate, toIsoDate } from './receivables'

/**
 * Sample company: 14 prior months of daily transactions plus the current
 * month, all entered once through the same transaction list a visitor
 * uses. Opening balances are solved so the current month begins exactly
 * where the Stage 2 proof began (cash $10,000, receivables $6,250,
 * inventory $5,000, prepaid $2,000, equipment $8,000, payables $3,000,
 * accrued $1,000, loan $12,000, equity $15,250) and the current month
 * still proves $6,000 profit -> $3,000 operating cash flow -> cash down
 * $1,000 -> $9,000 ending cash. Every sample record is labeled sample.
 */
export function seedBooks(todayIso: string): Books {
  const today = parseIsoDate(todayIso) ?? new Date()
  const currentKey = monthKeyOf(todayIso)
  const todayDay = today.getUTCDate()
  const transactions: Transaction[] = []
  let seq = 0

  const dateAt = (offset: number, day: number) => {
    const key = addMonths(currentKey, offset)
    const [y, m] = key.split('-').map(Number)
    const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate()
    const clamped = Math.min(day, lastDay, offset === 0 ? todayDay : lastDay)
    return toIsoDate(new Date(Date.UTC(y, m - 1, Math.max(1, clamped))))
  }
  const offsetDays = (days: number) =>
    toIsoDate(new Date(today.getTime() + days * 86_400_000))

  const add = (
    date: string,
    type: TxnType,
    party: string,
    amount: number,
    extra: Partial<Transaction> = {},
  ) => {
    seq += 1
    transactions.push({
      id: `seed-${seq}`,
      date,
      type,
      party,
      amount: String(amount),
      note: '',
      sample: true,
      ...extra,
    })
  }

  // Opening open items: already owed when the books start.
  add(dateAt(-15, 10), 'invoice-issued', 'Customer M', 1200, {
    opening: true, ref: 'INV-0701', dueDate: dateAt(-14, 20), note: 'Open when the books start',
  })
  add(dateAt(-15, 15), 'invoice-issued', 'Customer N', 800, {
    opening: true, ref: 'INV-0702', dueDate: dateAt(-14, 25), note: 'Open when the books start',
  })
  add(dateAt(-15, 20), 'vendor-bill', 'Packwell Packaging', 400, {
    opening: true, ref: 'BILL-2001', dueDate: dateAt(-14, 15), category: 'Supplies',
    note: 'Open when the books start',
  })

  const customers = ['Customer A', 'Customer B', 'Customer C']
  let genericSeq = 800
  let billSeq = 2050
  let prevGeneric: { ref: string; party: string; amount: number }[] = [
    { ref: 'INV-0701', party: 'Customer M', amount: 1200 },
    { ref: 'INV-0702', party: 'Customer N', amount: 800 },
  ]
  let prevSuppliesBill: { ref: string; amount: number } | null = {
    ref: 'BILL-2001',
    amount: 400,
  }

  for (let offset = -14; offset <= -1; offset += 1) {
    const issued: { ref: string; party: string; amount: number }[] = []
    const genericAmounts =
      offset <= -5 ? [3000, 3000] : offset === -4 || offset === -3 ? [3000] : offset === -2 ? [2600] : []
    genericAmounts.forEach((amount, i) => {
      genericSeq += 1
      const ref = `INV-0${genericSeq}`
      const party = customers[(offset + 14 + i) % customers.length]
      add(dateAt(offset, 3 + i * 9), 'invoice-issued', party, amount, {
        ref, dueDate: dateAt(offset + 1, 14 + i * 9), note: 'Monthly work invoiced',
      })
      issued.push({ ref, party, amount })
    })

    // Carryover invoices that stay open into the current month.
    const carryovers: [number, string, string, number, number][] = [
      // offset, customer, ref, amount, due offset days from today
      [-4, 'Customer H', 'INV-1008', 250, -104],
      [-3, 'Customer G', 'INV-1007', 400, -72],
      [-2, 'Customer F', 'INV-1006', 900, -38],
      [-1, 'Customer E', 'INV-1005', 600, -21],
      [-1, 'Customer D', 'INV-1004', 900, -8],
      [-1, 'Customer J', 'INV-0995', 2000, 3],
      [-1, 'Customer K', 'INV-0996', 1200, 10],
    ]
    let issuedTotal = issued.reduce((s, i) => s + i.amount, 0)
    for (const [at, party, ref, amount, dueOffset] of carryovers) {
      if (at !== offset) continue
      add(dateAt(offset, 6), 'invoice-issued', party, amount, {
        ref, dueDate: offsetDays(dueOffset), note: 'Invoiced on terms',
      })
      issuedTotal += amount
    }

    // Pay last month's generic invoices in full.
    prevGeneric.forEach((inv, i) => {
      add(dateAt(offset, 12 + i * 6), 'customer-payment', inv.party, inv.amount, {
        appliesTo: inv.ref, note: 'Paid on terms',
      })
    })
    prevGeneric = issued

    // Cash sales bring monthly revenue to a realistic level.
    const revenueTarget = 11900 + ((offset + 14) % 4) * 400
    const cashSales = revenueTarget - issuedTotal
    const saleParts = [0.4, 0.35, 0.25].map((share) => Math.round(cashSales * share))
    saleParts[2] = cashSales - saleParts[0] - saleParts[1]
    saleParts.forEach((amount, i) => {
      add(dateAt(offset, 5 + i * 10), 'cash-sale', 'Walk-in customers', amount, {
        note: 'Counter sales',
      })
    })

    // Vendor bills: rent received and paid in the month; a supplies bill
    // received one month and paid the next.
    billSeq += 1
    const rentRef = `BILL-${billSeq}`
    add(dateAt(offset, 1), 'vendor-bill', 'Harbor Property', 1200, {
      ref: rentRef, dueDate: dateAt(offset, 6), category: 'Rent', note: 'Monthly rent',
    })
    add(dateAt(offset, 5), 'bill-payment', 'Harbor Property', 1200, { appliesTo: rentRef })
    if (prevSuppliesBill) {
      add(dateAt(offset, 9), 'bill-payment', 'Packwell Packaging', prevSuppliesBill.amount, {
        appliesTo: prevSuppliesBill.ref,
      })
      prevSuppliesBill = null
    }
    if (offset <= -2) {
      billSeq += 1
      const ref = `BILL-${billSeq}`
      add(dateAt(offset, 10), 'vendor-bill', 'Packwell Packaging', 400, {
        ref, dueDate: dateAt(offset + 1, 10), category: 'Supplies', note: 'Packaging supplies',
      })
      prevSuppliesBill = { ref, amount: 400 }
    }
    if (offset === -1) {
      // Bills still open (or paid) in the current sample month.
      const openBills: [string, string, number, number, Transaction['category'], number][] = [
        ['Northwind Supply', 'BILL-2190', 900, -10, 'Inventory', 8],
        ['Packwell Packaging', 'BILL-2196', 600, -6, 'Supplies', 12],
        ['City Power & Water', 'BILL-2203', 350, -4, 'Utilities', 16],
        ['Ledgerline Bookkeeping', 'BILL-2204', 650, 40, 'Professional services', 20],
        ['Packwell Packaging', 'BILL-2205', 500, 20, 'Supplies', 24],
      ]
      for (const [vendor, ref, amount, dueOffset, category, day] of openBills) {
        add(dateAt(offset, day), 'vendor-bill', vendor, amount, {
          ref, dueDate: offsetDays(dueOffset), category, note: 'Received on terms',
        })
      }
    }

    add(dateAt(offset, 28), 'cash-expense', 'Payroll', 3400, { note: 'Staff wages paid' })
    add(dateAt(offset, 15), 'cash-expense', 'City Power & Water', 500, { note: 'Utilities' })
    add(dateAt(offset, 20), 'cash-expense', 'Office supplies', 300, { note: 'Supplies' })
    add(dateAt(offset, 4), 'inventory-purchase', 'Northwind Supply', 2400, { note: 'Stock bought' })
    add(dateAt(offset, 18), 'inventory-purchase', 'Northwind Supply', 2200, { note: 'Stock bought' })
    add(dateAt(offset, 28), 'inventory-used', '', 4400, { note: 'Cost of goods sold' })
    add(dateAt(offset, 28), 'accrual', 'Payroll', 500, { note: 'Wages earned, paid next month' })
    add(dateAt(offset, 5), 'accrual-paid', 'Payroll', 500, { note: 'Last month’s accrued wages' })
    add(dateAt(offset, 28), 'depreciation', '', 800, { note: 'Monthly depreciation' })
    add(dateAt(offset, 15), 'loan-payment', 'Bank loan', 500, { note: 'Principal' })
    if (offset === -13) {
      add(dateAt(offset, 2), 'prepaid-purchase', 'Insurance', 1200, { note: 'Year of cover paid ahead' })
      add(dateAt(offset, 3), 'owner-contribution', 'Owner', 2000, { note: 'Owner put money in' })
    }
    if (offset >= -12) add(dateAt(offset, 28), 'prepaid-used', 'Insurance', 100, { note: 'One month used up' })
    if (offset === -10) add(dateAt(offset, 10), 'equipment-purchase', 'Equipment supplier', 5000, { note: 'New equipment' })
    if (offset === -8) add(dateAt(offset, 10), 'loan-borrowed', 'Bank loan', 3000, { note: 'Loan topped up' })
    if (offset === -6) add(dateAt(offset, 20), 'owner-draw', 'Owner', 800, { note: 'Owner draw' })
    if (offset === -5) add(dateAt(offset, 10), 'equipment-purchase', 'Equipment supplier', 4000, { note: 'New equipment' })
  }

  // Current sample month: the Stage 2 proof, entered once as daily events.
  add(dateAt(0, 3), 'invoice-issued', 'Customer A', 3200, {
    ref: 'INV-1001', dueDate: offsetDays(7), note: 'Monthly work invoiced',
  })
  add(dateAt(0, 6), 'invoice-issued', 'Customer B', 2400, {
    ref: 'INV-1002', dueDate: offsetDays(14), note: 'Monthly work invoiced',
  })
  add(dateAt(0, 9), 'invoice-issued', 'Customer C', 1600, {
    ref: 'INV-1003', dueDate: offsetDays(0), note: 'Monthly work invoiced',
  })
  add(dateAt(0, 1), 'invoice-issued', 'Customer I', 900, {
    ref: 'INV-1009', dueDate: dateAt(0, 8), note: 'Small job invoiced',
  })
  add(dateAt(0, 10), 'customer-payment', 'Customer I', 900, {
    appliesTo: 'INV-1009', note: 'Paid in full',
  })
  add(dateAt(0, 12), 'customer-payment', 'Customer J', 2000, {
    appliesTo: 'INV-0995', note: 'Paid in full',
  })
  add(dateAt(0, 16), 'customer-payment', 'Customer K', 1200, {
    appliesTo: 'INV-0996', note: 'Paid in full',
  })
  add(dateAt(0, 4), 'cash-sale', 'Walk-in customers', 4200, { note: 'Counter sales' })
  add(dateAt(0, 14), 'cash-sale', 'Walk-in customers', 3900, { note: 'Counter sales' })
  add(dateAt(0, 24), 'cash-sale', 'Walk-in customers', 3800, { note: 'Counter sales' })
  add(dateAt(0, 7), 'vendor-bill', 'Northwind Supply', 1800, {
    ref: 'BILL-2201', dueDate: offsetDays(12), category: 'Inventory', note: 'Stock received on terms',
  })
  add(dateAt(0, 1), 'vendor-bill', 'Harbor Property', 1200, {
    ref: 'BILL-2202', dueDate: offsetDays(5), category: 'Rent', note: 'Monthly rent',
  })
  add(dateAt(0, 8), 'bill-payment', 'Northwind Supply', 900, {
    appliesTo: 'BILL-2190', note: 'Last month’s stock bill',
  })
  add(dateAt(0, 13), 'bill-payment', 'Packwell Packaging', 600, {
    appliesTo: 'BILL-2196', note: 'Supplies bill paid',
  })
  add(dateAt(0, 28), 'cash-expense', 'Payroll', 3800, { note: 'Staff wages paid' })
  add(dateAt(0, 15), 'cash-expense', 'City Power & Water', 600, { note: 'Utilities' })
  add(dateAt(0, 20), 'cash-expense', 'Office supplies', 900, { note: 'Supplies' })
  add(dateAt(0, 5), 'inventory-purchase', 'Northwind Supply', 3400, { note: 'Stock bought' })
  add(dateAt(0, 19), 'inventory-purchase', 'Northwind Supply', 2800, { note: 'Stock bought' })
  add(dateAt(0, 28), 'inventory-used', '', 6000, { note: 'Cost of goods sold' })
  add(dateAt(0, 28), 'accrual', 'Payroll', 500, { note: 'Wages earned, paid next month' })
  add(dateAt(0, 28), 'depreciation', '', 1000, { note: 'Monthly depreciation' })
  add(dateAt(0, 11), 'equipment-purchase', 'Equipment supplier', 3000, { note: 'New equipment' })
  add(dateAt(0, 15), 'loan-payment', 'Bank loan', 1000, { note: 'Principal' })
  add(dateAt(0, 26), 'note', '', 0, {
    note: 'Profit is strong, but receivables and inventory absorbed the cash. Collections first.',
  })

  const books: Books = {
    opening: {
      asOf: dateAt(-14, 1),
      cash: '0',
      inventory: '0',
      prepaid: '0',
      equipment: '0',
      accrued: '0',
      loan: '0',
      equity: '0',
    },
    transactions,
    bankByMonth: { [currentKey]: '9000' },
  }

  // Solve opening balances so the current month begins at the Stage 2
  // proof's beginning balances, then set opening equity so the opening
  // balance sheet balances.
  const beginning = computeMonth(books, currentKey).beginning
  const solve = (current: number, targetDollars: number) =>
    String((targetDollars * 100 - current) / 100)
  books.opening.cash = solve(beginning.cash, 10000)
  books.opening.inventory = solve(beginning.inventory, 5000)
  books.opening.prepaid = solve(beginning.prepaid, 2000)
  books.opening.equipment = solve(beginning.equipment, 8000)
  books.opening.accrued = solve(beginning.accrued, 1000)
  books.opening.loan = solve(beginning.loan, 12000)

  const firstMonth = computeMonth(books, addMonths(currentKey, -14)).beginning
  const openingAssets =
    firstMonth.cash + firstMonth.ar + firstMonth.inventory + firstMonth.prepaid + firstMonth.equipment
  const openingLiabilities = firstMonth.ap + firstMonth.accrued + firstMonth.loan
  books.opening.equity = String((openingAssets - openingLiabilities) / 100)

  return books
}
