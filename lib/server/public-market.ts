import type { Db } from './farm-api';
import { needsReview } from '@/lib/market-review';

export async function pendingReviews(db: Db, actor: string) {
  // Project just the moderation flags in Postgres. No photos or seller details
  // are sent to the admin dashboard.
  const [row] = await db.query<{ flags: Parameters<typeof needsReview>[0][] }>(
    `select coalesce(jsonb_agg(jsonb_build_object('approved', item->'approved',
      'sold', item->'sold', 'mine', item->'mine')), '[]'::jsonb) as flags
     from jsonb_array_elements(public.market_board($1)->'listings') item
     having public.is_platform_admin($1)`, [actor],
  );
  return row ? row.flags.filter(needsReview).length : null;
}

// Keep contact details in the dedicated phone field, out of public listing text.
export function hasContact(text: string) {
  return /@|https?:|www\.|\b[\w-]+\.(?:com|org|net|ke|me|io|co|app)\b|(?:\d[\s().+-]*){9}/i.test(text.normalize('NFKC'));
}

type MarketRow = {
  id: string; category: string; title: string; location: string; description: string;
  availability?: string; rate?: string; photos?: string[]; sold?: boolean;
  approved: boolean; publicListing?: boolean; expires: string; litres?: number; price?: number;
};

// Replace image bytes with protected URLs before the board leaves Postgres.
// NULL cannot match an owner or admin. market_board already excludes expired items.
export async function marketBoard(db: Db, actor: string | null) {
  const [row] = await db.query<{ board: { listings: MarketRow[] } }>(
    `with data as materialized (select public.market_board($1) b)
     select jsonb_set(b, '{listings}', coalesce((
       select jsonb_agg((case when item->>'sold' = 'true' and item->>'mine' = 'false'
         then item - 'phone' - 'contactName' else item end - 'photos') || jsonb_build_object('photos',
         coalesce((select jsonb_agg('/api/market/photos/' || (item->>'id') || '/' || i order by i)
           from generate_series(0, jsonb_array_length(item->'photos') - 1) i), '[]'::jsonb)) order by pos)
       from jsonb_array_elements(b->'listings') with ordinality as entries(item,pos)
     ), '[]'::jsonb)) board from data`, [actor],
  );
  return row.board;
}

export async function publicMarket(db: Db) {
  const listings = (await marketBoard(db, null)).listings
    .filter(l => l.approved && l.publicListing === true && ![l.title, l.location, l.description, l.rate || '', l.availability || ''].some(hasContact))
    .map(({ id, category, title, location, description, expires, litres, price, rate, availability, photos, sold }) => ({
      id, category, title, location, description, expires, approved: true, mine: false,
      rate, availability: sold ? undefined : availability, photos, sold,
      ...(category === 'buyer' ? { litres, price } : {}),
    }));
  return { signedIn: false, admin: false, listings };
}

export async function marketPhoto(db: Db, actor: string | null, id: string, index: number) {
  const [row] = await db.query<{ photo: string | null }>(
    `select item->'photos'->>($3::integer) as photo
     from jsonb_array_elements(public.market_board($1)->'listings') item
     where item->>'id' = $2 and ($1::text is not null or item->>'publicListing' = 'true')`,
    [actor, id, index],
  );
  return row?.photo;
}
