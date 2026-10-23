
import { api, API_BASE, getToken, ApiError } from "./api";
const CONTRATS_BASE = "/api/contrats";

// ══════════════════════════════════════════════════════════════════
//  TYPES (alignés sur les modèles Pydantic du backend)
// ══════════════════════════════════════════════════════════════════



// ══════════════════════════════════════════════════════════════════
//  SUIVI DES TÂCHES CELERY (aligné sur GET /api/contrats/tasks/{id}/status)
// ══════════════════════════════════════════════════════════════════

export type ContratTaskState = "PENDING" | "STARTED" | "SUCCESS" | "FAILURE" | string;

export interface ContratTaskStatusResponse {
  task_id: string;
  task_name: string;
  status: ContratTaskState;
  result: string | null;   // JSON stringifié côté backend
  error: string | null;
  entreprise_id: string;
  created_at: string;
  updated_at: string;
}

/** GET /api/contrats/tasks/{task_id}/status — statut brut (PAS de polling auto). */
export function getContratTaskStatus(task_id: string): Promise<ContratTaskStatusResponse> {
  return api(`${CONTRATS_BASE}/tasks/${task_id}/status`, { rawJson: true });
}

export interface PollProgress {
  status: ContratTaskState;
  task_name: string;
  attempt: number;
}

/**
 * Poll manuel d'une tâche contrat jusqu'à SUCCESS / FAILURE.
 * - onProgress : callback à chaque tick pour afficher l'étape en cours.
 * - tolère le 404 initial (la tâche n'est pas encore enregistrée en DB).
 * Retourne le `result` désérialisé (objet) en cas de succès.
 */
export async function pollContratTask(
  task_id: string,
  opts: {
    onProgress?: (p: PollProgress) => void;
    intervalMs?: number;
    timeoutMs?: number;
  } = {},
): Promise<any> {
  const interval = opts.intervalMs ?? 1500;
  const timeout = opts.timeoutMs ?? 180000; // 3 min
  const start = Date.now();
  let attempt = 0;

  while (Date.now() - start < timeout) {
    attempt += 1;
    let data: ContratTaskStatusResponse | null = null;

    try {
      data = await getContratTaskStatus(task_id);
    } catch (e) {
      // 404 = tâche pas encore persistée → on patiente sans casser le suivi.
      if (e instanceof ApiError && e.status === 404) {
        opts.onProgress?.({ status: "PENDING", task_name: "", attempt });
        await new Promise((r) => setTimeout(r, interval));
        continue;
      }
      throw e;
    }

    const state = (data.status || "").toUpperCase();
    opts.onProgress?.({ status: state, task_name: data.task_name, attempt });

    if (state === "SUCCESS") {
      if (data.result) {
        try { return JSON.parse(data.result); } catch { return data.result; }
      }
      return null;
    }
    if (state === "FAILURE") {
      throw new ApiError(data.error || "La tâche a échoué", 500, data);
    }

    await new Promise((r) => setTimeout(r, interval));
  }

  throw new ApiError("Délai dépassé pour la tâche", 504);
}

// ── Versions SANS polling auto (récupèrent le vrai task_id) ──────────
export function scanTemplate(
  type_contrat_code: string,
  nom_template: string,
  file: File,
): Promise<ScanTemplateResponse> {
  const formData = new FormData();
  formData.append("file", file);
  return api(`${CONTRATS_BASE}/templates/scan`, {
    method: "POST",
    query: { type_contrat_code, nom_template },
    formData,
    rawJson: true,
  });
}

export function genererContrat(
  employe_id: string,
  body: GenerateContratRequest,
): Promise<GenererContratResponse> {
  return api(`${CONTRATS_BASE}/${employe_id}/generer`, { method: "POST", body, rawJson: true });
}

export function batchGenerer(body: BatchGenerateRequest): Promise<BatchGenererResponse> {
  return api(`${CONTRATS_BASE}/batch/generer`, { method: "POST", body, rawJson: true });
}


export interface TemplateContratListItem {
  id: string;
  type_contrat_code: string;
  nom: string;
  version: number;
  statut: string;
  confiance_scan: number;
  nb_pages: number;
  created_at: string;
  created_by: string;
  avertissements: string[];
}

export interface ListTemplatesResponse {
  total: number;
  templates: TemplateContratListItem[];
}

export interface TemplateContratDetail {
  id: string;
  type_contrat_code: string;
  nom: string;
  version: number;
  statut: string;
  nb_pages: number;
  confiance_scan: number;
  notes_scan: any;
  avertissements: string[];
  champs_detectes: any;
  elements_graphiques: any;
  style_info: any;
  auto_fill_config: any;
  created_at: string;
  created_by: string;
  validated_by: string | null;
  date_validation: string | null;
}

export interface ContratGenereListItem {
  id: string;
  employe_id: string;
  employe_nom: string;
  employe_poste: string;
  type_contrat_code: string;
  statut: string;
  date_generation: string;
  date_signature_employe: string | null;
  date_signature_rh: string | null;
}

export interface ListTousContratsResponse {
  total: number;
  page: number;
  per_page: number;
  pages: number;
  contrats: ContratGenereListItem[];
}

export interface ContratEmployeItem {
  id: string;
  template_id: string;
  type_contrat_code: string;
  statut: string;
  date_generation: string;
  date_signature_employe: string | null;
  date_signature_rh: string | null;
  a_signer: boolean;
}

export interface ListContratsEmployeResponse {
  employe_id: string;
  employe_nom: string;
  employe_poste: string;
  total_contrats: number;
  contrats_par_type: Record<string, ContratEmployeItem[]>;
}

export interface ContratGenereDetail {
  id: string;
  employe_id: string;
  template_id: string;
  type_contrat_code: string;
  statut: string;
  donnees_employe: Record<string, any>;
  donnees_personnalisees: Record<string, any>;
  hash_contenu: string | null;
  date_generation: string;
  date_signature_employe: string | null;
  date_signature_rh: string | null;
  has_pdf: boolean;
  has_docx: boolean;
  has_signature_employe: boolean;
  has_signature_rh: boolean;
}

export interface ScanTemplateResponse {
  ok: boolean;
  task_id: string;
  message: string;
  estimated_duration: string;
}

export interface ValidateTemplateResponse {
  ok: boolean;
  template_id: string;
  statut: string;
  validated_by: string;
  date_validation: string;
}

export interface DeleteTemplateResponse {
  ok: boolean;
  message: string;
}

export interface GenerateContratRequest {
  template_id: string;
  donnees_personnalisees?: Record<string, any> | null;
}

export interface GenererContratResponse {
  ok: boolean;
  task_id: string;
  message: string;
  estimated_duration: string;
}

export interface BatchGenerateRequest {
  template_id: string;
  employe_ids: string[];
  donnees_personnalisees?: Record<string, any> | null;
}

export interface BatchGenererResponse {
  ok: boolean;
  task_id: string;
  nb_contrats: number;
  message: string;
}

export interface PrintContratResponse {
  ok: boolean;
  contrat_id: string;
  print_url: string;
  instructions: string;
}

export interface UpdateSignatureRequest {
  type_signature: "employe" | "rh";
  signature_b64: string;
  date_signature?: string | null;
}

export interface SignerContratResponse {
  ok: boolean;
  contrat_id: string;
  statut: string;
  signature_type: string;
  date_signature: string;
}

export interface GetSignatureResponse {
  signature_b64: string;
  date: string | null;
  type: string;
}

export interface VerifyIntegrityResponse {
  contrat_id: string;
  is_valid: boolean;
  hash_stored: string | null;
  hash_calculated: string | null;
  message: string;
}

export interface ContratHistoryEvent {
  event: string;
  date: string;
  actor: string;
}

export interface ContratHistoryResponse {
  contrat_id: string;
  statut: string;
  timeline: ContratHistoryEvent[];
}

// ══════════════════════════════════════════════════════════════════
//  Helper pour récupérer un fichier binaire (PDF / DOCX) du backend.
//  Même transport que api.ts : Bearer token + credentials: include.
// ══════════════════════════════════════════════════════════════════

async function fetchBlob(path: string): Promise<Blob> {
  const headers: Record<string, string> = {};
  const t = getToken();
  if (t) headers["Authorization"] = `Bearer ${t}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method: "GET",
    headers,
    credentials: "include",
  });

  if (!res.ok) {
    let detail: any = null;
    try {
      detail = await res.clone().json();
    } catch {}
    const msg = detail?.detail || `Erreur ${res.status}`;
    throw new ApiError(typeof msg === "string" ? msg : JSON.stringify(msg), res.status, detail);
  }

  return res.blob();
}

// ══════════════════════════════════════════════════════════════════
//  TEMPLATES
// ══════════════════════════════════════════════════════════════════

export function listTemplates(params?: {
  type_contrat_code?: string;
  statut?: string;
}): Promise<ListTemplatesResponse> {
  return api(`${CONTRATS_BASE}/templates`, { query: params });
}

export function getTemplateDetail(template_id: string): Promise<TemplateContratDetail> {
  return api(`${CONTRATS_BASE}/templates/${template_id}`);
}


export function validateTemplate(template_id: string): Promise<ValidateTemplateResponse> {
  return api(`${CONTRATS_BASE}/templates/${template_id}/validate`, { method: "POST" });
}

export function deleteTemplate(template_id: string): Promise<DeleteTemplateResponse> {
  return api(`${CONTRATS_BASE}/templates/${template_id}`, { method: "DELETE" });
}

// ══════════════════════════════════════════════════════════════════
//  CONTRATS — Listes & Détails
// ══════════════════════════════════════════════════════════════════

export function listContratsEmploye(
  employe_id: string,
  params?: { statut?: string; type_contrat_code?: string },
): Promise<ListContratsEmployeResponse> {
  return api(`${CONTRATS_BASE}/employes/${employe_id}`, { query: params });
}

export function listTousContrats(params?: {
  employe_nom?: string;
  statut?: string;
  type_contrat_code?: string;
  date_depuis?: string;
  page?: number;
  per_page?: number;
}): Promise<ListTousContratsResponse> {
  return api(`${CONTRATS_BASE}/`, { query: params });
}

export function getContratDetail(contrat_id: string): Promise<ContratGenereDetail> {
  return api(`${CONTRATS_BASE}/${contrat_id}`);
}


// ══════════════════════════════════════════════════════════════════
//  CONTRATS — Download, View, Print
// ══════════════════════════════════════════════════════════════════

export function downloadContratPdf(contrat_id: string): Promise<Blob> {
  return fetchBlob(`${CONTRATS_BASE}/${contrat_id}/download/pdf`);
}

export function downloadContratDocx(contrat_id: string): Promise<Blob> {
  return fetchBlob(`${CONTRATS_BASE}/${contrat_id}/download/docx`);
}

export function viewContrat(contrat_id: string): Promise<Blob> {
  return fetchBlob(`${CONTRATS_BASE}/${contrat_id}/view`);
}

export function printContrat(contrat_id: string): Promise<PrintContratResponse> {
  return api(`${CONTRATS_BASE}/${contrat_id}/print`, { method: "POST" });
}

// ══════════════════════════════════════════════════════════════════
//  SIGNATURES
// ══════════════════════════════════════════════════════════════════

export function signerContrat(
  contrat_id: string,
  body: UpdateSignatureRequest,
): Promise<SignerContratResponse> {
  return api(`${CONTRATS_BASE}/${contrat_id}/signer`, { method: "POST", body });
}

export function getSignature(
  contrat_id: string,
  type_signature: "employe" | "rh",
): Promise<GetSignatureResponse> {
  return api(`${CONTRATS_BASE}/${contrat_id}/signature/${type_signature}`);
}

// ══════════════════════════════════════════════════════════════════
//  AUDIT & INTÉGRITÉ
// ══════════════════════════════════════════════════════════════════

export function verifyIntegrity(contrat_id: string): Promise<VerifyIntegrityResponse> {
  return api(`${CONTRATS_BASE}/${contrat_id}/verify-integrity`);
}

export function getContratHistory(contrat_id: string): Promise<ContratHistoryResponse> {
  return api(`${CONTRATS_BASE}/${contrat_id}/history`);
}

// ══════════════════════════════════════════════════════════════════
//  TYPES DE CONTRAT — Configuration
// ══════════════════════════════════════════════════════════════════
export interface TypeContratCreate {
  code: string;                                // ^[A-Z0-9_]+$, 1-20 chars
  libelle: string;
  description?: string;                         // default ""
  template_defaut_id?: string | null;
  template_personnalise_id?: string | null;
}

export interface TypeContratUpdate {
  libelle?: string | null;
  description?: string | null;
  template_defaut_id?: string | null;
  template_personnalise_id?: string | null;
  actif?: boolean | null;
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

export interface DeleteTypeContratResponse {
  ok: boolean;
  message: string;
}


export function listTypeContrats(): Promise<TypeContratOut[]> {
  return api(`${CONTRATS_BASE}/types`);
}

export function createTypeContrat(body: TypeContratCreate): Promise<TypeContratOut> {
  return api(`${CONTRATS_BASE}/types`, { method: "POST", body });
}

export function getTypeContrat(code: string): Promise<TypeContratOut> {
  return api(`${CONTRATS_BASE}/types/${code}`);
}

export function updateTypeContrat(
  code: string,
  body: TypeContratUpdate,
): Promise<TypeContratOut> {
  return api(`${CONTRATS_BASE}/types/${code}`, { method: "PUT", body });
}

export function deleteTypeContrat(code: string): Promise<DeleteTypeContratResponse> {
  return api(`${CONTRATS_BASE}/types/${code}`, { method: "DELETE" });
}





