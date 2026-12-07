'use client';

import React, { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Buyer, Delivery, Language } from '@/types';
import { addDays, farmToday, formatFarmDate, monthRange } from '@/lib/dates';
import { calendarBuyers, deliveryMonth, toggleSkip, type DayStatus } from '@/lib/delivery-calendar';
import { DELIVERY_CALENDAR_COPY } from '@/lib/delivery-calendar-copy';

const DAY_STYLE: Record<DayStatus, string> = {
  delivered: 'border-sage/40 bg-sage/15 text-charcoal',
  skipped: 'border-gray-300 bg-gray-100 text-charcoal-muted line-through',
  missed: 'border-amber-300 bg-amber-50 text-amber-900',
  none: 'border-ivory-border bg-white text-charcoal-muted',
};

/** Sales → Bills: one household or direct customer's month, day by day, with skipped days. Owners and managers. */
export function DeliveryCalendarCard({ buyers, deliveries, lang, onSetSkips }: {
  buyers: Buyer[];
  deliveries: Delivery[];
  lang: Language;
  onSetSkips: (buyerId: string, skippedDates: string[]) => void;
}) {
  const t = DELIVERY_CALENDAR_COPY[lang];
  const today = farmToday();
  const customers = calendarBuyers(buyers);
  const [buyerId, setBuyerId] = useState(customers[0]?.id ?? '');
  const [month, setMonth] = useState(monthRange(today).from);
  const [notice, setNotice] = useState('');
  const buyer = customers.find((b) => b.id === buyerId) ?? customers[0];
  const view = useMemo(() => (buyer ? deliveryMonth(buyer, deliveries, month, today) : null), [buyer, deliveries, month, today]);

  const [y, m] = month.split('-').map(Number);
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7; // Monday first
  const monthName = new Intl.DateTimeFormat(lang === 'sw' ? 'sw-KE' : 'en-KE', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 1)));

  return (
    <section aria-labelledby="delivery-calendar-heading" className="card space-y-3 p-5">
      <div className="min-w-0">
        <h2 id="delivery-calendar-heading" className="flex items-center gap-2 font-display text-xl font-bold text-charcoal">
          <CalendarDays className="h-5 w-5 text-sage" aria-hidden="true" />{t.heading}
        </h2>
        <p className="text-sm text-charcoal-muted">{t.intro}</p>
      </div>

      {!buyer || !view ? <p className="text-charcoal-light">{t.none}</p> : (
        <>
          <div className="flex flex-wrap items-end gap-3">
            <label className="min-w-0 flex-1">
              <span className="field-label">{t.customer}</span>
              <select className="field" value={buyer.id} onChange={(e) => { setBuyerId(e.target.value); setNotice(''); }}>
                {customers.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </label>
            <div className="flex items-center gap-1" role="group" aria-label={t.month}>
              <button type="button" className="chip-btn" aria-label={t.previous} onClick={() => { setMonth(monthRange(addDays(month, -1)).from); setNotice(''); }}><ChevronLeft className="h-4 w-4" aria-hidden="true" /></button>
              <span className="min-w-[8.5rem] text-center text-sm font-bold text-charcoal">{monthName}</span>
              <button type="button" className="chip-btn" aria-label={t.next} onClick={() => { setMonth(addDays(monthRange(month).to, 1)); setNotice(''); }}><ChevronRight className="h-4 w-4" aria-hidden="true" /></button>
            </div>
          </div>

          <p className="text-sm text-charcoal">{buyer.usualLitres ? t.usual(buyer.usualLitres) : t.noUsual}</p>
          {buyer.deliverySchedule === 'on_demand' && <p className="text-xs text-charcoal-muted">{t.onDemand}</p>}

          <div className="grid grid-cols-7 gap-1 text-center">
            {t.weekdays.map((d) => <span key={d} className="text-[0.7rem] font-bold uppercase text-charcoal-muted" aria-hidden="true">{d}</span>)}
            {Array.from({ length: lead }, (_, i) => <span key={`lead-${i}`} />)}
            {view.days.map((d) => {
              const label = t.dayLabel(formatFarmDate(d.date, lang), t.status[d.status], d.litres);
              return (
                <button key={d.date} type="button" aria-label={label} title={label}
                  aria-pressed={d.status === 'skipped'}
                  className={`flex min-h-[2.75rem] flex-col items-center justify-center rounded-lg border px-0.5 text-xs ${DAY_STYLE[d.status]} ${d.date === today ? 'ring-2 ring-sage' : ''}`}
                  onClick={() => {
                    if (d.status === 'delivered') { setNotice(t.cannotSkip); return; }
                    setNotice('');
                    onSetSkips(buyer.id, toggleSkip(buyer, d.date, false));
                  }}>
                  <span className="font-bold">{Number(d.date.slice(8))}</span>
                  {d.litres > 0 && <span className="text-[0.65rem] leading-none">{d.litres}L</span>}
                  {d.status === 'skipped' && <span className="text-[0.65rem] leading-none" aria-hidden="true">—</span>}
                </button>
              );
            })}
          </div>
          {notice && <p role="status" className="rounded-xl bg-amber-50 p-2 text-sm text-amber-900">{notice}</p>}

          <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-charcoal-muted" aria-hidden="true">
            {(['delivered', 'skipped', 'missed', 'none'] as DayStatus[]).map((s) => (
              <li key={s} className="flex items-center gap-1"><span className={`inline-block h-3 w-3 rounded border ${DAY_STYLE[s]}`} />{t.status[s]}</li>
            ))}
          </ul>
          <p className="text-sm font-bold text-charcoal">{t.summary(view.delivered, view.skipped, view.missed)}</p>
          <p className="text-sm text-charcoal">{t.litres(view.litres, view.expectedLitres)}</p>
        </>
      )}
    </section>
  );
}
