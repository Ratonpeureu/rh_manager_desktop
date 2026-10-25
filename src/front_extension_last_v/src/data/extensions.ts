import type {
  Extension,
  ExtensionKey,
  FamilyKey,
  Feature,
  LogoConcept,
  PaletteEntry,
  DocGuide,
  Typography } from
'../types/extension';
import { api, API_BASE } from '../lib/api';
import { toMediaItems } from './media';

/**
 * Aucune donnée produit en dur : rh_manager est l'unique source de vérité.
 * Le tableau `extensions` est exporté vide puis rempli EN PLACE après appel à
 * `loadExtensions()`, pour que tous les imports restent valides.
 */

/** Clés reconnues , dans l'ordre d'affichage du catalogue. */
export const EXTENSION_KEYS: ExtensionKey[] = ['collabo', 'koodo', 'interfacio', 'fleetcar'];

/** Slug de route par défaut si content.yaml n'en fournit pas. */
const slugByKey: Record<ExtensionKey, string> = {
  collabo: 'collabo',
  koodo: 'koodo',
  interfacio: 'interfacio',
  fleetcar: 'fleetcar'
};

export function extensionLogoUrl(extensionKey: ExtensionKey): string {
  return `${API_BASE}/api/extensions/${extensionKey}/logo`;
}

export function extensionLottieUrl(extensionKey: ExtensionKey): string {
  return `${API_BASE}/api/extensions/${extensionKey}/lottie`;
}

// ── Tableau exporté : rempli en place ───────────────────────────────────────

export const extensions: Extension[] = [];

// ── Abonnement (re-render après hydratation) ────────────────────────────────

type Listener = () => void;
const listeners = new Set<Listener>();

export function subscribeExtensions(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notify() {
  listeners.forEach((listener) => listener());
}

// ── Normalisation de la réponse backend ─────────────────────────────────────

/** Le YAML peut être en snake_case ; on lit les deux orthographes, rien d'autre. */
function pick<T>(source: Record<string, any>, ...keys: string[]): T | undefined {
  for (const key of keys) {
    if (source[key] !== undefined && source[key] !== null) return source[key] as T;
  }
  return undefined;
}

function asString(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return undefined;
}

function normalizePalette(value: unknown): PaletteEntry[] {
  if (!Array.isArray(value)) return [];
  return value.
  filter((entry) => entry && typeof entry === 'object').
  map((entry: Record<string, any>) => ({
    name: asString(pick(entry, 'name')) ?? '',
    hex: asString(pick(entry, 'hex')) ?? '',
    role: asString(pick(entry, 'role')),
    usage: asString(pick(entry, 'usage'))
  })).
  filter((entry) => entry.hex !== '');
}

function normalizeFeatures(value: unknown): Feature[] {
  if (!Array.isArray(value)) return [];
  return value.
  filter((entry) => entry && typeof entry === 'object').
  map((entry: Record<string, any>) => ({
    title: asString(pick(entry, 'title')) ?? '',
    description: asString(pick(entry, 'description', 'text')) ?? ''
  })).
  filter((feature) => feature.title !== '');
}

function normalizeTypography(value: unknown): Typography {
  if (!value || typeof value !== 'object') return {};
  const source = value as Record<string, any>;
  return {
    display: asString(pick(source, 'display')),
    sans: asString(pick(source, 'sans')),
    mono: asString(pick(source, 'mono')),
    note: asString(pick(source, 'note'))
  };
}

function normalizeLogo(value: unknown): LogoConcept {
  if (!value || typeof value !== 'object') return {};
  const source = value as Record<string, any>;
  const colors = pick<unknown>(source, 'colors');
  return {
    concept: asString(pick(source, 'concept')),
    colors: Array.isArray(colors) ? colors.map((color) => String(color)) : undefined,
    direction: asString(pick(source, 'direction')),
    rationale: asString(pick(source, 'rationale')),
    primaryLabel: asString(pick(source, 'primaryLabel', 'primary_label')),
    primaryPrompt: asString(pick(source, 'primaryPrompt', 'primary_prompt')),
    altLabel: asString(pick(source, 'altLabel', 'alt_label')),
    altPrompt: asString(pick(source, 'altPrompt', 'alt_prompt'))
  };
}

function normalizeGuide(value: unknown): DocGuide | null {
  if (!value || typeof value !== 'object') return null;
  const source = value as Record<string, any>;
  const sections = Array.isArray(source.sections) ? source.sections : [];
  const faq = Array.isArray(source.faq) ? source.faq : [];
  return {
    intro: asString(pick(source, 'intro')) ?? '',
    readingTime: asString(pick(source, 'readingTime', 'reading_time')) ?? '',
    sections: sections.
    filter((section: any) => section && typeof section === 'object').
    map((section: Record<string, any>, position: number) => ({
      id: asString(pick(section, 'id')) ?? `section-${position + 1}`,
      index: Number(pick(section, 'index') ?? position + 1),
      title: asString(pick(section, 'title')) ?? '',
      body: asString(pick(section, 'body')) ?? ''
    })),
    faq: faq.
    filter((item: any) => item && typeof item === 'object').
    map((item: Record<string, any>) => ({
      question: asString(pick(item, 'question', 'q')) ?? '',
      answer: asString(pick(item, 'answer', 'a')) ?? ''
    }))
  };
}

function buildExtension(
extensionKey: ExtensionKey,
descriptor: Record<string, any>,
guide: DocGuide | null)
: Extension {
  return {
    key: extensionKey,
    slug: asString(pick(descriptor, 'slug')) ?? slugByKey[extensionKey],
    name: asString(pick(descriptor, 'name')) ?? '',
    formerName: asString(pick(descriptor, 'formerName', 'former_name')),
    tagline: asString(pick(descriptor, 'tagline')) ?? '',
    category: asString(pick(descriptor, 'category')) ?? '',
    positioning: asString(pick(descriptor, 'positioning')),
    audience: asString(pick(descriptor, 'audience')),
    emotion: asString(pick(descriptor, 'emotion')),
    personality: asString(pick(descriptor, 'personality')),
    family: pick<FamilyKey>(descriptor, 'family'),
    logoSrc: extensionLogoUrl(extensionKey),
    lottieSrc: extensionLottieUrl(extensionKey),
    signature: asString(pick(descriptor, 'signature')) ?? '',
    signatureName: asString(pick(descriptor, 'signatureName', 'signature_name')),
    signatureSoft: asString(pick(descriptor, 'signatureSoft', 'signature_soft')) ?? '',
    onSignature: asString(pick(descriptor, 'onSignature', 'on_signature')) ?? '#ffffff',
    palette: normalizePalette(pick(descriptor, 'palette')),
    paletteReading: asString(pick(descriptor, 'paletteReading', 'palette_reading')),
    typography: normalizeTypography(pick(descriptor, 'typography')),
    logo: normalizeLogo(pick(descriptor, 'logo')),
    logoShape: asString(pick(descriptor, 'logoShape', 'logo_shape')),
    shortDescription: asString(pick(descriptor, 'shortDescription', 'short_description')) ?? '',
    longDescription: asString(pick(descriptor, 'longDescription', 'long_description')) ?? '',
    keywords: Array.isArray(descriptor.keywords) ? descriptor.keywords.map(String) : [],
    features: normalizeFeatures(pick(descriptor, 'features')),
    version: asString(pick(descriptor, 'version')),
    publisher: asString(pick(descriptor, 'publisher')),
    installs: asString(pick(descriptor, 'installs')),
    rating: asString(pick(descriptor, 'rating')),
    reviews: asString(pick(descriptor, 'reviews')),
    updated: asString(pick(descriptor, 'updated')),
    guide,
    media: toMediaItems(extensionKey, Array.isArray(descriptor.media) ? descriptor.media : [])
  };
}

// ── Chargement + cache ──────────────────────────────────────────────────────

const _cache = new Map<ExtensionKey, Promise<Extension>>();

async function fetchOne(extensionKey: ExtensionKey): Promise<Extension> {
  const [contentResult, guideResult] = await Promise.allSettled([
  api(`/api/extensions/${extensionKey}/content`, { rawJson: true }),
  api(`/api/extensions/${extensionKey}/guide`, { rawJson: true })]
  );
  if (contentResult.status === 'rejected') {
    console.error(`[extensions] GET /api/extensions/${extensionKey}/content a échoué`, contentResult.reason);
    throw contentResult.reason;
  };
  const content = contentResult.value;

  const descriptor: Record<string, any> =
  content && !Array.isArray(content) && typeof content === 'object' ? content : {};
  const guide = normalizeGuide(guideResult.status === 'fulfilled' ? guideResult.value : null);

  return buildExtension(extensionKey, descriptor, guide);
}

function upsert(extension: Extension) {
  const index = extensions.findIndex((item) => item.key === extension.key);
  if (index === -1) {
    extensions.push(extension);
  } else {
    extensions[index] = extension;
  }
  // Ordre stable du catalogue, quel que soit l'ordre d'arrivée des réponses.
  extensions.sort(
    (a, b) => EXTENSION_KEYS.indexOf(a.key) - EXTENSION_KEYS.indexOf(b.key)
  );
  notify();
}

export async function loadExtension(extensionKey: ExtensionKey): Promise<Extension> {
  if (!_cache.has(extensionKey)) {
    const promise = fetchOne(extensionKey).
    then((extension) => {
      upsert(extension);
      return extension;
    }).
    catch((error) => {
      _cache.delete(extensionKey);
      throw error;
    });
    _cache.set(extensionKey, promise);
  }
  return _cache.get(extensionKey)!;
}

/** Charge les extensions déclarées  et remplit `extensions`. */
export async function loadExtensions(): Promise<Extension[]> {
  await Promise.allSettled(EXTENSION_KEYS.map((key) => loadExtension(key)));
  return extensions;
}

/** Lecture synchrone du tableau hydraté, par slug de route. */
export function getExtension(slug?: string): Extension | undefined {
  if (!slug) return undefined;
  return extensions.find((extension) => extension.slug === slug);
}

/** Lecture synchrone par clé backend. */
export function getExtensionByKey(extensionKey: ExtensionKey): Extension | undefined {
  return extensions.find((extension) => extension.key === extensionKey);
}

/** Version asynchrone : garantit le chargement avant lecture. */
export async function fetchExtension(slug?: string): Promise<Extension | undefined> {
  if (!slug) return undefined;
  await loadExtensions();
  return getExtension(slug);
}

export function invalidateExtensionsCache() {
  _cache.clear();
  extensions.length = 0;
  notify();
}