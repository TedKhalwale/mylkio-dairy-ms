'use client';

import { useEffect, useState } from 'react';
import { Store } from 'lucide-react';

export function MarketReviewLink() {
  const [pending, setPending] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let controller: AbortController | undefined;
    async function update() {
      if (document.hidden) return;
      controller?.abort();
      const request = controller = new AbortController();
      try {
        const response = await fetch('/api/admin/market', { cache: 'no-store', signal: request.signal });
        if (!response.ok) throw Error();
        const result = await response.json();
        if (request.signal.aborted) return;
        setPending(result.pending);
        setFailed(false);
      } catch {
        if (!request.signal.aborted) { setPending(null); setFailed(true); }
      }
    }
    void update();
    const timer = window.setInterval(update, 60_000);
    window.addEventListener('focus', update);
    window.addEventListener('pageshow', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      controller?.abort();
      window.clearInterval(timer);
      window.removeEventListener('focus', update);
      window.removeEventListener('pageshow', update);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  return <a href="/market?review=1" className="btn btn-secondary flex-wrap">
    <span className="relative">
      <Store className="h-5 w-5 text-sage" aria-hidden="true" />
      {!!pending && <span aria-hidden="true" className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-chit-deep ring-2 ring-white" />}
    </span>
    Review marketplace
    <span role="status" aria-live="polite">
      {pending ? <span className="rounded-full bg-chit px-2.5 py-1 text-xs font-bold text-forest">{pending} pending</span>
        : failed ? <span className="text-xs text-amber-900">Count unavailable</span>
        : <span className="sr-only">{pending === 0 ? 'No pending listings' : 'Checking listings'}</span>}
    </span>
  </a>;
}
