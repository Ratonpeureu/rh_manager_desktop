import { api ,buildUrl,ApiError,getToken } from '@/lib/api'



// ═══════════════════════════════════════════════════════════════════════
// ENTREPRISE PROFILE
// ═══════════════════════════════════════════════════════════════════════
export async function entrepriseGetProfile(): Promise<any> {
    return api("/entreprise/profile/"); // ← ajoute le slash final
}

export async function entrepriseGetHistoriqueDemandes(): Promise<any> {
    return api("/entreprise/profile/historique"); // ← retire "/demandes"
}
export async function entrepriseDemanderResiliation(payload: {
    raison: string;
    details?: string;
}): Promise<any> {
    return api("/entreprise/profile/resiliation", {
        method: "POST",
        body: payload,
    });
}

export async function entrepriseDemanderSuppressionDonnees(payload: {
    type_demande: "suppression" | "export";
    raison: string;
    details?: string;
}): Promise<any> {
    return api("/entreprise/profile/donnees/suppression", {
        method: "POST",
        body: payload,
    });
}

export async function entrepriseExportDonnees(): Promise<any> {
    return api("/entreprise/profile/donnees/export");
}

export async function entrepriseDownloadExport(token: string): Promise<Blob> {
    const t = getToken();
    const headers: Record<string, string> = {};
    if (t) headers["Authorization"] = `Bearer ${t}`;
    const res = await fetch(
        buildUrl(`/entreprise/profile/donnees/download/${token}`),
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
    return res.blob();
}

export async function entrepriseCreerTicketSupport(payload: {
    sujet: string;
    message: string;
    categorie?: string;
    priorite?: string;
}): Promise<any> {
    return api("/entreprise/profile/support", {
        method: "POST",
        body: payload,
    });
}

export async function entrepriseGetTicketsSupport(): Promise<any> {
    return api("/entreprise/profile/support/tickets");
}
