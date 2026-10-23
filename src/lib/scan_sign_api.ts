import { api } from "@/lib/api";

const BASE = "/api/scanned-elements";

// ── Types ────────────────────────────────────────────────────────────────
export type TypeImage = "signature" | "tampon" | string;
export type CouleurTampon = "auto" | "bleu" | "rouge" | "noir" | string;

export interface ScannedElementListItem {
  id: string;
  entreprise_id: string;
  type_image: string;
  type_detecte: string;
  largeur_px: number;
  hauteur_px: number;
  taille_ko: number;
  format: string;
  notes?: string | null;
  employe_id?: string | null;
  created_at: string;
  apercu_b64?: string | null;
}

export interface TraitementPayload {
  /** Image en base64 (PNG, JPEG, etc.) */
  image_b64: string;
  /** Type : 'signature' ou 'tampon' */
  type_image: TypeImage;
  /** Couleur du tampon : auto, bleu, rouge, noir */
  couleur_tampon?: CouleurTampon;
  /** Options de traitement (seuils, etc.) */
  options?: Record<string, any> | null;
}

export interface SavePayload {
  /** ID de l'employé concerné */
  employe_id: string;
  /** Image brute en base64 */
  image_b64: string;
  /** Type : 'signature' ou 'tampon' */
  type_image: TypeImage;
  /** Couleur du tampon */
  couleur_tampon?: CouleurTampon;
  /** Options de traitement */
  options?: Record<string, any> | null;
  /** Notes éventuelles */
  notes?: string | null;
}

export interface TraitementResult {
  /** Image traitée en base64 */
  image_traitee_b64?: string;
  /** Aperçu en base64 */
  apercu_b64?: string;
  [key: string]: any;
}

export interface SaveResult {
  id?: string;
  entreprise_id?: string;
  employe_id?: string;
  type_image?: TypeImage;
  [key: string]: any;
}

// ── ENDPOINTS ──────────────────────────────────────────────────────────────

/**
 * POST /traiter — nettoie une image numérisée (signature ou tampon) SANS
 * l'enregistrer. Retourne les versions traitée et aperçu en base64.
 * (tâche Celery, poll auto)
 */
export async function scannedElementTraiter(
  payload: TraitementPayload,
): Promise<TraitementResult> {
  return api(`${BASE}/traiter`, {
    method: "POST",
    body: {
      image_b64: payload.image_b64,
      type_image: payload.type_image,
      couleur_tampon: payload.couleur_tampon ?? "auto",
      options: payload.options ?? null,
    },
  });
}

/**
 * POST /save — traite l'image puis l'enregistre en base de données.
 * L'entreprise_id est déduit du token côté serveur.
 * (tâche Celery, poll auto)
 */
export async function scannedElementSave(
  payload: SavePayload,
): Promise<SaveResult> {
  return api(`${BASE}/save`, {
    method: "POST",
    body: {
      employe_id: payload.employe_id,
      image_b64: payload.image_b64,
      type_image: payload.type_image,
      couleur_tampon: payload.couleur_tampon ?? "auto",
      options: payload.options ?? null,
      notes: payload.notes ?? null,
    },
  });
}




export async function getScannedElements(
  type_image?: string,
): Promise<ScannedElementListItem[]> {
  return api(`${BASE}/`, {
    query: type_image ? { type_image } : undefined,
  });
}