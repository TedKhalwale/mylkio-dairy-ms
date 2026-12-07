// Activity by person: what each person on the farm saved in a period. Farm Pro and up (with team logins); owners and
// managers.
//
// Built on the phone from the name stamped on each record when it is saved (`recordedBy`): milk, health and breeding
// records (since the weekly summary) and deliveries, payments and expenses (since this report). Records saved before a
// kind was stamped have no name; they are counted once, as "not known", so the totals still add up. A record counts on
// the day it was saved (Africa/Nairobi), not the day it is about. Voided records are counted apart, as voided: who voided
// them is not stamped. No database change: the server's `updated_by` is not on the phone's copy of a record.

import type { BreedingEvent, Delivery, ExpenseRecord, HealthEvent, MilkEntry, PaymentRecord, RecordedBy } from '@/types';
import { type DateRange, toFarmDate } from './dates';

export const ACTIVITY_KINDS = ['milk', 'health', 'breeding', 'deliveries', 'payments', 'expenses'] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

export interface ActivityRecords {
  milk: MilkEntry[];
  health: HealthEvent[];
  breeding: BreedingEvent[];
  deliveries: Delivery[];
  payments: PaymentRecord[];
  expenses: ExpenseRecord[];
}

export interface ActivityItem { kind: ActivityKind; id: string; date: string; savedOn: string; createdAt: string; voided: boolean; record: unknown }

export interface PersonActivity {
  /** null for records saved before names were stamped. */
  person: RecordedBy | null;
  counts: Record<ActivityKind, number>;
  total: number;
  voided: number;
  /** Newest first. */
  items: ActivityItem[];
}

type Stamped = { id: string; date: string; createdAt: string; recordedBy?: RecordedBy; voidedAt?: string; source?: string };

const zero = (): Record<ActivityKind, number> => ({ milk: 0, health: 0, breeding: 0, deliveries: 0, payments: 0, expenses: 0 });

export function activityByPerson(records: ActivityRecords, range: DateRange): PersonActivity[] {
  const people = new Map<string, PersonActivity>();
  for (const kind of ACTIVITY_KINDS) {
    for (const r of records[kind] as Stamped[]) {
      // A receipt taken at delivery is part of that delivery, not a second thing someone did.
      if (kind === 'payments' && r.source === 'delivery') continue;
      const savedOn = toFarmDate(r.createdAt);
      if (savedOn < range.from || savedOn > range.to) continue;
      const key = r.recordedBy?.id ?? '';
      const row = people.get(key) ?? { person: r.recordedBy ? { id: r.recordedBy.id, name: r.recordedBy.name } : null, counts: zero(), total: 0, voided: 0, items: [] };
      const voided = Boolean(r.voidedAt);
      if (voided) row.voided += 1; else { row.counts[kind] += 1; row.total += 1; }
      row.items.push({ kind, id: r.id, date: r.date, savedOn, createdAt: r.createdAt, voided, record: r });
      people.set(key, row);
    }
  }
  for (const row of people.values()) row.items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  // Most active first; "not known" last.
  return [...people.values()].sort((a, b) => Number(!a.person) - Number(!b.person) || b.total - a.total || (a.person?.name ?? '').localeCompare(b.person?.name ?? ''));
}
