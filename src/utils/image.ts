/** Réduit une photo dans le navigateur avant l'envoi (≈ 200 Ko au lieu de plusieurs Mo). */
export const MAX_PHOTOS = 6;
const MAX_SIDE = 1280;
const QUALITY = 0.82;

export async function compressImage(file: File): Promise<string> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
    throw new Error('Format non pris en charge (JPEG, PNG ou WebP).');
  }
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Error('Photo illisible.');
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Photo illisible.');
  ctx.fillStyle = '#ffffff'; // fond blanc pour les PNG transparents
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', QUALITY);
}

/** Envoie au serveur les photos neuves (data URL) et garde telles quelles celles déjà hébergées (/uploads/...). */
export async function resolvePhotos(
  photos: string[],
  upload: (dataUrl: string) => Promise<string>
): Promise<string[]> {
  return Promise.all(photos.map((p) => (p.startsWith('data:') ? upload(p) : Promise.resolve(p))));
}
