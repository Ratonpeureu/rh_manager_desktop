/**
 * Accès aux routes extensions de rh_manager.
 *
 * CHEMINS — source de vérité : main.py
 *     router = APIRouter(prefix="/extensions", tags=["extensions"])   (routes_extensions.py)
 *     app.include_router(router_extension, prefix="/api", dependencies=_abo_guard)
 *   → tous les endpoints sont donc servis sous /api/extensions/...
 *
 * Toute requête vers /extensions/... (sans /api) tombe dans le catch-all
 * `serve_frontend` de main.py, qui renvoie dist/index.html : le client lève
 * alors « Route introuvable côté serveur (HTML reçu) ». Le préfixe est ajouté
 * ici, dans l'unique wrapper `request`, et nulle part ailleurs.
 *
 * Passer par /api/ est aussi ce qui active JWTAuthMiddleware, qui ne traite
 * que les chemins /api/ et /db_connect/.
 *
 * AUTH — tout passe par `api()` de @/lib/api, seule couche qui pose
 * `Authorization: Bearer <rh_token>` et `credentials: "include"`. Aucun
 * fetch() direct ici.
 *
 * DONNÉES — aucune valeur n'est déduite côté front : statuts, ressources et
 * libellés sont relayés tels quels depuis le backend.
 */

import { api, ApiError } from '@/lib/api';

/** Émis après install / connexion / déconnexion pour que la nav et le switcher se mettent à jour sans reload. */
export const EXTENSIONS_CHANGED_EVENT = 'rh:extensions-changed';
export const notifyExtensionsChanged = () =>
  window.dispatchEvent(new Event(EXTENSIONS_CHANGED_EVENT));
// ── Préfixe de montage ───────────────────────────────────────────────

/** Préfixe d'inclusion du routeur extensions dans main.py. */
const API_PREFIX = '/api';

// ── Types backend ─────────────────────────────────────────────────────

/** GET /api/extensions/marketplace — un élément du catalogue. */
export interface MarketplaceExtension {
  key: string;
  name: string;
  tagline: string;
  category: string;
  requires_connection: boolean;
  supported_resources: string[];
  /**
   * `installations[key].status` si une ExtensionInstallation existe pour
   * l'entreprise courante, sinon la chaîne littérale "not_installed".
   * Les valeurs possibles de `status` sont fixées 
   * (extension_connector_service / extension_bootstrap_service) : ne rien
   * déduire ici au-delà de la comparaison à "not_installed" et "connected",
   * les deux seules valeurs testées explicitement côté backend.
   */
  installation_status: string;
}

/** Corps de POST /api/extensions/{key}/connect (ConnectExtensionRequest). */
export interface ConnectExtensionPayload {
  remote_email: string;
  remote_password: string;
}

/** Réponse de POST /api/extensions/{key}/connect. */
export interface ConnectExtensionResult {
  status: string;
  installation_id: string;
}

/** Réponse de POST /api/extensions/{key}/disconnect. */
export interface DisconnectExtensionResult {
  status: string;
}

/** Réponse de POST /api/extensions/{key}/install. */
export interface InstallExtensionResult {
  status: string;
  installation_id: string;
  notified_email: boolean;
}

/** Un élément de GET /api/extensions/{key}/scopes. */
export interface ExtensionSyncScope {
  resource_type: string;
  mode: string;
  selected_ids: string[];
  category_filter: string | null;
  auto_sync_new_items: boolean;
}

/** Corps de PUT /api/extensions/{key}/scopes (SyncScopeRequest). */
export interface SyncScopePayload {
  resource_type: string;
  /** Valeurs documentées côté backend : none | all | selected | by_category. */
  mode: string;
  selected_ids: string[];
  category_filter: string | null;
  auto_sync_new_items: boolean;
}

/** Réponse de PUT /api/extensions/{key}/scopes. */
export interface SetScopeResult {
  status: string;
}

/** Réponse de POST /api/extensions/{key}/sync. */
export interface TriggerSyncResult {
  status: string;
  task_id: string;
}

/** Un élément de GET /api/extensions/{key}/sync-history. */
export interface ExtensionSyncLogEntry {
  resource_type: string;
  status: string;
  items_created: number;
  items_updated: number;
  items_failed: number;
  error_summary: string | null;
  started_at: string | null;
  finished_at: string | null;
}

/**
 * Réponse de GET /api/extensions/{key}/access.
 *
 * Le backend retourne directement `build_sso_access_url(installation, ticket)`
 * (extension_sso_service) : la forme exacte du corps est définie par cette
 * fonction. Seul `url` est consommé par l'interface ; les autres champs
 * éventuels sont conservés sans être interprétés.
 */
export interface ExtensionAccessResult {
  url: string;
  [key: string]: unknown;
}

// ── Couche d'appel ────────────────────────────────────────────────────

/**
 * `api()` de @/lib/api est déclarée `Promise<any>` (non générique) : on ne peut
 * pas écrire `api<T>(...)`. Ce wrapper rétablit le typage, ajoute le préfixe de
 * montage, et reste le point de passage unique de toutes les routes ci-dessous.
 *
 * `rawJson: true` est systématique : sans lui, `api()` intercepte toute réponse
 * contenant un `task_id` et la remplace par un polling sur /auth/task-result.
 * Les routes extensions renvoient leur payload directement, et /sync renvoie un
 * `task_id` que l'appelant doit recevoir brut (le suivi se fait via
 * /sync-history).
 */
async function request<T>(
  path: string,
  opts: Parameters<typeof api>[1] = {},
): Promise<T> {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  const full = normalized.startsWith(`${API_PREFIX}/`)
    ? normalized
    : `${API_PREFIX}${normalized}`;

  return (await api(full, { ...opts, rawJson: true })) as T;
}

/**
 * Les trois endpoints de liste du backend retournent une liste Python nue
 * (`return [ ... ]`), donc un tableau JSON. Toute autre forme signale une
 * réponse qui ne vient pas de ces endpoints (proxy, fallback, route modifiée) :
 * on échoue explicitement plutôt que de deviner une clé d'enveloppe.
 */
function expectArray<T>(payload: unknown, endpoint: string): T[] {
  if (Array.isArray(payload)) return payload as T[];

  throw new ApiError(
    `${endpoint} : le backend doit renvoyer un tableau, reçu ${
      payload === null ? 'null' : typeof payload
    }.`,
    200,
    payload,
  );
}

/**
 * Message d'erreur exploitable, sans reformuler le backend : on relaie le
 * `detail` de FastAPI porté par ApiError, et on nomme les cas 401/403 pour les
 * distinguer d'une panne réseau.
 */
export function extensionErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return 'Session expirée ou token non transmis (401).';
    if (error.status === 403) return `Accès refusé (403) : ${error.message}`;
    return `${error.message} (HTTP ${error.status})`;
  }
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as { message?: unknown }).message ?? 'Erreur inconnue');
  }
  return 'Erreur inconnue';
}

// ── Routes ────────────────────────────────────────────────────────────

/**
 * GET /api/extensions/marketplace
 * Catalogue EXTENSION_CATALOG + statut d'installation pour l'entreprise du token.
 */
export async function listMarketplaceExtensions(): Promise<MarketplaceExtension[]> {
  const payload = await request<unknown>('/extensions/marketplace');
  return expectArray<MarketplaceExtension>(
    payload,
    'GET /api/extensions/marketplace',
  );
}

/**
 * POST /api/extensions/{key}/connect
 * 404 si la clé est absente d'EXTENSION_CATALOG, 400 sur ExtensionConnectionError.
 */
export function connectExtension(
  extensionKey: string,
  payload: ConnectExtensionPayload,
): Promise<ConnectExtensionResult> {
  return request<ConnectExtensionResult>(
    `/extensions/${encodeURIComponent(extensionKey)}/connect`,
    { method: 'POST', body: payload },
  );
}

/** POST /api/extensions/{key}/disconnect */
export function disconnectExtension(
  extensionKey: string,
): Promise<DisconnectExtensionResult> {
  return request<DisconnectExtensionResult>(
    `/extensions/${encodeURIComponent(extensionKey)}/disconnect`,
    { method: 'POST' },
  );
}

/**
 * POST /api/extensions/{key}/install
 * Provisioning direct, aucun corps attendu (InstallExtensionRequest est vide).
 * 404 clé inconnue ou entreprise introuvable, 409 si déjà installée,
 * 502 sur ExtensionBootstrapError.
 */
export function installExtension(
  extensionKey: string,
): Promise<InstallExtensionResult> {
  return request<InstallExtensionResult>(
    `/extensions/${encodeURIComponent(extensionKey)}/install`,
    { method: 'POST' },
  );
}

/**
 * GET /api/extensions/{key}/scopes
 * 404 si aucune ExtensionInstallation pour ce couple (entreprise, extension).
 */
export async function getExtensionScopes(
  extensionKey: string,
): Promise<ExtensionSyncScope[]> {
  const path = `/extensions/${encodeURIComponent(extensionKey)}/scopes`;
  const payload = await request<unknown>(path);
  return expectArray<ExtensionSyncScope>(payload, `GET ${API_PREFIX}${path}`);
}

/**
 * PUT /api/extensions/{key}/scopes
 * 400 si `resource_type` n'est pas dans `supported_resources` de l'extension,
 * 404 si l'installation n'est pas au statut "connected".
 */
export function setExtensionScope(
  extensionKey: string,
  payload: SyncScopePayload,
): Promise<SetScopeResult> {
  return request<SetScopeResult>(
    `/extensions/${encodeURIComponent(extensionKey)}/scopes`,
    { method: 'PUT', body: payload },
  );
}

/**
 * POST /api/extensions/{key}/sync
 * Renvoie `{ status, task_id }` brut : la tâche `sync_extension_now` n'est pas
 * suivie par le polling générique /auth/task-result. L'historique fait foi.
 */
export function triggerExtensionSync(
  extensionKey: string,
): Promise<TriggerSyncResult> {
  return request<TriggerSyncResult>(
    `/extensions/${encodeURIComponent(extensionKey)}/sync`,
    { method: 'POST' },
  );
}

/**
 * GET /api/extensions/{key}/sync-history
 * 50 dernières entrées ExtensionSyncLog, les plus récentes d'abord.
 * 404 si aucune ExtensionInstallation.
 */
export async function getExtensionSyncHistory(
  extensionKey: string,
): Promise<ExtensionSyncLogEntry[]> {
  const path = `/extensions/${encodeURIComponent(extensionKey)}/sync-history`;
  const payload = await request<unknown>(path);
  return expectArray<ExtensionSyncLogEntry>(payload, `GET ${API_PREFIX}${path}`);
}

/**
 * GET /api/extensions/{key}/access
 * Ticket SSO à usage unique — jamais mis en cache ni réutilisé.
 * 404 si la clé est inconnue ou si l'installation n'est pas "connected",
 * 502 sur ExtensionSSOError.
 */
export function getExtensionAccessUrl(
  extensionKey: string,
): Promise<ExtensionAccessResult> {
  return request<ExtensionAccessResult>(
    `/extensions/${encodeURIComponent(extensionKey)}/access`,
  );
}