// Household delivery calendar. On every plan (a record of the farm's own sales, like the ledger).
//
// A household or other direct customer can have a usual daily order (`Buyer.usualLitres`) and days they asked for no
// milk (`Buyer.skippedDates`). Both live on the buyer record, so there is no new kind of record and no database change.
// For a month the calendar marks each day: delivered (litres from deliveries not voided), skipped, missed (a daily
// customer got nothing and did not skip), or not due (before the customer started, on-demand customers, and days not
// reached yet). Skips can be set ahead of time; a day with a delivery cannot be skipped.

import type { Buyer, Delivery } from '@/types';
import { addDays, monthRange, toFarmDate } from './dates';

export type DayStatus = 'delivered' | 'skipped' | 'missed' | 'none';

export interface CalendarDay { date: string; status: DayStatus; litres: number }

export interface DeliveryMonth {
  days: CalendarDay[];
  delivered: number;
  skipped: number;
  missed: number;
  litres: number;
  /** usualLitres × days due so far (delivered + missed), or null with no usual order. */
  expectedLitres: number | null;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Customers the calendar is for: everyone but co-operatives (their statements already cover each month). */
export const calendarBuyers = (buyers: Buyer[]) => buyers.filter((b) => b.type !== 'cooperative');

export function deliveryMonth(buyer: Buyer, deliveries: Delivery[], anyDayOfMonth: string, today: string): DeliveryMonth {
  const { from, to } = monthRange(anyDayOfMonth);
  const skips = new Set(buyer.skippedDates ?? []);
  const started = toFarmDate(buyer.createdAt);
  const daily = buyer.deliverySchedule !== 'on_demand';
  const byDay = new Map<string, number>();
  for (const d of deliveries) {
    if (d.buyerId === buyer.id && !d.voidedAt && d.date >= from && d.date <= to) byDay.set(d.date, (byDay.get(d.date) ?? 0) + d.litres);
  }
  const days: CalendarDay[] = [];
  for (let date = from; date <= to; date = addDays(date, 1)) {
    const litres = round1(byDay.get(date) ?? 0);
    const status: DayStatus = litres > 0 ? 'delivered'
      : skips.has(date) ? 'skipped'
      : daily && date >= started && date <= today ? 'missed'
      : 'none';
    days.push({ date, status, litres });
  }
  const count = (s: DayStatus) => days.filter((d) => d.status === s).length;
  const delivered = count('delivered');
  const missed = count('missed');
  return {
    days, delivered, missed, skipped: count('skipped'),
    litres: round1(days.reduce((s, d) => s + d.litres, 0)),
    expectedLitres: buyer.usualLitres ? round1(buyer.usualLitres * (delivered + missed)) : null,
  };
}

/** The buyer's skipped days with `date` added or removed (sorted). A day with a delivery is never skipped. */
export function toggleSkip(buyer: Buyer, date: string, hasDelivery: boolean): string[] {
  const skips = new Set(buyer.skippedDates ?? []);
  if (skips.has(date)) skips.delete(date);
  else if (!hasDelivery) skips.add(date);
  return [...skips].sort();
}
