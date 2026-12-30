'use client';

import { useEffect, useState, type ReactNode, type FormEvent } from 'react';
import { createAuthClient } from '@neon/auth/next';
import { attempt } from '@/lib/auth-call';
import { CloudStore } from '@/lib/cloud-store';
import { Dialog } from '@/components/ui/Dialog';
import { Heart } from 'lucide-react';
import { FarmSketch } from '@/components/ui/FarmSketch';
import { FarmArt } from '@/components/ui/FarmArt';
import { ListingCard, Spotlight, motifs, type Entry } from './FieldNotes';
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
      else if (intent === 'mine') { setMineOnly(true); resetFilters(); }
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
      resetFilters();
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
  const [saved, setSaved] = useState<string[]>([]);
  const [favourites, setFavourites] = useState(false);
  const [search, setSearch] = useState('');
  const storageKey = 'mylkio-market-saved';
  useEffect(() => {
    try {
      const ids = JSON.parse(localStorage.getItem(storageKey) || '[]');
      if (Array.isArray(ids)) setSaved(ids.filter(id => typeof id === 'string'));
    } catch { /* Storage may be disabled. */ }
  }, []);

  function toggle(id: string) {
    const next = saved.includes(id) ? saved.filter(k => k !== id) : [...saved, id];
    setSaved(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); }
    catch { setNotice(t('Saved changes only last for this visit.', 'Mabadiliko yatadumu kwa ziara hii tu.')); }
  }
  function resetFilters() {
    setFilter(''); setPlace(''); setSearch(''); setFavourites(false);
  }

  const language = sw ? 1 : 0;
  const reviewing = board?.admin && reviewOnly;
  const pending = board?.admin ? board.listings.filter(needsReview) : [];
  const entries = (board?.listings || []).map(l => ({
    ...l, keyId: l.id, listing: l, categoryLabel: categories[l.category][language], images: l.photos || [],
    rate: l.category === 'buyer' ? l.litres + ' L/' + t('day','siku') + ' · KSh ' + l.price + '/L' : l.rate,
  }));
  const demos: Entry[] = examples.map(item => ({
    keyId: item.image, category: item.category, title: item.title[language], location: item.location, demo: true,
    categoryLabel: categories[item.category][language], description: item.detail[language],
    rate: item.rate[language], availability: item.availability[language],
    images: ['/market/' + item.image + '.webp', '/market/' + item.image + '-2.webp'],
  }));
  const matches = (l: Entry) => (!favourites || saved.includes(l.keyId)) && (!filter || filter === l.category)
    && normalize(l.location).includes(query) && normalize([l.title,l.description,l.location,l.categoryLabel].join(' ')).includes(normalize(search));
  const visible = reviewing ? entries.filter(needsReview) : entries.filter(l => (!mineOnly || l.mine) && matches(l));
  const samples = mineOnly || reviewing ? [] : demos.filter(matches);
  const live = entries.filter(l => l.approved && !l.sold);
  const products = live.filter(l => l.category === 'product' && l.images.length);
  const rotation = products.length ? products : demos.filter(l => l.category === 'product');
  const spotlight = rotation[Math.floor(Date.now() / 604800000) % rotation.length];
  const browsing = board && !reviewing && !mineOnly && !posting;
  // Posting sets a fixed expiry. Edits retain the original expiry.
  const posted = (item: Listing) => Date.parse(item.expires) - (item.category === 'buyer' ? 7 : 30) * 86400000;
  const latest = live.slice().sort((a,b) => posted(b) - posted(a))[0];
  const demand = live.filter(l => l.category === 'buyer').reduce((sum,l) => sum + (l.litres || 0), 0);

  const regions = Array.from(new Map([...demos, ...live].map(item => {
    const county = item.location.split(',').pop()?.trim() || item.location;
    return [county, item.images[0] || '/images/hero-dairy.jpg'] as const;
  }))).slice(0, 12);
  function discover(county: string, key: Category | '') {
    resetFilters(); setPlace(county); setFilter(key);
    document.getElementById('market-filters')?.scrollIntoView();
  }

  function card(item: Entry, actions?: ReactNode) {
    return <ListingCard key={item.keyId} item={item} sw={sw} open={() => setProfile(item)}
      saved={saved.includes(item.keyId)} toggle={() => toggle(item.keyId)}>{actions}</ListingCard>;
  }
  return (
    <main lang={sw ? 'sw' : 'en'} className="farm-market min-h-screen bg-[#faf5e8] text-forest">
      <div className="mx-auto max-w-[1380px] space-y-6 px-4 pb-16 pt-5 sm:px-7 lg:px-10">
      <nav className="flex flex-wrap items-center gap-4 font-bold">
        <a className="mr-auto flex items-center gap-2 font-display text-xl" href="/"><span className="grid h-10 w-10 place-items-center rounded-full bg-chit">M</span>{board?.admin ? 'Administration' : 'Mylkio'}</a>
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
      <header className="field-banner relative isolate grid items-center gap-4 overflow-hidden rounded-3xl bg-forest p-5 sm:p-7 text-white lg:grid-cols-2 lg:p-10">
        <FarmArt kind="grass" className="pointer-events-none absolute -bottom-10 left-[31%] -z-10 w-72 text-chit/10" />
        <div>
          <h1 className="font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl xl:text-[3.375rem]">{t('Dairy marketplace', 'Soko la maziwa')}</h1>
          <p className="mt-3 max-w-md text-white/85">{t('Find milk buyers, farm products and dairy specialists near you.', 'Tafuta wanunuzi wa maziwa, bidhaa za shamba na wataalamu wa maziwa karibu nawe.')}</p>
          {!reviewing && board && <div className="mt-5 flex flex-wrap items-center gap-4">
            <button disabled={busy || preparing} className="btn bg-chit text-forest hover:bg-chit-deep" onClick={() => {
              if (!board.signedIn) return setIntent('post');
              setPhotos([]); setEditing(null); setPosting(!posting);
            }}>{posting ? t('Close','Funga') : t('+ Post a listing','+ Weka tangazo')}</button>
            <button className="link-slide font-bold" disabled={busy || posting} onClick={() => {
              if (!board.signedIn) return setIntent('mine');
              setMineOnly(!mineOnly); resetFilters();
            }}>{mineOnly ? t('All listings','Matangazo yote') : t('My listings','Matangazo yangu')}</button>
          </div>}
        </div>
        {browsing && spotlight && <Spotlight item={spotlight} sw={sw} open={() => setProfile(spotlight)} />}
      </header>
      <p className="text-sm text-sage">{t('Confirm demand, credentials and payment terms before delivery.', 'Hakikisha mahitaji, leseni na masharti ya malipo kabla ya kupeleka bidhaa.')}</p>

      {notice && !intent && <p role="status" className="rounded-xl bg-amber-50 p-4">{notice}</p>}
      {board === undefined && (busy || !notice) && <FarmArt kind="drop" className="milk-drop mx-auto w-16 fill-chit" />}
      {board === undefined && !busy && notice && <button disabled={busy} className="btn btn-secondary" onClick={() => run(refresh)}>{busy ? '…' : t('Retry','Jaribu tena')}</button>}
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
            setReviewOnly(!reviewOnly); setMineOnly(false); resetFilters(); setNotice('');
            window.history.replaceState(null, '', reviewOnly ? '/market' : '/market?review=1');
          }}>{reviewOnly ? t('All listings','Matangazo yote') : t('Review queue','Kagua matangazo')}</button>
        </div>}
        {!reviewing && !posting && <section id="market-filters" aria-label={t('Filters','Vichujio')} className="space-y-4">
          <div className="grid grid-cols-[1fr_auto] gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <input className="field col-span-2 sm:col-span-1" type="search" aria-label={t('Search listings','Tafuta matangazo')} placeholder={t('Search listings…','Tafuta matangazo…')} value={search} onChange={e=>setSearch(e.target.value)} />
            <input aria-label={t('Location','Mahali')} className="field" type="search" placeholder={t('County or town','Kaunti au mji')} value={place} onChange={e => setPlace(e.target.value)} />
            <button aria-pressed={favourites} onClick={()=>setFavourites(!favourites)} className="market-filter rounded-full px-5 py-3 font-bold"><Heart size={18}/>{t('Saved','Vipendwa')}</button>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 md:grid md:grid-cols-5">
            {(['', ...Object.keys(categories)] as (Category | '')[]).map(key =>
              <button key={key} className="market-filter shrink-0 rounded-2xl p-2 text-sm font-bold" aria-pressed={filter === key} onClick={()=>setFilter(filter === key ? '' : key)}>
                <FarmArt kind={key ? motifs[key] : 'barn'} className="w-8 shrink-0 lg:w-10" />
                {key ? categories[key][language] : t('All categories','Aina zote')}
              </button>)}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-forest/20 pb-3">
            <h2 className="font-display text-2xl">{mineOnly ? t('My listings','Matangazo yangu') : favourites ? t('Saved on this device','Vipendwa kwenye kifaa hiki') : t('All listings','Matangazo yote')} ({visible.length + samples.length})</h2>
            {(filter || query || search || favourites) && <button className="font-bold underline" onClick={resetFilters}>{t('Clear filters','Ondoa vichujio')}</button>}
          </div>
        </section>}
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
        {!visible?.length && !samples.length && <p className="py-10 text-center"><FarmArt kind="barn" className="mx-auto mb-3 w-28 text-sage" />{reviewing ? t('All caught up. No listings need review.', 'Hakuna matangazo yanayosubiri ukaguzi.') : mineOnly && !filter && !query
          ? t('You have no current listings.', 'Huna matangazo kwa sasa.')
          : t('No matches. Try another town or category.', 'Hakuna matokeo. Jaribu mji au aina nyingine.')}</p>}
        <div className="grid gap-4 empty:hidden sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {visible.map(l => card(l, <>
            {!l.approved && !l.sold && <strong>{t('Awaiting review','Inasubiri ukaguzi')}</strong>}
            {board.signedIn && !l.publicListing && <p>{t('Members only', 'Wanachama pekee')}
              {l.mine && t(' · To share publicly, remove this listing and submit a new one.', ' · Ili litangazwe kwa umma, ondoa tangazo hili na utume jingine.')}
            </p>}
            <p className="text-sm">{t('Expires','Mwisho')} · {new Date(l.expires).toLocaleDateString('en-KE')}</p>
            <div className="flex flex-wrap items-center gap-3">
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
          </>))}
        </div>
        {samples.length > 0 && <section aria-labelledby="examples-heading" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 id="examples-heading" className="font-display text-2xl">{t('Demo listings', 'Matangazo ya mfano')}</h2>
              <p className="mt-1 text-sm text-charcoal-light">{t(
                'These examples use illustrative prices and AI-generated photos. They are unavailable for orders or bookings.',
                'Hii ni mifano yenye bei za kuonyesha na picha zilizotengenezwa kwa AI. Huwezi kuagiza bidhaa au huduma hizi.'
              )}</p>
            </div>
            <FarmSketch scene="dairy" className="hidden w-40 shrink-0 text-sage md:block" />
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">{samples.map(item => card(item))}</div>
        </section>}
        {browsing && <div className="space-y-8 pt-6">
          <section className="grid gap-5 rounded-3xl bg-forest p-7 text-white md:grid-cols-3">
            <h2 className="font-display text-3xl text-chit">{t('Market highlights','Habari za soko')}</h2>
            {latest ? <button className="min-w-0 break-words text-left hover:underline" onClick={()=>setProfile(latest)}>
              {t('Newest listing','Tangazo jipya')}<strong className="block">{latest.title} · {latest.location} ↗</strong>
            </button> : <p>{t('New listings will appear here after review.', 'Matangazo mapya yataonekana hapa baada ya ukaguzi.')}</p>}
            {demand ? <button className="text-left hover:underline" onClick={()=>discover('', 'buyer')}>
              {t('Milk wanted','Wanunuzi wa maziwa')}<strong className="block">{demand.toLocaleString('en-KE')} L/{t('day','siku')} ↗</strong>
            </button> : <p>{t('No active milk requests today.', 'Hakuna maombi ya maziwa leo.')}</p>}
          </section>
          <section>
            <div className="mb-4 flex items-end justify-between gap-2">
              <h2 className="font-display text-3xl">{t('Discover by region','Tafuta kwa eneo')}</h2>
              <FarmSketch scene="pasture" className="w-28 shrink-0 text-sage sm:w-44" />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {regions.map(([name, image]) => <button key={name} onClick={()=>discover(name, '')} aria-pressed={normalize(name) === query}
                className="group relative isolate overflow-hidden break-words rounded-2xl px-3 pb-3 pt-16 text-left font-bold text-white aria-pressed:ring-4 aria-pressed:ring-chit">
                <img src={image} alt="" loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover motion-safe:transition-transform motion-safe:group-hover:scale-105"/>
                <span className="absolute inset-0 -z-10 bg-gradient-to-t from-forest via-forest/50 to-transparent"/>{name} ↗
              </button>)}
            </div>
          </section>
        </div>}
      </>}
      </div>
    </main>
  );
}
