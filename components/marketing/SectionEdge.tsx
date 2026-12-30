import { FarmArt } from '@/components/ui/FarmArt';

const edges = {
  morning: <>
    <path fill="#f4dc7a" d="M0 21C290 157 577 -35 955 45S1316 93 1440 49V104H0Z" />
    <path fill="#faf5e8" d="M0 34C355 156 569 -16 943 50S1304 100 1440 51V104H0Z" />
  </>,
  rows: <>
    <path fill="#b6c7a3" d="M0 65Q185 -18 473 40T1046 41Q1280 -11 1440 25V104H0Z" />
    <path fill="#497158" d="M0 21C316 1 534 133 867 54S1204 3 1440 70V104H0Z" />
    <path fill="currentColor" d="M0 42C305 128 614 -24 910 42S1250 104 1440 44V104H0Z" />
    <path fill="none" stroke="#f4dc7a" opacity=".58" strokeWidth="1.4" vectorEffect="non-scaling-stroke"
      d="M-2 54Q166 98 470 45M1060 85Q1258 123 1442 58" />
  </>,
  cream: <path fill="#faf5e8" d="M0 0C248 0 375 65 720 65S1192 0 1440 0V104H0Z" />,
  dusk: <>
    <path fill="#b6c7a3" d="M0 23Q245 82 453 42T878 52T1440 19V104H0Z" />
    <path fill="#64856a" d="M0 58C218 -18 411 54 619 72S1032 0 1440 55V104H0Z" />
    <path fill="currentColor" d="M0 49Q140 20 400 69T850 70Q1010 28 1220 60T1440 47V104H0Z" />
  </>,
};

// Keep the skyline at its natural aspect ratio while the hills span the viewport.
function Homestead() {
  return <svg viewBox="0 0 320 110" className="absolute bottom-[22%] right-[9%] sm:bottom-[35%] w-[clamp(188px,24vw,370px)] sm:right-[14%]" fill="currentColor">
    <circle cx="156" cy="72" r="55" fill="#f4dc7a" />
    <path fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round"
      d="M29 29q9-1 14 5 2-8 10-10m8-9q7-1 10 4 3-6 8-7m132 13q7-2 10 3 1-6 8-7"/>
    <path d="M38 98V73l-8 1 25-27 51 4 16 22-7-1v28ZM137 98V68l-7 2 22-22 38 4 17 19h-7v28Z"/>
    <path fill="#f9e9aa" d="M47 77h15v21H47zM53 63h5v6h-5zM77 77h8v8h-8zm17 0h8v8h-8zm51-3h11v22h-11zm27 1h8v7h-8z"/>
    <path d="M250 100q5-30-21-43l4-3 19 13-5-22h4l6 20 19-17 3 4q-24 17-18 48Z"/>
    <path d="M225 59c-20 5-25-8-11-11-3-7 8-11 18-10 1-8 18-13 27-6 10-5 24-1 24 6 22-1 32 16 11 17-16 8-27-4-39 0-10-6-19 5-30 4Z"/>
    <path d="M0 105Q62 92 120 94T211 91Q267 90 320 106v4H0Z"/>
  </svg>;
}

export function SectionEdge({ kind }: { kind: keyof typeof edges }) {
  return <div aria-hidden="true" data-edge={kind}
    className="pointer-events-none absolute inset-x-0 bottom-[-1px] h-[clamp(42px,5.5vw,94px)] text-forest">
    {kind === 'dusk' && <Homestead />}
    <svg viewBox="0 0 1440 100" preserveAspectRatio="none" className="relative h-full w-full">
      {edges[kind]}
    </svg>
    {kind === 'cream' && <span className="absolute left-1/2 top-[65%] grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-[#faf5e8] bg-chit sm:h-16 sm:w-16">
      <FarmArt kind="drop" className="w-8 fill-white sm:w-9" />
    </span>}
  </div>;
}
