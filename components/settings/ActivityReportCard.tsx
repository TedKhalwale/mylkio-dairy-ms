'use client';

import React, { useMemo, useState } from 'react';
import { Users } from 'lucide-react';
import type { BreedingEvent, Delivery, ExpenseRecord, HealthEvent, Language, MilkEntry, PaymentRecord } from '@/types';
import { LockedFeature } from '@/components/billing/LockedFeature';
import { type DateRange, farmToday, formatFarmDate, monthRange, previousMonthRange, trailingRange } from '@/lib/dates';
import { ACTIVITY_KINDS, activityByPerson, type ActivityItem, type ActivityRecords } from '@/lib/activity-report';
import { ACTIVITY_COPY } from '@/lib/activity-copy';
import { healthTypeLabel } from '@/lib/herd-care';
import { canUse } from '@/lib/plans';

type Period = 'thisMonth' | 'lastMonth' | 'last7';
const SHOWN = 50;

function detail(item: ActivityItem, lang: Language): string {
  const d = ACTIVITY_COPY[lang].detail;
  switch (item.kind) {
    case 'milk': { const r = item.record as MilkEntry; return d.milk(r.totalLitres, r.session); }
    case 'health': { const r = item.record as HealthEvent; return d.health(r.cowTag, healthTypeLabel(r.type)); }
    case 'breeding': { const r = item.record as BreedingEvent; return d.breeding(r.cowTag, r.type.replace(/_/g, ' ')); }
    case 'deliveries': { const r = item.record as Delivery; return d.deliveries(r.litres, r.buyerName); }
    case 'payments': { const r = item.record as PaymentRecord; return d.payments(r.amount, r.buyerName); }
    case 'expenses': { const r = item.record as ExpenseRecord; return d.expenses(r.amount, r.description); }
  }
}

/** Settings: what each person saved in a period. Farm Pro and up (team logins); owners and managers. */
export function ActivityReportCard({ records, subscription, lang }: {
  records: ActivityRecords;
  subscription?: { plan: string; status?: string; renewsAt?: string } | null;
  lang: Language;
}) {
  const t = ACTIVITY_COPY[lang];
  const today = farmToday();
  const [period, setPeriod] = useState<Period>('thisMonth');
  const range: DateRange = period === 'thisMonth' ? { from: monthRange(today).from, to: today }
    : period === 'lastMonth' ? previousMonthRange(today) : trailingRange(today, 7);
  const people = useMemo(() => activityByPerson(records, range), [records, range.from, range.to]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!canUse(subscription, 'teamLogins')) return <LockedFeature feature="teamLogins" />;
  const date = (d: string) => formatFarmDate(d, lang);

  return (
    <section aria-labelledby="activity-heading" className="space-y-3 rounded-2xl border border-gray-200/90 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <span className="rounded-xl bg-[#A8BFA5]/20 p-2 text-[#345C4A]"><Users className="h-5 w-5" aria-hidden="true" /></span>
        <div className="min-w-0">
          <h2 id="activity-heading" className="text-base font-bold text-gray-900">{t.heading}</h2>
          <p className="text-sm text-gray-600">{t.intro}</p>
        </div>
      </div>
      <label className="block">
        <span className="field-label">{t.period}</span>
        <select className="field" value={period} onChange={(e) => setPeriod(e.target.value as Period)}>
          {(Object.keys(t.periods) as Period[]).map((p) => <option key={p} value={p}>{t.periods[p]}</option>)}
        </select>
      </label>

      {people.length === 0 ? <p className="text-sm text-gray-600">{t.empty}</p> : (
        <ul className="divide-y divide-ivory-border border-y border-ivory-border">
          {people.map((p) => (
            <li key={p.person?.id ?? 'unknown'} className="space-y-1 py-3 text-sm text-charcoal">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <p className="font-bold">{p.person?.name ?? t.unknown}</p>
                <span className="text-xs text-charcoal-muted">{t.total(p.total)}{p.voided > 0 && ` · ${t.voided(p.voided)}`}</span>
              </div>
              <p className="text-charcoal-muted">
                {ACTIVITY_KINDS.filter((k) => p.counts[k] > 0).map((k) => `${p.counts[k]} ${t.kinds[k]}`).join(' · ')}
              </p>
              <details>
                <summary className="cursor-pointer text-sm font-semibold text-sage">{t.show}</summary>
                <ul className="mt-2 space-y-1">
                  {p.items.slice(0, SHOWN).map((item) => (
                    <li key={`${item.kind}-${item.id}`} className={item.voided ? 'text-charcoal-muted line-through' : ''}>
                      <span className="text-xs text-charcoal-muted">{date(item.date)}</span> {detail(item, lang)}
                      {item.savedOn !== item.date && <span className="text-xs text-charcoal-muted"> ({t.savedOn(date(item.savedOn))})</span>}
                      {item.voided && <span className="sr-only"> ({t.voidedTag})</span>}
                    </li>
                  ))}
                  {p.items.length > SHOWN && <li className="text-xs text-charcoal-muted">{t.more(p.items.length - SHOWN)}</li>}
                </ul>
              </details>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-charcoal-muted">{t.note}</p>
    </section>
  );
}
