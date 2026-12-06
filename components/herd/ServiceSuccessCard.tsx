'use client';

import React, { useMemo } from 'react';
import { Target } from 'lucide-react';
import type { BreedingEvent, Language, Subscription } from '@/types';
import { MIN_RESULTS_FOR_RATE, serviceSuccess } from '@/lib/fertility';
import { FERTILITY_COPY } from '@/lib/fertility-copy';
import { canUse } from '@/lib/plans';
import { LockedFeature } from '@/components/billing/LockedFeature';

/**
 * Which inseminator or bull gets the farm's cows in calf, from the breeding records (Farmer plan and up).
 * A rate shows only once there are enough results to mean something.
 */
export function ServiceSuccessCard({ breeding, today, subscription, lang }: {
  breeding: BreedingEvent[];
  today: string;
  subscription?: Subscription | null;
  lang: Language;
}) {
  const t = FERTILITY_COPY[lang];
  const s = useMemo(() => serviceSuccess(breeding, today), [breeding, today]);
  if (!canUse(subscription, 'fertility')) return <LockedFeature feature="fertility" />;

  return (
    <section aria-labelledby="service-success-heading" className="card space-y-3 p-5">
      <div>
        <h2 id="service-success-heading" className="flex items-center gap-2 font-display text-xl font-bold text-charcoal">
          <Target className="h-5 w-5 text-sage" aria-hidden="true" />{t.successHeading}
        </h2>
        <p className="text-sm text-charcoal-muted">{t.successIntro}</p>
      </div>
      {s.rows.length === 0 ? (
        <p className="text-charcoal-light">{t.successEmpty}</p>
      ) : (
        <>
          {s.servicesPerPregnancy !== null && <p className="text-charcoal">{t.perPregnancy(s.servicesPerPregnancy)}</p>}
          <ul className="divide-y divide-ivory-border border-y border-ivory-border">
            {s.rows.map((row) => (
              <li key={row.name ?? '-'} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3">
                <div className="min-w-0">
                  <p className="font-bold text-charcoal">{row.name ?? t.notRecorded}</p>
                  <p className="text-sm text-charcoal-muted">{t.counts(row.services, row.held, row.notHeld)}</p>
                </div>
                <p className={`whitespace-nowrap text-sm font-bold ${row.ratePercent === null ? 'text-charcoal-muted' : 'text-sage'}`}>
                  {row.ratePercent === null ? t.tooFew(MIN_RESULTS_FOR_RATE) : t.rate(row.ratePercent)}
                </p>
              </li>
            ))}
          </ul>
          <p className="text-xs text-charcoal-muted">{t.successNote}</p>
        </>
      )}
    </section>
  );
}
