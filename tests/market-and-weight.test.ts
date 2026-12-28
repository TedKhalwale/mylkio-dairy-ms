import { expect, it } from 'vitest';
import { freshDatabase, signUp } from './db/harness';
import { deliveryCharge } from '@/lib/ledger';

it('bills scale weight independently of rounded volume', () => {
  expect(deliveryCharge({
    litres: 10 / 1.03, rejectedLitres: 1 / 1.03, ratePerLitre: 51.5, adjustmentKSh: -10,
    weight: { delivered: 10, rejected: 1, kgPerLitre: 1.03, ratePerKg: 50 },
  })).toBe(440);
});

it('keeps demand private until review and allows withdrawal without a farm', async () => {
  const db = await freshDatabase();
  try {
    await signUp(db, 'reviewer');
    await db.exec("update public.profiles set role = 'super_admin' where id = 'reviewer'");
    const visible = async (actor: string) => (await db.query<{ id: string }>(
      "select listing->>'id' id from jsonb_array_elements(public.market_board($1)->'listings') listing", [actor],
    )).rows;
    await db.query("select public.market_change('buyer','post',null,'buyer','{}')");
    expect(await visible('farmer')).toEqual([]);
    const [{ id }] = await visible('reviewer');
    await db.query("select public.market_change('buyer','approve',$1,null,null)", [id]);
    expect(await visible('farmer')).toEqual([]);
    await db.query("select public.market_change('reviewer','approve',$1,null,null)", [id]);
    expect(await visible('farmer')).toEqual([{ id }]);
    await db.query("select public.market_change('farmer','remove',$1,null,null)", [id]);
    expect(await visible('farmer')).toHaveLength(1);
    await db.query("select public.market_change('buyer','remove',$1,null,null)", [id]);
    expect(await visible('farmer')).toEqual([]);
  } finally { await db.close(); }
}, 90000);
