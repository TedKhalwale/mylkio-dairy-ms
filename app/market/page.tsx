'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { createAuthClient } from '@neon/auth/next';
import { attempt } from '@/lib/auth-call';
import { CloudStore } from '@/lib/cloud-store';
import { Dialog } from '@/components/ui/Dialog';
import { examples } from './examples';
import { needsReview } from '@/lib/market-review';
import { ListingDetails, PhotoPicker, type Profile } from './ListingDetails';

const categories = {
  buyer: ['Milk wanted', 'Wanunuzi wa maziwa'],
  product: ['Farm products', 'Bidhaa za shamba'],
  vet: ['Veterinary care', 'Huduma za mifugo'],
  service: ['Other services', 'Huduma nyingine'],
};
type Category = keyof typeof categories;
type Listing = {
  id: string; category: Category; title: string; description: string; phone?: string; location: string;
  publicListing?: boolean; sold?: boolean;
  photos?: string[]; contactName?: string; availability?: string; rate?: string;
  litres?: number; price?: number; mine: boolean; approved: boolean; expires: string;
};
type Board = { signedIn: boolean; admin: boolean; listings: Listing[] };

export default function Market() {
  const [sw, setSw] = useState(false);
  const t = (en: string, kisw: string) => sw ? kisw : en;
  const [board, setBoard] = useState<Board>();
  const [intent, setIntent] = useState<'post' | 'mine' | Listing | null>(null);
  const [mineOnly, setMineOnly] = useState(false);
  const [reviewOnly, setReviewOnly] = useState(false);
  const [contact, setContact] = useState<Listing | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [register, setRegister] = useState(false);
  const [posting, setPosting] = useState(false);
  const [editing, setEditing] = useState<Listing | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [preparing, setPreparing] = useState(false);
  const [profile, setProfile] = useState<(Profile & { listing?: Listing }) | null>(null);
  const [category, setCategory] = useState<Category>('buyer');
  const [filter, setFilter] = useState('');
  const [place, setPlace] = useState('');
  const options = (Object.keys(categories) as Category[]).map(key =>
    <option key={key} value={key}>{categories[key][Number(sw)]}</option>);

  async function refresh() {
    const response = await fetch('/api/market', { cache: 'no-store' });
    if (!response.ok) throw Error();
    const next: Board = await response.json();
    setBoard(next);
    if (!next.admin) setReviewOnly(false);
    if (!next.signedIn) { setPosting(false); setEditing(null); setPhotos([]); setMineOnly(false); }
    return next;
  }

  async function run(work: () => Promise<unknown>) {
    setBusy(true);
    setNotice('');
    try { await work(); }
    catch { setNotice(t('Marketplace unavailable. Please retry.', 'Soko halipatikani. Jaribu tena.')); }
    finally { setBusy(false); }
  }

  useEffect(() => {
    setSw(localStorage.getItem('mylkio_language') === 'sw');
    setReviewOnly(new URLSearchParams(window.location.search).get('review') === '1');
    void run(refresh);
  }, []);

  function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const email = String(data.get('email')).trim();
    const password = String(data.get('password'));
    const name = String(data.get('name'));
    void run(async () => {
      const client = createAuthClient();
      const result = await attempt(() => register
        ? client.signUp.email({ name, email, password })
        : client.signIn.email({ email, password }));
      if (result.error) return setNotice(t('Check your email and password. Existing users should sign in.', 'Kagua barua pepe na nenosiri. Ukiwa na akaunti, ingia.'));
      localStorage.removeItem('mylkio_last_secure_account_v2');
      sessionStorage.removeItem('mylkio_demo_session_v2');
      if (register) {
        setRegister(false);
        setNotice(t('If prompted, confirm your email and sign in.', 'Ikihitajika, thibitisha barua pepe kisha uingie.'));
      }
      const next = await refresh();
      if (!next.signedIn) {
        setNotice(t('Confirm your email if required, then sign in again.', 'Thibitisha barua pepe ikihitajika, kisha ingia tena.'));
        return;
      }
      setNotice('');
      if (intent === 'post') setPosting(true);
      else if (intent === 'mine') { setMineOnly(true); setFilter(''); setPlace(''); }
      else if (intent) {
        const selected = next.listings.find(l => l.id === intent.id);
        if (selected?.phone && !selected.sold) setContact(selected);
        else setNotice(t('This listing is no longer available.', 'Tangazo hili halipatikani tena.'));
      }
      setIntent(null);
    });
  }

  function change(payload: Record<string, unknown>) {
    void run(async () => {
      const response = await fetch('/api/market', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      if (response.status === 401) {
        setBoard(undefined);
        setPosting(false); setEditing(null);
        if (payload.action === 'post') setIntent('post');
        await refresh();
        return;
      }
      if (response.status === 409 && payload.action !== 'post') {
        await refresh();
        return setNotice(t('Listing changed or expired. Close the form and check the latest listing.', 'Tangazo limebadilika au muda umeisha. Funga fomu na ukague tangazo.'));
      }
      if (response.status === 409) return setNotice(t('You already have a listing in this category. Close the form and open My listings to edit it.', 'Tayari una tangazo la aina hii. Funga fomu na ufungue Matangazo yangu ili kulihariri.'));
      if (response.status === 400) return setNotice(t('Check your Kenyan phone number. Keep phone numbers, email and links out of the public text.', 'Kagua nambari yako ya simu ya Kenya. Usiweke simu, barua pepe au viungo kwenye maelezo ya umma.'));
      if (!response.ok) throw Error();
      setPosting(false); setEditing(null);
      setPhotos([]);
      setFilter('');
      setPlace('');
      if (payload.action === 'edit') setNotice(t('Changes submitted for review.', 'Mabadiliko yametumwa kwa ukaguzi.'));
      if (payload.action === 'post') setNotice(t('Listing submitted for review.', 'Tangazo limetumwa kwa ukaguzi.'));
      if (payload.action === 'approve') setNotice(t('Listing approved.', 'Tangazo limeidhinishwa.'));
      if (payload.action === 'remove') setNotice(t('Listing removed.', 'Tangazo limeondolewa.'));
      if (payload.action === 'sold') setNotice(t('Product marked as sold.', 'Bidhaa imetiwa alama ya kuuzwa.'));
      await refresh();
    });
  }

  const normalize = (text: string) => text.toLowerCase().replace(/['’]/g, '').trim();
  const query = normalize(place);
  const matches = (l: { category: Category; location: string }) =>
    (!filter || filter === l.category) && normalize(l.location).includes(query);
  const reviewing = board?.admin && reviewOnly;
  const pending = board?.admin ? board.listings.filter(needsReview) : [];
  const visible = reviewing ? pending : board?.listings.filter(l => (!mineOnly || l.mine) && matches(l));
  const samples = mineOnly || reviewing ? [] : examples.filter(matches);
  const language = sw ? 1 : 0;
  const rateOf = (l: Listing) => l.category === 'buyer'
    ? `${l.litres} L/${t('day','siku')} · KSh ${l.price}/L` : l.rate;
  return (
    <main lang={sw ? 'sw' : 'en'} className="mx-auto max-w-4xl space-y-5 px-4 py-8 text-forest lg:max-w-7xl lg:px-8">
      <nav className="flex flex-wrap items-center justify-between gap-3 font-bold">
        <a href="/">{board?.admin ? '← Administration' : '← Mylkio'}</a>
        <button onClick={() => setSw(!sw)}>{sw ? 'English' : 'Kiswahili'}</button>
        {board?.signedIn && <button disabled={busy} onClick={() => run(async () => {
          const result = await attempt(() => createAuthClient().signOut());
          if (result.error) throw Error();
          CloudStore.clear();
          localStorage.removeItem('mylkio_last_secure_account_v2');
          sessionStorage.removeItem('mylkio_demo_session_v2');
          setBoard(undefined);
          setPosting(false); setEditing(null);
          await refresh();
        })}>{t('Sign out', 'Toka')}</button>}
      </nav>
      <h1 className="text-3xl font-bold">{t('Dairy marketplace', 'Soko la maziwa')}</h1>
      <p>{t('Find milk buyers, farm products and specialists near you. Confirm demand, credentials and payment terms before delivery.', 'Tafuta wanunuzi, bidhaa na wataalamu karibu nawe. Hakikisha mahitaji, leseni na masharti ya malipo kabla ya kupeleka bidhaa.')}</p>
      {notice && !intent && <p role="status" className="rounded-xl bg-amber-50 p-4">{notice}</p>}
      {board === undefined && <button disabled={busy} className="btn btn-secondary" onClick={() => run(refresh)}>{busy ? '…' : t('Retry','Jaribu tena')}</button>}
      {profile && <ListingDetails item={profile} sw={sw} close={() => setProfile(null)}
        signIn={() => { if (profile.listing) setIntent(profile.listing); setProfile(null); }} />}
      {board?.signedIn && contact && <Dialog open onClose={() => setContact(null)} title={contact.title} subtitle={contact.location}>
        <p className="font-bold">{contact.contactName}</p>
        <a className="btn btn-primary" href={'tel:' + contact.phone}>{t('Call', 'Piga simu')} {contact.phone}</a>
      </Dialog>}
      <Dialog open={!!intent} onClose={() => { setIntent(null); setNotice(''); setRegister(false); }}
        title={intent === 'mine' ? t('Sign in to manage your listings','Ingia kudhibiti matangazo yako') :
          intent === 'post' ? t('Sign in to post a listing', 'Ingia kuweka tangazo') : t('Sign in to view contact details', 'Ingia kuona mawasiliano')}
        subtitle={intent && typeof intent === 'object' ? intent.title : undefined}>
      <form className="space-y-4" onSubmit={login}>
        {notice && <p role="status" className="rounded-xl bg-amber-50 p-4">{notice}</p>}
        <p>{t('Use your Mylkio login. Buyers and specialists can register here without a farm.', 'Ingia na akaunti ya Mylkio. Wanunuzi na wataalamu wanaweza kujisajili bila shamba.')}</p>
        {register && <label className="field-label">{t('Name','Jina')}<input className="field" name="name" required maxLength={90} /></label>}
        <label className="field-label">{t('Email','Barua pepe')}<input className="field" name="email" type="email" required /></label>
        <label className="field-label">{t('Password','Nenosiri')} {register && '(12+)'}<input className="field" name="password" type="password" minLength={register ? 12 : 1} required /></label>
        <button className="btn btn-primary w-full" disabled={busy}>{register ? t('Register','Jisajili') : t('Sign in','Ingia')}</button>
        <button type="button" className="font-bold text-sage" onClick={() => setRegister(!register)}>{register ? t('Already registered? Sign in','Una akaunti? Ingia') : t('Create marketplace account','Fungua akaunti ya soko')}</button>
      </form>
      </Dialog>
      {board && <>
        {board.admin && <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-rule bg-white p-4">
          <strong className="mr-auto text-forest" role="status">{pending.length} {t('awaiting review','yanasubiri ukaguzi')}</strong>
          <button className="btn btn-secondary" disabled={busy || posting} onClick={() => run(refresh)}>{t('Refresh','Onyesha upya')}</button>
          <button className="btn btn-primary" disabled={busy || posting} onClick={() => {
            setReviewOnly(!reviewOnly); setMineOnly(false); setFilter(''); setPlace(''); setNotice('');
            window.history.replaceState(null, '', reviewOnly ? '/market' : '/market?review=1');
          }}>{reviewOnly ? t('All listings','Matangazo yote') : t('Review queue','Kagua matangazo')}</button>
        </div>}
        {!reviewing && <div className="flex flex-wrap gap-3">
          <select aria-label={t('Category','Aina')} className="field flex-1 min-w-40" value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="">{t('All listings','Matangazo yote')}</option>{options}
          </select>
          <input aria-label={t('Location','Mahali')} className="field flex-1 min-w-40" placeholder={t('County or town','Kaunti au mji')} value={place} onChange={e => setPlace(e.target.value)} />
          <button className="btn btn-secondary" disabled={busy || posting} onClick={() => {
            if (!board.signedIn) return setIntent('mine');
            setMineOnly(!mineOnly); setFilter(''); setPlace('');
          }}>{mineOnly ? t('All listings','Matangazo yote') : t('My listings','Matangazo yangu')}</button>
          <button disabled={busy || preparing} className="btn btn-primary" onClick={() => {
            if (!board.signedIn) return setIntent('post');
            setPhotos([]);
            setEditing(null);
            setPosting(!posting);
          }}>{posting ? t('Close','Funga') : t('Post a listing','Weka tangazo')}</button>
        </div>}
        {board.signedIn && posting && <form key={editing?.id || 'new'} id="listing-form" className="card mx-auto max-w-4xl space-y-4 p-5" onSubmit={e => {
          e.preventDefault();
          const data = Object.fromEntries(new FormData(e.currentTarget));
          if (preparing || busy) return;
          change({ ...data, category, consent: true, publicListing: editing ? !!editing.publicListing : true,
            action: editing ? 'edit' : 'post', id: editing?.id,
            photos: photos.map(src => src.startsWith('data:') ? src : editing?.photos?.indexOf(src)),
            ...(category === 'buyer' ? { litres: Number(data.litres), price: Number(data.price) } : {}) });
        }}>
          {editing && <div className="space-y-1">
            <h2 className="text-xl font-bold">{t('Edit listing', 'Hariri tangazo')}</h2>
            <p>{t('Saving hides this listing until it is reviewed again. The expiry date stays the same.', 'Ukihifadhi, tangazo litafichwa hadi likaguliwe tena. Tarehe ya mwisho haitabadilika.')}</p>
          </div>}
          <label className="field-label">{t('Category','Aina')}<select disabled={!!editing} className="field" value={category} onChange={e => setCategory(e.target.value as Category)}>{options}</select></label>
          <label className="field-label">{t('Business or product name','Jina la biashara au bidhaa')}<input required minLength={3} maxLength={90} name="title" defaultValue={editing?.title} className="field" /></label>
          <label className="field-label">{t('Town and county','Mji na kaunti')}<input required minLength={3} maxLength={90} name="location" defaultValue={editing?.location} className="field" /></label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="field-label">{t('Contact person','Mtu wa kuwasiliana naye')}<input required minLength={2} maxLength={80} name="contactName" defaultValue={editing?.contactName} className="field" /></label>
            <label className="field-label">{t('Business phone','Simu ya biashara')}<input required type="tel" placeholder="0712345678" name="phone" defaultValue={editing?.phone} className="field" /></label>
            <label className="field-label">{t('Availability','Upatikanaji')}<input required minLength={2} maxLength={100} name="availability" defaultValue={editing?.availability} className="field" placeholder={t('Stock, days or hours','Kiasi, siku au saa')} /></label>
            {category !== 'buyer' && <label className="field-label">{t('Price and unit','Bei na kipimo')}<input required minLength={2} maxLength={70} name="rate" defaultValue={editing?.rate} className="field" placeholder={t('KSh 320 per bale','KSh 320 kwa robota')} /></label>}
          </div>
          <PhotoPicker sw={sw} photos={photos} onChange={setPhotos} preparing={preparing} setPreparing={setPreparing} />
          {category === 'buyer' && <div className="grid grid-cols-2 gap-3">
            <label className="field-label">{t('Litres needed daily','Lita kwa siku')}<input required type="number" min="0.1" step="0.1" max="1000000" name="litres" defaultValue={editing?.litres} className="field" /></label>
            <label className="field-label">KSh/L<input required type="number" min="0.01" step="0.01" max="10000" name="price" defaultValue={editing?.price} className="field" /></label>
          </div>}
          <label className="field-label">{category === 'buyer' ? t('Collection times and payment terms','Saa za ukusanyaji na masharti ya malipo') : t('Offer, prices and professional registration where applicable','Bidhaa, bei na usajili wa kitaaluma inapohitajika')}
            <textarea className="field" name="description" defaultValue={editing?.description} required minLength={10} maxLength={500} />
          </label>
          {editing ? <label className="block"><input type="checkbox" required /> {editing.publicListing
            ? t('Publish the updated listing and photos after review. My contact details remain members only.', 'Chapisha tangazo na picha baada ya ukaguzi. Mawasiliano yangu ni kwa wanachama pekee.')
            : t('Share the updated listing with members only after review.', 'Shiriki tangazo na wanachama pekee baada ya ukaguzi.')}</label>
          : <label className="block"><input type="checkbox" required /> {t('After review, anyone can see my listing and photos for up to', 'Baada ya ukaguzi, mtu yeyote anaweza kuona tangazo na picha zangu kwa hadi siku')} {category === 'buyer' ? 7 : 30}{t(' days. Only signed-in members can see my contact name and phone number.', '. Wanachama walioingia pekee wataona jina na nambari yangu ya simu.')}</label>}
          <div className="flex flex-wrap gap-2">
            <button disabled={busy || preparing} className="btn btn-primary">{editing ? t('Save for review','Hifadhi kwa ukaguzi') : t('Submit for review','Tuma ikaguliwe')}</button>
            <button type="button" disabled={busy || preparing} className="btn btn-secondary" onClick={() => {
              setPosting(false); setEditing(null); setPhotos([]);
            }}>{t('Cancel','Ghairi')}</button>
          </div>
        </form>}
        {board.admin && <p>Before approval, check every photo for private details, call the business, confirm current demand and check applicable licences against official registers. Remove unverified offers.</p>}
        {!visible?.length && !samples.length && <p>{reviewing ? t('All caught up. No listings need review.', 'Hakuna matangazo yanayosubiri ukaguzi.') : mineOnly && !filter && !query
          ? t('You have no current listings.', 'Huna matangazo kwa sasa.')
          : t('No matches. Try another town or category.', 'Hakuna matokeo. Jaribu mji au aina nyingine.')}</p>}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {visible?.map(l => <article key={l.id} className="card min-w-0 space-y-3 break-words p-5">
            {!!l.photos?.length && <img src={l.photos[0]} alt={l.title} loading="lazy" className="aspect-[16/10] w-full rounded-2xl object-cover" />}
            <p className="text-sm font-bold text-sage">{categories[l.category][Number(sw)]} · {l.location}</p>
            <h2 className="text-xl font-bold">{l.title}</h2>
            {!l.approved && !l.sold && <strong>{t('Awaiting review','Inasubiri ukaguzi')}</strong>}
            {board.signedIn && !l.publicListing && <p>{t('Members only', 'Wanachama pekee')}
              {l.mine && t(' · To share publicly, remove this listing and submit a new one.', ' · Ili litangazwe kwa umma, ondoa tangazo hili na utume jingine.')}
            </p>}
            {rateOf(l) && <p className="font-bold">{rateOf(l)}</p>}
            {l.sold ? <strong className="inline-block rounded-full bg-chit px-3 py-1 text-forest">{t('Sold','Imeuzwa')}</strong>
              : l.availability && <p>{l.availability}</p>}
            <p className="line-clamp-3">{l.description}</p>
            <p className="text-sm">{t('Expires','Mwisho')} · {new Date(l.expires).toLocaleDateString('en-KE')}</p>
            <div className="flex flex-wrap items-center gap-3">
              <button className="btn btn-primary" onClick={() => setProfile({
                ...l, listing: l, categoryLabel: categories[l.category][language], images: l.photos || [], rate: rateOf(l),
              })}>{t('View details','Angalia maelezo')}</button>
              {l.mine && !posting && <>
                <button disabled={busy} className="btn btn-secondary" onClick={() => {
                  setNotice(''); setEditing(l); setCategory(l.category); setPhotos(l.photos || []); setPosting(true);
                  requestAnimationFrame(() => document.getElementById('listing-form')?.scrollIntoView({ block: 'start' }));
                }}>{l.sold ? t('Relist product','Tangaza tena') : t('Edit listing','Hariri tangazo')}</button>
                {l.category === 'product' && !l.sold && <button className="btn btn-secondary" disabled={busy} onClick={() => {
                  if (confirm(t('Mark this product as sold and stop contact requests?', 'Weka alama ya kuuzwa na usitishe mawasiliano?'))) change({ action: 'sold', id: l.id });
                }}>{t('Mark as sold','Weka alama ya kuuzwa')}</button>}
              </>}
              {!l.sold && !l.mine && (board.signedIn && l.phone
                ? <a className="font-bold underline" href={'tel:' + l.phone}>{l.phone}</a>
                : <button disabled={busy} className="btn btn-secondary" onClick={() => setIntent(l)}>{t('Contact', 'Wasiliana')}</button>)}
              {board.admin && !posting && needsReview(l) && <button className="btn btn-primary" disabled={busy} onClick={() => change({ action: 'approve', id: l.id })}>{t('Approve','Idhinisha')}</button>}
              {!posting && (board.admin || l.mine) && <button className="btn btn-secondary" disabled={busy} onClick={() => {
                if (confirm(t('Remove this listing?','Ondoa tangazo hili?'))) change({ action: 'remove', id: l.id });
              }}>{t('Remove','Ondoa')}</button>}
            </div>
          </article>)}
        </div>
        {samples.length > 0 && <section aria-labelledby="examples-heading" className="space-y-4">
          <div>
            <h2 id="examples-heading" className="text-2xl font-bold">{t('Demo listings', 'Matangazo ya mfano')}</h2>
            <p className="mt-1 text-sm text-charcoal-light">{t(
              'These examples use illustrative prices and AI-generated photos. They are unavailable for orders or bookings.',
              'Hii ni mifano yenye bei za kuonyesha na picha zilizotengenezwa kwa AI. Huwezi kuagiza bidhaa au huduma hizi.'
            )}</p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {samples.map(item => (
              <article key={item.image} className="card overflow-hidden">
                <div className="relative">
                  <img src={`/market/${item.image}.webp`} alt="" width={504} height={504}
                    loading="lazy" className="aspect-[16/10] w-full object-cover" />
                  <span className="absolute left-3 top-3 rounded-full bg-chit px-3 py-1 text-xs font-bold text-forest">
                    {t('Demo', 'Mfano')}
                  </span>
                </div>
                <div className="space-y-2 p-5">
                  <p className="text-sm font-bold text-sage">{categories[item.category][language]} · {item.location}</p>
                  <h3 className="text-xl font-bold">{item.title[language]}</h3>
                  <p className="font-bold text-sage">{item.rate[language]}</p>
                  <p className="leading-relaxed text-charcoal-light">{item.detail[language]}</p>
                  <button className="btn btn-primary" onClick={() => setProfile({
                    title: item.title[language], location: item.location, demo: true, categoryLabel: categories[item.category][language],
                    description: item.detail[language], rate: item.rate[language], availability: item.availability[language],
                    images: [`/market/${item.image}.webp`, `/market/${item.image}-2.webp`],
                  })}>{t('View details','Angalia maelezo')}</button>
                </div>
              </article>
            ))}
          </div>
        </section>}
      </>}
    </main>
  );
}
