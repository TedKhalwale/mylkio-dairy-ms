import { FarmArt } from './FarmArt';

const sketches = {
  pasture: <>
    <circle cx="174" cy="37" r="21" fill="#f4dc7a" stroke="none" />
    <path d="M130 24q6-2 9 3 2-6 8-7m-34 16q5-2 8 2 2-5 7-6"/>
    <path d="M8 70Q41 48 96 58T184 53Q222 40 251 57M68 56Q99 29 142 51T249 65" />
    <path fill="white" d="M37 81V55l26-24 45 7 17 23-7 1v18z"/>
    <path d="m31 60 31-30 26 27 37 4M38 59l24-22 21 22v17M85 58l-2 1m-37 20V61h27v17m-26-16 23 16m2-16L49 78m8-24v-7h8v7zM95 65l11 1v8l-11-1z"/>
    <path strokeWidth="1" d="m71 35 18 19m-11-18 18 19m-10-18 17 19m-9-17 16 18m-8-17 15 18M42 61v16m35-16v14M52 61v4m5-4v8m5-8v7m5-7v4"/>
    <path fill="#e6eddc" d="M140 67c-11 3-13-12-6-14-2-9 10-18 16-7 10-1 14 10 8 16q-1 9-18 5ZM208 56c-18 2-14-15-10-17-3-12 14-14 16-4 12-2 14 11 8 15 1 7-7 10-14 6Z"/>
    <path d="M144 78V55m0 8 9-9m-9 11-7-6m71 11V41m0 12-6-7m6 4 8-8M2 89Q64 68 138 82t119-6M126 79q58-16 118-9M32 91q43-16 109 3t97-1M70 91q40 0 76 13m-43-10 20 8M19 83V64m-10 9 2 13m-6-8 23-8m-20 13 21-7"/>
    <path strokeWidth="1.3" d="m161 80 14-6m-4 8 18-10m-6 11 21-12m-8 12 21-12m-4 11 18-10m-4 8 10-6M85 99h11m-48-4h12m110 12h19"/>
  </>,
  ledger: <>
    <path d="M12 92q76-6 160 1m-133 5h65m59 0h63" opacity=".45"/>
    <g transform="translate(57 7) rotate(-7 68 48)">
      <path fill="#e4e9d7" d="M3 19Q31 10 68 25q31-13 65-5l6 65q-43-7-71 3-31-13-70-6z"/>
      <path fill="#fffdf5" d="M6 14Q40 7 68 22q32-15 61-9l6 64q-39-6-67 7-26-15-68-8z"/>
      <path d="M68 22v62M17 26q21-3 37 5m-38 5q22-2 38 4m-39 5q22-2 39 4m-40 5q23-1 39 5m-40 4q24-1 39 5m28-36q22-9 40-6M80 42q23-9 41-6M80 52q22-9 42-6M80 62q21-9 43-6m-43 16q23-9 44-6m-22-45 2 46" strokeWidth="1.4"/>
      <path fill="#f4dc7a" d="m118 64 43-60 7 5-43 60-13 9z"/>
      <path d="m156 11 7 5m-43 47 6 5m-11 6 2 1"/>
    </g>
    <g transform="translate(0 26) scale(.58)"><FarmArt className="h-24 w-24" kind="sprig" /></g>
  </>,
  dairy: <>
    <path d="M22 94q96-6 204 1m-166 5h44m16 3h59" opacity=".55"/>
    <circle cx="136" cy="47" r="40" fill="#f4dc7a" opacity=".55" stroke="none"/>
    <g transform="translate(30 28) scale(.75)"><FarmArt className="h-24 w-24" kind="grass" /></g>
    <g transform="translate(155 22) scale(.74)"><FarmArt className="h-24 w-24" kind="sprig" /></g>
    <g transform="translate(80 3) scale(1.04)"><FarmArt className="h-24 w-24" kind="can" /></g>
    <path d="M146 20q-5-10 8-11-2 10-8 11Zm0 0q9-6 13 1-7 4-13-1ZM92 13l3 6m-12 1 6 3m-9 7 6 1"/>
  </>,
};

export function FarmSketch({ scene, className }: {scene: keyof typeof sketches; className: string}) {
  return <svg viewBox="0 0 260 112" aria-hidden="true" className={className} fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {sketches[scene]}
  </svg>;
}
