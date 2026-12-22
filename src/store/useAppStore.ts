import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, ApiError, getToken, setToken } from '../api';
import { INITIAL_LISTINGS, INITIAL_REVIEWS } from '../data/catalog';
import { IMAGES } from '../data/images';
import { I18N, LANGUAGES, TranslationKey } from '../data/i18n';
import {
  ContactMessageItem,
  LangCode,
  Listing,
  ListingKind,
  QuotePrefill,
  QuoteRequest,
  ReportItem,
  ReviewItem,
  SiteImageSlot,
  ToastMessage,
  User,
} from '../types';

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`ia_${key}`);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(`ia_${key}`, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

interface AppContextValue {
  lang: LangCode;
  setLang: (code: LangCode) => void;
  t: (key: TranslationKey) => string;
  faqs: Array<{ q: string; a: string; cat?: string }>;
  rmReasons: string[];
  session: User | null;
  login: (email: string, pass: string) => Promise<{ ok: boolean; error?: string }>;
  register: (user: Omit<User, 'verified' | 'suspended' | 'createdAt'>) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  allUsers: User[];
  isUserSuspended: (user: User) => boolean;
  toggleUserSuspended: (email: string) => void;
  listings: Listing[];
  customListings: Listing[];
  addCustomListing: (listing: Omit<Listing, 'id' | 'verified' | 'rating' | 'reviewCount' | 'isCustom'>) => Promise<Listing | null>;
  deleteCustomListing: (id: string) => void;
  /** Remplace les photos d'une annonce (URL déjà envoyées au serveur). */
  updateListingPhotos: (item: Listing, images: string[]) => Promise<boolean>;
  /** Images modifiables du site (accueil, À propos) ; l'image par défaut est utilisée si absente. */
  siteImages: Partial<Record<SiteImageSlot, string>>;
  setSiteImage: (slot: SiteImageSlot, url: string | null) => Promise<boolean>;
  isListingVerified: (item: Listing) => boolean;
  toggleListingVerified: (id: string) => void;
  favorites: string[];
  isFavorite: (item: Listing) => boolean;
  toggleFavorite: (item: Listing) => void;
  compareKeys: string[];
  isCompared: (item: Listing) => boolean;
  toggleCompare: (item: Listing) => void;
  clearCompare: () => void;
  compareOpen: boolean;
  setCompareOpen: (open: boolean) => void;
  quotes: QuoteRequest[];
  addQuote: (q: Omit<QuoteRequest, 'id' | 'status' | 'date'>) => Promise<QuoteRequest | null>;
  toggleQuoteStatus: (id: string) => void;
  deleteQuote: (id: string) => void;
  quotePrefill: QuotePrefill | null;
  setQuotePrefill: (prefill: QuotePrefill | null) => void;
  messages: ContactMessageItem[];
  toggleMessageRead: (id: string) => void;
  deleteMessage: (id: string) => void;
  reports: ReportItem[];
  addReport: (r: Omit<ReportItem, 'id' | 'status' | 'date'>) => void;
  resolveReport: (id: string) => void;
  reviews: ReviewItem[];
  addReview: (r: Omit<ReviewItem, 'id' | 'date'>) => void;
  toast: ToastMessage | null;
  showToast: (text: string, type?: ToastMessage['type']) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const IMAGE_BY_KIND: Record<ListingKind, string> = {
  pro: IMAGES.construction,
  mat: IMAGES.materials,
  equip: IMAGES.equipment,
  logi: IMAGES.logistics,
  immo: IMAGES.realEstate,
};

// Les images par défaut sont des fichiers du front (leur URL change à chaque build) : on ne les stocke pas côté serveur.
// Sauf si l'annonce a ses propres photos (hébergées par le serveur) : la première sert de couverture.
const withImage = (item: Listing): Listing => ({
  ...item,
  image: item.images?.[0] ?? IMAGE_BY_KIND[item.kind] ?? item.image,
});

type ApiUser = Omit<User, 'pass'>;
const toUser = (u: ApiUser): User => ({ ...u, pass: '' });

export const listingKey = (item: Pick<Listing, 'kind' | 'id'>) => `${item.kind}:${item.id}`;

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LangCode>(() => {
    const saved = readStorage<LangCode>('lang', 'fr');
    return LANGUAGES.some((l) => l.code === saved) ? saved : 'fr';
  });
  const [session, setSession] = useState<User | null>(() =>
    getToken() ? readStorage<User | null>('session', null) : null
  );
  const [users, setUsers] = useState<User[]>([]);
  const [apiListings, setApiListings] = useState<Listing[]>([]);
  const [verifications, setVerifications] = useState<Record<string, boolean>>({});
  const [favorites, setFavorites] = useState<string[]>(() => readStorage<string[]>('favs', []));
  const [compareKeys, setCompareKeys] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [quotes, setQuotes] = useState<QuoteRequest[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [messages, setMessages] = useState<ContactMessageItem[]>([]);
  const [apiReviews, setApiReviews] = useState<ReviewItem[]>([]);
  const [quotePrefill, setQuotePrefill] = useState<QuotePrefill | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [siteImages, setSiteImages] = useState<Partial<Record<SiteImageSlot, string>>>({});

  const showToast = useCallback((text: string, type: ToastMessage['type'] = 'ok') => {
    setToast({ id: Date.now(), text, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const setLang = useCallback((code: LangCode) => {
    setLangState(code);
    writeStorage('lang', code);
  }, []);

  useEffect(() => {
    const meta = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];
    document.documentElement.lang = lang;
    document.documentElement.dir = meta.dir;
    document.title = I18N[lang].title;
  }, [lang]);

  const t = useCallback(
    (key: TranslationKey): string => {
      const val = (I18N[lang] as Record<string, unknown>)[key] ?? (I18N.fr as Record<string, unknown>)[key];
      return typeof val === 'string' ? val : String(val ?? '');
    },
    [lang]
  );

  const faqs = useMemo(() => {
    const val = I18N[lang].faqs as unknown as Array<{ q: string; a: string; cat?: string }>;
    return val && val.length ? val : [...I18N.fr.faqs];
  }, [lang]);

  const rmReasons = useMemo(() => {
    const val = I18N[lang].rmReasons as unknown as string[];
    return val && val.length ? val : [...I18N.fr.rmReasons];
  }, [lang]);

  const reviews = useMemo(() => [...apiReviews, ...INITIAL_REVIEWS], [apiReviews]);
  const allUsers = users;
  const customListings = apiListings;

  const failure = useCallback(
    (err: unknown) => {
      showToast(err instanceof Error ? err.message : 'Erreur inconnue.', 'err');
    },
    [showToast]
  );

  /** Données réservées aux comptes connectés (devis, favoris, et pour l'admin : utilisateurs + signalements). */
  const loadPrivate = useCallback(async (user: User) => {
    const [q, favs] = await Promise.all([api<QuoteRequest[]>('/quotes'), api<string[]>('/favorites')]);
    setQuotes(q);
    setFavorites(favs);
    if (user.role === 'admin') {
      const [u, r, m] = await Promise.all([
        api<ApiUser[]>('/users'),
        api<ReportItem[]>('/reports'),
        api<ContactMessageItem[]>('/messages'),
      ]);
      setUsers(u.map(toUser));
      setReports(r);
      setMessages(m);
    }
  }, []);

  /** Chargement initial : annonces, avis et vérifications viennent du serveur. */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [l, r, v, settings] = await Promise.all([
          api<Listing[]>('/listings'),
          api<ReviewItem[]>('/reviews'),
          api<Record<string, boolean>>('/verifications'),
          // Non bloquant : sans réglages, le site garde ses images par défaut.
          api<{ images: Partial<Record<SiteImageSlot, string>> }>('/settings').catch(() => ({ images: {} })),
        ]);
        if (cancelled) return;
        setSiteImages(settings.images || {});
        setApiListings(l.map(withImage));
        setApiReviews(r);
        setVerifications(v);
        if (getToken()) {
          const me = toUser(await api<ApiUser>('/auth/me'));
          if (cancelled) return;
          setSession(me);
          writeStorage('session', { ...me, pass: undefined });
          await loadPrivate(me);
        }
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          setToken(null);
          setSession(null);
        } else {
          failure(err);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [failure, loadPrivate]);

  const isUserSuspended = useCallback((user: User) => Boolean(user.suspended), []);

  const toggleUserSuspended = useCallback(
    async (email: string) => {
      try {
        const updated = toUser(await api<ApiUser>(`/users/${encodeURIComponent(email)}/suspend`, { method: 'PATCH' }));
        setUsers((prev) => prev.map((u) => (u.email === email ? updated : u)));
        showToast(t('stDone'));
      } catch (err) {
        failure(err);
      }
    },
    [failure, showToast, t]
  );

  const startSession = useCallback(
    async (res: { token: string; user: ApiUser }) => {
      setToken(res.token);
      const user = toUser(res.user);
      setSession(user);
      writeStorage('session', { ...user, pass: undefined });
      try {
        await loadPrivate(user);
      } catch (err) {
        failure(err);
      }
    },
    [failure, loadPrivate]
  );

  const login = useCallback(
    async (email: string, pass: string) => {
      try {
        const res = await api<{ token: string; user: ApiUser }>('/auth/login', {
          method: 'POST',
          body: { email, password: pass },
        });
        await startSession(res);
        showToast(t('okLogin'));
        return { ok: true };
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) return { ok: false, error: t('errLogin') };
        if (err instanceof ApiError && err.status === 403) return { ok: false, error: t('errSusp') };
        return { ok: false, error: err instanceof Error ? err.message : t('errLogin') };
      }
    },
    [showToast, startSession, t]
  );

  const register = useCallback(
    async (payload: Omit<User, 'verified' | 'suspended' | 'createdAt'>) => {
      try {
        const res = await api<{ token: string; user: ApiUser }>('/auth/register', {
          method: 'POST',
          body: {
            email: payload.email,
            password: payload.pass,
            name: payload.name,
            role: payload.role,
            city: payload.city,
            phone: payload.phone,
          },
        });
        await startSession(res);
        showToast(t('okReg'));
        return { ok: true };
      } catch (err) {
        if (err instanceof ApiError && err.status === 409) return { ok: false, error: t('errEmail') };
        return { ok: false, error: err instanceof Error ? err.message : t('errEmail') };
      }
    },
    [showToast, startSession, t]
  );

  const logout = useCallback(() => {
    // Ferme aussi la session côté serveur (sans bloquer si l'API est injoignable).
    if (getToken()) api('/auth/logout', { method: 'POST' }).catch(() => undefined);
    setToken(null);
    setSession(null);
    writeStorage('session', null);
    setQuotes([]);
    setReports([]);
    setMessages([]);
    setUsers([]);
    setFavorites(readStorage<string[]>('favs', []));
    showToast(t('logout'), 'info');
  }, [showToast, t]);

  const listings = useMemo(() => {
    const combined = [...apiListings, ...INITIAL_LISTINGS];
    return combined.map((item) => {
      const key = listingKey(item);
      const itemReviews = reviews.filter((r) => r.listingKey === key);
      if (!itemReviews.length) return item;
      const baseSum = item.rating * item.reviewCount;
      const extraSum = itemReviews.reduce((acc, r) => acc + r.rating, 0);
      const totalCount = item.reviewCount + itemReviews.length;
      return {
        ...item,
        rating: Number(((baseSum + extraSum) / totalCount).toFixed(1)),
        reviewCount: totalCount,
      };
    });
  }, [apiListings, reviews]);

  const addCustomListing = useCallback(
    async (payload: Omit<Listing, 'id' | 'verified' | 'rating' | 'reviewCount' | 'isCustom'>) => {
      try {
        const created = withImage(await api<Listing>('/listings', { method: 'POST', body: payload }));
        setApiListings((prev) => [created, ...prev]);
        showToast(t('pubSuccess'));
        return created;
      } catch (err) {
        failure(err);
        return null;
      }
    },
    [failure, showToast, t]
  );

  const deleteCustomListing = useCallback(
    async (id: string) => {
      try {
        await api(`/listings/${encodeURIComponent(id)}`, { method: 'DELETE' });
        setApiListings((prev) => prev.filter((item) => item.id !== id));
        showToast(t('del'));
      } catch (err) {
        failure(err);
      }
    },
    [failure, showToast, t]
  );

  const updateListingPhotos = useCallback(
    async (item: Listing, images: string[]) => {
      try {
        const updated = withImage(
          await api<Listing>(`/listings/${encodeURIComponent(item.id)}`, {
            method: 'PUT',
            body: {
              kind: item.kind,
              title: item.title,
              category: item.category,
              city: item.city,
              district: item.district,
              price: item.price,
              priceLabel: item.priceLabel,
              unit: item.unit,
              description: item.description,
              phone: item.phone,
              whatsapp: item.whatsapp,
              image: item.image.startsWith('/uploads/') ? item.image : '',
              images,
              tags: item.tags,
              experience: item.experience,
              surface: item.surface,
              capacity: item.capacity,
              vehicles: item.vehicles,
              legalStatus: item.legalStatus,
              zones: item.zones,
              available: item.available,
            },
          })
        );
        setApiListings((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
        showToast(t('dashPhotosSaved'));
        return true;
      } catch (err) {
        failure(err);
        return false;
      }
    },
    [failure, showToast, t]
  );

  const setSiteImage = useCallback(
    async (slot: SiteImageSlot, url: string | null) => {
      try {
        const res = await api<{ images: Partial<Record<SiteImageSlot, string>> }>('/settings/images', {
          method: 'PUT',
          body: { slot, url },
        });
        setSiteImages(res.images || {});
        showToast(t('dashPhotosSaved'));
        return true;
      } catch (err) {
        failure(err);
        return false;
      }
    },
    [failure, showToast, t]
  );

  const isListingVerified = useCallback(
    (item: Listing) => (verifications[item.id] !== undefined ? verifications[item.id] : item.verified),
    [verifications]
  );

  const toggleListingVerified = useCallback(
    async (id: string) => {
      try {
        const res = await api<{ id: string; verified: boolean }>(`/listings/${encodeURIComponent(id)}/verify`, {
          method: 'PATCH',
        });
        setVerifications((prev) => ({ ...prev, [res.id]: res.verified }));
        showToast(t('stDone'));
      } catch (err) {
        failure(err);
      }
    },
    [failure, showToast, t]
  );

  const isFavorite = useCallback((item: Listing) => favorites.includes(listingKey(item)), [favorites]);

  const toggleFavorite = useCallback(
    async (item: Listing) => {
      const key = listingKey(item);
      const wasFav = favorites.includes(key);
      if (session) {
        try {
          const next = await api<string[]>(`/favorites/${encodeURIComponent(key)}`, { method: 'POST' });
          setFavorites(next);
        } catch (err) {
          failure(err);
          return;
        }
      } else {
        const next = wasFav ? favorites.filter((k) => k !== key) : [...favorites, key];
        setFavorites(next);
        writeStorage('favs', next);
      }
      showToast(wasFav ? t('favRem') : t('favAdd'));
    },
    [failure, favorites, session, showToast, t]
  );

  const isCompared = useCallback((item: Listing) => compareKeys.includes(listingKey(item)), [compareKeys]);

  const toggleCompare = useCallback(
    (item: Listing) => {
      const key = listingKey(item);
      setCompareKeys((prev) => {
        if (prev.includes(key)) {
          return prev.filter((k) => k !== key);
        }
        if (prev.length >= 3) {
          showToast('Maximum 3 fiches comparables à la fois.', 'info');
          return prev;
        }
        return [...prev, key];
      });
    },
    [showToast]
  );

  const clearCompare = useCallback(() => setCompareKeys([]), []);

  const addQuote = useCallback(
    async (payload: Omit<QuoteRequest, 'id' | 'status' | 'date'>) => {
      try {
        const created = await api<QuoteRequest>('/quotes', { method: 'POST', body: payload });
        setQuotes((prev) => [created, ...prev]);
        showToast(t('devisSuccessTitle'));
        return created;
      } catch (err) {
        failure(err);
        return null;
      }
    },
    [failure, showToast, t]
  );

  const toggleQuoteStatus = useCallback(
    async (id: string) => {
      try {
        const updated = await api<QuoteRequest>(`/quotes/${encodeURIComponent(id)}/toggle`, { method: 'PATCH' });
        setQuotes((prev) => prev.map((q) => (q.id === id ? updated : q)));
        showToast(t('stDone'));
      } catch (err) {
        failure(err);
      }
    },
    [failure, showToast, t]
  );

  const deleteQuote = useCallback(
    async (id: string) => {
      try {
        await api(`/quotes/${encodeURIComponent(id)}`, { method: 'DELETE' });
        setQuotes((prev) => prev.filter((q) => q.id !== id));
        showToast(t('del'));
      } catch (err) {
        failure(err);
      }
    },
    [failure, showToast, t]
  );

  const addReport = useCallback(
    async (payload: Omit<ReportItem, 'id' | 'status' | 'date'>) => {
      try {
        const item = await api<ReportItem>('/reports', { method: 'POST', body: payload });
        setReports((prev) => (session?.role === 'admin' ? [item, ...prev] : prev));
        showToast(t('reportSent'));
      } catch (err) {
        failure(err);
      }
    },
    [failure, session, showToast, t]
  );

  const resolveReport = useCallback(
    async (id: string) => {
      try {
        const updated = await api<ReportItem>(`/reports/${encodeURIComponent(id)}/resolve`, { method: 'PATCH' });
        setReports((prev) => prev.map((r) => (r.id === id ? updated : r)));
        showToast(t('resolved'));
      } catch (err) {
        failure(err);
      }
    },
    [failure, showToast, t]
  );

  const toggleMessageRead = useCallback(
    async (id: string) => {
      try {
        const updated = await api<ContactMessageItem>(`/messages/${encodeURIComponent(id)}/read`, { method: 'PATCH' });
        setMessages((prev) => prev.map((m) => (m.id === id ? updated : m)));
      } catch (err) {
        failure(err);
      }
    },
    [failure]
  );

  const deleteMessage = useCallback(
    async (id: string) => {
      try {
        await api(`/messages/${encodeURIComponent(id)}`, { method: 'DELETE' });
        setMessages((prev) => prev.filter((m) => m.id !== id));
      } catch (err) {
        failure(err);
      }
    },
    [failure]
  );

  const addReview = useCallback(
    async (payload: Omit<ReviewItem, 'id' | 'date'>) => {
      try {
        const item = await api<ReviewItem>('/reviews', { method: 'POST', body: payload });
        setApiReviews((prev) => [item, ...prev]);
        showToast(t('reviewAdded'));
      } catch (err) {
        failure(err);
      }
    },
    [failure, showToast, t]
  );

  const value: AppContextValue = {
    lang,
    setLang,
    t,
    faqs,
    rmReasons,
    session,
    login,
    register,
    logout,
    allUsers,
    isUserSuspended,
    toggleUserSuspended,
    listings,
    customListings,
    addCustomListing,
    deleteCustomListing,
    updateListingPhotos,
    siteImages,
    setSiteImage,
    isListingVerified,
    toggleListingVerified,
    favorites,
    isFavorite,
    toggleFavorite,
    compareKeys,
    isCompared,
    toggleCompare,
    clearCompare,
    compareOpen,
    setCompareOpen,
    quotes,
    addQuote,
    toggleQuoteStatus,
    deleteQuote,
    quotePrefill,
    setQuotePrefill,
    reports,
    messages,
    toggleMessageRead,
    deleteMessage,
    addReport,
    resolveReport,
    reviews,
    addReview,
    toast,
    showToast,
  };

  return React.createElement(AppContext.Provider, { value }, children);
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
