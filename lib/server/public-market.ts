import type { Db } from './farm-api';

// Keep contact details in the dedicated phone field, out of public listing text.
export function hasContact(text: string) {
  return /@|https?:|www\.|\b[\w-]+\.(?:com|org|net|ke|me|io|co|app)\b|(?:\d[\s().+-]*){9}/i.test(text.normalize('NFKC'));
}

type MarketRow = {
  id: string; category: string; title: string; location: string; description: string;
  approved: boolean; publicListing?: boolean; expires: string; litres?: number; price?: number;
};

export async function publicMarket(db: Db) {
  // NULL cannot match a listing owner or an administrator. market_board also
  // excludes expired listings. Never forward the raw JSON to a guest.
  const [row] = await db.query<{ board: { listings: MarketRow[] } }>(
    'select public.market_board(null::text) as board',
  );
  const listings = row.board.listings
    .filter(l => l.approved && l.publicListing === true && ![l.title, l.location, l.description].some(hasContact))
    .map(({ id, category, title, location, description, expires, litres, price }) => ({
      id, category, title, location, description, expires, approved: true, mine: false,
      ...(category === 'buyer' ? { litres, price } : {}),
    }));
  return { signedIn: false, admin: false, listings };
}
