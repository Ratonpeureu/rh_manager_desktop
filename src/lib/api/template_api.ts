// template_api.ts — client pour le router /api/templating_docs
import { api, ApiError, API_BASE, getToken } from "../api";

const BASE = "/api/templating_docs";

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
  const filename = match ? match[1] : "document";
  return { blob: await res.blob(), filename };
}

// ── Types ────────────────────────────────────────────────────────────────
export type TemplateStatut = "actif" | "brouillon" | "archive" | string;

export interface TemplateVariable {
  id_variable: string;
  label?: string;
  description_front?: string;
  groupe?: string;
  hint_rh?: string;
  source_mapping?: string;
  type?: string;
  obligatoire?: boolean;
  valeur_defaut?: string;
  format_date?: string;
  options?: string[];
  sensible?: boolean;
  ordre_affichage?: number;
}

export interface TemplateConfigDTO {
  id: string;
  entreprise_id: string;
  nom: string;
  type_contrat_code: string;
  statut?: TemplateStatut;
  fichier_nom_original?: string;
  variables?: TemplateVariable[];
  [key: string]: any;
}

export interface ContratGenereDTO {
  id: string;
  entreprise_id: string;
  employe_id: string;
  type_contrat_code: string;
  date_generation: string;
  [key: string]: any;
}

export interface UpdateVariablePayload {
  label?: string;
  description_front?: string;
  groupe?: string;
  hint_rh?: string;
  source_mapping?: string;
  type?: string;
  obligatoire?: boolean;
  valeur_defaut?: string;
  format_date?: string;
  options?: string[];
  sensible?: boolean;
  ordre_affichage?: number;
}

// ── TEMPLATES ──────────────────────────────────────────────────────────────

/** GET / — liste les templates (tâche Celery, poll auto). */
export async function templatesList(opts: {
  type_contrat_code?: string;
  statut?: string;
} = {}): Promise<TemplateConfigDTO[]> {
  return api(`${BASE}/`, {
    query: { type_contrat_code: opts.type_contrat_code, statut: opts.statut },
  });
}

/** POST /upload — envoie un DOCX à analyser (tâche Celery, poll auto). */
export async function templateUpload(payload: {
  fichier: File;
  nom: string;
  type_contrat_code?: string;
  created_by?: string;
}): Promise<TemplateConfigDTO> {
  const fd = new FormData();
  fd.append("fichier", payload.fichier);
  fd.append("nom", payload.nom);
  fd.append("type_contrat_code", payload.type_contrat_code ?? "CDI");
  fd.append("created_by", payload.created_by ?? "");
  return api(`${BASE}/upload`, { method: "POST", formData: fd });
}

/** GET /{template_id} — détail avec variables (réponse directe). */
export async function templateDetail(templateId: string): Promise<TemplateConfigDTO> {
  return api(`${BASE}/${templateId}`, { rawJson: true });
}

/** POST /{template_id}/reanalyser (tâche Celery, poll auto). */
export async function templateReanalyser(templateId: string): Promise<TemplateConfigDTO> {
  return api(`${BASE}/${templateId}/reanalyser`, { method: "POST" });
}

/** PUT /{template_id}/texte (tâche Celery, poll auto). */
export async function templateUpdateTexte(
  templateId: string,
  nouveauTexte: string,
): Promise<TemplateConfigDTO> {
  return api(`${BASE}/${templateId}/texte`, {
    method: "PUT",
    body: { nouveau_texte: nouveauTexte },
  });
}

/** PATCH /{template_id}/variables/{id_variable} (tâche Celery, poll auto). */
export async function templateUpdateVariable(
  templateId: string,
  idVariable: string,
  updates: UpdateVariablePayload,
): Promise<TemplateVariable> {
  return api(`${BASE}/${templateId}/variables/${idVariable}`, {
    method: "PATCH",
    body: updates,
  });
}

/** DELETE /{template_id} — 204. */
export async function templateDelete(templateId: string): Promise<void> {
  await api(`${BASE}/${templateId}`, { method: "DELETE", rawJson: true });
}

// ── GÉNÉRATION & PRÉVISUALISATION ────────────────────────────────────────

/** GET /{template_id}/previsualiser/{employe_id} — sans overrides (tâche). */
export async function templatePrevisualiser(
  templateId: string,
  employeId: string,
): Promise<Record<string, any>> {
  return api(`${BASE}/${templateId}/previsualiser/${employeId}`);
}

/** POST /{template_id}/previsualiser/{employe_id} — avec overrides (tâche). */
export async function templatePrevisualiserOverrides(
  templateId: string,
  employeId: string,
  overrides: Record<string, string> = {},
): Promise<Record<string, any>> {
  return api(`${BASE}/${templateId}/previsualiser/${employeId}`, {
    method: "POST",
    body: { overrides },
  });
}

/** POST /{template_id}/generer/{employe_id} — génère le contrat (tâche). */
export async function templateGenererContrat(
  templateId: string,
  employeId: string,
  payload: {
    overrides?: Record<string, string>;
    generer_pdf?: boolean;
    sauvegarder?: boolean;
  } = {},
): Promise<ContratGenereDTO> {
  return api(`${BASE}/${templateId}/generer/${employeId}`, {
    method: "POST",
    body: {
      overrides: payload.overrides ?? {},
      generer_pdf: payload.generer_pdf ?? true,
      sauvegarder: payload.sauvegarder ?? true,
    },
  });
}

// ── DOWNLOADS ────────────────────────────────────────────────────────────

/** GET /contrats/{contrat_id}/download/docx */
export function contratDownloadDocx(contratId: string) {
  return downloadBlob(`${BASE}/contrats/${contratId}/download/docx`);
}

/** GET /contrats/{contrat_id}/download/pdf */
export function contratDownloadPdf(contratId: string) {
  return downloadBlob(`${BASE}/contrats/${contratId}/download/pdf`);
}

/** GET /{template_id}/download/docx-modele — DOCX annoté. */
export function templateDownloadDocxModele(templateId: string) {
  return downloadBlob(`${BASE}/${templateId}/download/docx-modele`);
}

/** GET /{template_id}/download/original — DOCX original. */
export function templateDownloadOriginal(templateId: string) {
  return downloadBlob(`${BASE}/${templateId}/download/original`);
}

// ── CONTRATS GÉNÉRÉS ───────────────────────────────────────────────────────

/** GET /employes/{employe_id}/contrats (tâche Celery, poll auto). */
export async function contratsEmploye(employeId: string): Promise<ContratGenereDTO[]> {
  return api(`${BASE}/employes/${employeId}/contrats`);
}

/** GET /employes/{employe_id}/contrats-sync — réponse directe. */
export async function contratsEmployeSync(employeId: string): Promise<ContratGenereDTO[]> {
  return api(`${BASE}/employes/${employeId}/contrats-sync`, { rawJson: true });
}

/** GET /contrats/{contrat_id} — détail (réponse directe). */
export async function contratDetail(contratId: string): Promise<ContratGenereDTO> {
  return api(`${BASE}/contrats/${contratId}`, { rawJson: true });
}

/** POST /contrats/{contrat_id}/attacher/{employe_id} (tâche Celery, poll auto). */
export async function contratAttacher(
  contratId: string,
  employeId: string,
): Promise<ContratGenereDTO> {
  return api(`${BASE}/contrats/${contratId}/attacher/${employeId}`, {
    method: "POST",
  });
}

/** DELETE /contrats/{contrat_id} — 204. */
export async function contratDelete(contratId: string): Promise<void> {
  await api(`${BASE}/contrats/${contratId}`, { method: "DELETE", rawJson: true });
}

// ── ROUTES COMPLÉMENTAIRES ────────────────────────────────────────────────

/** GET /meta/categories */
export async function metaCategories(): Promise<{
  categories: { code: string; libelle: string }[];
}> {
  return api(`${BASE}/meta/categories`, { rawJson: true });
}

/** GET /{template_id}/previsualiser?employe_id= (tâche Celery, poll auto). */
export async function templatePrevisualiserQuery(
  templateId: string,
  employeId: string,
): Promise<Record<string, any>> {
  return api(`${BASE}/${templateId}/previsualiser`, {
    query: { employe_id: employeId },
  });
}

/** POST /{template_id}/previsualiser?employe_id= (tâche Celery, poll auto). */
export async function templatePrevisualiserPostQuery(
  templateId: string,
  employeId: string,
  overrides: Record<string, string> = {},
): Promise<Record<string, any>> {
  return api(`${BASE}/${templateId}/previsualiser`, {
    method: "POST",
    query: { employe_id: employeId },
    body: { overrides },
  });
}

/** GET /{template_id}/historique */
export async function templateHistorique(
  templateId: string,
  limit = 100,
): Promise<{ historique: any[]; total: number }> {
  return api(`${BASE}/${templateId}/historique`, {
    query: { limit },
    rawJson: true,
  });
}

/** GET /{template_id}/documents */
export async function templateDocuments(templateId: string): Promise<{
  documents: {
    type: string;
    nom?: string;
    taille?: number;
    url_download: string;
  }[];
}> {
  return api(`${BASE}/${templateId}/documents`, { rawJson: true });
}

/** POST /{template_id}/generer?employe_id= (tâche Celery, poll auto). */
export async function templateGenererContratQuery(
  templateId: string,
  employeId: string,
  payload: {
    overrides?: Record<string, string>;
    generer_pdf?: boolean;
    sauvegarder?: boolean;
  } = {},
): Promise<ContratGenereDTO> {
  return api(`${BASE}/${templateId}/generer`, {
    method: "POST",
    query: { employe_id: employeId },
    body: {
      overrides: payload.overrides ?? {},
      generer_pdf: payload.generer_pdf ?? true,
      sauvegarder: payload.sauvegarder ?? true,
    },
  });
}

/** GET /{template_id}/variables-positions */
export async function templateVariablesPositions(templateId: string): Promise<{
  variables_positions: any;
}> {
  return api(`${BASE}/${templateId}/variables-positions`, { rawJson: true });
}

/** POST /{template_id}/apercu-visuel?employe_id= — renvoie un DOCX (blob inline). */
export function templateApercuVisuel(
  templateId: string,
  employeId: string,
  overrides: Record<string, string> = {},
): Promise<{ blob: Blob; filename: string }> {
  // POST avec corps JSON → on utilise fetch direct pour récupérer le blob
  return apercuVisuelPost(templateId, employeId, overrides);
}

async function apercuVisuelPost(
  templateId: string,
  employeId: string,
  overrides: Record<string, string>,
): Promise<{ blob: Blob; filename: string }> {
  const url = new URL(
    `${BASE}/${templateId}/apercu-visuel`,
    API_BASE || window.location.origin,
  );
  url.searchParams.set("employe_id", employeId);

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const t = getToken();
  if (t) headers["Authorization"] = `Bearer ${t}`;

  const res = await fetch(url.toString(), {
    method: "POST",
    headers,
    body: JSON.stringify({ overrides }),
    credentials: "include",
  });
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
  const filename = match ? match[1] : "apercu.docx";
  return { blob: await res.blob(), filename };
}