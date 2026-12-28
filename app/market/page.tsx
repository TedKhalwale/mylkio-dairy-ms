'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { createAuthClient } from '@neon/auth/next';
import { attempt } from '@/lib/auth-call';
import { CloudStore } from '@/lib/cloud-store';
import { Dialog } from '@/components/ui/Dialog';
import { examples } from './examples';

const categories = {
  buyer: ['Milk wanted', 'Wanunuzi wa maziwa'],
  product: ['Farm products', 'Bidhaa za shamba'],
  vet: ['Veterinary care', 'Huduma za mifugo'],
  service: ['Other services', 'Huduma nyingine'],
};
type Category = keyof typeof categories;
type Listing = {
  id: string; category: Category; title: string; description: string; phone?: string; location: string;
  publicListing?: boolean;
  litres?: number; price?: number; mine: boolean; approved: boolean; expires: string;
};
type Board = { signedIn: boolean; admin: boolean; listings: Listing[] };

export default function Market() {
  const [sw, setSw] = useState(false);
  const t = (en: string, kisw: string) => sw ? kisw : en;
  const [board, setBoard] = useState<Board>();
  const [intent, setIntent] = useState<'post' | Listing | null>(null);
  const [contact, setContact] = useState<Listing | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [register, setRegister] = useState(false);
  const [posting, setPosting] = useState(false);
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
    if (!next.signedIn) setPosting(false);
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
      else if (intent) {
        const selected = next.listings.find(l => l.id === intent.id);
        if (selected?.phone) setContact(selected);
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
        setPosting(false);
        if (payload.action === 'post') setIntent('post');
        await refresh();
        return;
      }
      if (response.status === 409) return setNotice(t('Refresh or remove your previous listing in this category.', 'Onyesha upya au ondoa tangazo lako la awali katika aina hii.'));
      if (response.status === 400) return setNotice(t('Check your Kenyan phone number. Keep phone numbers, email and links out of the public text.', 'Kagua nambari yako ya simu ya Kenya. Usiweke simu, barua pepe au viungo kwenye maelezo ya umma.'));
      if (!response.ok) throw Error();
      setPosting(false);
      setFilter('');
      setPlace('');
      await refresh();
    });
  }

  const normalize = (text: string) => text.toLowerCase().replace(/['’]/g, '').trim();
  const query = normalize(place);
  const matches = (l: { category: Category; location: string }) =>
    (!filter || filter === l.category) && normalize(l.location).includes(query);
  const visible = board?.listings.filter(matches);
  const samples = examples.filter(matches);
  const language = sw ? 1 : 0;
  return (
    <main lang={sw ? 'sw' : 'en'} className="mx-auto max-w-4xl space-y-5 px-4 py-8 text-forest">
      <nav className="flex flex-wrap items-center justify-between gap-3 font-bold">
        <a href="/">← Mylkio</a>
        <button onClick={() => setSw(!sw)}>{sw ? 'English' : 'Kiswahili'}</button>
        {board?.signedIn && <button disabled={busy} onClick={() => run(async () => {
          const result = await attempt(() => createAuthClient().signOut());
          if (result.error) throw Error();
          CloudStore.clear();
          localStorage.removeItem('mylkio_last_secure_account_v2');
          sessionStorage.removeItem('mylkio_demo_session_v2');
          setBoard(undefined);
          setPosting(false);
          await refresh();
        })}>{t('Sign out', 'Toka')}</button>}
      </nav>
      <h1 className="text-3xl font-bold">{t('Dairy marketplace', 'Soko la maziwa')}</h1>
      <p>{t('Find milk buyers, farm products and specialists near you. Confirm demand, credentials and payment terms before delivery.', 'Tafuta wanunuzi, bidhaa na wataalamu karibu nawe. Hakikisha mahitaji, leseni na masharti ya malipo kabla ya kupeleka bidhaa.')}</p>
      {notice && !intent && <p role="status" className="rounded-xl bg-amber-50 p-4">{notice}</p>}
      {board === undefined && <button disabled={busy} className="btn btn-secondary" onClick={() => run(refresh)}>{busy ? '…' : t('Retry','Jaribu tena')}</button>}
      {board?.signedIn && contact && <Dialog open onClose={() => setContact(null)} title={contact.title} subtitle={contact.location}>
        <a className="btn btn-primary" href={'tel:' + contact.phone}>{t('Call', 'Piga simu')} {contact.phone}</a>
      </Dialog>}
      <Dialog open={!!intent} onClose={() => { setIntent(null); setNotice(''); setRegister(false); }}
        title={intent === 'post' ? t('Sign in to post a listing', 'Ingia kuweka tangazo') : t('Sign in to view contact details', 'Ingia kuona mawasiliano')}
        subtitle={intent && intent !== 'post' ? intent.title : undefined}>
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
        <div className="flex flex-wrap gap-3">
          <select aria-label={t('Category','Aina')} className="field flex-1 min-w-40" value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="">{t('All listings','Matangazo yote')}</option>{options}
          </select>
          <input aria-label={t('Location','Mahali')} className="field flex-1 min-w-40" placeholder={t('County or town','Kaunti au mji')} value={place} onChange={e => setPlace(e.target.value)} />
          <button disabled={busy} className="btn btn-primary" onClick={() => board.signedIn ? setPosting(!posting) : setIntent('post')}>{posting ? t('Close','Funga') : t('Post a listing','Weka tangazo')}</button>
        </div>
        {board.signedIn && posting && <form className="card space-y-4 p-5" onSubmit={e => {
          e.preventDefault();
          const data = Object.fromEntries(new FormData(e.currentTarget));
          change({ ...data, category, action: 'post', consent: true, publicListing: true,
            ...(category === 'buyer' ? { litres: Number(data.litres), price: Number(data.price) } : {}) });
        }}>
          <label className="field-label">{t('Category','Aina')}<select className="field" value={category} onChange={e => setCategory(e.target.value as Category)}>{options}</select></label>
          <label className="field-label">{t('Business or product name','Jina la biashara au bidhaa')}<input required minLength={3} maxLength={90} name="title" className="field" /></label>
          <label className="field-label">{t('Town and county','Mji na kaunti')}<input required minLength={3} maxLength={90} name="location" className="field" /></label>
          <label className="field-label">{t('Business phone','Simu ya biashara')}<input required type="tel" placeholder="0712345678" name="phone" className="field" /></label>
          {category === 'buyer' && <div className="grid grid-cols-2 gap-3">
            <label className="field-label">{t('Litres needed daily','Lita kwa siku')}<input required type="number" min="0.1" step="0.1" max="1000000" name="litres" className="field" /></label>
            <label className="field-label">KSh/L<input required type="number" min="0.01" step="0.01" max="10000" name="price" className="field" /></label>
          </div>}
          <label className="field-label">{category === 'buyer' ? t('Collection times and payment terms','Saa za ukusanyaji na masharti ya malipo') : t('Offer, prices and professional registration where applicable','Bidhaa, bei na usajili wa kitaaluma inapohitajika')}
            <textarea className="field" name="description" required minLength={10} maxLength={500} />
          </label>
          <label className="block"><input type="checkbox" required /> {t('After review, anyone can see my listing for up to', 'Baada ya ukaguzi, mtu yeyote anaweza kuona tangazo langu kwa hadi siku')} {category === 'buyer' ? 7 : 30}{t(' days. Only signed-in members can see my phone number.', '. Wanachama walioingia pekee wataona nambari yangu ya simu.')}</label>
          <button disabled={busy} className="btn btn-primary">{t('Submit for review','Tuma ikaguliwe')}</button>
        </form>}
        {board.admin && <p>Before approval, call the business, confirm current demand and check applicable licences against official registers. Remove unverified offers.</p>}
        {!visible?.length && !samples.length && <p>{t('No matches. Try another town or category.', 'Hakuna matokeo. Jaribu mji au aina nyingine.')}</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          {visible?.map(l => <article key={l.id} className="card min-w-0 space-y-3 break-words p-5">
            <p className="text-sm font-bold text-sage">{categories[l.category][Number(sw)]} · {l.location}</p>
            <h2 className="text-xl font-bold">{l.title}</h2>
            {!l.approved && <strong>{t('Awaiting review','Inasubiri ukaguzi')}</strong>}
            {board.signedIn && !l.publicListing && <p>{t('Members only', 'Wanachama pekee')}
              {l.mine && t(' · To share publicly, remove this listing and submit a new one.', ' · Ili litangazwe kwa umma, ondoa tangazo hili na utume jingine.')}
            </p>}
            {l.category === 'buyer' && <p className="font-bold">{l.litres} L/{t('day','siku')} · KSh {l.price}/L</p>}
            <p>{l.description}</p>
            <p className="text-sm">{t('Expires','Mwisho')} · {new Date(l.expires).toLocaleDateString('en-KE')}</p>
            <div className="flex flex-wrap items-center gap-3">
              {board.signedIn && l.phone
                ? <a className="font-bold underline" href={'tel:' + l.phone}>{l.phone}</a>
                : <button disabled={busy} className="btn btn-secondary" onClick={() => setIntent(l)}>{t('Contact', 'Wasiliana')}</button>}
              {board.admin && !l.mine && !l.approved && <button className="btn btn-primary" disabled={busy} onClick={() => change({ action: 'approve', id: l.id })}>Approve</button>}
              {(board.admin || l.mine) && <button className="btn btn-secondary" disabled={busy} onClick={() => {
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
          <div className="grid gap-5 sm:grid-cols-2">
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
                </div>
              </article>
            ))}
          </div>
        </section>}
      </>}
    </main>
  );
}
