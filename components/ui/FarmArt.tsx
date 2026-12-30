const drawings = {
  grass: <>
    <path d="M43 82Q39 31 12 20Q34 25 46 58Q42 26 57 5Q49 37 51 59Q65 23 87 28Q65 34 55 81M35 81Q30 56 7 49Q28 47 40 69M60 80Q68 56 89 51Q73 60 69 79M28 83Q52 79 76 83"/>
    <path d="M19 25Q39 46 44 74M53 23Q46 46 49 77M53 74Q63 42 76 33M31 66L21 57M61 78L73 64" strokeWidth="1"/>
  </>,
  can: <>
    <ellipse cx="46" cy="18" rx="20" ry="5"/>
    <path d="M39 13C39 4 53 4 53 13M26 18v6c1 6 39 6 40 0v-6M30 27v7L19 45q-2 2-2 7v26c0 10 58 10 58 0V52q0-5-3-8l-10-10v-7M19 46q26 9 54 0M17 74q28 9 58 0M30 33q15 6 32 0"/>
    <path d="M23 50v22m4-18v16m4-15v10m36-14v21m-4-19v19m-4-16v12M25 43l6-6m-2 7 5-6m-1 7 4-6" strokeWidth="1.2"/>
    <path d="M26 32Q5 60 29 64m32 0q27-5 6-31M30 60q16 4 30 0v8q-16 4-30 0z" />
  </>,
  cow: <>
    <path d="M29 32Q27 18 19 14Q33 13 37 23Q48 19 59 23Q63 13 77 14Q68 21 67 32M29 33Q18 24 4 33Q10 49 28 43M67 33Q78 24 92 33Q86 49 68 43M31 28C23 43 35 55 33 68C26 85 70 85 63 68C61 55 73 42 65 28M33 68Q48 59 63 68M37 79Q49 89 59 79M11 35l12 4m62-4-12 4"/>
    <path fill="currentColor" d="M33 26Q40 24 44 30C36 34 48 44 39 49Q28 49 30 35zM54 23Q56 33 67 36L64 26zM55 42q3-5 7-3-3 6-7 3M39 70l3 3-4-1zm18 0-3 3 4-1z"/>
    <path stroke="white" d="M34 39l4 2"/><path strokeWidth="1" d="M33 50l4 9m-1-8 3 6m23-7-4 10m1-11-4 8M46 26l2 6 3-6"/>
  </>,
  machine: <>
    <path d="M9 76h73M12 73V25Q9 14 4 14m8 16h15m-9 42V44l8-8h16l7 8v28M25 35v-6h18v6M19 46q14 6 29 0M25 50v17m4-16v14M58 72V53h22v19M63 53v-6h13v6m-11 5v8m5-8v8m5-8v8M40 29Q53 9 61 32q7 11 13 0"/>
    <circle cx="23" cy="77" r="9" fill="#f9f4e6"/><circle cx="23" cy="77" r="3"/><circle cx="74" cy="78" r="6"/>
    <path d="M67 32V13h5v19zm10 0V13h5v19zM69 33l6 7 5-7M75 40q18 23 7 24"/>
  </>,
  barn: <>
    <path d="M6 75q37-11 84 0M9 49l9-20 19-12 20 13 10 20-30-25zM37 17l35 4 11 9 9 21-25-1M16 44v28m43-27v25m28-19v22M25 70V49h23v21M25 49l23 20m0-20L25 69M33 36h8v7h-8zM68 55h11v8H68zM7 82q25-10 54-7m-35 9 24-8m-3 9 9-8 19 8m-2-7 15 5"/>
    <path d="M24 33l-7 8m41-8 7 14m-2-14 7 14m-1-14 7 14m-1-14 7 14M20 47v21m32-21v19" strokeWidth="1.2"/>
  </>,
  sprig: <>
    <path d="M15 91Q23 57 69 21M27 65Q4 52 15 21Q35 38 27 65ZM40 48Q30 24 53 6Q57 30 40 48ZM54 34Q62 11 89 9Q85 31 54 34ZM37 52Q62 31 90 43Q66 63 37 52ZM22 74Q47 54 71 72Q48 86 22 74Z"/>
    <path strokeWidth="1.3" d="M25 60 16 28m26 16 9-31m10 17 22-18M46 50l35-6M30 73l33-1M22 53l1-9m42 3 8-5M45 73l8-5"/>
  </>,
  drop: <path d="M48 7C42 27 20 45 20 61a28 28 0 0 0 56 0C76 45 54 27 48 7ZM30 59q-1 14 13 18" />,
};

export type Motif = keyof typeof drawings;
export function FarmArt({ kind, className }: { kind: Motif; className?: string }) {
  return <svg viewBox="0 0 96 96" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5"
    strokeLinejoin="round" strokeLinecap="round" className={className}>{drawings[kind]}</svg>;
}
