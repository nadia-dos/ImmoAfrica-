import { Camera, ChevronLeft, ChevronRight, ImagePlus, Star, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { useApp } from '../store/useAppStore';
import { compressImage, MAX_PHOTOS } from '../utils/image';

interface PhotoManagerProps {
  /** Photos affichées : URL du serveur (/uploads/...) ou aperçus locaux (data URL) pas encore envoyés. */
  photos: string[];
  onChange: (next: string[]) => void;
  max?: number;
  disabled?: boolean;
}

/**
 * Ajout / suppression / réorganisation de photos.
 * Sur téléphone, « Prendre une photo » ouvre directement l'appareil photo.
 * La première photo sert de couverture.
 */
export function PhotoManager({ photos, onChange, max = MAX_PHOTOS, disabled = false }: PhotoManagerProps) {
  const { t, showToast } = useApp();
  const [busy, setBusy] = useState(false);
  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const room = max - photos.length;

  const pick = async (files: FileList | null) => {
    if (!files?.length || room <= 0) return;
    setBusy(true);
    const added: string[] = [];
    for (const file of Array.from(files).slice(0, room)) {
      try {
        added.push(await compressImage(file));
      } catch {
        showToast(t('pubPhotoErr'), 'err');
      }
    }
    setBusy(false);
    if (added.length) onChange([...photos, ...added]);
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= photos.length) return;
    const next = [...photos];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  };

  const btn =
    'inline-flex items-center gap-2 rounded-lg border border-[#CBD7E4] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F4C81] transition-colors hover:bg-[#F6F8FB] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer';

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={disabled || busy || room <= 0}
          onClick={() => galleryRef.current?.click()}
          className={btn}
        >
          <ImagePlus className="h-4 w-4" aria-hidden="true" />
          <span>{t('pubAddPhotos')}</span>
        </button>
        <button
          type="button"
          disabled={disabled || busy || room <= 0}
          onClick={() => cameraRef.current?.click()}
          className={btn}
        >
          <Camera className="h-4 w-4" aria-hidden="true" />
          <span>{t('photoCamera')}</span>
        </button>
        <span className="text-xs tabular-nums text-[#526273]">
          {photos.length}/{max}
        </span>
        {busy && <span className="text-xs text-[#526273]">{t('pubUploading')}</span>}
        <input
          ref={galleryRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            void pick(e.target.files);
            e.target.value = '';
          }}
        />
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            void pick(e.target.files);
            e.target.value = '';
          }}
        />
      </div>

      {photos.length === 0 ? (
        <button
          type="button"
          disabled={disabled}
          onClick={() => galleryRef.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#CBD7E4] bg-[#F6F8FB] px-4 py-8 text-center text-sm text-[#526273] hover:bg-[#EEF4FA] cursor-pointer"
        >
          <ImagePlus className="h-7 w-7 text-[#0F4C81]" aria-hidden="true" />
          <span>{t('photoEmpty')}</span>
        </button>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {photos.map((src, i) => (
            <li
              key={src.slice(-48) + i}
              className="overflow-hidden rounded-xl border border-[#DCE4EE] bg-white"
            >
              <div className="relative aspect-[4/3] bg-[#F6F8FB]">
                <img src={src} alt="" className="h-full w-full object-cover" />
                {i === 0 && (
                  <span className="absolute start-2 top-2 inline-flex items-center gap-1 rounded-md bg-[#0F4C81] px-2 py-1 text-[10px] font-bold text-white">
                    <Star className="h-3 w-3" aria-hidden="true" />
                    {t('pubCover')}
                  </span>
                )}
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onChange(photos.filter((_, j) => j !== i))}
                  aria-label={t('pubRemovePhoto')}
                  className="absolute end-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-[#B42318] shadow cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex items-center justify-between gap-1 px-2 py-1.5">
                <button
                  type="button"
                  disabled={disabled || i === 0}
                  onClick={() => move(i, i - 1)}
                  aria-label={t('photoMoveBefore')}
                  className="flex h-8 w-8 items-center justify-center rounded-md text-[#526273] hover:bg-[#F6F8FB] disabled:opacity-30 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
                </button>
                {i > 0 ? (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => move(i, 0)}
                    className="rounded-md px-2 py-1 text-[11px] font-semibold text-[#0F4C81] hover:bg-[#EEF4FA] cursor-pointer"
                  >
                    {t('photoMakeCover')}
                  </button>
                ) : (
                  <span className="text-[11px] text-[#768696]">{t('pubCover')}</span>
                )}
                <button
                  type="button"
                  disabled={disabled || i === photos.length - 1}
                  onClick={() => move(i, i + 1)}
                  aria-label={t('photoMoveAfter')}
                  className="flex h-8 w-8 items-center justify-center rounded-md text-[#526273] hover:bg-[#F6F8FB] disabled:opacity-30 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
