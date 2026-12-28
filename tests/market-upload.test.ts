import { expect, it, vi } from 'vitest';
import sharp from 'sharp';
import { POST } from '@/app/api/market/route';

const query = vi.hoisted(() => vi.fn(async (_sql: string, _args: unknown[]) => [{ ok: true }]));
vi.mock('server-only', () => ({}));
vi.mock('@/lib/server/neon-auth', () => ({
  signedIn: async () => ({ user: { id: 'seller' }, db: { query } }),
}));

it('accepts four compressed photos, strips metadata and rejects invalid uploads', async () => {
  const jpeg = await sharp('public/market/hay.webp').resize(300).withMetadata().jpeg().toBuffer();
  const photo = 'data:image/jpeg;base64,' + jpeg.toString('base64');
  const origin = 'https://example.test';
  const submit = (photos: string[]) => POST(new Request(origin + '/api/market', {
    method: 'POST', headers: { origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'post', category: 'product', title: 'Hay bales', description: 'Hay for collection at the farm',
      phone: '0712345678', contactName: 'Farm manager', location: 'Naivasha', availability: '80 bales',
      rate: 'KSh 350 per bale', consent: true, publicListing: true, photos,
    }),
  }));
  expect((await submit(Array(4).fill(photo))).status).toBe(200);
  const saved = JSON.parse(String(query.mock.calls[0][1][4]));
  expect(saved.photos).toHaveLength(4);
  expect((await sharp(Buffer.from(saved.photos[0], 'base64')).metadata()).exif).toBeUndefined();
  expect((await submit(Array(5).fill(photo))).status).toBe(400);
  expect((await submit(['data:image/jpeg;base64,YWJj'])).status).toBe(400);
  expect(query).toHaveBeenCalledTimes(1);
});
