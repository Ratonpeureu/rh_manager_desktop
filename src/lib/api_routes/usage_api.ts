import { api } from '@/lib/api'

const P = '/api/usage'

// ── Types ───────────────────────────────────────────────────────────────
export interface UsageParametres {
  inactivite_s: number
  flush_s: number
  ecart_session_min: number
  flux_ecart_max_min: number
  age_max_jours: number
  fuseau: string
  aujourdhui: string
}

export interface TrancheTemps { minute: number; nav_id: string; secondes: number }

export interface UsageGraphique {
  id: string
  titre: string
  type: 'bar' | 'line' | 'pie' | 'grouped_bar'
  unite: string
  orientation?: 'horizontal'
  donnees: any[]
}

export interface UsageDelta { valeur: number; precedent: number; delta: number; delta_pct: number | null }

export interface UsageComparaison {
  libelle_mode: string
  temps_estime_min: number
  temps_reel_logiciel_min: number
  gain_min: number
  ratio: number | null
  couverture_pct: number | null
  actions_non_couvertes: { code_action: string; libelle: string; quantite: number }[]
  baremes_utilises: { code_action: string; libelle: string; minutes_par_unite: number; source: string }[]
  note: string
}

export interface UsageSession { debut: string; fin: string; duree_s: number; actif_s: number }

export interface UsageStats {
  debut: string
  fin: string
  nb_jours: number
  jours_actifs: number
  totaux: {
    nb_actions: number
    nb_actions_asynchrones: number
    temps_actif_s: number
    nb_sessions: number
    actions_par_heure_active: number | null
    sessions_par_jour_actif: number | null
    heure_debut_moyenne: string | null
  }
  precedent: { debut: string; fin: string; nb_actions: number; temps_actif_s: number; nb_sessions: number }
  deltas: { nb_actions: UsageDelta; temps_actif_s: UsageDelta; nb_sessions: UsageDelta }
  serie_jours: { jour: string; nb_actions: number; temps_actif_s: number; nb_sessions: number }[]
  par_categorie: { categorie: string; libelle: string; quantite: number }[]
  par_action: { code_action: string; libelle: string; categorie: string; quantite: number }[]
  par_module: { nav_id: string; libelle: string; secondes: number }[]
  profil_horaire: { heure: number; secondes: number }[]
  flux: { de: string; a: string; de_libelle: string; a_libelle: string; occurrences: number }[]
  lancements_sans_quantite: { code_action: string; libelle: string; lancements: number }[]
  comparaison_baremes: Record<string, UsageComparaison>
  graphiques: UsageGraphique[]
  // présents uniquement via /jour
  sessions?: UsageSession[]
  premiere_activite?: string | null
  derniere_activite?: string | null
  reference_7j?: {
    jours_pris_en_compte: number
    nb_actions_moyen: number | null
    temps_actif_s_moyen: number | null
    definition: string
  }
}

export interface UsageCatalogue {
  categories: Record<string, string>
  modules: Record<string, string>
  modes_reference: Record<string, string>
  actions: { code_action: string; libelle: string; categorie: string; mode: 'sync' | 'async' }[]
}

export interface UsageBareme {
  id: string
  code_action: string
  libelle: string
  mode_reference: string
  minutes_par_unite: number
  source: string
  note: string | null
  updated_at: string | null
}

export interface UsageRapportResume {
  id: string
  periode_debut: string
  periode_fin: string
  statut: 'generation' | 'pret' | 'erreur' | string
  erreur: string | null
  modele: string | null
  created_at: string | null
  finished_at: string | null
}

export interface UsageRapportContenu {
  titre: string
  synthese: string
  points_cles: string[]
  analyse_activite: string
  analyse_temps: string
  schemas_de_travail: string
  comparaison: string | null
  evolution: string
  limites: string[]
  recommandations_presentation: string[]
  narrations_graphiques: Record<string, string>
}

export interface UsageRapport extends UsageRapportResume {
  faits: any
  graphiques: UsageGraphique[]
  contenu: UsageRapportContenu | null
  nombres_non_verifies: string[]
}

// ── Appels ──────────────────────────────────────────────────────────────
export const usageParametres = (): Promise<UsageParametres> =>
  api(`${P}/parametres`, { rawJson: true, etag: false })

export const usageEnvoyerTempsActif = (body: {
  appareil_id: string
  version_app?: string
  tranches: TrancheTemps[]
}): Promise<{ recues: number; ecrites: number }> =>
  api(`${P}/temps-actif`, { method: 'POST', body, rawJson: true })

export const usageJour = (date: string): Promise<UsageStats> =>
  api(`${P}/jour`, { query: { date }, rawJson: true, etag: false })

export const usagePeriode = (debut: string, fin: string): Promise<UsageStats> =>
  api(`${P}/periode`, { query: { debut, fin }, rawJson: true, etag: false })

export const usageCatalogue = (): Promise<UsageCatalogue> =>
  api(`${P}/catalogue`, { rawJson: true })

export const usageBaremes = (): Promise<UsageBareme[]> =>
  api(`${P}/baremes`, { rawJson: true, etag: false })

export const usageSauverBareme = (body: {
  code_action: string
  mode_reference: string
  minutes_par_unite: number
  source: string
  note?: string | null
}): Promise<UsageBareme> => api(`${P}/baremes`, { method: 'PUT', body, rawJson: true })

export const usageSupprimerBareme = (id: string): Promise<{ deleted: boolean }> =>
  api(`${P}/baremes/${encodeURIComponent(id)}`, { method: 'DELETE', rawJson: true })

export const usageRapports = (): Promise<UsageRapportResume[]> =>
  api(`${P}/rapports`, { rawJson: true, etag: false })

export const usageRapport = (id: string): Promise<UsageRapport> =>
  api(`${P}/rapports/${encodeURIComponent(id)}`, { rawJson: true, etag: false })

export const usageCreerRapport = (debut: string, fin: string): Promise<{ id: string; statut: string }> =>
  api(`${P}/rapports`, { method: 'POST', body: { debut, fin }, rawJson: true })

export const usageSupprimerRapport = (id: string): Promise<{ deleted: boolean }> =>
  api(`${P}/rapports/${encodeURIComponent(id)}`, { method: 'DELETE', rawJson: true })

export const usageSeederBaremes = (): Promise<{ crees: number; total: number }> =>
  api(`${P}/baremes/seed`, { method: 'POST', rawJson: true })


