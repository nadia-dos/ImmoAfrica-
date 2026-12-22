import { RotateCcw, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CITIES, UNIVERSE_TO_KIND } from '../data/catalog';
import { useApp } from '../store/useAppStore';
import { Listing, ListingKind, UniverseKey } from '../types';
import { ListingCard } from './ListingCard';

interface CatalogPageProps {
  universe?: UniverseKey;
  initialQuery?: string;
  initialCity?: string;
  onOpenListing: (item: Listing) => void;
}

export function CatalogPage({
  universe,
  initialQuery = '',
  initialCity = '',
  onOpenListing,
}: CatalogPageProps) {
  const { t, listings, isListingVerified } = useApp();
  const [query, setQuery] = useState(initialQuery);
  const [city, setCity] = useState(initialCity);
  const [category, setCategory] = useState('');
  const [kindFilter, setKindFilter] = useState<'' | ListingKind>(
    universe ? UNIVERSE_TO_KIND[universe] : ''
  );
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sort, setSort] = useState<'rel' | 'asc' | 'desc' | 'rate'>('rel');

  useEffect(() => {
    setQuery(initialQuery);
    setCity(initialCity);
  }, [initialQuery, initialCity]);

  useEffect(() => {
    setKindFilter(universe ? UNIVERSE_TO_KIND[universe] : '');
    setCategory('');
  }, [universe]);

  const title = universe
    ? {
        construction: t('u_con'),
        materiaux: t('u_mat'),
        equipements: t('u_equ'),
        logistique: t('u_log'),
        immobilier: t('u_imm'),
      }[universe]
    : t('navDirectory');

  const subtitle = universe
    ? {
        construction: t('u_con_d'),
        materiaux: t('u_mat_d'),
        equipements: t('u_equ_d'),
        logistique: t('u_log_d'),
        immobilier: t('u_imm_d'),
      }[universe]
    : t('uniSub');

  const scopedListings = useMemo(() => {
    return kindFilter ? listings.filter((l) => l.kind === kindFilter) : listings;
  }, [kindFilter, listings]);

  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    scopedListings.forEach((l) => set.add(l.category));
    return Array.from(set).sort();
  }, [scopedListings]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = scopedListings.filter((item) => {
      if (verifiedOnly && !isListingVerified(item)) return false;
      if (city && item.city !== city && !(item.zones && item.zones.includes(city))) return false;
      if (category && item.category !== category) return false;
      if (needle) {
        const hay = `${item.title} ${item.category} ${item.description} ${item.provider} ${item.city} ${item.district} ${item.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sort === 'asc') sorted.sort((a, b) => (a.price ?? 1e12) - (b.price ?? 1e12));
    if (sort === 'desc') sorted.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    if (sort === 'rate') sorted.sort((a, b) => b.rating - a.rating);
    return sorted;
  }, [scopedListings, query, city, category, verifiedOnly, sort, isListingVerified]);

  const resetFilters = () => {
    setQuery('');
    setCity('');
    setCategory('');
    setVerifiedOnly(false);
    setSort('rel');
    if (!universe) setKindFilter('');
  };

  return (
    <div>
      <section className="border-b border-[#E4EAF1] bg-[#F6F8FB] py-10">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <p className="text-xs font-semibold text-[#526273]">ImmoAfrica</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0F4C81]">
            {title}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#526273] sm:text-base">{subtitle}</p>
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:pb-20">
        {/* Filter bar */}
        <div className="mb-6 grid gap-3 rounded-xl border border-[#E4EAF1] bg-white p-3.5 md:grid-cols-12 md:items-center">
          <div className="flex items-center gap-2.5 rounded-lg border border-[#DCE4EE] px-3 py-2.5 md:col-span-4">
            <Search className="h-4 w-4 shrink-0 text-[#768696]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('searchPh')}
              className="w-full bg-transparent text-sm text-[#12202E] placeholder:text-[#768696] focus:outline-none"
            />
          </div>

          {!universe && (
            <select
              value={kindFilter}
              onChange={(e) => {
                setKindFilter(e.target.value as '' | ListingKind);
                setCategory('');
              }}
              aria-label={t('navUnivers')}
              className="rounded-lg border border-[#DCE4EE] bg-white px-3 py-2.5 text-sm text-[#12202E] md:col-span-2 cursor-pointer"
            >
              <option value="">{t('allFilter')}</option>
              <option value="pro">{t('u_con')}</option>
              <option value="mat">{t('u_mat')}</option>
              <option value="equip">{t('u_equ')}</option>
              <option value="logi">{t('u_log')}</option>
              <option value="immo">{t('u_imm')}</option>
            </select>
          )}

          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            aria-label={t('allCities')}
            className={`rounded-lg border border-[#DCE4EE] bg-white px-3 py-2.5 text-sm text-[#12202E] cursor-pointer ${
              universe ? 'md:col-span-3' : 'md:col-span-2'
            }`}
          >
            <option value="">{t('allCities')}</option>
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label={t('allCats')}
            className={`rounded-lg border border-[#DCE4EE] bg-white px-3 py-2.5 text-sm text-[#12202E] cursor-pointer ${
              universe ? 'md:col-span-3' : 'md:col-span-2'
            }`}
          >
            <option value="">{t('allCats')}</option>
            {availableCategories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as 'rel' | 'asc' | 'desc' | 'rate')}
            aria-label={t('sortLbl')}
            className="rounded-lg border border-[#DCE4EE] bg-white px-3 py-2.5 text-sm text-[#12202E] md:col-span-2 cursor-pointer"
          >
            <option value="rel">{t('sortRel')}</option>
            <option value="asc">{t('sortAsc')}</option>
            <option value="desc">{t('sortDesc')}</option>
            <option value="rate">{t('sortRate')}</option>
          </select>
        </div>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-[#526273] tabular-nums">
              {filtered.length} {t('results')}
            </span>
            <button
              type="button"
              onClick={() => setVerifiedOnly((v) => !v)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                verifiedOnly
                  ? 'bg-[#E7F5ED] text-[#157347]'
                  : 'bg-[#F6F8FB] text-[#526273] hover:text-[#12202E]'
              }`}
            >
              {t('verified')}
            </button>
          </div>

          {(query || city || category || verifiedOnly || (!universe && kindFilter)) && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F4C81] hover:underline cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t('resetFilters')}</span>
            </button>
          )}
        </div>

        {filtered.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => (
              <ListingCard key={`${item.kind}:${item.id}`} item={item} onOpen={onOpenListing} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#CBD7E4] bg-[#F6F8FB] px-6 py-16 text-center">
            <h2 className="font-display text-lg font-bold text-[#0F4C81]">{t('noResult')}</h2>
            <p className="mt-1.5 text-sm text-[#526273]">{t('noResultSub')}</p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-lg border border-[#CBD7E4] bg-white px-4 py-2 text-sm font-semibold text-[#0F4C81] hover:border-[#0F4C81] cursor-pointer"
            >
              {t('resetFilters')}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
