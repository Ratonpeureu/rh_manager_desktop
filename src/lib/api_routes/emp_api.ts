import { api ,buildUrl,ApiError,getToken } from '@/lib/api'



// ═══════════════════════════════════════════════════════════════════════
// EMPLOYEES (RH)
// ═══════════════════════════════════════════════════════════════════════
export async function getEmployes(actifOnly = true) {
    return api("/api/rh/employes", { query: { actif_only: actifOnly } });
}

export async function getEmploye(id: string) {
    return api(`/api/rh/employes/${id}`);
}

export async function saveEmploye(emp: Record<string, any>) {
    return api("/api/rh/employes", { method: "POST", body: emp });
}

export async function deleteEmploye(id: string) {
    return api(`/api/rh/employes/${id}`, { method: "DELETE" });
}

export async function patchEmploye(id: string, fields: Record<string, any>) {
    return api(`/api/rh/employes/${id}`, { method: "PATCH", body: fields });
}






// ═══════════════════════════════════════════════════════════════════════
// REPERTOIRE
// ═══════════════════════════════════════════════════════════════════════
export async function repertoireList(q = "", status = "Tous") {
    return api("/api/repertoire/employees", { query: { q, status } });
}

export async function repertoireDetail(empId: string) {
    return api(`/api/repertoire/employees/${empId}`);
}

export async function repertoireRefresh() {
    return api("/api/repertoire/refresh", { method: "POST" });
}
export async function repertoireExportExcel(): Promise<{
    blob: Blob;
    filename: string;
}> {
    const t = getToken();
    const headers: Record<string, string> = {};
    if (t) headers["Authorization"] = `Bearer ${t}`;

    const res = await fetch(buildUrl("/api/repertoire/export-excel"), {
        headers,
        credentials: "include",
    });

    if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new ApiError(
            data.detail || data.message || `Erreur ${res.status}`,
            res.status,
            data,
        );
    }

    // Récupère le nom de fichier depuis Content-Disposition
    const cd = res.headers.get("content-disposition") || "";
    const match = cd.match(/filename="?([^"]+)"?/i);
    const filename = match
        ? match[1]
        : `employes_${new Date().toISOString().slice(0, 10)}.xlsx`;

    return { blob: await res.blob(), filename };
}





// ═══════════════════════════════════════════════════════════════════════
// EMPLOYES — Nouvelles routes RH (création/maj complète + liées)
// ═══════════════════════════════════════════════════════════════════════

/** PUT /api/rh/employes/{id} — mise à jour complète (employé + régime + moyen de paiement) */
export async function updateEmployeFull(
    empId: string,
    data: Record<string, any>,
) {
    return api(`/api/rh/employes/${empId}`, { method: "PUT", body: data });
}

/** GET /api/rh/employes/{id}/complet — employé + régime + moyen de paiement déchiffrés */
export async function getEmployeComplet(empId: string) {
    return api(`/api/rh/employes/${empId}/complet`);
}

/** PUT /api/rh/employes/{id}/regime — assigner/retirer un régime (regime_id=null pour retirer) */
export async function rhUpdateRegimeEmploye(
    empId: string,
    payload: {
        regime_id: string | null;
        date_debut?: string;
        date_fin?: string | null;
    },
) {
    return api(`/api/rh/employes/${empId}/regime`, {
        method: "PUT",
        body: payload,
    });
}

/** PUT /api/rh/employes/{id}/paiement — créer/maj moyen de paiement (chiffré) */
export async function rhUpdateMoyenPaiement(
    empId: string,
    data: Record<string, any>,
) {
    return api(`/api/rh/employes/${empId}/paiement`, {
        method: "PUT",
        body: data,
    });
}

/** DELETE /api/rh/employes/{id}/paiement */
export async function rhDeleteMoyenPaiement(empId: string) {
    return api(`/api/rh/employes/${empId}/paiement`, { method: "DELETE" });
}

/** PATCH /api/rh/employes/{id}/kpi — score d'évaluation et statut KPI mensuel */
export async function rhUpdateKpi(
    empId: string,
    payload: { score_evaluation?: number | null; kpi_atteint?: boolean | null },
) {
    return api(`/api/rh/employes/${empId}/kpi`, {
        method: "PATCH",
        body: payload,
    });
}




// ═══════════════════════════════════════════════════════════════════════
// EMPLOYEES — Temps de travail en temps réel
// GET /api/employees/{emp_id}/work-time/now
// ═══════════════════════════════════════════════════════════════════════

export interface EmployeeWorkTimePlanning {
    debut: string; // "08:00" ou "OFF"
    fin: string; // "17:00" ou "OFF"
    pause: string; // ex "60min" ou "OFF"
    source: string; // ex "mensuel" | "hebdomadaire" | "defaut"
}

export interface EmployeeWorkTimePointage {
    heure_arrivee: string | null;
    heure_depart: string | null;
    heure_pause: string | null;
    heure_fin_pause: string | null;
    statut: string;
    retard_arrivee_min: number | null;
}

export interface EmployeeWorkTimeNow {
    employe_id: string;
    nom: string;
    date: string; // YYYY-MM-DD
    jour_semaine: string; // lundi, mardi, …
    planning: EmployeeWorkTimePlanning;
    pointage: EmployeeWorkTimePointage | null;
    status: string; // "en service" | "en pause" | "absent" | "terminé" | "off_planning" | …
    minutes_travaillees: number;
    minutes_theoriques_restantes: number;
    heures_sup_provisoires: number;
    theorique_minutes: number;
}

/** GET /api/employees/{emp_id}/work-time/now — temps de travail du jour en temps réel */
export async function getEmployeeWorkTimeNow(
    empId: string,
): Promise<EmployeeWorkTimeNow> {
    return api(`/api/employees/${empId}/work-time/now`, { rawJson: true });
}


// ═══════════════════════════════════════════════════════════════════════
// EMPLOYEES — Champs personnalisés, photos et documents
// Routes: /api/employees/{emp_id}/...
// ═══════════════════════════════════════════════════════════════════════

export interface EmployeeFileMeta {
  id: string;
  filename?: string;
  mime_type?: string;
  type_photo?: string;
  description?: string;
  created_at?: string;
}

export interface EmployeeDownload {
  blob: Blob;
  filename: string;
}

// ── Champs personnalisés ───────────────────────────────────────────────

/** GET /api/employees/{id}/extra-fields */
export async function getEmployeeExtraFields(
  empId: string,
): Promise<Record<string, unknown>> {
  return api(`/api/employees/${empId}/extra-fields`, { rawJson: true });
}

/** PATCH /api/employees/{id}/extra-fields */
export async function updateEmployeeExtraFields(
  empId: string,
  extraFields: Record<string, unknown>,
) {
  return api(`/api/employees/${empId}/extra-fields`, {
    method: "PATCH",
    body: extraFields,
  });
}

/** GET /api/employees/{id}/full — dossier complet */
export async function getEmployeeFull(empId: string) {
  return api(`/api/employees/${empId}/full`, { rawJson: true });
}

// ── Photos multiples ───────────────────────────────────────────────────

/** POST /api/employees/{id}/photos */
export async function uploadEmployeePhoto(
  empId: string,
  file: File,
  options?: {
    typePhoto?: string;
    description?: string;
  },
) {
  const query = new URLSearchParams({
    type_photo: options?.typePhoto ?? "photo",
    description: options?.description ?? "",
  });

  return uploadEmployeeFile(
    `/api/employees/${empId}/photos?${query.toString()}`,
    file,
  );
}

/** GET /api/employees/{id}/photos */
export async function getEmployeePhotos(
  empId: string,
  typePhoto?: string,
): Promise<EmployeeFileMeta[]> {
  return api(`/api/employees/${empId}/photos`, {
    query: typePhoto ? { type_photo: typePhoto } : undefined,
    rawJson: true,
  });
}

/** GET /api/employees/{id}/photos/{photoId} */
export async function downloadEmployeePhoto(
  empId: string,
  photoId: string,
): Promise<EmployeeDownload> {
  return downloadEmployeeFile(
    `/api/employees/${empId}/photos/${photoId}`,
    `photo_${photoId}`,
  );
}

/** DELETE /api/employees/{id}/photos/{photoId} */
export async function deleteEmployeePhoto(
  empId: string,
  photoId: string,
) {
  return api(`/api/employees/${empId}/photos/${photoId}`, {
    method: "DELETE",
  });
}

// ── Documents ──────────────────────────────────────────────────────────

/** POST /api/employees/{id}/documents */
export async function uploadEmployeeDocument(
  empId: string,
  file: File,
) {
  return uploadEmployeeFile(`/api/employees/${empId}/documents`, file);
}

/** GET /api/employees/{id}/documents/{docId} */
export async function downloadEmployeeDocument(
  empId: string,
  docId: string,
): Promise<EmployeeDownload> {
  return downloadEmployeeFile(
    `/api/employees/${empId}/documents/${docId}`,
    `document_${docId}`,
  );
}

/** PUT /api/employees/{id}/documents/{docId} */
export async function replaceEmployeeDocument(
  empId: string,
  docId: string,
  file: File,
) {
  return uploadEmployeeFile(
    `/api/employees/${empId}/documents/${docId}`,
    file,
    "PUT",
  );
}

/** DELETE /api/employees/{id}/documents/{docId} */
export async function deleteEmployeeDocument(
  empId: string,
  docId: string,
) {
  return api(`/api/employees/${empId}/documents/${docId}`, {
    method: "DELETE",
  });
}

// ── Helpers multipart / téléchargement ─────────────────────────────────

async function uploadEmployeeFile(
  path: string,
  file: File,
  method: "POST" | "PUT" = "POST",
) {
  const token = getToken();
  const headers: Record<string, string> = {};

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(buildUrl(path), {
    method,
    headers,
    body: formData,
    credentials: "include",
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));

    throw new ApiError(
      data.detail || data.message || `Erreur ${response.status}`,
      response.status,
      data,
    );
  }

  return response.json();
}

async function downloadEmployeeFile(
  path: string,
  fallbackFilename: string,
): Promise<EmployeeDownload> {
  const token = getToken();
  const headers: Record<string, string> = {};

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(buildUrl(path), {
    headers,
    credentials: "include",
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));

    throw new ApiError(
      data.detail || data.message || `Erreur ${response.status}`,
      response.status,
      data,
    );
  }

  const contentDisposition = response.headers.get("content-disposition") ?? "";
  const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/i);

  return {
    blob: await response.blob(),
    filename: filenameMatch?.[1] ?? fallbackFilename,
  };
}

/** GET /api/employees/{id}/documents — liste des métadonnées */
export async function getEmployeeDocuments(
  empId: string,
): Promise<EmployeeFileMeta[]> {
  return api(`/api/employees/${empId}/documents`, { rawJson: true });
}