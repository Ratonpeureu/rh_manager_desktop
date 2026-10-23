
import type { ExtensionKey } from '../types/extension';
import { API_BASE as RH_API_BASE } from '../../../lib/api';

/** Base de l'API rh_manager (même origine que le reste de l'app). */
export const API_BASE = RH_API_BASE;

/** Endpoints publics : ni token ni session requis. */
export function extensionLogoUrl(extensionKey: ExtensionKey | string): string {
  return `${API_BASE}/api/extensions/${extensionKey}/logo`;
}

export function extensionLottieUrl(extensionKey: ExtensionKey | string): string {
  return `${API_BASE}/api/extensions/${extensionKey}/lottie`;
}

export function extensionContentUrl(extensionKey: ExtensionKey | string): string {
  return `${API_BASE}/api/extensions/${extensionKey}/content`;
}

export function extensionGuideUrl(extensionKey: ExtensionKey | string): string {
  return `${API_BASE}/api/extensions/${extensionKey}/guide`;
}

/* ── Routes publiques de la vitrine ─────────────────────────────────────── */

export const EXTENSIONS_BASE_PATH = '/extensions';

/** Fiche publique d'une extension. */
export function extensionPath(slug: string): string {
  return `${EXTENSIONS_BASE_PATH}/${slug}`;
}

/** Guide public d'une extension (même composant que les autres docs). */
export function extensionGuidePath(slug: string): string {
  return `${EXTENSIONS_BASE_PATH}/${slug}/documentation`;
}