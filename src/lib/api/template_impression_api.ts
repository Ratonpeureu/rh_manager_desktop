// template_impression_api.ts — client pour le router /api/templates-impression
import { api } from "@/lib/api";

const BASE = "/api/templates-impression";
const SCAN_TASK_PATH = `${BASE}/scan/task-result`;

// ── Types ────────────────────────────────────────────────────────────────
export type TypeCible = "demande_rh" | "sanction" | "conge" | "autre";
export type FormatRecommande = "docx" | "xlsx";

export interface TemplateImpressionDTO {
  id: string;
  entreprise_id: string;
  nom: string;
  type_cible: TypeCible | string;
  sous_type?: string | null;
  structure_markdown: string;
  format_recommande: FormatRecommande | string;
  placeholders: string[];
  actif: boolean;
  created_by?: string;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface ScanTemplateResult {
  ok: boolean;
  template_id?: string;
  nom?: string;
  type_cible?: string;
  sous_type?: string | null;
  format_recommande?: string;
  placeholders_detectes?: string[];
  structure_markdown?: string;
  erreur?: string;
}

export interface DocumentGenereResult {
  ok: boolean;
  template_id: string;
  fichier_b64: string;
  fichier_ext: string;
  fichier_mime: string;
  pdf_b64: string;
  filename: string;
}

export interface PlaceholdersResponse {
  type_cible: string;
  placeholders: string[];
}

// ── CRUD TEMPLATES ─────────────────────────────────────────────────────────

/** GET / — liste des templates d'impression. */
export async function templatesImpressionList(opts: {
  type_cible?: string;
  sous_type?: string;
  actif_only?: boolean;
} = {}): Promise<TemplateImpressionDTO[]> {
  return api(`${BASE}/`, {
    query: {
      type_cible: opts.type_cible,
      sous_type: opts.sous_type,
      actif_only: opts.actif_only ?? true,
    },
    rawJson: true,
  });
}

/** GET /actifs — alias liste (mêmes filtres). */
export async function templatesImpressionActifs(opts: {
  type_cible?: string;
  sous_type?: string;
  actif_only?: boolean;
} = {}): Promise<TemplateImpressionDTO[]> {
  return api(`${BASE}/actifs`, {
    query: {
      type_cible: opts.type_cible,
      sous_type: opts.sous_type,
      actif_only: opts.actif_only ?? true,
    },
    rawJson: true,
  });
}

/** GET /placeholders/{type_cible} — placeholders standards proposés. */
export async function templateImpressionPlaceholders(
  typeCible: TypeCible | string,
): Promise<PlaceholdersResponse> {
  return api(`${BASE}/placeholders/${typeCible}`, { rawJson: true });
}

/** GET /{template_id} — détail. */
export async function templateImpressionGet(
  templateId: string,
): Promise<TemplateImpressionDTO> {
  return api(`${BASE}/${templateId}`, { rawJson: true });
}

/** PUT /{template_id} — mise à jour partielle. */
export async function templateImpressionUpdate(
  templateId: string,
  updates: Partial<
    Pick<
      TemplateImpressionDTO,
      | "nom"
      | "type_cible"
      | "sous_type"
      | "structure_markdown"
      | "format_recommande"
      | "placeholders"
      | "actif"
    >
  >,
): Promise<TemplateImpressionDTO> {
  return api(`${BASE}/${templateId}`, {
    method: "PUT",
    body: updates,
    rawJson: true,
  });
}

/** DELETE /{template_id}. */
export async function templateImpressionDelete(
  templateId: string,
): Promise<{ deleted: boolean }> {
  return api(`${BASE}/${templateId}`, { method: "DELETE", rawJson: true });
}

// ── SCAN (création via OCR + IA, asynchrone) ─────────────────────────────────

/**
 * POST /scan — scanne une image de document exemple et crée le template.
 * Renvoie {task_id, message} ; le polling est fait automatiquement via
 * /scan/task-result/{task_id} et résout le `result` de la tâche.
 */
export async function templateImpressionScan(payload: {
  file: File;
  type_cible?: TypeCible | string;
  sous_type?: string;
  nom?: string;
}): Promise<ScanTemplateResult> {
  const fd = new FormData();
  fd.append("file", payload.file);
  return api(`${BASE}/scan`, {
    method: "POST",
    formData: fd,
    query: {
      type_cible: payload.type_cible ?? "demande_rh",
      sous_type: payload.sous_type,
      nom: payload.nom,
    },
    taskResultPath: SCAN_TASK_PATH,
  });
}

/** GET /scan/task-result/{task_id} — statut brut d'une tâche de scan. */
export async function templateImpressionScanStatus(
  taskId: string,
): Promise<{ state: string; result?: any; error?: string }> {
  // rawJson : la réponse ne doit pas relancer un polling
  return api(`${SCAN_TASK_PATH}/${taskId}`, { rawJson: true });
}

// ── GÉNÉRATION DOCUMENT IMPRIMABLE PAR TYPE ─────────────────────────────────

/** POST /demandes/{demande_id}/imprimer. */
export async function imprimerDemandeRH(
  demandeId: string,
  payload: { template_id: string; titre_document?: string },
): Promise<DocumentGenereResult> {
  return api(`${BASE}/demandes/${demandeId}/imprimer`, {
    method: "POST",
    body: payload,
    rawJson: true,
  });
}

/** POST /sanctions/{sanction_id}/imprimer. */
export async function imprimerSanction(
  sanctionId: string,
  payload: { template_id: string; titre_document?: string },
): Promise<DocumentGenereResult> {
  return api(`${BASE}/sanctions/${sanctionId}/imprimer`, {
    method: "POST",
    body: payload,
    rawJson: true,
  });
}

/** POST /conges/{demande_conge_id}/imprimer. */
export async function imprimerConge(
  demandeCongeId: string,
  payload: { template_id: string; titre_document?: string },
): Promise<DocumentGenereResult> {
  return api(`${BASE}/conges/${demandeCongeId}/imprimer`, {
    method: "POST",
    body: payload,
    rawJson: true,
  });
}