// The mastitis test log: California Mastitis Test (CMT) results, quarter by quarter. On every plan (milk safety).
//
// A test is a health record of type 'mastitis_test' with a score for each quarter (no new kind of record, no database
// change; workers can record it like any health record). Scores 1, 2 and 3 are positive; trace is worth watching.
// The log shows each tested cow's latest result, positive cows first, flags a quarter positive in two tests in a row,
// and lists milking cows with no test in the last 30 days. A positive test is a reason to talk to the vet, never a
// diagnosis or treatment advice.

import type { CmtScore, Cow, HealthEvent, Quarter } from '@/types';
import { addDays } from './dates';

export const QUARTERS: Quarter[] = ['fl', 'fr', 'rl', 'rr'];
export const CMT_SCORES: CmtScore[] = ['n', 't', '1', '2', '3'];
export const TEST_GAP_DAYS = 30;

export const isPositive = (score: CmtScore) => score === '1' || score === '2' || score === '3';
export const positiveQuarters = (cmt: Record<Quarter, CmtScore>) => QUARTERS.filter((q) => isPositive(cmt[q]));
export const traceQuarters = (cmt: Record<Quarter, CmtScore>) => QUARTERS.filter((q) => cmt[q] === 't');

type Test = HealthEvent & { cmt: Record<Quarter, CmtScore> };
const isTest = (e: HealthEvent): e is Test => e.type === 'mastitis_test' && Boolean(e.cmt);

export interface CowMastitis {
  cowId: string;
  cowTag: string;
  cowName?: string;
  date: string;
  cmt: Record<Quarter, CmtScore>;
  positive: Quarter[];
  trace: Quarter[];
  /** Positive in this test and in the cow's test before it. */
  repeated: Quarter[];
}

export interface MastitisLog {
  /** Each tested cow's latest result: positive cows first, then the most recent. */
  cows: CowMastitis[];
  /** Milking cows with no test in the last TEST_GAP_DAYS days. */
  untested: Pick<Cow, 'id' | 'tag' | 'name'>[];
}

export function mastitisLog(events: HealthEvent[], cows: Cow[], today: string): MastitisLog {
  const byCow = new Map<string, Test[]>();
  for (const e of events.filter(isTest).filter((e) => e.date <= today)) byCow.set(e.cowId, [...(byCow.get(e.cowId) ?? []), e]);

  const tested: CowMastitis[] = [...byCow.values()].map((tests) => {
    const [last, before] = tests.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
    const positive = positiveQuarters(last.cmt);
    return {
      cowId: last.cowId, cowTag: last.cowTag, cowName: last.cowName, date: last.date, cmt: last.cmt,
      positive, trace: traceQuarters(last.cmt),
      repeated: before ? positive.filter((q) => isPositive(before.cmt[q])) : [],
    };
  }).sort((a, b) => Number(b.positive.length > 0) - Number(a.positive.length > 0) || b.date.localeCompare(a.date));

  const since = addDays(today, -TEST_GAP_DAYS);
  const recent = new Set(tested.filter((c) => c.date > since).map((c) => c.cowId));
  const untested = cows.filter((c) => c.status === 'lactating' && !recent.has(c.id)).map(({ id, tag, name }) => ({ id, tag, name }));
  return { cows: tested, untested };
}
