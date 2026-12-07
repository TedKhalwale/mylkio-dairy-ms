import { describe, expect, it } from 'vitest';
import type { Cow, HealthEvent } from '@/types';
import { calfGrowth, calfRecordProblem } from '@/lib/calves';
import { CALF_COPY } from '@/lib/calf-copy';
import { healthTypeLabel } from '@/lib/herd-care';

const TODAY = '2026-12-07';
const cow = (id: string, status: Cow['status'], dob?: string) => ({ id, tag: id.toUpperCase(), status, sex: 'female', dob } as Cow);
const rec = (cowId: string, date: string, type: HealthEvent['type'], weightKg?: number): HealthEvent => ({
  id: `${cowId}-${type}-${date}`, farmId: 'f', cowId, cowTag: cowId.toUpperCase(), date, type, weightKg, createdAt: `${date}T08:00:00Z`,
});

describe('calf weights and weaning', () => {
  const cows = [cow('a', 'calf', '2026-09-01'), cow('b', 'calf', '2026-11-20'), cow('c', 'lactating'), cow('d', 'calf')];
  const events = [
    rec('a', '2026-09-01', 'weighing', 35),
    rec('a', '2026-10-11', 'weighing', 63), // +28 kg in 40 days
    rec('a', '2026-11-30', 'weighing', 61), // −2 kg since the one before
    rec('a', '2026-11-24', 'weaning'),
    rec('a', '2026-12-20', 'weighing', 90), // future: ignored
    rec('b', '2026-11-01', 'weighing', 30),
    rec('c', '2026-11-01', 'weighing', 450), // not a calf
    rec('a', '2026-11-02', 'treatment'),
  ];

  it('works growth out by hand: first to last weighing, in grams a day', () => {
    const [b, a, d] = calfGrowth(cows, events, TODAY);
    expect(a.cow.id).toBe('a');
    expect(a.ageDays).toBe(97);
    expect(a.last).toEqual({ date: '2026-11-30', kg: 61 });
    expect(a.gainPerDay).toBe(289); // (61 − 35) kg over 90 days
    expect(a.lost).toBe(2);
    expect(a.weanedOn).toBe('2026-11-24');
    expect(a.due).toBe(false);
    expect(b).toMatchObject({ ageDays: 17, gainPerDay: null, lost: null, weanedOn: null, due: true }); // one weighing, 36 days ago
    expect(d).toMatchObject({ ageDays: null, last: null, due: true }); // no date of birth, never weighed: listed last
  });

  it('lists only calves', () => {
    expect(calfGrowth(cows, events, TODAY).map((c) => c.cow.id)).not.toContain('c');
  });

  it('needs a weight above 0, or weaning, and a date not in the future', () => {
    expect(calfRecordProblem({ weightKg: 60, weaned: false, date: TODAY }, TODAY)).toBeNull();
    expect(calfRecordProblem({ weightKg: null, weaned: true, date: TODAY }, TODAY)).toBeNull();
    expect(calfRecordProblem({ weightKg: null, weaned: false, date: TODAY }, TODAY)).toBe('nothing');
    expect(calfRecordProblem({ weightKg: 0, weaned: false, date: TODAY }, TODAY)).toBe('weight');
    expect(calfRecordProblem({ weightKg: NaN, weaned: true, date: TODAY }, TODAY)).toBe('weight');
    expect(calfRecordProblem({ weightKg: 60, weaned: false, date: '2026-12-08' }, TODAY)).toBe('date');
  });
});

describe('the wording', () => {
  it('reads in both languages', () => {
    expect(CALF_COPY.en.age(17)).toBe('17 days old');
    expect(CALF_COPY.en.age(97)).toBe('14 weeks old');
    expect(CALF_COPY.en.gain(289)).toBe('Gaining about 289 g a day');
    expect(CALF_COPY.sw.weight(61.5)).toBe('Uzito 61.5 kg');
    expect(healthTypeLabel('weighing')).toBe('Weighing');
    expect(healthTypeLabel('weaning')).toBe('Weaning');
  });
});
