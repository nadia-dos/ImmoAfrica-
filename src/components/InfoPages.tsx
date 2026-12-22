import {
  ArrowRight,
  Calculator,
  Camera,
  CheckCircle2,
  ChevronDown,
  Compass,
  Eye,
  FileText,
  GitCompare,
  Handshake,
  Mail,
  MapPin,
  PlusCircle,
  Search,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { api, ApiError } from '../api';
import { CITIES } from '../data/catalog';
import { IMAGES } from '../data/images';
import { useApp } from '../store/useAppStore';

interface InfoPageProps {
  onNavigate: (path: string) => void;
}

export function AboutPage({ onNavigate }: InfoPageProps) {
  const { t, listings, isListingVerified, siteImages, session } = useApp();

  const verifiedCount = listings.filter((item) => isListingVerified(item)).length;
  const stats = [
    { value: 5, label: t('navUnivers') },
    { value: listings.length, label: t('aboutStatOffers') },
    { value: verifiedCount, label: t('aboutStatVerified') },
    { value: CITIES.length, label: t('aboutStatCities') },
  ];

  const values = [
    { icon: ShieldCheck, title: t('aboutV1T'), desc: t('aboutV1D') },
    { icon: Eye, title: t('aboutV2T'), desc: t('aboutV2D') },
    { icon: MapPin, title: t('aboutV3T'), desc: t('aboutV3D') },
  ];

  const steps = [
    { icon: Search, title: t('aboutS1T'), desc: t('aboutS1D') },
    { icon: GitCompare, title: t('aboutS2T'), desc: t('aboutS2D') },
    { icon: Handshake, title: t('aboutS3T'), desc: t('aboutS3D') },
  ];

  const universes: Array<{ path: string; title: string; desc: string; image: string }> = [
    { path: '/construction', title: t('u_con'), desc: t('u_con_d'), image: IMAGES.construction },
    { path: '/materiaux', title: t('u_mat'), desc: t('u_mat_d'), image: IMAGES.materials },
    { path: '/equipements', title: t('u_equ'), desc: t('u_equ_d'), image: IMAGES.equipment },
    { path: '/logistique', title: t('u_log'), desc: t('u_log_d'), image: IMAGES.logistics },
    { path: '/immobilier', title: t('u_imm'), desc: t('u_imm_d'), image: IMAGES.realEstate },
  ];

  return (
    <div>
      <section className="border-b border-[#E4EAF1] bg-[#F6F8FB] py-12 sm:py-16">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <p className="text-xs font-semibold text-[#526273]">BSC Immobilier</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0F4C81] sm:text-4xl">
            {t('aboutTitle')}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#526273] sm:text-base">
            {t('aboutSub')}
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1200px] items-stretch gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:gap-14 lg:py-16">
        <div className="overflow-hidden rounded-2xl bg-[#0F4C81]">
          <img
            src={siteImages.about ?? IMAGES.construction}
            alt={t('aboutImgAlt')}
            referrerPolicy="no-referrer"
            className="h-full min-h-[280px] w-full object-cover"
          />
        </div>
        <div className="flex flex-col justify-center space-y-4">
          <p className="text-[15px] leading-relaxed text-[#334155]">{t('aboutP1')}</p>
          <p className="text-[15px] leading-relaxed text-[#526273]">{t('aboutP2')}</p>

          <dl className="mt-6 grid grid-cols-2 gap-6 border-t border-[#E4EAF1] pt-6 sm:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label}>
                <dd className="font-mono text-2xl font-bold text-[#0F4C81] tabular-nums">{stat.value}</dd>
                <dt className="mt-1 text-xs text-[#526273]">{stat.label}</dt>
              </div>
            ))}
          </dl>

          <div className="flex flex-wrap gap-3 pt-4">
            <button
              type="button"
              onClick={() => onNavigate('/recherche')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F4C81] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0A375F] cursor-pointer"
            >
              <span>{t('navDirectory')}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/simulateur')}
              className="rounded-lg border border-[#CBD7E4] px-5 py-2.5 text-sm font-semibold text-[#0F4C81] hover:bg-[#F6F8FB] cursor-pointer"
            >
              {t('navEstimator')}
            </button>
          </div>
        </div>
      </section>

      <section className="border-y border-[#E4EAF1] bg-[#F6F8FB] py-14">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <h2 className="font-display text-2xl font-extrabold text-[#0F4C81]">{t('aboutValuesTitle')}</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {values.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="rounded-2xl border border-[#E4EAF1] bg-white p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF4FA] text-[#0F4C81]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-base font-bold text-[#12202E]">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#526273]">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6">
        <h2 className="font-display text-2xl font-extrabold text-[#0F4C81]">{t('aboutStepsTitle')}</h2>
        <ol className="mt-8 grid gap-5 md:grid-cols-3">
          {steps.map(({ icon: Icon, title, desc }, i) => (
            <li key={title} className="relative rounded-2xl border border-[#E4EAF1] bg-white p-6">
              <span className="absolute end-5 top-4 font-mono text-4xl font-bold text-[#EEF3F8]" aria-hidden="true">
                {i + 1}
              </span>
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F4C81] text-white">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-display text-base font-bold text-[#12202E]">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#526273]">{desc}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-t border-[#E4EAF1] bg-[#F6F8FB] py-14">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <h2 className="font-display text-2xl font-extrabold text-[#0F4C81]">{t('aboutUniversTitle')}</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {universes.map((u) => (
              <button
                key={u.path}
                type="button"
                onClick={() => onNavigate(u.path)}
                className="group overflow-hidden rounded-2xl border border-[#E4EAF1] bg-white text-start transition-shadow hover:shadow-lg cursor-pointer"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#0F4C81]">
                  <img
                    src={u.image}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-4">
                  <h3 className="font-display text-sm font-bold text-[#0F4C81]">{u.title}</h3>
                  <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-[#526273]">{u.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 lg:pb-20">
        <div className="rounded-2xl bg-[#0F4C81] p-8 text-white sm:p-10">
          <h2 className="font-display text-2xl font-extrabold">{t('aboutCtaTitle')}</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/85">{t('aboutCtaSub')}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate(session ? '/dashboard' : '/inscription')}
              className="rounded-lg bg-[#C9A227] px-5 py-3 text-sm font-bold text-[#1A1400] hover:bg-[#D9B132] cursor-pointer"
            >
              {t('aboutCtaPublish')}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/devis')}
              className="rounded-lg border border-white/30 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10 cursor-pointer"
            >
              {t('navQuote')}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

function escapeRegExp(v: string) {
  return v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const parts = text.split(new RegExp(`(${escapeRegExp(q)})`, 'ig'));
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === q.toLowerCase() ? (
          <mark key={i} className="rounded bg-[#FAF4E1] px-0.5 text-inherit">
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

const normalize = (v: string) =>
  v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function HelpPage({ onNavigate }: InfoPageProps) {
  const { t, faqs, session, showToast } = useApp();
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('all');
  const [openKey, setOpenKey] = useState<string | null>(faqs[0]?.q ?? null);

  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '', website: '' });
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');

  // Pré-remplit le formulaire avec le compte connecté.
  useEffect(() => {
    if (session) {
      setForm((f) => ({ ...f, name: f.name || session.name, email: f.email || session.email }));
    }
  }, [session]);

  const categories = useMemo(() => {
    const labels: Record<string, string> = {
      start: t('helpCatStart'),
      quotes: t('helpCatQuotes'),
      publish: t('helpCatPublish'),
      safety: t('helpCatSafety'),
    };
    const present = Array.from(new Set(faqs.map((f) => f.cat).filter((c): c is string => Boolean(c))));
    return present.length
      ? [{ id: 'all', label: t('helpCatAll') }, ...present.map((id) => ({ id, label: labels[id] ?? id }))]
      : [];
  }, [faqs, t]);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    return faqs.filter(
      (f) => (cat === 'all' || f.cat === cat) && (!q || normalize(`${f.q} ${f.a}`).includes(q))
    );
  }, [faqs, query, cat]);

  const quick = [
    { icon: FileText, label: t('navQuote'), desc: t('helpQuickQuoteD'), path: '/devis' },
    { icon: Calculator, label: t('navEstimator'), desc: t('helpQuickEstD'), path: '/simulateur' },
    { icon: Compass, label: t('navDirectory'), desc: t('helpQuickDirD'), path: '/recherche' },
    {
      icon: PlusCircle,
      label: t('helpQuickPub'),
      desc: t('helpQuickPubD'),
      path: session ? '/dashboard' : '/inscription',
    },
  ];

  const update = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (status === 'sending') return;
    setError('');
    if (form.website) return; // champ piège anti-spam : un humain ne le remplit pas
    if (!form.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) || form.message.trim().length < 5) {
      setError(t('helpErrInvalid'));
      return;
    }
    setStatus('sending');
    try {
      await api('/messages', {
        method: 'POST',
        body: {
          name: form.name.trim(),
          email: form.email.trim(),
          subject: form.subject.trim(),
          message: form.message.trim(),
        },
      });
      setStatus('sent');
      setForm((f) => ({ ...f, subject: '', message: '' }));
    } catch (err) {
      setStatus('idle');
      const msg = err instanceof ApiError ? err.message : t('helpErrSend');
      setError(msg);
      showToast(msg, 'err');
    }
  }

  const inputCls =
    'w-full rounded-lg border border-[#DCE4EE] bg-white px-3.5 py-3 text-sm text-[#12202E] placeholder:text-[#768696] focus:border-[#0F4C81] focus:outline-none';

  return (
    <div>
      <section className="border-b border-[#E4EAF1] bg-[#F6F8FB] py-10 sm:py-14">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <p className="text-xs font-semibold text-[#526273]">FAQ</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0F4C81] sm:text-4xl">
            {t('faqTitle')}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#526273] sm:text-base">{t('faqSub')}</p>

          <div className="mt-6 flex max-w-xl items-center gap-2.5 rounded-xl border border-[#DCE4EE] bg-white px-4 py-3 shadow-[0_8px_28px_rgba(15,76,129,0.06)] focus-within:border-[#0F4C81]">
            <Search className="h-4 w-4 shrink-0 text-[#768696]" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpenKey(null);
              }}
              placeholder={t('helpSearchPh')}
              aria-label={t('helpSearchPh')}
              className="w-full min-w-0 bg-transparent text-sm text-[#12202E] placeholder:text-[#768696] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Effacer"
                className="shrink-0 rounded-md p-1 text-[#768696] hover:bg-[#F6F8FB] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-4 pt-10 sm:px-6">
        <h2 className="mb-4 font-display text-lg font-bold text-[#12202E]">{t('helpQuickTitle')}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {quick.map(({ icon: Icon, label, desc, path }) => (
            <button
              key={path + label}
              type="button"
              onClick={() => onNavigate(path)}
              className="group flex items-start gap-3 rounded-xl border border-[#E4EAF1] bg-white p-4 text-start transition-colors hover:border-[#0F4C81] cursor-pointer"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EEF4FA] text-[#0F4C81]">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold text-[#12202E] group-hover:text-[#0F4C81]">
                  {label}
                </span>
                <span className="mt-0.5 block text-xs leading-relaxed text-[#526273]">{desc}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-4 pt-10 sm:px-6">
        <div className="grid gap-6 rounded-2xl border border-[#E4EAF1] bg-[#F6F8FB] p-6 sm:p-8 lg:grid-cols-5 lg:gap-10">
          <div className="lg:col-span-2">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F4C81] text-white">
              <Camera className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-xl font-extrabold text-[#0F4C81]">{t('helpPhotoTitle')}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#526273]">{t('helpPhotoSub')}</p>
            <button
              type="button"
              onClick={() => onNavigate(session ? '/dashboard' : '/inscription')}
              className="mt-5 rounded-lg bg-[#0F4C81] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0A375F] cursor-pointer"
            >
              {t('helpPhotoCta')}
            </button>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 lg:col-span-3">
            {(['helpPhotoT1', 'helpPhotoT2', 'helpPhotoT3', 'helpPhotoT4'] as const).map((key) => (
              <li key={key} className="flex items-start gap-3 rounded-xl bg-white p-4 text-sm leading-relaxed text-[#334155]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#157347]" aria-hidden="true" />
                <span>{t(key)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        {categories.length > 0 && (
          <div
            className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
            role="tablist"
            aria-label="FAQ"
          >
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={cat === c.id}
                onClick={() => {
                  setCat(c.id);
                  setOpenKey(null);
                }}
                className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  cat === c.id
                    ? 'bg-[#0F4C81] text-white'
                    : 'bg-[#F6F8FB] text-[#526273] hover:text-[#0F4C81]'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        )}

        <p className="mb-3 text-xs text-[#526273]" aria-live="polite">
          {filtered.length} {t('helpResults')}
        </p>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#CBD7E4] px-6 py-12 text-center">
            <h3 className="font-display text-base font-bold text-[#12202E]">{t('helpNoResult')}</h3>
            <p className="mt-1 text-sm text-[#526273]">{t('helpNoResultSub')}</p>
          </div>
        ) : (
          <div className="divide-y divide-[#E4EAF1] rounded-2xl border border-[#E4EAF1] bg-white">
            {filtered.map((faq, idx) => {
              const isOpen = openKey === faq.q || (query.trim() !== '' && filtered.length === 1);
              const panelId = `faq-panel-${idx}`;
              return (
                <div key={faq.q}>
                  <h3>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenKey(isOpen ? null : faq.q)}
                      className="flex w-full items-center justify-between gap-4 px-4 py-4 text-start text-sm font-bold text-[#12202E] hover:text-[#0F4C81] sm:px-6 sm:py-5 sm:text-base cursor-pointer"
                    >
                      <span className="min-w-0">
                        <Highlight text={faq.q} query={query} />
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#526273] transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#0F4C81]' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </h3>
                  {isOpen && (
                    <div
                      id={panelId}
                      className="px-4 pb-5 text-sm leading-relaxed text-[#526273] sm:px-6"
                    >
                      <Highlight text={faq.a} query={query} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="border-t border-[#E4EAF1] bg-[#F6F8FB] py-12 sm:py-16">
        <div className="mx-auto grid max-w-[1200px] gap-8 px-4 sm:px-6 lg:grid-cols-5 lg:gap-12">
          <div className="lg:col-span-2">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F4C81] text-white">
              <Mail className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-2xl font-extrabold text-[#0F4C81]">
              {t('helpContactTitle')}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#526273]">{t('helpContactSub')}</p>
            <div className="mt-6 rounded-xl bg-white p-4 text-sm text-[#334155]">
              <p>{t('helpProject')}</p>
              <button
                type="button"
                onClick={() => onNavigate('/devis')}
                className="mt-3 rounded-lg bg-[#0F4C81] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0A375F] cursor-pointer"
              >
                {t('navQuote')}
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E4EAF1] bg-white p-5 sm:p-7 lg:col-span-3">
            {status === 'sent' ? (
              <div className="py-8 text-center" role="status">
                <CheckCircle2 className="mx-auto h-10 w-10 text-[#0F4C81]" aria-hidden="true" />
                <h3 className="mt-3 font-display text-lg font-bold text-[#12202E]">{t('helpSentTitle')}</h3>
                <p className="mt-1 text-sm text-[#526273]">{t('helpSentSub')}</p>
                <button
                  type="button"
                  onClick={() => setStatus('idle')}
                  className="mt-5 rounded-lg border border-[#CBD7E4] px-4 py-2.5 text-sm font-semibold text-[#0F4C81] cursor-pointer"
                >
                  {t('helpSendAnother')}
                </button>
              </div>
            ) : (
              <form onSubmit={submit} noValidate className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-xs font-semibold text-[#334155]">
                    {t('helpName')}
                    <input
                      value={form.name}
                      onChange={update('name')}
                      autoComplete="name"
                      maxLength={100}
                      className={`${inputCls} mt-1.5 font-normal`}
                    />
                  </label>
                  <label className="block text-xs font-semibold text-[#334155]">
                    {t('helpEmail')}
                    <input
                      type="email"
                      inputMode="email"
                      value={form.email}
                      onChange={update('email')}
                      autoComplete="email"
                      maxLength={120}
                      className={`${inputCls} mt-1.5 font-normal`}
                    />
                  </label>
                </div>
                <label className="block text-xs font-semibold text-[#334155]">
                  {t('helpSubject')}
                  <input
                    value={form.subject}
                    onChange={update('subject')}
                    maxLength={120}
                    className={`${inputCls} mt-1.5 font-normal`}
                  />
                </label>
                <label className="block text-xs font-semibold text-[#334155]">
                  {t('helpMessage')}
                  <textarea
                    value={form.message}
                    onChange={update('message')}
                    rows={5}
                    maxLength={3000}
                    className={`${inputCls} mt-1.5 resize-y font-normal`}
                  />
                </label>
                <input
                  type="text"
                  name="website"
                  value={form.website}
                  onChange={update('website')}
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="hidden"
                />
                {error && (
                  <p role="alert" className="rounded-lg bg-[#FDECEA] px-3 py-2 text-xs font-medium text-[#B42318]">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={status === 'sending'}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F4C81] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0A375F] disabled:opacity-60 sm:w-auto cursor-pointer"
                >
                  <Send className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
                  <span>{status === 'sending' ? t('helpSending') : t('helpSend')}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export function TermsPage() {
  const { t } = useApp();

  return (
    <div>
      <section className="border-b border-[#E4EAF1] bg-[#F6F8FB] py-12">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#0F4C81]">
            {t('cguTitle')}
          </h1>
        </div>
      </section>

      <section className="mx-auto max-w-3xl space-y-5 px-4 py-14 text-[15px] leading-relaxed text-[#334155] sm:px-6">
        <p>
          ImmoAfrica, initiative de BSC Immobilier, met en relation les particuliers, professionnels
          du BTP, fournisseurs de matériaux, transporteurs et acteurs immobiliers en Côte d’Ivoire.
        </p>
        <p>
          Les utilisateurs s’engagent à fournir des informations exactes et à vérifier les titres
          de propriété (ACD, bail, justificatifs notariés) ainsi que les contrats de prestation
          avant tout engagement financier.
        </p>
        <p>
          Les estimations produites par le simulateur de budget sont fournies à titre indicatif et
          ne constituent pas un devis contractuel.
        </p>
      </section>
    </div>
  );
}
