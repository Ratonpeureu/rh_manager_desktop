import { api, ApiError, API_BASE, getToken } from "@/lib/api";

const BASE = "/api/repertoire";

// ── helper téléchargement blob authentifié ──────────────────────────────
async function downloadBlob(
  path: string,
  query?: Record<string, any>,
): Promise<{ blob: Blob; filename: string }> {
  const url = new URL(path, API_BASE || window.location.origin);
  if (query) {
    Object.entries(query).forEach(([k, v]) => {
      if (v === undefined || v === null || v === "") return;
      url.searchParams.set(k, String(v));
    });
  }

  const headers: Record<string, string> = {};
  const t = getToken();
  if (t) headers["Authorization"] = `Bearer ${t}`;

  const res = await fetch(url.toString(), { headers, credentials: "include" });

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
  const filename = match ? match[1] : "document";

  return { blob: await res.blob(), filename };
}

// ── Types ────────────────────────────────────────────────────────────────
export type EmployeStatutFilter = "Tous" | "Actifs" | "Inactifs" | string;

export interface RepertoireEmploye {
  id: string;
  nom?: string;
  prenom?: string;
  poste?: string;
  email?: string;
  telephone?: string;
  departement?: string;
  statut?: string;
  actif?: boolean;
  [key: string]: any;
}

export interface RepertoireListResult {
  employees?: RepertoireEmploye[];
  total?: number;
  [key: string]: any;
}

// ── ROUTES ─────────────────────────────────────────────────────────────────

/**
 * GET /employees — recherche/liste des employés (tâche Celery, poll auto).
 * @param q      Recherche par nom, ID, poste, email…
 * @param status Filtre : "Tous" | "Actifs" | "Inactifs"
 */
export async function repertoireEmployees(
  q = "",
  status: EmployeStatutFilter = "Tous",
): Promise<RepertoireListResult> {
  return api(`${BASE}/employees`, {
    query: { q, status },
  });
}

/** GET /employees/{emp_id} — détail d'un employé (tâche Celery, poll auto). */
export async function repertoireEmployeeDetail(
  empId: string,
): Promise<RepertoireEmploye> {
  return api(`${BASE}/employees/${empId}`);
}

/** POST /refresh — recharge le répertoire (tâche Celery, poll auto). */
export async function repertoireRefresh(): Promise<Record<string, any>> {
  return api(`${BASE}/refresh`, { method: "POST" });
}

// ── EXPORT ───────────────────────────────────────────────────────────────

/**
 * GET /export-excel — télécharge la liste des employés au format Excel.
 * Le fichier est généré à la volée côté serveur (blob authentifié).
 */
export function repertoireExportExcel(): Promise<{
  blob: Blob;
  filename: string;
}> {
  return downloadBlob(`${BASE}/export-excel`);
}