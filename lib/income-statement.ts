// The milk income statement: 6, 9 or 12 months of the farm's milk income and cash, for a lender (a bank, a SACCO, a
// microfinance officer). The farm report shows the whole farm; this answers the lender's one question: how much money
// comes in, how steadily, and from whom.
//
// Built from the same records and the same rules as Sales and Finance (the ledger, voided records left out), so every
// month matches those screens. A month with no records of a kind shows a dash, never a zero. It is the farmer's own
// record, and says so: not audited. For owners and managers on Farm Pro and above.

import type { Buyer, Delivery, ExpenseRecord, Farm, PaymentRecord } from '@/types';
import { monthRange } from './dates';
import { cashReceived, expensesInRange, salesInRange, summariseBalances } from './ledger';
import { reportMonthKeys, sumKnown } from './farm-report';

export const STATEMENT_LENGTHS = [6, 9, 12] as const;
export type StatementLength = (typeof STATEMENT_LENGTHS)[number];

export interface StatementMonth {
  /** YYYY-MM */
  key: string;
  /** Null (a dash) when nothing of that kind was recorded in the month. */
  sold: number | null;
  billed: number | null;
  received: number | null;
  expenses: number | null;
  /** Cash received less expenses; null only when neither was recorded. */
  net: number | null;
}

export interface IncomeStatement {
  farmName: string;
  county: string;
  ownerName: string;
  ownerPhone: string;
  statementDate: string;
  from: string;
  to: string;
  months: StatementMonth[];
  totals: Omit<StatementMonth, 'key'>;
  /** Months in the period with any payment received. */
  monthsWithIncome: number;
  /** Cash received, averaged over the months that had any; null when none did. */
  averageReceived: number | null;
  lowest: { key: string; received: number } | null;
  highest: { key: string; received: number } | null;
  /** Share of the period's billed milk income by kind of buyer, whole percent (null when nothing was billed). */
  incomeShare: Record<Buyer['type'], number> | null;
  /** What buyers owe the farm today, from the ledger. */
  owedToFarm: number;
  buyersOwing: number;
}

const BUYER_TYPES: Buyer['type'][] = ['cooperative', 'household', 'trader'];

/** Each kind of buyer's share of the billed income, in whole percents that always add up to 100 (largest remainder). */
function wholePercents(deliveries: Delivery[], period: { from: string; to: string }, total: number): Record<Buyer['type'], number> {
  const exact = BUYER_TYPES.map((type) => (salesInRange(deliveries.filter((d) => d.buyerType === type), period).billed / total) * 100);
  const shares = exact.map(Math.floor);
  const byRemainder = exact.map((v, i) => i).sort((a, b) => (exact[b] % 1) - (exact[a] % 1));
  for (let k = 0; k < 100 - shares.reduce((s, v) => s + v, 0); k++) shares[byRemainder[k]] += 1;
  return { cooperative: shares[0], household: shares[1], trader: shares[2] };
}

export function incomeStatement(input: {
  farm: Pick<Farm, 'name' | 'county' | 'ownerName' | 'phone'>;
  buyers: Pick<Buyer, 'currentBalance'>[];
  deliveries: Delivery[];
  payments: PaymentRecord[];
  expenses: ExpenseRecord[];
  endMonth: string;
  length: StatementLength;
  today: string;
}): IncomeStatement {
  const { farm, buyers, deliveries, payments, expenses, endMonth, length, today } = input;
  const keys = reportMonthKeys(endMonth, length);
  const period = { from: monthRange(`${keys[0]}-01`).from, to: monthRange(`${keys[keys.length - 1]}-01`).to };

  const months: StatementMonth[] = keys.map((key) => {
    const range = monthRange(`${key}-01`);
    const sales = salesInRange(deliveries, range);
    const cash = cashReceived(payments, range);
    const spent = expensesInRange(expenses, range);
    const received = cash.count > 0 ? cash.amount : null;
    const cost = spent.count > 0 ? spent.amount : null;
    return {
      key,
      sold: sales.count > 0 ? sales.deliveredLitres : null,
      billed: sales.count > 0 ? sales.billed : null,
      received,
      expenses: cost,
      net: received === null && cost === null ? null : (received ?? 0) - (cost ?? 0),
    };
  });

  const withIncome = months.filter((m): m is StatementMonth & { received: number } => m.received !== null);
  const totalReceived = sumKnown(months.map((m) => m.received));
  const byReceived = [...withIncome].sort((a, b) => a.received - b.received);

  const billedTotal = salesInRange(deliveries, period).billed;
  const owed = summariseBalances(buyers.map((b) => b.currentBalance ?? 0));

  return {
    farmName: farm.name,
    county: farm.county,
    ownerName: farm.ownerName,
    ownerPhone: farm.phone,
    statementDate: today,
    ...period,
    months,
    totals: {
      sold: sumKnown(months.map((m) => m.sold)),
      billed: sumKnown(months.map((m) => m.billed)),
      received: totalReceived,
      expenses: sumKnown(months.map((m) => m.expenses)),
      net: sumKnown(months.map((m) => m.net)),
    },
    monthsWithIncome: withIncome.length,
    averageReceived: totalReceived === null ? null : Math.round(totalReceived / withIncome.length),
    lowest: byReceived.length ? { key: byReceived[0].key, received: byReceived[0].received } : null,
    highest: byReceived.length ? { key: byReceived[byReceived.length - 1].key, received: byReceived[byReceived.length - 1].received } : null,
    incomeShare: billedTotal > 0 ? wholePercents(deliveries, period, billedTotal) : null,
    owedToFarm: owed.owedToFarm,
    buyersOwing: owed.buyersOwing,
  };
}
