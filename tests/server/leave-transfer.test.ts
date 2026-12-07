import { beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { randomBytes, randomUUID } from 'node:crypto';
import { freshDatabase } from '../db/harness';
import {
  acceptInvite, applyOperations, createInvite, farmChanges, getAccount, leaveFarm, listTeam, onboard, transferOwnership,
  type Db, type OnboardingInput, type SessionUser,
} from '@/lib/server/farm-api';
import { newInviteCode } from '@/lib/team';
import { TEAM_COPY } from '@/lib/team-copy';

const asDb = (pg: PGlite): Db => ({ query: async (text, params) => (await pg.query(text, params as never)).rows as never });
const user = (id: string): SessionUser => ({ id, email: `${id}@example.test`, name: `Name ${id}` });
const details: OnboardingInput = { name: 'Owner', phone: '0712345678', farmName: 'Farm', county: 'Nakuru', plan: 'farm_pro', language: 'en' };

let pg: PGlite;
let db: Db;
let farm: string;
const roles = async () => Object.fromEntries((await pg.query<{ user_id: string; role: string }>(
  'select user_id, role from public.farm_memberships where farm_id = $1', [farm])).rows.map((r) => [r.user_id, r.role]));
const join = async (id: string, role: 'manager' | 'worker') => {
  const code = newInviteCode((n) => randomBytes(n));
  await createInvite(db, 'boss', farm, role, '', code);
  await acceptInvite(db, user(id), { name: id, phone: '0700000000', code });
};

beforeAll(async () => {
  pg = await freshDatabase();
  db = asDb(pg);
  farm = (await onboard(db, user('boss'), details)).farmId;
  await join('mgr', 'manager');
  await join('wkr', 'worker');
  await applyOperations(db, 'wkr', farm, [{
    opId: randomUUID(), groupId: randomUUID(), bucket: 'milk', recordId: 'milk-1', action: 'upsert', baseVersion: 0, data: { id: 'milk-1', farmId: farm, totalLitres: 20 },
  }]);
}, 60_000);

describe('handing over a farm', () => {
  it('refuses anyone but the owner, and anyone but a manager as the new owner', async () => {
    await expect(transferOwnership(db, 'boss', farm, 'wkr')).rejects.toMatchObject({ status: 403 });
    await expect(transferOwnership(db, 'boss', farm, 'stranger')).rejects.toMatchObject({ status: 403 });
    await expect(transferOwnership(db, 'boss', farm, 'boss')).rejects.toMatchObject({ status: 403 });
    await expect(transferOwnership(db, 'mgr', farm, 'mgr')).rejects.toMatchObject({ status: 403 });
    expect(await roles()).toEqual({ boss: 'owner', mgr: 'manager', wkr: 'worker' });
  });

  it('makes the manager the owner and the old owner a manager; the team moves with it', async () => {
    await transferOwnership(db, 'boss', farm, 'mgr');
    expect(await roles()).toEqual({ boss: 'manager', mgr: 'owner', wkr: 'worker' });
    expect((await getAccount(db, 'mgr'))?.farmRole).toBe('owner');
    expect((await listTeam(db, 'mgr', farm)).members).toHaveLength(3);
    await expect(listTeam(db, 'boss', farm)).rejects.toMatchObject({ status: 403 });
    const audit = await pg.query<{ action: string }>(`select action from public.audit_logs where farm_id = $1 and action = 'team.transfer'`, [farm]);
    expect(audit.rows).toHaveLength(1);
  });
});

describe('leaving a farm', () => {
  it('never lets the owner leave', async () => {
    await expect(leaveFarm(db, 'mgr', farm)).rejects.toMatchObject({ status: 403, message: 'The owner cannot leave the farm. Hand it to a manager first.' });
  });

  it('takes a worker off at once, keeps what they recorded, and lets them start their own farm', async () => {
    await leaveFarm(db, 'wkr', farm);
    expect(await roles()).toEqual({ boss: 'manager', mgr: 'owner' });
    await expect(farmChanges(db, 'wkr', farm, 0)).rejects.toMatchObject({ status: 403 });
    expect((await farmChanges(db, 'mgr', farm, 0)).changes.some((c) => c.id === 'milk-1')).toBe(true);
    const own = await onboard(db, user('wkr'), details);
    expect(own.farmId).not.toBe(farm);
    expect(own.farmRole).toBe('owner');
  });

  it('lets the old owner leave once they are a manager; a stranger cannot "leave"', async () => {
    await leaveFarm(db, 'boss', farm);
    expect(await roles()).toEqual({ mgr: 'owner' });
    await expect(leaveFarm(db, 'stranger', farm)).rejects.toMatchObject({ status: 403 });
  });
});

describe('the wording', () => {
  it('says what happens, in both languages', () => {
    expect(TEAM_COPY.en.handOverConfirm('Mary', 'Green Hills')).toBe('Make Mary the owner of Green Hills? They will manage the team and the plan, and you become a manager. Only they can hand it back.');
    expect(TEAM_COPY.sw.leaveConfirm('Green Hills')).toContain('Green Hills');
  });
});
