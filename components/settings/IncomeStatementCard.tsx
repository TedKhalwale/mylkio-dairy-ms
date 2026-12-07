'use client';

import React, { useMemo, useState } from 'react';
import { Printer, Share2, Wallet } from 'lucide-react';
import type { Buyer, Delivery, ExpenseRecord, Farm, Language, PaymentRecord } from '@/types';
import { Dialog, primaryButton, secondaryButton } from '@/components/ui/Dialog';
import { LockedFeature } from '@/components/billing/LockedFeature';
import { farmToday, formatFarmDate } from '@/lib/dates';
import { reportMonthKeys } from '@/lib/farm-report';
import { STATEMENT_LENGTHS, incomeStatement, type StatementLength } from '@/lib/income-statement';
import { INCOME_COPY } from '@/lib/income-copy';
import { formatKsh } from '@/lib/money';
import { canUse } from '@/lib/plans';

export interface IncomeStatementData {
  buyers: Pick<Buyer, 'currentBalance'>[];
  deliveries: Delivery[];
  payments: PaymentRecord[];
  expenses: ExpenseRecord[];
}

const dash = '–';
const whole = (n: number | null) => (n === null ? dash : n.toLocaleString('en-KE', { maximumFractionDigits: 0 }));
const oneDecimal = (n: number | null) => (n === null ? dash : n.toLocaleString('en-KE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));

/** Settings, next to the farm report: the milk income statement for a lender. Farm Pro and up; owners and managers. */
export function IncomeStatementCard({ farm, data, subscription, lang }: {
  farm: Farm;
  data: IncomeStatementData;
  subscription?: { plan: string; status?: string; renewsAt?: string } | null;
  lang: Language;
}) {
  const t = INCOME_COPY[lang];
  const [open, setOpen] = useState(false);
  if (!canUse(subscription, 'incomeStatement')) return <LockedFeature feature="incomeStatement" />;
  return (
    <div className="space-y-3 rounded-2xl border border-gray-200/90 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <span className="rounded-xl bg-[#A8BFA5]/20 p-2 text-[#345C4A]"><Wallet className="h-5 w-5" aria-hidden="true" /></span>
        <div>
          <h2 className="text-base font-bold text-gray-900">{t.settingsTitle}</h2>
          <p className="text-sm text-gray-600">{t.settingsText}</p>
        </div>
      </div>
      <button type="button" className="btn btn-secondary" onClick={() => setOpen(true)}>{t.open}</button>
      {open && <IncomeStatementDialog farm={farm} data={data} lang={lang} onClose={() => setOpen(false)} />}
    </div>
  );
}

function IncomeStatementDialog({ farm, data, lang, onClose }: { farm: Farm; data: IncomeStatementData; lang: Language; onClose: () => void }) {
  const t = INCOME_COPY[lang];
  const today = farmToday();
  const thisMonth = today.slice(0, 7);
  const [endMonth, setEndMonth] = useState(thisMonth);
  const [length, setLength] = useState<StatementLength>(12);
  const endChoices = useMemo(() => reportMonthKeys(thisMonth, 24).reverse(), [thisMonth]);
  const monthLabel = (key: string, style: 'short' | 'long' = 'short') =>
    new Intl.DateTimeFormat(lang === 'sw' ? 'sw-KE' : 'en-KE', { month: style, year: 'numeric', timeZone: 'UTC' }).format(new Date(`${key}-01T00:00:00Z`));

  const s = useMemo(() => incomeStatement({ farm, ...data, endMonth, length, today }), [farm, data, endMonth, length, today]);
  const period = `${formatFarmDate(s.from, lang)} – ${formatFarmDate(s.to, lang)}`;

  // The phone's own share sheet (WhatsApp, SMS, email...); WhatsApp where there is none. Nothing is sent for the farmer.
  const share = async () => {
    const text = t.shareText(s, period, (key) => monthLabel(key));
    if (navigator.share) {
      try { await navigator.share({ title: t.title, text }); } catch { /* closed by the farmer */ }
      return;
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <Dialog
      open
      onClose={onClose}
      wide
      className="print-area"
      icon={<Wallet className="h-5 w-5" />}
      title={t.title}
      subtitle={s.farmName}
      footer={
        <>
          <label className="flex flex-wrap items-center gap-2 text-sm font-semibold text-gray-800">
            {t.length}
            <select value={length} onChange={(e) => setLength(Number(e.target.value) as StatementLength)} className="rounded-xl border border-gray-300 px-3 py-2">
              {STATEMENT_LENGTHS.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <label className="mr-auto flex flex-wrap items-center gap-2 text-sm font-semibold text-gray-800">
            {t.endMonth}
            <select value={endMonth} onChange={(e) => setEndMonth(e.target.value)} className="rounded-xl border border-gray-300 px-3 py-2">
              {endChoices.map((key) => <option key={key} value={key}>{monthLabel(key, 'long')}</option>)}
            </select>
          </label>
          <button type="button" className={secondaryButton} onClick={onClose}>{t.close}</button>
          <button type="button" className={secondaryButton} onClick={() => void share()}><Share2 className="h-4 w-4" /> {t.shareButton}</button>
          <button type="button" className={primaryButton} onClick={() => window.print()}><Printer className="h-4 w-4" /> {t.print}</button>
        </>
      }
    >
      <article className="farm-report space-y-4 text-gray-900" aria-label={t.title}>
        <header className="grid grid-cols-1 gap-x-6 gap-y-1 border-b border-gray-300 pb-3 text-sm sm:grid-cols-2">
          <p className="text-lg font-black sm:col-span-2">{s.farmName}</p>
          <p><span className="text-gray-600">{t.county}: </span>{s.county}</p>
          <p><span className="text-gray-600">{t.owner}: </span>{s.ownerName}</p>
          {s.ownerPhone && <p><span className="text-gray-600">{t.phone}: </span>{s.ownerPhone}</p>}
          <p><span className="text-gray-600">{t.statementDate}: </span>{formatFarmDate(s.statementDate, lang)}</p>
          <p className="sm:col-span-2"><span className="text-gray-600">{t.period}: </span>{period}</p>
        </header>

        <section aria-labelledby="income-summary">
          <h2 id="income-summary" className="mb-1 text-sm font-bold">{t.summary}</h2>
          <ul className="space-y-0.5 text-sm">
            <li className="flex justify-between gap-3"><span>{t.average}</span><strong className="tabular-nums">{s.averageReceived === null ? dash : formatKsh(s.averageReceived)}</strong></li>
            <li className="flex justify-between gap-3"><span>{t.monthsWithIncomeLabel}</span><strong className="tabular-nums">{t.monthsWithIncome(s.monthsWithIncome, s.months.length)}</strong></li>
            {s.lowest && <li className="flex justify-between gap-3"><span>{t.lowest}</span><strong className="tabular-nums">{monthLabel(s.lowest.key)} · {formatKsh(s.lowest.received)}</strong></li>}
            {s.highest && <li className="flex justify-between gap-3"><span>{t.highest}</span><strong className="tabular-nums">{monthLabel(s.highest.key)} · {formatKsh(s.highest.received)}</strong></li>}
            <li className="flex justify-between gap-3"><span>{t.owed}</span><strong className="tabular-nums">{t.owedValue(s.owedToFarm, s.buyersOwing)}</strong></li>
          </ul>
        </section>

        <section aria-labelledby="income-monthly">
          <h2 id="income-monthly" className="mb-1 text-sm font-bold">{t.monthly}</h2>
          <div className="overflow-x-auto">
          <table className="w-full min-w-[24rem] table-fixed border-collapse text-xs">
            <thead>
              <tr className="border-b border-gray-400 text-right">
                <th className="w-[22%] py-1 pr-2 text-left font-semibold">{t.month}</th>
                <th className="py-1 pr-2 font-semibold">{t.sold}</th>
                <th className="py-1 pr-2 font-semibold">{t.billed}</th>
                <th className="py-1 pr-2 font-semibold">{t.received}</th>
                <th className="py-1 pr-2 font-semibold">{t.expenses}</th>
                <th className="py-1 font-semibold">{t.net}</th>
              </tr>
            </thead>
            <tbody>
              {s.months.map((m) => (
                <tr key={m.key} className="border-b border-gray-100 text-right tabular-nums">
                  <td className="whitespace-nowrap py-1 pr-2 text-left">{monthLabel(m.key)}</td>
                  <td className="py-1 pr-2">{oneDecimal(m.sold)}</td>
                  <td className="py-1 pr-2">{whole(m.billed)}</td>
                  <td className="py-1 pr-2">{whole(m.received)}</td>
                  <td className="py-1 pr-2">{whole(m.expenses)}</td>
                  <td className="py-1">{whole(m.net)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-gray-400 text-right font-bold tabular-nums">
                <td className="py-1 pr-2 text-left">{t.total}</td>
                <td className="py-1 pr-2">{oneDecimal(s.totals.sold)}</td>
                <td className="py-1 pr-2">{whole(s.totals.billed)}</td>
                <td className="py-1 pr-2">{whole(s.totals.received)}</td>
                <td className="py-1 pr-2">{whole(s.totals.expenses)}</td>
                <td className="py-1">{whole(s.totals.net)}</td>
              </tr>
            </tfoot>
          </table>
          </div>
          <p className="mt-1 text-xs text-gray-600">{t.netNote}</p>
        </section>

        <section aria-labelledby="income-share">
          <h2 id="income-share" className="mb-1 text-sm font-bold">{t.share}</h2>
          {s.incomeShare ? (
            <ul className="space-y-0.5 text-sm">
              {(Object.keys(t.buyerTypes) as (keyof typeof t.buyerTypes)[]).map((key) => (
                <li key={key} className="flex justify-between gap-3"><span>{t.buyerTypes[key]}</span><strong className="tabular-nums">{s.incomeShare![key]}%</strong></li>
              ))}
            </ul>
          ) : <p className="text-sm text-gray-600">{t.noBilling}</p>}
        </section>

        <footer className="border-t border-gray-300 pt-2 text-xs italic text-gray-700">{t.footer}</footer>
      </article>
    </Dialog>
  );
}
