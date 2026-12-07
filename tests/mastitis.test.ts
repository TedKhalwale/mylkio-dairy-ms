import { describe, expect, it } from 'vitest';
import type { CmtScore, Cow, HealthEvent, Quarter } from '@/types';
import { mastitisLog, positiveQuarters } from '@/lib/mastitis';
import { MASTITIS_COPY } from '@/lib/mastitis-copy';
import { healthTypeLabel } from '@/lib/herd-care';

const cmt = (fl: CmtScore, fr: CmtScore, rl: CmtScore, rr: CmtScore): Record<Quarter, CmtScore> => ({ fl, fr, rl, rr });
const test = (cowId: string, date: string, result: Record<Quarter, CmtScore>): HealthEvent => ({
  id: `t-${cowId}-${date}`, farmId: 'f', cowId, cowTag: cowId.toUpperCase(), date, type: 'mastitis_test', cmt: result, createdAt: `${date}T07:00:00Z`,
});
const cow = (id: string, status: Cow['status']) => ({ id, tag: id.toUpperCase(), status } as Cow);
const TODAY = '2026-12-07';

describe('the mastitis test log', () => {
  it('counts 1, 2 and 3 as positive, and trace as worth watching', () => {
    expect(positiveQuarters(cmt('n', 't', '1', '3'))).toEqual(['rl', 'rr']);
  });

  it('shows each cow\'s latest test, positive cows first, and flags a quarter positive twice in a row', () => {
    const events: HealthEvent[] = [
      test('a', '2026-11-01', cmt('n', 'n', '1', '2')),
      test('a', '2026-12-05', cmt('n', 't', '2', 'n')),
      test('b', '2026-12-06', cmt('n', 'n', 'n', 'n')),
      test('c', '2026-12-01', cmt('3', 'n', 'n', 'n')),
      test('b', '2026-12-10', cmt('3', '3', '3', '3')), // in the future: ignored
      { ...test('d', '2026-12-06', cmt('n', 'n', 'n', 'n')), type: 'treatment' }, // not a test
    ];
    const log = mastitisLog(events, [], TODAY);
    expect(log.cows.map((c) => c.cowId)).toEqual(['a', 'c', 'b']);
    expect(log.cows[0]).toMatchObject({ date: '2026-12-05', positive: ['rl'], trace: ['fr'], repeated: ['rl'] });
    expect(log.cows[1]).toMatchObject({ positive: ['fl'], repeated: [] }); // only one test
    expect(log.cows[2].positive).toEqual([]);
  });

  it('lists milking cows with no test in the last 30 days', () => {
    const cows = [cow('a', 'lactating'), cow('b', 'lactating'), cow('c', 'dry'), cow('d', 'lactating')];
    const events = [test('a', '2026-12-01', cmt('n', 'n', 'n', 'n')), test('b', '2026-11-07', cmt('n', 'n', 'n', 'n'))];
    expect(mastitisLog(events, cows, TODAY).untested.map((c) => c.id)).toEqual(['b', 'd']); // b's test is 30 days old
  });
});

describe('the wording', () => {
  it('summarises a result in both languages', () => {
    expect(MASTITIS_COPY.en.result(cmt('n', 't', '2', 'n'))).toBe('Front right trace, rear left 2');
    expect(MASTITIS_COPY.en.result(cmt('n', 'n', 'n', 'n'))).toBe('All quarters negative');
    expect(MASTITIS_COPY.sw.result(cmt('n', 'n', '2', 'n'))).toBe('Nyuma kushoto 2');
    expect(MASTITIS_COPY.en.repeated(['rl', 'rr'])).toBe('Rear left, rear right positive in two tests in a row.');
    expect(healthTypeLabel('mastitis_test')).toBe('Mastitis test');
  });
});
