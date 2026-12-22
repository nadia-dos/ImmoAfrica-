import { ArrowRight, Building2, Check, Heart, Scale, Star } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../store/useAppStore';
import { Listing } from '../types';

interface ListingCardProps {
  item: Listing;
  onOpen: (item: Listing) => void;
}

export function ListingCard({ item, onOpen }: ListingCardProps) {
  const { isFavorite, toggleFavorite, isCompared, toggleCompare, isListingVerified, t } = useApp();
  const [imgFailed, setImgFailed] = useState(false);

  const fav = isFavorite(item);
  const compared = isCompared(item);
  const verified = isListingVerified(item);

  return (
    <article
      onClick={() => onOpen(item)}
      className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-xl border border-[#E4EAF1] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C7D6E5] hover:shadow-[0_12px_28px_rgba(15,76,129,0.08)]"
    >
      {/* Clean 4:3 photography with fallback */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EEF4FA]">
        {!imgFailed ? (
          <img
            src={item.image}
            alt={item.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#0F4C81] to-[#1D639E] p-4 text-center text-white">
            <Building2 className="h-8 w-8 opacity-80" />
            <span className="text-xs font-medium opacity-90">{item.category}</span>
          </div>
        )}

        {/* Scrim gradient only at top edge for button legibility */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/35 to-transparent" />

        <div className="absolute end-3 top-3 flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleCompare(item);
            }}
            aria-label={t('compare')}
            title={compared ? t('comparing') : t('compare')}
            className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors cursor-pointer ${
              compared
                ? 'bg-[#0F4C81] text-white'
                : 'bg-white/95 text-[#334155] hover:text-[#0F4C81]'
            }`}
          >
            {compared ? <Check className="h-4 w-4" /> : <Scale className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorite(item);
            }}
            aria-label={fav ? t('favRem') : t('favAdd')}
            className={`flex h-9 w-9 items-center justify-center rounded-full bg-white/95 transition-colors cursor-pointer ${
              fav ? 'text-[#B42318]' : 'text-[#334155] hover:text-[#B42318]'
            }`}
          >
            <Heart className={`h-4 w-4 ${fav ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      {/* Zero-pill card metadata body */}
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#526273]">
          <span className="font-semibold text-[#0F4C81]">{item.category}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">
            {item.district ? `${item.district}, ${item.city}` : item.city}
          </span>
          {verified && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#157347]">{t('verified')}</span>
            </>
          )}
        </div>

        <h3 className="font-display text-base font-bold leading-snug text-[#12202E] line-clamp-1">
          {item.title}
        </h3>

        <p className="mt-1.5 flex-1 text-sm leading-relaxed text-[#526273] line-clamp-2">
          {item.description}
        </p>

        <div className="mt-5 flex items-end justify-between gap-3 border-t border-[#EDF2F7] pt-3.5">
          <div className="min-w-0">
            <div className="font-mono text-sm font-semibold text-[#0F4C81] tabular-nums truncate">
              {item.priceLabel}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#526273] tabular-nums">
              <Star className="h-3.5 w-3.5 fill-[#C9A227] text-[#C9A227]" />
              <span className="font-semibold text-[#12202E]">{item.rating.toFixed(1)}</span>
              <span>({item.reviewCount})</span>
              {item.surface && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{item.surface}</span>
                </>
              )}
            </div>
          </div>

          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F6F8FB] text-[#0F4C81] transition-colors group-hover:bg-[#0F4C81] group-hover:text-white">
            <ArrowRight className="h-4 w-4 rtl:rotate-180" />
          </span>
        </div>
      </div>
    </article>
  );
}
