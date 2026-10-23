// org_api.ts — client pour le router /api/org (organigramme avancé)
import { api } from "../api";

const BASE = "/api/org";

// ── Types ────────────────────────────────────────────────────────────────
export interface PresenceStats {
  total: number;
  presents: number;
  absents: number;
  off_planning: number;
  taux_presence: number;
}

export interface StructureNode {
  id: string;
  code: string;
  sigle?: string;
  intitule: string;
  type_structure_code?: string;
  parent_id?: string | null;
  profondeur: number;
  chemin?: string;
  presence?: PresenceStats;
  enfants?: StructureNode[];
  [key: string]: any;
}

export interface ArbrePresenceResponse {
  date: string;
  organigramme: StructureNode[];
  dac: {
    dec_id: string;
    code: string;
    intitule: string;
    region?: string;
    type_centre?: string;
    presence: PresenceStats;
  }[];
}

export interface StructureCreateRequest {
  code: string;
  intitule: string;
  sigle?: string;
  type_structure_code?: string;
  parent_id?: string | null;
  ordre?: number;
  attributs?: Record<string, any>;
  [key: string]: any;
}

export type StructureUpdateRequest = Partial<StructureCreateRequest>;

export interface ConfigOrgRequest {
  [key: string]: any;
}

export interface TypeStructureRequest {
  code: string;
  libelle?: string;
  niveau_hierarchique?: number;
  ordre_affichage?: number;
  [key: string]: any;
}

// ══ helper date ══════════════════════════════════════════════════════════
function isoDate(d?: string | Date): string | undefined {
  if (!d) return undefined;
  return d instanceof Date ? d.toISOString().slice(0, 10) : d;
}

// ── 1. ARBRE AVEC PRÉSENCE ─────────────────────────────────────────────────

/** GET /arbre/presence */
export async function orgArbrePresence(opts: {
  date?: string | Date;
  profondeur_max?: number;
  inclure_inactifs?: boolean;
} = {}): Promise<ArbrePresenceResponse> {
  return api(`${BASE}/arbre/presence`, {
    query: {
      date: isoDate(opts.date),
      profondeur_max: opts.profondeur_max ?? 10,
      inclure_inactifs: opts.inclure_inactifs ?? false,
    },
    rawJson: true,
  });
}

// ── 2. DÉTAIL D'UNE STRUCTURE ────────────────────────────────────────────────

/** GET /structures/{structure_id}/detail */
export async function orgStructureDetail(
  structureId: string,
  dateParam?: string | Date,
): Promise<Record<string, any>> {
  return api(`${BASE}/structures/${structureId}/detail`, {
    query: { date: isoDate(dateParam) },
    rawJson: true,
  });
}

/** GET /structures/{structure_id}/chemin — breadcrumb. */
export async function orgStructureChemin(structureId: string): Promise<{
  structure_id: string;
  chemin: { id: string; code: string; sigle?: string; intitule: string }[];
}> {
  return api(`${BASE}/structures/${structureId}/chemin`, { rawJson: true });
}

// ── PRÉSENCE JOURNALIÈRE ─────────────────────────────────────────────────────

/** GET /jour/global */
export async function orgJourGlobal(dateParam?: string | Date) {
  return api(`${BASE}/jour/global`, {
    query: { date: isoDate(dateParam) },
    rawJson: true,
  });
}

/** GET /jour/dac — tous les DAC. */
export async function orgJourTousDac(dateParam?: string | Date) {
  return api(`${BASE}/jour/dac`, {
    query: { date: isoDate(dateParam) },
    rawJson: true,
  });
}

/** GET /jour/dac/{dec_id} */
export async function orgJourDac(decId: string, dateParam?: string | Date) {
  return api(`${BASE}/jour/dac/${decId}`, {
    query: { date: isoDate(dateParam) },
    rawJson: true,
  });
}

/** GET /jour/structure/{structure_id} */
export async function orgJourStructure(
  structureId: string,
  opts: { date?: string | Date; recursif?: boolean } = {},
) {
  return api(`${BASE}/jour/structure/${structureId}`, {
    query: { date: isoDate(opts.date), recursif: opts.recursif ?? true },
    rawJson: true,
  });
}

// ── SUIVI MENSUEL ────────────────────────────────────────────────────────────

/** GET /mensuel/global */
export async function orgMensuelGlobal(annee: number, mois: number) {
  return api(`${BASE}/mensuel/global`, {
    query: { annee, mois },
    rawJson: true,
  });
}

/** GET /mensuel/dac/{dec_id} */
export async function orgMensuelDac(decId: string, annee: number, mois: number) {
  return api(`${BASE}/mensuel/dac/${decId}`, {
    query: { annee, mois },
    rawJson: true,
  });
}

/** GET /mensuel/structure/{structure_id} */
export async function orgMensuelStructure(
  structureId: string,
  annee: number,
  mois: number,
  recursif = true,
) {
  return api(`${BASE}/mensuel/structure/${structureId}`, {
    query: { annee, mois, recursif },
    rawJson: true,
  });
}

/** GET /mensuel/agent/{employe_id} */
export async function orgMensuelAgent(
  employeId: string,
  annee: number,
  mois: number,
) {
  return api(`${BASE}/mensuel/agent/${employeId}`, {
    query: { annee, mois },
    rawJson: true,
  });
}

/** POST /recalculer/{pointage_id} */
export async function orgRecalculer(pointageId: string) {
  return api(`${BASE}/recalculer/${pointageId}`, {
    method: "POST",
    rawJson: true,
  });
}

/** GET /hs/{employe_id}/{periode} — cumul heures sup. */
export async function orgHeuresSup(
  employeId: string,
  periode: string,
): Promise<{ employe_id: string; periode: string; total_hs: number }> {
  return api(`${BASE}/hs/${employeId}/${periode}`, { rawJson: true });
}

// ── CONFIGURATION ORGANIGRAMME ───────────────────────────────────────────────

/** GET / — config organigramme. */
export async function orgGetConfig(): Promise<Record<string, any>> {
  return api(`${BASE}/`, { rawJson: true });
}

/** PUT /?updated_by= */
export async function orgUpdateConfig(
  body: ConfigOrgRequest,
  updatedBy = "",
): Promise<Record<string, any>> {
  return api(`${BASE}/`, {
    method: "PUT",
    query: { updated_by: updatedBy },
    body,
    rawJson: true,
  });
}

/** POST /seed?created_by= — initialisation. */
export async function orgSeed(createdBy = "system") {
  return api(`${BASE}/seed`, {
    method: "POST",
    query: { created_by: createdBy },
    rawJson: true,
  });
}

// ── CRUD STRUCTURES ──────────────────────────────────────────────────────────

/** GET /arbre */
export async function orgArbre(opts: {
  profondeur_max?: number;
  inclure_inactifs?: boolean;
} = {}): Promise<StructureNode[]> {
  return api(`${BASE}/arbre`, {
    query: {
      profondeur_max: opts.profondeur_max ?? 10,
      inclure_inactifs: opts.inclure_inactifs ?? false,
    },
    rawJson: true,
  });
}

/** POST /new_noeud?created_by= */
export async function orgCreerStructure(
  body: StructureCreateRequest,
  createdBy = "",
): Promise<Record<string, any>> {
  return api(`${BASE}/new_noeud`, {
    method: "POST",
    query: { created_by: createdBy },
    body,
    rawJson: true,
  });
}

/** GET /structures */
export async function orgListStructures(opts: {
  parent_id?: string;
  type_code?: string;
  profondeur?: number;
  actif_only?: boolean;
} = {}): Promise<Record<string, any>[]> {
  return api(`${BASE}/structures`, {
    query: {
      parent_id: opts.parent_id,
      type_code: opts.type_code,
      profondeur: opts.profondeur,
      actif_only: opts.actif_only ?? true,
    },
    rawJson: true,
  });
}

/** GET /structures/{structure_id} */
export async function orgGetStructure(
  structureId: string,
): Promise<Record<string, any>> {
  return api(`${BASE}/structures/${structureId}`, { rawJson: true });
}

/** PUT /structures/{structure_id}?created_by= */
export async function orgUpdateStructure(
  structureId: string,
  body: StructureUpdateRequest,
  createdBy = "",
): Promise<Record<string, any>> {
  return api(`${BASE}/structures/${structureId}`, {
    method: "PUT",
    query: { created_by: createdBy },
    body,
    rawJson: true,
  });
}

/** POST /structures/{structure_id}/deplacer?created_by= */
export async function orgDeplacerStructure(
  structureId: string,
  nouveauParentId: string | null,
  createdBy = "",
): Promise<Record<string, any>> {
  return api(`${BASE}/structures/${structureId}/deplacer`, {
    method: "POST",
    query: { created_by: createdBy },
    body: { nouveau_parent_id: nouveauParentId },
    rawJson: true,
  });
}

/** DELETE /structures/{structure_id}?motif=&created_by= */
export async function orgSupprimerStructure(
  structureId: string,
  opts: { motif?: string; created_by?: string } = {},
): Promise<{ ok: boolean; message: string }> {
  return api(`${BASE}/structures/${structureId}`, {
    method: "DELETE",
    query: { motif: opts.motif ?? "", created_by: opts.created_by ?? "" },
    rawJson: true,
  });
}

/** GET /structures/{structure_id}/agents */
export async function orgAgentsStructure(
  structureId: string,
  recursif = false,
): Promise<Record<string, any>> {
  return api(`${BASE}/structures/${structureId}/agents`, {
    query: { recursif },
    rawJson: true,
  });
}

/** GET /structures/{structure_id}/historique */
export async function orgHistoriqueStructure(
  structureId: string,
): Promise<Record<string, any>[]> {
  return api(`${BASE}/structures/${structureId}/historique`, { rawJson: true });
}

// ── TYPES DE STRUCTURES ──────────────────────────────────────────────────────

/** POST /types?created_by= */
export async function orgCreerTypeStructure(
  body: TypeStructureRequest,
  createdBy = "",
): Promise<Record<string, any>> {
  return api(`${BASE}/types`, {
    method: "POST",
    query: { created_by: createdBy },
    body,
    rawJson: true,
  });
}

/** GET /types */
export async function orgListTypesStructures(
  actifOnly = true,
): Promise<Record<string, any>[]> {
  return api(`${BASE}/types`, {
    query: { actif_only: actifOnly },
    rawJson: true,
  });
}

/** PUT /types/{type_id} */
export async function orgUpdateTypeStructure(
  typeId: string,
  body: Record<string, any>,
): Promise<Record<string, any>> {
  return api(`${BASE}/types/${typeId}`, {
    method: "PUT",
    body,
    rawJson: true,
  });
}

/** DELETE /types/{type_id} */
export async function orgDesactiverType(
  typeId: string,
): Promise<{ ok: boolean; message: string }> {
  return api(`${BASE}/types/${typeId}`, { method: "DELETE", rawJson: true });
}

// ── POSTES & GRADES ──────────────────────────────────────────────────────────

/** GET /postes */
export async function orgListPostes(opts: {
  actif_only?: boolean;
  structure_id?: string;
} = {}): Promise<Record<string, any>[]> {
  return api(`${BASE}/postes`, {
    query: {
      actif_only: opts.actif_only ?? true,
      structure_id: opts.structure_id,
    },
    rawJson: true,
  });
}

/** GET /grades */
export async function orgListGrades(
  actifOnly = true,
): Promise<Record<string, any>[]> {
  return api(`${BASE}/grades`, {
    query: { actif_only: actifOnly },
    rawJson: true,
  });
}