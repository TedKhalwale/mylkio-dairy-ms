import { body, endpoint, json, sameOrigin } from '@/lib/server/http';
import { signedIn } from '@/lib/server/neon-auth';
import { adminSetTrialEnd } from '@/lib/server/farm-api';
import { trialEndInput } from '@/lib/server/billing-schemas';

export const dynamic = 'force-dynamic';

/** Sets the last day of a farm's free trial, for example to the end of a pilot. The database checks the caller is an administrator. */
export async function POST(request: Request) {
  return endpoint(async () => {
    sameOrigin(request);
    const { db, user } = await signedIn();
    const { farmId, endsOn } = trialEndInput.parse(await body(request));
    return json({ renewsAt: await adminSetTrialEnd(db, user.id, farmId, endsOn) });
  });
}
