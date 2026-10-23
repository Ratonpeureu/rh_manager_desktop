// affectations_api.ts — client pour le router /api/affectations
import { api } from "../api";

const BASE = "/api/affectations";

// ── Types ────────────────────────────────────────────────────────────────
export interface AffectationDTO {
  id: string;
  entreprise_id: string;
  employe_id: string;
  structure_id: string;
  type_affectation: string;
  poste_occupe?: string;
  date_debut: string;
  date_fin?: string | null;
  actif: boolean;
  reference_acte?: string | null;
  note?: string | null;
  created_by?: string;
  structure_intitule?: string;
  structure_sigle?: string;
  structure_code?: string;
  poste?: Record<string, any> | null;
  [key: string]: any;
}

export interface HistoriqueAffectationsResponse {
  employe_id: string;
  nb_affectations: number;
  historique: AffectationDTO[];
}

export interface AffectationCouranteResponse {
  employe_id: string;
  affectation: AffectationDTO | null;
}

export interface TransfertRequest {
  employe_id: string;
  structure_source_id?: string | null;
  structure_dest_id: string;
  poste_occupe?: string;
  date_transfert: string;
  reference_acte?: string | null;
  note?: string | null;
}

export interface TransfertResult {
  ok: boolean;
  employe_id: string;
  structure_source: string;
  structure_dest: string;
  date_transfert: string;
  nouvelle_affectation_id: string;
}

export interface StatsStructureResponse {
  structure_id: string;
  nb_agents_actifs: number;
  nb_mouvements_total: number;
  par_type_affectation: Record<string, number>;
  par_type_contrat: Record<string, number>;
  nb_postes_total: number;
  nb_postes_vacants: number;
  nb_postes_occupes: number;
}

export interface AnnuaireAgent {
  matricule: string;
  prenom: string;
  nom: string;
  fonction?: string;
  email_interne?: string;
  telephone?: string;
  mode_travail?: string;
  structure_id: string;
  structure_code: string;
  structure_intitule: string;
  structure_sigle: string;
  poste_occupe?: string;
  type_affectation: string;
  date_debut: string;
}

export interface AnnuaireResponse {
  total: number;
  agents: AnnuaireAgent[];
}

// ── 1. HISTORIQUE D'UN AGENT ────────────────────────────────────────────

/** GET /agent/{employe_id}/historique */
export async function affectationsHistoriqueAgent(
  employeId: string,
  inclureInactifs = true,
): Promise<HistoriqueAffectationsResponse> {
  return api(`${BASE}/agent/${employeId}/historique`, {
    query: { inclure_inactifs: inclureInactifs },
    rawJson: true,
  });
}

/** GET /agent/{employe_id}/courante */
export async function affectationCourante(
  employeId: string,
): Promise<AffectationCouranteResponse> {
  return api(`${BASE}/agent/${employeId}/courante`, { rawJson: true });
}

// ── 2. TRANSFERT ─────────────────────────────────────────────────────────

/** POST /transfert?created_by= */
export async function transfertAgent(
  body: TransfertRequest,
  createdBy = "",
): Promise<TransfertResult> {
  return api(`${BASE}/transfert`, {
    method: "POST",
    query: { created_by: createdBy },
    body: {
      employe_id: body.employe_id,
      structure_source_id: body.structure_source_id ?? null,
      structure_dest_id: body.structure_dest_id,
      poste_occupe: body.poste_occupe ?? "",
      date_transfert: body.date_transfert,
      reference_acte: body.reference_acte ?? null,
      note: body.note ?? null,
    },
    rawJson: true,
  });
}

// ── 3. STATISTIQUES PAR STRUCTURE ─────────────────────────────────────────

/** GET /structure/{structure_id}/stats?recursif= */
export async function statsAffectationsStructure(
  structureId: string,
  recursif = false,
): Promise<StatsStructureResponse> {
  return api(`${BASE}/structure/${structureId}/stats`, {
    query: { recursif },
    rawJson: true,
  });
}

// ── 4. ANNUAIRE / CARTE DES AGENTS ─────────────────────────────────────────

/** GET /annuaire */
export async function annuaireAgents(opts: {
  structure_id?: string;
  dec_id?: string;
  type_affectation?: string;
  fonction?: string;
  actif_only?: boolean;
} = {}): Promise<AnnuaireResponse> {
  return api(`${BASE}/annuaire`, {
    query: {
      structure_id: opts.structure_id,
      dec_id: opts.dec_id,
      type_affectation: opts.type_affectation,
      fonction: opts.fonction,
      actif_only: opts.actif_only ?? true,
    },
    rawJson: true,
  });
}