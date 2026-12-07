// Wording for "Feed in store" (fodder stock and days of feed left), in English and Kiswahili, side by side
// (tests/app-copy.test.ts checks both are complete).

import type { FeedUnit } from '@/types';
import { FEED_UNIT_NAMES } from './feed-copy';
import type { DrySeasonId } from './fodder-stock';

const num = (n: number) => n.toLocaleString('en-KE', { maximumFractionDigits: 1 });
const enQty = (n: number, unit: FeedUnit) => `${num(n)} ${FEED_UNIT_NAMES.en[unit]}${n === 1 || unit === 'kg' ? '' : 's'}`;
const swQty = (n: number, unit: FeedUnit) => `${FEED_UNIT_NAMES.sw[unit]} ${num(n)}`;

export const FODDER_COPY = {
  en: {
    heading: 'Feed in store',
    empty: 'Count the hay, silage or other feed you have stored, and say how much the herd eats a day. Mylkio tells you how many days it will last and whether it will see you through the dry season.',
    add: 'Count a feed', update: 'Count again', remove: 'Remove',
    removeConfirm: 'Remove this feed from the store list?',
    qty: enQty,
    left: (qty: string, days: number) => `About ${qty} left: ${days === 1 ? '1 day' : `${days} days`}`,
    runsOut: (date: string) => `(to ${date})`,
    out: 'Used up, by your count and daily use.',
    dry: { short_dry: 'the short dry season (January–February)', long_dry: 'the cool dry season (June–September)' } satisfies Record<DrySeasonId, string>,
    lasts: (season: string, ends: string) => `Enough for ${season}, which usually ends ${ends}.`,
    short: (season: string, days: number, qty: string) => `Short by ${days === 1 ? '1 day' : `${days} days`} for ${season}: about ${qty} more to buy or conserve.`,
    bought: (qty: string) => `Includes ${qty} bought since the count.`,
    stale: (days: number) => `Counted ${days} days ago. Count again for a better figure.`,
    note: 'Estimated from your count, the same feed bought since (recorded as an expense with the same unit) and the daily use you gave. Dry seasons differ by area. Not advice on what to feed.',
    form: {
      title: 'Count a feed in store', type: 'What feed', unit: 'Unit', quantity: 'How much is in store',
      dailyUse: 'How much the herd uses a day', countedOn: 'Date counted', save: 'Save', cancel: 'Cancel',
      problems: { quantity: 'Enter how much is in store (0 or more).', dailyUse: 'Enter how much is used a day (more than 0).', date: 'The date counted cannot be in the future.' },
    },
  },
  sw: {
    heading: 'Chakula kilichohifadhiwa',
    empty: 'Hesabu nyasi kavu, sileji au chakula kingine ulichohifadhi, na useme mifugo hula kiasi gani kwa siku. Mylkio itakuambia kitadumu siku ngapi na kama kitatosha hadi mwisho wa kiangazi.',
    add: 'Hesabu chakula', update: 'Hesabu tena', remove: 'Ondoa',
    removeConfirm: 'Ondoa chakula hiki kwenye orodha ya hifadhi?',
    qty: swQty,
    left: (qty: string, days: number) => `Kimebaki takriban ${qty}: siku ${days}`,
    runsOut: (date: string) => `(hadi ${date})`,
    out: 'Kimekwisha, kwa hesabu yako na matumizi ya kila siku.',
    dry: { short_dry: 'kiangazi kifupi (Januari–Februari)', long_dry: 'kiangazi cha baridi (Juni–Septemba)' } satisfies Record<DrySeasonId, string>,
    lasts: (season: string, ends: string) => `Kinatosha kwa ${season}, ambacho kwa kawaida huisha ${ends}.`,
    short: (season: string, days: number, qty: string) => `Kitapungua kwa siku ${days} kwa ${season}: takriban ${qty} zaidi za kununua au kuhifadhi.`,
    bought: (qty: string) => `Ikijumuisha ${qty} zilizonunuliwa tangu kuhesabu.`,
    stale: (days: number) => `Kilihesabiwa siku ${days} zilizopita. Hesabu tena upate makadirio bora.`,
    note: 'Makadirio kutoka kwa hesabu yako, chakula hicho hicho kilichonunuliwa baadaye (kilichorekodiwa kama gharama kwa kipimo hicho hicho) na matumizi ya kila siku uliyotoa. Kiangazi hutofautiana kwa eneo. Si ushauri wa nini cha kulisha.',
    form: {
      title: 'Hesabu chakula kilichohifadhiwa', type: 'Aina ya chakula', unit: 'Kipimo', quantity: 'Kiasi kilichopo',
      dailyUse: 'Mifugo hutumia kiasi gani kwa siku', countedOn: 'Tarehe ya kuhesabu', save: 'Hifadhi', cancel: 'Ghairi',
      problems: { quantity: 'Weka kiasi kilichopo (0 au zaidi).', dailyUse: 'Weka kiasi kinachotumika kwa siku (zaidi ya 0).', date: 'Tarehe ya kuhesabu haiwezi kuwa ya baadaye.' },
    },
  },
} as const;
