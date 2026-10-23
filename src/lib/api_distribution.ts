import { api } from "./api";

// ══════════════════════════════════════════════════════════════════
//  TYPES
// ══════════════════════════════════════════════════════════════════

export type TypeActivite = "prime" | "materiel" | "avantage" | "autre" | string;

export type StatutActivite = "brouillon" | "en_cours" | "cloturee" | string;

export type TypeColonne = "text" | "number" | "date" | "boolean" | "select";

/** Champs agent standards disponibles côté backend (STANDARD_FIELDS) */
export type ChampAgentStandard =
  | "matricule"
  | "nom"
  | "prenom"
  | "poste"
  | "departement"
  | "type_contrat"
  | "telephone"
  | "email"
  | "date_embauche"
  | "date_naissance"
  | string;

/** Définition d'une colonne personnalisée (envoyée au backend) */
export interface ColonneConfigInput {
  code: string;
  label?: string;
  type?: TypeColonne;
  options?: string[] | null;
  valeur_defaut?: any;
  obligatoire?: boolean;
  ordre?: number;
}

/** Colonne personnalisée normalisée  (_valider_colonne) */
export interface ColonneConfig {
  code: string;
  label: string;
  type: TypeColonne;
  options?: string[] | null;
  valeur_defaut?: any;
  obligatoire: boolean;
  ordre: number;
}

/** Activité de distribution (ActiviteDistribution.model_dump) */
export interface ActiviteDistribution {
  id: string;
  entreprise_id: string;
  nom: string;
  description: string;
  type_activite: TypeActivite;
  date_activite?: string | null;
  statut: StatutActivite;
  colonnes_agent_affichees: ChampAgentStandard[];
  colonnes_config: ColonneConfig[];
  created_by: string;
  created_at?: string | null;
  updated_at?: string | null;
  // Ajoutés par lister_activites()
  nb_employes?: number;
  nb_valides?: number;
}

/** Ligne du tableau retournée par get_tableau_complet() */
export interface LigneTableau {
  employe_id: string;
  employe_actif: boolean | null;
  champs: Record<string, any>;
  valide: boolean;
  valide_par: string | null;
  date_validation: string | null;
  note: string | null;
}

/** Colonne agrégée (agent + custom) dans le tableau complet */
export interface ColonneTableau {
  code: string;
  label: string;
  type: string;
  source: "agent" | "custom";
  ordre: number;
  options?: string[] | null;
  valeur_defaut?: any;
  obligatoire?: boolean;
}

export interface TableauDistribution {
  activite: ActiviteDistribution;
  colonnes: ColonneTableau[];
  lignes: LigneTableau[];
  nb_employes: number;
  nb_valides: number;
}

/** Ligne brute (LigneDistribution.model_dump) */
export interface LigneDistribution {
  id: string;
  entreprise_id: string;
  activite_id: string;
  employe_id: string;
  valeurs_personnalisees: Record<string, any>;
  note?: string | null;
  valide: boolean;
  valide_par?: string | null;
  date_validation?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface AjouterEmployesResult {
  ajoutes: string[];
  deja_presents: string[];
  introuvables: string[];
}

export interface ValiderPlusieursResult {
  valides: string[];
  introuvables: string[];
}

// ══════════════════════════════════════════════════════════════════
//  1. CRUD ACTIVITÉ
// ══════════════════════════════════════════════════════════════════

/** POST /api/distributions/activites */
export async function distribCreerActivite(payload: {
  nom: string;
  description?: string;
  type_activite?: TypeActivite;
  date_activite?: string | null;
  colonnes_agent_affichees?: ChampAgentStandard[];
  colonnes_config?: ColonneConfigInput[];
}): Promise<ActiviteDistribution> {
  return api("/api/distributions/activites", {
    method: "POST",
    body: {
      nom: payload.nom,
      description: payload.description ?? "",
      type_activite: payload.type_activite ?? "autre",
      date_activite: payload.date_activite ?? null,
      colonnes_agent_affichees: payload.colonnes_agent_affichees ?? null,
      colonnes_config: payload.colonnes_config ?? null,
    },
  });
}

/** GET /api/distributions/activites */
export async function distribListerActivites(): Promise<ActiviteDistribution[]> {
  return api("/api/distributions/activites");
}

/** GET /api/distributions/activites/{activite_id} → tableau complet */
export async function distribGetTableau(
  activiteId: string,
): Promise<TableauDistribution> {
  return api(`/api/distributions/activites/${activiteId}`);
}

/** PUT /api/distributions/activites/{activite_id} */
export async function distribMettreAJourActivite(
  activiteId: string,
  updates: Partial<{
    nom: string;
    description: string;
    type_activite: TypeActivite;
    date_activite: string | null;
    statut: StatutActivite;
    colonnes_agent_affichees: ChampAgentStandard[];
  }>,
): Promise<ActiviteDistribution> {
  return api(`/api/distributions/activites/${activiteId}`, {
    method: "PUT",
    body: updates,
  });
}

/** DELETE /api/distributions/activites/{activite_id} */
export async function distribSupprimerActivite(
  activiteId: string,
): Promise<boolean> {
  return api(`/api/distributions/activites/${activiteId}`, {
    method: "DELETE",
  });
}

// ══════════════════════════════════════════════════════════════════
//  2. COLONNES PERSONNALISÉES
// ══════════════════════════════════════════════════════════════════

/** POST /api/distributions/activites/{activite_id}/colonnes */
export async function distribAjouterColonne(
  activiteId: string,
  colonne: ColonneConfigInput,
): Promise<ActiviteDistribution> {
  return api(`/api/distributions/activites/${activiteId}/colonnes`, {
    method: "POST",
    body: colonne,
  });
}

/** DELETE /api/distributions/activites/{activite_id}/colonnes/{code_colonne} */
export async function distribSupprimerColonne(
  activiteId: string,
  codeColonne: string,
): Promise<ActiviteDistribution> {
  return api(
    `/api/distributions/activites/${activiteId}/colonnes/${codeColonne}`,
    { method: "DELETE" },
  );
}

// ══════════════════════════════════════════════════════════════════
//  3. EMPLOYÉS (LIGNES DU TABLEAU)
// ══════════════════════════════════════════════════════════════════

/** POST /api/distributions/activites/{activite_id}/employes  (Body embed: employe_ids) */
export async function distribAjouterEmployes(
  activiteId: string,
  employeIds: string[],
): Promise<AjouterEmployesResult> {
  return api(`/api/distributions/activites/${activiteId}/employes`, {
    method: "POST",
    body: { employe_ids: employeIds },
  });
}

/** DELETE /api/distributions/activites/{activite_id}/employes/{employe_id} */
export async function distribRetirerEmploye(
  activiteId: string,
  employeId: string,
): Promise<boolean> {
  return api(
    `/api/distributions/activites/${activiteId}/employes/${employeId}`,
    { method: "DELETE" },
  );
}

/** PUT /api/distributions/activites/{activite_id}/employes/{employe_id} */
export async function distribMettreAJourLigne(
  activiteId: string,
  employeId: string,
  payload: { valeurs?: Record<string, any>; note?: string | null },
): Promise<LigneDistribution> {
  return api(
    `/api/distributions/activites/${activiteId}/employes/${employeId}`,
    {
      method: "PUT",
      body: {
        valeurs: payload.valeurs ?? {},
        note: payload.note ?? null,
      },
    },
  );
}

// ══════════════════════════════════════════════════════════════════
//  4. VALIDATION
// ══════════════════════════════════════════════════════════════════

/** POST /api/distributions/activites/{activite_id}/employes/{employe_id}/valider  (Body embed: valide) */
export async function distribValiderLigne(
  activiteId: string,
  employeId: string,
  valide = true,
): Promise<LigneDistribution> {
  return api(
    `/api/distributions/activites/${activiteId}/employes/${employeId}/valider`,
    {
      method: "POST",
      body: { valide },
    },
  );
}

/** POST /api/distributions/activites/{activite_id}/valider-lot  (Body embed: employe_ids) */
export async function distribValiderPlusieurs(
  activiteId: string,
  employeIds: string[],
): Promise<ValiderPlusieursResult> {
  return api(`/api/distributions/activites/${activiteId}/valider-lot`, {
    method: "POST",
    body: { employe_ids: employeIds },
  });
}

// ══════════════════════════════════════════════════════════════════
//  5. EXPORT EXCEL
// ══════════════════════════════════════════════════════════════════

/**
 * GET /api/distributions/activites/{activite_id}/export/excel
 * Le backend renvoie une tâche Celery dont le résultat est { xlsx_b64: "<base64>" }.
 * api() gère le polling automatiquement → on récupère directement l'objet résultat.
 */
export async function distribExportExcel(
  activiteId: string,
): Promise<{ xlsx_b64: string }> {
  return api(`/api/distributions/activites/${activiteId}/export/excel`);
}

/**
 * Récupère l'export puis déclenche le téléchargement du .xlsx dans le navigateur.
 * Réutilise le décodage base64 → Blob (identique à downloadBase64 de api.ts).
 */
export async function distribTelechargerExcel(
  activiteId: string,
  filename?: string,
): Promise<void> {
  const { xlsx_b64 } = await distribExportExcel(activiteId);

  const clean = xlsx_b64.startsWith("data:")
    ? xlsx_b64.split(",")[1]
    : xlsx_b64;
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

  const blob = new Blob([bytes], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download =
    filename ?? `distribution_${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}