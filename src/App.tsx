import { useCallback, useEffect, useState } from 'react';
import { AuthPage } from './components/AuthPages';
import { CatalogPage } from './components/CatalogPage';
import { CompareBar } from './components/CompareModal';
import { DashboardPage } from './components/DashboardPage';
import { DetailPage } from './components/DetailPage';
import { EstimatorPage } from './components/EstimatorPage';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { AboutPage, HelpPage, TermsPage } from './components/InfoPages';
import { Navbar } from './components/Navbar';
import { QuotePage } from './components/QuotePage';
import { AppProvider, useApp } from './store/useAppStore';
import { Listing, UniverseKey } from './types';

const UNIVERSES: UniverseKey[] = [
  'construction',
  'materiaux',
  'equipements',
  'logistique',
  'immobilier',
];

function parseLocation() {
  const raw = (window.location.hash || '#/').slice(1);
  const [rawPath, qs] = raw.split('?');
  const path = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  const parts = path.split('/').filter(Boolean);
  const params = new URLSearchParams(qs || '');
  return { path: `/${parts.join('/')}`, parts, params };
}

function ToastHost() {
  const { toast } = useApp();
  if (!toast) return null;

  const colors = {
    ok: 'bg-[#0F4C81] text-white',
    err: 'bg-[#B42318] text-white',
    info: 'bg-[#1E293B] text-white',
  }[toast.type];

  return (
    <div
      role="status"
      aria-live="polite"
      className={`toast-enter fixed bottom-24 left-1/2 z-50 w-max max-w-[calc(100vw-2rem)] rounded-xl px-5 py-3 text-center text-sm font-semibold shadow-xl sm:bottom-6 ${colors}`}
    >
      {toast.text}
    </div>
  );
}

function AppShell() {
  const { listings, t } = useApp();
  const [route, setRoute] = useState(parseLocation);

  useEffect(() => {
    const onHash = () => setRoute(parseLocation());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = useCallback((target: string) => {
    const normalized = target.startsWith('/') ? target : `/${target}`;
    window.location.hash = `#${normalized}`;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const openListing = useCallback(
    (item: Listing) => {
      navigate(`/detail/${item.kind}/${item.id}`);
    },
    [navigate]
  );

  const [p0, p1, p2] = route.parts;

  let content: React.ReactNode = <HomePage onNavigate={navigate} onOpenListing={openListing} />;

  if (p0 && UNIVERSES.includes(p0 as UniverseKey)) {
    content = (
      <CatalogPage
        universe={p0 as UniverseKey}
        initialQuery={route.params.get('q') || ''}
        initialCity={route.params.get('ville') || ''}
        onOpenListing={openListing}
      />
    );
  } else if (p0 === 'recherche') {
    content = (
      <CatalogPage
        initialQuery={route.params.get('q') || ''}
        initialCity={route.params.get('ville') || ''}
        onOpenListing={openListing}
      />
    );
  } else if (p0 === 'detail' && p1 && p2) {
    const found = listings.find((item) => item.kind === p1 && item.id === p2);
    content = found ? (
      <DetailPage item={found} onNavigate={navigate} />
    ) : (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0F4C81]">{t('noResult')}</h1>
        <button
          type="button"
          onClick={() => navigate('/recherche')}
          className="mt-6 rounded-lg bg-[#0F4C81] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
        >
          {t('navDirectory')}
        </button>
      </div>
    );
  } else if (p0 === 'simulateur') {
    content = <EstimatorPage onNavigate={navigate} />;
  } else if (p0 === 'devis') {
    content = <QuotePage onNavigate={navigate} />;
  } else if (p0 === 'connexion') {
    content = <AuthPage mode="login" onNavigate={navigate} />;
  } else if (p0 === 'inscription') {
    content = <AuthPage mode="register" onNavigate={navigate} />;
  } else if (p0 === 'dashboard' || p0 === 'admin') {
    content = <DashboardPage onNavigate={navigate} onOpenListing={openListing} />;
  } else if (p0 === 'apropos') {
    content = <AboutPage onNavigate={navigate} />;
  } else if (p0 === 'aide') {
    content = <HelpPage onNavigate={navigate} />;
  } else if (p0 === 'cgu') {
    content = <TermsPage />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#12202E]">
      <Navbar currentPath={route.path} onNavigate={navigate} />
      <main className="flex-1">{content}</main>
      <Footer onNavigate={navigate} />
      <CompareBar onOpenListing={openListing} />
      <ToastHost />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
