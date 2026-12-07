// Wording for the mastitis test log, in English and Kiswahili, side by side
// (tests/app-copy.test.ts checks both are complete).

import type { CmtScore, Quarter } from '@/types';
import { QUARTERS } from './mastitis';

const enQuarters: Record<Quarter, string> = { fl: 'front left', fr: 'front right', rl: 'rear left', rr: 'rear right' };
const swQuarters: Record<Quarter, string> = { fl: 'mbele kushoto', fr: 'mbele kulia', rl: 'nyuma kushoto', rr: 'nyuma kulia' };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "Front left 2, rear right trace", or the all-negative text. */
const summary = (names: Record<Quarter, string>, trace: string, allNegative: string) => (cmt: Record<Quarter, CmtScore>) => {
  const parts = QUARTERS.filter((q) => cmt[q] !== 'n').map((q) => `${names[q]} ${cmt[q] === 't' ? trace : cmt[q]}`);
  return parts.length ? cap(parts.join(', ')) : allNegative;
};

export const MASTITIS_COPY = {
  en: {
    heading: 'Mastitis tests (CMT)',
    intro: 'The California Mastitis Test finds hidden mastitis before the milk looks wrong. Record each quarter after testing.',
    record: 'Record a test',
    empty: 'No mastitis tests recorded yet.',
    quarters: { fl: 'Front left', fr: 'Front right', rl: 'Rear left', rr: 'Rear right' } satisfies Record<Quarter, string>,
    scores: { n: 'Negative', t: 'Trace', 1: '1 (weak)', 2: '2', 3: '3 (strong)' } satisfies Record<CmtScore, string>,
    result: summary(enQuarters, 'trace', 'All quarters negative'),
    positive: 'Positive: talk to your vet about this cow.',
    repeated: (quarters: Quarter[]) => `${cap(quarters.map((q) => enQuarters[q]).join(', '))} positive in two tests in a row.`,
    untested: (tags: string) => `Milking cows not tested in the last 30 days: ${tags}.`,
    note: 'A positive test is a sign to call your vet, not a diagnosis. Mylkio does not suggest treatment.',
    form: { title: 'Record a mastitis test', cow: 'Cow', date: 'Date tested', notes: 'Notes', save: 'Save test', cancel: 'Cancel', noCow: 'Add a cow first.' },
  },
  sw: {
    heading: 'Vipimo vya kiwele (CMT)',
    intro: 'Kipimo cha California Mastitis Test hugundua ugonjwa wa kiwele uliojificha kabla maziwa hayajaonekana kuharibika. Rekodi kila robo ya kiwele baada ya kupima.',
    record: 'Rekodi kipimo',
    empty: 'Hakuna vipimo vya kiwele vilivyorekodiwa bado.',
    quarters: { fl: 'Mbele kushoto', fr: 'Mbele kulia', rl: 'Nyuma kushoto', rr: 'Nyuma kulia' } satisfies Record<Quarter, string>,
    scores: { n: 'Hasi', t: 'Dalili', 1: '1 (kidogo)', 2: '2', 3: '3 (sana)' } satisfies Record<CmtScore, string>,
    result: summary(swQuarters, 'dalili kidogo', 'Robo zote ni hasi'),
    positive: 'Chanya: zungumza na daktari wa mifugo kuhusu ng’ombe huyu.',
    repeated: (quarters: Quarter[]) => `${cap(quarters.map((q) => swQuarters[q]).join(', '))} chanya katika vipimo viwili mfululizo.`,
    untested: (tags: string) => `Ng’ombe wanaokamuliwa ambao hawajapimwa siku 30 zilizopita: ${tags}.`,
    note: 'Kipimo chanya ni ishara ya kumwita daktari wa mifugo, si utambuzi wa ugonjwa. Mylkio haipendekezi matibabu.',
    form: { title: 'Rekodi kipimo cha kiwele', cow: 'Ng’ombe', date: 'Tarehe ya kupima', notes: 'Maelezo', save: 'Hifadhi kipimo', cancel: 'Ghairi', noCow: 'Ongeza ng’ombe kwanza.' },
  },
} as const;
