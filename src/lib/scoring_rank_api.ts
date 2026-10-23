import { api, apiRaw } from "@/lib/api";
export type CampagneStatut = "active" | "en_pause" | "cloturee" | "archivee";

export interface CriteresAnalyse {
  competences_requises?: string[];
  experience_min?: number;
  formation?: string;
  langues?: string[];
}

export interface Campagne {
  id: string;
  entreprise_id: string;
  titre_poste: string;
  titre?: string;
  description?: string;
  departement?: string | null;
  email_dedie?: string;
  statut: CampagneStatut;
  criteres_analyse?: CriteresAnalyse;
  date_fin?: string | null;
  created_at?: string;
  updated_at?: string | null;
  cloture_at?: string | null;
  created_by?: string;
  [key: string]: any;
}

export interface CreerCampagnePayload {
  titre_poste: string;
  description?: string;
  departement?: string;
  criteres_analyse?: CriteresAnalyse;
  /** Date de clôture automatique (ISO 8601). */
  date_fin?: string;
}

export interface ScoreParDimension {
  [dimension: string]: number;
}

export interface CandidatResume {
  candidat_id: string;
  name: string;
  category: string;
  date_postulation: string;
  score_global: number;
  has_cv: boolean;
  score_par_dimension: ScoreParDimension;
  verdict: string;
  decision: string;
  /** Présent uniquement si avec_rapport=true. */
  rapport_complet?: RapportComplet;
}

/** Rapport de scoring complet (score_data brut). Forme libre côté moteur. */
export interface RapportComplet {
  score_global?: number;
  filtre_dur?: boolean;
  raison_rejet?: string;
  candidat_id?: string;
  candidat_name?: string;
  offre_id?: string;
  campagne_titre?: string;
  rapport_candidat?: Record<string, any>;
  candidat?: Record<string, any>;
  rapport_employeur?: Record<string, any>;
  employeur?: Record<string, any>;
  [key: string]: any;
}

export interface ShortlistEntry {
  rang: number;
  candidat_id: string;
  candidat_name: string;
  score_global: number;
  verdict: string;
  decision: string;
  points_forts: string[];
  risques: string[];
  score_par_dimension: ScoreParDimension;
  questions_entretien: string[];
  plan_amelioration: string[];
}

export interface ShortlistResponse {
  campagne_id: string;
  seuil_min: number;
  total_shortlist: number;
  shortlist: ShortlistEntry[];
}

export interface RankingResult {
  offre_id: string;
  entreprise_id?: string;
  total_valides?: number;
  shortlist?: RapportComplet[];
  reserve?: RapportComplet[];
  message?: string;
  [key: string]: any;
}

export interface TaskLaunch {
  task_id: string;
  message?: string;
}

export interface ScorerTousResult {
  lances: number;
  ignores: number;
  tasks: Array<{ candidat_id: string; task_id: string }>;
}

export interface RecrutementTaskResult {
  status: string;
  result: any;
  error?: string | null;
}

const BASE = "/api/recrutement";

// ═══════════════════════════════════════════════════════════════════════
//  CAMPAGNES
// ═══════════════════════════════════════════════════════════════════════

/** Crée une campagne (génère la boîte Mailcow dédiée + polling IMAP). */
export async function creerCampagne(
  payload: CreerCampagnePayload,
): Promise<Campagne> {
  return api(`${BASE}/campagnes`, { method: "POST", body: payload });
}

/** Liste les campagnes, filtrées optionnellement par statut. */
export async function listCampagnes(
  statut?: CampagneStatut,
): Promise<Campagne[]> {
  return api(`${BASE}/campagnes`, { query: { statut } });
}

/** Détail d'une campagne. */
export async function getCampagne(campagneId: string): Promise<Campagne> {
  return api(`${BASE}/campagnes/${campagneId}`);
}

/** Clôture manuelle — arrête le polling et supprime la boîte Mailcow. */
export async function cloturerCampagne(campagneId: string): Promise<Campagne> {
  return api(`${BASE}/campagnes/${campagneId}/cloturer`, { method: "POST" });
}

/** Force immédiatement la relève IMAP pour une campagne (hors Beat). */
export async function forcerCheckEmails(
  campagneId: string,
): Promise<TaskLaunch> {
  // rawJson: on veut le { task_id, message } tel quel, pas de polling auto.
  return api(`${BASE}/campagnes/${campagneId}/check-emails`, {
    method: "POST",
    rawJson: true,
  });
}

// ═══════════════════════════════════════════════════════════════════════
//  CANDIDATS
// ═══════════════════════════════════════════════════════════════════════

/**
 * Liste les candidats d'une campagne avec leur score (triés décroissant).
 * avecRapport=true inclut le rapport complet (lourd).
 */
export async function listCandidats(
  campagneId: string,
  avecRapport = false,
): Promise<CandidatResume[]> {
  return api(`${BASE}/campagnes/${campagneId}/candidats`, {
    query: { avec_rapport: avecRapport },
  });
}

/** Rapport de scoring complet d'un candidat. */
export async function getRapportCandidat(
  campagneId: string,
  candidatId: string,
): Promise<RapportComplet> {
  return api(
    `${BASE}/campagnes/${campagneId}/candidats/${candidatId}/rapport`,
  );
}

// ═══════════════════════════════════════════════════════════════════════
//  SCORING MANUEL
// ═══════════════════════════════════════════════════════════════════════

/**
 * Score un candidat spécifique. Retourne soit un task lancé, soit un message
 * "déjà scoré" si score existant et forceRescore=false.
 * On force rawJson pour NE PAS auto-poller : la réponse peut ne pas contenir
 * de task_id (cas déjà scoré).
 */
export async function scorerCandidat(
  campagneId: string,
  candidatId: string,
  forceRescore = false,
): Promise<TaskLaunch | { message: string; score_global: number }> {
  return api(`${BASE}/campagnes/${campagneId}/scorer`, {
    method: "POST",
    body: { candidat_id: candidatId, force_rescore: forceRescore },
    rawJson: true,
  });
}

/** Score tous les candidats non scorés (ou tous si forceRescore=true). */
export async function scorerTous(
  campagneId: string,
  forceRescore = false,
): Promise<ScorerTousResult> {
  return api(`${BASE}/campagnes/${campagneId}/scorer-tous`, {
    method: "POST",
    query: { force_rescore: forceRescore },
    rawJson: true,
  });
}

// ═══════════════════════════════════════════════════════════════════════
//  RANKING
// ═══════════════════════════════════════════════════════════════════════

/** Lance le ranking en Celery. Retourne un task_id à poller. */
export async function lancerRanking(
  campagneId: string,
  shortlistSize = 10,
  seuilMin = 45,
): Promise<TaskLaunch> {
  return api(`${BASE}/campagnes/${campagneId}/ranking`, {
    method: "POST",
    body: { shortlist_size: shortlistSize, seuil_min: seuilMin },
    rawJson: true,
  });
}

/** Ranking synchrone (résultat immédiat, recommandé < 100 candidats). */
export async function getRankingSync(
  campagneId: string,
  shortlistSize = 10,
  seuilMin = 45,
): Promise<RankingResult> {
  return api(`${BASE}/campagnes/${campagneId}/ranking/sync`, {
    query: { shortlist_size: shortlistSize, seuil_min: seuilMin },
  });
}

/** Shortlist enrichie uniquement (candidats au-dessus du seuil). */
export async function getShortlist(
  campagneId: string,
  seuilMin = 45,
  shortlistSize = 10,
): Promise<ShortlistResponse> {
  return api(`${BASE}/campagnes/${campagneId}/shortlist`, {
    query: { seuil_min: seuilMin, shortlist_size: shortlistSize },
  });
}

// ═══════════════════════════════════════════════════════════════════════
//  RÉSULTAT TÂCHE (polling universel recrutement)
// ═══════════════════════════════════════════════════════════════════════

/**
 * Récupère l'état d'une tâche de scoring/ranking une seule fois.
 * (Route /api/recrutement/task/{task_id} — schéma { status, result, error }.)
 */
export async function getRecrutementTaskResult(
  taskId: string,
): Promise<RecrutementTaskResult> {
  return apiRaw(`${BASE}/task/${taskId}`);
}

/**
 * Poll une tâche recrutement jusqu'à SUCCESS/FAILURE ou timeout.
 * Utile pour lancerRanking / forcerCheckEmails dont l'endpoint de résultat
 * n'est PAS /auth/task-result mais /api/recrutement/task/{id}.
 */
export async function pollRecrutementTask(
  taskId: string,
  opts: { timeoutMs?: number; intervalMs?: number } = {},
): Promise<any> {
  const timeout = opts.timeoutMs ?? 120000;
  const interval = opts.intervalMs ?? 1000;
  const start = Date.now();

  while (Date.now() - start < timeout) {
    const data = await getRecrutementTaskResult(taskId);
    const state = (data.status || "").toString().toUpperCase();

    if (state === "SUCCESS" || state === "SUCCÈS" || state === "TERMINE") {
      return data.result;
    }
    if (state === "FAILURE" || state === "ECHEC" || state === "ERROR") {
      throw new Error(data.error || "La tâche a échoué");
    }
    await new Promise((r) => setTimeout(r, interval));
  }
  throw new Error("Délai dépassé pour la tâche");
}


export interface CvPreviewResponse {
  candidat_id: string;
  preview_b64: string;
}

/** Récupère l’aperçu PNG (base64) de la première page du CV. */
export async function previewCvCandidat(
  campagneId: string,
  candidatId: string,
): Promise<CvPreviewResponse> {
  return api(
    `${BASE}/campagnes/${campagneId}/candidats/${candidatId}/preview`,
  );
}

/**
 * Télécharge le CV déchiffré du candidat.
 *
 * apiRaw doit retourner la Response native pour pouvoir lire le Blob.
 */
export async function telechargerCvCandidat(
  campagneId: string,
  candidatId: string,
): Promise<{ blob: Blob; filename: string }> {
  const response = await apiRaw(
    `${BASE}/campagnes/${campagneId}/candidats/${candidatId}/cv`,
    { rawResponse: true },
  );

  const contentDisposition =
    response.headers.get("content-disposition") ?? "";

  const filenameMatch = contentDisposition.match(
    /filename\*?=(?:UTF-8''|")?([^";]+)/i,
  );

  return {
    blob: await response.blob(),
    filename: decodeURIComponent(
      filenameMatch?.[1]?.replace(/"/g, "") ?? `cv-${candidatId}.pdf`,
    ),
  };
}
/** Déclenche directement le téléchargement dans le navigateur. */
export async function downloadCvCandidat(
  campagneId: string,
  candidatId: string,
): Promise<void> {
  const { blob, filename } = await telechargerCvCandidat(
    campagneId,
    candidatId,
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}



// ═══════════════════════════════════════════════════════════════════════
//  ENTRETIENS — file conducteur après réception / scoring des candidatures
// ═══════════════════════════════════════════════════════════════════════

export type StatutEntretien =
  | "a_faire"
  | "en_cours"
  | "termine"
  | "analyse_en_cours"
  | "analyse_prete"
  | "clos";

export type DecisionRh =
  | "recrute"
  | "refuse"
  | "en_attente"
  | "a_revoir";

export type TypeCritereEntretien = "note_5" | "oui_non" | "texte_libre";

export interface CritereEntretien {
  id: string;
  libelle: string;
  description?: string;
  poids?: number;
  type: TypeCritereEntretien;
}

export interface GrilleEntretien {
  id: string;
  entreprise_id: string;
  campagne_id?: string | null;
  nom: string;
  criteres: CritereEntretien[];
  created_at?: string;
  created_by?: string;
}

export interface CreerGrilleEntretienPayload {
  nom: string;
  criteres: CritereEntretien[];
  /**
   * Optionnel : si absent, la grille est réutilisable
   * pour toutes les campagnes.
   */
  campagne_id?: string;
}

export interface ReponseCritereEntretien {
  valeur?: number | boolean | string | null;
  commentaire?: string;
}

export type ReponsesGrilleEntretien = Record<
  string,
  ReponseCritereEntretien
>;

export interface SessionEntretien {
  id: string;
  entreprise_id: string;
  campagne_id: string;
  candidat_id: string;
  grille_id?: string | null;
  statut: StatutEntretien;
  interviewer?: string;
  ordre_file: number;
  reponses_grille: ReponsesGrilleEntretien;
  date_debut?: string | null;
  date_fin?: string | null;
  created_at?: string;
  updated_at?: string;
  synthese_ia?: SyntheseEntretienIA | null;
  decision_rh?: DecisionRh | null;
  decision_rh_notes?: string;
  decision_at?: string | null;
}

export interface NoteEntretien {
  id: string;
  auteur: string;
  contenu: string;
  created_at?: string;
}

export interface SyntheseEntretienIA {
  recommandation:
    | "recruter"
    | "recruter_avec_reserves"
    | "entretien_complementaire"
    | "ne_pas_recruter";
  justification: string;
  points_forts: string[];
  points_vigilance: string[];
  coherence_cv_entretien: string;
  questions_complementaires_suggerees?: string[];
  suggestions_onboarding?: string[];
  generated_at?: string;
}

export interface DossierEntretien {
  session: SessionEntretien;
  candidat: {
    id: string;
    name: string;
    category?: string;
    cv_text?: string | null;
  } | null;
  rapport_scoring: RapportComplet | null;
  grille: GrilleEntretien | null;
  notes: NoteEntretien[];
}

export interface DemarrerEntretiensPayload {
  /**
   * Si absent : tous les candidats liés à la campagne.
   * Recommandé : envoyer uniquement les IDs de la shortlist retenue.
   */
  candidat_ids?: string[];
  grille_id?: string;
}

export interface DemarrerEntretiensResult {
  campagne_id: string;
  sessions_creees: number;
  sessions: SessionEntretien[];
  premiere_session_id?: string | null;
}

export interface TerminerEntretienResult {
  message: string;
  synthese_task_id: string;
  session_suivante_id?: string | null;
}

export interface EnregistrerDecisionEntretienPayload {
  decision_rh: DecisionRh;
  decision_rh_notes?: string;
}

const ENTRETIENS_BASE = `${BASE}/entretiens`;

/**
 * Crée une grille d'évaluation réutilisable ou dédiée à une campagne.
 *
 * Route : POST /api/recrutement/entretiens/grilles
 */
export async function creerGrilleEntretien(
  payload: CreerGrilleEntretienPayload,
): Promise<GrilleEntretien> {
  return api(`${ENTRETIENS_BASE}/grilles`, {
    method: "POST",
    body: payload,
  });
}

/**
 * Liste les grilles disponibles.
 * Avec campagneId, retourne les grilles de la campagne et les grilles globales.
 *
 * Route : GET /api/recrutement/entretiens/grilles
 */
export async function listGrillesEntretien(
  campagneId?: string,
): Promise<GrilleEntretien[]> {
  return api(`${ENTRETIENS_BASE}/grilles`, {
    query: { campagne_id: campagneId },
  });
}

/**
 * Crée la file d'entretiens pour les candidats retenus.
 * Les sessions déjà ouvertes pour un candidat ne sont pas dupliquées côté backend.
 *
 * Route : POST /api/recrutement/entretiens/campagnes/{campagneId}/demarrer
 */
export async function demarrerEntretiens(
  campagneId: string,
  payload: DemarrerEntretiensPayload = {},
): Promise<DemarrerEntretiensResult> {
  return api(`${ENTRETIENS_BASE}/campagnes/${campagneId}/demarrer`, {
    method: "POST",
    body: payload,
  });
}

/**
 * Récupère la file d'attente ordonnée des entretiens d'une campagne.
 *
 * Route : GET /api/recrutement/entretiens/campagnes/{campagneId}/queue
 */
export async function getFileEntretiens(
  campagneId: string,
): Promise<SessionEntretien[]> {
  return api(`${ENTRETIENS_BASE}/campagnes/${campagneId}/queue`);
}

/**
 * Récupère le dossier complet de la session :
 * candidat, CV texte, rapport de scoring, grille, réponses et notes.
 *
 * Route : GET /api/recrutement/entretiens/{sessionId}
 */
export async function getDossierEntretien(
  sessionId: string,
): Promise<DossierEntretien> {
  return api(`${ENTRETIENS_BASE}/${sessionId}`);
}

/**
 * Enregistre progressivement les réponses de la grille.
 * Le backend fusionne les réponses existantes avec celles envoyées.
 *
 * Route : PATCH /api/recrutement/entretiens/{sessionId}/reponses
 */
export async function enregistrerReponsesEntretien(
  sessionId: string,
  reponses: ReponsesGrilleEntretien,
): Promise<{ message: string }> {
  return api(`${ENTRETIENS_BASE}/${sessionId}/reponses`, {
    method: "PATCH",
    body: { reponses },
  });
}

/**
 * Ajoute une note libre chiffrée au dossier d'entretien.
 *
 * Route : POST /api/recrutement/entretiens/{sessionId}/notes
 */
export async function ajouterNoteEntretien(
  sessionId: string,
  contenu: string,
): Promise<{ message: string }> {
  return api(`${ENTRETIENS_BASE}/${sessionId}/notes`, {
    method: "POST",
    body: { contenu },
  });
}

/**
 * Termine l'entretien, lance la synthèse IA et retourne l'ID
 * de la prochaine session dans la file si elle existe.
 *
 * La synthèse est ensuite récupérable via getDossierEntretien(sessionId).
 *
 * Route : POST /api/recrutement/entretiens/{sessionId}/terminer
 */
export async function terminerEntretien(
  sessionId: string,
): Promise<TerminerEntretienResult> {
  return api(`${ENTRETIENS_BASE}/${sessionId}/terminer`, {
    method: "POST",
    rawJson: true,
  });
}

/**
 * Enregistre la décision finale du RH.
 * Cette décision reste indépendante de la recommandation IA.
 *
 * Route : POST /api/recrutement/entretiens/{sessionId}/decision
 */
export async function enregistrerDecisionEntretien(
  sessionId: string,
  payload: EnregistrerDecisionEntretienPayload,
): Promise<{ message: string }> {
  return api(`${ENTRETIENS_BASE}/${sessionId}/decision`, {
    method: "POST",
    body: payload,
  });
}