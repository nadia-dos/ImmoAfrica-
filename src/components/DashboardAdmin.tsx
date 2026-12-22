import { ImagePlus, RotateCcw, Search } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { uploadPhoto } from '../api';
import { IMAGES } from '../data/images';
import { listingKey, useApp } from '../store/useAppStore';
import { Listing, ListingKind, SiteImageSlot, UserRole } from '../types';
import { compressImage } from '../utils/image';
import { DonutChart } from './DonutChart';
import { ListingManageCard } from './DashboardListings';

export type AdminTarget = 'adminListings' | 'quotes' | 'messages' | 'reports' | 'users';

const KIND_COLORS: Record<ListingKind, string> = {
  pro: '#0F4C81',
  mat: '#C9A227',
  equip: '#3B82C4',
  logi: '#157347',
  immo: '#9A5B00',
};

const KIND_LABEL = {
  pro: 'u_con',
  mat: 'u_mat',
  equip: 'u_equ',
  logi: 'u_log',
  immo: 'u_imm',
} as const;

const ROLE_COLORS: Record<UserRole, string> = {
  particulier: '#3B82C4',
  professionnel: '#0F4C81',
  entreprise: '#C9A227',
  admin: '#9A5B00',
};

const ROLE_LABEL = {
  particulier: 'rPart',
  professionnel: 'rPro',
  entreprise: 'rEnt',
  admin: 'rAdmin',
} as const;

function ChartCard({
  title,
  data,
  centerValue,
  centerLabel,
}: {
  title: string;
  data: Array<{ label: string; value: number; color: string }>;
  centerValue: string;
  centerLabel: string;
}) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  return (
    <div className="rounded-2xl border border-[#E4EAF1] bg-white p-5 sm:p-6">
      <h3 className="mb-4 font-display text-sm font-bold text-[#0F4C81]">{title}</h3>
      {total === 0 ? (
        <p className="py-10 text-center text-sm text-[#768696]">—</p>
      ) : (
        <>
          <DonutChart
            size={190}
            data={data}
            centerValue={centerValue}
            centerLabel={centerLabel}
            ariaLabel={`${title} : ${data.map((d) => `${d.label} ${d.value}`).join(', ')}`}
          />
          <ul className="mt-5 space-y-2">
            {data.map((d) => (
              <li key={d.label} className="flex items-center justify-between gap-3 text-xs">
                <span className="flex min-w-0 items-center gap-2 text-[#334155]">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: d.color }} aria-hidden="true" />
                  <span className="truncate">{d.label}</span>
                </span>
                <span className="font-mono font-bold text-[#12202E] tabular-nums">{d.value}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/** Vue d'ensemble : trois graphiques circulaires + les choses à traiter. */
export function AdminOverview({ go }: { go: (target: AdminTarget) => void }) {
  const { t, listings, quotes, allUsers, messages, reports, isListingVerified } = useApp();

  const byKind = (Object.keys(KIND_COLORS) as ListingKind[]).map((kind) => ({
    label: t(KIND_LABEL[kind]),
    value: listings.filter((l) => l.kind === kind).length,
    color: KIND_COLORS[kind],
  }));
  const pendingQuotes = quotes.filter((q) => q.status === 'pending').length;
  const quoteData = [
    { label: t('stPending'), value: pendingQuotes, color: '#C9A227' },
    { label: t('stDone'), value: quotes.length - pendingQuotes, color: '#157347' },
  ];
  const roleData = (Object.keys(ROLE_COLORS) as UserRole[]).map((role) => ({
    label: t(ROLE_LABEL[role]),
    value: allUsers.filter((u) => u.role === role).length,
    color: ROLE_COLORS[role],
  }));

  const unread = messages.filter((m) => m.status === 'new').length;
  const pendingReports = reports.filter((r) => r.status === 'pending').length;
  const unverified = listings.filter((l) => !isListingVerified(l)).length;

  const todo: Array<{ label: string; count: number; target: AdminTarget }> = [
    { label: t('admTodoQuotes'), count: pendingQuotes, target: 'quotes' },
    { label: t('admTodoMessages'), count: unread, target: 'messages' },
    { label: t('admTodoReports'), count: pendingReports, target: 'reports' },
    { label: t('admTodoVerify'), count: unverified, target: 'adminListings' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {todo.map((item) => (
          <button
            key={item.target + item.label}
            type="button"
            onClick={() => go(item.target)}
            className="rounded-xl border border-[#E4EAF1] bg-white p-5 text-start transition-colors hover:border-[#0F4C81] cursor-pointer"
          >
            <span
              className={`font-mono text-2xl font-bold tabular-nums ${
                item.count > 0 ? 'text-[#9A5B00]' : 'text-[#157347]'
              }`}
            >
              {item.count}
            </span>
            <span className="mt-1 block text-xs text-[#526273]">{item.label}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <ChartCard
          title={t('admChartListings')}
          data={byKind}
          centerValue={String(listings.length)}
          centerLabel={t('dashTabListings')}
        />
        <ChartCard
          title={t('admChartQuotes')}
          data={quoteData}
          centerValue={String(quotes.length)}
          centerLabel={t('dashTabQuotes')}
        />
        <ChartCard
          title={t('admChartUsers')}
          data={roleData}
          centerValue={String(allUsers.length)}
          centerLabel={t('admUsers')}
        />
      </div>
    </div>
  );
}

/** Toutes les annonces : photos modifiables (annonces du serveur), vérification, suppression. */
export function AdminListings({ onOpenListing }: { onOpenListing: (item: Listing) => void }) {
  const { t, listings, customListings, isListingVerified, toggleListingVerified, deleteCustomListing } = useApp();
  const [kind, setKind] = useState<'all' | ListingKind>('all');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(12);

  const serverIds = useMemo(() => new Set(customListings.map((l) => l.id)), [customListings]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return listings.filter(
      (l) => (kind === 'all' || l.kind === kind) && (!q || `${l.title} ${l.category} ${l.city}`.toLowerCase().includes(q))
    );
  }, [listings, kind, query]);

  const chip = (active: boolean) =>
    `shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
      active ? 'bg-[#0F4C81] text-white' : 'bg-[#F6F8FB] text-[#526273] hover:text-[#0F4C81]'
    }`;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex min-w-[220px] flex-1 items-center gap-2 rounded-lg border border-[#DCE4EE] bg-white px-3 py-2 focus-within:border-[#0F4C81]">
          <Search className="h-4 w-4 text-[#768696]" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(12);
            }}
            placeholder={t('admSearchListings')}
            aria-label={t('admSearchListings')}
            className="w-full bg-transparent text-sm focus:outline-none"
          />
        </div>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <button type="button" className={chip(kind === 'all')} onClick={() => setKind('all')}>
            {t('dashFilterAll')}
          </button>
          {(Object.keys(KIND_LABEL) as ListingKind[]).map((k) => (
            <button key={k} type="button" className={chip(kind === k)} onClick={() => setKind(k)}>
              {t(KIND_LABEL[k])}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-2xl border border-[#E4EAF1] bg-white py-12 text-center text-sm text-[#526273]">
          {t('noResult')}
        </p>
      ) : (
        <div className="space-y-4">
          {filtered.slice(0, limit).map((item) => {
            const verified = isListingVerified(item);
            const editable = serverIds.has(item.id);
            return (
              <ListingManageCard
                key={listingKey(item)}
                item={item}
                editable={editable}
                onOpen={onOpenListing}
                onDelete={editable ? (l) => void deleteCustomListing(l.id) : undefined}
                extra={
                  <button
                    type="button"
                    onClick={() => void toggleListingVerified(item.id)}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer ${
                      verified
                        ? 'border-[#BFE2CE] bg-[#EFFAF3] text-[#157347]'
                        : 'border-[#E9D29A] bg-[#FAF4E1] text-[#9A5B00]'
                    }`}
                  >
                    {verified ? `✓ ${t('verified')}` : t('verify')}
                  </button>
                }
              />
            );
          })}
          {filtered.length > limit && (
            <button
              type="button"
              onClick={() => setLimit((n) => n + 12)}
              className="mx-auto block rounded-lg border border-[#CBD7E4] px-5 py-2.5 text-sm font-semibold text-[#0F4C81] hover:bg-[#F6F8FB] cursor-pointer"
            >
              {t('dashShowMore')} ({filtered.length - limit})
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function AdminUsers() {
  const { t, allUsers, isUserSuspended, toggleUserSuspended } = useApp();
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const users = allUsers.filter((u) => !q || `${u.name} ${u.email}`.toLowerCase().includes(q));

  return (
    <div className="rounded-2xl border border-[#E4EAF1] bg-white p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold text-[#0F4C81]">
          {t('admUsers')} <span className="text-sm font-normal text-[#768696]">({allUsers.length})</span>
        </h2>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('admSearchUsers')}
          aria-label={t('admSearchUsers')}
          className="w-full rounded-lg border border-[#DCE4EE] px-3 py-2 text-sm sm:w-64"
        />
      </div>
      <ul className="divide-y divide-[#EEF3F8]">
        {users.map((u) => {
          const suspended = isUserSuspended(u);
          const initials = u.name
            .split(' ')
            .map((w) => w[0])
            .slice(0, 2)
            .join('')
            .toUpperCase();
          return (
            <li key={u.email} className="flex flex-wrap items-center gap-3 py-3">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                style={{ backgroundColor: ROLE_COLORS[u.role] }}
                aria-hidden="true"
              >
                {initials || '?'}
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-[#12202E]">{u.name}</div>
                <div className="truncate text-xs text-[#526273]">{u.email}</div>
              </div>
              <span className="rounded-full bg-[#F0F4F8] px-2.5 py-1 text-[11px] font-semibold text-[#334155]">
                {t(ROLE_LABEL[u.role])}
              </span>
              <span className={`text-xs font-semibold ${suspended ? 'text-[#B42318]' : 'text-[#157347]'}`}>
                {suspended ? t('suspended') : t('active')}
              </span>
              {u.role !== 'admin' && (
                <button
                  type="button"
                  onClick={() => toggleUserSuspended(u.email)}
                  className={`rounded-md border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    suspended
                      ? 'border-[#BFE2CE] text-[#157347] hover:bg-[#EFFAF3]'
                      : 'border-[#F3C9C9] text-[#B42318] hover:bg-[#FDF2F2]'
                  }`}
                >
                  {suspended ? t('reactivate') : t('suspend')}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function AdminMessages() {
  const { t, messages, toggleMessageRead, deleteMessage } = useApp();
  const unread = messages.filter((m) => m.status === 'new').length;

  return (
    <div className="rounded-2xl border border-[#E4EAF1] bg-white p-4 sm:p-6">
      <h2 className="mb-4 font-display text-lg font-bold text-[#0F4C81]">
        {t('admMessages')}
        {unread > 0 && (
          <span className="ms-2 rounded-full bg-[#C9A227] px-2 py-0.5 align-middle text-xs font-bold text-[#1A1400]">
            {unread}
          </span>
        )}
      </h2>
      {messages.length === 0 ? (
        <p className="py-8 text-center text-sm text-[#526273]">{t('admNoMessages')}</p>
      ) : (
        <ul className="divide-y divide-[#EEF3F8]">
          {messages.map((m) => (
            <li key={m.id} className="py-4 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#12202E]">
                    {m.status === 'new' && (
                      <span className="me-2 inline-block h-2 w-2 rounded-full bg-[#C9A227]" aria-hidden="true" />
                    )}
                    {m.subject || m.name}
                  </p>
                  <p className="break-all text-xs text-[#526273]">
                    {m.name} · <a className="text-[#0F4C81] underline" href={`mailto:${m.email}`}>{m.email}</a> · {m.date}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => toggleMessageRead(m.id)}
                    className="rounded-md border border-[#CBD7E4] px-3 py-1.5 text-xs font-semibold text-[#0F4C81] cursor-pointer"
                  >
                    {m.status === 'new' ? t('markRead') : t('markUnread')}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteMessage(m.id)}
                    className="rounded-md border border-[#F3C9C9] px-3 py-1.5 text-xs font-semibold text-[#B42318] cursor-pointer"
                  >
                    {t('del')}
                  </button>
                </div>
              </div>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#334155]">{m.message}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function AdminReports() {
  const { t, reports, resolveReport } = useApp();
  return (
    <div className="rounded-2xl border border-[#E4EAF1] bg-white p-4 sm:p-6">
      <h2 className="mb-4 font-display text-lg font-bold text-[#0F4C81]">{t('admReports')}</h2>
      {reports.length === 0 ? (
        <p className="py-8 text-center text-sm text-[#526273]">{t('admNoReports')}</p>
      ) : (
        <ul className="divide-y divide-[#EEF3F8]">
          {reports.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#12202E]">{r.target}</div>
                <div className="text-xs text-[#526273]">
                  {r.reason}
                  {r.details ? ` — ${r.details}` : ''}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`text-xs font-semibold ${r.status === 'resolved' ? 'text-[#157347]' : 'text-[#B42318]'}`}
                >
                  {r.status === 'resolved' ? t('resolved') : t('stPending')}
                </span>
                {r.status !== 'resolved' && (
                  <button
                    type="button"
                    onClick={() => resolveReport(r.id)}
                    className="rounded-md border border-[#BFE2CE] px-3 py-1.5 text-xs font-semibold text-[#157347] hover:bg-[#EFFAF3] cursor-pointer"
                  >
                    {t('resolve')}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Changer les images principales du site (accueil, À propos) sans toucher au code. */
export function SiteImagesPanel() {
  const { t, siteImages, setSiteImage, showToast } = useApp();
  const [busy, setBusy] = useState<SiteImageSlot | null>(null);
  const inputs = useRef<Partial<Record<SiteImageSlot, HTMLInputElement | null>>>({});

  const slots: Array<{ slot: SiteImageSlot; label: string; fallback: string }> = [
    { slot: 'hero', label: t('admSlotHero'), fallback: IMAGES.hero },
    { slot: 'about', label: t('admSlotAbout'), fallback: IMAGES.construction },
  ];

  const change = async (slot: SiteImageSlot, file: File | undefined) => {
    if (!file) return;
    setBusy(slot);
    try {
      const url = await uploadPhoto(await compressImage(file));
      await setSiteImage(slot, url);
    } catch (err) {
      showToast(err instanceof Error ? err.message : t('pubPhotoErr'), 'err');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="rounded-2xl border border-[#E4EAF1] bg-white p-4 sm:p-6">
      <h2 className="font-display text-lg font-bold text-[#0F4C81]">{t('admSiteImages')}</h2>
      <p className="mt-1 text-sm text-[#526273]">{t('admSiteImagesHint')}</p>
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        {slots.map(({ slot, label, fallback }) => {
          const custom = siteImages[slot];
          return (
            <div key={slot} className="overflow-hidden rounded-xl border border-[#E4EAF1]">
              <div className="aspect-[16/9] bg-[#0F4C81]">
                <img src={custom ?? fallback} alt={label} className="h-full w-full object-cover" />
              </div>
              <div className="space-y-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#12202E]">{label}</h3>
                  <span className="text-[11px] text-[#768696]">{custom ? t('admCustomImage') : t('admDefaultImage')}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy === slot}
                    onClick={() => inputs.current[slot]?.click()}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#0F4C81] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0A375F] disabled:opacity-60 cursor-pointer"
                  >
                    <ImagePlus className="h-4 w-4" aria-hidden="true" />
                    <span>{busy === slot ? t('pubUploading') : t('admChangeImage')}</span>
                  </button>
                  {custom && (
                    <button
                      type="button"
                      disabled={busy === slot}
                      onClick={() => void setSiteImage(slot, null)}
                      className="inline-flex items-center gap-2 rounded-lg border border-[#CBD7E4] px-4 py-2 text-xs font-semibold text-[#334155] hover:bg-[#F6F8FB] cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      <span>{t('admResetImage')}</span>
                    </button>
                  )}
                  <input
                    ref={(el) => {
                      inputs.current[slot] = el;
                    }}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    tabIndex={-1}
                    onChange={(e) => {
                      void change(slot, e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
