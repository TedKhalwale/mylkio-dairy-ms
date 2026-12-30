import { ArrowUpRight, Heart, MapPin, Images } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Profile } from './ListingDetails';
import { FarmArt } from '@/components/ui/FarmArt';

export const motifs = { product: 'grass', buyer: 'can', vet: 'cow', service: 'machine' } as const;
export type Entry = Profile & { keyId: string; category: keyof typeof motifs };

export function Spotlight({ item, open, sw }: {item: Entry; open: () => void; sw: boolean}) {
  return <button type="button" className="group grid w-full min-w-0 grid-cols-[34%_1fr] overflow-hidden rounded-2xl bg-[#fff9e9] text-left text-forest shadow-lg sm:grid-cols-[40%_1fr]" onClick={open}>
    <span className="relative overflow-hidden">
      <img src={item.images[0]} alt="" className="absolute inset-0 h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105" />
    </span>
    <span className="min-w-0 space-y-2 break-words p-4 lg:p-6">
      <span className="flex flex-wrap items-center gap-2 text-xs font-bold text-sage">
        {sw ? 'Bidhaa ya wiki' : 'Farm spotlight'}
        {item.demo && <span className="rounded-full bg-chit px-2 py-0.5 text-forest">{sw ? 'Mfano' : 'Demo'}</span>}
        <ArrowUpRight className="ml-auto hidden sm:block" size={18} />
      </span>
      <span className="line-clamp-2 font-display text-lg font-bold leading-tight lg:text-2xl">{item.title}</span>
      <span className="hidden text-sm text-charcoal-light sm:line-clamp-2">{item.description}</span>
      <span className="flex items-center gap-1 text-sm font-semibold"><MapPin size={14} className="shrink-0" />{item.location}</span>
    </span>
  </button>;
}

export function ListingCard({ item, saved, toggle, open, sw, children }: {
  item: Entry; saved: boolean; toggle: () => void; open: () => void; sw: boolean; children?: ReactNode;
}) {
  const t = (en: string, kisw: string) => sw ? kisw : en;
  return <article className="produce flex min-w-0 flex-col overflow-hidden rounded-[1.35rem] border border-[#dedbcc] bg-white">
    <div className="relative">
      <button onClick={open} aria-label={item.title} className="group flex aspect-[16/10] w-full items-center justify-center overflow-hidden bg-[#e6eddc]">
        {item.images.length ? <img src={item.images[0]} alt="" loading="lazy" className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105" />
          : <FarmArt kind={motifs[item.category]} className="h-3/5 text-sage" />}
      </button>
      <div className="pointer-events-none absolute left-4 right-16 top-4 flex flex-wrap gap-2 text-xs font-bold">
        <span className="rounded-full bg-forest px-3 py-1.5 text-white">{item.categoryLabel}</span>
        {(item.demo || item.sold) && <span className="rounded-full bg-chit px-3 py-1.5">{item.sold ? t('Sold','Imeuzwa') : t('Demo','Mfano')}</span>}
      </div>
      <button className="save-heart absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full bg-white shadow-sm hover:bg-[#fff4cb]"
        onClick={toggle} aria-label={t('Favourite','Kipendwa') + ' ' + item.title} aria-pressed={saved}>
        <Heart size={20} fill={saved ? 'currentColor' : 'none'} />
      </button>
      {item.images.length > 1 && <span className="pointer-events-none absolute bottom-3 right-4 flex items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-1 text-xs text-white"><Images size={14}/>{item.images.length}</span>}
    </div>
    <div className="flex flex-1 flex-col gap-2 break-words p-5">
      <p className="flex items-center gap-1.5 text-sm font-semibold text-sage"><MapPin size={15} className="shrink-0"/>{item.location}</p>
      <h3 className="font-display text-[1.55rem] leading-tight tracking-tight"><button className="text-left hover:underline" onClick={open}>{item.title}</button></h3>
      <p className="mb-2 line-clamp-2 text-sm leading-relaxed text-charcoal-light">{item.description}</p>
      {!item.sold && item.availability && <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-sage"><span className="h-2 w-2 shrink-0 rounded-full bg-sage"/>{item.availability}</p>}
      <button onClick={open} className="group mt-auto flex w-full items-center justify-between gap-3 border-t border-rule pt-4 text-left">
        <span className="min-w-0 font-bold">{item.rate}<span className="block text-sm font-semibold text-sage">{t('View details','Angalia maelezo')}</span></span>
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-chit transition-colors group-hover:bg-forest group-hover:text-white"><ArrowUpRight size={21}/></span>
      </button>
      {children}
    </div>
  </article>;
}
