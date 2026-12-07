'use client';

import React, { useMemo, useState } from 'react';
import { Baby } from 'lucide-react';
import type { Cow, HealthEvent, Language } from '@/types';
import { Dialog, fieldInput, fieldLabel, primaryButton, secondaryButton } from '@/components/ui/Dialog';
import { farmToday, formatFarmDate } from '@/lib/dates';
import { calfGrowth, calfRecordProblem } from '@/lib/calves';
import { CALF_COPY } from '@/lib/calf-copy';

type NewHealth = Omit<HealthEvent, 'id' | 'createdAt' | 'farmId'>;

/** Herd: each calf's age, last weight, daily gain and weaning. Every plan; workers can record. */
export function CalvesCard({ cows, events, lang, onSave }: {
  cows: Cow[];
  events: HealthEvent[];
  lang: Language;
  /** Missing when this person cannot record health. */
  onSave?: (event: NewHealth) => void;
}) {
  const t = CALF_COPY[lang];
  const today = farmToday();
  const calves = useMemo(() => calfGrowth(cows, events, today), [cows, events, today]);
  const [open, setOpen] = useState(false);
  const date = (d: string) => formatFarmDate(d, lang);

  return (
    <section aria-labelledby="calves-heading" className="card space-y-3 p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 id="calves-heading" className="flex items-center gap-2 font-display text-xl font-bold text-charcoal">
            <Baby className="h-5 w-5 text-sage" aria-hidden="true" />{t.heading}
          </h2>
          <p className="text-sm text-charcoal-muted">{t.intro}</p>
        </div>
        {onSave && calves.length > 0 && <button type="button" className="chip-btn" onClick={() => setOpen(true)}>{t.record}</button>}
      </div>

      {calves.length === 0 ? <p className="text-charcoal-light">{t.empty}</p> : (
        <ul className="divide-y divide-ivory-border border-y border-ivory-border">
          {calves.map((c) => (
            <li key={c.cow.id} className="space-y-1 py-3 text-sm text-charcoal">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <p className="font-bold">{c.cow.tag}{c.cow.name ? ` (${c.cow.name})` : ''}</p>
                {c.ageDays !== null && <span className="text-xs text-charcoal-muted">{t.age(c.ageDays)}</span>}
              </div>
              <p>{c.last ? t.last(c.last.kg, date(c.last.date)) : t.neverWeighed}{c.gainPerDay !== null && <span className="text-charcoal-muted">. {t.gain(c.gainPerDay)}</span>}</p>
              <p className={c.weanedOn ? 'text-sage' : 'text-charcoal-muted'}>{c.weanedOn ? t.weaned(date(c.weanedOn)) : t.notWeaned}</p>
              {c.lost !== null && <p className="rounded-xl bg-amber-50 p-2 text-amber-900">{t.lost(c.lost)}</p>}
              {c.due && c.last && <p className="text-xs text-charcoal-muted">{t.due}</p>}
            </li>
          ))}
        </ul>
      )}
      {calves.length > 0 && <p className="text-xs text-charcoal-muted">{t.note}</p>}

      {open && onSave && (
        <CalfDialog calves={calves.map((c) => c.cow)} cows={cows} lang={lang} today={today}
          onClose={() => setOpen(false)} onSave={(list) => { list.forEach(onSave); setOpen(false); }} />
      )}
    </section>
  );
}

function CalfDialog({ calves, cows, lang, today, onSave, onClose }: {
  calves: { id: string; tag: string; name?: string }[]; cows: Cow[]; lang: Language; today: string;
  onSave: (events: NewHealth[]) => void; onClose: () => void;
}) {
  const t = CALF_COPY[lang].form;
  const [cowId, setCowId] = useState(calves[0]?.id ?? '');
  const [date, setDate] = useState(today);
  const [weight, setWeight] = useState('');
  const [weaned, setWeaned] = useState(false);
  const [error, setError] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const cow = cows.find((c) => c.id === cowId);
    const weightKg = weight.trim() === '' ? null : Number(weight);
    const problem = calfRecordProblem({ weightKg, weaned, date }, today);
    if (!cow) return;
    if (problem) { setError(t.problems[problem]); return; }
    const base = { cowId: cow.id, cowTag: cow.tag, cowName: cow.name, date };
    onSave([
      ...(weightKg !== null ? [{ ...base, type: 'weighing' as const, weightKg }] : []),
      ...(weaned ? [{ ...base, type: 'weaning' as const }] : []),
    ]);
  };

  return (
    <Dialog open onClose={onClose} title={t.title} icon={<Baby className="h-5 w-5" />}
      footer={<>
        <button type="button" className={secondaryButton} onClick={onClose}>{t.cancel}</button>
        <button type="submit" form="calf-record" className={primaryButton}>{t.save}</button>
      </>}>
      <form id="calf-record" onSubmit={submit} className="space-y-3" noValidate>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="calf-cow" className={fieldLabel}>{t.calf}</label>
            <select id="calf-cow" value={cowId} onChange={(e) => setCowId(e.target.value)} className={fieldInput}>
              {calves.map((c) => <option key={c.id} value={c.id}>{c.tag}{c.name ? ` (${c.name})` : ''}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="calf-date" className={fieldLabel}>{t.date}</label>
            <input id="calf-date" type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} className={fieldInput} required />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="calf-weight" className={fieldLabel}>{t.weight}</label>
            <input id="calf-weight" type="number" inputMode="decimal" step="any" min="0" value={weight} onChange={(e) => setWeight(e.target.value)} className={fieldInput} />
            <p className="mt-1 text-xs text-charcoal-muted">{t.weightHint}</p>
          </div>
        </div>
        <label className="flex items-center gap-2.5 text-sm font-semibold text-charcoal">
          <input type="checkbox" checked={weaned} onChange={(e) => setWeaned(e.target.checked)} className="h-4 w-4" />
          {t.weaned}
        </label>
        {error && <p role="alert" className="text-sm font-semibold text-rose-700">{error}</p>}
      </form>
    </Dialog>
  );
}
