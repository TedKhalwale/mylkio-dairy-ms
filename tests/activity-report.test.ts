import { describe, expect, it } from 'vitest';
import type { RecordedBy } from '@/types';
import { activityByPerson, type ActivityRecords } from '@/lib/activity-report';
import { ACTIVITY_COPY } from '@/lib/activity-copy';

const ann: RecordedBy = { id: 'ann', name: 'Ann' };
const ben: RecordedBy = { id: 'ben', name: 'Ben' };
const DEC = { from: '2026-12-01', to: '2026-12-07' };
// createdAt is UTC; the report counts the Nairobi day it was saved (UTC+3).
const r = (id: string, createdAt: string, recordedBy?: RecordedBy, over: Record<string, unknown> = {}) =>
  ({ id, date: createdAt.slice(0, 10), createdAt, recordedBy, ...over }) as never;

describe('activity by person', () => {
  const records: ActivityRecords = {
    milk: [r('m1', '2026-12-02T04:00:00Z', ann, { totalLitres: 40, session: 'AM' }), r('m2', '2026-12-02T15:00:00Z', ben, { totalLitres: 38, session: 'PM' }),
      r('m3', '2026-12-03T04:00:00Z', ann, { voidedAt: '2026-12-03T05:00:00Z' })],
    health: [r('h1', '2026-12-04T06:00:00Z', ben, { cowTag: 'KE-1', type: 'treatment' })],
    breeding: [],
    deliveries: [r('d1', '2026-12-05T05:00:00Z', ann, { litres: 2, buyerName: 'Mama' }), r('d2', '2026-12-05T06:00:00Z', undefined, { litres: 44, buyerName: 'Co-op' })],
    payments: [r('p1', '2026-12-05T05:00:00Z', ann, { source: 'delivery', amount: 120 }), r('p2', '2026-12-06T09:00:00Z', ann, { source: 'receipt', amount: 1000, buyerName: 'Mama' })],
    expenses: [
      r('e1', '2026-11-30T22:00:00Z', ben, { amount: 500, description: 'Salt' }), // 1 Dec in Nairobi: counted
      r('e2', '2026-11-30T20:00:00Z', ben, { amount: 900, description: 'Dairy meal' }), // 30 Nov in Nairobi: not counted
    ],
  };

  it('counts each person by kind, by hand', () => {
    const [a, b, unknown] = activityByPerson(records, DEC);
    expect(a.person).toEqual(ann);
    expect(a.counts).toEqual({ milk: 1, health: 0, breeding: 0, deliveries: 1, payments: 1, expenses: 0 }); // receipt at delivery not counted again
    expect(a).toMatchObject({ total: 3, voided: 1 });
    expect(b.person).toEqual(ben);
    expect(b.counts).toMatchObject({ milk: 1, health: 1, expenses: 1 });
    expect(b.total).toBe(3);
    expect(unknown).toMatchObject({ person: null, total: 1 }); // saved before names were kept: last
  });

  it('lists records newest first, voided ones included', () => {
    const [a] = activityByPerson(records, DEC);
    expect(a.items.map((i) => i.id)).toEqual(['p2', 'd1', 'm3', 'm1']);
    expect(a.items.find((i) => i.id === 'm3')?.voided).toBe(true);
  });

  it('returns nothing for a period with nothing saved', () => {
    expect(activityByPerson(records, { from: '2027-01-01', to: '2027-01-31' })).toEqual([]);
  });

  it('reads in both languages', () => {
    expect(ACTIVITY_COPY.en.detail.deliveries(2, 'Mama')).toBe('Delivered 2 L to Mama');
    expect(ACTIVITY_COPY.sw.total(3)).toBe('rekodi 3');
    expect(ACTIVITY_COPY.en.total(1)).toBe('1 record');
  });
});
