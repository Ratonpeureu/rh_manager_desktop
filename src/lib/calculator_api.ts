import { api } from "@/lib/api";

const P = "/api/calculator";

// ── Types génériques ────────────────────────────────────────────────
/** Option renvoyée par les endpoints /champs/* qui exposent { id, label }. */
export interface ChampOption {
  id: string;
  label: string;
}

/**
 * Les endpoints /champs/secteurs et /champs/secteurs/{id}/classes proviennent
 * de baremes_service : leur forme exacte n'est pas contractualisée ici, on ne
 * la suppose donc pas.
 */
export type ChampBrut = Record<string, any>;

/**
 * Les résultats de calcul sont produits par les services backend et ne sont
 * pas contractualisés côté front : on les rend tels quels.
 */
export type CalculResultat = Record<string, any>;

// ═══════════════════════════════════════════════════════════════════
// CHAMPS DYNAMIQUES (cascading selects)
// ═══════════════════════════════════════════════════════════════════

/** GET /api/calculator/champs/secteurs */
export async function getSecteurs(): Promise<ChampBrut[]> {
  return api(`${P}/champs/secteurs`, { rawJson: true });
}

/** GET /api/calculator/champs/secteurs/{secteur_id}/classes */
export async function getClassesPourSecteur(
  secteurId: string,
): Promise<ChampBrut[]> {
  return api(
    `${P}/champs/secteurs/${encodeURIComponent(secteurId)}/classes`,
    { rawJson: true },
  );
}

/** GET /api/calculator/champs/taux-risque-at-mp */
export async function getTauxRisqueAtMp(): Promise<ChampOption[]> {
  return api(`${P}/champs/taux-risque-at-mp`, { rawJson: true });
}

/** GET /api/calculator/champs/categories-preavis */
export async function getCategoriesPreavis(): Promise<ChampOption[]> {
  return api(`${P}/champs/categories-preavis`, { rawJson: true });
}

/** GET /api/calculator/champs/categories-deplacement */
export async function getCategoriesDeplacement(): Promise<ChampOption[]> {
  return api(`${P}/champs/categories-deplacement`, { rawJson: true });
}

/** GET /api/calculator/champs/formules-deplacement */
export async function getFormulesDeplacement(): Promise<ChampOption[]> {
  return api(`${P}/champs/formules-deplacement`, { rawJson: true });
}

/** GET /api/calculator/champs/types-indemnite-at */
export async function getTypesIndemniteAt(): Promise<ChampOption[]> {
  return api(`${P}/champs/types-indemnite-at`, { rawJson: true });
}

/** GET /api/calculator/champs/situations-familiales */
export async function getSituationsFamiliales(): Promise<ChampOption[]> {
  return api(`${P}/champs/situations-familiales`, { rawJson: true });
}

export interface FourchetteTaux {
  min: number;
  max: number;
}

/** GET /api/calculator/champs/fourchettes-taux */
export interface FourchettesTaux {
  amo_employeur: FourchetteTaux;
  amo_salarie: FourchetteTaux;
  css_conventionnelle_salarie: FourchetteTaux;
  ipm_mutuelle_employeur: FourchetteTaux;
  ipm_mutuelle_salarie: FourchetteTaux;
  ipm_mutuelle_seuil_effectif: number;
}

export async function getFourchettesTaux(): Promise<FourchettesTaux> {
  return api(`${P}/champs/fourchettes-taux`, { rawJson: true });
}

// ═══════════════════════════════════════════════════════════════════
// BRUT / NET
// ═══════════════════════════════════════════════════════════════════

export interface BrutNetBody {
  salaire_base_mensuel_fcfa?: number | null;
  secteur_id?: string | null;
  classe_libelle?: string | null;
  variante?: string;
  est_cadre?: boolean;
  anciennete_annees?: number;
  heures_sup_premieres_8h?: number;
  heures_sup_au_dela_8h?: number;
  heures_sup_nuit?: number;
  heures_sup_repos_ferie_jour?: number;
  heures_sup_repos_ferie_nuit?: number;
  taux_horaire_reel_fcfa?: number | null;
  taux_risque_at_mp?: string;
  primes_imposables_fcfa?: number;
  avantages_non_soumis_fcfa?: number;

  // ── Champs exigés par calculer_brut_net (docstring du service) ──
  // NOTE BACKEND : ils ne sont pas déclarés dans BrutNetBody côté router ;
  // Pydantic les ignorera tant qu'ils n'y sont pas ajoutés.
  taux_amo_employeur: number;
  taux_amo_salarie: number;
  css_conventionnelle_active?: boolean;
  taux_css_conventionnelle_salarie?: number | null;
  ipm_mutuelle_active?: boolean;
  taux_ipm_mutuelle_employeur?: number | null;
  taux_ipm_mutuelle_salarie?: number | null;
  calculer_impot?: boolean;
  situation_familiale?: string | null;
  nombre_enfants?: number;
  nombre_enfants_handicapes?: number;
}

/** POST /api/calculator/brut-net */
export async function calculerBrutNet(
  body: BrutNetBody,
): Promise<CalculResultat> {
  return api(`${P}/brut-net`, { method: "POST", body, rawJson: true });
}

// ═══════════════════════════════════════════════════════════════════
// IPRES
// ═══════════════════════════════════════════════════════════════════



export interface SimulationPensionBody {
  nombre_points_regime_general: number;
  nombre_points_regime_cadre?: number;
  age_actuel_annees: number;
  anciennete_cotisation_annees: number;
  nombre_enfants_charge?: number;
  anticipation_trimestres?: number;
  travail_penible?: boolean;
}

/** POST /api/calculator/ipres/simulation-pension */
export async function calculerSimulationPension(
  body: SimulationPensionBody,
): Promise<CalculResultat> {
  return api(`${P}/ipres/simulation-pension`, {
    method: "POST",
    body,
    rawJson: true,
  });
}

// ═══════════════════════════════════════════════════════════════════
// CSS
// ═══════════════════════════════════════════════════════════════════

export interface CssBody {
  mode: "salarie" | "independant";
  salaire_brut_mensuel_fcfa?: number | null;
  revenu_annuel_fcfa?: number | null;
  taux_risque_at_mp?: string;
  nombre_enfants_prestations_familiales?: number;
}




/** POST /api/calculator/css */
export async function calculerCss(body: CssBody): Promise<CalculResultat> {
  return api(`${P}/css`, { method: "POST", body, rawJson: true });
}

// ═══════════════════════════════════════════════════════════════════
// IR / TRIMF
// ═══════════════════════════════════════════════════════════════════

export interface IrTrimfBody {
  salaire_brut_mensuel_fcfa: number;
  cotisations_sociales_salariales_mensuelles_fcfa: number;
  situation_familiale: string;
  nombre_enfants?: number;
  nombre_enfants_handicapes?: number;
}

/** POST /api/calculator/ir-trimf */
export async function calculerIrTrimf(
  body: IrTrimfBody,
): Promise<CalculResultat> {
  return api(`${P}/ir-trimf`, { method: "POST", body, rawJson: true });
}

// ═══════════════════════════════════════════════════════════════════
// INDEMNITÉS
// ═══════════════════════════════════════════════════════════════════

export interface IndemniteLicenciementBody {
  salaire_global_moyen_12_mois_fcfa: number;
  anciennete_annees: number;
  faute_lourde?: boolean;
}

/** POST /api/calculator/indemnite/licenciement */
export async function calculerIndemniteLicenciement(
  body: IndemniteLicenciementBody,
): Promise<CalculResultat> {
  return api(`${P}/indemnite/licenciement`, {
    method: "POST",
    body,
    rawJson: true,
  });
}

export interface IndemniteRetraiteBody {
  salaire_global_moyen_12_mois_fcfa: number;
  anciennete_annees: number;
}

/** POST /api/calculator/indemnite/retraite */
export async function calculerIndemniteRetraite(
  body: IndemniteRetraiteBody,
): Promise<CalculResultat> {
  return api(`${P}/indemnite/retraite`, {
    method: "POST",
    body,
    rawJson: true,
  });
}

export interface IndemnitePreavisBody {
  categorie: string;
  salaire_mensuel_fcfa: number;
  jours_effectues?: number;
}

/** POST /api/calculator/indemnite/preavis */
export async function calculerIndemnitePreavis(
  body: IndemnitePreavisBody,
): Promise<CalculResultat> {
  return api(`${P}/indemnite/preavis`, {
    method: "POST",
    body,
    rawJson: true,
  });
}

export interface IndemniteDecesBody {
  anciennete_annees: number;
  salaire_global_moyen_12_mois_fcfa: number;
  salaire_minimum_categoriel_fcfa: number;
}

/** POST /api/calculator/indemnite/deces */
export async function calculerIndemniteDeces(
  body: IndemniteDecesBody,
): Promise<CalculResultat> {
  return api(`${P}/indemnite/deces`, { method: "POST", body, rawJson: true });
}

export interface IndemniteDeplacementBody {
  categorie: string;
  formule: string;
  taux_horaire_base_fcfa: number;
}

/** POST /api/calculator/indemnite/deplacement */
export async function calculerIndemniteDeplacement(
  body: IndemniteDeplacementBody,
): Promise<CalculResultat> {
  return api(`${P}/indemnite/deplacement`, {
    method: "POST",
    body,
    rawJson: true,
  });
}

export interface IndemniteAccidentTravailBody {
  type: string;
  salaire_journalier_fcfa?: number | null;
  jours_arret?: number | null;
  salaire_annuel_reference_fcfa?: number | null;
  taux_incapacite_pct?: number | null;
  assistance_tierce_personne?: boolean;
  nombre_enfants?: number;

  // ── Champs lus par calculer_indemnite_accident_travail (type = deces) ──
  // NOTE BACKEND : non déclarés dans IndemniteAccidentTravailBody côté router.
  nombre_ascendants_charge?: number;
  remariage_conjoint_avec_enfants_charge?: boolean;
}

/** POST /api/calculator/indemnite/accident-travail */
export async function calculerIndemniteAccidentTravail(
  body: IndemniteAccidentTravailBody,
): Promise<CalculResultat> {
  return api(`${P}/indemnite/accident-travail`, {
    method: "POST",
    body,
    rawJson: true,
  });
}

// ═══════════════════════════════════════════════════════════════════
// CONGÉS
// ═══════════════════════════════════════════════════════════════════

export interface CongesBody {
  mois_service_effectif: number;
  anciennete_annees: number;
  est_femme?: boolean;
  age_moins_21_ans?: boolean;
  nombre_enfants_charge?: number;
  loge_garde_presence_24h?: boolean;
  etranger_recrute_senegal?: boolean;
  sommes_percues_periode_reference_fcfa: number;
}

/** POST /api/calculator/conges */
export async function calculerConges(
  body: CongesBody,
): Promise<CalculResultat> {
  return api(`${P}/conges`, { method: "POST", body, rawJson: true });
}

// ═══════════════════════════════════════════════════════════════════
// EXPLICATIONS DE PARAMÈTRES LÉGAUX
// ═══════════════════════════════════════════════════════════════════

export interface ExplicationParametre {
  cle: string;
  libelle: string;
  valeur: number;
  unite: string;
  source: string;
  date_effet: string;
  date_fin: string | null;
}

/** GET /api/calculator/explications/{cle_parametre} */
export async function getExplicationParametre(
  cleParametre: string,
): Promise<ExplicationParametre> {
  return api(
    `${P}/explications/${encodeURIComponent(cleParametre)}`,
    { rawJson: true },
  );
}

export interface IpresCotisationBody {
  salaire_brut_mensuel_fcfa: number;
  est_cadre?: boolean;
}

/** POST /api/calculator/ipres/cotisation */
export async function calculerIpresCotisation(
  body: IpresCotisationBody,
): Promise<CalculResultat> {
  return api(`${P}/ipres/cotisation`, { method: "POST", body, rawJson: true });
}




/** GET /api/calculator/champs/modes-css */
export async function getModesCss(): Promise<ChampOption[]> {
  return api(`${P}/champs/modes-css`, { rawJson: true });
}




