import { Globe, Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { LANGUAGES } from '../data/i18n';
import { useApp } from '../store/useAppStore';

interface NavbarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

export function Navbar({ currentPath, onNavigate }: NavbarProps) {
  const { t, lang, setLang, session } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Échap ferme le menu mobile ; il se referme aussi si l'écran devient large.
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMobileOpen(false);
    const mq = window.matchMedia('(min-width: 1024px)');
    const onMq = () => mq.matches && setMobileOpen(false);
    document.addEventListener('keydown', onKey);
    mq.addEventListener('change', onMq);
    return () => {
      document.removeEventListener('keydown', onKey);
      mq.removeEventListener('change', onMq);
    };
  }, [mobileOpen]);

  const navLinks = [
    { path: '/', label: t('navHome'), active: currentPath === '/' },
    { path: '/construction', label: t('navUnivers'), active: ['/construction', '/materiaux', '/equipements', '/logistique', '/immobilier'].includes(currentPath) },
    { path: '/recherche', label: t('navDirectory'), active: currentPath === '/recherche' },
    { path: '/simulateur', label: t('navEstimator'), active: currentPath === '/simulateur' },
    { path: '/apropos', label: t('navAbout'), active: currentPath === '/apropos' },
    { path: '/aide', label: t('navHelp'), active: currentPath === '/aide' },
  ];

  const handleLink = (path: string) => {
    onNavigate(path);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 h-[72px] border-b border-[#E4EAF1] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 lg:gap-4 xl:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLink('/')}
          className="flex shrink-0 items-center gap-2.5 text-start whitespace-nowrap cursor-pointer"
        >
          <svg className="h-7 w-7 shrink-0" viewBox="0 0 40 40" fill="none" aria-hidden="true">
            <path
              d="M5.5 18.5L20 6l14.5 12.5"
              stroke="#0F4C81"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M9 16v16.5a2 2 0 002 2h18a2 2 0 002-2V16"
              stroke="#0F4C81"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M16.5 34.5V27a2 2 0 012-2h3a2 2 0 012 2v7.5"
              stroke="#C9A227"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="font-display text-xl font-extrabold tracking-tight text-[#0F4C81] whitespace-nowrap">
            Immo<span className="text-[#B88E1E]">Africa</span>
          </span>
        </button>

        {/* Zone 2: 6 concise single-line text nav links */}
        <nav className="hidden lg:flex items-center gap-4 xl:gap-7" aria-label={t('navAria')}>
          {navLinks.map((item) => (
            <button
              key={item.path}
              type="button"
              onClick={() => handleLink(item.path)}
              className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                item.active
                  ? 'text-[#0F4C81] font-semibold'
                  : 'text-[#526273] hover:text-[#12202E]'
              }`}
            >
              {item.label}
              {item.active && (
                <span className="absolute inset-x-0 -bottom-[2px] h-[2px] bg-[#C9A227]" />
              )}
            </button>
          ))}
        </nav>

        {/* Zone 3: Single compact action zone */}
        <div className="hidden lg:flex items-center gap-3 xl:gap-4 shrink-0">
          <div className="relative" ref={langRef}>
            <button
              type="button"
              onClick={() => setLangOpen((v) => !v)}
              aria-label="Language"
              className="flex items-center gap-1.5 px-2 py-2 text-xs font-semibold uppercase tracking-wide text-[#526273] hover:text-[#0F4C81] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="h-4 w-4" />
              <span>{lang}</span>
            </button>
            {langOpen && (
              <div className="panel-enter absolute end-0 top-full mt-2 w-40 border border-[#E4EAF1] bg-white p-1.5 shadow-lg rounded-xl">
                {LANGUAGES.map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => {
                      setLang(l.code);
                      setLangOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors cursor-pointer ${
                      l.code === lang
                        ? 'bg-[#EEF4FA] font-semibold text-[#0F4C81]'
                        : 'text-[#334155] hover:bg-[#F6F8FB]'
                    }`}
                  >
                    <span>{l.label}</span>
                    {l.code === lang && <span className="text-xs">•</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => handleLink(session ? '/dashboard' : '/connexion')}
            className="text-sm font-medium text-[#526273] hover:text-[#0F4C81] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {session ? (session.role === 'admin' ? t('admin') : t('mySpace')) : t('login')}
          </button>

          <button
            type="button"
            onClick={() => handleLink('/devis')}
            className="rounded-lg bg-[#0F4C81] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0A375F] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t('navQuote')}
          </button>
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Menu"
          aria-expanded={mobileOpen}
          className="flex h-11 w-11 items-center justify-center rounded-lg text-[#0F4C81] hover:bg-[#F6F8FB] lg:hidden cursor-pointer"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="panel-enter absolute inset-x-0 top-full max-h-[calc(100dvh-72px)] overflow-y-auto border-b border-[#E4EAF1] bg-white px-4 pb-6 pt-2 shadow-lg lg:hidden">
          <div className="flex flex-col divide-y divide-[#F0F4F8]">
            {navLinks.map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => handleLink(item.path)}
                className={`min-h-11 py-3 text-start text-base font-medium cursor-pointer ${
                  item.active ? 'text-[#0F4C81] font-semibold' : 'text-[#334155]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => {
                  setLang(l.code);
                  setMobileOpen(false);
                }}
                className={`rounded-md px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                  l.code === lang
                    ? 'bg-[#EEF4FA] text-[#0F4C81]'
                    : 'bg-[#F6F8FB] text-[#526273]'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleLink(session ? '/dashboard' : '/connexion')}
              className="rounded-lg border border-[#D4DFE9] px-4 py-2.5 text-sm font-semibold text-[#0F4C81] cursor-pointer"
            >
              {session ? (session.role === 'admin' ? t('admin') : t('mySpace')) : t('login')}
            </button>
            <button
              type="button"
              onClick={() => handleLink('/devis')}
              className="rounded-lg bg-[#0F4C81] px-4 py-2.5 text-sm font-semibold text-white cursor-pointer"
            >
              {t('navQuote')}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
