import { api } from "@/lib/api";

// ═══════════════════════════════════════════════════════════════════════
// TYPES COMMUNS
// ═══════════════════════════════════════════════════════════════════════

/** GET /api/feed/access */
export interface FeedAccessResult {
  allowed: boolean;
}

/** Réponse commune aux endpoints qui renvoient l'entreprise. */
export interface FeedBaseResult {
  entreprise_id: string;
}

// ═══════════════════════════════════════════════════════════════════════
// 0. ACCÈS
// ═══════════════════════════════════════════════════════════════════════

/**
 * GET /api/feed/access
 * Le backend décide seul si l'utilisateur est autorisé à utiliser le feed.
 */
export async function feedAccess(): Promise<FeedAccessResult> {
  return api("/api/feed/access", {
    rawJson: true,
  });
}

// ═══════════════════════════════════════════════════════════════════════
// 1. PROFILS
// ═══════════════════════════════════════════════════════════════════════

export interface FeedProfilItem {
  employe_id: string;
  nom: string;
  profil: string;
}

export interface FeedAssignProfilesResult extends FeedBaseResult {
  total: number;
  profils: FeedProfilItem[];
}

/**
 * POST /api/feed/assign-profiles
 * Assigne les profils employés utilisés par les autres étapes du feed.
 */
export async function feedAssignProfiles(): Promise<FeedAssignProfilesResult> {
  return api("/api/feed/assign-profiles", {
    method: "POST",
    rawJson: true,
  });
}

// ═══════════════════════════════════════════════════════════════════════
// 2. SALAIRES
// ═══════════════════════════════════════════════════════════════════════

export interface FeedSalairesResult {
  total: number;
}

/**
 * POST /api/feed/salaires
 * Attribue un salaire de base aux employés.
 *
 * Note : le backend retourne uniquement `total`.
 */
export async function feedSalaires(): Promise<FeedSalairesResult> {
  return api("/api/feed/salaires", {
    method: "POST",
    rawJson: true,
  });
}

// ═══════════════════════════════════════════════════════════════════════
// 3. CONGÉS
// ═══════════════════════════════════════════════════════════════════════

export interface FeedCongeItem {
  employe_id: string;
  profil: string;
  statut: string;
  date_debut: string;
  date_fin: string;
}

export interface FeedCongesResult extends FeedBaseResult {
  total: number;
  demandes: FeedCongeItem[];
}

/**
 * POST /api/feed/conges
 * Crée l'historique de congés sur les trois derniers mois.
 */
export async function feedConges(): Promise<FeedCongesResult> {
  return api("/api/feed/conges", {
    method: "POST",
    rawJson: true,
  });
}

// ═══════════════════════════════════════════════════════════════════════
// 4. POINTAGES
// ═══════════════════════════════════════════════════════════════════════

export interface FeedPointagesPayload {
  /** Écrase les pointages existants lorsque le backend le permet. */
  force?: boolean;
}

export interface FeedPointagesResult extends FeedBaseResult {
  periodes: string[];
  employes_traites: number;
  pointages_crees: number;
  pointages_remplaces: number;
  pointages_ignores: number;
  jours_absence_generes: number;
}

/**
 * POST /api/feed/pointages
 * Génère les pointages sur toute la fenêtre historique déterminée .
 *
 * Aucun mois n'est envoyé par le front.
 */
export async function feedPointages(
  payload: FeedPointagesPayload = {},
): Promise<FeedPointagesResult> {
  return api("/api/feed/pointages", {
    method: "POST",
    body: {
      force: payload.force ?? false,
    },
    rawJson: true,
  });
}

// ═══════════════════════════════════════════════════════════════════════
// 5. DISCIPLINAIRE
// ═══════════════════════════════════════════════════════════════════════

export interface FeedDemandeRhItem {
  employe_id: string;
  demande_id?: string;
  periode?: string;
  erreur?: string;
}

export interface FeedSanctionItem {
  employe_id: string;
  sanction_id?: string;
  type?: string;
  periode?: string;
  erreur?: string;
}

export interface FeedDisciplinaireResult extends FeedBaseResult {
  demandes_rh: FeedDemandeRhItem[];
  sanctions: FeedSanctionItem[];
}

/**
 * POST /api/feed/disciplinaire
 * Crée les demandes RH et sanctions sur les trois mois déterminés .
 */
export async function feedDisciplinaire(): Promise<FeedDisciplinaireResult> {
  return api("/api/feed/disciplinaire", {
    method: "POST",
    rawJson: true,
  });
}

// ═══════════════════════════════════════════════════════════════════════
// 6. ÉLÉMENTS DE PAIE
// ═══════════════════════════════════════════════════════════════════════

export interface FeedElementPaieItem {
  employe_id: string;
  type?: string;
  periode?: string;
  id?: string;
  erreur?: string;
}

export interface FeedElementsPaieResult extends FeedBaseResult {
  periodes: string[];
  elements: FeedElementPaieItem[];
}

/**
 * POST /api/feed/elements-paie
 * Crée les éléments de paie sur les périodes choisies .
 */
export async function feedElementsPaie(): Promise<FeedElementsPaieResult> {
  return api("/api/feed/elements-paie", {
    method: "POST",
    rawJson: true,
  });
}

// ═══════════════════════════════════════════════════════════════════════
// 7. BULLETINS DE PAIE
// ═══════════════════════════════════════════════════════════════════════

export interface FeedBulletinBatchItem {
  periode: string;
  [key: string]: unknown;
}

export interface FeedBulletinsResult extends FeedBaseResult {
  bulletins: FeedBulletinBatchItem[];
}

/**
 * POST /api/feed/bulletins
 * Génère les bulletins pour les trois mois calculés .
 *
 * Le traitement est synchrone côté backend : aucun `task_id` n'est renvoyé.
 */
export async function feedBulletins(): Promise<FeedBulletinsResult> {
  return api("/api/feed/bulletins", {
    method: "POST",
    rawJson: true,
  });
}

// ═══════════════════════════════════════════════════════════════════════
// 8. FACTURATION
// ═══════════════════════════════════════════════════════════════════════

export interface FeedTiersItem {
  id?: string;
  nom: string;
  erreur?: string;
}

export interface FeedFactureItem {
  id?: string;
  numero?: string;
  statut?: string;
  scenario?: string;
  date_emission?: string;
  tiers_id?: string;
  erreur?: string;
}

export interface FeedFacturationResult extends FeedBaseResult {
  tiers: FeedTiersItem[];
  factures: FeedFactureItem[];
}

/**
 * POST /api/feed/facturation
 * Crée les tiers et l'historique de factures.
 */
export async function feedFacturation(): Promise<FeedFacturationResult> {
  return api("/api/feed/facturation", {
    method: "POST",
    rawJson: true,
  });
}

// ═══════════════════════════════════════════════════════════════════════
// 9. FORMULAIRES / SONDAGES
// ═══════════════════════════════════════════════════════════════════════

export interface FeedFormulaireItem {
  form_id?: string;
  type: string;
  reponses?: number;
  erreur?: string;
}

export interface FeedFormulairesResult extends FeedBaseResult {
  formulaires: FeedFormulaireItem[];
}

/**
 * POST /api/feed/formulaires
 * Crée les formulaires et leurs réponses d'historique.
 */
export async function feedFormulaires(): Promise<FeedFormulairesResult> {
  return api("/api/feed/formulaires", {
    method: "POST",
    rawJson: true,
  });
}

// ═══════════════════════════════════════════════════════════════════════
// 10. DISTRIBUTION
// ═══════════════════════════════════════════════════════════════════════

export interface FeedDistributionResult extends FeedBaseResult {
  activite_id: string;
  total_employes: number;
  lignes_validees: number;
}

/**
 * POST /api/feed/distribution
 * Crée l'activité de distribution et ses lignes de suivi.
 */
export async function feedDistribution(): Promise<FeedDistributionResult> {
  return api("/api/feed/distribution", {
    method: "POST",
    rawJson: true,
  });
}

// ═══════════════════════════════════════════════════════════════════════
// 11. RECRUTEMENT
// ═══════════════════════════════════════════════════════════════════════

export interface FeedCampagneItem {
  campagne_id: string;
  poste: string;
  candidats: number;
}

export interface FeedRecrutementResult extends FeedBaseResult {
  campagnes: FeedCampagneItem[];
}

/**
 * POST /api/feed/recrutement
 * Crée les campagnes et candidatures de démonstration.
 */
export async function feedRecrutement(): Promise<FeedRecrutementResult> {
  return api("/api/feed/recrutement", {
    method: "POST",
    rawJson: true,
  });
}

// ═══════════════════════════════════════════════════════════════════════
// 12. DOCUMENTS RH
// ═══════════════════════════════════════════════════════════════════════

export interface FeedDocumentRhItem {
  employe_id: string;
  document_id?: string;
  template?: string;
  date_generation?: string;
  erreur?: string;
}

export interface FeedDocumentsRhResult extends FeedBaseResult {
  message?: string;
  documents: FeedDocumentRhItem[];
}

/**
 * POST /api/feed/documents-rh
 * Génère les documents depuis les templates prêts configurés côté backend.
 */
export async function feedDocumentsRh(): Promise<FeedDocumentsRhResult> {
  return api("/api/feed/documents-rh", {
    method: "POST",
    rawJson: true,
  });
}

// ═══════════════════════════════════════════════════════════════════════
// 13. SCÉNARIO COMPLET
// ═══════════════════════════════════════════════════════════════════════

export interface FeedScenarioEtape {
  ok: boolean;
  resultat?: unknown;
  erreur?: string;
}

export interface FeedScenarioCompletResult extends FeedBaseResult {
  periodes: string[];
  etapes: Record<string, FeedScenarioEtape>;
  succes: number;
  echecs: number;
}

export interface FeedScenarioCompletPayload {
  inclure_recrutement?: boolean;
  inclure_documents_rh?: boolean;
}

/**
 * POST /api/feed/scenario-complet
 *
 * Exécute le scénario complet de trois mois, intégralement orchestré
 * côté backend. Le front n'envoie aucune période.
 */
export async function feedScenarioComplet(
  payload: FeedScenarioCompletPayload = {},
): Promise<FeedScenarioCompletResult> {
  return api("/api/feed/scenario-complet", {
    method: "POST",
    body: {
      inclure_recrutement: payload.inclure_recrutement ?? true,
      inclure_documents_rh: payload.inclure_documents_rh ?? true,
    },
    rawJson: true,
  });
}