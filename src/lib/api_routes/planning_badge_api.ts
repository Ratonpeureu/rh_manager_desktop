import { api ,buildUrl,ApiError,getToken } from '@/lib/api'



// ═══════════════════════════════════════════════════════════════════════
// PARAMS (planning + badge config)
// ═══════════════════════════════════════════════════════════════════════
export async function paramsScheduleInfo() {
    return api("/api/params/schedule/info");
}


/** PUT /schedule/employe/{id} — met à jour le planning d'un employé */
export async function updatePlanningEmploye(
  employeId: string,
  body: {
    type_planning?: string;
    jours: Record<string, { debut: string; fin: string; pause: string }>;
    annee?: number;
    mois?: number;
  },
) {
  return api(`/api/params/schedule/employe/${employeId}`, {
    method: "PUT",
    body,
    rawJson: true,
  });
}

/** POST /schedule/switch — échange un jour entre deux employés */
export async function switchPlanningJour(
  body: {
    emp_1: string;
    emp_2: string;
    jour: string;
    type_planning?: string;
    annee?: number;
    mois?: number;
  },
) {
  return api("/api/params/schedule/switch", {
    method: "POST",
    body,
    rawJson: true,
  });
}


export async function paramsLoadSchedule(file: File) {
    const fd = new FormData();
    fd.append("file", file);
    return api("/api/params/schedule/load", { method: "POST", formData: fd });
}

export async function paramsSearchSchedule(matricule: string) {
    return api("/api/params/schedule/search", { query: { matricule } });
}

export async function paramsBadgeConfig() {
    return api("/api/params/badge/config");
}




// ═══════════════════════════════════════════════════════════════════════
// BADGE — via /api/badge
// ═══════════════════════════════════════════════════════════════════════
const BADGE_TASK_PATH = "/api/badge/task-result";

export async function badgeGetConfig() {
    return api("/api/badge/config", { taskResultPath: BADGE_TASK_PATH });
}

export async function badgeSaveConfig(config: Record<string, any>) {
    return api("/api/badge/config", {
        method: "POST",
        body: config,
        taskResultPath: BADGE_TASK_PATH,
    });
}

export async function badgeResetConfig() {
    return api("/api/badge/config", {
        method: "DELETE",
        taskResultPath: BADGE_TASK_PATH,
    });
}

export async function badgeListEmployees() {
    return api("/api/badge/employees", { taskResultPath: BADGE_TASK_PATH });
}

export async function badgePreview(
    empId: string | number,
    logoB64?: string | null,
    config?: Record<string, any> | null,
) {
    const body: Record<string, any> = { emp_id: empId };
    if (logoB64) body.logo_b64 = logoB64;
    if (config && Object.keys(config).length > 0) body.config = config;
    return api("/api/badge/preview", {
        method: "POST",
        body,
        taskResultPath: BADGE_TASK_PATH,
    });
}

export async function badgeGenerate(
    empId: string | number,
    logoB64?: string | null,
    config?: Record<string, any> | null,
) {
    const body: Record<string, any> = { emp_id: empId };
    if (logoB64) body.logo_b64 = logoB64;
    if (config && Object.keys(config).length > 0) body.config = config;
    return api("/api/badge/generate", {
        method: "POST",
        body,
        taskResultPath: BADGE_TASK_PATH,
    });
}

export async function badgeUploadLogo(file: File) {
    const fd = new FormData();
    fd.append("file", file);
    return api("/api/badge/logo/upload", {
        method: "POST",
        formData: fd,
        taskResultPath: BADGE_TASK_PATH,
    });
}

export function fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result || ""));
        r.onerror = () =>
            reject(r.error || new Error("Erreur lecture fichier"));
        r.readAsDataURL(file);
    });
}




// ═══════════════════════════════════════════════════════════════════════
// SUIVI — Types
// ═══════════════════════════════════════════════════════════════════════

export type StatutSuivi =
    | "travail"
    | "absent"
    | "off_planning"
    | "futur"
    | string;

/** Détail d'un employé pour la vue journalière (/suivi/jour) */
export interface SuiviJourEmploye {
    employe_id: string;
    matricule: string;
    nom: string;
    prenom: string;
    poste: string;
    statut: StatutSuivi;
    prevu_debut: string; // ex "08:00" ou "OFF"
    prevu_fin: string;
    heure_arrivee: string | null;
    heure_depart: string | null;
    retard_min: number;
}

export interface SuiviJourResult {
    date: string; // YYYY-MM-DD
    jour: string; // lundi, mardi, …
    total: number;
    presents: number;
    absents: number;
    off_planning: number;
    employes: SuiviJourEmploye[];
}

/** Détail d'un jour pour le suivi hebdo/mensuel d'un employé */
export interface SuiviJourDetail {
    date: string;
    jour: string;
    prevu?: boolean;
    statut: StatutSuivi;
    prevu_debut?: string;
    prevu_fin?: string;
    heure_arrivee: string | null;
    heure_depart: string | null;
    retard_min?: number;
    heures_travaillees?: number;
    heures_sup?: number;
    note?: string;
}

export interface SuiviSemaineResult {
    employe_id: string;
    nom: string;
    semaine_du: string; // lundi (YYYY-MM-DD)
    semaine_au: string; // dimanche
    source_planning: "mensuel" | "hebdomadaire" | "aucun" | string;
    jours_presents: number;
    jours_absents: number;
    details: SuiviJourDetail[];
}

export interface SuiviMoisResult {
    employe_id: string;
    nom: string;
    poste: string;
    annee: number;
    mois: number;
    source_planning: "mensuel" | "hebdomadaire" | "aucun" | string;
    jours_prevus: number;
    jours_presents: number;
    jours_absents: number;
    jours_off_planning: number;
    taux_presence_pct: number;
    total_retard_min: number;
    details: SuiviJourDetail[];
}

// ═══════════════════════════════════════════════════════════════════════
// PLANNING — Types
// ═══════════════════════════════════════════════════════════════════════

export interface PlanningJour {
    debut: string; // "08:00" ou "OFF"
    fin: string;
    pause: string;
}

export type PlanningJours = Record<
    | "lundi"
    | "mardi"
    | "mercredi"
    | "jeudi"
    | "vendredi"
    | "samedi"
    | "dimanche",
    PlanningJour
>;

export interface PlanningDetail {
    source: "mensuel" | "hebdomadaire";
    annee: number | null;
    mois: number | null;
    jours: PlanningJours;
    updated_at: string | null;
}

export interface PlanningEmployeResult {
    employe_id: string;
    annee: number;
    mois: number;
    mensuel: PlanningDetail | null;
    hebdomadaire: PlanningDetail | null;
    actif: PlanningDetail | null;
}

export interface PlanningTousEmploye {
    employe_id: string;
    matricule: string;
    nom: string;
    prenom: string;
    poste: string;
    source: "mensuel" | "hebdomadaire" | "aucun";
    jours: PlanningJours;
}

export interface PlanningTousResult {
    annee: number;
    mois: number;
    employes: PlanningTousEmploye[];
}

// ═══════════════════════════════════════════════════════════════════════
// PLANNING — Routes
// ═══════════════════════════════════════════════════════════════════════

/** GET /schedule/employe/{id} — planning actif d'un employé (mensuel > hebdo) */
export async function getPlanningEmploye(
  employeId: string,
  annee?: number,
  mois?: number,
): Promise<PlanningEmployeResult> {
  return api(`/api/params/schedule/employe/${employeId}`, { query: { annee, mois } });
}

/** GET /schedule/tous — vue consolidée du planning de tous les employés */
export async function getPlanningTousEmployes(
  annee?: number,
  mois?: number,
): Promise<PlanningTousResult> {
  return api("/api/params/schedule/tous", { query: { annee, mois } });
}

// ═══════════════════════════════════════════════════════════════════════
// SUIVI — Présence vs Planning (jour / semaine / mois)
// ═══════════════════════════════════════════════════════════════════════

export async function suiviJour(dateStr?: string): Promise<SuiviJourResult> {
    return api("/api/presence/suivi/jour", { query: { date_str: dateStr } });
}

export async function suiviSemaineEmploye(employeId: string, dateRef?: string) {
    return api(`/api/presence/suivi/employe/${employeId}/semaine`, {
        query: { date_ref: dateRef },
    });
}

export async function suiviMoisEmploye(
    employeId: string,
    annee?: number,
    mois?: number,
) {
    return api(`/api/presence/suivi/employe/${employeId}/mois`, {
        query: { annee, mois },
    });
}
