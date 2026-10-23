// apposition_api.ts — client pour le router /api/apposition
import { api, ApiError, API_BASE, getToken } from "../api";

const BASE = "/api/apposition";

// ── helper téléchargement blob authentifié ──────────────────────────────
async function downloadBlob(
  path: string,
): Promise<{ blob: Blob; filename: string }> {
  const url = new URL(path, API_BASE || window.location.origin);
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
  const filename = match ? match[1] : "document.pdf";
  return { blob: await res.blob(), filename };
}

// ── Types ────────────────────────────────────────────────────────────────
export type DocType = "bulletin" | "contrat" | string;

/** Miroir de `Position` (Pydantic). Les valeurs par défaut sont appliquées . */
export interface Position {
  scan_id: string;
  page?: number;          // ≥ 1, défaut 1
  x_pct?: number;         // 0–100, défaut 0
  y_pct?: number;         // 0–100, défaut 0
  largeur_pct?: number;   // 1–80, défaut 15
  hauteur_pct?: number;   // 1–50, défaut 8
  rotation?: number;      // défaut 0
  opacite?: number;       // 0.1–1, défaut 1
  ordre_z?: number;       // ≥ 1, défaut 1
}

export interface ScannedElementDTO {
  id: string;
  type_image: string;
  type_detecte: string;
  apercu_b64?: string | null;
  image_b64?: string | null;
  largeur_px: number;
  hauteur_px: number;
  taille_ko: number;
  notes?: string | null;
  created_at?: string | null;
}

export interface ElementsMultiSignataire {
  signataire_id: string;
  elements: ScannedElementDTO[];
}

export interface RenduPagesResult {
  doc_type: string;
  doc_id: string;
  nb_pages: number;
  largeur_px: number;
  hauteur_px: number;
  dpi: number;
  pages: { page: number; image_b64: string }[];
}

export interface ApposerResult {
  doc_type: string;
  doc_id: string;
  taille_pdf: number;
  pdf_b64: string;
  sauvegarde: boolean;
}

export interface ApercuResult {
  apercu_b64: string;
}

/** `asdict(Reglages.depuis_env())`, mêmes clés que `reglages` / `reglages_signature`. */
export type ReglagesSignature = Record<string, number>;

/** Miroir de `SuggererPayload`. */
export interface SuggererPayload {
  /** rôle → ids de ScannedElement */
  signatures: Record<string, string[]>;
  reglages?: ReglagesSignature | null;
  roles_description?: Record<string, string> | null;
}

// ── Routes ───────────────────────────────────────────────────────────────

/** GET /signataires/{signataire_id}/elements (tâche Celery, poll auto). */
export async function appositionListerElements(
  signataireId: string,
): Promise<ScannedElementDTO[]> {
  return api(`${BASE}/signataires/${signataireId}/elements`);
}

/** POST /signataires/elements — plusieurs signataires (tâche Celery, poll auto). */
export async function appositionListerElementsMulti(
  signataireIds: string[],
): Promise<ElementsMultiSignataire[]> {
  return api(`${BASE}/signataires/elements`, {
    method: "POST",
    body: { signataire_ids: signataireIds },
  });
}

/** GET /{doc_type}/{doc_id}/pages — rend le PDF en images (tâche Celery). */
export async function appositionRendrePages(
  docType: DocType,
  docId: string,
  dpi = 150,
): Promise<RenduPagesResult> {
  return api(`${BASE}/${docType}/${docId}/pages`, { query: { dpi } });
}

/** POST /{doc_type}/{doc_id}/apposer — appose et génère le PDF final (tâche Celery). */
export async function appositionApposer(
  docType: DocType,
  docId: string,
  payload: { positions: Position[]; sauvegarder?: boolean },
): Promise<ApposerResult> {
  return api(`${BASE}/${docType}/${docId}/apposer`, {
    method: "POST",
    body: {
      positions: payload.positions,
      sauvegarder: payload.sauvegarder ?? true,
    },
  });
}

/** GET /{doc_type}/{doc_id}/download — PDF final apposé (blob). */
export function appositionDownload(docType: DocType, docId: string) {
  return downloadBlob(`${BASE}/${docType}/${docId}/download`);
}

/** POST /apercu — aperçu rapide d'une page (tâche Celery, poll auto). */
export async function appositionApercu(payload: {
  page_image_b64: string;
  positions_page: Position[];
}): Promise<ApercuResult> {
  return api(`${BASE}/apercu`, {
    method: "POST",
    body: {
      page_image_b64: payload.page_image_b64,
      positions_page: payload.positions_page,
    },
  });
}

/** GET /reglages — synchrone (pas de Celery) : proportions par défaut du backend. */
export async function appositionReglages(): Promise<ReglagesSignature> {
  return api(`${BASE}/reglages`, { rawJson: true });
}

/**
 * POST /{doc_type}/{doc_id}/suggerer — positions suggérées par l'IA (tâche Celery, poll auto).
 * La forme du résultat est définie par `apposition_suggerer_task`, que je n'ai pas vu :
 * le type de retour reste générique en attendant.
 */
export async function appositionSuggerer<T = unknown>(
  docType: DocType,
  docId: string,
  payload: SuggererPayload,
): Promise<T> {
  return api(`${BASE}/${docType}/${docId}/suggerer`, {
    method: "POST",
    body: {
      signatures: payload.signatures,
      reglages: payload.reglages ?? null,
      roles_description: payload.roles_description ?? null,
    },
  });
}