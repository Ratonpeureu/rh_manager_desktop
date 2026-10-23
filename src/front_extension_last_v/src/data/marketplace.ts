import { api } from '../lib/api';

/**
 * Règles de branding transversales servies par rh_manager
 * Les tableaux exportés sont remplis en place après hydratation.
 */

export interface IconFormat {
  label: string;
  size: string;
  detail: string;
}

export interface SystemRule {
  title: string;
  text: string;
}

export interface FamilyGroup {
  key: 'human' | 'technical';
  label: string;
  headline: string;
  text: string;
  display: string;
  slugs: string[];
}

export const iconFormats: IconFormat[] = [];
export const systemRules: SystemRule[] = [];
export const families: FamilyGroup[] = [];

// ── Abonnement (re-render après hydratation) ────────────────────────────────
type Listener = () => void;
const listeners = new Set<Listener>();

export function subscribeMarketplaceBranding(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notify() {
  listeners.forEach((listener) => listener());
}

// ── Normalisation (snake_case YAML accepté) ─────────────────────────────────
function pick<T>(source: Record<string, any>, ...keys: string[]): T | undefined {
  for (const key of keys) {
    if (source[key] !== undefined && source[key] !== null) return source[key] as T;
  }
  return undefined;
}

function fill<T>(target: T[], values: T[] | undefined) {
  target.length = 0;
  (values ?? []).forEach((value) => target.push(value));
}

function hydrate(payload: Record<string, any>) {
  fill(iconFormats, pick<IconFormat[]>(payload, 'iconFormats', 'icon_formats'));
  fill(systemRules, pick<SystemRule[]>(payload, 'systemRules', 'system_rules'));
  fill(families, pick<FamilyGroup[]>(payload, 'families'));
  notify();
}

// ── Chargement + cache ──────────────────────────────────────────────────────
let _brandingPromise: Promise<void> | null = null;

export async function loadMarketplaceBranding(): Promise<void> {
  if (!_brandingPromise) {
    _brandingPromise = api('/extensions/branding', { rawJson: true })
      .then((data: Record<string, any>) => {
        hydrate(data && typeof data === 'object' ? data : {});
      })
      .catch((error: unknown) => {
        _brandingPromise = null;
        throw error;
      });
  }
  return _brandingPromise;
}

export function invalidateMarketplaceBrandingCache() {
  _brandingPromise = null;
  iconFormats.length = 0;
  systemRules.length = 0;
  families.length = 0;
  notify();
}