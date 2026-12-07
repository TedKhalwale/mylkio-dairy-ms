// Fodder stock and "days of feed left", for the dry season. Farmer and up.
//
// The farmer counts a feed in store (say 60 bales of hay on 1 December) and says how much the herd uses a day (3 bales).
// Today's stock is estimated as: the count, plus the same feed bought since (feed expenses with that feed type and the
// same unit, voided ones left out), less the daily use for each day since the count. Never below zero.
// Days left = what is in store / daily use. It is compared with the end of the dry season now or next (the seasonal
// calendar's usual Kenyan pattern: short dry January–February, cool dry June–September), so the farmer sees in time
// whether the store will last, and about how much more to buy or conserve. Estimates only: no ration advice.

import type { ExpenseRecord, FodderStock } from '@/types';
import { addDays, daysBetween, monthRange } from './dates';
import { feedTypeOf } from './feed-cost';
import { seasonForMonth, type SeasonId } from './vet/seasonal';

/** A count older than this is flagged: estimates drift, so ask for a fresh count. */
export const STALE_COUNT_DAYS = 30;

export type DrySeasonId = Extract<SeasonId, 'short_dry' | 'long_dry'>;
const DRY: SeasonId[] = ['short_dry', 'long_dry'];

/** The dry season under way on `today`, else the next one: its id and last day. */
export function drySeasonAhead(today: string): { id: DrySeasonId; ends: string } {
  let year = Number(today.slice(0, 4));
  let month = Number(today.slice(5, 7));
  for (let i = 0; i < 12; i++) {
    const season = seasonForMonth(month);
    if (DRY.includes(season.id)) {
      const last = season.months[season.months.length - 1];
      return { id: season.id as DrySeasonId, ends: monthRange(`${year}-${String(last).padStart(2, '0')}-01`).to };
    }
    month += 1;
    if (month > 12) { month = 1; year += 1; }
  }
  throw new Error('no dry season in the calendar');
}

export interface FeedLeft {
  stock: FodderStock;
  /** Bought since the count, same feed and unit. */
  bought: number;
  /** Estimated in store today, one decimal, never below zero. */
  inStore: number;
  daysLeft: number;
  runsOutOn: string;
  daysSinceCount: number;
  stale: boolean;
  dry: { id: DrySeasonId; ends: string };
  /** Days the store falls short of the end of that dry season (0 when it lasts). */
  shortDays: number;
  /** About how much more of this feed that is, in its unit (rounded up). */
  needed: number;
}

const counted = (e: ExpenseRecord) => !(e as { voidedAt?: string }).voidedAt;

export function feedLeft(stock: FodderStock, expenses: ExpenseRecord[], today: string): FeedLeft {
  const bought = expenses
    .filter((e) => counted(e) && e.category === 'feed' && feedTypeOf(e) === stock.feedType && e.unit === stock.unit
      && (e.quantity ?? 0) > 0 && e.date > stock.countedOn && e.date <= today) // a count already includes that day's buying
    .reduce((s, e) => s + (e.quantity ?? 0), 0);
  const daysSinceCount = Math.max(0, daysBetween(stock.countedOn, today));
  const inStore = Math.max(0, Math.round((stock.quantity + bought - stock.dailyUse * daysSinceCount) * 10) / 10);
  const daysLeft = Math.floor(inStore / stock.dailyUse);
  const runsOutOn = addDays(today, daysLeft);
  const dry = drySeasonAhead(today);
  const shortDays = Math.max(0, daysBetween(runsOutOn, dry.ends));
  return {
    stock, bought, inStore, daysLeft, runsOutOn, daysSinceCount,
    stale: daysSinceCount > STALE_COUNT_DAYS,
    dry, shortDays,
    needed: Math.ceil(shortDays * stock.dailyUse),
  };
}

/** Why a count cannot be saved, or null when it can. */
export function stockProblem(s: Pick<FodderStock, 'quantity' | 'dailyUse' | 'countedOn'>, today: string): 'quantity' | 'dailyUse' | 'date' | null {
  if (!(s.quantity >= 0) || !Number.isFinite(s.quantity)) return 'quantity';
  if (!(s.dailyUse > 0) || !Number.isFinite(s.dailyUse)) return 'dailyUse';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.countedOn) || s.countedOn > today) return 'date';
  return null;
}

/** The farm's stock list with this count in place of any earlier count of the same feed. */
export const withCount = (list: FodderStock[] | undefined, stock: FodderStock) =>
  [...(list ?? []).filter((s) => s.feedType !== stock.feedType), stock];
