import { expect, it } from 'vitest';
import { freshDatabase, signUp } from './db/harness';
import { deliveryCharge } from '@/lib/ledger';
import { hasContact, publicMarket } from '@/lib/server/public-market';

it('keeps phone numbers, links and emails out of public text', () => {
  for (const text of ['0712 345 678', '+254-712-345-678', 'seller@example.org', 'wa.me/254700000000']) {
    expect(hasContact(text)).toBe(true);
  }
  expect(hasContact('Hay at KSh 350 per bale')).toBe(false);
});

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
    const guest = () => publicMarket({
      query: async <T>(sql: string) => (await db.query<T>(sql)).rows,
    });
    const details = { title: 'Fresh hay', location: 'Nakuru', description: 'Hay at KSh 350 per bale',
      publicListing: true, phone: '0712345678', consent: true, privateNote: 'internal' };
    await db.query("select public.market_change('seller','post',null,'product',$1)", [JSON.stringify(details)]);
    expect((await guest()).listings).toEqual([]);
    await db.exec("update public.market_listings set approved_by = 'reviewer' where author = 'seller'");
    expect(await guest()).toEqual({ signedIn: false, admin: false, listings: [{
      id: expect.any(String), expires: expect.any(String), category: 'product', approved: true,
      mine: false, title: details.title, location: details.location, description: details.description,
    }] });
    await db.exec("update public.market_listings set expires_at = now() - interval '1 day' where author = 'seller'");
    expect((await guest()).listings).toEqual([]);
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
    expect((await guest()).listings).toEqual([]);
    await db.query("select public.market_change('farmer','remove',$1,null,null)", [id]);
    expect(await visible('farmer')).toHaveLength(1);
    await db.query("select public.market_change('buyer','remove',$1,null,null)", [id]);
    expect(await visible('farmer')).toEqual([]);
  } finally { await db.close(); }
}, 90000);
