import { api ,buildUrl } from '@/lib/api'





// ═══════════════════════════════════════════════════════════════════════
// POINTAGES
// ═══════════════════════════════════════════════════════════════════════
export async function getPointages(empId: string, limit = 50) {
    return api(`/api/rh/employes/${empId}/pointages`, { query: { limit } });
}

export async function getPointageToday(empId: string, cibleDate?: string) {
    return api(`/api/rh/employes/${empId}/pointages/today`, {
        query: { cible_date: cibleDate },
    });
}

export async function doPointage(empId: string, action: string, heure: string) {
    return api(`/api/rh/employes/${empId}/pointage`, {
        method: "POST",
        body: { action, heure },
    });
}

export async function upsertPointage(ptg: Record<string, any>) {
    return api("/api/rh/pointages/upsert", { method: "POST", body: ptg });
}

// ═══════════════════════════════════════════════════════════════════════
// PRESENCE
// ═══════════════════════════════════════════════════════════════════════
export async function presenceSearch(q: string) {
    return api("/api/presence/employees", { query: { q } });
}

export async function presenceStats() {
    return api("/api/presence/stats");
}

export async function presenceQuickPointage(empId: string, action: string) {
    return api("/api/presence/pointage/quick", {
        method: "POST",
        body: { emp_id: empId, action },
    });
}

export async function presenceManualPointage(payload: {
    emp_id: string;
    date_str?: string;
    arrivee?: string;
    pause?: string;
    fin_pause?: string;
    depart?: string;
}) {
    return api("/api/presence/pointage/manual", {
        method: "POST",
        body: payload,
    });
}

export async function presenceCalendar(year?: number, month?: number) {
    return api("/api/presence/calendar", { query: { year, month } });
}

export async function presenceDaily(dateStr?: string) {
    return api("/api/presence/daily", { query: { date_str: dateStr } });
}
