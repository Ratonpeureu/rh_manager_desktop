import {
  ApiError,
  buildUrl,
  getToken as coreGetToken,
  logout as coreLogout,
  TOKEN_EXPIRED_EVENT,
} from '@/lib/api';

export { ApiError };

/** Origine de l'API — déléguée à l'hôte via `buildUrl`. */
export const API_BASE: string = new URL('/', buildUrl('/')).origin;

// ── Configuration (compat ascendante) ────────────────────────────────────

/**
 * Conservé pour compatibilité avec les appelants existants. Par défaut, RIEN
 * n'est surchargé : la base et le token viennent de l'hôte. N'utiliser que
 * pour des tests ou un montage standalone du module.
 */
let getToken: () => string | null = coreGetToken;
let baseOverride: string | null = null;

export function configureApi(options: {
  baseUrl?: string;
  getToken?: () => string | null;
}) {
  if (typeof options.baseUrl === 'string') {
    baseOverride = options.baseUrl.replace(/\/$/, '');
  }
  if (options.getToken) getToken = options.getToken;
}

// ── Normalisation des chemins ────────────────────────────────────────────

/**
 * Le backend rh_manager expose le routeur extensions sous `/extensions/...`.
 * Certains appelants du sous-projet écrivaient `/api/extensions/...` : ce
 * préfixe n'existe pas côté serveur (404). On corrige à un seul endroit
 * plutôt que dans chaque module.
 */
const API_PREFIX = '/api';

function normalizePath(path: string): string {
  const p = path.startsWith('/') ? path : `/${path}`;
  return p.startsWith(`${API_PREFIX}/`) ? p : `${API_PREFIX}${p}`;
}

export function apiUrl(path: string): string {
  const p = normalizePath(path);
  return baseOverride ? `${baseOverride}${p}` : buildUrl(p);
}

// ── Types ────────────────────────────────────────────────────────────────

export interface ApiOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** Conservé pour compatibilité : la réponse JSON est renvoyée telle quelle. */
  rawJson?: boolean;
  signal?: AbortSignal;
}

// ── Erreurs ──────────────────────────────────────────────────────────────

/** Message d'erreur exact renvoyé par FastAPI (`detail`), sans reformulation. */
async function readError(response: Response): Promise<{ message: string; data: unknown }> {
  try {
    const payload = await response.clone().json();
    const detail = (payload as { detail?: unknown })?.detail;
    if (typeof detail === 'string' && detail) return { message: detail, data: payload };
    if (detail) return { message: JSON.stringify(detail), data: payload };
  } catch {
    // corps non JSON — on retombe sur le statut HTTP
  }
  return { message: `${response.status} ${response.statusText}`.trim(), data: null };
}

let redirecting = false;

/**
 * Même comportement que l'hôte sur un 401 : purge locale, événement global
 * (le AuthProvider affiche le toast), puis retour à /login en conservant la
 * page d'origine. Garde anti-boucle si on est déjà sur /login.
 */
function handleUnauthorized(): void {
  if (redirecting) return;
  if (window.location.pathname.startsWith('/login')) return;
  redirecting = true;
  try {
    coreLogout();
  } catch {
    /* localStorage indisponible — sans conséquence ici */
  }
  window.dispatchEvent(
    new CustomEvent(TOKEN_EXPIRED_EVENT, { detail: { reason: 'token_expired' } }),
  );
  const current = window.location.pathname + window.location.search;
  window.location.replace(`/login?_redirect=${encodeURIComponent(current)}&reason=expired`);
  setTimeout(() => {
    redirecting = false;
  }, 3000);
}

// ── Appel ────────────────────────────────────────────────────────────────

export async function api<T = any>(path: string, options: ApiOptions = {}): Promise<T> {
  const { method = 'GET', body, signal } = options;

  const headers: Record<string, string> = { Accept: 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const url = apiUrl(path);

  if (import.meta.env?.DEV) {
    console.debug('[ext-api]', method, url, token ? 'auth✓' : 'auth✗');
  }

  const response = await fetch(url, {
    method,
    headers,
    signal,
    // Le backend s'appuie aussi sur des cookies (phrase secrète vérifiée).
    credentials: 'include',
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok) {
    const { message, data } = await readError(response);

    // 401 : token absent, expiré ou rejeté → même traitement que l'hôte.
    if (response.status === 401) {
      handleUnauthorized();
      throw new ApiError(message || 'Session expirée', 401, data);
    }

    // Fallback SPA : le serveur a renvoyé du HTML au lieu du JSON attendu,
    // signe que la route n'existe pas côté backend ou qu'un proxy l'intercepte.
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('text/html')) {
      throw new ApiError(`Route introuvable côté serveur (HTML reçu) : ${url}`, response.status, null);
    }

    throw new ApiError(message, response.status, data);
  }

  if (response.status === 204) return undefined as T;
  const text = await response.text();
  if (!text) return undefined as T;
  return JSON.parse(text) as T;
}

export default api;