// Wording for calf weights and weaning, in English and Kiswahili, side by side
// (tests/app-copy.test.ts checks both are complete).

const kg = (n: number) => `${n.toLocaleString('en-KE', { maximumFractionDigits: 1 })} kg`;

export const CALF_COPY = {
  en: {
    heading: 'Calves: weight and weaning',
    intro: 'Weigh calves with a scale or a weigh band and record it here, to see how fast each one is growing.',
    record: 'Record weight or weaning',
    empty: 'No calves in the herd. A calf is added when you record a calving.',
    age: (days: number) => (days < 70 ? `${days} days old` : `${Math.round(days / 7)} weeks old`),
    weight: (n: number) => `Weight ${kg(n)}`,
    last: (n: number, date: string) => `Last weighed ${kg(n)} on ${date}`,
    neverWeighed: 'Not weighed yet.',
    gain: (grams: number) => (grams >= 0 ? `Gaining about ${grams} g a day` : `Losing about ${-grams} g a day`),
    weaned: (date: string) => `Weaned ${date}`,
    notWeaned: 'Not weaned',
    lost: (n: number) => `Lost ${kg(n)} since the weighing before. Check on this calf, and ask your vet if it seems unwell.`,
    due: 'Not weighed in the last 30 days.',
    note: 'Growth is worked out from your weighings: the first to the last. Mylkio does not set target weights or give feeding advice.',
    form: {
      title: 'Record weight or weaning', calf: 'Calf', date: 'Date', weight: 'Weight (kg)', weightHint: 'Leave empty if you only record weaning.',
      weaned: 'Weaned (taken off milk) on this date', save: 'Save', cancel: 'Cancel', noCalf: 'There are no calves to record.',
      problems: { nothing: 'Enter a weight, or tick weaned.', weight: 'Enter a weight in kg (more than 0).', date: 'The date cannot be in the future.' },
    },
  },
  sw: {
    heading: 'Ndama: uzito na kuachishwa maziwa',
    intro: 'Pima ndama kwa mizani au utepe wa kupimia uzito na urekodi hapa, uone kila mmoja anavyokua.',
    record: 'Rekodi uzito au kuachishwa',
    empty: 'Hakuna ndama kwenye mifugo. Ndama huongezwa unaporekodi kuzaa.',
    age: (days: number) => (days < 70 ? `umri wa siku ${days}` : `umri wa wiki ${Math.round(days / 7)}`),
    weight: (n: number) => `Uzito ${kg(n)}`,
    last: (n: number, date: string) => `Alipimwa mwisho ${kg(n)} tarehe ${date}`,
    neverWeighed: 'Bado hajapimwa.',
    gain: (grams: number) => (grams >= 0 ? `Anaongeza takriban gramu ${grams} kwa siku` : `Anapungua takriban gramu ${-grams} kwa siku`),
    weaned: (date: string) => `Aliachishwa maziwa ${date}`,
    notWeaned: 'Bado hajaachishwa maziwa',
    lost: (n: number) => `Amepungua ${kg(n)} tangu kipimo kilichotangulia. Mwangalie ndama huyu, na umuulize daktari wa mifugo ikiwa anaonekana mgonjwa.`,
    due: 'Hajapimwa katika siku 30 zilizopita.',
    note: 'Ukuaji unahesabiwa kutoka kwa vipimo vyako: cha kwanza hadi cha mwisho. Mylkio haiweki uzito lengwa wala kutoa ushauri wa ulishaji.',
    form: {
      title: 'Rekodi uzito au kuachishwa', calf: 'Ndama', date: 'Tarehe', weight: 'Uzito (kg)', weightHint: 'Acha wazi ikiwa unarekodi kuachishwa tu.',
      weaned: 'Aliachishwa maziwa tarehe hii', save: 'Hifadhi', cancel: 'Ghairi', noCalf: 'Hakuna ndama wa kurekodi.',
      problems: { nothing: 'Weka uzito, au weka alama kwenye kuachishwa.', weight: 'Weka uzito kwa kg (zaidi ya 0).', date: 'Tarehe haiwezi kuwa ya baadaye.' },
    },
  },
} as const;
