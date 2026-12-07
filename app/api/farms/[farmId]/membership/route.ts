import { z } from 'zod';
import { body, endpoint, json, sameOrigin } from '@/lib/server/http';
import { signedIn } from '@/lib/server/neon-auth';
import { leaveFarm, transferOwnership } from '@/lib/server/farm-api';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ farmId: string }> };
const farmIdOf = async (context: Context) => z.uuid().parse((await context.params).farmId);

// The signed-in person's own place on a farm. The database checks the role: a member may leave; only the owner may
// hand the farm to one of its managers (db/migrations/0018_leave_and_transfer.sql).

/** Hands the farm to a manager; the owner becomes a manager. */
export async function POST(request: Request, context: Context) {
  return endpoint(async () => {
    sameOrigin(request);
    const farmId = await farmIdOf(context);
    const { db, user } = await signedIn();
    const input = z.object({ newOwnerId: z.string().min(1).max(200) }).strict().parse(await body(request));
    await transferOwnership(db, user.id, farmId, input.newOwnerId);
    return json({ success: true });
  });
}

/** Leaves the farm (managers and workers). */
export async function DELETE(request: Request, context: Context) {
  return endpoint(async () => {
    sameOrigin(request);
    const farmId = await farmIdOf(context);
    const { db, user } = await signedIn();
    await leaveFarm(db, user.id, farmId);
    return json({ success: true });
  });
}
