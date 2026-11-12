import { api ,buildUrl,ApiError,getToken } from '@/lib/api'


// ═══════════════════════════════════════════════════════════════════════
// FACTURATION — via /api/facturation
// ═══════════════════════════════════════════════════════════════════════

export type TypeTiers = "client" | "fournisseur" | string;
export type StatutFacture = "brouillon" | "validee" | "partiellement_payee" | "payee" | "annulee" | string;
export type TypeDocumentFacture = "FAC" | "AVO" | "FAF" | "AVF" | string;

export interface Tiers {
  id: string; entreprise_id: string; type_tiers: TypeTiers; nom: string;
  raison_sociale?: string | null; ninea?: string | null; adresse: string; telephone: string; email: string;
  compte_tiers: string; actif: boolean; secteur?: string | null; categorie?: string | null;
  delai_paiement_jours?: number | null; avatar_b64?: string | null; photo_b64?: string | null;
  created_at?: string; updated_at?: string;
}
export type ModePaiement =
  | "virement"
  | "especes"
  | "cheque"
  | "mobile_money"
  | string;

// ── Modèles (reflètent le backend) ───────────────────────────────────

type EcheanceTone = 'overdue' | 'soon' | 'normal' | 'none';

function echeanceInfo(f: Facture): { tone: EcheanceTone; days: number | null; label: string } {
  if (!f.date_echeance) return { tone: 'none', days: null, label: '—' };

  // Le backend ne calcule statut_echeance que pour les factures "validee".
  // Pour les brouillons/payées/annulées, on affiche juste la date.
  if (f.statut_echeance === 'en_retard') {
    return { tone: 'overdue', days: f.jours_restants_echeance, label: f.date_echeance };
  }
  if (f.statut_echeance === 'echeance_proche') {
    return { tone: 'soon', days: f.jours_restants_echeance, label: f.date_echeance };
  }
  return { tone: 'normal', days: f.jours_restants_echeance, label: f.date_echeance };
}

export interface Tiers {
  id: string;
  entreprise_id: string;
  type_tiers: TypeTiers;
  nom: string;
  raison_sociale?: string | null;
  ninea?: string | null;
  adresse: string;
  telephone: string;
  email: string;
  compte_tiers: string;
  actif: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface LigneFacture {
  id?: string;
  facture_id?: string;
  ordre?: number;
  description: string;
  quantite: number;
  prix_unitaire_ht: number;
  taux_tva: number;
  compte_comptable: string;
  montant_ht?: number;
  montant_tva?: number;
  montant_ttc?: number;
  created_at?: string;
}

export type StatutEcheance = 'en_retard' | 'echeance_proche' | 'ok' | null;

export interface Facture {
  id: string;
  entreprise_id: string;
  numero?: string | null;
  type_document: TypeDocumentFacture;
  facture_origine_id?: string | null;
  tiers_id: string;
  date_emission: string;
  date_echeance?: string | null;
  statut: StatutFacture;
  total_ht: number;
  total_tva: number;
  total_ttc: number;
  mode_paiement?: ModePaiement | null;
  date_paiement?: string | null;
  reference_paiement?: string | null;
  hash_integrite?: string | null;
  qr_data_b64?: string | null;
  notes?: string | null;
  conditions_paiement?: string | null;
  created_by?: string;
  date_validation?: string | null;
  created_at?: string;
  updated_at?: string;
  // Présents selon l'endpoint (détail / PDF)
  lignes?: LigneFacture[];
  tiers?: Tiers | null;
  statut_echeance: StatutEcheance;
  jours_restants_echeance: number | null;

  type_document_ohada?: string | null;
  type_document_ohada_libelle?: string;
  type_document_ohada_confiance?: number | null;
  sens?: 'vente' | 'achat';
  numero_fournisseur?: string | null;
  montant_paye?: number;
  reste_a_payer?: number;
  paye_en_retard?: boolean;
}


export interface ScanClassificationOhada {
  type_document_ohada: string;
  confiance: number;
  justification?: string | null;
}
// ── Bodies (reflètent les schémas Pydantic) ──────────────────────────


export interface TiersBody {
  type_tiers?: TypeTiers; nom: string; raison_sociale?: string | null; ninea?: string | null;
  adresse?: string; telephone?: string; email?: string; secteur?: string | null; categorie?: string; delai_paiement_jours?: number | null;
}
export interface LigneBody {
  description: string; quantite?: number; prix_unitaire_ht?: number; taux_tva?: number; compte_comptable?: string;
  article_id?: string | null; lot?: string | null; date_peremption?: string | null;
}
export interface FactureBody {
  sens?: 'vente' | 'achat'; tiers_id: string; date_emission: string; date_echeance?: string | null;
  numero_fournisseur?: string | null; notes?: string | null; conditions_paiement?: string | null; lignes?: LigneBody[];
}
export interface PaiementBody {
  mode_paiement: ModePaiement; date_paiement: string; montant?: number | null; reference?: string | null; compte_tresorerie?: string | null;
}

export interface AvoirBody {
  motif: string;
  lignes_avoir?: LigneBody[] | null;
}

export interface JournalVentesLigne {
  date: string;
  piece: string;
  compte: string;
  libelle: string;
  debit: number;
  credit: number;
  [k: string]: any;
}

export interface JournalVentesPreview {
  periode: string;
  nb_lignes: number;
  total_debit: number;
  total_credit: number;
  lignes: JournalVentesLigne[];
}

// ── Tiers ────────────────────────────────────────────────────────────

/** GET /api/facturation/tiers */
export async function facturationTiersList(
  typeTiers?: TypeTiers,
): Promise<Tiers[]> {
  return api("/api/facturation/tiers", {
    query: { type_tiers: typeTiers },
    rawJson: true,
  });
}



/** PUT /api/facturation/tiers/{tiers_id} */
export async function facturationTiersUpdate(
  tiersId: string,
  body: TiersBody,
): Promise<Tiers> {
  return api(`/api/facturation/tiers/${tiersId}`, {
    method: "PUT",
    body,
    rawJson: true,
  });
}

// ── Factures — CRUD ──────────────────────────────────────────────────

/** GET /api/facturation/factures */
export async function facturationFacturesList(
  opts: { statut?: StatutFacture; tiers_id?: string; type_document?: TypeDocumentFacture; periode?: string; sens?: 'vente' | 'achat' } = {},
): Promise<Facture[]> {
  return api("/api/facturation/factures", { query: { ...opts }, rawJson: true });
}

export async function facturationFacturesEnRetard(sens: 'vente' | 'achat' = 'vente'): Promise<Facture[]> {
  return api("/api/facturation/factures/en-retard", { query: { sens }, rawJson: true });
}

/** GET /api/facturation/factures/{facture_id} */
export async function facturationFactureGet(
  factureId: string,
): Promise<Facture> {
  return api(`/api/facturation/factures/${factureId}`, { rawJson: true });
}

/** POST /api/facturation/factures — crée un brouillon */
export async function facturationFactureCreate(
  body: FactureBody,
): Promise<Facture> {
  return api("/api/facturation/factures", {
    method: "POST",
    body,
    rawJson: true,
  });
}

/** PUT /api/facturation/factures/{facture_id} — brouillon uniquement (409 si validée) */
export async function facturationFactureUpdate(
  factureId: string,
  body: FactureBody,
): Promise<Facture> {
  return api(`/api/facturation/factures/${factureId}`, {
    method: "PUT",
    body,
    rawJson: true,
  });
}

/** DELETE /api/facturation/factures/{facture_id} — brouillon uniquement (409 si validée) */
export async function facturationFactureDelete(
  factureId: string,
): Promise<{ deleted: boolean }> {
  return api(`/api/facturation/factures/${factureId}`, {
    method: "DELETE",
    rawJson: true,
  });
}

// ── Factures — Workflow ──────────────────────────────────────────────

/** POST /api/facturation/factures/{facture_id}/valider */
export async function facturationFactureValider(
  factureId: string,
): Promise<Facture> {
  return api(`/api/facturation/factures/${factureId}/valider`, {
    method: "POST",
    rawJson: true,
  });
}

/** POST /api/facturation/factures/{facture_id}/payer */
export async function facturationFacturePayer(
  factureId: string,
  body: PaiementBody,
): Promise<Facture> {
  return api(`/api/facturation/factures/${factureId}/payer`, {
    method: "POST",
    body,
    rawJson: true,
  });
}

/** POST /api/facturation/factures/{facture_id}/annuler — brouillon (validée → /avoir) */
export async function facturationFactureAnnuler(
  factureId: string,
): Promise<Facture> {
  return api(`/api/facturation/factures/${factureId}/annuler`, {
    method: "POST",
    rawJson: true,
  });
}

/** POST /api/facturation/factures/{facture_id}/avoir — avoir total (sans lignes) ou partiel */
export async function facturationFactureAvoir(
  factureId: string,
  body: AvoirBody,
): Promise<Facture> {
  return api(`/api/facturation/factures/${factureId}/avoir`, {
    method: "POST",
    body,
    rawJson: true,
  });
}

// ── PDF (binaire — pattern blob comme repertoireExportExcel) ─────────

/** GET /api/facturation/factures/{facture_id}/pdf */
export async function facturationFacturePdf(
  factureId: string,
): Promise<{ blob: Blob; filename: string }> {
  const t = getToken();
  const headers: Record<string, string> = {};
  if (t) headers["Authorization"] = `Bearer ${t}`;

  const res = await fetch(
    buildUrl(`/api/facturation/factures/${factureId}/pdf`),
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
  const filename = match ? match[1] : `facture_${factureId}.pdf`;

  return { blob: await res.blob(), filename };
}

// ── Export comptable — Journal des ventes ────────────────────────────

/** GET /api/facturation/export/journal-ventes — xlsx | csv (binaire) */
export async function facturationExportJournalVentes(
  periode: string, // YYYY-MM
  format: "xlsx" | "csv" = "xlsx",
): Promise<{ blob: Blob; filename: string }> {
  const t = getToken();
  const headers: Record<string, string> = {};
  if (t) headers["Authorization"] = `Bearer ${t}`;

  const res = await fetch(
    buildUrl("/api/facturation/export/journal-ventes", { periode, format }),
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
  const filename = match
    ? match[1]
    : `journal_ventes_${periode}.${format}`;

  return { blob: await res.blob(), filename };
}

/** GET /api/facturation/export/journal-ventes/preview — aperçu JSON avant export */
export async function facturationJournalVentesPreview(
  periode: string, // YYYY-MM
): Promise<JournalVentesPreview> {
  return api("/api/facturation/export/journal-ventes/preview", {
    query: { periode },
    rawJson: true,
  });
}


// ═══════════════════════════════════════════════════════════════════════
// FACTURATION – Scan OCR, photos tiers, sélecteurs
// ═══════════════════════════════════════════════════════════════════════

// ── Types supplémentaires pour les nouvelles routes ───────────────

export interface LigneScanBody {
  description: string;
  quantite?: number;
  prix_unitaire_ht?: number;
  taux_tva?: number;
  compte_comptable?: string;
}

export interface ConfirmerScanBody {
  tiers_id?: string | null; nouveau_tiers?: TiersBody | null; sens?: 'vente' | 'achat';
  date_emission: string; date_echeance?: string | null; notes?: string | null; conditions_paiement?: string | null; lignes: LigneScanBody[];
}
export async function facturationScan(file: File, sens: 'vente' | 'achat' = 'achat'): Promise<any> {
  const fd = new FormData();
  fd.append("file", file);
  return api("/api/facturation/scan", { method: "POST", formData: fd, query: { sens }, taskResultPath: "/api/facturation/scan/task-result" });
}

export interface TiersCreateBody extends TiersBody {
  secteur?: string | null;
  categorie?: string;
}

export interface TiersQuickSelectItem {
  id: string;
  nom: string;
  raison_sociale?: string | null;
  secteur?: string | null;
  avatar_b64?: string | null;
  // ... autres champs retournés 
}

// ── Scan OCR (asynchrone via Celery) ─────────────────────────────


/** POST /api/facturation/scan/confirmer */
export async function facturationScanConfirmer(
  body: ConfirmerScanBody,
): Promise<any> {
  return api("/api/facturation/scan/confirmer", {
    method: "POST",
    body,
    taskResultPath: "/api/facturation/scan/task-result",
  });
}

/** GET /api/facturation/scan/task-result/{task_id} */
export async function facturationScanTaskResult(
  taskId: string,
): Promise<{
  state: string;
  status?: string;
  result?: any;
  error?: string;
}> {
  return api(`/api/facturation/scan/task-result/${taskId}`, { rawJson: true });
}

// ── Photo / Logo d'un tiers ──────────────────────────────────────

/** POST /api/facturation/tiers/{tiers_id}/photo */
export async function facturationUploadPhotoTiers(
  tiersId: string,
  file: File,
): Promise<any> {
  const fd = new FormData();
  fd.append("file", file);
  return api(`/api/facturation/tiers/${tiersId}/photo`, {
    method: "POST",
    formData: fd,
    rawJson: true,
  });
}

/** DELETE /api/facturation/tiers/{tiers_id}/photo */
export async function facturationDeletePhotoTiers(
  tiersId: string,
): Promise<any> {
  return api(`/api/facturation/tiers/${tiersId}/photo`, {
    method: "DELETE",
    rawJson: true,
  });
}

// ── Sélecteur rapide + secteurs ──────────────────────────────────

/** GET /api/facturation/tiers/quick-select */
export async function facturationTiersQuickSelect(
  type_tiers: string = "client",
  secteur?: string,
  categorie?: string,
): Promise<TiersQuickSelectItem[]> {
  return api("/api/facturation/tiers/quick-select", {
    query: { type_tiers, secteur, categorie },
    rawJson: true,
  });
}

/** GET /api/facturation/secteurs */
export async function facturationSecteurs(): Promise<any[]> {
  return api("/api/facturation/secteurs", { rawJson: true });
}

// ── Historique de facturation d'un tiers ─────────────────────────

/** GET /api/facturation/tiers/{tiers_id}/historique */
export async function facturationTiersHistorique(
  tiersId: string,
): Promise<any> {
  return api(`/api/facturation/tiers/${tiersId}/historique`, { rawJson: true });
}


/** POST /api/facturation/tiers — avec secteur et catégorie */
export async function facturationTiersCreate(
  body: TiersCreateBody,
): Promise<Tiers> {
  return api("/api/facturation/tiers", {
    method: "POST",
    body,
    rawJson: true,
  });
}



/** GET /api/facturation/reporting/global */

export interface ReportingGlobal {
  sens: 'vente' | 'achat';
  statuts: { brouillon: number; validee: number; partiellement_payee: number; payee: number; annulee: number; total: number };
  totaux: { total_ttc: number; total_tva_collectee: number; total_encaisse: number; reste_a_encaisser: number };
  en_retard: { nb: number; montant: number };
  top_tiers: { tiers_id: string; nom: string; total_facture: number; nb_factures: number }[];
  derniere_mise_a_jour: string;
}
export async function facturationReportingGlobal(sens: 'vente' | 'achat' = 'vente'): Promise<ReportingGlobal> {
  return api("/api/facturation/reporting/global", { query: { sens }, rawJson: true });
}
export async function facturationReportingJournalier(nbJours = 30, sens: 'vente' | 'achat' = 'vente'):
  Promise<{ date: string; total_ttc: number; nb_factures: number; nb_payees: number }[]> {
  return api("/api/facturation/reporting/journalier", { query: { nb_jours: nbJours, sens }, rawJson: true });
}
export async function facturationReportingTiers(tiersId: string): Promise<{
  tiers_id: string; nom: string; total_facture_ttc: number; total_paye_ttc: number; total_avoir_ttc: number; solde_du: number;
  nb_factures: number; nb_avoirs: number; par_mois: { mois: string; total_ttc: number; paye: number; nb: number }[];
}> {
  return api(`/api/facturation/reporting/tiers/${tiersId}`, { rawJson: true });
}

export interface ChampEnteteCustom {
  label: string;
  valeur: string;
}

export type QrChamp = "numero" | "date" | "ttc" | "ht" | "tva" | "ninea" | "hash" | "statut";

export interface ConfigFacturation {
  entreprise_id: string;
  existe: boolean;

  // Style PDF
  couleur_primaire: string;
  couleur_secondaire: string;
  logo_b64: string | null;
  police: string;
  afficher_logo: boolean;

  // Informations affichées
  afficher_ninea_entreprise: boolean;
  afficher_rccm_entreprise: boolean;
  afficher_telephone_entreprise: boolean;
  afficher_email_entreprise: boolean;
  afficher_site_web: boolean;
  afficher_adresse_entreprise: boolean;
  champs_entete_personnalises: ChampEnteteCustom[];

  // Pied de page
  mentions_legales: string | null;
  pied_de_page_libre: string | null;
  conditions_paiement_defaut: string | null;

  // QR code
  qr_actif: boolean;
  qr_champs: QrChamp[];

  // Classification OHADA automatique
  classification_ia_active: boolean;

  // Numérotation
  prefixe_facture: string;
  prefixe_avoir: string;

  updated_at?: string;
}

export type ConfigFacturationUpdate = Partial<Omit<ConfigFacturation, "entreprise_id" | "existe" | "updated_at">>;

export interface TypeDocumentOhada {
  code: string;
  libelle: string;
}

export interface ConfigFacturationOptions {
  qr_champs_disponibles: QrChamp[];
  types_document_ohada: TypeDocumentOhada[];
}

/** GET /api/facturation/config */
export async function facturationGetConfig(): Promise<ConfigFacturation> {
  return api("/api/facturation/config", { rawJson: true });
}

/** PUT /api/facturation/config — seuls les champs fournis sont modifiés */
export async function facturationUpdateConfig(
  body: ConfigFacturationUpdate,
): Promise<ConfigFacturation> {
  return api("/api/facturation/config", {
    method: "PUT",
    body,
    rawJson: true,
  });
}

/** DELETE /api/facturation/config — réinitialise aux valeurs par défaut */
export async function facturationResetConfig(): Promise<ConfigFacturation> {
  return api("/api/facturation/config", {
    method: "DELETE",
    rawJson: true,
  });
}

/** GET /api/facturation/config/options */
export async function facturationConfigOptions(): Promise<ConfigFacturationOptions> {
  return api("/api/facturation/config/options", { rawJson: true });
}

