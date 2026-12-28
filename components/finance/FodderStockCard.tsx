'use client';

import React, { useState } from 'react';
import { Warehouse } from 'lucide-react';
import type { ExpenseRecord, Farm, FeedType, FeedUnit, FodderStock, Language } from '@/types';
import { Dialog, fieldInput, fieldLabel, primaryButton, secondaryButton } from '@/components/ui/Dialog';
import { LockedFeature } from '@/components/billing/LockedFeature';
import { farmToday, formatFarmDate } from '@/lib/dates';
import { feedTypeOf, FEED_TYPES, FEED_UNITS } from '@/lib/feed-cost';
import { FEED_COPY, FEED_UNIT_NAMES } from '@/lib/feed-copy';
import { FODDER_COPY } from '@/lib/fodder-copy';
import { feedLeft, stockProblem, withCount } from '@/lib/fodder-stock';
import { canUse } from '@/lib/plans';

/** Finance: the feed in store and how many days it will last, against the dry season. Farmer and up. */
export function FodderStockCard({ farm, expenses, subscription, lang, onUpdateFarm }: {
  farm: Farm;
  expenses: ExpenseRecord[];
  subscription?: { plan: string; status?: string; renewsAt?: string } | null;
  lang: Language;
  onUpdateFarm: (farm: Farm) => void;
}) {
  const t = FODDER_COPY[lang];
  const [editing, setEditing] = useState<FodderStock | 'new' | null>(null);
  if (!canUse(subscription, 'fodderStock')) return <LockedFeature feature="fodderStock" />;

  const today = farmToday();
  const lines = (farm.fodderStock ?? []).map((s) => feedLeft(s, expenses, today)).sort((a, b) => a.daysLeft - b.daysLeft);
  const save = (stock: FodderStock) => { onUpdateFarm({ ...farm, fodderStock: withCount(farm.fodderStock, stock) }); setEditing(null); };
  const remove = (type: FeedType) => {
    if (confirm(t.removeConfirm)) onUpdateFarm({ ...farm, fodderStock: (farm.fodderStock ?? []).filter((s) => s.feedType !== type) });
  };

  return (
    <section aria-labelledby="fodder-heading" className="card space-y-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="fodder-heading" className="flex items-center gap-2 text-base font-bold text-charcoal">
          <Warehouse className="h-4 w-4 text-sage" aria-hidden="true" />{t.heading}
        </h2>
        <button type="button" className="chip-btn" onClick={() => setEditing('new')}>{t.add}</button>
      </div>

      {lines.length === 0 ? <p className="text-sm text-charcoal-light">{t.empty}</p> : (
        <ul className="divide-y divide-ivory-border border-y border-ivory-border">
          {lines.map((l) => {
            const { stock } = l;
            const season = t.dry[l.dry.id];
            return (
              <li key={stock.feedType} className="space-y-1 py-3 text-sm text-charcoal">
                <p className="font-bold">{FEED_COPY[lang].types[stock.feedType]}</p>
                <p>{l.inStore > 0 ? <>{t.left(t.qty(l.inStore, stock.unit), l.daysLeft)} <span className="text-charcoal-muted">{t.runsOut(formatFarmDate(l.runsOutOn, lang))}</span></> : t.out}</p>
                <p className={l.shortDays > 0 ? 'rounded-xl bg-amber-50 p-2 text-amber-900' : 'text-sage'}>
                  {l.shortDays > 0 ? t.short(season, l.shortDays, t.qty(l.needed, stock.unit)) : t.lasts(season, formatFarmDate(l.dry.ends, lang))}
                </p>
                {l.needed > 0 && <FeedBudget key={stock.unit} stock={stock} needed={l.needed} today={today} expenses={expenses} lang={lang} />}
                {l.bought > 0 && <p className="text-xs text-charcoal-muted">{t.bought(t.qty(l.bought, stock.unit))}</p>}
                {l.stale && <p className="text-xs text-charcoal-muted">{t.stale(l.daysSinceCount)}</p>}
                <div className="flex flex-wrap gap-2 pt-1">
                  <button type="button" className="chip-btn" onClick={() => setEditing(stock)}>{t.update}</button>
                  <button type="button" className="chip-btn" onClick={() => remove(stock.feedType)}>{t.remove}</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {lines.length > 0 && <p className="text-xs text-charcoal-muted">{t.note}</p>}

      {editing && <CountDialog lang={lang} today={today} start={editing === 'new' ? null : editing} onSave={save} onClose={() => setEditing(null)} />}
    </section>
  );
}

function CountDialog({ lang, today, start, onSave, onClose }: {
  lang: Language; today: string; start: FodderStock | null; onSave: (s: FodderStock) => void; onClose: () => void;
}) {
  const t = FODDER_COPY[lang].form;
  const [feedType, setFeedType] = useState<FeedType>(start?.feedType ?? 'hay');
  const [unit, setUnit] = useState<FeedUnit>(start?.unit ?? 'bale');
  const [quantity, setQuantity] = useState('');
  const [dailyUse, setDailyUse] = useState(start ? String(start.dailyUse) : '');
  const [countedOn, setCountedOn] = useState(today);
  const [error, setError] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const stock: FodderStock = { feedType, unit, quantity: quantity === '' ? NaN : Number(quantity), dailyUse: Number(dailyUse), countedOn };
    const problem = stockProblem(stock, today);
    if (problem) { setError(t.problems[problem]); return; }
    onSave(stock);
  };

  return (
    <Dialog open onClose={onClose} title={t.title} icon={<Warehouse className="h-5 w-5" />}
      footer={<>
        <button type="button" className={secondaryButton} onClick={onClose}>{t.cancel}</button>
        <button type="submit" form="fodder-count" className={primaryButton}>{t.save}</button>
      </>}>
      <form id="fodder-count" onSubmit={submit} className="space-y-3" noValidate>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="fodder-type" className={fieldLabel}>{t.type}</label>
            <select id="fodder-type" value={feedType} disabled={Boolean(start)} onChange={(e) => setFeedType(e.target.value as FeedType)} className={fieldInput}>
              {FEED_TYPES.map((ft) => <option key={ft} value={ft}>{FEED_COPY[lang].types[ft]}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="fodder-unit" className={fieldLabel}>{t.unit}</label>
            <select id="fodder-unit" value={unit} onChange={(e) => setUnit(e.target.value as FeedUnit)} className={fieldInput}>
              {FEED_UNITS.map((u) => <option key={u} value={u}>{FEED_UNIT_NAMES[lang][u]}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="fodder-qty" className={fieldLabel}>{t.quantity}</label>
            <input id="fodder-qty" type="number" inputMode="decimal" step="any" min="0" value={quantity} onChange={(e) => setQuantity(e.target.value)} className={fieldInput} required />
          </div>
          <div>
            <label htmlFor="fodder-daily" className={fieldLabel}>{t.dailyUse}</label>
            <input id="fodder-daily" type="number" inputMode="decimal" step="any" min="0" value={dailyUse} onChange={(e) => setDailyUse(e.target.value)} className={fieldInput} required />
          </div>
          <div>
            <label htmlFor="fodder-date" className={fieldLabel}>{t.countedOn}</label>
            <input id="fodder-date" type="date" max={today} value={countedOn} onChange={(e) => setCountedOn(e.target.value)} className={fieldInput} required />
          </div>
        </div>
        {error && <p role="alert" className="text-sm font-semibold text-rose-700">{error}</p>}
      </form>
    </Dialog>
  );
}

function FeedBudget({ stock, needed, today, expenses, lang }: {
  stock: FodderStock; needed: number; today: string; expenses: ExpenseRecord[]; lang: Language;
}) {
  const [quote, setQuote] = useState<string | null>(null);
  const last = expenses.filter(e => !('voidedAt' in e && e.voidedAt) && e.category === 'feed'
    && feedTypeOf(e) === stock.feedType && e.unit === stock.unit && e.date <= today
    && (e.quantity ?? 0) > 0 && e.amount > 0).sort((a, b) => b.date.localeCompare(a.date))[0];
  const price = quote ?? (last?.quantity ? (last.amount / last.quantity).toFixed(2) : '');
  const sw = lang === 'sw';
  return (
    <div className="flex flex-wrap items-center gap-3 py-2">
      <label className="font-medium">KSh / {FEED_UNIT_NAMES[lang][stock.unit]}
        <input type="number" step="any" min="0" inputMode="decimal" className="field max-w-32"
          value={price} onChange={e => setQuote(e.target.value)} />
      </label>
      <div>
        {Number(price) > 0 && <strong>{sw ? 'Bajeti ya ziada' : 'Shortfall budget'} · KSh {Math.ceil(needed * Number(price)).toLocaleString('en-KE')}</strong>}
        <p className="text-xs text-charcoal-muted">{quote === null && last
          ? (sw ? 'Bei ya mwisho' : 'Last purchase') + ' · ' + formatFarmDate(last.date, lang)
          : (sw ? 'Weka bei ya sasa kukadiria gharama.' : 'Enter a current quote to estimate the cost.')}</p>
      </div>
    </div>
  );
}
