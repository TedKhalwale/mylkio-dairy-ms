// Wording for the household delivery calendar, in English and Kiswahili, side by side
// (tests/app-copy.test.ts checks both are complete).

const litres = (n: number) => `${n.toLocaleString('en-KE', { maximumFractionDigits: 1 })} L`;

export const DELIVERY_CALENDAR_COPY = {
  en: {
    heading: 'Delivery calendar',
    intro: 'Each day of the month for one customer. Tap a day the customer asked for no milk to mark it skipped; tap again to clear it.',
    customer: 'Customer',
    month: 'Month',
    previous: 'Previous month',
    next: 'Next month',
    none: 'No household or direct customers yet.',
    usual: (n: number) => `Usual order: ${litres(n)} a day`,
    noUsual: 'No usual daily order set. Add one with Edit buyer.',
    onDemand: 'Delivers on demand, so days without milk are not counted as missed.',
    summary: (delivered: number, skipped: number, missed: number) => `${delivered} delivered · ${skipped} skipped · ${missed} missed`,
    litres: (got: number, expected: number | null) => (expected === null ? `${litres(got)} delivered` : `${litres(got)} delivered of about ${litres(expected)} usual`),
    status: { delivered: 'Delivered', skipped: 'Skipped', missed: 'Missed', none: 'Not due' },
    dayLabel: (date: string, status: string, l: number) => `${date}: ${status}${l > 0 ? `, ${litres(l)}` : ''}`,
    cannotSkip: 'This day has a delivery. Void the delivery first if it did not happen.',
    weekdays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    usualField: 'Usual daily order (litres)',
    usualHint: 'For the delivery calendar. Leave empty if it changes.',
  },
  sw: {
    heading: 'Kalenda ya kupeleka maziwa',
    intro: 'Kila siku ya mwezi kwa mteja mmoja. Gusa siku ambayo mteja aliomba asiletewe maziwa kuiweka kama imerukwa; gusa tena kuiondoa.',
    customer: 'Mteja',
    month: 'Mwezi',
    previous: 'Mwezi uliopita',
    next: 'Mwezi ujao',
    none: 'Bado hakuna wateja wa nyumbani au wa moja kwa moja.',
    usual: (n: number) => `Agizo la kawaida: ${litres(n)} kwa siku`,
    noUsual: 'Hakuna agizo la kawaida la kila siku. Liongeze kwa Badilisha Mnunuzi.',
    onDemand: 'Hupelekewa akiagiza, kwa hivyo siku bila maziwa hazihesabiwi kama zimekosa.',
    summary: (delivered: number, skipped: number, missed: number) => `${delivered} zimepelekwa · ${skipped} zimerukwa · ${missed} zimekosa`,
    litres: (got: number, expected: number | null) => (expected === null ? `${litres(got)} zimepelekwa` : `${litres(got)} zimepelekwa kati ya takriban ${litres(expected)} za kawaida`),
    status: { delivered: 'Imepelekwa', skipped: 'Imerukwa', missed: 'Imekosa', none: 'Haihitajiki' },
    dayLabel: (date: string, status: string, l: number) => `${date}: ${status}${l > 0 ? `, ${litres(l)}` : ''}`,
    cannotSkip: 'Siku hii ina rekodi ya kupeleka. Batilisha rekodi hiyo kwanza ikiwa haikutokea.',
    weekdays: ['Jtt', 'Jnn', 'Jtn', 'Alh', 'Ijm', 'Jms', 'Jpl'],
    usualField: 'Agizo la kawaida la kila siku (lita)',
    usualHint: 'Kwa kalenda ya kupeleka. Acha wazi ikiwa hubadilika.',
  },
};
