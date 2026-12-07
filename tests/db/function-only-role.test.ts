import { beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { freshDatabase } from './harness';

// The app's database login can run the app's functions and nothing else (db/migrations/0019_function_only_role.sql).
let db: PGlite;

const asApp = async <T>(sql: string, params: unknown[] = []) => {
  await db.exec('set role mylkio_app');
  try { return (await db.query<T>(sql, params as never[])).rows; } finally { await db.exec('reset role'); }
};

beforeAll(async () => {
  db = await freshDatabase();
  // Done once per real database, outside migrations (the password never goes in the repo).
  await db.exec(`create role mylkio_app login password 'test-only' in role mylkio_functions`);
}, 60_000);

describe('the function-only database role', () => {
  it('runs the app through its functions: sign up, then read the account back', async () => {
    const [{ farm }] = await asApp<{ farm: string }>(
      'select public.provision_farm($1, $2, $3, $4, $5, $6, $7, $8, $9) as farm',
      ['user-1', 'one@example.test', 'Owner', '0700000000', 'Farm', 'Nakuru', null, 'farmer', 'en'],
    );
    expect(farm).toMatch(/^[0-9a-f-]{36}$/);
    const [{ account }] = await asApp<{ account: { farmId: string } }>('select public.get_account($1) as account', ['user-1']);
    expect(account.farmId).toBe(farm);
  });

  it('cannot read or change any table directly', async () => {
    for (const table of ['farm_records', 'farm_memberships', 'profiles', 'subscriptions', 'audit_logs', 'farm_invites']) {
      await expect(asApp(`select * from public.${table} limit 1`), table).rejects.toThrow(/permission denied/);
    }
    await expect(asApp(`update public.subscriptions set details = '{}'::jsonb`)).rejects.toThrow(/permission denied/);
    await expect(asApp(`delete from public.farm_records`)).rejects.toThrow(/permission denied/);
  });

  it('cannot re-run the hardening itself, or create anything', async () => {
    await expect(asApp('select public.harden_functions()')).rejects.toThrow(/permission denied/);
    await expect(asApp('create table public.sneaky(id int)')).rejects.toThrow(/permission denied/);
  });

  it('still refuses what the functions refuse (membership checks are unchanged)', async () => {
    const [{ farm }] = (await db.query<{ farm: string }>('select farm_id as farm from public.farm_memberships where user_id = $1', ['user-1'])).rows;
    await expect(asApp('select * from public.farm_changes($1, $2, 0, 10)', [farm, 'someone-else'])).rejects.toThrow();
  });

  it('covers every function: all run as owner, none open to everyone (guards later migrations)', async () => {
    const { rows } = await db.query<{ name: string; definer: boolean; open: boolean; app: boolean }>(`
      select p.proname as name, p.prosecdef as definer,
             has_function_privilege('public', p.oid, 'execute') as open,
             has_function_privilege('mylkio_functions', p.oid, 'execute') as app
      from pg_proc p join pg_namespace s on s.oid = p.pronamespace
      where s.nspname = 'public' and p.prokind = 'f' and p.proname <> 'harden_functions'`);
    expect(rows.length).toBeGreaterThan(50);
    expect(rows.filter((r) => !r.definer).map((r) => r.name)).toEqual([]);
    expect(rows.filter((r) => r.open).map((r) => r.name)).toEqual([]);
    expect(rows.filter((r) => !r.app).map((r) => r.name)).toEqual([]);
  });

  it('asks every later migration to re-harden', () => {
    const dir = path.resolve(__dirname, '../../db/migrations');
    // From 0019 on, any migration that creates or replaces a function must re-harden (CREATE OR REPLACE resets it).
    const later = readdirSync(dir).filter((f) => f.endsWith('.sql') && f >= '0019');
    expect(later).toContain('0019_function_only_role.sql');
    for (const file of later) {
      const text = readFileSync(path.join(dir, file), 'utf8');
      if (/create\s+(or\s+replace\s+)?function/i.test(text)) expect(text, file).toContain('select public.harden_functions();');
    }
  });
});
