// dac_api.ts — client pour le router /api/org/dac (DAC / ASTC)
import { api } from "../api";

const BASE = "/api/org/dac";

// ── Types ────────────────────────────────────────────────────────────────
export interface DacDTO {
  id: string;
  entreprise_id: string;
  code: string;
  intitule: string;
  region?: string;
  type_centre?: string;
  chef_centre_id?: string | null;
  chef_adjoint_id?: string | null;
  structure_parent_id?: string | null;
  actif: boolean;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
  [key: string]: any;
}

export interface DacAgent {
  matricule: string;
  nom: string;
  fonction?: string;
  est_chef: boolean;
  est_adjoint: boolean;
}

export interface DacDetail extends DacDTO {
  sous_structures: Record<string, any>[];
  nb_agents: number;
  agents: DacAgent[];
}

export interface DacCreateRequest {
  code: string;
  intitule: string;
  region?: string;
  type_centre?: string;
  chef_centre_id?: string | null;
  chef_adjoint_id?: string | null;
  structure_parent_id?: string | null;
  [key: string]: any;
}

export type DacUpdateRequest = Partial<DacCreateRequest>;

export interface StructureDecRequest {
  code: string;
  intitule?: string;
  parent_id?: string | null;
  ordre?: number;
  [key: string]: any;
}

export interface AffectationDacRequest {
  employe_id: string;
  role: "chef" | "adjoint" | "agent" | string;
  date_debut?: string;
  date_fin?: string | null;
  reference_acte?: string | null;
}

// ── DAC — CRUD ──────────────────────────────────────────────────────────────

/** POST /?created_by= */
export async function dacCreate(
  body: DacCreateRequest,
  createdBy = "",
): Promise<DacDTO> {
  return api(`${BASE}/`, {
    method: "POST",
    query: { created_by: createdBy },
    body,
    rawJson: true,
  });
}

/** GET / */
export async function dacList(opts: {
  region?: string;
  type_centre?: string;
  actif_only?: boolean;
} = {}): Promise<DacDTO[]> {
  return api(`${BASE}/`, {
    query: {
      region: opts.region,
      type_centre: opts.type_centre,
      actif_only: opts.actif_only ?? true,
    },
    rawJson: true,
  });
}

/** GET /{dec_id} — détail avec sous-structures et agents. */
export async function dacGet(decId: string): Promise<DacDetail> {
  return api(`${BASE}/${decId}`, { rawJson: true });
}

/** PUT /{dec_id} */
export async function dacUpdate(
  decId: string,
  body: DacUpdateRequest,
): Promise<DacDTO> {
  return api(`${BASE}/${decId}`, { method: "PUT", body, rawJson: true });
}

/** DELETE /{dec_id} — désactivation (soft delete). */
export async function dacDelete(decId: string): Promise<{ ok: boolean }> {
  return api(`${BASE}/${decId}`, { method: "DELETE", rawJson: true });
}

// ── Organigramme interne du DAC ─────────────────────────────────────────────

/** POST /{dec_id}/structures */
export async function dacStructureCreate(
  decId: string,
  body: StructureDecRequest,
): Promise<Record<string, any>> {
  return api(`${BASE}/${decId}/structures`, {
    method: "POST",
    body,
    rawJson: true,
  });
}

/** GET /{dec_id}/structures */
export async function dacStructuresList(
  decId: string,
): Promise<Record<string, any>[]> {
  return api(`${BASE}/${decId}/structures`, { rawJson: true });
}

// ── Affectations au DAC ──────────────────────────────────────────────────────

/** POST /{dec_id}/affecter */
export async function dacAffecterAgent(
  decId: string,
  body: AffectationDacRequest,
): Promise<{ ok: boolean; dec_id: string; employe_id: string; role: string }> {
  return api(`${BASE}/${decId}/affecter`, {
    method: "POST",
    body,
    rawJson: true,
  });
}

/** DELETE /{dec_id}/affecter/{employe_id} */
export async function dacRetirerAgent(
  decId: string,
  employeId: string,
): Promise<{ ok: boolean; employe_id: string; dec_id: string }> {
  return api(`${BASE}/${decId}/affecter/${employeId}`, {
    method: "DELETE",
    rawJson: true,
  });
}