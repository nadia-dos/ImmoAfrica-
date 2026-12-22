import {
  BarChart3,
  FileText,
  Heart,
  ImageIcon,
  Inbox,
  type LucideIcon,
  LayoutList,
  LogOut,
  Flag,
  Plus,
  Store,
  Users,
} from 'lucide-react';
import { FormEvent, useState } from 'react';
import { uploadPhoto } from '../api';
import { CITIES, formatFCFA } from '../data/catalog';
import { IMAGES } from '../data/images';
import { listingKey, useApp } from '../store/useAppStore';
import { Listing, ListingKind } from '../types';
import { resolvePhotos } from '../utils/image';
import {
  AdminListings,
  AdminMessages,
  AdminOverview,
  AdminReports,
  AdminUsers,
  SiteImagesPanel,
} from './DashboardAdmin';
import { ListingManageCard } from './DashboardListings';
import { ListingCard } from './ListingCard';
import { PhotoManager } from './PhotoManager';

interface DashboardPageProps {
  onNavigate: (path: string) => void;
  onOpenListing: (item: Listing) => void;
}

type Tab =
  | 'overview'
  | 'quotes'
  | 'favs'
  | 'myListings'
  | 'publish'
  | 'adminListings'
  | 'users'
  | 'messages'
  | 'reports'
  | 'siteImages';

const KIND_IMAGE_MAP: Record<ListingKind, string> = {
  pro: IMAGES.construction,
  mat: IMAGES.materials,
  equip: IMAGES.equipment,
  logi: IMAGES.logistics,
  immo: IMAGES.realEstate,
};

const inputCls = 'w-full rounded-lg border border-[#DCE4EE] bg-white px-3.5 py-2.5 text-sm focus:border-[#0F4C81] focus:outline-none';

export function DashboardPage({ onNavigate, onOpenListing }: DashboardPageProps) {
  const {
    t,
    session,
    logout,
    quotes,
    toggleQuoteStatus,
    deleteQuote,
    favorites,
    listings,
    customListings,
    addCustomListing,
    deleteCustomListing,
    allUsers,
    reports,
    messages,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<Tab>(session?.role === 'admin' ? 'overview' : 'quotes');
  const [quoteFilter, setQuoteFilter] = useState<'all' | 'pending' | 'done'>('all');

  // Formulaire de publication
  const [pubKind, setPubKind] = useState<ListingKind>('pro');
  const [pubTitle, setPubTitle] = useState('');
  const [pubCat, setPubCat] = useState('');
  const [pubPrice, setPubPrice] = useState('');
  const [pubUnit, setPubUnit] = useState('');
  const [pubCity, setPubCity] = useState<string>(session?.city || 'Abidjan');
  const [pubDistrict, setPubDistrict] = useState('');
  const [pubDesc, setPubDesc] = useState('');
  const [pubTags, setPubTags] = useState('');
  const [pubPhotos, setPubPhotos] = useState<string[]>([]); // aperçus locaux (data URL)
  const [pubBusy, setPubBusy] = useState(false);

  if (!session) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="rounded-2xl border border-[#E4EAF1] bg-white p-8">
          <h1 className="font-display text-2xl font-bold text-[#0F4C81]">{t('needLogin')}</h1>
          <p className="mt-2 text-sm text-[#526273]">{t('needLoginSub')}</p>
          <button
            type="button"
            onClick={() => onNavigate('/connexion')}
            className="mt-6 w-full rounded-lg bg-[#0F4C81] px-5 py-3 text-sm font-semibold text-white cursor-pointer"
          >
            {t('login')}
          </button>
        </div>
      </div>
    );
  }

  const isPro = session.role === 'professionnel' || session.role === 'entreprise';
  const isAdmin = session.role === 'admin';
  const canPublish = isPro || isAdmin;

  const visibleQuotes = isPro || isAdmin ? quotes : quotes.filter((q) => q.email === session.email);
  const pendingQuotes = visibleQuotes.filter((q) => q.status === 'pending').length;
  const shownQuotes = visibleQuotes.filter((q) => quoteFilter === 'all' || q.status === quoteFilter);
  const favListings = listings.filter((item) => favorites.includes(listingKey(item)));
  const myListings = customListings.filter((item) => item.ownerEmail === session.email);
  const unreadMessages = messages.filter((m) => m.status === 'new').length;
  const pendingReports = reports.filter((r) => r.status === 'pending').length;
  const photoCount = myListings.reduce((sum, l) => sum + (l.images?.length ?? 0), 0);

  const roleLabel = {
    admin: t('rAdmin'),
    particulier: t('rPart'),
    professionnel: t('rPro'),
    entreprise: t('rEnt'),
  }[session.role];

  const initials =
    session.name
      .split(' ')
      .map((w) => w[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || '?';

  const handlePublish = async (e: FormEvent) => {
    e.preventDefault();
    if (pubBusy) return;
    const numericPrice = pubPrice.trim() ? Number(pubPrice) : null;
    const priceLabel = numericPrice
      ? `${formatFCFA(numericPrice)}${pubUnit.trim() ? ` / ${pubUnit.trim()}` : ''}`
      : 'Devis sur demande';

    // 1) Envoi des photos au serveur, 2) publication de l'annonce avec leurs liens.
    let images: string[] = [];
    if (pubPhotos.length) {
      setPubBusy(true);
      try {
        images = await resolvePhotos(pubPhotos, uploadPhoto);
      } catch (err) {
        setPubBusy(false);
        showToast(err instanceof Error ? err.message : t('pubPhotoErr'), 'err');
        return;
      }
    }

    const created = await addCustomListing({
      kind: pubKind,
      title: pubTitle.trim(),
      category: pubCat.trim(),
      city: pubCity,
      district: pubDistrict.trim() || pubCity,
      price: numericPrice,
      priceLabel,
      unit: pubUnit.trim() || undefined,
      description: pubDesc.trim(),
      provider: session.name,
      phone: session.phone,
      whatsapp: session.phone.replace(/\D/g, '') || '2250700000000',
      image: images[0] ?? KIND_IMAGE_MAP[pubKind],
      images,
      tags: pubTags
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      ownerEmail: session.email,
    });

    setPubBusy(false);
    if (!created) return;
    setPubPhotos([]);
    setPubTitle('');
    setPubCat('');
    setPubPrice('');
    setPubUnit('');
    setPubDistrict('');
    setPubDesc('');
    setPubTags('');
    setTab(isAdmin ? 'adminListings' : 'myListings');
    onOpenListing(created);
  };

  // ---- Onglets selon le rôle ----
  const tabs: Array<{ id: Tab; label: string; icon: LucideIcon; badge?: number }> = [
    ...(isAdmin ? [{ id: 'overview' as Tab, label: t('admOverview'), icon: BarChart3 }] : []),
    { id: 'quotes', label: t('dashTabQuotes'), icon: FileText, badge: pendingQuotes },
    ...(isAdmin
      ? [{ id: 'adminListings' as Tab, label: t('dashTabListings'), icon: LayoutList }]
      : isPro
        ? [{ id: 'myListings' as Tab, label: t('dashMyServices'), icon: Store }]
        : []),
    ...(canPublish ? [{ id: 'publish' as Tab, label: t('dashTabPublish'), icon: Plus }] : []),
    { id: 'favs', label: t('dashTabFavs'), icon: Heart, badge: favListings.length },
    ...(isAdmin
      ? [
          { id: 'messages' as Tab, label: t('admMessages'), icon: Inbox, badge: unreadMessages },
          { id: 'reports' as Tab, label: t('admReports'), icon: Flag, badge: pendingReports },
          { id: 'users' as Tab, label: t('admUsers'), icon: Users },
          { id: 'siteImages' as Tab, label: t('admSiteImages'), icon: ImageIcon },
        ]
      : []),
  ];

  // ---- Indicateurs cliquables selon le rôle ----
  const kpis: Array<{ value: number; label: string; tab: Tab; icon: LucideIcon }> = isAdmin
    ? [
        { value: allUsers.length, label: t('admUsers'), tab: 'users', icon: Users },
        { value: listings.length, label: t('dashTabListings'), tab: 'adminListings', icon: LayoutList },
        { value: pendingQuotes, label: t('dashPendingQuotes'), tab: 'quotes', icon: FileText },
        { value: pendingReports, label: t('admReports'), tab: 'reports', icon: Flag },
      ]
    : isPro
      ? [
          { value: visibleQuotes.length, label: t('dashTabQuotes'), tab: 'quotes', icon: FileText },
          { value: myListings.length, label: t('dashMyServices'), tab: 'myListings', icon: Store },
          { value: photoCount, label: t('dashPhotosTotal'), tab: 'myListings', icon: ImageIcon },
          { value: favListings.length, label: t('dashTabFavs'), tab: 'favs', icon: Heart },
        ]
      : [
          { value: visibleQuotes.length, label: t('dashTabQuotes'), tab: 'quotes', icon: FileText },
          { value: pendingQuotes, label: t('dashPendingQuotes'), tab: 'quotes', icon: Inbox },
          { value: favListings.length, label: t('dashTabFavs'), tab: 'favs', icon: Heart },
        ];

  const chip = (active: boolean) =>
    `rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
      active ? 'bg-[#0F4C81] text-white' : 'bg-[#F6F8FB] text-[#526273] hover:text-[#0F4C81]'
    }`;

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:pb-20">
      {/* En-tête */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#0F4C81] p-6 text-white sm:p-8">
        <div className="flex min-w-0 items-center gap-4">
          <span
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#C9A227] font-display text-lg font-extrabold text-[#1A1400]"
            aria-hidden="true"
          >
            {initials}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-white/75">
              {t('dashWelcome')} · {roleLabel} · {session.city}
            </p>
            <h1 className="mt-0.5 break-words font-display text-2xl font-extrabold">{session.name}</h1>
            <p className="break-all text-sm text-white/80">{session.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {canPublish && (
            <button
              type="button"
              onClick={() => setTab('publish')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#C9A227] px-4 py-2.5 text-xs font-bold text-[#1A1400] hover:bg-[#D9B132] cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {t('dashTabPublish')}
            </button>
          )}
          {!isAdmin && !isPro && (
            <button
              type="button"
              onClick={() => onNavigate('/devis')}
              className="rounded-lg bg-[#C9A227] px-4 py-2.5 text-xs font-bold text-[#1A1400] hover:bg-[#D9B132] cursor-pointer whitespace-nowrap"
            >
              {t('navQuote')}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              logout();
              onNavigate('/');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{t('logout')}</span>
          </button>
        </div>
      </div>

      {/* Indicateurs */}
      <div className={`mb-8 grid grid-cols-2 gap-4 ${kpis.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-4'}`}>
        {kpis.map(({ value, label, tab: target, icon: Icon }) => (
          <button
            key={label}
            type="button"
            onClick={() => setTab(target)}
            className="flex items-center gap-4 rounded-xl border border-[#E4EAF1] bg-white p-4 text-start transition-colors hover:border-[#0F4C81] cursor-pointer sm:p-5"
          >
            <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF4FA] text-[#0F4C81] sm:flex">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block font-mono text-2xl font-bold text-[#0F4C81] tabular-nums">{value}</span>
              <span className="block truncate text-xs text-[#526273]">{label}</span>
            </span>
          </button>
        ))}
      </div>

      {/* Onglets */}
      <div
        className="-mx-4 mb-6 flex items-center gap-1 overflow-x-auto border-b border-[#E4EAF1] px-4 sm:mx-0 sm:px-0"
        role="tablist"
      >
        {tabs.map(({ id, label, icon: Icon, badge }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold transition-colors cursor-pointer ${
              tab === id
                ? 'border-[#0F4C81] text-[#0F4C81]'
                : 'border-transparent text-[#526273] hover:text-[#12202E]'
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            <span>{label}</span>
            {badge !== undefined && badge > 0 && (
              <span className="rounded-full bg-[#C9A227] px-1.5 py-0.5 text-[10px] font-bold leading-none text-[#1A1400]">
                {badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Vue d'ensemble admin */}
      {tab === 'overview' && isAdmin && <AdminOverview go={(target) => setTab(target)} />}

      {/* Devis */}
      {tab === 'quotes' && (
        <div>
          <div className="mb-4 flex flex-wrap gap-2">
            {(['all', 'pending', 'done'] as const).map((f) => (
              <button key={f} type="button" onClick={() => setQuoteFilter(f)} className={chip(quoteFilter === f)}>
                {f === 'all' ? t('dashFilterAll') : f === 'pending' ? t('stPending') : t('stDone')}
              </button>
            ))}
          </div>
          {shownQuotes.length === 0 ? (
            <div className="rounded-2xl border border-[#E4EAF1] bg-white py-14 text-center">
              <p className="text-sm text-[#526273]">{t('dashNoQuotes')}</p>
              {!isPro && !isAdmin && (
                <button
                  type="button"
                  onClick={() => onNavigate('/devis')}
                  className="mt-4 rounded-lg bg-[#0F4C81] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  {t('navQuote')}
                </button>
              )}
            </div>
          ) : (
            <ul className="space-y-4">
              {shownQuotes.map((q) => (
                <li key={q.id} className="rounded-2xl border border-[#E4EAF1] bg-white p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] text-[#768696] tabular-nums">
                        {q.id} · {q.date}
                      </p>
                      <h3 className="mt-1 font-display text-base font-bold text-[#12202E]">
                        {q.category} · {q.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#526273]">
                        {q.city}
                        {(isPro || isAdmin) && (
                          <>
                            {' · '}
                            <a className="text-[#0F4C81] underline" href={`tel:${q.phone}`}>
                              {q.phone}
                            </a>
                            {' · '}
                            <a className="break-all text-[#0F4C81] underline" href={`mailto:${q.email}`}>
                              {q.email}
                            </a>
                          </>
                        )}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        q.status === 'done' ? 'bg-[#EFFAF3] text-[#157347]' : 'bg-[#FAF4E1] text-[#9A5B00]'
                      }`}
                    >
                      {q.status === 'done' ? t('stDone') : t('stPending')}
                    </span>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#334155]">
                    {q.message}
                  </p>
                  {q.budget && (
                    <p className="mt-2 font-mono text-xs font-semibold text-[#0F4C81] tabular-nums">{q.budget}</p>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2">
                    {(isPro || isAdmin) && (
                      <button
                        type="button"
                        onClick={() => toggleQuoteStatus(q.id)}
                        className="rounded-md border border-[#DCE4EE] px-3 py-1.5 text-xs font-semibold text-[#334155] hover:border-[#0F4C81] cursor-pointer"
                      >
                        {q.status === 'done' ? t('markPending') : t('markDone')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteQuote(q.id)}
                      className="rounded-md border border-[#F3C9C9] px-3 py-1.5 text-xs font-semibold text-[#B42318] hover:bg-[#FDF2F2] cursor-pointer"
                    >
                      {t('del')}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Favoris */}
      {tab === 'favs' &&
        (favListings.length === 0 ? (
          <div className="rounded-2xl border border-[#E4EAF1] bg-white py-14 text-center text-sm text-[#526273]">
            {t('dashNoFavs')}
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {favListings.map((item) => (
              <ListingCard key={listingKey(item)} item={item} onOpen={onOpenListing} />
            ))}
          </div>
        ))}

      {/* Mes services (professionnels) */}
      {tab === 'myListings' && isPro && (
        <div>
          <p className="mb-4 rounded-xl bg-[#EEF4FA] px-4 py-3 text-sm leading-relaxed text-[#0F4C81]">
            {t('dashPhotosIntro')}
          </p>
          {myListings.length === 0 ? (
            <div className="rounded-2xl border border-[#E4EAF1] bg-white py-12 text-center">
              <p className="text-sm text-[#526273]">{t('dashNoListings')}</p>
              <button
                type="button"
                onClick={() => setTab('publish')}
                className="mt-4 rounded-lg bg-[#0F4C81] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                {t('dashTabPublish')}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {myListings.map((item) => (
                <ListingManageCard
                  key={item.id}
                  item={item}
                  editable
                  onOpen={onOpenListing}
                  onDelete={(l) => void deleteCustomListing(l.id)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Toutes les annonces (admin) */}
      {tab === 'adminListings' && isAdmin && <AdminListings onOpenListing={onOpenListing} />}

      {/* Publication */}
      {tab === 'publish' && canPublish && (
        <form
          onSubmit={handlePublish}
          className="max-w-3xl space-y-5 rounded-2xl border border-[#E4EAF1] bg-white p-6 sm:p-8"
        >
          <div>
            <h2 className="font-display text-xl font-bold text-[#0F4C81]">{t('publishTitle')}</h2>
            <p className="mt-1 text-sm text-[#526273]">{t('publishSub')}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[#334155]">
              {t('pubKind')}
              <select
                value={pubKind}
                onChange={(e) => setPubKind(e.target.value as ListingKind)}
                className={`${inputCls} mt-1.5 cursor-pointer font-normal`}
              >
                <option value="pro">{t('u_con')}</option>
                <option value="mat">{t('u_mat')}</option>
                <option value="equip">{t('u_equ')}</option>
                <option value="logi">{t('u_log')}</option>
                <option value="immo">{t('u_imm')}</option>
              </select>
            </label>
            <label className="block text-xs font-semibold text-[#334155]">
              {t('pubCat')}
              <input
                required
                value={pubCat}
                onChange={(e) => setPubCat(e.target.value)}
                placeholder="Ex : Électricien, Ciment, Villa..."
                className={`${inputCls} mt-1.5 font-normal`}
              />
            </label>
          </div>

          <label className="block text-xs font-semibold text-[#334155]">
            {t('pubTitle')}
            <input
              required
              value={pubTitle}
              onChange={(e) => setPubTitle(e.target.value)}
              placeholder="Ex : Villa duplex 4 pièces — Angré Château"
              className={`${inputCls} mt-1.5 font-normal`}
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[#334155]">
              {t('pubPrice')}
              <input
                type="number"
                min={0}
                value={pubPrice}
                onChange={(e) => setPubPrice(e.target.value)}
                placeholder="Ex : 250000"
                className={`${inputCls} mt-1.5 font-mono font-normal tabular-nums`}
              />
            </label>
            <label className="block text-xs font-semibold text-[#334155]">
              {t('pubUnit')}
              <input
                value={pubUnit}
                onChange={(e) => setPubUnit(e.target.value)}
                placeholder="Ex : m², sac, jour, mois"
                className={`${inputCls} mt-1.5 font-normal`}
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[#334155]">
              {t('city')}
              <select
                value={pubCity}
                onChange={(e) => setPubCity(e.target.value)}
                className={`${inputCls} mt-1.5 cursor-pointer font-normal`}
              >
                {CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-semibold text-[#334155]">
              {t('pubDistrict')}
              <input
                value={pubDistrict}
                onChange={(e) => setPubDistrict(e.target.value)}
                placeholder="Ex : Cocody, Angré"
                className={`${inputCls} mt-1.5 font-normal`}
              />
            </label>
          </div>

          <label className="block text-xs font-semibold text-[#334155]">
            {t('pubDesc')}
            <textarea
              required
              rows={4}
              value={pubDesc}
              onChange={(e) => setPubDesc(e.target.value)}
              className={`${inputCls} mt-1.5 font-normal`}
            />
          </label>

          <label className="block text-xs font-semibold text-[#334155]">
            {t('pubTags')}
            <input
              value={pubTags}
              onChange={(e) => setPubTags(e.target.value)}
              placeholder="Ex : Livraison rapide, Titre foncier, Garantie"
              className={`${inputCls} mt-1.5 font-normal`}
            />
          </label>

          <div>
            <p className="mb-1 text-xs font-semibold text-[#334155]">{t('pubPhotos')}</p>
            <p className="mb-3 text-xs text-[#526273]">{t('pubPhotosHint')}</p>
            <PhotoManager photos={pubPhotos} onChange={setPubPhotos} disabled={pubBusy} />
          </div>

          <button
            type="submit"
            disabled={pubBusy}
            className="rounded-lg bg-[#0F4C81] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0A375F] disabled:opacity-60 cursor-pointer"
          >
            {pubBusy ? t('pubUploading') : t('pubSubmit')}
          </button>
        </form>
      )}

      {tab === 'users' && isAdmin && <AdminUsers />}
      {tab === 'messages' && isAdmin && <AdminMessages />}
      {tab === 'reports' && isAdmin && <AdminReports />}
      {tab === 'siteImages' && isAdmin && <SiteImagesPanel />}
    </div>
  );
}
