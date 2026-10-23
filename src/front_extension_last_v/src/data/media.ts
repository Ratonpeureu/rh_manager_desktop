import type { ExtensionKey, MediaItem } from '../types/extension';
import { api, API_BASE } from '../lib/api';

/**
 * Le front ne connaît aucun nom de fichier ni chemin en dur : rh_manager est
 * l'unique source de vérité. Ce module interroge l'API (`/content`), met les
 * résultats en cache mémoire, et remplit EN PLACE les tableaux exportés.
 */

export type { ExtensionKey };

/** Route backend qui décrit l'extension, médias inclus. */
const CONTENT_PATH = (extensionKey: ExtensionKey) => `/api/extensions/${extensionKey}/content`;

interface ExtensionContentEntry {
  kind: MediaItem['kind'];
  subdir: string;
  filename: string;
  title: string;
  caption: string;
  section_id?: string;
  sectionId?: string;
  live?: boolean;
}

/** Le slug utilisé côté front (`fleetcar`) diffère de la clé backend (`fleetcar`). */
export const extensionKeyBySlug: Record<string, ExtensionKey> = {
  collabo: 'collabo',
  koodo: 'koodo',
  interfacio: 'interfacio',
  fleetcar: 'fleetcar'
};

export function mediaFileUrl(extensionKey: ExtensionKey, subdir: string, filename: string): string {
  return `${API_BASE}/api/extensions/${extensionKey}/media/${subdir}/${filename}`;
}

// ── Tableaux exportés : remplis en place après hydratation ───────────────────
export const collaboMedia: MediaItem[] = [];
export const koodoMedia: MediaItem[] = [];
export const interfacioMedia: MediaItem[] = [];
export const fleetCarMedia: MediaItem[] = [];

const mediaByKey: Record<ExtensionKey, MediaItem[]> = {
  collabo: collaboMedia,
  koodo: koodoMedia,
  interfacio: interfacioMedia,
  fleetcar: fleetCarMedia
};

// ── Abonnement (re-render après hydratation) ────────────────────────────────
type Listener = (extensionKey: ExtensionKey) => void;
const listeners = new Set<Listener>();

export function subscribeExtensionMedia(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notify(extensionKey: ExtensionKey) {
  listeners.forEach((listener) => listener(extensionKey));
}

/** Transforme les entrées `media` de content.yaml en médias affichables. */
export function toMediaItems(
extensionKey: ExtensionKey,
entries: ExtensionContentEntry[])
: MediaItem[] {
  return entries.
  filter((entry) => entry && entry.filename && entry.subdir).
  map((entry) => ({
    kind: entry.kind,
    src: mediaFileUrl(extensionKey, entry.subdir, entry.filename),
    title: entry.title ?? '',
    caption: entry.caption ?? '',
    sectionId: entry.sectionId ?? entry.section_id ?? '',
    live: entry.live === true
  }));
}

// ── Cache réseau : un seul appel par extension par session ──────────────────
const _mediaCache = new Map<ExtensionKey, Promise<MediaItem[]>>();

function fillInPlace(extensionKey: ExtensionKey, entries: ExtensionContentEntry[]): MediaItem[] {
  const target = mediaByKey[extensionKey];
  target.length = 0;
  toMediaItems(extensionKey, entries).forEach((item) => target.push(item));
  notify(extensionKey);
  return target;
}

function fetchExtensionMedia(extensionKey: ExtensionKey): Promise<MediaItem[]> {
  if (!_mediaCache.has(extensionKey)) {
    const promise = api(CONTENT_PATH(extensionKey), { rawJson: true }).
    then((data: any) => {
      const entries: ExtensionContentEntry[] = Array.isArray(data?.media) ?
      data.media :
      Array.isArray(data) ?
      data :
      [];
      return fillInPlace(extensionKey, entries);
    }).
    catch((error) => {
      _mediaCache.delete(extensionKey);
      throw error;
    });
    _mediaCache.set(extensionKey, promise);
  }
  return _mediaCache.get(extensionKey)!;
}

/** Tous les médias d'une extension, dans l'ordre défini côté backend. */
export async function getExtensionMedia(extensionKey: ExtensionKey): Promise<MediaItem[]> {
  return fetchExtensionMedia(extensionKey);
}

/** Médias d'une extension filtrés sur une section précise du guide. */
export async function getExtensionMediaForSection(
extensionKey: ExtensionKey,
sectionId: string)
: Promise<MediaItem[]> {
  const all = await getExtensionMedia(extensionKey);
  return all.filter((item) => item.sectionId === sectionId);
}

/** Version slug (`fleetcar`) — pratique depuis les pages/routes. */
export async function getMediaForSlug(slug: string): Promise<MediaItem[]> {
  const key = extensionKeyBySlug[slug];
  if (!key) return [];
  return getExtensionMedia(key);
}

/** Précharge une ou toutes les extensions. */
export async function preloadExtensionMedia(extensionKey?: ExtensionKey): Promise<void> {
  const keys: ExtensionKey[] = extensionKey ?
  [extensionKey] :
  Object.keys(mediaByKey) as ExtensionKey[];
  await Promise.allSettled(keys.map((key) => fetchExtensionMedia(key)));
}

/** Filtre une liste déjà en mémoire sur une section du guide. */
export function mediaForSection(media: MediaItem[], sectionId: string): MediaItem[] {
  return media.filter((item) => item.sectionId === sectionId);
}

/** Vide le cache mémoire des médias. */
export function invalidateExtensionMediaCache(extensionKey?: ExtensionKey) {
  if (extensionKey) {
    _mediaCache.delete(extensionKey);
    mediaByKey[extensionKey].length = 0;
    notify(extensionKey);
  } else {
    _mediaCache.clear();
    (Object.keys(mediaByKey) as ExtensionKey[]).forEach((key) => {
      mediaByKey[key].length = 0;
      notify(key);
    });
  }
}