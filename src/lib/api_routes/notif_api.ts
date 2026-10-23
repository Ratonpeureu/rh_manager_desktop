import { api ,buildUrl,ApiError,getToken } from '@/lib/api'


// ═══════════════════════════════════════════════════════════════════════
// NOTIFICATIONS
// ═══════════════════════════════════════════════════════════════════════
export async function notifsAlerts(type?: string) {
    return api("/api/notifications/alerts", { query: { type } });
}

export async function notifsStats() {
    return api("/api/notifications/stats");
}

export async function notifsCleanup() {
    return api("/api/notifications/cleanup", { method: "DELETE" });
}

const NOTIFS_PERSISTED_PATH = "/api/notifications/persisted";

// ═══════════════════════════════════════════════════════════════════════
// NOTIFICATIONS — Règles + notifications générées + évaluation (nouveau backend)
// Préfixe backend : /api/notifications
// ═══════════════════════════════════════════════════════════════════════

const NOTIF_TASK_PATH = "/api/notifications/taches";

// ── Types ────────────────────────────────────────────────────────────

export type NotifPriorite = "info" | "warning" | "error" | "success";

export type TypeRegleNotif =
    | "absence_consecutive"
    | "retard_cumul"
    | "kpi_atteint"
    | "score_evaluation"
    | "fin_contrat"
    | "anniversaire"
    | "info_perso"
    | "formulaire_non_rempli"
    | "formulaire_rempli"
    | "formulaire_restant"
    | "bulletin_rejete"
    | "document_expire"
    | string;

export type CibleEntityType =
    | "employe"
    | "formulaire"
    | "bulletin"
    | "document"
    | "autre"
    | string;
export type CibleType =
    | "tous"
    | "employes"
    | "departement"
    | "poste"
    | "formulaire_ids"
    | string;

export interface RegleNotif {
    id: string;
    entreprise_id: string;
    nom: string;
    type_regle: TypeRegleNotif;
    cible_entity_type: CibleEntityType;
    cible_type: CibleType;
    cible_ids?: string[] | null;
    conditions: Record<string, any>;
    message_titre: string;
    message_corps: string;
    priorite: NotifPriorite | string;
    declencheur: "auto" | "manuel" | string;
    actif: boolean;
    created_by: string;
    created_at?: string | null;
    updated_at?: string | null;
}

export interface RegleNotifCreate {
    nom: string;
    type_regle: TypeRegleNotif;
    cible_entity_type?: CibleEntityType;
    cible_type?: CibleType;
    cible_ids?: string[] | null;
    conditions?: Record<string, any>;
    message_titre?: string;
    message_corps?: string;
    priorite?: NotifPriorite | string;
    declencheur?: "auto" | "manuel" | string;
    actif?: boolean;
}

export type RegleNotifUpdate = Partial<RegleNotifCreate>;

export interface NotifItem {
  id: string;
  type: TypeRegleNotif;
  titre: string;
  corps: string;
  event_id?: string | null;
  lu: boolean;
  archivee: boolean;
  archived_at?: string | null;
  timestamp: string;
  priorite: NotifPriorite | string;
}

export interface NotifListResponse {
    total: number;
    non_lues: number;
    notifications: NotifItem[];
}

// ── RÈGLES — CRUD ────────────────────────────────────────────────────

/** GET /api/notifications/regles */
export async function notifReglesList(
    opts: {
        actif_only?: boolean;
        type_regle?: string;
        entity_type?: string;
    } = {},
): Promise<RegleNotif[]> {
    return api("/api/notifications/regles", {
        query: {
            actif_only: opts.actif_only,
            type_regle: opts.type_regle,
            entity_type: opts.entity_type,
        },
        rawJson: true,
    });
}

/** POST /api/notifications/regles */
export async function notifRegleCreate(
    body: RegleNotifCreate,
): Promise<RegleNotif> {
    return api("/api/notifications/regles", {
        method: "POST",
        body,
        rawJson: true,
    });
}

/** GET /api/notifications/regles/{id} */
export async function notifRegleGet(regleId: string): Promise<RegleNotif> {
    return api(`/api/notifications/regles/${regleId}`, { rawJson: true });
}


export async function notifGenList(
  opts: {
    type?: string;
    non_lu_only?: boolean;
    archivees?: boolean;
    depuis?: string;
    limit?: number;
  } = {},
): Promise<NotifListResponse> {
  return api("/api/notifications/", {
    query: {
      type: opts.type,
      non_lu_only: opts.non_lu_only,
      archivees: opts.archivees,
      depuis: opts.depuis,
      limit: opts.limit,
    },
    rawJson: true,
  });
}




export async function notifGenArchiveAllRead(): Promise<{
  archivees: number;
}> {
  return api("/api/notifications/archiver-toutes-lues", {
    method: "PUT",
    rawJson: true,
  });
}
/** PUT /api/notifications/regles/{id} — seuls les champs fournis sont modifiés */
export async function notifRegleUpdate(
    regleId: string,
    body: RegleNotifUpdate,
): Promise<RegleNotif> {
    return api(`/api/notifications/regles/${regleId}`, {
        method: "PUT",
        body,
        rawJson: true,
    });
}

/** DELETE /api/notifications/regles/{id} */
export async function notifRegleDelete(
    regleId: string,
): Promise<{ deleted: boolean }> {
    return api(`/api/notifications/regles/${regleId}`, {
        method: "DELETE",
        rawJson: true,
    });
}

/** PATCH /api/notifications/regles/{id}/toggle */
export async function notifRegleToggle(
    regleId: string,
    actif: boolean,
): Promise<{ regle_id: string; actif: boolean }> {
    return api(`/api/notifications/regles/${regleId}/toggle`, {
        method: "PATCH",
        body: { actif },
        rawJson: true,
    });
}

/** POST /api/notifications/regles/seed — idempotent */
export async function notifReglesSeed(): Promise<{
    creees: number;
    noms: string[];
    message: string;
}> {
    return api("/api/notifications/regles/seed", {
        method: "POST",
        rawJson: true,
    });
}

// ── NOTIFICATIONS GÉNÉRÉES — lecture & gestion ───────────────────────

export async function notifGenArchive(
  notifId: string,
): Promise<{ notif_id: string; archivee: boolean }> {
  return api(`/api/notifications/${notifId}/archiver`, {
    method: 'PUT',
    rawJson: true,
  });
}
/** GET /api/notifications/non-lues/count — compteur badge */
export async function notifNonLuesCount(): Promise<{ non_lues: number }> {
    return api("/api/notifications/non-lues/count", { rawJson: true });
}

/** GET /api/notifications/{id} */
export async function notifGenGet(notifId: string): Promise<NotifItem> {
    return api(`/api/notifications/${notifId}`, { rawJson: true });
}

/** PUT /api/notifications/{id}/lire */
export async function notifGenMarkRead(
    notifId: string,
): Promise<{ notif_id: string; lu: boolean }> {
    return api(`/api/notifications/${notifId}/lire`, {
        method: "PUT",
        rawJson: true,
    });
}

/** PUT /api/notifications/lire-tout */
export async function notifGenMarkAllRead(
    type?: string,
): Promise<{ marquees_lues: number }> {
    return api("/api/notifications/lire-tout", {
        method: "PUT",
        query: { type },
        rawJson: true,
    });
}

/** DELETE /api/notifications/cleanup — purge des anciennes notifications */
export async function notifGenPurge(
    opts: { jours?: number; lu_only?: boolean } = {},
): Promise<{ supprimees: number; limite_date: string }> {
    return api("/api/notifications/cleanup", {
        method: "DELETE",
        query: { jours: opts.jours, lu_only: opts.lu_only },
        rawJson: true,
    });
}

// ── ÉVALUATION DES RÈGLES (Celery) ───────────────────────────────────

/** POST /api/notifications/evaluer — déclenche l'évaluation (poll auto via /taches) */
export async function notifEvaluer() {
    return api("/api/notifications/evaluer", {
        method: "POST",
        taskResultPath: NOTIF_TASK_PATH,
    });
}

/** GET /api/notifications/taches/{task_id} — statut d'une tâche Celery notif */
export async function notifTaskStatus(
    taskId: string,
): Promise<{ task_id: string; statut: string; result?: any; error?: string }> {
    // rawJson obligatoire : la réponse contient task_id (sinon api() relancerait un polling)
    return api(`/api/notifications/taches/${taskId}`, { rawJson: true });
}

// ── NETTOYAGE LEGACY (pointages) ─────────────────────────────────────

/** POST /api/notifications/cleanup-pointages — nettoyage des anciens pointages */
export async function notifCleanupPointages() {
    return api("/api/notifications/cleanup-pointages", {
        method: "POST",
        taskResultPath: NOTIF_TASK_PATH,
    });
}
