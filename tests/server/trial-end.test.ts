import { beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { freshDatabase } from '../db/harness';
import { adminSetTrialEnd, adminSubscriptionHistory, adminUpdateSubscription, onboard, type Db, type SessionUser } from '@/lib/server/farm-api';
import { describeChange } from '@/lib/subscription-history';
import { billingState } from '@/lib/billing';
import { featuresFor } from '@/lib/plans';

const asDb = (pg: PGlite): Db => ({ query: async (text, params) => (await pg.query(text, params as never)).rows as never });
const user = (id: string): SessionUser => ({ id, email: `${id}@example.test`, name: id });
const day = (offset = 0) => new Date(Date.now() + offset * 86_400_000).toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' });

let pg: PGlite;
let db: Db;
const farmOf: Record<string, string> = {};
const subscription = async (farm: string) =>
  (await pg.query<{ details: { plan: string; status: string; renewsAt: string } }>('select details from public.subscriptions where farm_id = $1', [farm])).rows[0].details;

beforeAll(async () => {
  pg = await freshDatabase();
  db = asDb(pg);
  for (const id of ['wanjiru', 'kamau', 'boss']) {
    await onboard(db, user(id), { name: 'Farmer', phone: '0712345678', farmName: `${id} farm`, county: "Murang'a", plan: 'starter', language: 'sw' });
    farmOf[id] = (await pg.query<{ farm_id: string }>('select farm_id from public.farm_memberships where user_id = $1', [id])).rows[0].farm_id;
  }
  await pg.query(`update public.profiles set role = 'super_admin' where id = 'boss'`);
}, 60_000);

describe('setting the end of a free trial', () => {
  it('moves a Starter trial to the end of the chosen day in Nairobi, keeping the Farmer extras until then', async () => {
    const endsOn = day(100);
    const renewsAt = await adminSetTrialEnd(db, 'boss', farmOf.wanjiru, endsOn);
    expect(new Date(renewsAt).toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' })).toBe(endsOn);
    expect(new Date(new Date(renewsAt).getTime() + 1000).toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' })).toBe(day(101));

    const sub = await subscription(farmOf.wanjiru);
    expect(sub).toMatchObject({ plan: 'starter', status: 'trial' });
    expect(billingState(sub)).toBe('trial');
    expect(featuresFor(sub).feedCost).toBe(true);
    expect(featuresFor(sub, new Date(Date.now() + 102 * 86_400_000)).feedCost).toBe(false);
  });

  it('can bring back a trial that already ended', async () => {
    await pg.query(`update public.subscriptions set details = details || jsonb_build_object('renewsAt', now() - interval '3 days') where farm_id = $1`, [farmOf.kamau]);
    expect(billingState(await subscription(farmOf.kamau))).toBe('free');
    await adminSetTrialEnd(db, 'boss', farmOf.kamau, day(30));
    expect(billingState(await subscription(farmOf.kamau))).toBe('trial');
  });

  it('is written in the plan history as a trial change', async () => {
    const [row] = await adminSubscriptionHistory(db, 'boss', farmOf.kamau);
    expect(row.source).toBe('admin');
    expect(describeChange(row.before, row.after)).toHaveLength(1);
    expect(describeChange(row.before, row.after)[0]).toMatch(/^Trial ends: /);
  });

  it('refuses a non-administrator, a past date, a date over a year ahead, and a farm that is not on a trial', async () => {
    await expect(adminSetTrialEnd(db, 'wanjiru', farmOf.wanjiru, day(10))).rejects.toMatchObject({ status: 403 });
    await expect(adminSetTrialEnd(db, 'boss', farmOf.wanjiru, day(-1))).rejects.toMatchObject({ status: 400 });
    await expect(adminSetTrialEnd(db, 'boss', farmOf.wanjiru, day(400))).rejects.toMatchObject({ status: 400 });
    await adminUpdateSubscription(db, 'boss', farmOf.boss, 'farmer', 'active');
    await expect(adminSetTrialEnd(db, 'boss', farmOf.boss, day(10))).rejects.toMatchObject({ status: 400 });
  });
});
