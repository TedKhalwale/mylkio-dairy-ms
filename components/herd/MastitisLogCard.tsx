'use client';

import React, { useMemo, useState } from 'react';
import { Droplets } from 'lucide-react';
import type { CmtScore, Cow, HealthEvent, Language, Quarter } from '@/types';
import { Dialog, fieldInput, fieldLabel, primaryButton, secondaryButton } from '@/components/ui/Dialog';
import { farmToday, formatFarmDate } from '@/lib/dates';
import { CMT_SCORES, QUARTERS, mastitisLog } from '@/lib/mastitis';
import { MASTITIS_COPY } from '@/lib/mastitis-copy';

type NewHealth = Omit<HealthEvent, 'id' | 'createdAt' | 'farmId'>;

/** Herd, Health: CMT results quarter by quarter, positive cows first, and milking cows due a test. Every plan. */
export function MastitisLogCard({ cows, events, lang, onSave }: {
  cows: Cow[];
  events: HealthEvent[];
  lang: Language;
  /** Missing when this person cannot record health. */
  onSave?: (event: NewHealth) => void;
}) {
  const t = MASTITIS_COPY[lang];
  const today = farmToday();
  const log = useMemo(() => mastitisLog(events, cows, today), [events, cows, today]);
  const [open, setOpen] = useState(false);

  return (
    <section aria-labelledby="mastitis-heading" className="card space-y-3 p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 id="mastitis-heading" className="flex items-center gap-2 font-display text-xl font-bold text-charcoal">
            <Droplets className="h-5 w-5 text-sage" aria-hidden="true" />{t.heading}
          </h2>
          <p className="text-sm text-charcoal-muted">{t.intro}</p>
        </div>
        {onSave && <button type="button" className="chip-btn" onClick={() => setOpen(true)}>{t.record}</button>}
      </div>

      {log.cows.length === 0 ? <p className="text-charcoal-light">{t.empty}</p> : (
        <ul className="divide-y divide-ivory-border border-y border-ivory-border">
          {log.cows.map((c) => (
            <li key={c.cowId} className="space-y-1 py-3 text-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <p className="font-bold text-charcoal">{c.cowTag}{c.cowName ? ` (${c.cowName})` : ''}</p>
                <span className="text-xs text-charcoal-muted">{formatFarmDate(c.date, lang)}</span>
              </div>
              <p className="text-charcoal">{t.result(c.cmt)}</p>
              {c.positive.length > 0 && <p className="rounded-xl bg-rose-50 p-2 font-semibold text-rose-900">{t.positive}</p>}
              {c.repeated.length > 0 && <p className="text-rose-800">{t.repeated(c.repeated)}</p>}
            </li>
          ))}
        </ul>
      )}
      {log.untested.length > 0 && <p className="text-sm text-charcoal-muted">{t.untested(log.untested.map((c) => c.tag).join(', '))}</p>}
      <p className="text-xs text-charcoal-muted">{t.note}</p>

      {open && onSave && <TestDialog cows={cows} lang={lang} today={today} onClose={() => setOpen(false)} onSave={(e) => { onSave(e); setOpen(false); }} />}
    </section>
  );
}

function TestDialog({ cows, lang, today, onSave, onClose }: {
  cows: Cow[]; lang: Language; today: string; onSave: (e: NewHealth) => void; onClose: () => void;
}) {
  const t = MASTITIS_COPY[lang];
  // Milking cows first: they are the ones tested.
  const choices = useMemo(() => cows.filter((c) => !['sold', 'deceased', 'archived'].includes(c.status))
    .sort((a, b) => Number(b.status === 'lactating') - Number(a.status === 'lactating') || a.tag.localeCompare(b.tag)), [cows]);
  const [cowId, setCowId] = useState(choices[0]?.id ?? '');
  const [date, setDate] = useState(today);
  const [cmt, setCmt] = useState<Record<Quarter, CmtScore>>({ fl: 'n', fr: 'n', rl: 'n', rr: 'n' });
  const [notes, setNotes] = useState('');
  const cow = choices.find((c) => c.id === cowId);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cow || !date || date > today) return;
    onSave({ cowId: cow.id, cowTag: cow.tag, cowName: cow.name, date, type: 'mastitis_test', cmt, notes: notes.trim() || undefined });
  };

  return (
    <Dialog open onClose={onClose} title={t.form.title} icon={<Droplets className="h-5 w-5" />}
      footer={<>
        <button type="button" className={secondaryButton} onClick={onClose}>{t.form.cancel}</button>
        <button type="submit" form="mastitis-test" className={primaryButton} disabled={!cow}>{t.form.save}</button>
      </>}>
      {choices.length === 0 ? <p className="text-sm text-charcoal-muted">{t.form.noCow}</p> : (
        <form id="mastitis-test" onSubmit={submit} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="cmt-cow" className={fieldLabel}>{t.form.cow}</label>
              <select id="cmt-cow" value={cowId} onChange={(e) => setCowId(e.target.value)} className={fieldInput}>
                {choices.map((c) => <option key={c.id} value={c.id}>{c.tag}{c.name ? ` (${c.name})` : ''}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="cmt-date" className={fieldLabel}>{t.form.date}</label>
              <input id="cmt-date" type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} className={fieldInput} required />
            </div>
          </div>
          {/* Laid out like the udder seen from behind: front pair, then rear pair. */}
          <div className="grid grid-cols-2 gap-3">
            {QUARTERS.map((q) => (
              <div key={q}>
                <label htmlFor={`cmt-${q}`} className={fieldLabel}>{t.quarters[q]}</label>
                <select id={`cmt-${q}`} value={cmt[q]} onChange={(e) => setCmt({ ...cmt, [q]: e.target.value as CmtScore })} className={fieldInput}>
                  {CMT_SCORES.map((s) => <option key={s} value={s}>{t.scores[s]}</option>)}
                </select>
              </div>
            ))}
          </div>
          <div>
            <label htmlFor="cmt-notes" className={fieldLabel}>{t.form.notes}</label>
            <input id="cmt-notes" type="text" value={notes} onChange={(e) => setNotes(e.target.value)} className={fieldInput} />
          </div>
        </form>
      )}
    </Dialog>
  );
}
