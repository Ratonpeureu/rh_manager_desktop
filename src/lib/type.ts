
// ── Schémas ───────────────────────────────────────────────────────
export interface TransfertRequest {
  agent_id: string;
  structure_source_id?: string;
  structure_dest_id: string;
  poste_occupe?: string;
  date_transfert: string;
  reference_acte?: string;
  note?: string;
}
 

// ── Schémas ───────────────────────────────────────────────────────
export interface EntiteMediaMeta {
  nom?: string;
  description?: string;
  tags?: string[];
  meta?: Record<string, any>;
  ordre?: number;
  media_type?: string;
}

export interface EntiteDonneeCreate {
  cle: string;
  valeur?: string;
  type_valeur?: string;
  libelle?: string;
  groupe?: string;
  ordre?: number;
}
export interface TemplateVariable {
  id_variable: string
  cle?: string
  label?: string
  description_front?: string
  groupe?: string
  hint_rh?: string
  source_mapping?: string
  type?: string
  obligatoire?: boolean
  valeur_defaut?: string
  format_date?: string
  options?: string[]
  sensible?: boolean
  ordre_affichage?: number
  valeur?: string
}
export interface HistoriqueEntry {
  id: string
  action?: string
  acteur_id?: string
  detail?: string
  timestamp?: string
  date?: string
}
export interface DigitalTemplate {
  id: string
  nom: string
  categorie?: string
  description?: string
  tags?: string[] | string
  statut?: string // pending | analysing | ready | error
  actif?: boolean
  format_original?: string
  texte_annote?: string
  nb_variables?: number
  variables?: TemplateVariable[]
  created_by?: string
  date_creation?: string
  date_modification?: string
  texte_avec_placeholders?: string;
}

/* ── Digitalisation : document généré ─────────────────────────────────── */
export interface DocumentGenere {
  id: string
  template_id?: string
  nom_fichier?: string
  categorie?: string
  agent_id?: string
  cible_type?: string
  cible_id?: string
  statut?: string
  a_pdf?: boolean
  created_by?: string
  date_creation?: string
}
export interface EntiteDonneeBulk {
  donnees: EntiteDonneeCreate[];
}

// ── Schémas ───────────────────────────────────────────────────────
export interface ConfigHSRequest {
  heures_normales_mois?: number;
  heures_normales_semaine?: number;
  seuil_declenchement_mois_h?: number;
  mode_tarif_hs?: string;
  tarif_fixe_par_heure?: number;
  tranches_hs?: any[];
  plafond_hs_par_mois_h?: number;
  plafond_hs_montant_fcfa?: number;
  conditions?: Record<string, any>;
  imposable?: boolean;
  exonere_css?: boolean;
  updated_by?: string;
}

export interface CorrectionHSRequest {
  agent_id: string;
  date_jour: string;
  heures_sup_jour: number;
  motif?: string;
}

export interface SimulationHSRequest {
  agent_id: string;
  salaire_brut: number;
  heures_sup: number;
  periode?: string;
}

// ── Schémas ───────────────────────────────────────────────────────
export interface CorrectionPointageRequest {
  heure_arrivee?: string;
  heure_pause?: string;
  heure_fin_pause?: string;
  heure_depart?: string;
  note?: string;
  absent?: number;
  motif_correction?: string;
}

export interface UpsertPointageRequest {
  agent_id: string;
  date_jour: string;
  heure_arrivee?: string;
  heure_pause?: string;
  heure_fin_pause?: string;
  heure_depart?: string;
  heure_arrivee_prevue?: string;
  heure_depart_prevue?: string;
  statut?: string;
  note?: string;
  absent?: number;
}

export interface BulkPointageRequest {
  pointages: UpsertPointageRequest[];
}

export interface MarquerAbsenceRequest {
  employe_ids: string[];
  date_jour: string;
  note?: string;
}


// --- TYPES ---
export interface TypeStructure {
  id: string;
  code: string;
  libelle: string;
  description: string;
  couleur_fond: string;
  couleur_texte: string;
  couleur_bordure: string;
  niveau_hierarchique: number;
  peut_avoir_agents: boolean;
  icone: string;
  actif: boolean;
  ordre_affichage: number;
}
export interface TypeStructureRequest {
  code: string;
  libelle: string;
  description?: string;
  couleur_fond?: string;
  couleur_texte?: string;
  couleur_bordure?: string;
  niveau_hierarchique?: number;
  peut_avoir_agents?: boolean;
  icone?: string;
  ordre_affichage?: number;
}

export interface StructureOrg {
  id: string;
  code: string;
  sigle: string;
  intitule: string;
  description: string;
  type_structure_id: string;
  type_structure_code: string;
  parent_id?: string;
  chemin: string;
  profondeur: number;
  ordre: number;
  responsable_id?: string;
  responsable_adjoint_id?: string;
  attributs?: any;
  actif: boolean;
}
export interface StructureCreateRequest {
  code: string;
  sigle?: string;
  intitule: string;
  type_structure_id: string;
  type_structure_code?: string;
  parent_id?: string;
  ordre?: number;
  responsable_id?: string;
  responsable_adjoint_id?: string;
  attributs?: any;
  date_creation_structure?: string;
}
export interface StructureUpdateRequest {
  sigle?: string;
  intitule?: string;
  type_structure_id?: string;
  ordre?: number;
  responsable_id?: string;
  responsable_adjoint_id?: string;
  attributs?: any;
  actif?: boolean;
}

export interface GradeStatutaire {
  id: string;
  code: string;
  libelle: string;
  description: string;
  niveau: number;
  categorie_fp?: string;
  indice_min?: number;
  indice_max?: number;
  avantages?: any;
  actif: boolean;
}
export interface GradeStatutaireRequest {
  code: string;
  libelle: string;
  description?: string;
  niveau?: number;
  categorie_fp?: string;
  indice_min?: number;
  indice_max?: number;
  avantages?: any;
}

export interface PosteOrg {
  id: string;
  intitule: string;
  code: string;
  description: string;
  structure_id: string;
  grade_id?: string;
  nature: string;
  est_chef_structure: boolean;
  est_adjoint: boolean;
  nombre_postes: number;
  agent_actuel_id?: string;
  est_vacant: boolean;
  missions?: string[];
  exigences?: any;
  actif: boolean;
}
export interface PosteOrgRequest {
  intitule: string;
  code?: string;
  description?: string;
  structure_id: string;
  grade_id?: string;
  nature?: string;
  est_chef_structure?: boolean;
  est_adjoint?: boolean;
  nombre_postes?: number;
  missions?: string[];
  exigences?: any;
}

export interface DecAgricole {
  id: string;
  code: string;
  intitule: string;
  sigle: string;
  type_centre: string;
  structure_parent_id?: string;
  region: string;
  departement: string;
  commune: string;
  adresse: string;
  coordonnees_gps?: any;
  chef_centre_id?: string;
  chef_adjoint_id?: string;
  superficie_ha?: number;
  nb_gea?: number;
  filieres?: string[];
  attributs?: any;
  actif: boolean;
}
export interface DecAgricoleCreateRequest {
  code: string;
  intitule: string;
  sigle?: string;
  type_centre?: string;
  structure_parent_id?: string;
  region?: string;
  departement?: string;
  commune?: string;
  adresse?: string;
  coordonnees_gps?: any;
  superficie_ha?: number;
  nb_gea?: number;
  attributs?: any;
}
export interface DecAgricoleUpdateRequest {
  intitule?: string;
  sigle?: string;
  region?: string;
  departement?: string;
  commune?: string;
  adresse?: string;
  coordonnees_gps?: any;
  chef_centre_id?: string;
  chef_adjoint_id?: string;
  superficie_ha?: number;
  nb_gea?: number;
  attributs?: any;
  actif?: boolean;
}
export interface StructureDecRequest {
  code: string;
  intitule: string;
  type_structure_id: string;
  parent_id?: string;
  responsable_id?: string;
  ordre?: number;
  attributs?: any;
}
export interface AffectationDacRequest {
  agent_id: string;
  role?: string;
  date_debut: string;
  date_fin?: string;
  reference_acte?: string;
}

export interface AffectationAgent {
  id: string;
  agent_id: string;
  structure_id: string;
  type_affectation: string;
  poste_occupe: string;
  date_debut: string;
  date_fin?: string;
  reference_acte?: string;
  date_acte?: string;
  actif: boolean;
  note?: string;
}
export interface AffectationRequest {
  agent_id: string;
  structure_id: string;
  type_affectation?: string;
  poste_occupe?: string;
  date_debut: string;
  date_fin?: string;
  reference_acte?: string;
  date_acte?: string;
  note?: string;
}

export interface Employe {
  matricule: number;
  id_pointeuse: string;
  prenom: string;
  nom: string;
  photo_b64?: string;
  fonction: string;
  direction: string;
  date_embauche: string;
  type_contrat: string;
  duree_contrat: string;
  salaire: string;
  horaire: string;
  repos_hebdomadaire: string;
  heure_arrivee_prevue: string;
  heure_pause_prevue: string;
  duree_pause_min: number;
  heure_depart_prevue: string;
  telephone: string;
  email: string;
  adresse: string;
  statut_jour: string;
  heure_arrivee: string;
  heure_depart: string;
  actif: number;
  email_interne: string;
  type_remuneration: string;
  mode_travail: string;
  score_evaluation?: number;
  kpi_atteint?: boolean;
}


export interface EmployeCreateRequest {
  prenom: string;
  nom: string;
  matricule?: number; // ← id personnalisé (laisser vide = auto-incrément)

  photo_b64?: string;
  fonction?: string;
  direction?: string;
  date_embauche?: string;
  type_contrat?: string;
  duree_contrat?: string;
  salaire?: string;
  horaire?: string;
  repos_hebdomadaire?: string;
  droit_conge?: string;
  heure_arrivee_prevue?: string;
  heure_pause_prevue?: string;
  duree_pause_min?: number;
  heure_depart_prevue?: string;
  telephone?: string;
  email?: string;
  adresse?: string;
  date_naissance?: string;
  lieu_naissance?: string;
  nationalite?: string;
  type_piece?: string;
  num_piece?: string;
  date_expiration_piece?: string;
  type_remuneration?: string;
  taux_horaire?: number;
  date_fin_periode_essai?: string;
  mode_travail?: string;
  score_evaluation?: number;
  kpi_atteint?: boolean;
  contact_urgence_nom?: string;
  contact_urgence_tel?: string;
  contact_urgence_lien?: string;
  regime_id?: string;
  moyen_paiement?: any;
  structure_id?: string;
  dec_id?: string;
  poste_occupe?: string;
  date_affectation?: string;
  id_pointeuse?: string;
}




export interface EmployeUpdateRequest {
  prenom?: string;
  nom?: string;
  fonction?: string;
  direction?: string;
  salaire?: string;
  type_contrat?: string;
  duree_contrat?: string;
  heure_arrivee_prevue?: string;
  heure_pause_prevue?: string;
  duree_pause_min?: number;
  heure_depart_prevue?: string;
  repos_hebdomadaire?: string;
  telephone?: string;
  email?: string;
  adresse?: string;
  mode_travail?: string;
  actif?: number;
  score_evaluation?: number;
  kpi_atteint?: boolean;
  id_pointeuse?: string;
}



export interface PointageManuelRequest {
  action: string;
  heure?: string;
  date_str?: string;
}

export interface TerminalPointage {
  id: string;
  id_pointeuse: string;
  nom: string;
  description: string;
  numero_serie?: string;
  modele?: string;
  dec_id?: string;
  structure_id?: string;
  localisation: string;
  format_trame: string;
  type_pointage_override?: string;
  actif: boolean;
}
export interface TerminalCreateRequest {
  id_pointeuse: string;
  nom: string;
  dec_id?: string;
  structure_id?: string;
  localisation?: string;
  format_trame?: string;
  delimiteur?: string;
  format_timestamp?: string;
  type_pointage_override?: string;
  ip_autorisee?: string;
  field_mapping?: any;
  action_codes?: any;
  numero_serie?: string;
  modele?: string;
  description?: string;
}

export interface ConfigOrganigramme {
  id: string;
  nom_organisation: string;
  sigle_organisation: string;
  logo_b64?: string;
  palette_niveaux?: any[];
  afficher_agents_dans_organigramme: boolean;
  afficher_postes_vacants: boolean;
  afficher_effectifs: boolean;
  afficher_sigle: boolean;
  niveau_affichage_defaut: number;
}
export interface ConfigOrgRequest {
  nom_organisation?: string;
  sigle_organisation?: string;
  logo_b64?: string;
  palette_niveaux?: any[];
  afficher_agents_dans_organigramme?: boolean;
  afficher_postes_vacants?: boolean;
  afficher_effectifs?: boolean;
  afficher_sigle?: boolean;
  niveau_affichage_defaut?: number;
}


// ═══════════════════════════════════════════════════════════════════
// 11. HELPERS FRONTEND (/api/helpers)
// ═══════════════════════════════════════════════════════════════════

// --- Types ---
export interface DashboardKpi {
  date: string;
  mois: string;
  effectifs: {
    total_actifs: number;
    presents_aujourd_hui: number;
    absents_aujourd_hui: number;
    taux_presence_pct: number;
  };
  organisation: {
    nb_structures: number;
    nb_dac: number;
    nb_terminaux_actifs: number;
    nb_postes_vacants: number;
  };
  paie: {
    total_hs_mois: number;
    periode_mois: string;
  };
}

export interface RechercheResultat {
  type: 'employe' | 'structure' | 'dac';
  id: string;
  label: string;
  sublabel: string;
  extra: Record<string, any>;
}

export interface RechercheGlobaleResponse {
  q: string;
  total: number;
  resultats: RechercheResultat[];
}

export interface ResumeAgent {
  agent_id: string;
  profil: {
    matricule: string;
    prenom: string;
    nom: string;
    fonction: string;
    email_interne: string;
    telephone: string;
    mode_travail: string;
    type_contrat: string;
    actif: boolean;
  };
  affectation: {
    structure_id: string | null;
    structure_intitule: string | null;
    structure_sigle: string | null;
    poste_occupe: string | null;
    date_debut: string | null;
  } | null;
  presence_aujourd_hui: {
    date: string;
    heure_arrivee: string | null;
    heure_depart: string | null;
    statut: string;
    heures_travaillees: number;
  };
  stats_mois: {
    mois: string;
    jours_presents: number;
    jours_absents: number;
    total_hs: number;
    total_retard_min: number;
    taux_presence_pct: number;
  };
}

export interface CarteStructure {
  id: string;
  code: string;
  sigle: string;
  intitule: string;
  type: string;
  profondeur: number;
  parent_id?: string;
  nb_agents: number;
  chemin: string;
}

export interface CarteDac {
  id: string;
  code: string;
  intitule: string;
  region: string;
  type_centre: string;
  structure_parent_id?: string;
}

export interface CarteOrganigramme {
  structures: CarteStructure[];
  dac: CarteDac[];
  nb_structures: number;
  nb_dac: number;
}

export interface RefStructure {
  id: string;
  code: string;
  sigle: string;
  intitule: string;
  type: string;
  profondeur: number;
  parent_id?: string;
}

export interface RefDac {
  id: string;
  code: string;
  intitule: string;
  region: string;
  type: string;
}

export interface RefEmploye {
  matricule: string;
  label: string;
  fonction: string;
  email_interne: string;
}

export interface ExportPresenceMois {
  periode: string;
  colonnes: string[];
  lignes: Record<string, any>[];
  nb_agents: number;
}

export interface ActiviteEvenement {
  type: 'pointage' | 'affectation';
  timestamp: string | null;
  agent: string;
  matricule: string;
  detail: string;
}

export interface ActiviteRecenteResponse {
  evenements: ActiviteEvenement[];
}



