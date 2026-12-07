// Calf weights and weaning. On every plan (these are records, and records are never locked).
//
// A weighing is a health record of type 'weighing' with `weightKg`; weaning is a health record of type 'weaning' on
// the day the calf came off milk. No new kind of record and no database change, and workers can record both, like any
// health record. For each calf (status 'calf') the card shows its age, the last weight, how fast it is growing
// (average daily gain from the first weighing to the last, in grams a day), and whether and when it was weaned.
// Two plain flags: a calf that weighed less than at the weighing before, and a calf not weighed for 30 days. No target
// weights and no feeding advice.

import type { Cow, HealthEvent, HealthEventType } from '@/types';
import { addDays, daysBetween } from './dates';

export const WEIGH_GAP_DAYS = 30;
/** Health record types that are not about medicine (the health lists show no medicine line for them). */
export const NOT_MEDICINE: ReadonlySet<HealthEventType> = new Set<HealthEventType>(['mastitis_test', 'weighing', 'weaning']);

export interface Weighing { date: string; kg: number }

export interface CalfGrowth {
  cow: Pick<Cow, 'id' | 'tag' | 'name' | 'sex'>;
  /** Whole days since birth, or null when no date of birth is recorded. */
  ageDays: number | null;
  weighings: Weighing[];
  last: Weighing | null;
  /** Average daily gain from the first weighing to the last, in grams a day (null until two weighings on different days). */
  gainPerDay: number | null;
  /** Kg lost since the weighing before the last (null when it did not lose weight). */
  lost: number | null;
  weanedOn: string | null;
  /** No weighing in the last WEIGH_GAP_DAYS days (or never). */
  due: boolean;
}

const forCow = (events: HealthEvent[], cowId: string, type: HealthEventType, today: string) =>
  events.filter((e) => e.cowId === cowId && e.type === type && e.date <= today);

export function calfGrowth(cows: Cow[], events: HealthEvent[], today: string): CalfGrowth[] {
  return cows
    .filter((c) => c.status === 'calf')
    .map((cow) => {
      const weighings = forCow(events, cow.id, 'weighing', today)
        .filter((e) => typeof e.weightKg === 'number' && e.weightKg > 0)
        .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt))
        .map((e) => ({ date: e.date, kg: e.weightKg as number }));
      const first = weighings[0];
      const last = weighings[weighings.length - 1] ?? null;
      const before = weighings[weighings.length - 2];
      const span = first && last ? daysBetween(first.date, last.date) : 0;
      const weaning = forCow(events, cow.id, 'weaning', today).sort((a, b) => b.date.localeCompare(a.date))[0];
      return {
        cow: { id: cow.id, tag: cow.tag, name: cow.name, sex: cow.sex },
        ageDays: cow.dob ? daysBetween(cow.dob, today) : null,
        weighings,
        last,
        gainPerDay: span > 0 ? Math.round(((last.kg - first.kg) / span) * 1000) : null,
        lost: before && last && last.kg < before.kg ? Math.round((before.kg - last.kg) * 10) / 10 : null,
        weanedOn: weaning?.date ?? null,
        due: !last || last.date <= addDays(today, -WEIGH_GAP_DAYS),
      };
    })
    // Youngest first: they change fastest.
    .sort((a, b) => (a.ageDays ?? Infinity) - (b.ageDays ?? Infinity) || a.cow.tag.localeCompare(b.cow.tag));
}

/** Why a calf record cannot be saved, or null. A weight, or weaning, or both. */
export function calfRecordProblem(r: { weightKg: number | null; weaned: boolean; date: string }, today: string): 'nothing' | 'weight' | 'date' | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(r.date) || r.date > today) return 'date';
  if (r.weightKg !== null && !(r.weightKg > 0 && r.weightKg < 2000)) return 'weight';
  if (r.weightKg === null && !r.weaned) return 'nothing';
  return null;
}
