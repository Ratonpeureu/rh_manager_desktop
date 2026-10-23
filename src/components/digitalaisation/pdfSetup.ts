import * as pdfjsLib from 'pdfjs-dist';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

// Configuration du worker pdf.js — une seule fois pour toute l'application.
;(pdfjsLib as any).GlobalWorkerOptions.workerSrc = pdfWorker;

export { pdfjsLib };

/** Charge le PDF d'un document généré (blob binaire) en Uint8Array, avec cache mémoire. */
const pdfBytesCache = new Map<string, Uint8Array>();

export async function chargerPdfBytesDepuisBlob(
cacheKey: string,
fetcher: () => Promise<{blob: Blob;filename: string;}>)
: Promise<Uint8Array> {
  const cached = pdfBytesCache.get(cacheKey);
  if (cached) return cached;
  const { blob } = await fetcher();
  const buf = await blob.arrayBuffer();
  const bytes = new Uint8Array(buf);
  pdfBytesCache.set(cacheKey, bytes);
  return bytes;
}

export function clearPdfCache(cacheKey?: string) {
  if (cacheKey) pdfBytesCache.delete(cacheKey);else
  pdfBytesCache.clear();
}