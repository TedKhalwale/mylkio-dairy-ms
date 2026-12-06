import { describe, expect, it } from 'vitest';
import type { Cow, HealthEvent } from '@/types';
import { cowVaccinations, vaccinationCoverage, vaccineDisease } from '@/lib/vaccinations';

const TODAY = '2026-12-06';
let n = 0;
const vac = (cowId: string, date: string, medicineName: string, over: Partial<HealthEvent> = {}): HealthEvent => ({
  id: `v${++n}`, farmId: 'f', cowId, cowTag: cowId.toUpperCase(), date, type: 'vaccination', medicineName, createdAt: `${date}T08:00:00Z`, ...over,
});
const cow = (id: string, over: Partial<Cow> = {}): Cow => ({
  id, farmId: 'f', tag: id.toUpperCase(), breed: 'Friesian' as Cow['breed'], sex: 'female', status: 'lactating', isPregnant: false, parity: 1, createdAt: '2025-01-01', ...over,
});

describe('which disease a vaccine is for', () => {
  it('uses the disease picked, else reads the vaccine name', () => {
    expect(vaccineDisease({ vaccineFor: 'lsd', medicineName: 'FMD vaccine' })).toBe('lsd');
    expect(vaccineDisease({ medicineName: 'Foot and Mouth Disease (FMD) Vaccine' })).toBe('fmd');
    expect(vaccineDisease({ medicineName: 'Lumpivax' })).toBe('lsd');
    expect(vaccineDisease({ medicineName: 'Blanthax (anthrax and blackquarter)' })).toBe('anthrax');
    expect(vaccineDisease({ medicineName: 'ITM for East Coast Fever' })).toBe('ecf');
    expect(vaccineDisease({ medicineName: 'Something new' })).toBe('other');
    expect(vaccineDisease({})).toBe('other');
  });
});

describe('a cow\'s vaccinations', () => {
  it('keeps the latest per disease, and says whether the booster is due', () => {
    const events = [
      vac('a', '2026-01-10', 'FMD vaccine', { nextDueDate: '2026-07-10' }),
      vac('a', '2026-07-12', 'FMD vaccine', { nextDueDate: '2027-01-12' }),
      vac('a', '2026-03-01', 'Lumpy skin vaccine', { nextDueDate: '2026-12-01' }),
      vac('a', '2026-05-01', 'Anthrax spore vaccine'),
      vac('a', '2027-01-01', 'FMD vaccine'), // future-dated: ignored
      { ...vac('a', '2026-04-01', 'Albendazole'), type: 'deworming' as const }, // not a vaccination
    ];
    expect(cowVaccinations('a', events, TODAY)).toEqual([
      { disease: 'fmd', lastGiven: '2026-07-12', vaccine: 'FMD vaccine', nextDue: '2027-01-12', state: 'up_to_date' },
      { disease: 'lsd', lastGiven: '2026-03-01', vaccine: 'Lumpy skin vaccine', nextDue: '2026-12-01', state: 'due' },
      { disease: 'anthrax', lastGiven: '2026-05-01', vaccine: 'Anthrax spore vaccine', nextDue: null, state: 'no_booster_date' },
    ]);
    expect(cowVaccinations('b', events, TODAY)).toEqual([]);
  });
});

describe('the farm\'s vaccination status', () => {
  it('counts current animals per disease and lists the overdue ones', () => {
    const cows = [cow('a'), cow('b'), cow('c'), cow('d', { status: 'sold' })];
    const events = [
      vac('a', '2026-07-01', 'FMD', { nextDueDate: '2027-01-01' }),
      vac('b', '2026-01-01', 'FMD', { nextDueDate: '2026-07-01' }),
      vac('d', '2026-07-01', 'FMD', { nextDueDate: '2027-01-01' }), // sold: left out
      vac('c', '2026-06-01', 'LSD'),
    ];
    expect(vaccinationCoverage(cows, events, TODAY)).toEqual([
      { disease: 'fmd', upToDate: 1, due: ['B'], noBoosterDate: 0, herd: 3 },
      { disease: 'lsd', upToDate: 0, due: [], noBoosterDate: 1, herd: 3 },
    ]);
  });
});
