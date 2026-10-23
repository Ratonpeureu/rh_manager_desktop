// ── lib/scoring_types.ts ─────────────────────────────────────────────────
// Types reflétant fidèlement ce que renvoie le moteur CV (score_data après
// RapportBuilder.enrich_json) + FastRankingEngine. Aucune invention : chaque
// champ correspond à une clé effectivement produite  Python.

/* ─── Dimensions ─────────────────────────────────────────────────────── */

export type Criticite = 'critique' | 'important' | 'secondaire'

/** Détail d'une dimension tel qu'assemblé dans rapport_candidat.detail[dim]. */
export interface DimensionDetail {
  score: number
  poids: string // ex: "20%"
  criticite: Criticite | string
  note?: string
  elements?: any[]
  detail?: Record<string, any>
  matched?: string[]
  manquantes?: string[]
  // experience
  ans_alignes?: number
  nb_alignes?: number
  nb_elements?: number
  total_ans?: number
  // competences / langues
  couvertes?: string[]
  [key: string]: any
}

/* ─── Meta ───────────────────────────────────────────────────────────── */

export interface ScoreMeta {
  timestamp: string
  version: string
  score_global: number
  verdict_label: string
  etoiles: string
  candidat_fichier: string
  offre_titre: string
  offre_secteur: string
  offre_niveau: string
  offre_text: string
}

/* ─── Score detail ───────────────────────────────────────────────────── */

export interface ScoreDetail {
  globale: number
  par_dimension: Record<string, DimensionDetail>
  poids: Record<string, number>
  criticite: Record<string, Criticite | string>
}

/* ─── Rapport candidat / employeur (post enrich_json) ────────────────── */

export interface RapportCandidat {
  score: number
  detail: Record<string, DimensionDetail>
  plan_amelioration: PlanAction[]
  conseils_ml: ConseilsML
  message: string
}

export interface RapportEmployeur {
  decision: string
  synthese: string
  points_forts: string[]
  risques: string[]
  questions_entretien: QuestionEntretien[]
}

/* ─── Plan d'amélioration ────────────────────────────────────────────── */

export interface PlanAction {
  action: string
  dim: string
  gain?: [number, number]
  gain_min?: number
  gain_max?: number
  roi?: number
  priorite?: 'haute' | 'moyenne' | 'faible' | string
  effort?: string | number
  gain_estime?: string
  score_actuel?: number
  score_futur_min?: number
  score_futur_max?: number
  [key: string]: any
}

/* ─── Conseils ML ────────────────────────────────────────────────────── */

export interface EcartVsIdeal {
  ecart: string
  severite?: string
}

export interface ComparaisonProfilIdeal {
  pct_similarite?: number
  profil_ideal?: string
  points_forts_vs_ideal?: string[]
  ecarts_vs_ideal?: EcartVsIdeal[]
}

export interface ConseilsPresentation {
  lettre_motivation?: string[]
  entretien?: string[]
  cv_optimisation?: string[]
}

export interface PlanActionRessource {
  dimension?: string
  ressources?: string[]
  prochaine_etape?: string
}

export interface ConseilsML {
  message_principal?: string
  message_court?: string
  comparaison_profil_ideal?: ComparaisonProfilIdeal
  conseils_presentation?: ConseilsPresentation
  plan_action_ressources?: PlanActionRessource[]
  [key: string]: any
}

/* ─── Questions entretien ────────────────────────────────────────────── */

export interface QuestionEntretien {
  gap?: string
  question?: string
  conseil?: string
  criteres_evaluation?: string[]
  seuil_validation?: number
  poids_decision?: number
  criticite?: string
  [key: string]: any
}

/* ─── Analyse risques ────────────────────────────────────────────────── */

export interface RisqueStruct {
  dimension: string
  score: number
  probabilite: number
  impact: number
  niveau: number
  criticite: Criticite | string
}

/* ─── Benchmark ──────────────────────────────────────────────────────── */

export interface BenchmarkDistribution {
  p25: number
  median: number
  p75: number
  top10: number
}

export interface Benchmark {
  niveau: string
  distribution: BenchmarkDistribution
  position:
    | 'top_10'
    | 'top_25'
    | 'above_median'
    | 'below_median'
    | 'low'
    | string
  score: number
}

/* ─── Flags ──────────────────────────────────────────────────────────── */

export interface ScoreFlags {
  has_risks: boolean
  has_plan: boolean
  strong_profile: boolean
  weak_profile: boolean
}

/* ─── Score data complet (succès, après enrich_json) ─────────────────── */

export interface ScoreDataComplet {
  score_global: number
  filtre_dur: boolean
  resume_score?: string
  meta: ScoreMeta
  snapshot?: {
    cv: Record<string, any>
    offre: { text: string; contexte: Record<string, any> }
  }
  score_detail: ScoreDetail
  candidat: RapportCandidat
  employeur: RapportEmployeur
  analyse_risques: RisqueStruct[]
  benchmark: Benchmark
  plan_action: PlanAction[]
  ml: ConseilsML
  entretien: QuestionEntretien[]
  flags: ScoreFlags
  // enrichis par la route /candidats et /shortlist
  candidat_id?: string
  candidat_name?: string
  offre_id?: string
  campagne_titre?: string
  rang?: number
  [key: string]: any
}

/* ─── Rejet filtre dur ───────────────────────────────────────────────── */

export interface ScoreDataRejet {
  score_global: 0
  filtre_dur: false
  raison_rejet: string
  contexte_offre?: { titre_poste?: string; secteur?: string }
  rapport_candidat?: { verdict?: string; message?: string }
  rapport_employeur?: { decision?: string; synthese?: string }
  [key: string]: any
}

export type ScoreData = ScoreDataComplet | ScoreDataRejet

export function isRejet(d: any): d is ScoreDataRejet {
  return d && d.filtre_dur === false
}
