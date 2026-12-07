import { describe, expect, it } from 'vitest';
import type { Buyer, Delivery } from '@/types';
import { calendarBuyers, deliveryMonth, toggleSkip } from '@/lib/delivery-calendar';
import { DELIVERY_CALENDAR_COPY } from '@/lib/delivery-calendar-copy';

const TODAY = '2026-12-07';
const buyer = (over: Partial<Buyer> = {}): Buyer => ({
  id: 'mama', farmId: 'f', name: 'Mama', type: 'household', ratePerLitre: 60, deliverySchedule: 'daily',
  currentBalance: 0, createdAt: '2026-12-02T05:00:00Z', usualLitres: 2, skippedDates: ['2026-12-04', '2026-12-10'], ...over,
});
const del = (date: string, litres: number, over: Partial<Delivery> = {}) => ({
  id: `${date}-${litres}`, farmId: 'f', buyerId: 'mama', buyerName: 'Mama', buyerType: 'household', date, litres, ratePerLitre: 60,
  rejectedLitres: 0, adjustmentKSh: 0, expectedAmount: litres * 60, amountPaid: 0, balance: 0, synced: true, createdAt: `${date}T07:00:00Z`, ...over,
} as Delivery);

describe('household delivery calendar', () => {
  const deliveries = [
    del('2026-12-02', 2), del('2026-12-03', 1), del('2026-12-03', 1.5), // two deliveries one day: added up
    del('2026-12-05', 2, { voidedAt: '2026-12-05T10:00:00Z' }), // voided: not counted
    del('2026-12-06', 2, { buyerId: 'other' }), // someone else
    del('2026-11-30', 2), // last month
  ];

  it('marks each day by hand: delivered, skipped, missed, not due', () => {
    const m = deliveryMonth(buyer(), deliveries, '2026-12-15', TODAY);
    const status = Object.fromEntries(m.days.map((d) => [d.date.slice(8), d.status]));
    expect(m.days).toHaveLength(31);
    expect(status['01']).toBe('none'); // before the customer started
    expect(status['02']).toBe('delivered');
    expect(m.days[2]).toEqual({ date: '2026-12-03', status: 'delivered', litres: 2.5 });
    expect(status['04']).toBe('skipped');
    expect(status['05']).toBe('missed'); // voided delivery
    expect(status['06']).toBe('missed');
    expect(status['07']).toBe('missed'); // today, nothing yet
    expect(status['08']).toBe('none'); // future
    expect(status['10']).toBe('skipped'); // skipped ahead of time
    expect(m).toMatchObject({ delivered: 2, skipped: 2, missed: 3, litres: 4.5, expectedLitres: 10 }); // 2 L × 5 due days
  });

  it('counts nothing as missed for on-demand customers, and no expected litres without a usual order', () => {
    const m = deliveryMonth(buyer({ deliverySchedule: 'on_demand', usualLitres: undefined }), deliveries, TODAY, TODAY);
    expect(m.missed).toBe(0);
    expect(m.expectedLitres).toBeNull();
  });

  it('toggles a skip, but never on a day with a delivery', () => {
    expect(toggleSkip(buyer(), '2026-12-06', false)).toEqual(['2026-12-04', '2026-12-06', '2026-12-10']);
    expect(toggleSkip(buyer(), '2026-12-04', false)).toEqual(['2026-12-10']);
    expect(toggleSkip(buyer(), '2026-12-02', true)).toEqual(['2026-12-04', '2026-12-10']);
  });

  it('leaves co-operatives out', () => {
    expect(calendarBuyers([buyer(), buyer({ id: 'c', type: 'cooperative' })]).map((b) => b.id)).toEqual(['mama']);
  });

  it('reads in both languages', () => {
    expect(DELIVERY_CALENDAR_COPY.en.summary(2, 2, 3)).toBe('2 delivered · 2 skipped · 3 missed');
    expect(DELIVERY_CALENDAR_COPY.en.litres(4.5, 10)).toBe('4.5 L delivered of about 10 L usual');
    expect(DELIVERY_CALENDAR_COPY.sw.weekdays).toHaveLength(7);
  });
});
