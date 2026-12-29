import { z } from 'zod';
import { body, endpoint, json, sameOrigin } from '@/lib/server/http';
import { signedIn } from '@/lib/server/neon-auth';
import { database } from '@/lib/server/db';
import { ApiError } from '@/lib/server/errors';
import { hasContact, marketBoard, publicMarket } from '@/lib/server/public-market';
import { preparePhotos } from '@/lib/server/market-photos';

const post = z.object({
  action: z.enum(['post', 'edit']),
  id: z.string().uuid().optional(),
  category: z.enum(['buyer', 'product', 'vet', 'service']),
  title: z.string().trim().min(3).max(90),
  location: z.string().trim().min(3).max(90),
  contactName: z.string().trim().min(2).max(80),
  availability: z.string().trim().min(2).max(100),
  rate: z.string().trim().min(2).max(70).optional(),
  photos: z.array(z.union([z.number().int().min(0).max(3), z.string().max(180000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/)])).max(4).default([]),
  phone: z.string().trim().regex(/^(?:0|\+254)[17]\d{8}$/),
  description: z.string().trim().min(10).max(500),
  litres: z.number().positive().max(1000000).optional(),
  price: z.number().positive().max(10000).optional(),
  consent: z.literal(true),
  publicListing: z.boolean(),
}).strict().refine(x => x.category !== 'buyer' || (x.litres && x.price))
  .refine(x => x.action === 'edit' ? !!x.id : !x.id && x.publicListing && x.photos.every(photo => typeof photo === 'string'))
  .refine(x => ![x.title, x.location, x.description, x.availability, x.rate || ''].some(hasContact));

export async function GET() {
  return endpoint(async () => {
    const session = await signedIn().catch(error => {
      if (error instanceof ApiError && error.status === 401) return null;
      throw error;
    });
    if (!session) return json(await publicMarket(database()));
    return json({ ...await marketBoard(session.db, session.user.id), signedIn: true });
  });
}

export async function POST(request: Request) {
  return endpoint(async () => {
    sameOrigin(request);
    const { db, user } = await signedIn();
    const input = z.union([post, z.object({ action: z.enum(['approve', 'remove', 'sold']), id: z.string().uuid() }).strict()]).parse(await body(request, 730000));
    if ('photos' in input) {
      const uploads = await preparePhotos(input.photos.filter((p): p is string => typeof p === 'string'));
      input.photos = input.photos.map(photo => typeof photo === 'number' ? photo : uploads.shift()!);
    }
    const { action } = input;
    if (action === 'edit' || action === 'sold') {
      const [result] = input.action === 'edit'
        ? await db.query('select public.market_edit($1,$2,$3,$4) as ok', [user.id, input.id, input.category, JSON.stringify(input)])
        : await db.query('select public.market_sell($1,$2) as ok', [user.id, input.id]);
      return json({ ok: result.ok }, result.ok ? 200 : 409);
    }
    const params = [user.id, action, 'id' in input ? input.id : null,
      'category' in input ? input.category : null, action === 'post' ? JSON.stringify(input) : null];
    const [row] = await db.query('select public.market_change($1,$2,$3,$4,$5) as ok', params);
    return json({ ok: row.ok }, row.ok ? 200 : 409);
  });
}
