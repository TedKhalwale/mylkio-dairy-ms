import { describe, expect, it } from 'vitest';
import type { ExpenseRecord, FodderStock } from '@/types';
import { drySeasonAhead, feedLeft, stockProblem, withCount } from '@/lib/fodder-stock';
import { FODDER_COPY } from '@/lib/fodder-copy';
import { canUse } from '@/lib/plans';

const expense = (date: string, quantity: number, over: Partial<ExpenseRecord> = {}): ExpenseRecord => ({
  id: `e-${date}-${quantity}`, farmId: 'f', date, category: 'feed', description: 'hay', amount: quantity * 400, paymentMethod: 'cash',
  feedType: 'hay', quantity, unit: 'bale', createdAt: `${date}T08:00:00Z`, ...over,
});
const hay: FodderStock = { feedType: 'hay', unit: 'bale', quantity: 60, countedOn: '2026-12-01', dailyUse: 3 };

describe('the dry season ahead', () => {
  it('is the one under way, else the next one (short dry Jan–Feb, cool dry Jun–Sep)', () => {
    expect(drySeasonAhead('2026-07-15')).toEqual({ id: 'long_dry', ends: '2026-09-30' });
    expect(drySeasonAhead('2026-03-10')).toEqual({ id: 'long_dry', ends: '2026-09-30' });
    expect(drySeasonAhead('2026-10-01')).toEqual({ id: 'short_dry', ends: '2027-02-28' });
    expect(drySeasonAhead('2026-01-05')).toEqual({ id: 'short_dry', ends: '2026-02-28' });
  });
});

describe('days of feed left', () => {
  const expenses = [
    expense('2026-12-03', 20),
    expense('2026-12-04', 5, { feedType: undefined, description: 'Rhodes hay' }), // older record: type read from the description
    expense('2026-12-01', 15), // the count day: already in the count
    expense('2026-12-05', 10, { voidedAt: 'x' } as Partial<ExpenseRecord>),
    expense('2026-12-05', 4, { unit: 'bag' }), // another unit
    expense('2026-12-05', 8, { feedType: 'silage' }), // another feed
    expense('2026-12-09', 30), // after today
  ];

  it('works the store out by hand: count + bought since − daily use, against the dry season', () => {
    const l = feedLeft(hay, expenses, '2026-12-07');
    expect(l.bought).toBe(25);
    expect(l.inStore).toBe(67); // 60 + 25 − 3 × 6
    expect(l.daysLeft).toBe(22);
    expect(l.runsOutOn).toBe('2026-12-29');
    expect(l.dry).toEqual({ id: 'short_dry', ends: '2027-02-28' });
    expect(l.shortDays).toBe(61);
    expect(l.needed).toBe(183);
    expect(l.stale).toBe(false);
  });

  it('says it lasts when the store reaches past the end of the dry season', () => {
    const l = feedLeft({ ...hay, quantity: 200, dailyUse: 1, countedOn: '2026-12-07' }, [], '2026-12-07');
    expect(l.daysLeft).toBe(200);
    expect(l.shortDays).toBe(0);
    expect(l.needed).toBe(0);
  });

  it('never goes below zero, and flags an old count', () => {
    const l = feedLeft({ ...hay, quantity: 10, countedOn: '2026-11-01' }, [], '2026-12-07');
    expect(l.inStore).toBe(0);
    expect(l.daysLeft).toBe(0);
    expect(l.runsOutOn).toBe('2026-12-07');
    expect(l.stale).toBe(true);
    expect(l.daysSinceCount).toBe(36);
  });
});

describe('saving a count', () => {
  it('needs a quantity of 0 or more, a daily use above 0 and a date not in the future', () => {
    expect(stockProblem(hay, '2026-12-07')).toBeNull();
    expect(stockProblem({ ...hay, quantity: 0 }, '2026-12-07')).toBeNull();
    expect(stockProblem({ ...hay, quantity: NaN }, '2026-12-07')).toBe('quantity');
    expect(stockProblem({ ...hay, quantity: -1 }, '2026-12-07')).toBe('quantity');
    expect(stockProblem({ ...hay, dailyUse: 0 }, '2026-12-07')).toBe('dailyUse');
    expect(stockProblem({ ...hay, countedOn: '2026-12-08' }, '2026-12-07')).toBe('date');
  });

  it('keeps one count per feed: a new count replaces the old one', () => {
    const silage: FodderStock = { feedType: 'silage', unit: 'kg', quantity: 900, countedOn: '2026-12-01', dailyUse: 40 };
    const list = withCount(withCount(undefined, hay), silage);
    expect(withCount(list, { ...hay, quantity: 80 })).toEqual([silage, { ...hay, quantity: 80 }]);
  });
});

describe('the plan and the wording', () => {
  const live = (plan: string) => ({ plan, status: 'active', renewsAt: new Date(Date.now() + 5 * 86_400_000).toISOString() });

  it('is Farmer and up', () => {
    expect(canUse(live('starter'), 'fodderStock')).toBe(false);
    expect(canUse(live('farmer'), 'fodderStock')).toBe(true);
    expect(canUse(live('farm_pro'), 'fodderStock')).toBe(true);
  });

  it('writes quantities in both languages', () => {
    expect(FODDER_COPY.en.qty(1, 'bale')).toBe('1 bale');
    expect(FODDER_COPY.en.qty(67, 'bale')).toBe('67 bales');
    expect(FODDER_COPY.en.qty(2.5, 'kg')).toBe('2.5 kg');
    expect(FODDER_COPY.sw.qty(67, 'bale')).toBe('robota 67');
    expect(FODDER_COPY.en.short(FODDER_COPY.en.dry.short_dry, 61, '183 bales')).toContain('Short by 61 days');
  });
});
