'use client';

import React, { useMemo } from 'react';
import { Pill } from 'lucide-react';
import type { HealthEvent, Language } from '@/types';
import { formatFarmDate } from '@/lib/dates';
import { medicineLog } from '@/lib/medicines';
import { MEDICINE_COPY } from '@/lib/medicine-copy';

/** Every medicine and batch used on the farm, so a bad batch can be traced and reported. On every plan. */
export function MedicineLogCard({ events, lang }: { events: HealthEvent[]; lang: Language }) {
  const t = MEDICINE_COPY[lang];
  const log = useMemo(() => medicineLog(events), [events]);
  return (
    <section aria-labelledby="medicine-log-heading" className="card space-y-3 p-5">
      <div>
        <h2 id="medicine-log-heading" className="flex items-center gap-2 font-display text-xl font-bold text-charcoal">
          <Pill className="h-5 w-5 text-sage" aria-hidden="true" />{t.logHeading}
        </h2>
        <p className="text-sm text-charcoal-muted">{t.logIntro}</p>
      </div>
      {log.length === 0 ? (
        <p className="text-charcoal-light">{t.logEmpty}</p>
      ) : (
        <>
          <ul className="divide-y divide-ivory-border border-y border-ivory-border">
            {log.map((g) => (
              <li key={`${g.medicine}|${g.batch ?? ''}`} className="space-y-1 py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <p className="font-bold text-charcoal">{g.medicine}</p>
                  {g.usedAfterExpiry && <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-800">{t.usedAfterExpiry}</span>}
                </div>
                <p className="text-sm text-charcoal-muted">
                  {[g.batch ? t.batch(g.batch) : t.noBatch, g.expiryDate ? t.expires(formatFarmDate(g.expiryDate, lang)) : null, g.boughtFrom ? t.bought(g.boughtFrom) : null].filter(Boolean).join('. ')}
                </p>
                <p className="text-sm text-charcoal-light">{t.uses(g.uses, g.cows.join(', '))}</p>
              </li>
            ))}
          </ul>
          <p className="text-xs text-charcoal-muted">{t.report}</p>
        </>
      )}
    </section>
  );
}
