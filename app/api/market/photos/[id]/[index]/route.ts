import { NextResponse } from 'next/server';
import { z } from 'zod';
import { database } from '@/lib/server/db';
import { ApiError } from '@/lib/server/errors';
import { endpoint } from '@/lib/server/http';
import { sessionUser } from '@/lib/server/neon-auth';
import { marketPhoto } from '@/lib/server/public-market';

export async function GET(_request: Request, context: { params: Promise<{ id: string; index: string }> }) {
  return endpoint(async () => {
    const { id, index } = z.object({ id: z.string().uuid(), index: z.string().regex(/^[0-3]$/) }).parse(await context.params);
    const user = await sessionUser().catch(error => {
      if (error instanceof ApiError && error.status === 401) return null;
      throw error;
    });
    const photo = await marketPhoto(database(), user?.id ?? null, id, Number(index));
    if (!photo) throw new ApiError(404, 'Photo unavailable.');
    return new NextResponse(new Uint8Array(Buffer.from(photo, 'base64')), { headers: {
      'Content-Type': 'image/jpeg', 'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store', Vary: 'Cookie',
    } });
  });
}
