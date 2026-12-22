import {
  ArrowLeft,
  Building2,
  Check,
  Flag,
  Heart,
  MessageCircle,
  Phone,
  Scale,
  Star,
  X,
} from 'lucide-react';
import { FormEvent, useState } from 'react';
import { KIND_TO_UNIVERSE } from '../data/catalog';
import { listingKey, useApp } from '../store/useAppStore';
import { Listing } from '../types';

interface DetailPageProps {
  item: Listing;
  onNavigate: (path: string) => void;
}

export function DetailPage({ item, onNavigate }: DetailPageProps) {
  const {
    t,
    rmReasons,
    isFavorite,
    toggleFavorite,
    isCompared,
    toggleCompare,
    isListingVerified,
    setQuotePrefill,
    addReport,
    reviews,
    addReview,
    session,
  } = useApp();

  const [imgFailed, setImgFailed] = useState(false);
  const [photoIdx, setPhotoIdx] = useState(0);
  const gallery = item.images && item.images.length > 0 ? item.images : [item.image];
  const mainSrc = gallery[Math.min(photoIdx, gallery.length - 1)];
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState(rmReasons[0] || '');
  const [reportDetails, setReportDetails] = useState('');

  const [revAuthor, setRevAuthor] = useState(session?.name || '');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');

  const key = listingKey(item);
  const itemReviews = reviews.filter((r) => r.listingKey === key);
  const verified = isListingVerified(item);
  const fav = isFavorite(item);
  const compared = isCompared(item);
  const backUniverse = KIND_TO_UNIVERSE[item.kind];

  const handleQuote = () => {
    setQuotePrefill({
      category: item.category,
      city: item.city,
      referenceListing: item.title,
      message: `Bonjour, je souhaite obtenir un devis concernant : ${item.title} (${item.city}).`,
    });
    onNavigate('/devis');
  };

  const handleReportSubmit = (e: FormEvent) => {
    e.preventDefault();
    addReport({
      target: item.title,
      targetKey: key,
      reason: reportReason || rmReasons[0],
      details: reportDetails.trim(),
    });
    setReportDetails('');
    setReportOpen(false);
  };

  const handleReviewSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!revAuthor.trim() || !revComment.trim()) return;
    addReview({
      listingKey: key,
      author: revAuthor.trim(),
      rating: revRating,
      comment: revComment.trim(),
    });
    setRevComment('');
    setRevRating(5);
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:pb-20">
      <button
        type="button"
        onClick={() => onNavigate(`/${backUniverse}`)}
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-[#526273] hover:text-[#0F4C81] cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
        <span>{t('back')}</span>
      </button>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Main content column */}
        <div className="space-y-8 lg:col-span-8">
          <div className="overflow-hidden rounded-2xl border border-[#E4EAF1] bg-white">
            <div className="relative aspect-[16/9] w-full bg-[#EEF4FA]">
              {!imgFailed ? (
                <img
                  src={mainSrc}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0F4C81] to-[#1D639E] text-white">
                  <Building2 className="h-12 w-12 opacity-80" />
                </div>
              )}
            </div>

            {gallery.length > 1 && (
              <div className="flex gap-2 overflow-x-auto border-t border-[#E4EAF1] p-3">
                {gallery.map((src, i) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => {
                      setPhotoIdx(i);
                      setImgFailed(false);
                    }}
                    aria-label={`${t('galleryOf')} ${i + 1}/${gallery.length}`}
                    aria-current={i === photoIdx}
                    className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 cursor-pointer ${
                      i === photoIdx ? 'border-[#0F4C81]' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            <div className="p-6 sm:p-8">
              <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#526273]">
                <span className="font-semibold text-[#0F4C81]">{item.category}</span>
                <span aria-hidden="true">·</span>
                <span>{item.district ? `${item.district}, ${item.city}` : item.city}</span>
                {verified && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#157347]">{t('verified')}</span>
                  </>
                )}
                {item.date && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{item.date}</span>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-start justify-between gap-4">
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#12202E] sm:text-3xl">
                  {item.title}
                </h1>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleCompare(item)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      compared
                        ? 'border-[#0F4C81] bg-[#EEF4FA] text-[#0F4C81]'
                        : 'border-[#DCE4EE] bg-white text-[#334155] hover:border-[#0F4C81]'
                    }`}
                  >
                    {compared ? <Check className="h-3.5 w-3.5" /> : <Scale className="h-3.5 w-3.5" />}
                    <span>{compared ? t('comparing') : t('compare')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFavorite(item)}
                    aria-label={fav ? t('favRem') : t('favAdd')}
                    className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                      fav
                        ? 'border-[#F1C4C1] bg-[#FDF2F2] text-[#B42318]'
                        : 'border-[#DCE4EE] bg-white text-[#334155] hover:text-[#B42318]'
                    }`}
                  >
                    <Heart className={`h-4 w-4 ${fav ? 'fill-current' : ''}`} />
                  </button>
                </div>
              </div>

              <p className="mt-5 text-[15px] leading-relaxed text-[#334155]">{item.description}</p>

              {item.tags.length > 0 && (
                <div className="mt-6 border-t border-[#EDF2F7] pt-5">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#526273]">
                    {item.tags.map((tag) => (
                      <span key={tag} className="inline-flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5 text-[#0F4C81]" />
                        <span>{tag}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Reviews & Submit Review */}
          <div className="rounded-2xl border border-[#E4EAF1] bg-white p-6 sm:p-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#EDF2F7] pb-4">
              <h2 className="font-display text-xl font-bold text-[#0F4C81]">{t('reviews')}</h2>
              <div className="flex items-center gap-1.5 text-sm tabular-nums">
                <Star className="h-4 w-4 fill-[#C9A227] text-[#C9A227]" />
                <span className="font-bold text-[#12202E]">{item.rating.toFixed(1)}</span>
                <span className="text-[#526273]">({item.reviewCount})</span>
              </div>
            </div>

            {itemReviews.length > 0 ? (
              <div className="divide-y divide-[#EDF2F7]">
                {itemReviews.map((rev) => (
                  <div key={rev.id} className="py-4 first:pt-0">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-[#12202E]">{rev.author}</span>
                      <span className="text-xs text-[#768696] tabular-nums">{rev.date}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-0.5 text-[#C9A227]">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`h-3.5 w-3.5 ${
                            idx < rev.rating ? 'fill-current' : 'text-[#DCE4EE]'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[#526273]">{rev.comment}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#526273]">
                Aucun avis détaillé pour le moment. Soyez le premier à partager votre retour.
              </p>
            )}

            <form onSubmit={handleReviewSubmit} className="mt-8 border-t border-[#EDF2F7] pt-6">
              <h3 className="font-display text-base font-bold text-[#12202E] mb-4">
                {t('leaveReview')}
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                    {t('yourName')}
                  </label>
                  <input
                    required
                    value={revAuthor}
                    onChange={(e) => setRevAuthor(e.target.value)}
                    placeholder="Ex : Kouadio Jean"
                    className="w-full rounded-lg border border-[#DCE4EE] px-3.5 py-2.5 text-sm focus:border-[#0F4C81]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                    {t('yourRating')}
                  </label>
                  <select
                    value={revRating}
                    onChange={(e) => setRevRating(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#DCE4EE] bg-white px-3.5 py-2.5 text-sm cursor-pointer"
                  >
                    <option value={5}>5 / 5 — Excellent</option>
                    <option value={4}>4 / 5 — Très bien</option>
                    <option value={3}>3 / 5 — Correct</option>
                    <option value={2}>2 / 5 — Moyen</option>
                    <option value={1}>1 / 5 — Décevant</option>
                  </select>
                </div>
              </div>
              <div className="mt-4">
                <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                  {t('yourComment')}
                </label>
                <textarea
                  required
                  rows={3}
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  placeholder="Qualité, respect des délais, communication..."
                  className="w-full rounded-lg border border-[#DCE4EE] px-3.5 py-2.5 text-sm focus:border-[#0F4C81]"
                />
              </div>
              <button
                type="submit"
                className="mt-4 rounded-lg bg-[#0F4C81] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0A375F] cursor-pointer"
              >
                {t('publishReview')}
              </button>
            </form>
          </div>
        </div>

        {/* Sticky summary aside */}
        <aside className="lg:col-span-4">
          <div className="sticky top-[92px] rounded-2xl border border-[#E4EAF1] bg-[#F6F8FB] p-6">
            <h2 className="font-display text-base font-bold text-[#0F4C81] mb-4">
              {t('details')}
            </h2>

            <div className="mb-5 font-mono text-xl font-bold text-[#12202E] tabular-nums">
              {item.priceLabel}
            </div>

            <dl className="divide-y divide-[#E4EAF1] text-sm">
              <div className="flex justify-between gap-3 py-2.5">
                <dt className="text-[#526273]">Contact</dt>
                <dd className="text-end font-semibold text-[#12202E]">{item.provider}</dd>
              </div>
              <div className="flex justify-between gap-3 py-2.5">
                <dt className="text-[#526273]">{t('city')}</dt>
                <dd className="text-end font-medium text-[#12202E]">{item.city}</dd>
              </div>
              {item.surface && (
                <div className="flex justify-between gap-3 py-2.5">
                  <dt className="text-[#526273]">Surface</dt>
                  <dd className="text-end font-medium text-[#12202E] tabular-nums">{item.surface}</dd>
                </div>
              )}
              {item.experience && (
                <div className="flex justify-between gap-3 py-2.5">
                  <dt className="text-[#526273]">Expérience</dt>
                  <dd className="text-end font-medium text-[#12202E]">{item.experience}</dd>
                </div>
              )}
              {item.capacity && (
                <div className="flex justify-between gap-3 py-2.5">
                  <dt className="text-[#526273]">Capacité</dt>
                  <dd className="text-end font-medium text-[#12202E]">{item.capacity}</dd>
                </div>
              )}
              {item.vehicles && (
                <div className="flex justify-between gap-3 py-2.5">
                  <dt className="text-[#526273]">Flotte</dt>
                  <dd className="text-end font-medium text-[#12202E]">{item.vehicles}</dd>
                </div>
              )}
              {item.zones && (
                <div className="flex justify-between gap-3 py-2.5">
                  <dt className="text-[#526273]">Zones</dt>
                  <dd className="text-end font-medium text-[#12202E]">{item.zones.join(', ')}</dd>
                </div>
              )}
              {item.legalStatus && (
                <div className="flex flex-col gap-1 py-2.5">
                  <dt className="text-[#526273]">Statut juridique</dt>
                  <dd className="text-xs font-medium text-[#12202E]">{item.legalStatus}</dd>
                </div>
              )}
            </dl>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleQuote}
                className="w-full rounded-lg bg-[#0F4C81] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0A375F] cursor-pointer"
              >
                {t('askQuote')}
              </button>
              <a
                href={`tel:${item.phone}`}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#CBD7E4] bg-white px-4 py-2.5 text-sm font-semibold text-[#12202E] transition-colors hover:border-[#0F4C81]"
              >
                <Phone className="h-4 w-4 text-[#0F4C81]" />
                <span className="tabular-nums">{item.phone}</span>
              </a>
              <a
                href={`https://wa.me/${item.whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#BFE2CE] bg-[#EFFAF3] px-4 py-2.5 text-sm font-semibold text-[#157347] transition-colors hover:bg-[#E1F5E9]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>{t('whatsapp')}</span>
              </a>
            </div>

            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="mt-5 inline-flex w-full items-center justify-center gap-1.5 text-xs font-medium text-[#768696] hover:text-[#B42318] cursor-pointer"
            >
              <Flag className="h-3.5 w-3.5" />
              <span>{t('report')}</span>
            </button>
          </div>
        </aside>
      </div>

      {/* Report Modal */}
      {reportOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#072642]/60 p-4 backdrop-blur-xs"
          onClick={() => setReportOpen(false)}
        >
          <div
            className="panel-enter max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0F4C81]">{t('rmTitle')}</h3>
                <p className="mt-1 text-xs text-[#526273]">{t('rmSub')}</p>
              </div>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="rounded-lg p-1 text-[#768696] hover:bg-[#F6F8FB] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleReportSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                  {t('rmReason')}
                </label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full rounded-lg border border-[#DCE4EE] bg-white px-3 py-2.5 text-sm"
                >
                  {rmReasons.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                  {t('rmDetails')}
                </label>
                <textarea
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  className="w-full rounded-lg border border-[#DCE4EE] px-3 py-2.5 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="rounded-lg border border-[#DCE4EE] px-4 py-2 text-sm font-semibold text-[#334155] cursor-pointer"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#B42318] px-4 py-2 text-sm font-semibold text-white hover:bg-[#912018] cursor-pointer"
                >
                  {t('sendReport')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
