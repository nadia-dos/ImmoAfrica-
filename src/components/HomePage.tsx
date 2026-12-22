import { ArrowRight, Calculator, Check, MapPin, Search } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { CITIES, UNIVERSE_TO_KIND } from '../data/catalog';
import { IMAGES } from '../data/images';
import { useApp } from '../store/useAppStore';
import { Listing, UniverseKey } from '../types';
import { ListingCard } from './ListingCard';

interface HomePageProps {
  onNavigate: (path: string) => void;
  onOpenListing: (item: Listing) => void;
}

export function HomePage({ onNavigate, onOpenListing }: HomePageProps) {
  const { t, listings, siteImages } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchCity, setSearchCity] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | UniverseKey>('all');

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (searchCity) params.set('ville', searchCity);
    onNavigate(`/recherche${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const featuredListings = useMemo(() => {
    if (activeTab === 'all') {
      return [
        listings.find((l) => l.kind === 'pro'),
        listings.find((l) => l.kind === 'mat'),
        listings.find((l) => l.kind === 'immo' && l.id === 'i2'),
        listings.find((l) => l.kind === 'equip'),
        listings.find((l) => l.kind === 'logi'),
        listings.find((l) => l.kind === 'immo' && l.id === 'i1'),
      ].filter((x): x is Listing => Boolean(x));
    }
    const kind = UNIVERSE_TO_KIND[activeTab];
    return listings.filter((l) => l.kind === kind).slice(0, 6);
  }, [activeTab, listings]);

  const universes: Array<{
    key: UniverseKey;
    title: string;
    desc: string;
    image: string;
    count: number;
    span: string;
  }> = [
    {
      key: 'construction',
      title: t('u_con'),
      desc: t('u_con_d'),
      image: IMAGES.construction,
      count: listings.filter((l) => l.kind === 'pro').length,
      span: 'lg:col-span-3 aspect-[16/9]',
    },
    {
      key: 'immobilier',
      title: t('u_imm'),
      desc: t('u_imm_d'),
      image: IMAGES.realEstate,
      count: listings.filter((l) => l.kind === 'immo').length,
      span: 'lg:col-span-3 aspect-[16/9]',
    },
    {
      key: 'materiaux',
      title: t('u_mat'),
      desc: t('u_mat_d'),
      image: IMAGES.materials,
      count: listings.filter((l) => l.kind === 'mat').length,
      span: 'lg:col-span-2 aspect-[4/3]',
    },
    {
      key: 'equipements',
      title: t('u_equ'),
      desc: t('u_equ_d'),
      image: IMAGES.equipment,
      count: listings.filter((l) => l.kind === 'equip').length,
      span: 'lg:col-span-2 aspect-[4/3]',
    },
    {
      key: 'logistique',
      title: t('u_log'),
      desc: t('u_log_d'),
      image: IMAGES.logistics,
      count: listings.filter((l) => l.kind === 'logi').length,
      span: 'lg:col-span-2 aspect-[4/3]',
    },
  ];

  const tabs: Array<{ key: 'all' | UniverseKey; label: string }> = [
    { key: 'all', label: t('allFilter') },
    { key: 'construction', label: t('u_con') },
    { key: 'materiaux', label: t('u_mat') },
    { key: 'equipements', label: t('u_equ') },
    { key: 'logistique', label: t('u_log') },
    { key: 'immobilier', label: t('u_imm') },
  ];

  return (
    <div>
      {/* 1. HERO SPLIT SECTION */}
      <section className="border-b border-[#E4EAF1] bg-[#F6F8FB]">
        <div className="mx-auto max-w-[1200px] px-4 pb-10 pt-10 sm:px-6 lg:pb-14 lg:pt-14">
          <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col justify-center lg:col-span-5">
              <p className="text-xs font-semibold text-[#526273]">{t('heroKicker')}</p>
              <h1 className="mt-4 font-display text-[clamp(2.35rem,4.1vw,3.5rem)] font-extrabold leading-[1.06] tracking-tight text-[#0F4C81]">
                {t('heroTitle1')}
                <br />
                <span className="text-[#B88E1E]">{t('heroTitle2')}</span>
              </h1>
              <p className="mt-5 max-w-md text-[15px] leading-relaxed text-[#526273]">
                {t('heroDesc')}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('/devis')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0F4C81] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0A375F] cursor-pointer whitespace-nowrap"
                >
                  <span>{t('heroPrimary')}</span>
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/simulateur')}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#CBD7E4] bg-white px-5 py-3 text-sm font-semibold text-[#0F4C81] transition-colors hover:border-[#0F4C81] cursor-pointer whitespace-nowrap"
                >
                  <Calculator className="h-4 w-4" />
                  <span>{t('heroSecondary')}</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="relative h-full min-h-[280px] overflow-hidden rounded-2xl bg-[#0F4C81]">
                <img
                  src={siteImages.hero ?? IMAGES.hero}
                  alt="Villa contemporaine à Abidjan, Côte d'Ivoire"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#072642]/70 to-transparent" />
                <div className="absolute bottom-4 start-5 end-5 flex items-end justify-between text-white">
                  <div>
                    <p className="text-xs font-medium text-white/80">Cocody, Riviera 4</p>
                    <p className="font-display text-sm font-bold">Abidjan · Côte d’Ivoire</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Full-width unified search bar */}
          <form
            onSubmit={handleSearch}
            className="mt-8 flex flex-col gap-2 rounded-xl border border-[#DCE4EE] bg-white p-2 shadow-[0_8px_28px_rgba(15,76,129,0.06)] md:flex-row md:items-center"
          >
            <div className="flex flex-1 items-center gap-3 px-3 py-2">
              <Search className="h-4 w-4 shrink-0 text-[#768696]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('searchPh')}
                className="w-full bg-transparent text-sm text-[#12202E] placeholder:text-[#768696] focus:outline-none"
              />
            </div>

            <div className="hidden h-7 w-px bg-[#E4EAF1] md:block" />

            <div className="flex items-center gap-2.5 border-t border-[#EEF3F8] px-3 py-2 md:min-w-[200px] md:border-t-0">
              <MapPin className="h-4 w-4 shrink-0 text-[#768696]" />
              <select
                value={searchCity}
                onChange={(e) => setSearchCity(e.target.value)}
                aria-label={t('allCities')}
                className="w-full bg-transparent text-sm text-[#12202E] focus:outline-none cursor-pointer"
              >
                <option value="">{t('allCities')}</option>
                {CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F4C81] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0A375F] cursor-pointer whitespace-nowrap"
            >
              <span>{t('searchBtn')}</span>
            </button>
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#526273]">
            <span>{t('popular')}</span>
            {['Maçon', 'Ciment', 'Terrain', 'Architecte', 'Bétonnière', 'Camion'].map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => onNavigate(`/recherche?q=${encodeURIComponent(term)}`)}
                className="font-medium text-[#334155] underline-offset-4 hover:text-[#0F4C81] hover:underline cursor-pointer"
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Quiet Trust Strip */}
      <section className="border-b border-[#E4EAF1] bg-white">
        <div className="mx-auto grid max-w-[1200px] grid-cols-2 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-4">
          {[t('trustVerified'), t('trustQuotes'), t('trustCoverage'), t('trustSupport')].map(
            (label) => (
              <div key={label} className="flex items-center gap-2.5 text-sm font-medium text-[#12202E]">
                <Check className="h-4 w-4 shrink-0 text-[#0F4C81]" />
                <span>{label}</span>
              </div>
            )
          )}
        </div>
      </section>

      {/* 2. FIVE UNIVERSES BENTO GRID */}
      <section className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 lg:py-20">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold text-[#526273]">{t('uniKicker')}</p>
            <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-[#0F4C81] sm:text-3xl">
              {t('uniTitle')}
            </h2>
            <p className="mt-2 max-w-xl text-sm text-[#526273]">{t('uniSub')}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/recherche')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F4C81] hover:text-[#B88E1E] cursor-pointer whitespace-nowrap"
          >
            <span>{t('seeAll')}</span>
            <ArrowRight className="h-4 w-4 rtl:rotate-180" />
          </button>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-6">
          {universes.map((u) => (
            <button
              key={u.key}
              type="button"
              onClick={() => onNavigate(`/${u.key}`)}
              className={`group relative overflow-hidden rounded-2xl bg-[#0B2D4D] text-start cursor-pointer ${u.span}`}
            >
              <img
                src={u.image}
                alt={u.title}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#072038]/90 via-[#072038]/35 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                <p className="font-mono text-xs text-white/80 tabular-nums">
                  {u.count} {t('results')}
                </p>
                <h3 className="mt-1 font-display text-xl font-bold tracking-tight">{u.title}</h3>
                <p className="mt-1.5 max-w-md text-xs leading-relaxed text-white/85 sm:text-sm">
                  {u.desc}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 3. FEATURED OFFERS WITH INTERACTIVE TABS */}
      <section className="border-t border-[#E4EAF1] bg-[#F6F8FB] py-16 lg:py-20">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div>
              <p className="text-xs font-semibold text-[#526273]">{t('selKicker')}</p>
              <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-[#0F4C81] sm:text-3xl">
                {t('selTitle')}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#E9EFF6] p-1">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === tab.key
                      ? 'bg-white text-[#0F4C81] shadow-xs'
                      : 'text-[#526273] hover:text-[#12202E]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredListings.map((item) => (
              <ListingCard key={`${item.kind}:${item.id}`} item={item} onOpen={onOpenListing} />
            ))}
          </div>
        </div>
      </section>

      {/* 4. ESTIMATOR CALLOUT */}
      <section className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 lg:py-20">
        <div className="flex flex-col items-start justify-between gap-8 rounded-2xl bg-[#0F4C81] p-8 text-white sm:p-12 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              {t('estBannerTitle')}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-white/85 sm:text-base">
              {t('estBannerDesc')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/simulateur')}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#C9A227] px-6 py-3.5 text-sm font-bold text-[#1A1400] transition-colors hover:bg-[#D9B132] cursor-pointer whitespace-nowrap"
          >
            <Calculator className="h-4 w-4" />
            <span>{t('estBannerCta')}</span>
          </button>
        </div>
      </section>

      {/* 5. PRO GROWTH SPLIT */}
      <section className="border-t border-[#E4EAF1] bg-white py-16 lg:py-20">
        <div className="mx-auto grid max-w-[1200px] items-stretch gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:gap-14">
          <div className="overflow-hidden rounded-2xl bg-[#0F4C81]">
            <img
              src={IMAGES.construction}
              alt="Professionnels du bâtiment en Côte d'Ivoire"
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-full min-h-[280px] w-full object-cover"
            />
          </div>

          <div className="flex flex-col justify-center">
            <p className="text-xs font-semibold text-[#526273]">{t('proKicker')}</p>
            <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-[#0F4C81] sm:text-3xl">
              {t('proTitle')}
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-[#526273]">{t('proDesc')}</p>

            <ul className="mt-6 space-y-3 text-sm text-[#12202E]">
              {[t('proB1'), t('proB2'), t('proB3')].map((benefit) => (
                <li key={benefit} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#157347]" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8">
              <button
                type="button"
                onClick={() => onNavigate('/inscription')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0F4C81] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0A375F] cursor-pointer whitespace-nowrap"
              >
                <span>{t('proCta')}</span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
