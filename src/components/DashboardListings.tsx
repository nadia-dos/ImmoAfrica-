import { Camera, ExternalLink, ImageOff, Trash2 } from 'lucide-react';
import { ReactNode, useState } from 'react';
import { uploadPhoto } from '../api';
import { useApp } from '../store/useAppStore';
import { Listing } from '../types';
import { MAX_PHOTOS, resolvePhotos } from '../utils/image';
import { PhotoManager } from './PhotoManager';

interface ListingManageCardProps {
  item: Listing;
  /** Seules les annonces enregistrées sur le serveur ont des photos modifiables. */
  editable: boolean;
  onOpen: (item: Listing) => void;
  onDelete?: (item: Listing) => void;
  /** Contenu supplémentaire (ex. bouton « Vérifier » côté admin). */
  extra?: ReactNode;
}

/** Carte d'une annonce avec sa photo de couverture, et l'éditeur de photos intégré. */
export function ListingManageCard({ item, editable, onOpen, onDelete, extra }: ListingManageCardProps) {
  const { t, updateListingPhotos, showToast } = useApp();
  const [editing, setEditing] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const saved = item.images ?? [];
  const dirty = photos.length !== saved.length || photos.some((p, i) => p !== saved[i]);

  const openEditor = () => {
    setPhotos(saved);
    setEditing(true);
  };

  const save = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const urls = await resolvePhotos(photos, uploadPhoto);
      if (await updateListingPhotos(item, urls)) setEditing(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : t('pubPhotoErr'), 'err');
    } finally {
      setBusy(false);
    }
  };

  const outline =
    'inline-flex items-center gap-1.5 rounded-lg border border-[#CBD7E4] px-3 py-2 text-xs font-semibold text-[#0F4C81] hover:bg-[#F6F8FB] cursor-pointer';

  return (
    <article className="overflow-hidden rounded-2xl border border-[#E4EAF1] bg-white">
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start">
        <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-xl bg-[#F0F4F8] sm:h-28 sm:w-40">
          <img src={item.image} alt="" loading="lazy" className="h-full w-full object-cover" />
          <span className="absolute bottom-2 start-2 inline-flex items-center gap-1 rounded-md bg-black/65 px-2 py-1 text-[11px] font-semibold text-white">
            <Camera className="h-3 w-3" aria-hidden="true" />
            {saved.length}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => onOpen(item)}
            className="text-start font-display text-base font-bold text-[#0F4C81] hover:underline cursor-pointer"
          >
            {item.title}
          </button>
          <p className="mt-0.5 text-xs text-[#526273]">
            {item.category} · {item.city}
          </p>
          <p className="mt-1 font-mono text-xs font-semibold text-[#12202E] tabular-nums">{item.priceLabel}</p>

          {editable && saved.length === 0 && (
            <p className="mt-2 inline-flex items-start gap-1.5 text-xs text-[#9A5B00]">
              <ImageOff className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t('dashNoPhotoHint')}</span>
            </p>
          )}
          {!editable && <p className="mt-2 text-xs text-[#768696]">{t('dashDemoNote')}</p>}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {editable && (
              <button
                type="button"
                onClick={() => (editing ? setEditing(false) : openEditor())}
                className={outline}
                aria-expanded={editing}
              >
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('dashManagePhotos')}</span>
              </button>
            )}
            <button type="button" onClick={() => onOpen(item)} className={outline}>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('dashView')}</span>
            </button>
            {extra}
            {onDelete &&
              (confirming ? (
                <span className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onDelete(item)}
                    className="rounded-lg bg-[#B42318] px-3 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    {t('dashConfirmDelete')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirming(false)}
                    className="rounded-lg px-2 py-2 text-xs font-semibold text-[#526273] cursor-pointer"
                  >
                    {t('dashCancel')}
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirming(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#F3C9C9] px-3 py-2 text-xs font-semibold text-[#B42318] hover:bg-[#FDF2F2] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('del')}</span>
                </button>
              ))}
          </div>
        </div>
      </div>

      {editing && editable && (
        <div className="border-t border-[#E4EAF1] bg-[#F6F8FB] p-4 sm:p-5">
          <p className="mb-3 text-xs leading-relaxed text-[#526273]">
            {t('pubPhotosHint')} ({MAX_PHOTOS} max)
          </p>
          <PhotoManager photos={photos} onChange={setPhotos} disabled={busy} />
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void save()}
              disabled={busy || !dirty}
              className="rounded-lg bg-[#0F4C81] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0A375F] disabled:opacity-50 cursor-pointer"
            >
              {busy ? t('pubUploading') : t('dashSavePhotos')}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setEditing(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-semibold text-[#526273] cursor-pointer"
            >
              {t('dashCancel')}
            </button>
            {dirty && <span className="text-xs text-[#9A5B00]">{t('dashUnsaved')}</span>}
          </div>
        </div>
      )}
    </article>
  );
}
