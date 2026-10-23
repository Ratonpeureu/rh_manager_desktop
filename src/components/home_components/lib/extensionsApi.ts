import type {
  DocGuide,
  Extension,
  ExtensionKey,
  Feature,
  PaletteEntry,
  Typography } from
'../types/extension';
import { EXTENSION_KEYS, extensionsFallback } from '../data/extensionsFallback';
import {
  extensionContentUrl,
  extensionGuideUrl,
  extensionLogoUrl,
  extensionLottieUrl } from
'./extensionsEndpoints';

/**
 * Couche de lecture PUBLIQUE du marketplace.
 *
 * Elle n'appelle que les endpoints ouverts (`/content`, `/guide`, `/logo`,
 * `/lottie`) et n'envoie AUCUN token : la vitrine et les guides restent
 * consultables par un visiteur anonyme. Le statut d'installation
 * (`not_installed` / `connected`) relève du catalogue interne et n'a
 * volontairement pas sa place ici.
 */

/* ── Normalisation (le YAML backend peut être en snake_case) ─────────────── */

function pick<T>(source: Record<string, unknown>, ...keys: string[]): T | undefined {
  for (const key of keys) {
    const value = source[key];
    if (value !== undefined && value !== null) return value as T;
  }
  return undefined;
}

function asString(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return undefined;
}

function normalizePalette(value: unknown): PaletteEntry[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const entries = value.
  filter((entry): entry is Record<string, unknown> => Boolean(entry) && typeof entry === 'object').
  map((entry) => ({
    name: asString(pick(entry, 'name')) ?? '',
    hex: asString(pick(entry, 'hex')) ?? '',
    role: asString(pick(entry, 'role')),
    usage: asString(pick(entry, 'usage'))
  })).
  filter((entry) => entry.hex !== '');
  return entries.length > 0 ? entries : undefined;
}

function normalizeFeatures(value: unknown): Feature[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const features = value.
  filter((entry): entry is Record<string, unknown> => Boolean(entry) && typeof entry === 'object').
  map((entry) => ({
    title: asString(pick(entry, 'title')) ?? '',
    description: asString(pick(entry, 'description', 'text')) ?? ''
  })).
  filter((feature) => feature.title !== '');
  return features.length > 0 ? features : undefined;
}

function normalizeTypography(value: unknown): Typography | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const source = value as Record<string, unknown>;
  return {
    display: asString(pick(source, 'display')),
    sans: asString(pick(source, 'sans')),
    mono: asString(pick(source, 'mono')),
    note: asString(pick(source, 'note'))
  };
}

function normalizeGuide(value: unknown): DocGuide | null {
  if (!value || typeof value !== 'object') return null;
  const source = value as Record<string, unknown>;
  const sections = Array.isArray(source.sections) ? source.sections : [];
  const faq = Array.isArray(source.faq) ? source.faq : [];

  const parsedSections = sections.
  filter((section): section is Record<string, unknown> => Boolean(section) && typeof section === 'object').
  map((section, position) => ({
    id: asString(pick(section, 'id')) ?? `section-${position + 1}`,
    index: Number(pick(section, 'index') ?? position + 1),
    title: asString(pick(section, 'title')) ?? '',
    body: asString(pick(section, 'body')) ?? ''
  }));

  if (parsedSections.length === 0) return null;

  return {
    intro: asString(pick(source, 'intro')) ?? '',
    readingTime: asString(pick(source, 'readingTime', 'reading_time')) ?? '',
    sections: parsedSections,
    faq: faq.
    filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object').
    map((item) => ({
      question: asString(pick(item, 'question', 'q')) ?? '',
      answer: asString(pick(item, 'answer', 'a')) ?? ''
    })).
    filter((item) => item.question !== '')
  };
}

/** Fusion : le backend gagne champ par champ, le repli comble les trous. */
function mergeExtension(
base: Extension,
descriptor: Record<string, unknown>,
guide: DocGuide | null)
: Extension {
  return {
    ...base,
    slug: asString(pick(descriptor, 'slug')) ?? base.slug,
    name: asString(pick(descriptor, 'name')) ?? base.name,
    tagline: asString(pick(descriptor, 'tagline')) ?? base.tagline,
    category: asString(pick(descriptor, 'category')) ?? base.category,
    family: pick(descriptor, 'family') ?? base.family,
    logoSrc: extensionLogoUrl(base.key),
    lottieSrc: extensionLottieUrl(base.key),
    signature: asString(pick(descriptor, 'signature')) ?? base.signature,
    signatureSoft:
    asString(pick(descriptor, 'signatureSoft', 'signature_soft')) ?? base.signatureSoft,
    onSignature: asString(pick(descriptor, 'onSignature', 'on_signature')) ?? base.onSignature,
    palette: normalizePalette(pick(descriptor, 'palette')) ?? base.palette,
    typography: normalizeTypography(pick(descriptor, 'typography')) ?? base.typography,
    shortDescription:
    asString(pick(descriptor, 'shortDescription', 'short_description')) ?? base.shortDescription,
    longDescription:
    asString(pick(descriptor, 'longDescription', 'long_description')) ?? base.longDescription,
    keywords: Array.isArray(descriptor.keywords) ?
    (descriptor.keywords as unknown[]).map(String) :
    base.keywords,
    features: normalizeFeatures(pick(descriptor, 'features')) ?? base.features,
    version: asString(pick(descriptor, 'version')) ?? base.version,
    publisher: asString(pick(descriptor, 'publisher')) ?? base.publisher,
    updated: asString(pick(descriptor, 'updated')) ?? base.updated,
    guide: guide ?? base.guide
  };
}

/* ── Chargement + cache module (un seul appel par session) ──────────────── */

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}

async function fetchOne(extensionKey: ExtensionKey): Promise<Extension> {
  const base = extensionsFallback.find((extension) => extension.key === extensionKey)!;
  const [contentResult, guideResult] = await Promise.allSettled([
  fetchJson(extensionContentUrl(extensionKey)),
  fetchJson(extensionGuideUrl(extensionKey))]
  );

  const content = contentResult.status === 'fulfilled' ? contentResult.value : null;
  const descriptor =
  content && typeof content === 'object' && !Array.isArray(content) ?
  content as Record<string, unknown> :
  {};
  const guide = normalizeGuide(guideResult.status === 'fulfilled' ? guideResult.value : null);

  return mergeExtension(base, descriptor, guide);
}

let promise: Promise<Extension[]> | null = null;

/** Catalogue public hydraté, dans l'ordre d'affichage déclaré. */
export function loadPublicExtensions(): Promise<Extension[]> {
  if (!promise) {
    promise = Promise.all(
      EXTENSION_KEYS.map((key) =>
      fetchOne(key).catch(() => extensionsFallback.find((extension) => extension.key === key)!)
      )
    ).catch((error) => {
      promise = null;
      throw error;
    });
  }
  return promise;
}

export function invalidatePublicExtensionsCache(): void {
  promise = null;
}

export function findExtensionBySlug(items: Extension[], slug?: string): Extension | undefined {
  if (!slug) return undefined;
  return items.find((extension) => extension.slug === slug || extension.key === slug);
}

export { EXTENSION_KEYS, extensionsFallback };