import { api ,buildUrl,ApiError,getToken } from '@/lib/api'


// ═══════════════════════════════════════════════════════════════════════
// RECRUTEMENT — campagnes, boîte mail, scoring & ranking CV
// ═══════════════════════════════════════════════════════════════════════

export type StatutCampagne = "active" | "en_pause" | "cloturee" | "archivee";

export interface CampagneRecrutement {
  id: string;
  entreprise_id: string;
  titre_poste: string;
  description: string | null;
  departement: string | null;
  criteres_analyse: Record<string, any> | null;
  statut: string;
  created_at: string;
  updated_at: string;
  // Le backend peut renvoyer d'autres champs (boîte mail, etc.) — on les laisse passer.
  [key: string]: any;
}

// ── Schémas de scoring (miroir des modèles Pydantic backend) ───────────
export interface ScoringScoringMeta {
  timestamp: string;
  version: string;
  score_global: number;
  verdict_label: string;
  etoiles: number;
  candidat_fichier: string;
  offre_titre: string;
  offre_secteur: string;
  offre_niveau: string;
  offre_text: string;
}

export interface ScoringScoreDetail {
  globale: number;
  par_dimension?: Record<string, any>;
  poids?: Record<string, any>;
  criticite?: Record<string, any>;
}

export interface ScoringRapportCandidat {
  score?: number;
  detail?: Record<string, any>;
  plan_amelioration?: string[];
  conseils_ml?: Record<string, any>;
  message?: string;
}

export interface ScoringRapportEmployeur {
  decision?: string;
  synthese?: string;
  points_forts?: string[];
  risques?: string[];
  questions_entretien?: string[];
}

export interface ScoringRisque {
  dimension: string;
  score: number;
  probabilite: number;
  impact: number;
  niveau: number;
  criticite: string;
}

export interface ScoringBenchmark {
  niveau: string;
  distribution: Record<string, number>;
  position: string;
  score: number;
}

export interface ScoringFlags {
  has_risks: boolean;
  has_plan: boolean;
  strong_profile: boolean;
  weak_profile: boolean;
}

export interface ScoringSnapshot {
  cv?: Record<string, any>;
  offre?: Record<string, any>;
}

export interface ScoringResult {
  score_global: number;
  verdict_label: string;
  etoiles: number;
  meta: ScoringScoringMeta;
  snapshot: ScoringSnapshot;
  score_detail: ScoringScoreDetail;
  candidat: ScoringRapportCandidat;
  employeur: ScoringRapportEmployeur;
  analyse_risques: ScoringRisque[];
  benchmark: ScoringBenchmark;
  plan_action?: string[];
  ml?: Record<string, any>;
  entretien?: string[];
  flags: ScoringFlags;
  contexte_offre?: Record<string, any>;
  rapport_candidat?: Record<string, any>;
  rapport_employeur?: Record<string, any>;
}

