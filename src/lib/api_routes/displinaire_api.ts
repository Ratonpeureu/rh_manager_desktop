import { api ,buildUrl,ApiError,getToken } from '@/lib/api'



// ═══════════════════════════════════════════════════════════════════════
// DISCIPLINAIRE — Demandes RH, Sanctions, Jours MAP, Tableau de bord
// Préfixe backend : /api/disciplinaire
// ═══════════════════════════════════════════════════════════════════════

// ── Types ──────────────────────────────────────────────────────────────

export type TypeDemandeRH =
    | "justification_absence"
    | "justification_retard"
    | "demande_explication"
    | "avertissement"
    | "mise_en_demeure"
    | "autre";

export type StatutDemandeRH =
    | "en_attente"
    | "repondu"
    | "ignore"
    | "action_rh"
    | "cloture";

export type DecisionRH = "sans_suite" | "sanction_appliquee" | "accepte";

export type TypeSanction =
    | "avertissement_ecrit"
    | "blâme"
    | "mise_a_pied"
    | "retenue_salaire"
    | "licenciement"
    | "autre";

export type StatutSanction =
    | "notifiee"
    | "en_attente_paie"
    | "appliquee"
    | "annulee";

export type ModeRetenue = "fixe" | "pourcentage" | "prorata_jours" | "horaire";

export type DecisionRecours = "maintenu" | "annule" | "allege";

export type StatutJourMAP = "suspendu" | "annule";

export interface DemandeRH {
    id: string;
    entreprise_id: string;
    employe_id: string;
    type_demande: TypeDemandeRH | string;
    objet: string;
    message: string;
    contexte?: Record<string, any> | null;
    delai_reponse_jours: number;
    date_limite_reponse?: string | null;
    statut: StatutDemandeRH | string;
    reponse_employe?: string | null;
    date_reponse?: string | null;
    piece_justificative_b64?: string | null;
    decision_rh?: DecisionRH | string | null;
    note_decision_rh?: string | null;
    sanction_id?: string | null;
    cree_par: string;
    notifie_email: boolean;
    document_genere_id?: string | null;
    doc_rh_id?: string | null;
    created_at: string;
    updated_at: string;
    
}

export interface SanctionAppliquee {
    id: string;
    entreprise_id: string;
    employe_id: string;
    type_sanction: TypeSanction | string;
    libelle: string;
    motif: string;
    periode_paie?: string | null;
    dates_mise_a_pied?: string[] | null;
    nb_jours_mise_a_pied: number;
    mode_retenue?: ModeRetenue | string | null;
    montant_retenue?: number | null;
    pourcentage_retenue?: number | null;
    nb_heures_retenue?: number | null;
    effet_paie: boolean;
    element_paie_id?: string | null;
    montant_retenue_calcule?: number | null;
    effet_planning: boolean;
    planning_mis_a_jour: boolean;
    demande_rh_id?: string | null;
    statut: StatutSanction | string;
    recours_employe?: string | null;
    date_recours?: string | null;
    decision_recours?: DecisionRecours | string | null;
    note_recours_rh?: string | null;
    cree_par: string;
    notifie_email: boolean;
    document_genere_id?: string | null;
    doc_rh_id?: string | null;
    created_at: string;
    updated_at: string;
}

export interface JourMiseAPied {
    id: string;
    entreprise_id: string;
    employe_id: string;
    sanction_id: string;
    date_jour: string; // YYYY-MM-DD
    periode_paie: string; // YYYY-MM
    statut: StatutJourMAP | string;
    created_at: string;
}

export interface CreerDemandeRHPayload {
    employe_id: string;
    type_demande?: TypeDemandeRH | string;
    objet: string;
    message: string;
    contexte?: Record<string, any>;
    delai_reponse_jours?: number;
    notifie_email?: boolean;
}

export interface RepondreDemandePayload {
    reponse: string;
    piece_justificative_b64?: string | null;
}

export interface SanctionData {
    type_sanction: TypeSanction | string;
    libelle: string;
    motif?: string;
    periode_paie?: string | null;
    dates_mise_a_pied?: string[] | null;
    mode_retenue?: ModeRetenue | string | null;
    montant_retenue?: number | null;
    pourcentage_retenue?: number | null;
    nb_heures_retenue?: number | null;
    effet_paie?: boolean;
    effet_planning?: boolean;
}

export interface DeciderSuitePayload {
    decision: DecisionRH | string; // sans_suite | accepte | sanction_appliquee
    note_decision?: string | null;
    sanction_data?: SanctionData | null; // requis si decision=sanction_appliquee
}

export interface SanctionDirectePayload {
    employe_id: string;
    type_sanction: TypeSanction | string;
    libelle: string;
    motif?: string;
    periode_paie?: string | null;
    dates_mise_a_pied?: string[] | null;
    mode_retenue?: ModeRetenue | string | null;
    montant_retenue?: number | null;
    pourcentage_retenue?: number | null;
    nb_heures_retenue?: number | null;
    effet_paie?: boolean;
    effet_planning?: boolean;
    notifie_email?: boolean;
    overrides_document?: Record<string, string>;
}

export interface RecoursPayload {
    texte_recours: string;
}

export interface DeciderRecoursPayload {
    decision: DecisionRecours | string; // maintenu | annule | allege
    note?: string | null;
    nouveau_montant?: number | null; // requis si decision=allege
}

export interface DemandeAvecSanction extends DemandeRH {
    sanction?: SanctionAppliquee;
}



export type ObjetDisciplinaire = "sanction" | "demande_rh";

/** Ce que l'API renvoie sur le document généré à la création d'une sanction / demande. */
export interface ResumeDocument {
    genere: boolean;
    raison?: string;            // si genere=false : pourquoi
    document_id?: string;
    doc_rh_id?: string;
    nom_fichier?: string;
    format?: "docx" | "xlsx";
    pdf_disponible?: boolean;
}

export interface SanctionAvecDocument extends SanctionAppliquee {
    document?: ResumeDocument;
}

export interface DemandeAvecDocument extends DemandeRH {
    document?: ResumeDocument;
}

export interface LigneConfigDocument {
    type_code: string;
    type_label: string;
    configure: boolean;
    template_id: string | null;
    template_nom: string | null;
    actif: boolean;
    generer_pdf: boolean;
}

export type ConfigDocuments = Record<ObjetDisciplinaire, LigneConfigDocument[]>;

export interface ConfigDocumentPayload {
    template_id: string;
    actif?: boolean;
    generer_pdf?: boolean;
}

export interface DiscBlob {
    blob: Blob;
    filename: string;
}
export interface TableauDeBordDisciplinaire {
    employe_id: string | null;
    demandes: {
        total: number;
        en_attente: number;
        repondu: number;
        ignore: number;
        cloture: number;
        liste: DemandeRH[];
    };
    sanctions: {
        total: number;
        en_attente_paie: number;
        appliquees: number;
        annulees: number;
        total_retenu_fcfa: number;
        liste: SanctionAppliquee[];
    };
    jours_mise_a_pied: {
        total_actifs: number;
        par_periode: Record<string, string[]>;
    };
}

// ── DEMANDES RH ─────────────────────────────────────────────────────────

export async function discDemandesList(
    opts: {
        employe_id?: string;
        type_demande?: TypeDemandeRH | string;
        statut?: StatutDemandeRH | string;
    } = {},
): Promise<DemandeRH[]> {
    return api("/api/disciplinaire/demandes", {
        query: { ...opts },
        rawJson: true,
    });
}

export async function discDemandeCreer(
    payload: CreerDemandeRHPayload,
): Promise<DemandeAvecDocument> {
    return api("/api/disciplinaire/demandes", {
        method: "POST",
        body: payload,
        rawJson: true,
    });
}

export async function discDemandeDetail(demandeId: string): Promise<DemandeRH> {
    return api(`/api/disciplinaire/demandes/${demandeId}`, { rawJson: true });
}

export async function discDemandeRepondre(
    demandeId: string,
    employeId: string,
    payload: RepondreDemandePayload,
): Promise<DemandeRH> {
    return api(`/api/disciplinaire/demandes/${demandeId}/repondre`, {
        method: "POST",
        body: payload,
        query: { employe_id: employeId },
        rawJson: true,
    });
}

export async function discDemandeDecider(
    demandeId: string,
    payload: DeciderSuitePayload,
): Promise<DemandeAvecSanction> {
    return api(`/api/disciplinaire/demandes/${demandeId}/decider`, {
        method: "POST",
        body: payload,
        rawJson: true,
    });
}

export async function discDemandesMarquerIgnorees(): Promise<{
    demandes_marquees_ignorees: number;
}> {
    return api("/api/disciplinaire/demandes/marquer-ignorees", {
        method: "POST",
        rawJson: true,
    });
}

// ── SANCTIONS ───────────────────────────────────────────────────────────

export async function discSanctionsList(
    opts: {
        employe_id?: string;
        type_sanction?: TypeSanction | string;
        statut?: StatutSanction | string;
        periode_paie?: string;
    } = {},
): Promise<SanctionAppliquee[]> {
    return api("/api/disciplinaire/sanctions", {
        query: { ...opts },
        rawJson: true,
    });
}

export async function discSanctionCreer(
    payload: SanctionDirectePayload,
): Promise<SanctionAvecDocument> {
    return api("/api/disciplinaire/sanctions", {
        method: "POST",
        body: payload,
        rawJson: true,
    });
}

export async function discSanctionsEnAttentePaie(
    periodePaie: string,
): Promise<SanctionAppliquee[]> {
    return api(`/api/disciplinaire/sanctions/en-attente/${periodePaie}`, {
        rawJson: true,
    });
}

export async function discSanctionDetail(
    sanctionId: string,
): Promise<SanctionAppliquee> {
    return api(`/api/disciplinaire/sanctions/${sanctionId}`, { rawJson: true });
}

export async function discSanctionAnnuler(
    sanctionId: string,
    note?: string | null,
): Promise<SanctionAppliquee> {
    return api(`/api/disciplinaire/sanctions/${sanctionId}/annuler`, {
        method: "POST",
        body: { note: note ?? null },
        rawJson: true,
    });
}

export async function discSanctionMarquerAppliquee(
    sanctionId: string,
): Promise<SanctionAppliquee> {
    return api(`/api/disciplinaire/sanctions/${sanctionId}/marquer-appliquee`, {
        method: "POST",
        rawJson: true,
    });
}

export async function discSanctionRecours(
    sanctionId: string,
    employeId: string,
    payload: RecoursPayload,
): Promise<SanctionAppliquee> {
    return api(`/api/disciplinaire/sanctions/${sanctionId}/recours`, {
        method: "POST",
        body: payload,
        query: { employe_id: employeId },
        rawJson: true,
    });
}

export async function discSanctionRecoursDecider(
    sanctionId: string,
    payload: DeciderRecoursPayload,
): Promise<SanctionAppliquee> {
    return api(`/api/disciplinaire/sanctions/${sanctionId}/recours/decider`, {
        method: "POST",
        body: payload,
        rawJson: true,
    });
}

// ── JOURS DE MISE À PIED ────────────────────────────────────────────────

export async function discJoursMap(
    opts: {
        employe_id?: string;
        periode_paie?: string;
    } = {},
): Promise<JourMiseAPied[]> {
    return api("/api/disciplinaire/map", { query: { ...opts }, rawJson: true });
}

// ── TABLEAU DE BORD DISCIPLINAIRE ───────────────────────────────────────

export async function discTableauDeBord(): Promise<TableauDeBordDisciplinaire> {
    return api("/api/disciplinaire/tableau-de-bord", { rawJson: true });
}

export async function discTableauDeBordEmploye(
    employeId: string,
): Promise<TableauDeBordDisciplinaire> {
    return api(`/api/disciplinaire/tableau-de-bord/${employeId}`, {
        rawJson: true,
    });
}








// ── CONFIGURATEUR DES DOCUMENTS (template par type) ─────────────────────

export async function discConfigDocumentsList(): Promise<ConfigDocuments> {
    return api("/api/disciplinaire/configuration-documents", { rawJson: true });
}

export async function discConfigDocumentSet(
    objet: ObjetDisciplinaire,
    typeCode: string,
    payload: ConfigDocumentPayload,
): Promise<{
    objet: string;
    type_code: string;
    template_id: string;
    template_nom: string;
    actif: boolean;
    generer_pdf: boolean;
}> {
    return api(
        `/api/disciplinaire/configuration-documents/${objet}/${encodeURIComponent(typeCode)}`,
        {
            method: "PUT",
            body: {
                template_id: payload.template_id,
                actif: payload.actif ?? true,
                generer_pdf: payload.generer_pdf ?? true,
            },
            rawJson: true,
        },
    );
}

export async function discConfigDocumentDelete(
    objet: ObjetDisciplinaire,
    typeCode: string,
): Promise<void> {
    await api(
        `/api/disciplinaire/configuration-documents/${objet}/${encodeURIComponent(typeCode)}`,
        { method: "DELETE", rawJson: true },
    );
}

// ── DOCUMENTS LIÉS (téléchargement / régénération) ──────────────────────

async function discDownloadBinaire(
    path: string,
    query?: Record<string, any>,
    fallbackFilename = "document",
): Promise<DiscBlob> {
    const t = getToken();
    const headers: Record<string, string> = {};
    if (t) headers["Authorization"] = `Bearer ${t}`;

    const res = await fetch(buildUrl(path, query), { headers, credentials: "include" });
    if (!res.ok) {
        let data: any = null;
        try {
            data = await res.json();
        } catch {}
        throw new ApiError(
            data?.detail || data?.message || `Erreur ${res.status}`,
            res.status,
            data,
        );
    }
    const cd = res.headers.get("content-disposition") || "";
    const star = cd.match(/filename\*=UTF-8''([^;]+)/i);
    const plain = cd.match(/filename="?([^";]+)"?/i);
    const filename = star
        ? decodeURIComponent(star[1])
        : plain
          ? plain[1]
          : fallbackFilename;
    return { blob: await res.blob(), filename };
}

export function discSaveBlob(payload: DiscBlob) {
    const url = URL.createObjectURL(payload.blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = payload.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function discSanctionDocument(
    sanctionId: string,
    format: "pdf" | "docx" = "pdf",
): Promise<DiscBlob> {
    return discDownloadBinaire(
        `/api/disciplinaire/sanctions/${sanctionId}/document`,
        { format },
        `sanction_${sanctionId}.${format}`,
    );
}

export function discDemandeDocument(
    demandeId: string,
    format: "pdf" | "docx" = "pdf",
): Promise<DiscBlob> {
    return discDownloadBinaire(
        `/api/disciplinaire/demandes/${demandeId}/document`,
        { format },
        `demande_${demandeId}.${format}`,
    );
}

export async function discSanctionRegenererDocument(
    sanctionId: string,
    renvoyerEmail = false,
): Promise<SanctionAvecDocument> {
    return api(`/api/disciplinaire/sanctions/${sanctionId}/regenerer-document`, {
        method: "POST",
        query: { renvoyer_email: String(renvoyerEmail) },
        rawJson: true,
    });
}

export async function discDemandeRegenererDocument(
    demandeId: string,
    renvoyerEmail = false,
): Promise<DemandeAvecDocument> {
    return api(`/api/disciplinaire/demandes/${demandeId}/regenerer-document`, {
        method: "POST",
        query: { renvoyer_email: String(renvoyerEmail) },
        rawJson: true,
    });
}