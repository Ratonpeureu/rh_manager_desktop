import { api } from '@/lib/api'

// ═══════════════════════════════════════════════════════════════════════
// PLAN D'ACTION RH — IA  →  /api/plan-action-rh
//
// api() utilise API_BASE, le token Bearer, credentials: "include",
// la gestion d'erreur et le polling Celery déjà présents dans lib/api.ts.
//
// Le backend RH expose les résultats Celery à :
// GET /api/plan-action-rh/taches/{task_id}
// ═══════════════════════════════════════════════════════════════════════

const PLAN_ACTION_RH_TASK_RESULT_PATH = '/api/plan-action-rh/taches'

/** GET /api/plan-action-rh/analyse/ensemble */
export async function getAnalyseEnsemble(joursHistorique?: number) {
  return api('/api/plan-action-rh/analyse/ensemble', {
    query: {
      jours_historique: joursHistorique,
    },
    taskResultPath: PLAN_ACTION_RH_TASK_RESULT_PATH,
  })
}

/** GET /api/plan-action-rh/analyse/agent/{employe_id} */
export async function getAnalyseAgent(employeId: string) {
  return api(
    `/api/plan-action-rh/analyse/agent/${encodeURIComponent(employeId)}`,
    {
      taskResultPath: PLAN_ACTION_RH_TASK_RESULT_PATH,
    },
  )
}

/** POST /api/plan-action-rh/generer/{employe_id} */
export async function genererPlanAction(
  employeId: string,
  declencheur?: string,
) {
  const path = `/api/plan-action-rh/generer/${encodeURIComponent(employeId)}`

  if (declencheur === undefined) {
    return api(path, {
      method: 'POST',
      taskResultPath: PLAN_ACTION_RH_TASK_RESULT_PATH,
    })
  }

  return api(path, {
    method: 'POST',
    body: {
      declencheur,
    },
    taskResultPath: PLAN_ACTION_RH_TASK_RESULT_PATH,
  })
}

/** GET /api/plan-action-rh */
export async function getListePlans(employeId?: string, statut?: string) {
  return api('/api/plan-action-rh', {
    query: {
      employe_id: employeId,
      statut,
    },
  })
}

/** GET /api/plan-action-rh/{plan_id} */
export async function getPlanDetail(planId: string) {
  return api(`/api/plan-action-rh/${encodeURIComponent(planId)}`)
}

/** POST /api/plan-action-rh/{plan_id}/accepter */
export async function accepterPlan(planId: string) {
  return api(
    `/api/plan-action-rh/${encodeURIComponent(planId)}/accepter`,
    {
      method: 'POST',
    },
  )
}

/** POST /api/plan-action-rh/{plan_id}/refuser */
export async function refuserPlan(planId: string, note?: string) {
  const path = `/api/plan-action-rh/${encodeURIComponent(planId)}/refuser`

  if (note === undefined) {
    return api(path, {
      method: 'POST',
    })
  }

  return api(path, {
    method: 'POST',
    body: {
      note,
    },
  })
}

/** PATCH /api/plan-action-rh/etapes/{etape_id} */
export async function modifierEtape(
  etapeId: string,
  updates: Record<string, unknown>,
) {
  return api(
    `/api/plan-action-rh/etapes/${encodeURIComponent(etapeId)}`,
    {
      method: 'PATCH',
      body: updates,
    },
  )
}

/** POST /api/plan-action-rh/etapes/{etape_id}/executer */
export async function executerEtape(etapeId: string) {
  return api(
    `/api/plan-action-rh/etapes/${encodeURIComponent(etapeId)}/executer`,
    {
      method: 'POST',
      taskResultPath: PLAN_ACTION_RH_TASK_RESULT_PATH,
    },
  )
}

/** POST /api/plan-action-rh/etapes/{etape_id}/reponse */
export async function traiterReponseEtape(
  etapeId: string,
  decision: string,
  noteRh?: string,
) {
  const body: Record<string, string> = {
    decision,
  }

  if (noteRh !== undefined) {
    body.note_rh = noteRh
  }

  return api(
    `/api/plan-action-rh/etapes/${encodeURIComponent(etapeId)}/reponse`,
    {
      method: 'POST',
      body,
    },
  )
}