import { api ,buildUrl,ApiError,getToken,downloadBase64 } from '@/lib/api'


// ═══════════════════════════════════════════════════════════════════════
// TEMPLATES D'IMPRESSION — demandes RH, sanctions, congés
// ═══════════════════════════════════════════════════════════════════════

export type TypeCibleTemplate = "demande_rh" | "sanction" | "conge" | "autre";

export interface TemplateImpression {
  id: string;
  entreprise_id: string;
  nom: string;
  type_cible: TypeCibleTemplate;
  sous_type: string | null;
  structure_markdown: string;
  format_recommande: "docx" | "xlsx";
  placeholders: string[];
  actif: boolean;
  created_at: string;
  updated_at: string;
}

export interface PlaceholdersStandardsResult {
  type_cible: TypeCibleTemplate;
  placeholders: string[];
}

export interface ScanTemplateResult {
  ok: boolean;
  erreur?: string;
  template_id: string;
  nom: string;
  type_cible: TypeCibleTemplate;
  sous_type: string | null;
  format_recommande: "docx" | "xlsx";
  placeholders_detectes: string[];
  structure_markdown: string;
}

export interface GenererDocumentResult {
  ok: boolean;
  template_id: string;
  fichier_b64: string;
  fichier_ext: "docx" | "xlsx";
  fichier_mime: string;
  pdf_b64: string;
  filename: string;
}

/** GET /api/templates-impression/ */
export async function templatesImpressionList(opts: {
  type_cible?: TypeCibleTemplate;
  sous_type?: string;
  actif_only?: boolean;
} = {}): Promise<TemplateImpression[]> {
  return api("/api/templates-impression/", { query: opts, rawJson: true });
}

/** GET /api/templates-impression/placeholders/{type_cible} */
export async function templatesImpressionPlaceholders(
  typeCible: TypeCibleTemplate,
): Promise<PlaceholdersStandardsResult> {
  return api(`/api/templates-impression/placeholders/${typeCible}`, { rawJson: true });
}

/** GET /api/templates-impression/{id} */
export async function templateImpressionGet(id: string): Promise<TemplateImpression> {
  return api(`/api/templates-impression/${id}`, { rawJson: true });
}

/** PUT /api/templates-impression/{id} */
export async function templateImpressionUpdate(
  id: string,
  updates: Partial<Pick<TemplateImpression, "nom" | "type_cible" | "sous_type" | "structure_markdown" | "format_recommande" | "placeholders" | "actif">>,
): Promise<TemplateImpression> {
  return api(`/api/templates-impression/${id}`, { method: "PUT", body: updates, rawJson: true });
}

/** DELETE /api/templates-impression/{id} */
export async function templateImpressionDelete(id: string): Promise<{ deleted: boolean }> {
  return api(`/api/templates-impression/${id}`, { method: "DELETE", rawJson: true });
}

/** POST /api/templates-impression/scan (asynchrone via Celery) */
export async function templateImpressionScan(
  file: File,
  typeCible: TypeCibleTemplate,
  sousType?: string,
  nom?: string,
): Promise<ScanTemplateResult> {
  const fd = new FormData();
  fd.append("file", file);
  return api("/api/templates-impression/scan", {
    method: "POST",
    formData: fd,
    query: { type_cible: typeCible, sous_type: sousType, nom },
    taskResultPath: "/api/templates-impression/scan/task-result",
  });
}

/** POST /api/templates-impression/demandes/{id}/imprimer */
export async function imprimerDemandeRH(
  demandeId: string,
  templateId: string,
  titreDocument?: string,
): Promise<GenererDocumentResult> {
  return api(`/api/templates-impression/demandes/${demandeId}/imprimer`, {
    method: "POST",
    body: { template_id: templateId, titre_document: titreDocument },
    rawJson: true,
  });
}

/** POST /api/templates-impression/sanctions/{id}/imprimer */
export async function imprimerSanction(
  sanctionId: string,
  templateId: string,
  titreDocument?: string,
): Promise<GenererDocumentResult> {
  return api(`/api/templates-impression/sanctions/${sanctionId}/imprimer`, {
    method: "POST",
    body: { template_id: templateId, titre_document: titreDocument },
    rawJson: true,
  });
}

/** POST /api/templates-impression/conges/{id}/imprimer */
export async function imprimerConge(
  demandeCongeId: string,
  templateId: string,
  titreDocument?: string,
): Promise<GenererDocumentResult> {
  return api(`/api/templates-impression/conges/${demandeCongeId}/imprimer`, {
    method: "POST",
    body: { template_id: templateId, titre_document: titreDocument },
    rawJson: true,
  });
}

/** Téléchargement direct du fichier généré (docx/xlsx) */
export function downloadGenererResult(result: GenererDocumentResult) {
  downloadBase64(result.fichier_b64, result.filename, result.fichier_mime);
}

/** Aperçu PDF dans une iframe */
export function genererResultToPdfUrl(result: GenererDocumentResult): string {
  return pdfApercuToObjectUrl(result.pdf_b64);
}
