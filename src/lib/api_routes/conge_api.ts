import { api ,buildUrl,ApiError,getToken } from '@/lib/api'


// ═══════════════════════════════════════════════════════════════════════
// CONGÉS & ABSENCES — Préfixe backend : /api/conges
// ═══════════════════════════════════════════════════════════════════════

// ── Payloads (alignés sur les schémas Pydantic du router) ──────────────
export interface TypeCongeBody {
    code: string;
    libelle: string;
    description?: string | null;
    couleur?: string;
    mode_acquisition?: "mensuel" | "annuel" | "manuel" | "aucun" | string;
    taux_mensuel?: number;
    droits_annuels?: number;
    plafond_cumul?: number | null;
    report_annee_suivante?: boolean;
    plafond_report?: number | null;
    deductible_salaire?: boolean;
    impact_paie?: "conge_paye" | "sans_solde" | "maintien_complet" | string;
    solde_requis?: boolean;
    delai_preavis_jours?: number;
    duree_min_jours?: number;
    duree_max_jours?: number | null;
    justificatif_requis?: boolean;
    justificatif_libelle?: string | null;
    anciennete_min_mois?: number;
    approbation_requise?: boolean;
    auto_approuver?: boolean;
    ordre_affichage?: number;
}

export interface DemandeCongeBody {
    employe_id: string;
    type_conge_code?: string; // défaut backend: ANNUEL
    date_debut: string; // YYYY-MM-DD
    date_fin: string; // YYYY-MM-DD
    demi_journee_debut?: boolean;
    demi_journee_fin?: boolean;
    motif?: string | null;
    piece_jointe_b64?: string | null;
    piece_jointe_nom?: string | null;
}

export interface DecisionCongeBody {
    commentaire?: string;
}

export interface AjustementSoldeBody {
    nb_jours: number; // positif = crédit, négatif = débit
    type_conge_code?: string; // défaut: ANNUEL
    motif: string;
    annee?: number | null;
}

export interface JourFerieBody {
    date_ferie: string; // YYYY-MM-DD ou MM-DD
    libelle: string;
    type_ferie?: string;
    est_travaille?: boolean;
    recurrent?: boolean;
    annee?: number | null;
}

// ── INIT & CONFIGURATION ────────────────────────────────────────────────
/** POST /api/conges/init — idempotent */
export async function congesInit() {
    return api("/api/conges/init", { method: "POST" });
}

/** GET /api/conges/types */
export async function congesListTypes(actifOnly = true) {
    return api("/api/conges/types", { query: { actif_only: actifOnly } });
}

/** POST /api/conges/types */
export async function congesCreateType(body: TypeCongeBody) {
    return api("/api/conges/types", { method: "POST", body });
}

/** PUT /api/conges/types/{id} */
export async function congesUpdateType(typeId: string, body: TypeCongeBody) {
    return api(`/api/conges/types/${typeId}`, { method: "PUT", body });
}

/** DELETE /api/conges/types/{id} */
export async function congesDeleteType(typeId: string) {
    return api(`/api/conges/types/${typeId}`, { method: "DELETE" });
}

/** POST /api/conges/types/seed — recrée les types légaux sénégalais manquants */
export async function congesSeedTypes() {
    return api("/api/conges/types/seed", { method: "POST" });
}

// ── TABLEAU DE BORD ──────────────────────────────────────────────────────
/** GET /api/conges/tableau-de-bord */
export async function congesTableauDeBord() {
    return api("/api/conges/tableau-de-bord");
}

// ── DEMANDES ──────────────────────────────────────────────────────────────
/** GET /api/conges/demandes — filtres: employe_id, statut, type_conge */
export async function congesListDemandes(
  opts: {
    employe_id?: string;
    statut?: string;
    type_conge?: string;
    du?: string;
    au?: string;
  } = {},
) {
  return api("/api/conges/demandes", {
    query: { ...opts },
    rawJson: true,
  });
}

/** POST /api/conges/demandes */
export async function congesCreateDemande(body: DemandeCongeBody) {
    return api("/api/conges/demandes", { method: "POST", body });
}

/** POST /api/conges/demandes/{id}/approuver */
export async function congesApprouverDemande(
    demandeId: string,
    body: DecisionCongeBody = {},
) {
    return api(`/api/conges/demandes/${demandeId}/approuver`, {
        method: "POST",
        body,
    });
}

/** POST /api/conges/demandes/{id}/rejeter — commentaire obligatoire côté backend */
export async function congesRejeterDemande(
    demandeId: string,
    commentaire: string,
) {
    return api(`/api/conges/demandes/${demandeId}/rejeter`, {
        method: "POST",
        body: { commentaire },
    });
}

/** POST /api/conges/demandes/{id}/annuler */
export async function congesAnnulerDemande(
    demandeId: string,
    body: DecisionCongeBody = {},
) {
    return api(`/api/conges/demandes/${demandeId}/annuler`, {
        method: "POST",
        body,
    });
}

/** POST /api/conges/demandes/cloturer-termines */
export async function congesCloturerTermines() {
    return api("/api/conges/demandes/cloturer-termines", { method: "POST" });
}

// ── SOLDES ──────────────────────────────────────────────────────────────
/** GET /api/conges/solde/{employe_id} */
export async function congesGetSolde(employeId: string, annee?: number) {
    return api(`/api/conges/solde/${employeId}`, { query: { annee } });
}

/** POST /api/conges/solde/{employe_id}/ajustement */
export async function congesAjusterSolde(
    employeId: string,
    body: AjustementSoldeBody,
) {
    return api(`/api/conges/solde/${employeId}/ajustement`, {
        method: "POST",
        body,
    });
}

/** POST /api/conges/solde/{employe_id}/acquisition/{periode} */
export async function congesAcquisitionMensuelle(
    employeId: string,
    periode: string, // YYYY-MM
    typeCongeCode = "ANNUEL",
) {
    return api(`/api/conges/solde/${employeId}/acquisition/${periode}`, {
        method: "POST",
        query: { type_conge_code: typeCongeCode },
    });
}

// ── UTILITAIRES ───────────────────────────────────────────────────────────
/** GET /api/conges/calcul-jours-ouvres — prévisualise les jours ouvrés (calcul backend) */
export async function congesCalculJoursOuvres(opts: {
    employe_id: string;
    date_debut: string;
    date_fin: string;
    demi_journee_debut?: boolean;
    demi_journee_fin?: boolean;
}) {
    return api("/api/conges/calcul-jours-ouvres", { query: { ...opts } });
}

/** GET /api/conges/moteur-paie/{employe_id}/{periode} */
export async function congesMoteurPaie(employeId: string, periode: string) {
    return api(`/api/conges/moteur-paie/${employeId}/${periode}`);
}

// ── JOURS FÉRIÉS ──────────────────────────────────────────────────────────
/** GET /api/conges/feries */
export async function congesListFeries(annee?: number) {
    return api("/api/conges/feries", { query: { annee } });
}

/** POST /api/conges/feries */
export async function congesAddFerie(body: JourFerieBody) {
    return api("/api/conges/feries", { method: "POST", body });
}

/** DELETE /api/conges/feries/{id} */
export async function congesDeleteFerie(ferieId: string) {
    return api(`/api/conges/feries/${ferieId}`, { method: "DELETE" });
}

/** POST /api/conges/feries/seed-senegal */
export async function congesSeedFeries() {
    return api("/api/conges/feries/seed-senegal", { method: "POST" });
}

// ── CALENDRIER DES CONGÉS ────────────────────────────────────────────────

export interface CalendrierEvent {
  date: string;
  type: "ferie" | "conge";

  // Statut réel stocké en base.
  statut?: string;

  // Statut destiné à l’affichage, calculé exclusivement .
  // Exemple : statut="approuve" + etat_affichage="en_cours".
  etat_affichage?: string;

  titre: string;
  couleur: string;

  employe_id?: string;
  employe_nom?: string;
  demande_id?: string;
}
/** GET /api/conges/calendrier/{annee}/{mois} — tous les événements du mois */
export async function congesCalendrierEvents(
  annee: number,
  mois: number,
): Promise<{ annee: number; mois: number; events: CalendrierEvent[] }> {
  return api(`/api/conges/calendrier/${annee}/${mois}`, { rawJson: true });
}

// ── SOLDES GLOBAL ─────────────────────────────────────────────────────────

export interface SoldeGlobalEmploye {
  employe_id: string;
  nom: string;
  solde_disponible: number;
  pris: number;
  droits: number;
}

/** GET /api/conges/soldes-global */
export async function congesSoldesGlobal(
  annee?: number,
): Promise<SoldeGlobalEmploye[]> {
  return api("/api/conges/soldes-global", {
    query: { annee },
    rawJson: true,
  });
}

// ── JOURS FÉRIÉS RÉSOLUS ──────────────────────────────────────────────────

export interface FerieResolu {
  date: string;
  libelle: string;
  type: string;
  est_travaille: boolean;
}

/** GET /api/conges/feries-resolus/{annee} */
export async function congesFeriesResolus(
  annee: number,
): Promise<FerieResolu[]> {
  return api(`/api/conges/feries-resolus/${annee}`, { rawJson: true });
}




