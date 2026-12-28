import { z } from 'zod';
import { body, endpoint, json, sameOrigin } from '@/lib/server/http';
import { signedIn } from '@/lib/server/neon-auth';
import { database } from '@/lib/server/db';
import { ApiError } from '@/lib/server/errors';
import { hasContact, publicMarket } from '@/lib/server/public-market';

const post = z.object({
  action: z.literal('post'),
  category: z.enum(['buyer', 'product', 'vet', 'service']),
  title: z.string().trim().min(3).max(90),
  location: z.string().trim().min(3).max(90),
  phone: z.string().trim().regex(/^(?:0|\+254)[17]\d{8}$/),
  description: z.string().trim().min(10).max(500),
  litres: z.number().positive().max(1000000).optional(),
  price: z.number().positive().max(10000).optional(),
  consent: z.literal(true),
  publicListing: z.literal(true),
}).strict().refine(x => x.category !== 'buyer' || (x.litres && x.price))
  .refine(x => ![x.title, x.location, x.description].some(hasContact));

export async function GET() {
  return endpoint(async () => {
    const session = await signedIn().catch(error => {
      if (error instanceof ApiError && error.status === 401) return null;
      throw error;
    });
    if (!session) return json(await publicMarket(database()));
    const [row] = await session.db.query<{ board: Record<string, unknown> }>(
      'select public.market_board($1) as board', [session.user.id],
    );
    return json({ ...row.board, signedIn: true });
  });
}

export async function POST(request: Request) {
  return endpoint(async () => {
    sameOrigin(request);
    const { db, user } = await signedIn();
    const input = z.union([post, z.object({ action: z.enum(['approve', 'remove']), id: z.string().uuid() }).strict()]).parse(await body(request, 4096));
    const { action } = input;
    const params = [user.id, action, 'id' in input ? input.id : null,
      'category' in input ? input.category : null, action === 'post' ? JSON.stringify(input) : null];
    const [row] = await db.query('select public.market_change($1,$2,$3,$4,$5) as ok', params);
    return json({ ok: row.ok }, row.ok ? 200 : 409);
  });
}
