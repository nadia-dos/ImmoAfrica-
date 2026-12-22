import { Scale, X } from 'lucide-react';
import { listingKey, useApp } from '../store/useAppStore';
import { Listing } from '../types';

interface CompareModalProps {
  onOpenListing: (item: Listing) => void;
}

export function CompareBar({ onOpenListing }: CompareModalProps) {
  const { compareKeys, listings, clearCompare, setCompareOpen, compareOpen, toggleCompare, isListingVerified, t } =
    useApp();

  const items = compareKeys
    .map((key) => listings.find((l) => listingKey(l) === key))
    .filter((x): x is Listing => Boolean(x));

  if (items.length === 0) return null;

  return (
    <>
      <div className="fixed inset-x-4 bottom-4 z-40 flex items-center gap-3 rounded-xl bg-[#0B2D4D] px-4 py-3 text-white shadow-xl sm:inset-x-auto sm:bottom-5 sm:end-5">
        <Scale className="h-4 w-4 text-[#E0B040]" />
        <span className="min-w-0 flex-1 truncate text-sm font-medium tabular-nums sm:flex-none">
          {t('compareTitle')} ({items.length}/3)
        </span>
        <button
          type="button"
          onClick={() => setCompareOpen(true)}
          className="rounded-lg bg-[#C9A227] px-3 py-1.5 text-xs font-bold text-[#1B1500] hover:bg-[#D9B132] cursor-pointer whitespace-nowrap"
        >
          {t('compare')}
        </button>
        <button
          type="button"
          onClick={clearCompare}
          aria-label={t('compareClear')}
          className="rounded-md p-1 text-white/70 hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {compareOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#072642]/60 p-4 backdrop-blur-xs"
          onClick={() => setCompareOpen(false)}
        >
          <div
            className="panel-enter max-h-[88dvh] w-full max-w-4xl overflow-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between gap-4 border-b border-[#E4EAF1] pb-4">
              <h2 className="font-display text-xl font-bold text-[#0F4C81]">{t('compareTitle')}</h2>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    clearCompare();
                    setCompareOpen(false);
                  }}
                  className="text-xs font-semibold text-[#526273] hover:text-[#B42318] cursor-pointer"
                >
                  {t('compareClear')}
                </button>
                <button
                  type="button"
                  onClick={() => setCompareOpen(false)}
                  aria-label="Close"
                  className="rounded-lg p-1.5 text-[#526273] hover:bg-[#F6F8FB] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-start text-sm">
                <thead>
                  <tr className="border-b border-[#E4EAF1]">
                    <th className="w-36 pb-4 pe-4 text-start text-xs font-semibold text-[#526273]">Critère</th>
                    {items.map((item) => (
                      <th key={listingKey(item)} className="pb-4 px-3 text-start align-top">
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-display text-base font-bold text-[#12202E]">
                            {item.title}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleCompare(item)}
                            className="text-[#768696] hover:text-[#B42318] cursor-pointer"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3F8]">
                  <tr>
                    <td className="py-3.5 pe-4 text-xs font-semibold text-[#526273]">Catégorie</td>
                    {items.map((item) => (
                      <td key={listingKey(item)} className="py-3.5 px-3 text-[#12202E]">
                        {item.category}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3.5 pe-4 text-xs font-semibold text-[#526273]">Tarif</td>
                    {items.map((item) => (
                      <td key={listingKey(item)} className="py-3.5 px-3 font-mono font-semibold text-[#0F4C81] tabular-nums">
                        {item.priceLabel}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3.5 pe-4 text-xs font-semibold text-[#526273]">{t('city')}</td>
                    {items.map((item) => (
                      <td key={listingKey(item)} className="py-3.5 px-3 text-[#12202E]">
                        {item.district ? `${item.district}, ${item.city}` : item.city}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3.5 pe-4 text-xs font-semibold text-[#526273]">Statut</td>
                    {items.map((item) => (
                      <td key={listingKey(item)} className="py-3.5 px-3">
                        <span className={isListingVerified(item) ? 'font-semibold text-[#157347]' : 'text-[#526273]'}>
                          {isListingVerified(item) ? t('verified') : 'Standard'}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3.5 pe-4 text-xs font-semibold text-[#526273]">Note</td>
                    {items.map((item) => (
                      <td key={listingKey(item)} className="py-3.5 px-3 tabular-nums text-[#12202E]">
                        {item.rating.toFixed(1)} / 5 ({item.reviewCount})
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3.5 pe-4 text-xs font-semibold text-[#526273]">Contact</td>
                    {items.map((item) => (
                      <td key={listingKey(item)} className="py-3.5 px-3 text-[#12202E]">
                        {item.provider}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="pt-4 pe-4" />
                    {items.map((item) => (
                      <td key={listingKey(item)} className="pt-4 px-3">
                        <button
                          type="button"
                          onClick={() => {
                            setCompareOpen(false);
                            onOpenListing(item);
                          }}
                          className="w-full rounded-lg bg-[#0F4C81] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0A375F] cursor-pointer"
                        >
                          {t('compareOpen')}
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
