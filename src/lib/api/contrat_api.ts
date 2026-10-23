// contrats_api.ts — client pour le router /api/contrats
import { api, ApiError, API_BASE, getToken } from "../api";

const BASE = "/api/contrats";

// ── helper téléchargement blob authentifié ──────────────────────────────
async function downloadBlob(
  path: string,
  query?: Record<string, any>,
): Promise<{ blob: Blob; filename: string }> {
  const url = new URL(path, API_BASE || window.location.origin);
  if (query) {
    Object.entries(query).forEach(([k, v]) => {
      if (v === undefined || v === null || v === "") return;
      url.searchParams.set(k, String(v));
    });
  }
  const headers: Record<string, string> = {};
  const t = getToken();
  if (t) headers["Authorization"] = `Bearer ${t}`;

  const res = await fetch(url.toString(), { headers, credentials: "include" });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new ApiError(
      data.detail || data.message || `Erreur ${res.status}`,
      res.status,
      data,
    );
  }
  const cd = res.headers.get("content-disposition") || "";
  const match = cd.match(/filename="?([^"]+)"?/i);
  const filename = match ? match[1] : "contrat";
  return { blob: await res.blob(), filename };
}

// ── Types ────────────────────────────────────────────────────────────────
export interface TemplateContratItem {
  id: string;
  type_contrat_code: string;
  nom: string;
  version: number;
  statut: string;
  confiance_scan: number;
  nb_pages?: number;
  created_at: string;
  created_by: string;
  avertissements?: string[];
}

export interface TemplateContratDetail extends TemplateContratItem {
  notes_scan?: string;
  champs_detectes?: any;
  elements_graphiques?: any;
  style_info?: any;
  auto_fill_config?: any;
  validated_by?: string;
  date_validation?: string;
}

export interface ContratListItem {
  id: string;
  employe_id: string;
  employe_nom?: string;
  employe_poste?: string;
  template_id?: string;
  type_contrat_code: string;
  statut: string;
  date_generation: string;
  date_signature_employe?: string | null;
  date_signature_rh?: string | null;
  a_signer?: boolean;
}

export interface ContratDetail {
  id: string;
  employe_id: string;
  template_id: string;
  type_contrat_code: string;
  statut: string;
  donnees_employe: Record<string, any>;
  donnees_personnalisees: Record<string, any>;
  hash_contenu?: string | null;
  date_generation: string;
  date_signature_employe?: string | null;
  date_signature_rh?: string | null;
  has_pdf: boolean;
  has_docx: boolean;
  has_signature_employe: boolean;
  has_signature_rh: boolean;
}

export interface TypeContratOut {
  id: string;
  code: string;
  libelle: string;
  description: string;
  actif: boolean;
  created_at: string;
  updated_at: string;
}

// ── TEMPLATES ──────────────────────────────────────────────────────────────

/** GET /templates */
export async function contratsTemplatesList(opts: {
  type_contrat_code?: string;
  statut?: string;
} = {}): Promise<{ total: number; templates: TemplateContratItem[] }> {
  return api(`${BASE}/templates`, {
    query: { type_contrat_code: opts.type_contrat_code, statut: opts.statut },
    rawJson: true,
  });
}

/** GET /templates/{template_id} */
export async function contratsTemplateDetail(
  templateId: string,
): Promise<TemplateContratDetail> {
  return api(`${BASE}/templates/${templateId}`, { rawJson: true });
}

/** POST /templates/scan?type_contrat_code=&nom_template= — upload image/PDF (tâche Celery). */
export async function contratsTemplateScan(payload: {
  type_contrat_code: string;
  nom_template: string;
  file: File;
}): Promise<{
  ok: boolean;
  task_id: string;
  message: string;
  estimated_duration: string;
}> {
  const fd = new FormData();
  fd.append("file", payload.file);
  return api(`${BASE}/templates/scan`, {
    method: "POST",
    formData: fd,
    query: {
      type_contrat_code: payload.type_contrat_code,
      nom_template: payload.nom_template,
    },
    rawJson: true, // renvoie {ok, task_id, ...} → pas de polling auto
  });
}

/** POST /templates/{template_id}/validate */
export async function contratsTemplateValidate(templateId: string) {
  return api(`${BASE}/templates/${templateId}/validate`, {
    method: "POST",
    rawJson: true,
  });
}

/** DELETE /templates/{template_id} — archive (soft delete). */
export async function contratsTemplateDelete(templateId: string) {
  return api(`${BASE}/templates/${templateId}`, {
    method: "DELETE",
    rawJson: true,
  });
}

// ── CONTRATS — génération & gestion ─────────────────────────────────────────

/** GET /employes/{employe_id} — contrats groupés par type. */
export async function contratsParEmploye(
  employeId: string,
  opts: { statut?: string; type_contrat_code?: string } = {},
): Promise<{
  employe_id: string;
  employe_nom: string;
  employe_poste?: string;
  total_contrats: number;
  contrats_par_type: Record<string, ContratListItem[]>;
}> {
  return api(`${BASE}/employes/${employeId}`, {
    query: { statut: opts.statut, type_contrat_code: opts.type_contrat_code },
    rawJson: true,
  });
}

/** GET / — tous les contrats (paginé). */
export async function contratsListAll(opts: {
  employe_nom?: string;
  statut?: string;
  type_contrat_code?: string;
  date_depuis?: string;
  page?: number;
  per_page?: number;
} = {}): Promise<{
  total: number;
  page: number;
  per_page: number;
  pages: number;
  contrats: ContratListItem[];
}> {
  return api(`${BASE}/`, {
    query: {
      employe_nom: opts.employe_nom,
      statut: opts.statut,
      type_contrat_code: opts.type_contrat_code,
      date_depuis: opts.date_depuis,
      page: opts.page ?? 1,
      per_page: opts.per_page ?? 20,
    },
    rawJson: true,
  });
}

/** POST /{employe_id}/generer — génère un contrat (tâche Celery). */
export async function contratGenerer(
  employeId: string,
  body: { template_id: string; donnees_personnalisees?: Record<string, any> },
): Promise<{
  ok: boolean;
  task_id: string;
  message: string;
  estimated_duration: string;
}> {
  return api(`${BASE}/${employeId}/generer`, {
    method: "POST",
    body,
    rawJson: true,
  });
}

/** POST /batch/generer — génération en lot (tâche Celery). */
export async function contratsBatchGenerer(body: {
  template_id: string;
  employe_ids: string[];
  donnees_personnalisees?: Record<string, any>;
}): Promise<{
  ok: boolean;
  task_id: string;
  nb_contrats: number;
  message: string;
}> {
  return api(`${BASE}/batch/generer`, {
    method: "POST",
    body,
    rawJson: true,
  });
}

// ── DOWNLOAD / VIEW / PRINT ─────────────────────────────────────────────────

/** GET /{contrat_id}/download/pdf */
export function contratDownloadPdf(contratId: string) {
  return downloadBlob(`${BASE}/${contratId}/download/pdf`);
}

/** GET /{contrat_id}/download/docx */
export function contratDownloadDocx(contratId: string) {
  return downloadBlob(`${BASE}/${contratId}/download/docx`);
}

/** GET /{contrat_id}/view — PDF inline (blob). */
export function contratView(contratId: string) {
  return downloadBlob(`${BASE}/${contratId}/view`);
}

/** POST /{contrat_id}/print */
export async function contratPrint(contratId: string): Promise<{
  ok: boolean;
  contrat_id: string;
  print_url: string;
  instructions: string;
}> {
  return api(`${BASE}/${contratId}/print`, { method: "POST", rawJson: true });
}

// ── SIGNATURES ──────────────────────────────────────────────────────────────

/** POST /{contrat_id}/signer */
export async function contratSigner(
  contratId: string,
  body: {
    type_signature: "employe" | "rh";
    signature_b64: string;
    date_signature?: string;
  },
): Promise<{
  ok: boolean;
  contrat_id: string;
  statut: string;
  signature_type: string;
  date_signature: string;
}> {
  return api(`${BASE}/${contratId}/signer`, {
    method: "POST",
    body,
    rawJson: true,
  });
}

/** GET /{contrat_id}/signature/{type_signature} */
export async function contratGetSignature(
  contratId: string,
  typeSignature: "employe" | "rh",
): Promise<{ signature_b64: string; date?: string; type: string }> {
  return api(`${BASE}/${contratId}/signature/${typeSignature}`, {
    rawJson: true,
  });
}

// ── AUDIT & INTÉGRITÉ ──────────────────────────────────────────────────────

/** GET /{contrat_id}/verify-integrity */
export async function contratVerifyIntegrity(contratId: string): Promise<{
  contrat_id: string;
  is_valid: boolean;
  hash_stored?: string | null;
  hash_calculated?: string | null;
  message: string;
}> {
  return api(`${BASE}/${contratId}/verify-integrity`, { rawJson: true });
}

/** GET /{contrat_id}/history */
export async function contratHistory(contratId: string): Promise<{
  contrat_id: string;
  statut: string;
  timeline: { event: string; date: string; actor: string }[];
}> {
  return api(`${BASE}/${contratId}/history`, { rawJson: true });
}

// ── TYPES DE CONTRAT — configuration ────────────────────────────────────────

/** GET /types */
export async function typeContratsList(): Promise<TypeContratOut[]> {
  return api(`${BASE}/types`, { rawJson: true });
}

/** POST /types */
export async function typeContratCreate(body: {
  code: string;
  libelle: string;
  description?: string;
  template_defaut_id?: string;
  template_personnalise_id?: string;
}): Promise<TypeContratOut> {
  return api(`${BASE}/types`, { method: "POST", body, rawJson: true });
}

/** GET /types/{code} */
export async function typeContratGet(code: string): Promise<TypeContratOut> {
  return api(`${BASE}/types/${code}`, { rawJson: true });
}

/** PUT /types/{code} */
export async function typeContratUpdate(
  code: string,
  body: {
    libelle?: string;
    description?: string;
    template_defaut_id?: string;
    template_personnalise_id?: string;
    actif?: boolean;
  },
): Promise<TypeContratOut> {
  return api(`${BASE}/types/${code}`, { method: "PUT", body, rawJson: true });
}

/** DELETE /types/{code} — soft delete. */
export async function typeContratDelete(
  code: string,
): Promise<{ ok: boolean; message: string }> {
  return api(`${BASE}/types/${code}`, { method: "DELETE", rawJson: true });
}

// ── TÂCHES & DÉTAIL ──────────────────────────────────────────────────────────

/** GET /tasks/{task_id}/status */
export async function contratsTaskStatus(taskId: string): Promise<{
  task_id: string;
  task_name?: string;
  status: string;
  result?: any;
  error?: string | null;
  created_at?: string;
  updated_at?: string;
}> {
  return api(`${BASE}/tasks/${taskId}/status`, { rawJson: true });
}

/** GET /{contrat_id} — détail d'un contrat généré. */
export async function contratDetail(contratId: string): Promise<ContratDetail> {
  return api(`${BASE}/${contratId}`, { rawJson: true });
}