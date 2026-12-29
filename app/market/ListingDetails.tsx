'use client';

import { useState } from 'react';
import { Camera, ChevronLeft, ChevronRight, Phone, X } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { photoProblem, shrinkPhoto } from '@/lib/photos';

export function PhotoPicker({ sw, photos, onChange, preparing, setPreparing }: {
  sw: boolean; photos: string[]; onChange: (photos: string[]) => void;
  preparing: boolean; setPreparing: (busy: boolean) => void;
}) {
  const [error, setError] = useState('');
  async function add(files: File[]) {
    setError('');
    if (files.length + photos.length > 4) return setError(sw ? 'Chagua picha nne pekee.' : 'Choose up to four photos in total.');
    setPreparing(true);
    try {
      const next = [...photos];
      for (const file of files) {
        if (photoProblem(file)) throw Error();
        const photo = await shrinkPhoto(file);
        if (photo.length > 180000) throw Error();
        next.push(photo);
      }
      onChange(next);
    } catch {
      setError(sw ? 'Chagua picha nyingine chini ya MB 25.' : 'Could not read a photo. Try another image under 25 MB.');
    } finally { setPreparing(false); }
  }
  return <fieldset className="space-y-2" disabled={preparing}>
    <legend className="field-label">{sw ? 'Picha' : 'Photos'} · {photos.length}/4</legend>
    <p className="text-sm">{sw ? 'Picha ya kwanza itaonekana sokoni. Usiweke mawasiliano kwenye picha.' : 'The first photo is the cover. Keep phone numbers and contact details out of photos.'}</p>
    <div className="flex flex-wrap gap-2">
      {photos.map((src, i) => <div key={i} className="relative">
        <img src={src} alt={'#' + (i + 1)} className="h-24 w-24 rounded-xl object-cover" />
        <button type="button" className="absolute right-0 top-0 rounded-full bg-forest p-2 text-white"
          aria-label={(sw ? 'Ondoa picha ' : 'Remove photo ') + (i + 1)}
          onClick={() => onChange(photos.filter((_, index) => index !== i))}><X size={18} /></button>
      </div>)}
    </div>
    {photos.length < 4 && <label className="btn btn-secondary cursor-pointer focus-within:ring-2">
      <Camera size={18} />{preparing ? (sw ? 'Inaandaa…' : 'Preparing…') : (sw ? 'Ongeza picha' : 'Add photos')}
      <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={e => {
        const files = Array.from(e.target.files ?? []);
        e.target.value = '';
        void add(files);
      }} />
    </label>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
  </fieldset>;
}

export type Profile = {
  title: string; location: string; description: string; categoryLabel: string; images: string[];
  rate?: string; availability?: string; expires?: string; phone?: string; contactName?: string; demo?: boolean; sold?: boolean;
};

export function ListingDetails({ item, sw, close, signIn }: {
  item: Profile; sw: boolean; close: () => void; signIn: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [contact, setContact] = useState(false);
  const t = (en: string, kisw: string) => sw ? kisw : en;
  const count = item.images.length;
  const facts = [
    [t('Price','Bei'), item.rate || t('By enquiry','Uliza bei')],
    [t('Availability','Upatikanaji'), item.sold ? t('Sold','Imeuzwa') : item.availability || t('Confirm first','Thibitisha kwanza')],
    [t('Location','Mahali'), item.location],
    [t('Expires','Mwisho'), item.expires ? new Date(item.expires).toLocaleDateString('en-KE') : t('Demo','Mfano')],
  ];
  return <Dialog open wide onClose={close} title={item.title} className="break-words"
    subtitle={(item.demo ? t('Demo · ', 'Mfano · ') : '') + item.categoryLabel + ' · ' + item.location}
    footer={<>
      {!item.demo && !item.sold && (item.phone
        ? <a href={'tel:' + item.phone} className="btn btn-primary"><Phone size={16} />{t('Call','Piga simu')} {item.phone}</a>
        : <button className="btn btn-primary" onClick={signIn}>{t('Sign in to contact','Ingia ili uwasiliane')}</button>)}
      <button className="btn btn-secondary" onClick={close}>{t('Close','Funga')}</button>
    </>}>
    {count > 0 && <div className="relative overflow-hidden rounded-2xl bg-milk">
      <img src={item.images[index]} alt={item.title + ' · ' + (index + 1)} className="h-56 w-full object-contain sm:h-80" />
      {count > 1 && ([-1, 1] as const).map(step => <button key={step}
        aria-label={step < 0 ? t('Previous photo','Picha iliyopita') : t('Next photo','Picha inayofuata')}
        className={'absolute top-1/2 -translate-y-1/2 rounded-full bg-forest/80 p-3 text-white ' + (step < 0 ? 'left-2' : 'right-2')}
        onClick={() => setIndex((index + step + count) % count)}>
        {step < 0 ? <ChevronLeft /> : <ChevronRight />}
      </button>)}
      <span aria-live="polite" className="absolute bottom-3 right-3 rounded-full bg-black/70 px-3 py-1 text-sm text-white">{index + 1} / {count}</span>
    </div>}
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {facts.map(([name,value]) => <div className="rounded-2xl border border-rule p-3 text-sm" key={name}>
        <dt className="text-charcoal-muted">{name}</dt><dd className="mt-1 font-bold text-forest">{value}</dd>
      </div>)}
    </dl>
    <div className="flex gap-2 border-b border-rule pb-2">
      {[t('Details','Maelezo'), t('Contact','Mawasiliano')].slice(0, item.sold ? 1 : 2).map((label,i) =>
        <button key={label} aria-pressed={contact === !!i} className={contact === !!i ? 'btn btn-primary' : 'btn btn-ghost'}
          onClick={() => setContact(!!i)}>{label}</button>)}
    </div>
    <div className="whitespace-pre-wrap rounded-2xl border border-rule p-4">
      {!contact ? item.description : item.demo ? t('Demo only. This listing cannot receive enquiries.', 'Mfano tu. Huwezi kuwasiliana na mtoa tangazo hili.')
        : item.phone ? <><p className="font-bold">{item.contactName || item.title}</p>
          <a className="underline" href={'tel:' + item.phone}>{item.phone}</a></>
        : t('Sign in to see the contact person and phone number.', 'Ingia kuona jina na nambari ya simu.') }
    </div>
  </Dialog>;
}
