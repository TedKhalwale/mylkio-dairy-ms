// Medicines: when a treated cow's milk is safe to sell again, and a log of which medicine batches were used, where
// they were bought and whether they had expired. On every plan, because it is about milk safety.
//
// Rules:
//   * Withdrawal runs from the treatment date to its end date, inclusive (lib/herd-care.ts), so milk is safe to sell
//     from the day after the end date.
//   * Mylkio never suggests a withdrawal period: the farmer copies it from the medicine label or the vet's instruction.
//   * The batch log groups treatments by medicine name and batch number (case and spaces ignored), so a bad batch can be
//     traced to every cow it went into and reported, with where it was bought.
//   * A medicine is flagged as expired when it was given after its expiry date.

import type { HealthEvent } from '@/types';
import { addDays } from './dates';

/** The first day the milk is safe to sell, or null when the treatment has no withdrawal. */
export const milkSafeFrom = (event: Pick<HealthEvent, 'withdrawalEndDate'>): string | null =>
  event.withdrawalEndDate ? addDays(event.withdrawalEndDate, 1) : null;

/** True when the medicine was given after the expiry date recorded for it. */
export const givenAfterExpiry = (event: Pick<HealthEvent, 'date' | 'expiryDate'>): boolean =>
  Boolean(event.expiryDate) && event.date > (event.expiryDate as string);

export interface MedicineBatch {
  medicine: string;
  batch: string | null;
  boughtFrom: string | null;
  expiryDate: string | null;
  uses: number;
  cows: string[];
  firstUsed: string;
  lastUsed: string;
  /** Some use was after the recorded expiry date. */
  usedAfterExpiry: boolean;
}

const clean = (s: string | undefined) => (s ?? '').trim().replace(/\s+/g, ' ');

/** Every medicine and batch used, most recently used first. Records without a medicine name are left out. */
export function medicineLog(events: readonly HealthEvent[]): MedicineBatch[] {
  const groups = new Map<string, MedicineBatch>();
  for (const e of events) {
    const medicine = clean(e.medicineName);
    if (!medicine) continue;
    const batch = clean(e.batchNumber).toUpperCase() || null;
    const key = `${medicine.toLowerCase()}|${batch ?? ''}`;
    const g = groups.get(key) ?? { medicine, batch, boughtFrom: null, expiryDate: null, uses: 0, cows: [], firstUsed: e.date, lastUsed: e.date, usedAfterExpiry: false };
    g.uses += 1;
    if (!g.cows.includes(e.cowTag)) g.cows.push(e.cowTag);
    if (e.date < g.firstUsed) g.firstUsed = e.date;
    if (e.date > g.lastUsed) g.lastUsed = e.date;
    g.boughtFrom = g.boughtFrom ?? (clean(e.boughtFrom) || null);
    g.expiryDate = g.expiryDate ?? (e.expiryDate || null);
    g.usedAfterExpiry = g.usedAfterExpiry || givenAfterExpiry(e);
    groups.set(key, g);
  }
  // A batch's expiry is often typed once; any use of that batch after it counts.
  for (const g of groups.values()) if (g.expiryDate && g.batch && g.lastUsed > g.expiryDate) g.usedAfterExpiry = true;
  return [...groups.values()].sort((a, b) => b.lastUsed.localeCompare(a.lastUsed) || a.medicine.localeCompare(b.medicine));
}
