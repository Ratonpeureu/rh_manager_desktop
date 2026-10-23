import { api, triggerBlobDownload } from '@/lib/api'

// ═══════════════════════════════════════════════════════════════════════
// REPORTING TEMPS RÉEL — /api/reporting-temps-reel
// ═══════════════════════════════════════════════════════════════════════

/** GET /journee — Photo de la journée en cours, jusqu'à maintenant. */
export async function getRapportJournee() {
  return api("/api/reporting-temps-reel/journee");
}

/** GET /journee/previsionnel — Projection de now jusqu'au dernier départ prévu de la journée. */
export async function getRapportPrevisionnel() {
  return api("/api/reporting-temps-reel/journee/previsionnel");
}



export async function exportJourneeExcel(): Promise<void> {
  // rawResponse → on récupère la Response brute, pas de parsing JSON
  const res = (await api("/api/reporting-temps-reel/journee/export-excel", {
    rawResponse: true,
  })) as Response

  // Récupère le nom de fichier depuis Content-Disposition, sinon nom par défaut
  const cd = res.headers.get("content-disposition") || ""
  const match = cd.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i)
  const filename = match ? decodeURIComponent(match[1]) : "rapport_journee.xlsx"

  const blob = await res.blob()
  triggerBlobDownload(blob, filename)
}


/** GET /agents/{employe_id}/3-derniers-jours — Détail des 3 derniers jours OUVRÉS TRAVAILLÉS pour un agent. */
export async function getRapportAgent3DerniersJours(employeId: string) {
  return api(`/api/reporting-temps-reel/agents/${employeId}/3-derniers-jours`);
}

/** GET /semaine — Vue globale hebdomadaire tous employés confondus. */
export async function getRapportSemaine(dateRef?: string) {
  return api("/api/reporting-temps-reel/semaine", { query: { date_ref: dateRef } });
}