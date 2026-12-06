// Wording for the official animal ID and vaccinations by disease, in English and Kiswahili, side by side
// (tests/app-copy.test.ts checks both are complete). It never suggests a vaccine interval.

import type { VaccineDisease } from '@/types';

export const VACCINATION_COPY = {
  en: {
    diseases: {
      fmd: 'Foot and mouth disease (FMD)', lsd: 'Lumpy skin disease (LSD)', anthrax: 'Anthrax', blackquarter: 'Blackquarter',
      brucellosis: 'Brucellosis', ecf: 'East Coast Fever (ITM)', rvf: 'Rift Valley fever', other: 'Other vaccine',
    } satisfies Record<VaccineDisease, string>,
    vaccineFor: 'Vaccine against',
    officialId: 'Official animal ID',
    officialIdHint: 'The government ID on her ear tag or registration (for example ANITRAC or KIAMIS), copied as it is written.',
    officialIdShort: (id: string) => `Official ID ${id}`,
    cowHeading: 'Vaccinations',
    cowEmpty: 'No vaccinations recorded for her yet.',
    lastGiven: (date: string) => `Last given ${date}`,
    upToDate: (date: string) => `Booster due ${date}`,
    due: (date: string) => `Booster was due ${date}`,
    noBooster: 'No booster date recorded',
    farmHeading: 'Vaccination status',
    farmIntro: 'Your herd now, by disease, from the vaccinations and booster dates you recorded.',
    farmEmpty: 'Record vaccinations, with the next booster date from your vet, to see which cows are covered.',
    covered: (n: number, herd: number) => `${n} of ${herd} up to date`,
    overdue: (tags: string) => `Booster overdue: ${tags}`,
    noDate: (n: number) => (n === 1 ? '1 without a booster date' : `${n} without a booster date`),
    never: (n: number) => (n === 1 ? '1 with no vaccination recorded' : `${n} with no vaccination recorded`),
    note: 'Booster dates come from your vet or the vaccine label. Ask your county veterinary office about the next vaccination campaign.',
  },
  sw: {
    diseases: {
      fmd: 'Ugonjwa wa miguu na midomo (FMD)', lsd: 'Ugonjwa wa ngozi (LSD)', anthrax: 'Kimeta (Anthrax)', blackquarter: 'Blackquarter',
      brucellosis: 'Brucellosis', ecf: 'Ndigana (East Coast Fever, ITM)', rvf: 'Homa ya Bonde la Ufa (RVF)', other: 'Chanjo nyingine',
    } satisfies Record<VaccineDisease, string>,
    vaccineFor: 'Chanjo dhidi ya',
    officialId: 'Nambari rasmi ya mnyama',
    officialIdHint: 'Nambari ya serikali iliyo kwenye kitambulisho chake cha sikio au usajili (kwa mfano ANITRAC au KIAMIS), kama ilivyoandikwa.',
    officialIdShort: (id: string) => `Nambari rasmi ${id}`,
    cowHeading: 'Chanjo',
    cowEmpty: 'Hakuna chanjo iliyorekodiwa kwake bado.',
    lastGiven: (date: string) => `Ilitolewa mwisho ${date}`,
    upToDate: (date: string) => `Chanjo ya nyongeza ${date}`,
    due: (date: string) => `Chanjo ya nyongeza ilipaswa ${date}`,
    noBooster: 'Hakuna tarehe ya nyongeza iliyorekodiwa',
    farmHeading: 'Hali ya chanjo',
    farmIntro: 'Mifugo yako sasa, kwa kila ugonjwa, kutoka kwenye chanjo na tarehe za nyongeza ulizorekodi.',
    farmEmpty: 'Rekodi chanjo, pamoja na tarehe ya nyongeza kutoka kwa daktari wako, kuona ng’ombe waliolindwa.',
    covered: (n: number, herd: number) => `${n} kati ya ${herd} wako sawa`,
    overdue: (tags: string) => `Nyongeza imechelewa: ${tags}`,
    noDate: (n: number) => (n === 1 ? '1 bila tarehe ya nyongeza' : `${n} bila tarehe ya nyongeza`),
    never: (n: number) => (n === 1 ? '1 bila chanjo iliyorekodiwa' : `${n} bila chanjo iliyorekodiwa`),
    note: 'Tarehe za nyongeza hutoka kwa daktari wako au lebo ya chanjo. Uliza ofisi ya mifugo ya kaunti yako kuhusu kampeni ijayo ya chanjo.',
  },
} as const;
