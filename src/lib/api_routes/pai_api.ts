import { api ,buildUrl,ApiError,getToken } from '@/lib/api'



// ═══════════════════════════════════════════════════════════════════════
// PAIE — Templates bulletin personnalisé
// ═══════════════════════════════════════════════════════════════════════

/** GET /api/paie/config/template-bulletin */
export async function getTemplateBulletin() {
    return api("/api/paie/config/template-bulletin");
}

/** PUT /api/paie/config/template-bulletin (active un template) */
export async function putTemplateBulletin(templateId: string) {
    return api("/api/paie/config/template-bulletin", {
        method: "PUT",
        body: { template_id: templateId },
    });
}

/** DELETE /api/paie/config/template-bulletin (désactive le template) */
export async function delTemplateBulletin() {
    return api("/api/paie/config/template-bulletin", { method: "DELETE" });
}

/** POST /api/paie/bulletins/{bulletinId}/regenerer-pdf-base */
export async function regenererPdfBaseBulletin(bulletinId: string) {
    return api(`/api/paie/bulletins/${bulletinId}/regenerer-pdf-base`, {
        method: "POST",
    });
}

async function fetchBlob(
    path: string,
    query?: Record<string, any>,
): Promise<{ blob: Blob; filename: string | null }> {
    const t = getToken();
    const headers: Record<string, string> = {};
    if (t) headers["Authorization"] = `Bearer ${t}`;
    const res = await fetch(buildUrl(path, query), { headers, credentials: "include" });
    if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new ApiError(data.detail || data.message || `Erreur ${res.status}`, res.status, data);
    }
    const cd = res.headers.get("content-disposition") || "";
    const m = cd.match(/filename="?([^"]+)"?/i);
    return { blob: await res.blob(), filename: m ? m[1] : null };
}

/** GET aperçu PDF d'un template (sur un vrai bulletin) → Blob */
export async function apercuTemplateBulletin(
    templateId: string,
    params?: { bulletin_id?: string; employe_id?: string },
) {
    return fetchBlob(`/api/paie/config/template-bulletin/apercu/${templateId}`, {
        bulletin_id: params?.bulletin_id,
        employe_id: params?.employe_id,
    });
}

/** GET /api/paie/bulletins/{id}/pdf → Blob */
export async function downloadBulletinPdf(bulletinId: string) {
    const r = await fetchBlob(`/api/paie/bulletins/${bulletinId}/pdf`);
    return { blob: r.blob, filename: r.filename ?? `bulletin_${bulletinId.slice(0, 8)}.pdf` };
}

// ═══════════════════════════════════════════════════════════════════════
// PAIE — Configuration (taux légaux, régime par défaut)
// ═══════════════════════════════════════════════════════════════════════


export async function listReglesPaie(actifOnly = false) {
    return api("/api/paie/regles", { query: { actif_only: actifOnly } });
}

export async function createReglePaie(data: Record<string, any>) {
    return api("/api/paie/regles", { method: "POST", body: data });
}

export async function updateReglePaie(
    regleId: string,
    updates: Record<string, any>,
) {
    return api(`/api/paie/regles/${regleId}`, { method: "PUT", body: updates });
}

export async function deleteReglePaie(regleId: string) {
    return api(`/api/paie/regles/${regleId}`, { method: "DELETE" });
}

export async function toggleReglePaie(regleId: string, actif: boolean) {
    return api(`/api/paie/regles/${regleId}/toggle`, {
        method: "PATCH",
        body: { actif },
    });
}

export async function seedReglesSenegal() {
    return api("/api/paie/regles/seed-senegal", { method: "POST" });
}

// ═══════════════════════════════════════════════════════════════════════
// PAIE — Configuration (taux légaux, régime par défaut)
// ═══════════════════════════════════════════════════════════════════════

export async function getConfigPaie() {
    return api("/api/paie/config");
}

export async function updateConfigPaie(updates: Record<string, any>) {
    return api("/api/paie/config", { method: "PUT", body: updates });
}

export async function setRegimeDefaut(regimeId: string) {
    return api("/api/paie/config/regime-defaut", {
        method: "PUT",
        body: { regime_id: regimeId },
    });
}

// ═══════════════════════════════════════════════════════════════════════
// PAIE — Éléments manuels (avances, rappels, retenues exceptionnelles)
// ═══════════════════════════════════════════════════════════════════════

export async function listElementsPaie(employeId: string, periode: string) {
    return api(`/api/paie/${employeId}/${periode}/elements`);
}

export async function addElementPaie(
    employeId: string,
    periode: string,
    data: Record<string, any>,
) {
    return api(`/api/paie/${employeId}/${periode}/elements`, {
        method: "POST",
        body: data,
    });
}

export async function deleteElementPaie(
    employeId: string,
    periode: string,
    elementId: string,
) {
    return api(`/api/paie/${employeId}/${periode}/elements/${elementId}`, {
        method: "DELETE",
    });
}

// ═══════════════════════════════════════════════════════════════════════
// PAIE — Calcul bulletins
// ═══════════════════════════════════════════════════════════════════════

export async function calculerBulletin(
    employeId: string,
    periode: string,
    contexte: Record<string, any> = {},
) {
    return api(`/api/paie/${employeId}/${periode}/calculer`, {
        method: "POST",
        body: contexte,
    });
}

export async function batchCalculerBulletins(
    periode: string,
    employeIds?: string[] | null,
    contextes?: Record<string, any> | null,
) {
    return api(`/api/paie/batch/${periode}`, {
        method: "POST",
        body: { employe_ids: employeIds ?? null, contextes: contextes ?? null },
    });
}

// ═══════════════════════════════════════════════════════════════════════
// PAIE — Lecture bulletins
// ═══════════════════════════════════════════════════════════════════════

export async function listBulletins(
    opts: {
        periode?: string;
        employe_id?: string;
        statut?: string;
    } = {},
) {
    return api("/api/paie/bulletins", { query: opts });
}

export async function getBulletin(bulletinId: string) {
    return api(`/api/paie/bulletins/${bulletinId}`);
}

// ═══════════════════════════════════════════════════════════════════════
// PAIE — Workflow validation
// ═══════════════════════════════════════════════════════════════════════

export async function validerRhBulletin(bulletinId: string) {
    return api(`/api/paie/bulletins/${bulletinId}/valider-rh`, {
        method: "POST",
    });
}

export async function rejeterBulletin(bulletinId: string, commentaire: string) {
    return api(`/api/paie/bulletins/${bulletinId}/rejeter`, {
        method: "POST",
        body: { commentaire },
    });
}

export async function validerComptaBulletin(bulletinId: string) {
    return api(`/api/paie/bulletins/${bulletinId}/valider-compta`, {
        method: "POST",
    });
}

export async function marquerBulletinPaye(
    bulletinId: string,
    datePaiement: string,
) {
    return api(`/api/paie/bulletins/${bulletinId}/marquer-paye`, {
        method: "POST",
        body: { date_paiement: datePaiement },
    });
}

// ═══════════════════════════════════════════════════════════════════════
// PAIE — Vue comptable
// ═══════════════════════════════════════════════════════════════════════

export async function getMasseSalariale(periode: string) {
    return api(`/api/paie/masse-salariale/${periode}`);
}

// ═══════════════════════════════════════════════════════════════════════
// PAIE — Régimes de paiement
// ═══════════════════════════════════════════════════════════════════════

export async function listRegimes(actifOnly = false) {
    return api("/api/paie/regimes", { query: { actif_only: actifOnly } });
}

export async function createRegime(data: Record<string, any>) {
    return api("/api/paie/regimes", { method: "POST", body: data });
}

export async function updateRegime(
    regimeId: string,
    data: Record<string, any>,
) {
    return api(`/api/paie/regimes/${regimeId}`, { method: "PUT", body: data });
}

export async function deleteRegime(regimeId: string) {
    return api(`/api/paie/regimes/${regimeId}`, { method: "DELETE" });
}

// ── Régime ↔ Employé ─────────────────────────────────────────────────

export async function assignerRegimeEmploye(
    employeId: string,
    regimeId: string,
    dateDebut = "",
    dateFin: string | null = null,
) {
    return api(`/api/paie/employes/${employeId}/regime`, {
        method: "POST",
        body: { regime_id: regimeId, date_debut: dateDebut, date_fin: dateFin },
    });
}

export async function retirerRegimeEmploye(employeId: string) {
    return api(`/api/paie/employes/${employeId}/regime`, { method: "DELETE" });
}

export async function getRegimeEmploye(employeId: string, periode?: string) {
    return api(`/api/paie/employes/${employeId}/regime`, {
        query: { periode },
    });
}

// ═══════════════════════════════════════════════════════════════════════
// PAIE — Initialisation (une seule fois par entreprise)
// ═══════════════════════════════════════════════════════════════════════

export async function initPaieEntreprise() {
    return api("/api/paie/init", { method: "POST" });
}



// ═══════════════════════════════════════════════════════════════════════
// PAIE — Automatisation (planifications + déclenchement manuel)
// ═══════════════════════════════════════════════════════════════════════

export type TypeTacheAutomation =
    | "generer_bulletins"
    | "export_excel_paie"
    | "rapport_comparatif"
    | "comparatif_profils";

export interface PlanificationPaie {
    id: string;
    entreprise_id: string;
    type_tache: TypeTacheAutomation;
    jour_du_mois: number;
    heure_execution: string;
    actif: boolean;
    regime_ids?: string[] | null;
    employe_ids?: string[] | null;
    postes_cibles?: string[] | null;
    options?: Record<string, any>;
    derniere_execution?: string | null;
    dernier_statut?: string | null;
    dernier_message?: string | null;
    nombre_executions?: number;
    created_at?: string;
    updated_at?: string;
    created_by?: string;
}

export interface PlanificationCreatePayload {
    type_tache: TypeTacheAutomation;
    jour_du_mois?: number;
    heure_execution?: string;
    actif?: boolean;
    regime_ids?: string[] | null;
    employe_ids?: string[] | null;
    postes_cibles?: string[] | null;
    options?: Record<string, any>;
}

export interface LancerManuellementPayload {
    periode: string; // YYYY-MM
    employe_ids?: string[] | null;
    regime_ids?: string[] | null;
    postes_cibles?: string[] | null;
    criteres?: string[] | null;
    envoyer_email?: boolean;
    destinataires?: string[] | null;
}

// ── Planifications (CRUD) ───────────────────────────────────────────
export async function listPlanifications(): Promise<PlanificationPaie[]> {
    return api("/api/paie/planifications");
}
export async function createPlanification(
    body: PlanificationCreatePayload,
): Promise<PlanificationPaie> {
    return api("/api/paie/planifications", { method: "POST", body });
}
export async function updatePlanification(
    id: string,
    body: PlanificationCreatePayload,
): Promise<PlanificationPaie> {
    return api(`/api/paie/planifications/${id}`, { method: "PUT", body });
}
export async function deletePlanification(id: string) {
    return api(`/api/paie/planifications/${id}`, { method: "DELETE" });
}
export async function togglePlanification(id: string, actif: boolean) {
    return api(`/api/paie/planifications/${id}/toggle`, {
        method: "PATCH",
        body: { actif },
    });
}

// ── Déclenchement manuel ────────────────────────────────────────────
export async function lancerBulletins(body: LancerManuellementPayload) {
    return api("/api/paie/lancer/bulletins", { method: "POST", body });
}
export async function lancerExportExcel(body: LancerManuellementPayload) {
    return api("/api/paie/lancer/export-excel", { method: "POST", body });
}
export async function lancerRapportComparatif(
    body: LancerManuellementPayload,
    typeRapport: "mensuel" | "profils" = "mensuel",
) {
    return api("/api/paie/lancer/rapport-comparatif", {
        method: "POST",
        body,
        query: { type_rapport: typeRapport },
    });
}



// ═══════════════════════════════════════════════════════════════════════
// PAIE — Téléchargement bulletin Excel
// ═══════════════════════════════════════════════════════════════════════

/** GET /api/paie/bulletins/{id}/excel — télécharge le bulletin en .xlsx (Blob) */
export async function downloadBulletinExcel(
    bulletinId: string,
): Promise<{ blob: Blob; filename: string }> {
    const t = getToken();
    const headers: Record<string, string> = {};
    if (t) headers["Authorization"] = `Bearer ${t}`;
    const res = await fetch(
        buildUrl(`/api/paie/bulletins/${bulletinId}/excel`),
        {
            headers,
            credentials: "include",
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
    const cd = res.headers.get("content-disposition") || "";
    const match = cd.match(/filename="?([^"]+)"?/i);
    const filename = match
        ? match[1]
        : `bulletin_${bulletinId.slice(0, 8)}.xlsx`;
    return { blob: await res.blob(), filename };
}

// ═══════════════════════════════════════════════════════════════════════
// PAIE — Règle salariale (SALAIRE_BASE) par régime
// ═══════════════════════════════════════════════════════════════════════

export interface SalaireRule {
    id: string;
    regime_id: string;
    mode_calcul: "fixe" | "horaire" | string;
    montant_fixe: number | null;
    taux_horaire: number | null;
}

/** GET /api/paie/regimes/{id}/salaire-rule — règle SALAIRE_BASE du régime */
export async function getSalaireRule(regimeId: string): Promise<SalaireRule> {
    return api(`/api/paie/regimes/${regimeId}/salaire-rule`);
}

/** PUT /api/paie/regimes/{id}/salaire-rule — met à jour la règle SALAIRE_BASE */
export async function updateSalaireRule(
    regimeId: string,
    data: {
        mode_calcul?: "fixe" | "horaire";
        montant_fixe?: number;
        taux_horaire?: number;
    },
): Promise<{ ok: boolean }> {
    return api(`/api/paie/regimes/${regimeId}/salaire-rule`, {
        method: "PUT",
        body: data,
    });
}

/** PATCH /api/paie/regimes/{id}/mode-salaire — change le mode de salaire de la règle SALAIRE_BASE */
export async function setRegimeModeSalaire(
    regimeId: string,
    data: {
        mode_calcul?: "fixe" | "horaire";
        montant_fixe?: number;
        taux_horaire?: number;
    },
): Promise<{ ok: boolean }> {
    return api(`/api/paie/regimes/${regimeId}/mode-salaire`, {
        method: "PATCH",
        body: data,
    });
}

// ═══════════════════════════════════════════════════════════════════════
// PAIE — Bulletins rejetés / ZIP / Envoi par email
// ═══════════════════════════════════════════════════════════════════════

/** GET /api/paie/bulletins-rejetes — liste des bulletins rejetés (brouillon + commentaire_rejet) */
export async function getBulletinsRejetes(
    periode?: string,
    employeId?: string,
): Promise<{ total: number; periode: string | null; bulletins: any[] }> {
    return api("/api/paie/bulletins-rejetes", {
        query: { periode, employe_id: employeId },
    });
}

/** GET /api/paie/bulletins/zip/{periode} — ZIP des bulletins (Excel) d'une période (Blob) */
export async function downloadBulletinsZip(
    periode: string,
    opts: { statut?: string; employeIds?: string[] } = {},
): Promise<{ blob: Blob; filename: string }> {
    const t = getToken();
    const headers: Record<string, string> = {};
    if (t) headers["Authorization"] = `Bearer ${t}`;
    const res = await fetch(
        buildUrl(`/api/paie/bulletins/zip/${periode}`, {
            statut: opts.statut,
            employe_ids:
                opts.employeIds && opts.employeIds.length
                    ? opts.employeIds.join(",")
                    : undefined,
        }),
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
    const filename = match ? match[1] : `bulletins_paie_${periode}.zip`;
    return { blob: await res.blob(), filename };
}

export interface EnvoyerBulletinsPayload {
    bulletin_ids?: string[];
    employe_ids?: string[];
    tous?: boolean;
    periode?: string;
    statut?: string;
    message_rh?: string;
    envoyer_aussi_rejete?: boolean;
}

export interface EnvoyerBulletinsResult {
    total: number;
    envoyes: number;
    erreurs: number;
    resultats: Array<Record<string, any>>;
}

/** POST /api/paie/bulletins/envoyer — envoie le(s) bulletin(s) par email interne */
export async function envoyerBulletins(
    payload: EnvoyerBulletinsPayload,
): Promise<EnvoyerBulletinsResult> {
    return api("/api/paie/bulletins/envoyer", {
        method: "POST",
        body: payload,
    });
}

/** POST /api/paie/lancer/envoyer-bulletins — déclenche l'envoi des bulletins via Celery */
export async function lancerEnvoyerBulletins(
    body: LancerManuellementPayload,
    statut = "valide_rh",
    messageRh?: string,
) {
    return api("/api/paie/lancer/envoyer-bulletins", {
        method: "POST",
        body,
        query: { statut, message_rh: messageRh },
    });
}

/** POST /api/paie/lancer/planifications-du-jour — force le scheduler du jour via Celery */
export async function lancerPlanificationsDuJour() {
    return api("/api/paie/lancer/planifications-du-jour", { method: "POST" });
}

/** GET /api/paie/taches/{task_id} — statut d'une tâche Celery paie */
export async function getPaieTaskStatus(taskId: string): Promise<{
    task_id: string;
    statut: string;
    result?: any;
    error?: string;
    info?: any;
}> {
    // rawJson obligatoire : la réponse contient un champ task_id (sinon api() lancerait un polling)
    return api(`/api/paie/taches/${taskId}`, { rawJson: true });
}


export type OrigineTemplate = "regime" | "defaut" | "classique";

export interface TemplateRef {
    id: string;
    nom: string;
    statut: string;
}

export interface TemplateBulletinRegime {
    regime_id: string;
    code: string;
    libelle: string;
    template_explicite: TemplateRef | null; // attribué directement à ce régime
    template_effectif: TemplateRef | null;  // celui réellement utilisé
    origine: OrigineTemplate;
}

export interface TemplatesBulletinParRegime {
    defaut: TemplateRef | null;
    regimes: TemplateBulletinRegime[];
}

/** GET /api/paie/config/templates-bulletin-par-regime */
export async function getTemplatesBulletinParRegime(): Promise<TemplatesBulletinParRegime> {
    return api("/api/paie/config/templates-bulletin-par-regime");
}

/** PUT /api/paie/regimes/{id}/template-bulletin */
export async function setTemplateBulletinRegime(
    regimeId: string,
    templateId: string,
): Promise<{ ok: boolean; regime_id: string; template_bulletin_id: string; devenu_defaut: boolean }> {
    return api(`/api/paie/regimes/${regimeId}/template-bulletin`, {
        method: "PUT",
        body: { template_id: templateId },
    });
}

/** DELETE /api/paie/regimes/{id}/template-bulletin → le régime retombe sur le défaut */
export async function delTemplateBulletinRegime(regimeId: string) {
    return api(`/api/paie/regimes/${regimeId}/template-bulletin`, { method: "DELETE" });
}












