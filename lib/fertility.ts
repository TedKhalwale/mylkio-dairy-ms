// Fertility flags, days open and the calving interval, worked out from the breeding records the farmer already enters.
//
// Two flags (each shown in "Needs your attention" for a cow, at most one of each kind per cow):
//   * Not served: she calved NOT_SERVED_DAYS or more ago, is not recorded as pregnant, and has no insemination since
//     that calving. A new insemination closes it.
//   * Repeat service: she has had REPEAT_SERVICE_COUNT or more inseminations since her last calving and no positive
//     pregnancy check. A positive pregnancy check closes it.
// A heifer that has never calved is left out of both (there is no calving to count from), and so is a cow that has
// been sold, has died or is archived.
//
// Days open = the days from her last calving to the insemination that led to a positive pregnancy check, or to today if
// she is not pregnant. Calving interval = the days between her two most recent calvings. A stillbirth counts as a
// calving and an abortion does not, matching `planCalving` (lib/herd-care.ts). Each figure is shown only when the
// records allow it.
//
// The thresholds are named constants to be confirmed with a vet before the pilot. The wording describes what the
// records show and suggests watching for heat, asking the inseminator, or asking a vet to examine the cow; it never
// names a diagnosis or a medicine.
//
// The breeding helper adds two more, worked out from her latest insemination (heifers included):
//   * Heat watch: HEAT_RETURN_FROM to HEAT_RETURN_TO days after it (shown from HEAT_WATCH_LEAD days before), with no
//     pregnancy check, calving or later insemination since. If she comes on heat then, the service did not hold.
//   * Pregnancy check due: CHECK_DUE_DAYS or more after it, with no pregnancy check since (until CHECK_DUE_UNTIL days).
// Both are skipped when the service itself is marked with a result or her profile says she is pregnant. Calving and dry-off
// reminders already exist (planProjection in lib/herd-care.ts), so they are not repeated here.
//
// A flag is worked out from the records, so it closes by itself when the records change; its id names the service, so a
// dismiss lasts only for that service.

import type { BreedingEvent, Cow } from '@/types';
import { addDays, daysBetween } from './dates';

export const NOT_SERVED_DAYS = 90;
export const REPEAT_SERVICE_COUNT = 3;
/** A cow that did not hold usually returns to heat about 21 days after service. */
export const HEAT_RETURN_FROM = 18;
export const HEAT_RETURN_TO = 24;
/** The heat watch shows this many days before the window opens, so the farmer is ready. */
export const HEAT_WATCH_LEAD = 2;
/** When to ask for a pregnancy check after service, and when to stop asking. */
export const CHECK_DUE_DAYS = 60;
export const CHECK_DUE_UNTIL = 150;
/** Results needed before a success rate is shown for an inseminator or bull. */
export const MIN_RESULTS_FOR_RATE = 3;

const GONE = new Set(['sold', 'deceased', 'archived']);

/** Calving dates (live birth or stillbirth), oldest first. An abortion is not a calving. */
export function calvingDates(cowId: string, breeding: BreedingEvent[]): string[] {
  return breeding
    .filter((b) => b.cowId === cowId && b.type === 'calving' && b.calvingOutcome !== 'aborted')
    .map((b) => b.date)
    .sort();
}

export interface FertilityFacts {
  /** Null for a cow with no calving recorded (a heifer, or a cow whose calvings were never entered). */
  lastCalving: string | null;
  daysSinceCalving: number | null;
  /** Inseminations after her last calving. */
  servicesSinceCalving: number;
  pregnant: boolean;
  daysOpen: number | null;
  calvingIntervalDays: number | null;
}

export function fertilityFacts(cow: Pick<Cow, 'id' | 'isPregnant'>, breeding: BreedingEvent[], today: string): FertilityFacts {
  const mine = breeding.filter((b) => b.cowId === cow.id && b.date <= today);
  const calvings = calvingDates(cow.id, mine);
  const lastCalving = calvings.length ? calvings[calvings.length - 1] : null;
  const calvingIntervalDays = calvings.length >= 2 ? daysBetween(calvings[calvings.length - 2], calvings[calvings.length - 1]) : null;
  if (!lastCalving) {
    return { lastCalving: null, daysSinceCalving: null, servicesSinceCalving: 0, pregnant: cow.isPregnant, daysOpen: null, calvingIntervalDays };
  }

  const after = mine.filter((b) => b.date > lastCalving);
  const services = after.filter((b) => b.type === 'insemination');
  const aborted = after.filter((b) => b.type === 'calving' && b.calvingOutcome === 'aborted').map((b) => b.date);
  // The latest positive result (on a pregnancy check or on the insemination itself) not followed by an abortion.
  const positives = after
    .filter((b) => (b.type === 'pregnancy_check' || b.type === 'insemination') && b.pregnancyResult === 'positive' && !aborted.some((d) => d >= b.date))
    .sort((a, b) => a.date.localeCompare(b.date));
  const confirmed = positives.length ? positives[positives.length - 1] : null;
  const pregnant = Boolean(confirmed) || cow.isPregnant;

  let daysOpen: number | null;
  if (!pregnant) {
    daysOpen = daysBetween(lastCalving, today);
  } else if (confirmed) {
    const conception = confirmed.type === 'insemination'
      ? confirmed.date
      : services.filter((s) => s.date <= confirmed.date).map((s) => s.date).sort().pop();
    daysOpen = conception ? Math.max(0, daysBetween(lastCalving, conception)) : null;
  } else {
    daysOpen = null; // marked pregnant on her profile, but no record says which insemination
  }

  return { lastCalving, daysSinceCalving: daysBetween(lastCalving, today), servicesSinceCalving: services.length, pregnant, daysOpen, calvingIntervalDays };
}

export type FertilityFlagKind = 'not_served' | 'repeat_service' | 'heat_watch' | 'check_due';

export interface FertilityFlag {
  /** Stable id, also used to remember a dismiss or snooze. */
  id: string;
  kind: FertilityFlagKind;
  cowId: string;
  cowTag: string;
  cowName?: string;
  daysSinceCalving: number;
  services: number;
  /** Heat watch and pregnancy check: the insemination it follows, and the days since it. */
  serviceDate?: string;
  daysSinceService?: number;
  /** Heat watch: when she may come back on heat. */
  watchFrom?: string;
  watchTo?: string;
}

/** Her latest insemination, if nothing since says how it went (no check, calving or later service). */
function openService(cow: Pick<Cow, 'id' | 'isPregnant'>, breeding: BreedingEvent[], today: string): BreedingEvent | null {
  if (cow.isPregnant) return null;
  const mine = breeding.filter((b) => b.cowId === cow.id && b.date <= today);
  const last = mine.filter((b) => b.type === 'insemination').sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt)).pop();
  if (!last || last.pregnancyResult === 'positive' || last.pregnancyResult === 'negative') return null;
  const since = mine.some((b) => b.id !== last.id && b.date >= last.date && (b.type === 'pregnancy_check' || b.type === 'calving'));
  return since ? null : last;
}

/** The open fertility flags, one of each kind per cow at most, "not served" cows first. */
export function fertilityFlags(input: { cows: Cow[]; breeding: BreedingEvent[]; today: string }): FertilityFlag[] {
  const { cows, breeding, today } = input;
  const flags: FertilityFlag[] = [];
  for (const cow of cows) {
    if (cow.sex !== 'female' || GONE.has(cow.status) || cow.status === 'calf') continue;
    const service = openService(cow, breeding, today);
    if (service) {
      const days = daysBetween(service.date, today);
      const base = { cowId: cow.id, cowTag: cow.tag, cowName: cow.name, daysSinceCalving: 0, services: 0, serviceDate: service.date, daysSinceService: days };
      if (days >= HEAT_RETURN_FROM - HEAT_WATCH_LEAD && days <= HEAT_RETURN_TO) {
        flags.push({ ...base, id: `fert-heat:${cow.id}:${service.date}`, kind: 'heat_watch', watchFrom: addDays(service.date, HEAT_RETURN_FROM), watchTo: addDays(service.date, HEAT_RETURN_TO) });
      }
      if (days >= CHECK_DUE_DAYS && days <= CHECK_DUE_UNTIL) flags.push({ ...base, id: `fert-check:${cow.id}:${service.date}`, kind: 'check_due' });
    }
    const f = fertilityFacts(cow, breeding, today);
    if (f.lastCalving === null || f.daysSinceCalving === null || f.pregnant) continue;
    const base = { cowId: cow.id, cowTag: cow.tag, cowName: cow.name, daysSinceCalving: f.daysSinceCalving, services: f.servicesSinceCalving };
    if (f.servicesSinceCalving === 0 && f.daysSinceCalving >= NOT_SERVED_DAYS) flags.push({ ...base, id: `fert-not:${cow.id}`, kind: 'not_served' });
    if (f.servicesSinceCalving >= REPEAT_SERVICE_COUNT) flags.push({ ...base, id: `fert-rep:${cow.id}`, kind: 'repeat_service' });
  }
  const order: Record<FertilityFlagKind, number> = { heat_watch: 0, check_due: 1, not_served: 2, repeat_service: 3 };
  return flags.sort((a, b) => order[a.kind] - order[b.kind] || b.daysSinceCalving - a.daysSinceCalving || a.cowTag.localeCompare(b.cowTag));
}

// ───────────── Which services hold ─────────────

export type ServiceResult = 'held' | 'not_held' | 'unknown';

/**
 * How one insemination turned out, from what was recorded after it (and before her next insemination):
 * held when it was marked positive, a later pregnancy check was positive, or she calved 260–300 days later;
 * not held when a later check was negative, or she was served again within 120 days; otherwise unknown.
 */
export function serviceResult(service: BreedingEvent, breeding: BreedingEvent[]): ServiceResult {
  if (service.pregnancyResult === 'positive') return 'held';
  if (service.pregnancyResult === 'negative') return 'not_held';
  const mine = breeding.filter((b) => b.cowId === service.cowId && b.id !== service.id && b.date >= service.date);
  const next = mine.filter((b) => b.type === 'insemination' && b.date > service.date).map((b) => b.date).sort()[0];
  const before = mine.filter((b) => !next || b.date < next);
  const checks = before.filter((b) => b.type === 'pregnancy_check');
  if (checks.some((c) => c.pregnancyResult === 'positive')) return 'held';
  const calved = mine.some((b) => b.type === 'calving' && b.calvingOutcome !== 'aborted' && daysBetween(service.date, b.date) >= 260 && daysBetween(service.date, b.date) <= 300);
  if (calved) return 'held';
  if (checks.some((c) => c.pregnancyResult === 'negative')) return 'not_held';
  if (next && daysBetween(service.date, next) <= 120) return 'not_held';
  return 'unknown';
}

export interface ServiceSourceRow {
  /** The inseminator or bull as first written, or null when the record names none. */
  name: string | null;
  services: number;
  held: number;
  notHeld: number;
  /** Whole percent of known results that held, or null with fewer than MIN_RESULTS_FOR_RATE known results. */
  ratePercent: number | null;
}

export interface ServiceSuccess {
  rows: ServiceSourceRow[];
  held: number;
  known: number;
  /** Services per pregnancy over the known results (one decimal), or null when none held. */
  servicesPerPregnancy: number | null;
}

/** Success by inseminator or bull ("sire or provider" on the record; spelling and spaces ignored), most used first. */
export function serviceSuccess(breeding: BreedingEvent[], today: string): ServiceSuccess {
  const groups = new Map<string, ServiceSourceRow>();
  let held = 0;
  let known = 0;
  for (const s of breeding.filter((b) => b.type === 'insemination' && b.date <= today)) {
    const raw = (s.sireOrProvider ?? '').trim().replace(/\s+/g, ' ');
    const key = raw.toLowerCase();
    const row = groups.get(key) ?? { name: raw || null, services: 0, held: 0, notHeld: 0, ratePercent: null };
    const result = serviceResult(s, breeding);
    row.services += 1;
    if (result === 'held') { row.held += 1; held += 1; known += 1; }
    if (result === 'not_held') { row.notHeld += 1; known += 1; }
    groups.set(key, row);
  }
  const rows = [...groups.values()].map((r) => {
    const k = r.held + r.notHeld;
    return { ...r, ratePercent: k >= MIN_RESULTS_FOR_RATE ? Math.round((r.held / k) * 100) : null };
  }).sort((a, b) => b.services - a.services || (a.name ?? '~').localeCompare(b.name ?? '~'));
  return { rows, held, known, servicesPerPregnancy: held > 0 ? Math.round((known / held) * 10) / 10 : null };
}
