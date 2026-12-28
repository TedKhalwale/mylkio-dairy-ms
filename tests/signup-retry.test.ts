import { expect, it, vi } from 'vitest';
import { SecureAuth } from '@/lib/auth-client';

const signup = vi.hoisted(() => vi.fn());
vi.mock('@neon/auth/next', () => ({ createAuthClient: () => ({ signUp: { email: signup } }) }));
vi.mock('@/lib/cloud-store', () => ({ CloudStore: { configure: vi.fn(), load: vi.fn() } }));

it('retries a corrected invite on the same session without replaying the rejected request', async () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  };
  vi.stubGlobal('localStorage', storage);
  vi.stubGlobal('sessionStorage', storage);
  vi.stubGlobal('window', { dispatchEvent: vi.fn() });
  let signedIn = false;
  const submitted: string[] = [];
  const details = {
    email: 'user@example.test', password: 'example-password', name: 'Test Owner',
    county: 'Muranga', phone: '', farmName: 'Farm', inviteCode: 'wrong',
  };
  signup.mockImplementation(() => { signedIn = true; return {}; });
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    if (path === '/api/backend-status') return Response.json({ configured: true, inviteRequired: true });
    if (path === '/api/account/session') return signedIn
      ? Response.json({ needsOnboarding: true, email: details.email }) : new Response(null, { status: 401 });
    if (path !== '/api/account/onboard') throw Error(path);
    const { inviteCode } = JSON.parse(String(init?.body));
    submitted.push(inviteCode);
    return inviteCode === 'correct'
      ? Response.json({ user: { id: 'owner', farmId: 'farm', email: details.email } })
      : Response.json({ error: 'Invalid' }, { status: 403 });
  });
  try {
    await SecureAuth.initialize();
    expect((await SecureAuth.register(details)).success).toBe(false);
    await SecureAuth.initialize();
    expect((await SecureAuth.register({ ...details, inviteCode: ' correct ' })).success).toBe(true);
    expect(signup).toHaveBeenCalledTimes(1);
    expect(submitted).toEqual(['wrong', 'correct']);
  } finally { vi.unstubAllGlobals(); }
});
