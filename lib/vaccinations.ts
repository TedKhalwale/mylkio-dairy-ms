// Vaccinations by disease: for each cow, when she was last vaccinated against each disease and whether the booster is
// due, and for the farm, how many cows are up to date. On every plan.
//
// Rules:
//   * A vaccination is a health record of type "vaccination". Its disease is the one picked on the form, or, for older
//     records, read from the vaccine name ("FMD", "Lumpy skin", "Anthrax", ...), else "other".
//   * Mylkio sets no vaccine intervals: a cow is up to date while the next-due date entered (by the farmer, from the
//     vet or the label) has not passed; overdue once it has; and "no booster date" when none was entered.
//   * Only the latest vaccination for a disease counts. Sold, dead and archived animals are left out of the farm view.

import type { Cow, HealthEvent, VaccineDisease } from '@/types';

export const VACCINE_DISEASES: VaccineDisease[] = ['fmd', 'lsd', 'anthrax', 'blackquarter', 'brucellosis', 'ecf', 'rvf', 'other'];

const KEYWORDS: [VaccineDisease, RegExp][] = [
  ['fmd', /\bfmd\b|foot[\s-]*(and|&)?[\s-]*mouth|miguu na midomo/i],
  ['lsd', /\blsd\b|lump|ngozi/i],
  ['anthrax', /anthrax|kimeta/i],
  ['blackquarter', /black\s*quarter|blackleg|\bbq\b/i],
  ['brucellosis', /brucell|\bs19\b|rb51/i],
  ['ecf', /\becf\b|east coast fever|itm|ndigana/i],
  ['rvf', /\brvf\b|rift valley/i],
];

/** The disease a vaccination is for: the one recorded, else read from the vaccine name. */
export function vaccineDisease(event: Pick<HealthEvent, 'vaccineFor' | 'medicineName'>): VaccineDisease {
  if (event.vaccineFor) return event.vaccineFor;
  return KEYWORDS.find(([, re]) => re.test(event.medicineName ?? ''))?.[0] ?? 'other';
}

export type VaccineState = 'up_to_date' | 'due' | 'no_booster_date';

export interface CowVaccination {
  disease: VaccineDisease;
  lastGiven: string;
  vaccine?: string;
  nextDue: string | null;
  state: VaccineState;
}

const stateOf = (nextDue: string | null, today: string): VaccineState =>
  !nextDue ? 'no_booster_date' : nextDue < today ? 'due' : 'up_to_date';

/** One line per disease for a cow: her latest vaccination against it. Diseases in the fixed order above. */
export function cowVaccinations(cowId: string, events: readonly HealthEvent[], today: string): CowVaccination[] {
  const latest = new Map<VaccineDisease, HealthEvent>();
  for (const e of events) {
    if (e.cowId !== cowId || e.type !== 'vaccination' || e.date > today) continue;
    const d = vaccineDisease(e);
    const cur = latest.get(d);
    if (!cur || e.date > cur.date || (e.date === cur.date && e.createdAt > cur.createdAt)) latest.set(d, e);
  }
  return VACCINE_DISEASES.filter((d) => latest.has(d)).map((d) => {
    const e = latest.get(d)!;
    const nextDue = e.nextDueDate || null;
    return { disease: d, lastGiven: e.date, vaccine: e.medicineName, nextDue, state: stateOf(nextDue, today) };
  });
}

export interface DiseaseCoverage {
  disease: VaccineDisease;
  upToDate: number;
  /** Cows whose booster date has passed, by tag. */
  due: string[];
  noBoosterDate: number;
  /** Animals in the herd now. */
  herd: number;
}

const GONE = new Set(['sold', 'deceased', 'archived']);

/** For each disease the farm has vaccinated against, how many of the current animals are covered. */
export function vaccinationCoverage(cows: readonly Cow[], events: readonly HealthEvent[], today: string): DiseaseCoverage[] {
  const herd = cows.filter((c) => !GONE.has(c.status));
  const rows = new Map<VaccineDisease, DiseaseCoverage>();
  for (const cow of herd) {
    for (const v of cowVaccinations(cow.id, events, today)) {
      const row = rows.get(v.disease) ?? { disease: v.disease, upToDate: 0, due: [], noBoosterDate: 0, herd: herd.length };
      if (v.state === 'up_to_date') row.upToDate += 1;
      if (v.state === 'due') row.due.push(cow.tag);
      if (v.state === 'no_booster_date') row.noBoosterDate += 1;
      rows.set(v.disease, row);
    }
  }
  return VACCINE_DISEASES.filter((d) => rows.has(d)).map((d) => rows.get(d)!);
}
