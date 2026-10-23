import { api } from '@/lib/api';

/**
 * Espace Extensions de rh_manager — installation & configuration.
 * Couvre exactement les routes du router `/extensions` (monté sous `/api`,
 * comme les routes médias déjà utilisées par le front) :
 *
 *   GET    /api/extensions/marketplace
 *   POST   /api/extensions/{extension_key}/connect
 *   POST   /api/extensions/{extension_key}/disconnect
 *   GET    /api/extensions/{extension_key}/scopes
 *   PUT    /api/extensions/{extension_key}/scopes
 *   POST   /api/extensions/{extension_key}/sync
 *   GET    /api/extensions/{extension_key}/sync-history
 *
 * Toutes les réponses sont renvoyées telles quelles (`rawJson: true`) :
 * le backend est l'unique source de vérité, le front ne filtre, ne complète
 * et ne transforme rien.
 */

// ── Clés backend du catalogue d'installation ────────────────────────────────
// ⚠️ EXTENSION_CATALOG (extension_registry.py) utilise `fleetcar`,
// alors que les routes médias/contenu utilisent `fleetcar`. Les deux
// orthographes sont donc conservées distinctes, sans conversion implicite.
export type ExtensionInstallKey = 'collabo' | 'koodo' | 'fleetcar' | 'interfacio';

// ── Types de réponse (miroir exact des payloads backend) ────────────────────

/** GET /marketplace — un élément par entrée de EXTENSION_CATALOG. */
export interface MarketplaceExtension {
  key: string;
  name: string;
  tagline: string;
  category: string;
  requires_connection: boolean;
  supported_resources: string[];
  /** "not_installed" si aucune ExtensionInstallation, sinon le statut stocké. */
  installation_status: string;
}

/** Corps de POST /{extension_key}/connect (ConnectExtensionRequest). */
export interface ConnectExtensionPayload {
  remote_email: string;
  remote_password: string;
}

export interface ConnectExtensionResult {
  status: string;
  installation_id: string;
}

export interface DisconnectExtensionResult {
  status: string;
}

/** Modes acceptés  pour un scope de synchronisation. */
export type SyncScopeMode = 'none' | 'all' | 'selected' | 'by_category';

/** Élément renvoyé par GET /{extension_key}/scopes. */
export interface ExtensionSyncScope {
  resource_type: string;
  mode: string;
  selected_ids: string[];
  category_filter: string | null;
  auto_sync_new_items: boolean;
}

/** Corps de PUT /{extension_key}/scopes (SyncScopeRequest). */
export interface SyncScopePayload {
  resource_type: string;
  mode: SyncScopeMode | string;
  selected_ids?: string[];
  category_filter?: string | null;
  auto_sync_new_items?: boolean;
}

export interface SetSyncScopeResult {
  status: string;
}

/** POST /{extension_key}/sync — la tâche Celery est lancée, pas attendue. */
export interface TriggerSyncResult {
  status: string;
  task_id: string;
}

/** GET /{extension_key}/sync-history — 50 derniers logs, plus récents d'abord. */
export interface ExtensionSyncLogEntry {
  resource_type: string;
  status: string;
  items_created: number;
  items_updated: number;
  items_failed: number;
  error_summary: string | null;
  started_at: string;
  finished_at: string | null;
}

// ── Chemins ─────────────────────────────────────────────────────────────────

const BASE = '/api/extensions';

const path = (extensionKey: string, suffix = '') =>
  `${BASE}/${encodeURIComponent(extensionKey)}${suffix}`;

// ── Fetchs ──────────────────────────────────────────────────────────────────

/**
 * GET /api/extensions/marketplace
 * Catalogue complet + statut de connexion pour l'entreprise du token.
 */
export async function listMarketplaceExtensions(): Promise<MarketplaceExtension[]> {
  return api(`${BASE}/marketplace`, { rawJson: true });
}

/**
 * POST /api/extensions/{extension_key}/connect
 * Le backend valide les identifiants par un login réel côté extension :
 * une erreur 400 signifie identifiants invalides ou service indisponible.
 */
export async function connectExtension(
  extensionKey: string,
  payload: ConnectExtensionPayload
): Promise<ConnectExtensionResult> {
  return api(path(extensionKey, '/connect'), {
    method: 'POST',
    body: {
      remote_email: payload.remote_email,
      remote_password: payload.remote_password
    },
    rawJson: true
  });
}

/**
 * POST /api/extensions/{extension_key}/disconnect
 * Efface les identifiants chiffrés et passe l'installation en "disconnected".
 */
export async function disconnectExtension(
  extensionKey: string
): Promise<DisconnectExtensionResult> {
  return api(path(extensionKey, '/disconnect'), {
    method: 'POST',
    rawJson: true
  });
}

/**
 * GET /api/extensions/{extension_key}/scopes
 * 404 si l'extension n'est pas installée.
 */
export async function getExtensionScopes(
  extensionKey: string
): Promise<ExtensionSyncScope[]> {
  return api(path(extensionKey, '/scopes'), { rawJson: true });
}

/**
 * PUT /api/extensions/{extension_key}/scopes
 * Définit le scope d'UNE ressource. 400 si la ressource n'est pas supportée
 * par l'extension, 404 si l'extension n'est pas connectée.
 */
export async function setExtensionScope(
  extensionKey: string,
  payload: SyncScopePayload
): Promise<SetSyncScopeResult> {
  return api(path(extensionKey, '/scopes'), {
    method: 'PUT',
    body: {
      resource_type: payload.resource_type,
      mode: payload.mode,
      selected_ids: payload.selected_ids ?? [],
      category_filter: payload.category_filter ?? null,
      auto_sync_new_items: payload.auto_sync_new_items ?? true
    },
    rawJson: true
  });
}

/**
 * POST /api/extensions/{extension_key}/sync
 * Déclenche la synchronisation manuelle (Celery). Renvoie immédiatement
 * le task_id : aucun polling n'est effectué ici.
 */
export async function triggerExtensionSync(
  extensionKey: string
): Promise<TriggerSyncResult> {
  return api(path(extensionKey, '/sync'), {
    method: 'POST',
    rawJson: true
  });
}

/**
 * GET /api/extensions/{extension_key}/sync-history
 * 50 dernières exécutions, triées par started_at décroissant.
 * 404 si l'extension n'est pas installée.
 */
export async function getExtensionSyncHistory(
  extensionKey: string
): Promise<ExtensionSyncLogEntry[]> {
  return api(path(extensionKey, '/sync-history'), { rawJson: true });
}