import { ApiError } from '@/lib/server/errors';
import { endpoint, json } from '@/lib/server/http';
import { signedIn } from '@/lib/server/neon-auth';
import { pendingReviews } from '@/lib/server/public-market';

export async function GET() {
  return endpoint(async () => {
    const { db, user } = await signedIn();
    const pending = await pendingReviews(db, user.id);
    if (pending === null) throw new ApiError(403, 'Administrator access required.');
    return json({ pending });
  });
}
