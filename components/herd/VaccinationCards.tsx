'use client';

import React, { useMemo } from 'react';
import { Syringe } from 'lucide-react';
import type { Cow, HealthEvent, Language } from '@/types';
import { formatFarmDate } from '@/lib/dates';
import { cowVaccinations, vaccinationCoverage } from '@/lib/vaccinations';
import { VACCINATION_COPY } from '@/lib/vaccination-copy';

/** The farm's vaccination status by disease (Herd, Health). On every plan. */
export function VaccinationStatusCard({ cows, events, today, lang }: { cows: Cow[]; events: HealthEvent[]; today: string; lang: Language }) {
  const t = VACCINATION_COPY[lang];
  const rows = useMemo(() => vaccinationCoverage(cows, events, today), [cows, events, today]);
  return (
    <section aria-labelledby="vaccination-status-heading" className="card space-y-3 p-5">
      <div>
        <h2 id="vaccination-status-heading" className="flex items-center gap-2 font-display text-xl font-bold text-charcoal">
          <Syringe className="h-5 w-5 text-sage" aria-hidden="true" />{t.farmHeading}
        </h2>
        <p className="text-sm text-charcoal-muted">{t.farmIntro}</p>
      </div>
      {rows.length === 0 ? (
        <p className="text-charcoal-light">{t.farmEmpty}</p>
      ) : (
        <>
          <ul className="divide-y divide-ivory-border border-y border-ivory-border">
            {rows.map((r) => (
              <li key={r.disease} className="space-y-1 py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <p className="font-bold text-charcoal">{t.diseases[r.disease]}</p>
                  <p className={`whitespace-nowrap text-sm font-bold ${r.due.length ? 'text-rose-800' : 'text-sage'}`}>{t.covered(r.upToDate, r.herd)}</p>
                </div>
                {r.due.length > 0 && <p className="text-sm font-semibold text-rose-800">{t.overdue(r.due.join(', '))}</p>}
                {r.noBoosterDate > 0 && <p className="text-sm text-charcoal-muted">{t.noDate(r.noBoosterDate)}</p>}
                {r.herd - r.upToDate - r.due.length - r.noBoosterDate > 0 && <p className="text-sm text-charcoal-muted">{t.never(r.herd - r.upToDate - r.due.length - r.noBoosterDate)}</p>}
              </li>
            ))}
          </ul>
          <p className="text-xs text-charcoal-muted">{t.note}</p>
        </>
      )}
    </section>
  );
}

/** One cow's vaccinations by disease (her page, Health tab). */
export function CowVaccinations({ cow, events, today, lang }: { cow: Cow; events: HealthEvent[]; today: string; lang: Language }) {
  const t = VACCINATION_COPY[lang];
  const rows = useMemo(() => cowVaccinations(cow.id, events, today), [cow.id, events, today]);
  return (
    <section aria-label={t.cowHeading} className="space-y-2 rounded-2xl border border-ivory-border bg-white p-4">
      <h3 className="flex items-center gap-2 text-sm font-bold text-charcoal"><Syringe className="h-4 w-4 text-sage" aria-hidden="true" />{t.cowHeading}</h3>
      {cow.officialId && <p className="text-sm text-charcoal-light">{t.officialIdShort(cow.officialId)}</p>}
      {rows.length === 0 ? (
        <p className="text-sm text-charcoal-muted">{t.cowEmpty}</p>
      ) : (
        <ul className="divide-y divide-ivory-border">
          {rows.map((v) => (
            <li key={v.disease} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 py-2 text-sm">
              <span>
                <span className="font-semibold text-charcoal">{t.diseases[v.disease]}</span>
                <span className="block text-charcoal-muted">{t.lastGiven(formatFarmDate(v.lastGiven, lang))}</span>
              </span>
              <span className={`whitespace-nowrap text-xs font-bold ${v.state === 'due' ? 'text-rose-800' : v.state === 'up_to_date' ? 'text-sage' : 'text-charcoal-muted'}`}>
                {v.state === 'no_booster_date' ? t.noBooster : v.state === 'due' ? t.due(formatFarmDate(v.nextDue!, lang)) : t.upToDate(formatFarmDate(v.nextDue!, lang))}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
