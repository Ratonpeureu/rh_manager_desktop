import { api, buildUrl, getToken, ApiError } from "./api";

// ── Types (calqués sur les Pydantic Schemas du router) ──────────────────

export type CompteurWorkflow = {
  total: number;
  en_attente: number;
  approuve: number;
  rejete: number;
};

export type DemandeRHItem = {
  id: string;
  employe_id: string;
  employe_nom: string;
  employe_matricule: string;
  employe_poste?: string | null;
  employe_departement?: string | null;
  type_demande: string;
  label: string;
  workflow: string;
  statut: string;
  date_debut?: string | null;
  date_fin?: string | null;
  description?: string | null;
  reponse?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  a_template: boolean;
  justificatif_requis: boolean;
  delai_rh_jours: number;
};

export type ListeDemandesRHOut = {
  total: number;
  en_attente: number;
  compteurs_workflow: Record<string, CompteurWorkflow>;
  demandes: DemandeRHItem[];
};

export type DemandeRHDetailOut = {
  id: string;
  employe_id: string;
  employe_nom: string;
  employe_matricule: string;
  employe_poste?: string | null;
  employe_departement?: string | null;
  type_demande: string;
  label: string;
  workflow: string;
  statut: string;
  date_debut?: string | null;
  date_fin?: string | null;
  description?: string | null;
  reponse?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  a_template: boolean;
  justificatif_requis: boolean;
  delai_rh_jours: number;
  solde_conge?: Record<string, any> | null;
  document_disponible: boolean;
  justificatif_present: boolean;
  justificatif_nom?: string | null;
};

export type TraiterDemandePayload = {
  action: string; // 'approuver' | 'rejeter'
  reponse?: string;
};

export type TraitementDemandeOut = {
  id: string;
  statut: string;
  reponse: string;
  traite_par: string;
  message: string;
  demande_conge_id?: string | null;
  resultat_conge?: Record<string, any> | null;
};

export type ApercuOut = {
  a_document: boolean;
  apercu_b64?: string | null;
  message?: string | null;
};

export type TypeDemandeInfo = {
  label: string;
  workflow: string;
  justificatif_requis: boolean;
  delai_rh_jours: number;
};

// ── 1. Catalogue des types de demandes ──────────────────────────────────
// GET /api/demandes-rh/types  →  Record<code, TypeDemandeInfo>
export async function demandesRhTypes(): Promise<Record<string, TypeDemandeInfo>> {
  return api("/api/demandes-rh/types");
}

// ── 2. Liste (vue RH de toutes les demandes) ────────────────────────────
// GET /api/demandes-rh/  →  ListeDemandesRHOut
export async function listerDemandesRh(params: {
  workflow?: string;
  statut?: string;
  type_demande?: string;
  employe_id?: string;
  du?: string; // YYYY-MM-DD
  au?: string; // YYYY-MM-DD
} = {}): Promise<ListeDemandesRHOut> {
  return api("/api/demandes-rh/", {
    query: {
      workflow: params.workflow,
      statut: params.statut,
      type_demande: params.type_demande,
      employe_id: params.employe_id,
      du: params.du,
      au: params.au,
    },
  });
}

// ── 3. Détail d'une demande ─────────────────────────────────────────────
// GET /api/demandes-rh/{demande_id}  →  DemandeRHDetailOut
export async function getDemandeRhDetail(
  demandeId: string,
): Promise<DemandeRHDetailOut> {
  return api(`/api/demandes-rh/${demandeId}`);
}

// ── 3b. Aperçu (PNG base64) du document généré ──────────────────────────
// GET /api/demandes-rh/{demande_id}/apercu  →  ApercuOut
export async function getApercuDemandeRh(
  demandeId: string,
): Promise<ApercuOut> {
  return api(`/api/demandes-rh/${demandeId}/apercu`);
}

// ── 3c. Téléchargement du document (DOCX ou PDF) ────────────────────────
// GET /api/demandes-rh/{demande_id}/document?format=docx|pdf  →  binaire
// Le backend renvoie un Response binaire (pas de JSON) : on utilise fetch
// directement, comme repertoireExportExcel dans api.ts.
export async function telechargerDocumentDemandeRh(
  demandeId: string,
  format: "docx" | "pdf" = "docx",
): Promise<{ blob: Blob; filename: string }> {
  const t = getToken();
  const headers: Record<string, string> = {};
  if (t) headers["Authorization"] = `Bearer ${t}`;

  const res = await fetch(
    buildUrl(`/api/demandes-rh/${demandeId}/document`, { format }),
    { headers, credentials: "include" },
  );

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
  const filename = match ? match[1] : `demande_${demandeId}.${format}`;

  return { blob: await res.blob(), filename };
}

// ── 4. Traitement (approbation / rejet) ─────────────────────────────────
// POST /api/demandes-rh/{demande_id}/traiter  →  TraitementDemandeOut
export async function traiterDemandeRh(
  demandeId: string,
  payload: TraiterDemandePayload,
): Promise<TraitementDemandeOut> {
  return api(`/api/demandes-rh/${demandeId}/traiter`, {
    method: "POST",
    body: {
      action: payload.action,
      reponse: payload.reponse ?? "",
    },
  });
}

// ── Helper de téléchargement (même logique que saveBlob) ────────────────
export function saveBlob(res: { blob: Blob; filename: string }) {
  const url = URL.createObjectURL(res.blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = res.filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}




export async function telechargerJustificatifDemandeRh(
  demandeId: string,
): Promise<{ blob: Blob; filename: string }> {
  const token = getToken();
  const headers: Record<string, string> = {};

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(
    buildUrl(`/api/demandes-rh/${encodeURIComponent(demandeId)}/justificatif`),
    {
      headers,
      credentials: 'include',
    },
  );

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));

    throw new ApiError(
      data.detail || data.message || `Erreur ${res.status}`,
      res.status,
      data,
    );
  }

  const contentDisposition = res.headers.get('content-disposition') || '';
  const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/i);

  return {
    blob: await res.blob(),
    filename: filenameMatch?.[1] || `justificatif_${demandeId}`,
  };
}





// ═══════════════════════════════════════════════════════════════════
//  CONFIG TEMPLATES PAR TYPE DE DEMANDE
// ═══════════════════════════════════════════════════════════════════

export type ConfigTemplatePayload = {
  template_id: string | null;
  generer_pdf?: boolean;
  apposer_signature_rh?: boolean;
  nom_fichier_pattern?: string | null;
  actif?: boolean;
};

export type ConfigTemplateOut = {
  id: string;
  type_demande: string;
  type_label: string;
  workflow: string;
  template_id: string | null;
  template_nom: string | null;
  generer_pdf: boolean;
  apposer_signature_rh: boolean;
  nom_fichier_pattern: string | null;
  actif: boolean;
  updated_at: string | null;
};

export async function listerConfigTemplates(): Promise<ConfigTemplateOut[]> {
  return api("/api/demandes-rh/config-templates");
}

export async function upsertConfigTemplate(
  typeDemande: string,
  payload: ConfigTemplatePayload,
): Promise<{ id: string; type_demande: string; template_id: string | null }> {
  return api(`/api/demandes-rh/config-templates/${typeDemande}`, {
    method: "PUT",
    body: payload,
  });
}

export async function supprimerConfigTemplate(typeDemande: string): Promise<void> {
  const token = getToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(
    buildUrl(`/api/demandes-rh/config-templates/${typeDemande}`),
    { method: "DELETE", headers, credentials: "include" },
  );
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new ApiError(data.detail || `Erreur ${res.status}`, res.status, data);
  }
}


// ═══════════════════════════════════════════════════════════════════
//  DEMANDES RH ÉMISES (RH → employé)
// ═══════════════════════════════════════════════════════════════════

export type TypeDemandeRHEmiseInfo = {
  label: string;
  delai_defaut: number;
};

export type DemandeRHEmiseItem = {
  id: string;
  type_demande: string;
  label: string;
  employe_id: string;
  employe_nom: string;
  employe_matricule: string;
  objet: string;
  statut: string;
  date_limite_reponse: string | null;
  created_at: string | null;
  reponse_employe: string | null;
  date_reponse: string | null;
};

export type ListeDemandesRHEmisesOut = {
  total: number;
  page: number;
  per_page: number;
  pages: number;
  demandes: DemandeRHEmiseItem[];
};

export type CreerDemandeRHPayload = {
  employe_id: string;
  type_demande: string;
  objet: string;
  message: string;
  contexte?: Record<string, any>;
  delai_reponse_jours?: number;
  notifie_email?: boolean;
};

export type DemandeRHCreeOut = {
  id: string;
  type_demande: string;
  label: string;
  employe_id: string;
  employe_nom: string;
  objet: string;
  message: string;
  statut: string;
  date_limite_reponse: string | null;
  delai_reponse_jours: number;
  template_utilise: string | null;
  a_document: boolean;
  document_b64: string | null;
  created_at: string | null;
};

export async function getTypesDemandesRHEmises(): Promise<Record<string, TypeDemandeRHEmiseInfo>> {
  return api("/api/demandes-rh/emises-types");
}

export async function creerDemandeRH(payload: CreerDemandeRHPayload): Promise<DemandeRHCreeOut> {
  return api("/api/demandes-rh/creer", {
    method: "POST",
    body: payload,
  });
}

export async function listerDemandesRHEmises(params: {
  statut?: string;
  employe_id?: string;
  type_demande?: string;
  page?: number;
  per_page?: number;
} = {}): Promise<ListeDemandesRHEmisesOut> {
  return api("/api/demandes-rh/emises", {
    query: {
      statut: params.statut,
      employe_id: params.employe_id,
      type_demande: params.type_demande,
      page: params.page ?? 1,
      per_page: params.per_page ?? 30,
    },
  });
}

export async function getDemandeRHEmiseDetail(demandeId: string): Promise<DemandeRHEmiseItem> {
  return api(`/api/demandes-rh/emises/${demandeId}`);
}










