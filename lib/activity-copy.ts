// Wording for "Activity by person", in English and Kiswahili, side by side
// (tests/app-copy.test.ts checks both are complete).

import { formatKsh } from './money';

const l = (n: number) => `${n.toLocaleString('en-KE', { maximumFractionDigits: 1 })} L`;

export const ACTIVITY_COPY = {
  en: {
    heading: 'Activity by person',
    intro: 'What each person on the farm saved, by the day it was saved.',
    period: 'Period',
    periods: { thisMonth: 'This month', lastMonth: 'Last month', last7: 'Last 7 days' },
    empty: 'Nothing was saved in this period.',
    unknown: 'Not known (saved before names were kept)',
    kinds: { milk: 'milk', health: 'health', breeding: 'breeding', deliveries: 'deliveries', payments: 'payments', expenses: 'expenses' },
    total: (n: number) => `${n} ${n === 1 ? 'record' : 'records'}`,
    voided: (n: number) => `${n} voided`,
    show: 'Show records',
    more: (n: number) => `and ${n} more`,
    voidedTag: 'voided',
    savedOn: (date: string) => `saved ${date}`,
    detail: {
      milk: (litres: number, session: string) => `Milk ${l(litres)} (${session === 'total' ? 'day total' : session})`,
      health: (cow: string, what: string) => `${cow}: ${what}`,
      breeding: (cow: string, what: string) => `${cow}: ${what}`,
      deliveries: (litres: number, buyer: string) => `Delivered ${l(litres)} to ${buyer}`,
      payments: (amount: number, buyer: string) => `Payment ${formatKsh(amount)} from ${buyer}`,
      expenses: (amount: number, what: string) => `Expense ${formatKsh(amount)}: ${what}`,
    },
    note: 'Names are kept on milk, health and breeding records, and from now on on deliveries, payments and expenses.',
  },
  sw: {
    heading: 'Kazi ya kila mtu',
    intro: 'Kila mtu shambani alichohifadhi, kwa siku alipohifadhi.',
    period: 'Kipindi',
    periods: { thisMonth: 'Mwezi huu', lastMonth: 'Mwezi uliopita', last7: 'Siku 7 zilizopita' },
    empty: 'Hakuna kilichohifadhiwa katika kipindi hiki.',
    unknown: 'Haijulikani (zilihifadhiwa kabla majina hayajawekwa)',
    kinds: { milk: 'maziwa', health: 'afya', breeding: 'uzazi', deliveries: 'kupeleka', payments: 'malipo', expenses: 'matumizi' },
    total: (n: number) => `rekodi ${n}`,
    voided: (n: number) => `${n} zimebatilishwa`,
    show: 'Onyesha rekodi',
    more: (n: number) => `na ${n} zaidi`,
    voidedTag: 'imebatilishwa',
    savedOn: (date: string) => `ilihifadhiwa ${date}`,
    detail: {
      milk: (litres: number, session: string) => `Maziwa ${l(litres)} (${session === 'total' ? 'jumla ya siku' : session})`,
      health: (cow: string, what: string) => `${cow}: ${what}`,
      breeding: (cow: string, what: string) => `${cow}: ${what}`,
      deliveries: (litres: number, buyer: string) => `Yamepelekwa ${l(litres)} kwa ${buyer}`,
      payments: (amount: number, buyer: string) => `Malipo ${formatKsh(amount)} kutoka kwa ${buyer}`,
      expenses: (amount: number, what: string) => `Matumizi ${formatKsh(amount)}: ${what}`,
    },
    note: 'Majina huwekwa kwenye rekodi za maziwa, afya na uzazi, na kuanzia sasa kwenye kupeleka, malipo na matumizi.',
  },
};
