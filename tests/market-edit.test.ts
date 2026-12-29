import { expect, it } from 'vitest';
import { freshDatabase } from './db/harness';
import { marketBoard, publicMarket } from '@/lib/server/public-market';

it('protects ownership, retained photos, review and sold status', async () => {
  const db = await freshDatabase();
  const client = { query: async <T>(sql: string, args?: unknown[]) => (await db.query<T>(sql, args)).rows };
  const draft = { publicListing: true, consent: true, title: 'Hay', location: 'Nakuru',
    description: 'Dry bales', photos: ['first','second'], rate: '300', availability: '10 bales', phone: '0712345678' };
  const update = { ...draft, photos: [1, 'new'], rate: '350', availability: '5 bales' };
  const edit = async (actor: string, id: string, info = update) =>
    (await db.query<{ ok: boolean }>("select public.market_edit($1,$2,'product',$3) ok", [actor,id,JSON.stringify(info)])).rows[0].ok;
  const sell = async (actor: string, id: string) =>
    (await db.query<{ ok: boolean }>('select public.market_sell($1,$2) ok',[actor,id])).rows[0].ok;
  try {
    await db.query("select public.market_change('owner','post',null,'product',$1)", [JSON.stringify(draft)]);
    await db.exec("update public.market_listings set approved_by = 'admin'");
    const [before] = (await publicMarket(client)).listings;
    expect(await edit('other', before.id)).toBe(false);
    expect(await sell('other', before.id)).toBe(false);
    expect(await edit('owner', before.id, { ...update, photos: [3] })).toBe(false);
    expect(await edit('owner', before.id)).toBe(true);
    expect(await edit('owner', before.id)).toBe(false);
    expect((await publicMarket(client)).listings).toEqual([]);
    const [after] = (await marketBoard(client, 'owner')).listings;
    expect(after).toMatchObject({ approved: false, expires: before.expires, rate: '350', availability: '5 bales' });
    expect((await db.query("select details->'photos' photos from public.market_listings")).rows[0]).toEqual({ photos: ['second','new'] });
    await db.exec("update public.market_listings set approved_by = 'admin'");
    expect(await sell('owner', after.id)).toBe(true);
    expect((await publicMarket(client)).listings[0].sold).toBe(true);
    expect((await marketBoard(client, 'other')).listings[0]).not.toHaveProperty('phone');
    expect(await edit('owner', after.id)).toBe(true);
    expect((await marketBoard(client, 'owner')).listings[0].sold).toBeFalsy();
  } finally { await db.close(); }
}, 90000);
