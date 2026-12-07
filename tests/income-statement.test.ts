import { describe, expect, it } from 'vitest';
import type { Delivery, ExpenseRecord, PaymentRecord } from '@/types';
import { farmToday, monthRange } from '@/lib/dates';
import { incomeStatement, STATEMENT_LENGTHS } from '@/lib/income-statement';
import { INCOME_COPY } from '@/lib/income-copy';
import { cashReceived, expensesInRange, salesInRange, withLedgerBalances } from '@/lib/ledger';
import { canUse } from '@/lib/plans';
import { initialBuyers, initialDeliveries, initialExpenses, initialFarm, initialPayments } from '@/lib/mock-data';

const FARM = 'farm-test';
const farm = { name: 'Green Hills Dairy', county: 'Nakuru', ownerName: 'Amina Wanjiru', phone: '0712 345 678' };
const delivery = (date: string, litres: number, rate = 50, type: Delivery['buyerType'] = 'cooperative', over: Partial<Delivery> = {}): Delivery => ({
  id: `d-${date}-${litres}-${type}`, farmId: FARM, buyerId: type, buyerName: type, buyerType: type, date, litres, ratePerLitre: rate,
  rejectedLitres: 0, adjustmentKSh: 0, expectedAmount: 0, amountPaid: 0, balance: 0, synced: true, createdAt: `${date}T07:00:00Z`, ...over,
});
const payment = (date: string, amount: number, over: Partial<PaymentRecord> = {}): PaymentRecord => ({ id: `p-${date}-${amount}`, farmId: FARM, buyerId: 'b1', buyerName: 'Baraka', date, amount, paymentMethod: 'mpesa', synced: true, createdAt: `${date}T09:00:00Z`, ...over });
const expense = (date: string, amount: number): ExpenseRecord => ({ id: `e-${date}-${amount}`, farmId: FARM, date, category: 'feed', description: 'x', amount, paymentMethod: 'cash', createdAt: `${date}T10:00:00Z` });

const data = {
  farm,
  buyers: [{ currentBalance: 4000 }, { currentBalance: 0 }, { currentBalance: -500 }, { currentBalance: 1000 }],
  deliveries: [delivery('2026-09-05', 100), delivery('2026-10-05', 200, 50), delivery('2026-10-06', 50, 60, 'household'), delivery('2026-11-03', 120, 50)],
  payments: [payment('2026-09-28', 5000), payment('2026-10-28', 9000), payment('2026-11-25', 4000), payment('2026-11-26', 700, { voidedAt: 'x', voidReason: 'dup' })],
  expenses: [expense('2026-10-10', 3000), expense('2026-08-02', 1500)],
  endMonth: '2026-11',
  today: '2026-11-30',
};

describe('the milk income statement', () => {
  it('covers 6, 9 or 12 months ending in the month chosen, oldest first', () => {
    expect(STATEMENT_LENGTHS).toEqual([6, 9, 12]);
    for (const length of STATEMENT_LENGTHS) {
      const s = incomeStatement({ ...data, length });
      expect(s.months).toHaveLength(length);
      expect(s.months[length - 1].key).toBe('2026-11');
      expect(s.to).toBe('2026-11-30');
    }
    expect(incomeStatement({ ...data, length: 6 }).from).toBe('2026-06-01');
  });

  it('works each month out by hand, with net cash = received less expenses', () => {
    const s = incomeStatement({ ...data, length: 6 });
    const month = (key: string) => s.months.find((m) => m.key === key)!;
    expect(month('2026-10')).toEqual({ key: '2026-10', sold: 250, billed: 13_000, received: 9000, expenses: 3000, net: 6000 }); // 200x50 + 50x60
    expect(month('2026-11')).toEqual({ key: '2026-11', sold: 120, billed: 6000, received: 4000, expenses: null, net: 4000 }); // voided payment left out
    expect(month('2026-08')).toEqual({ key: '2026-08', sold: null, billed: null, received: null, expenses: 1500, net: -1500 });
    expect(month('2026-07')).toEqual({ key: '2026-07', sold: null, billed: null, received: null, expenses: null, net: null }); // a dash, never a zero
  });

  it('adds up the period and summarises it the way a lender reads it', () => {
    const s = incomeStatement({ ...data, length: 6 });
    expect(s.totals).toEqual({ sold: 470, billed: 24_000, received: 18_000, expenses: 4500, net: 13_500 });
    expect(s.monthsWithIncome).toBe(3);
    expect(s.averageReceived).toBe(6000); // 18,000 over the 3 months that had payments
    expect(s.lowest).toEqual({ key: '2026-11', received: 4000 });
    expect(s.highest).toEqual({ key: '2026-10', received: 9000 });
  });

  it('says where the milk income came from, by kind of buyer', () => {
    const s = incomeStatement({ ...data, length: 6 });
    expect(s.incomeShare).toEqual({ cooperative: 88, household: 12, trader: 0 }); // 21,000 and 3,000 of 24,000 billed
  });

  it('gives shares that always add up to 100', () => {
    const thirds = [delivery('2026-11-01', 10, 10), delivery('2026-11-02', 10, 10, 'household'), delivery('2026-11-03', 10, 10, 'trader')];
    const share = incomeStatement({ ...data, deliveries: thirds, length: 6 }).incomeShare!;
    expect(share.cooperative + share.household + share.trader).toBe(100);
    expect(Object.values(share).sort()).toEqual([33, 33, 34]);
  });

  it('says what buyers owe the farm today, from the ledger, not counting advances', () => {
    const s = incomeStatement({ ...data, length: 6 });
    expect(s.owedToFarm).toBe(5000);
    expect(s.buyersOwing).toBe(2);
  });

  it('matches Sales and Finance for the same months', () => {
    const s = incomeStatement({ ...data, length: 12 });
    for (const m of s.months) {
      const range = monthRange(`${m.key}-01`);
      const sales = salesInRange(data.deliveries, range);
      const cash = cashReceived(data.payments, range);
      const spent = expensesInRange(data.expenses, range);
      expect(m.billed).toBe(sales.count ? sales.billed : null);
      expect(m.received).toBe(cash.count ? cash.amount : null);
      expect(m.expenses).toBe(spent.count ? spent.amount : null);
    }
  });

  it('has nothing to average and no income share for a farm with no sales or payments', () => {
    const s = incomeStatement({ ...data, deliveries: [], payments: [], length: 6 });
    expect(s).toMatchObject({ averageReceived: null, monthsWithIncome: 0, lowest: null, highest: null, incomeShare: null });
    expect(s.totals.received).toBeNull();
  });
});

describe('sharing, the plan and the wording', () => {
  const live = (plan: string) => ({ plan, status: 'active', renewsAt: new Date(Date.now() + 5 * 86_400_000).toISOString() });

  it('is Farm Pro and Custom only', () => {
    expect(canUse(live('starter'), 'incomeStatement')).toBe(false);
    expect(canUse(live('farmer'), 'incomeStatement')).toBe(false);
    expect(canUse(live('farm_pro'), 'incomeStatement')).toBe(true);
    expect(canUse(live('custom'), 'incomeStatement')).toBe(true);
  });

  it('writes a short text to share, in both languages, saying it is the farmer\'s own record', () => {
    const s = incomeStatement({ ...data, length: 6 });
    const en = INCOME_COPY.en.shareText(s, '1 Jun 2026 – 30 Nov 2026', (k) => k);
    expect(en).toContain('Milk income statement: Green Hills Dairy, Nakuru');
    expect(en).toContain('Received: KSh 18,000 in 3 of 6 months');
    expect(en).toContain('Average a month with payments: KSh 6,000');
    expect(en).toContain('Lowest 2026-11 KSh 4,000, highest 2026-10 KSh 9,000');
    expect(en).toContain('Owed to the farm today: KSh 5,000');
    expect(en).toContain('Not audited');
    const sw = INCOME_COPY.sw.shareText(s, 'kipindi', (k) => k);
    expect(sw).toContain('KSh 18,000');
    expect(sw).toContain('Haijakaguliwa');
  });
});

describe('the demo farm', () => {
  it('has income in the last two months and dashes before them', () => {
    const today = farmToday();
    const ledger = withLedgerBalances(initialBuyers, initialDeliveries, initialPayments, []);
    const s = incomeStatement({ farm: initialFarm, buyers: ledger, deliveries: initialDeliveries, payments: initialPayments, expenses: initialExpenses, endMonth: today.slice(0, 7), length: 12, today });
    expect(s.months).toHaveLength(12);
    expect(s.months[0].received).toBeNull();
    expect(s.months[11].billed).toBeGreaterThan(0);
    expect(s.monthsWithIncome).toBeGreaterThanOrEqual(2);
    expect(s.incomeShare!.cooperative).toBeGreaterThan(50);
  });
});
