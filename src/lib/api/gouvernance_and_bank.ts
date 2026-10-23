
import { api, buildUrl, getToken, ApiError, API_BASE } from "../api";

// ═══════════════════════════════════════════════════════════════════════
// COFFRE-FORT — /api/coffre-fort
// ═══════════════════════════════════════════════════════════════════════

const COFFRE_BASE = "/api/coffre-fort";

/** Réponse de POST /api/coffre-fort/creer — code_secret retourné UNE SEULE FOIS. */
export interface CoffreCreeResult {
  coffre_id: string;
  nom: string;
  code_secret: string;
  avertissement: string;
}

/** Item de GET /api/coffre-fort (métadonnées publiques, rien de déchiffré). */
export interface CoffreListItem {
  id: string;
  nom: string;
  description: string | null;
  nb_items: number;
  employe_id_associe: string | null;
  derniere_ouverture: string | null;
  created_at: string;
}

/** Item de GET /api/coffre-fort/{coffre_id}/items (déchiffré le temps de la requête). */
export interface CoffreItemDechiffre {
  id: string;
  type_item: string;
  employe_id: string | null;
  contenu: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface CoffreItemCree {
  id: string;
  type_item: string;
  created_at: string;
}

/**
 * Appel authentifié avec le header X-Coffre-Secret.
 * `lib/api` ne permet pas d'injecter ce header (seul X-Secret-Phrase est géré),
 * d'où ce fetch dédié qui réutilise buildUrl/getToken/ApiError de lib/api.
 * Le code secret transite UNIQUEMENT en header — jamais en query, jamais en body.
 */
async function coffreFetch(
  path: string,
  coffreSecret: string,
  opts: {
    method?: "GET" | "POST" | "PUT" | "DELETE";
    body?: any;
    query?: Record<string, any>;
  } = {},
): Promise<any> {
  const headers: Record<string, string> = {
    "X-Coffre-Secret": coffreSecret,
  };

  const t = getToken();
  if (t) headers["Authorization"] = `Bearer ${t}`;

  let body: string | undefined;
  if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opts.body);
  }

  const res = await fetch(buildUrl(path, opts.query), {
    method: opts.method ?? (body ? "POST" : "GET"),
    headers,
    body,
    credentials: "include",
  });

  const ct = res.headers.get("content-type") || "";
  const data = ct.includes("application/json")
    ? await res.json().catch(() => null)
    : await res.text().catch(() => null);

  if (!res.ok) {
    const msg =
      data?.detail || data?.message || data?.error || `Erreur ${res.status}`;
    throw new ApiError(
      typeof msg === "string" ? msg : JSON.stringify(msg),
      res.status,
      data,
    );
  }

  return data;
}

/**
 * POST /api/coffre-fort/creer
 * Le `code_secret` n'est retourné qu'une seule fois : il doit être affiché
 * avec confirmation explicite de copie (il n'est jamais récupérable ensuite).
 */
export async function creerCoffre(payload: {
  nom: string;
  description?: string | null;
  employe_id_associe?: string | null;
}): Promise<CoffreCreeResult> {
  return api(`${COFFRE_BASE}/creer`, {
    method: "POST",
    body: payload,
    rawJson: true,
  });
}

/** GET /api/coffre-fort */
export async function listerCoffres(): Promise<CoffreListItem[]> {
  return api(COFFRE_BASE, { rawJson: true });
}

/** POST /api/coffre-fort/{coffre_id}/items — exige X-Coffre-Secret */
export async function ajouterItemCoffre(
  coffreId: string,
  coffreSecret: string,
  payload: {
    type_item?: string;
    contenu: Record<string, any>;
    employe_id?: string | null;
  },
): Promise<CoffreItemCree> {
  return coffreFetch(
    `${COFFRE_BASE}/${encodeURIComponent(coffreId)}/items`,
    coffreSecret,
    { method: "POST", body: payload },
  );
}

/** GET /api/coffre-fort/{coffre_id}/items — exige X-Coffre-Secret */
export async function listerItemsCoffre(
  coffreId: string,
  coffreSecret: string,
  opts: { employe_id?: string } = {},
): Promise<CoffreItemDechiffre[]> {
  return coffreFetch(
    `${COFFRE_BASE}/${encodeURIComponent(coffreId)}/items`,
    coffreSecret,
    { method: "GET", query: { employe_id: opts.employe_id || undefined } },
  );
}

/** PUT /api/coffre-fort/{coffre_id}/items/{item_id} — exige X-Coffre-Secret */
export async function modifierItemCoffre(
  coffreId: string,
  itemId: string,
  coffreSecret: string,
  contenu: Record<string, any>,
): Promise<{ id: string; message: string }> {
  return coffreFetch(
    `${COFFRE_BASE}/${encodeURIComponent(coffreId)}/items/${encodeURIComponent(itemId)}`,
    coffreSecret,
    { method: "PUT", body: { contenu } },
  );
}

/**
 * DELETE /api/coffre-fort/{coffre_id}/items/{item_id}
 * N'exige PAS le code secret (suppression d'un blob opaque).
 */
export async function supprimerItemCoffre(
  coffreId: string,
  itemId: string,
): Promise<{ status: string }> {
  return api(
    `${COFFRE_BASE}/${encodeURIComponent(coffreId)}/items/${encodeURIComponent(itemId)}`,
    { method: "DELETE", rawJson: true },
  );
}

/**
 * DELETE /api/coffre-fort/{coffre_id}
 * Suppression définitive et irréversible — n'exige pas le code secret.
 */
export async function supprimerCoffre(
  coffreId: string,
): Promise<{ status: string }> {
  return api(`${COFFRE_BASE}/${encodeURIComponent(coffreId)}`, {
    method: "DELETE",
    rawJson: true,
  });
}

// ═══════════════════════════════════════════════════════════════════════
// GOUVERNANCE IT — /api/gouvernance
// ═══════════════════════════════════════════════════════════════════════

const GOUV_BASE = "/api/gouvernance";

// ── Outils & identité visuelle ────────────────────────────────────────

/** Colonnes du modèle OutilAcces (retournées par model_dump()). */
export interface OutilAcces {
  id: string;
  entreprise_id: string;
  nom: string;
  categorie: string;
  url_admin: string | null;
  a_api: boolean;
  cout_licence_mensuel_fcfa: number | null;
  logo_url: string | null;
  logo_slug: string | null;
  couleur_primaire: string | null;
  site_web: string | null;
  actif: boolean;
  created_at: string;
}

/**
 * Ligne de GET /api/gouvernance/outils.
 * Le backend renvoie model_dump() + les deux champs calculés :
 *  - logo_url_resolu : logo_url explicite, sinon CDN Simple Icons
 *    (déduit de logo_slug ou du nom), sinon null.
 *  - initiales : 2 lettres, fallback avatar coloré quand logo_url_resolu est null.
 */
export interface OutilAccesResolu extends OutilAcces {
  logo_url_resolu: string | null;
  initiales: string;
}

/** Body accepté par creer_outil → OutilAcces(entreprise_id=..., **data). */
export interface CreerOutilBody {
  nom?: string;
  categorie?: string;
  url_admin?: string | null;
  a_api?: boolean;
  cout_licence_mensuel_fcfa?: number | null;
  logo_url?: string | null;
  logo_slug?: string | null;
  couleur_primaire?: string | null;
  site_web?: string | null;
  actif?: boolean;
}

/**
 * Rend `logo_url_resolu` utilisable dans un <img src>.
 * Le backend renvoie soit une URL absolue (CDN Simple Icons), soit un chemin
 * relatif servi par FastAPI StaticFiles (`/static/logos/...`) — ce dernier doit
 * être préfixé par API_BASE côté front. Renvoie null si aucun logo : dans ce cas
 * afficher l'avatar `initiales` + `couleur_primaire`.
 */
export function outilLogoSrc(outil: {
  logo_url_resolu?: string | null;
}): string | null {
  const u = outil.logo_url_resolu;
  if (!u) return null;
  if (/^(https?:)?\/\//i.test(u) || u.startsWith("data:")) return u;
  return `${API_BASE}${u.startsWith("/") ? "" : "/"}${u}`;
}

/** Ligne de GET /api/gouvernance/employes/{employe_id}/acces */
export interface RegistreAccesEmployeItem {
  acces_id: string;
  outil_nom: string;
  outil_categorie: string;
  niveau_acces: string;
  statut: string;
  date_octroi: string;
  date_revocation: string | null;
}

/** Ligne de GET /api/gouvernance/acces-orphelins */
export interface AccesOrphelinItem {
  acces_id: string;
  employe_id: string;
  employe_nom: string;
  outil_nom: string;
  date_octroi: string;
}

/** Ligne de GET /api/gouvernance/licences/inactives */
export interface LicenceInactiveItem {
  outil_nom: string;
  nb_payees: number;
  nb_utilisees: number;
  nb_inactives: number;
  economie_potentielle_mensuelle_fcfa: number;
}

/** Réponse de GET /api/gouvernance/dashboard */
export interface DashboardGouvernance {
  nb_acces_orphelins: number;
  acces_orphelins: AccesOrphelinItem[];
  economie_licences_potentielle_mensuelle_fcfa: number;
  detail_licences: LicenceInactiveItem[];
  nb_taches_offboarding_en_retard: number;
}

/** POST /api/gouvernance/outils */
export async function creerOutil(
  data: CreerOutilBody & Record<string, any>,
): Promise<OutilAcces> {
  return api(`${GOUV_BASE}/outils`, {
    method: "POST",
    body: data,
    rawJson: true,
  });
}

/** GET /api/gouvernance/outils — inclut logo_url_resolu et initiales */
export async function listOutils(): Promise<OutilAccesResolu[]> {
  return api(`${GOUV_BASE}/outils`, { rawJson: true });
}

/**
 * POST /api/gouvernance/templates-role
 * Le body est passé tel quel au modèle TemplateRoleAcces côté backend.
 */
export async function creerTemplateRole(
  data: Record<string, any>,
): Promise<Record<string, any>> {
  return api(`${GOUV_BASE}/templates-role`, {
    method: "POST",
    body: data,
    rawJson: true,
  });
}

/** POST /api/gouvernance/employes/{employe_id}/appliquer-template/{template_id} */
export async function appliquerTemplateAEmploye(
  employeId: string,
  templateId: string,
): Promise<{ acces_crees: string[] }> {
  return api(
    `${GOUV_BASE}/employes/${encodeURIComponent(employeId)}/appliquer-template/${encodeURIComponent(templateId)}`,
    { method: "POST", rawJson: true },
  );
}

/** GET /api/gouvernance/employes/{employe_id}/acces */
export async function getRegistreAccesEmploye(
  employeId: string,
): Promise<RegistreAccesEmployeItem[]> {
  return api(`${GOUV_BASE}/employes/${encodeURIComponent(employeId)}/acces`, {
    rawJson: true,
  });
}

/** GET /api/gouvernance/acces-orphelins */
export async function getAccesOrphelins(): Promise<AccesOrphelinItem[]> {
  return api(`${GOUV_BASE}/acces-orphelins`, { rawJson: true });
}

/** POST /api/gouvernance/employes/{employe_id}/offboarding */
export async function genererChecklistOffboarding(
  employeId: string,
): Promise<Record<string, any>[]> {
  return api(
    `${GOUV_BASE}/employes/${encodeURIComponent(employeId)}/offboarding`,
    { method: "POST", rawJson: true },
  );
}

/**
 * POST /api/gouvernance/offboarding/{tache_id}/complete
 * `preuve` est un paramètre de query côté backend.
 */
export async function completerTacheOffboarding(
  tacheId: string,
  preuve?: string,
): Promise<{ tache_id: string; statut: string }> {
  return api(
    `${GOUV_BASE}/offboarding/${encodeURIComponent(tacheId)}/complete`,
    {
      method: "POST",
      query: { preuve: preuve || undefined },
      rawJson: true,
    },
  );
}

/** GET /api/gouvernance/licences/inactives */
export async function getLicencesInactives(): Promise<LicenceInactiveItem[]> {
  return api(`${GOUV_BASE}/licences/inactives`, { rawJson: true });
}

/**
 * POST /api/gouvernance/materiel
 * Le body est passé tel quel au modèle MaterielAttribue côté backend.
 */
export async function attribuerMateriel(
  data: Record<string, any>,
): Promise<Record<string, any>> {
  return api(`${GOUV_BASE}/materiel`, {
    method: "POST",
    body: data,
    rawJson: true,
  });
}

/** GET /api/gouvernance/employes/{employe_id}/materiel */
export async function listMaterielEmploye(
  employeId: string,
): Promise<Record<string, any>[]> {
  return api(
    `${GOUV_BASE}/employes/${encodeURIComponent(employeId)}/materiel`,
    { rawJson: true },
  );
}

/** GET /api/gouvernance/dashboard */
export async function getDashboardGouvernance(): Promise<DashboardGouvernance> {
  return api(`${GOUV_BASE}/dashboard`, { rawJson: true });
}



export interface TesterConnecteurResult {
  ok: boolean;
  message: string;
}

export async function testerConnecteur(body: {
  provider: string;
  credentials: Record<string, any>;
}): Promise<TesterConnecteurResult> {
  return api(`${GOUV_BASE}/connecteurs/tester`, {
    method: "POST",
    body,
    rawJson: true,
  });
}


/** Providers présents dans REGISTRE_CONNECTEURS côté backend. */
export type ConnecteurProvider =
  | "microsoft365"
  | "google_workspace"
  | "slack"
  | "github"
  | "okta"
  | "aws"
  | "salesforce";

/**
 * Ligne de GET /api/gouvernance/connecteurs/disponibles.
 * `champs_requis` vient de SCHEMA_CREDENTIALS : c'est la liste ordonnée des
 * clés à demander dans le formulaire, puis à renvoyer telles quelles dans
 * `credentials` lors de la création. `logo_slug` est un slug Simple Icons.
 */
export interface ConnecteurDisponible {
  provider: ConnecteurProvider | string;
  nom: string;
  logo_slug: string;
  champs_requis: string[];
}

/**
 * GET /api/gouvernance/connecteurs/disponibles
 * Source unique pour générer dynamiquement le formulaire de connexion —
 * ne jamais redupliquer SCHEMA_CREDENTIALS côté front.
 */
export async function listerConnecteursDisponibles(): Promise<
  ConnecteurDisponible[]
> {
  return api(`${GOUV_BASE}/connecteurs/disponibles`, { rawJson: true });
}



/** Ligne de GET /api/gouvernance/connecteurs (connecteurs déjà configurés). */
export interface ConnecteurInstalle {
  id: string;
  provider: ConnecteurProvider | string;
  nom_affichage: string;
  statut: "en_attente" | "actif" | "erreur" | string;
  derniere_synchro: string | null;
  derniere_erreur: string | null;
}

/** Réponse de GET /api/gouvernance/connecteurs */
export interface EtatConnecteurs {
  connecteurs: ConnecteurInstalle[];
  nb_noeuds_graphe: number;
}

/**
 * GET /api/gouvernance/connecteurs
 * `nb_noeuds_graphe` permet de distinguer « aucun outil connecté »
 * de « connecté mais synchro pas encore terminée ».
 */
export async function listerConnecteurs(): Promise<EtatConnecteurs> {
  return api(`${GOUV_BASE}/connecteurs`, { rawJson: true });
}
/**
 * Body de POST /api/gouvernance/connecteurs (CreerConnecteurBody).
 * Les clés de `credentials` sont exactement `champs_requis` du provider
 * choisi (cf. listerConnecteursDisponibles).
 */
export interface CreerConnecteurBody {
  provider: ConnecteurProvider | string;
  nom_affichage: string;
  credentials: Record<string, any>;
  scopes_autorises?: string[];
}

/** Réponse de POST /api/gouvernance/connecteurs — la synchro part en tâche de fond. */
export interface ConnecteurCreeResult {
  id: string;
  statut: string; // "en_attente"
  message: string;
}

/**
 * POST /api/gouvernance/connecteurs
 * Les credentials sont chiffrés côté backend (CryptoService / Fernet par
 * entreprise) : ils ne sont jamais relus en clair par l'API ensuite.
 * Déclenche aussi le seed des facteurs de risque + une synchro initiale.
 */
export async function creerConnecteur(
  body: CreerConnecteurBody,
): Promise<ConnecteurCreeResult> {
  return api(`${GOUV_BASE}/connecteurs`, {
    method: "POST",
    body: { scopes_autorises: [], ...body },
    rawJson: true,
  });
}

/**
 * POST /api/gouvernance/connecteurs/{connecteur_id}/synchroniser
 * Relance la synchro : renvoie uniquement l'id de tâche Celery.
 */
export async function relancerSynchroConnecteur(
  connecteurId: string,
): Promise<{ task_id: string }> {
  return api(
    `${GOUV_BASE}/connecteurs/${encodeURIComponent(connecteurId)}/synchroniser`,
    { method: "POST", rawJson: true },
  );
}

// ═══════════════════════════════════════════════════════════════════════
// GOUVERNANCE IT — GRAPHE D'ACCÈS
// ═══════════════════════════════════════════════════════════════════════

/** type_noeud : identite | application | groupe | permission | oauth_grant | appareil */
export type TypeNoeudGraphe =
  | "identite"
  | "application"
  | "groupe"
  | "permission"
  | "oauth_grant"
  | "appareil";

/** type_relation côté GraphEdge. */
export type TypeRelationGraphe =
  | "MEMBRE_DE"
  | "A_ACCES"
  | "POSSEDE_PERMISSION"
  | "PERMISSION_SUR"
  | "DELEGUE_A"
  | "PARTAGE_AVEC"
  | "AUTORISE_PAR"
  | "GERE";

/**
 * Nœud de GET /api/gouvernance/graphe — {"id": nid, **data}.
 * `data` = attributs networkx : type, label, employe_id + les clés de
 * `metadonnees` APLATIES au même niveau (mfa_actif, compte_actif_fournisseur,
 * derniere_connexion, sous_ressource, critique, lien_public, url,
 * type_risque, destinataires…).
 */
export interface GrapheNoeud {
  id: string;
  type: TypeNoeudGraphe | string;
  label: string;
  employe_id: string | null;
  [metadonnee: string]: any;
}

/** Arête de GET /api/gouvernance/graphe — {"source", "cible", **data}. */
export interface GrapheArete {
  source: string;
  cible: string;
  type: TypeRelationGraphe | string;
  [metadonnee: string]: any;
}

/** Réponse de GET /api/gouvernance/graphe — format nœuds/arêtes prêt pour une lib de viz. */
export interface GrapheComplet {
  noeuds: GrapheNoeud[];
  aretes: GrapheArete[];
}

/** GET /api/gouvernance/graphe */
export async function getGrapheComplet(): Promise<GrapheComplet> {
  return api(`${GOUV_BASE}/graphe`, { rawJson: true });
}

/** Élément de `noeuds_atteignables` du rayon d'explosion. */
export interface NoeudAtteignable {
  node_id: string;
  type: TypeNoeudGraphe | string;
  label: string;
  distance: number;
}

/**
 * Réponse de GET /api/gouvernance/identite/{node_id}/rayon-explosion.
 * `chemins` n'est présent que dans le cas « nœud inconnu » (tableau vide).
 */
export interface RayonExplosionResult {
  noeuds_atteignables: NoeudAtteignable[];
  chemins?: unknown[];
}

/**
 * GET /api/gouvernance/identite/{node_id}/rayon-explosion?profondeur=3
 * « Si ce nœud est compromis, jusqu'où peut-on aller ? »
 */
export async function getRayonExplosion(
  nodeId: string,
  profondeur?: number,
): Promise<RayonExplosionResult> {
  return api(
    `${GOUV_BASE}/identite/${encodeURIComponent(nodeId)}/rayon-explosion`,
    { query: { profondeur }, rawJson: true },
  );
}

/** Étape d'un chemin vers une permission critique. */
export interface EtapeChemin {
  node_id: string;
  label: string;
  type: TypeNoeudGraphe | string;
}

/** Ligne de GET /api/gouvernance/permission/{node_id}/chemins */
export interface CheminVersPermission {
  identite_id: string;
  identite_label: string;
  chemin: EtapeChemin[];
  longueur: number;
}

/**
 * GET /api/gouvernance/permission/{node_id}/chemins
 * Répond à « comment cette personne a-t-elle fini par avoir ce droit »,
 * pas seulement « qui l'a ». Chemins bornés à 4 sauts côté backend.
 */
export async function getCheminsVersPermission(
  nodeId: string,
): Promise<CheminVersPermission[]> {
  return api(`${GOUV_BASE}/permission/${encodeURIComponent(nodeId)}/chemins`, {
    rawJson: true,
  });
}

/** Ligne de GET /api/gouvernance/orphelins (croisement RH × SaaS). */
export interface NoeudOrphelin {
  node_id: string;
  label: string;
  nb_acces_actifs: number;
}

/**
 * GET /api/gouvernance/orphelins
 * ⚠️ Distinct de GET /api/gouvernance/acces-orphelins (registre RH) :
 * ici ce sont les identités du GRAPHE SaaS encore actives alors que
 * l'employé RH est marqué parti.
 */
export async function getNoeudsOrphelinsGraphe(): Promise<NoeudOrphelin[]> {
  return api(`${GOUV_BASE}/orphelins`, { rawJson: true });
}

// ═══════════════════════════════════════════════════════════════════════
// GOUVERNANCE IT — MOTEUR DE RISQUE
// ═══════════════════════════════════════════════════════════════════════

/** Réponse de POST /api/gouvernance/risque/recalculer */
export interface RecalculRisqueResult {
  score_global: number;
  nb_facteurs_ouverts: number;
  nb_critiques: number;
}

/**
 * POST /api/gouvernance/risque/recalculer
 * Recalcule TOUTES les évaluations et écrit un nouveau snapshot global.
 * Les évaluations précédemment « ouvert » non redétectées passent à « resolu ».
 */
export async function recalculerRisque(): Promise<RecalculRisqueResult> {
  return api(`${GOUV_BASE}/risque/recalculer`, {
    method: "POST",
    rawJson: true,
  });
}

export type SeveriteRisque = "basse" | "moyenne" | "haute" | "critique";
export type StatutEvaluationRisque = "ouvert" | "acquitte" | "resolu";

/** Valeur acceptée par le filtre `statut` — "tous" (ou rien) = pas de filtre. */
export type FiltreStatutEvaluation = StatutEvaluationRisque | "tous";

/**
 * Ligne de GET /api/gouvernance/risque/evaluations.
 * `identite` = GraphNode.label, `facteur` = FacteurRisque.libelle,
 * `severite` = severite_base du facteur, `score` = score_contribue.
 */
export interface EvaluationRisqueItem {
  id: string;
  identite: string;
  facteur: string;
  severite: SeveriteRisque | string;
  score: number;
  detail: Record<string, any>;
  statut: StatutEvaluationRisque | string;
  detecte_le: string;
}

/**
 * GET /api/gouvernance/risque/evaluations?statut=...
 * Trié par score décroissant.
 *  - paramètre omis ou "tous" → toutes les évaluations
 *  - "ouvert" | "acquitte" | "resolu" → filtre sur ce statut
 */
export async function listerEvaluationsRisque(
  opts: { statut?: FiltreStatutEvaluation | null } = {},
): Promise<EvaluationRisqueItem[]> {
  return api(`${GOUV_BASE}/risque/evaluations`, {
    query: { statut: opts.statut || undefined },
    rawJson: true,
  });
}

/** Point de GET /api/gouvernance/tendance-score (90 derniers snapshots globaux, ordre chronologique). */
export interface PointTendanceScore {
  date: string;
  score: number;
  nb_critiques: number;
}

/** GET /api/gouvernance/tendance-score */
export async function getTendanceScore(): Promise<PointTendanceScore[]> {
  return api(`${GOUV_BASE}/tendance-score`, { rawJson: true });
}















/** Ligne de GET /api/gouvernance/connecteurs (connecteurs déjà configurés). */
export interface ConnecteurInstalle {
  id: string;
  provider: ConnecteurProvider | string;
  nom_affichage: string;
  /** Slug Simple Icons renvoyé par METADATA_PROVIDERS — ne JAMAIS utiliser `provider` comme slug. */
  logo_slug: string;
  statut: "en_attente" | "actif" | "erreur" | "suspendu" | string;
  derniere_synchro: string | null;
  derniere_erreur: string | null;
}

/** DELETE /api/gouvernance/connecteurs/{connecteur_id} — supprime aussi ses nœuds/arêtes du graphe. */
export async function supprimerConnecteur(
  connecteurId: string,
): Promise<{ status: string; connecteur_id: string; par: string }> {
  return api(`${GOUV_BASE}/connecteurs/${encodeURIComponent(connecteurId)}`, {
    method: "DELETE",
    rawJson: true,
  });
}

/**
 * PATCH /api/gouvernance/connecteurs/{connecteur_id}
 * statut ∈ {"actif","suspendu"} · frequence_synchro_heures ∈ [1,168]
 */
export async function patchConnecteur(
  connecteurId: string,
  body: { statut?: "actif" | "suspendu"; frequence_synchro_heures?: number },
): Promise<{ status: string }> {
  return api(`${GOUV_BASE}/connecteurs/${encodeURIComponent(connecteurId)}`, {
    method: "PATCH",
    body,
    rawJson: true,
  });
}



// ═══════════════════════════════════════════════════════════════════════
// GOUVERNANCE IT — CATALOGUE LOGICIELS & LICENCES
// ═══════════════════════════════════════════════════════════════════════

/** Clés de SCHEMA_TARIFICATION côté backend. */
export type TypeModeleTarification =
  | "par_siege"
  | "usage"
  | "par_palier"
  | "forfait_fixe"
  | "freemium_payant"
  | "sur_devis";

/** Nœud de GET /api/gouvernance/arbre (arbre récursif via `enfants`). */
export interface CategorieLogicielleNoeud {
  id: string;
  code: string;
  libelle: string;
  enfants: CategorieLogicielleNoeud[];
}

/** GET /api/gouvernance/arbre — route publique (aucune dépendance entreprise). */
export async function listerArbreCategories(): Promise<CategorieLogicielleNoeud[]> {
  return api(`${GOUV_BASE}/arbre`, { rawJson: true });
}

/**
 * Ligne de GET /api/gouvernance/categories/{categorie_id}/logiciels.
 * `logo_url` est null quand `logo_disponible` est false → afficher un avatar initiales.
 */
export interface LogicielCatalogueItem {
  id: string;
  nom: string;
  editeur: string;
  type_modele_tarification: TypeModeleTarification | string;
  libelle_tarification: string | null;
  unite_mesure_usage: string | null;
  logo_disponible: boolean;
  logo_url?: string | null;
  a_connecteur_disponible: boolean;
  code_connecteur: string | null;
}

/** GET /api/gouvernance/categories/{categorie_id}/logiciels — uniquement les logiciels actifs. */
export async function listerLogicielsCategorie(
  categorieId: string,
): Promise<LogicielCatalogueItem[]> {
  return api(
    `${GOUV_BASE}/categories/${encodeURIComponent(categorieId)}/logiciels`,
    { rawJson: true },
  );
}

/** Ligne de GET /api/gouvernance/logiciels/{logiciel_id}/plans (triée par ordre_niveau). */
export interface PlanLicenceItem {
  id: string;
  nom_plan: string;
  caracteristiques_cles: any;
}

/** GET /api/gouvernance/logiciels/{logiciel_id}/plans */
export async function listerPlansLogiciel(
  logicielId: string,
): Promise<PlanLicenceItem[]> {
  return api(
    `${GOUV_BASE}/logiciels/${encodeURIComponent(logicielId)}/plans`,
    { rawJson: true },
  );
}

/**
 * Réponse de GET /api/gouvernance/logiciels/{logiciel_id}/champs-saisie.
 * `champs_requis` = champs_pertinents(type_modele_tarification) : c'est la
 * liste exacte des clés à afficher dans le formulaire de création de licence.
 * Ne jamais redupliquer SCHEMA_TARIFICATION côté front.
 */
export interface ChampsSaisieLogiciel {
  type_modele_tarification: TypeModeleTarification | string;
  libelle: string | null;
  champs_requis: string[];
  unite_mesure_usage: string | null;
}

/** GET /api/gouvernance/logiciels/{logiciel_id}/champs-saisie */
export async function getChampsSaisieLogiciel(
  logicielId: string,
): Promise<ChampsSaisieLogiciel> {
  return api(
    `${GOUV_BASE}/logiciels/${encodeURIComponent(logicielId)}/champs-saisie`,
    { rawJson: true },
  );
}

/** Body de POST /api/gouvernance/licences (CreerLicenceBody, envoyé via model_dump()). */
export interface CreerLicenceBody {
  logiciel_id: string;
  plan_id?: string | null;
  nb_licences_payees?: number | null;
  cout_unitaire_mensuel_fcfa?: number | null;
  quota_usage_mensuel?: number | null;
  cout_par_unite_fcfa?: number | null;
  usage_reel_mois_courant?: number | null;
  cout_forfait_mensuel_fcfa?: number | null;
  reference_contrat?: string | null;
  date_debut_contrat?: string | null;   // ISO YYYY-MM-DD
  date_renouvellement?: string | null;  // ISO YYYY-MM-DD
}

/**
 * POST /api/gouvernance/licences
 * Retourne LicenceLogicielle.model_dump() — toutes les colonnes du modèle.
 */
export async function creerLicence(
  body: CreerLicenceBody,
): Promise<Record<string, any>> {
  return api(`${GOUV_BASE}/licences`, {
    method: "POST",
    body,
    rawJson: true,
  });
}

/** Ligne de GET /api/gouvernance/licences. */
export interface LicenceEntrepriseItem {
  id: string;
  logiciel_nom: string;
  editeur: string;
  type_modele_tarification: TypeModeleTarification | string;
  cout_mensuel_calcule_fcfa: number;
  nb_licences_payees: number | null;
  date_renouvellement: string | null;
  logo_disponible: boolean;
  logo_url?: string | null;
}

/** GET /api/gouvernance/licences */
export async function listerLicences(): Promise<LicenceEntrepriseItem[]> {
  return api(`${GOUV_BASE}/licences`, { rawJson: true });
}

// ── Cache logo ────────────────────────────────────────────────────────

/** Réponse de GET /api/gouvernance/logo/{slug} (resoudre_logo). */
export interface LogoResolu {
  disponible: boolean;
  url?: string | null;
}

/**
 * GET /api/gouvernance/logo/{slug}?couleur=...
 * Endpoint public en lecture (proxy de cache), aucune donnée sensible.
 */
export async function resoudreLogo(
  slug: string,
  couleur?: string,
): Promise<LogoResolu> {
  return api(`${GOUV_BASE}/logo/${encodeURIComponent(slug)}`, {
    query: { couleur: couleur || undefined },
    rawJson: true,
  });
}

/**
 * GET /api/gouvernance/logo-cache/etat — réservé IT (auth + IP).
 * Forme exacte définie par lister_etat_cache() côté backend.
 */
export async function getEtatCacheLogo(): Promise<any> {
  return api(`${GOUV_BASE}/logo-cache/etat`, { rawJson: true });
}

/**
 * POST /api/gouvernance/logo-cache/{slug}/rafraichir — réservé IT (auth + IP).
 * Forme exacte définie par forcer_rafraichissement() côté backend.
 */
export async function rafraichirLogo(slug: string): Promise<any> {
  return api(
    `${GOUV_BASE}/logo-cache/${encodeURIComponent(slug)}/rafraichir`,
    { method: "POST", rawJson: true },
  );
}

// ═══════════════════════════════════════════════════════════════════════
// DASHBOARD LICENCES
// ⚠️ Ces 3 routes sont déclarées sur `@router` (et non `router_gouvernance`).
//    Si le prefix de `router` n'est pas "/api/gouvernance", change la constante.
// ═══════════════════════════════════════════════════════════════════════

const LICENCES_DASHBOARD_BASE = GOUV_BASE;

export type StatutLicence =
  | "sans_echeance"
  | "expiree"
  | "expire_bientot"
  | "actif";

export type BadgeCouleurLicence = "gris" | "rouge" | "orange" | "vert";

export type SeveriteAlerteLicence = "critique" | "haute" | "moyenne";

/**
 * Badge retourné par calculer_statut_licence().
 * `jours_restants` est null quand il n'y a pas de date_renouvellement,
 * négatif quand la licence est expirée.
 */
export interface BadgeStatutLicence {
  statut: StatutLicence | string;
  badge_couleur: BadgeCouleurLicence | string;
  badge_label: string;
  jours_restants: number | null;
  alerte: boolean;
  severite_alerte: SeveriteAlerteLicence | null;
}

/** Ligne de `licences` dans le dashboard (badge aplati au même niveau). */
export interface LicenceDashboardDetail extends BadgeStatutLicence {
  id: string;
  logiciel_nom: string;
  editeur: string;
  categorie: string;
  type_modele_tarification: TypeModeleTarification | string;
  libelle_tarification: string | null;
  cout_mensuel_fcfa: number;
  date_renouvellement: string | null;
  date_debut_contrat: string | null;
  nb_licences_payees: number | null;
  logo_disponible: boolean;
  logo_url?: string | null;
}

export interface AlerteLicence {
  licence_id: string;
  logiciel_nom: string;
  severite: SeveriteAlerteLicence | null;
  message: string;
  date_renouvellement: string | null;
}

export interface EcheanceLicence {
  licence_id: string;
  logiciel_nom: string;
  date_renouvellement: string | null;
  cout_mensuel_fcfa: number;
}

export interface ResumeDashboardLicences {
  nb_licences_total: number;
  cout_total_mensuel_fcfa: number;
  cout_total_annuel_fcfa: number;
  nb_alertes: number;
  nb_expirees: number;
  nb_expire_bientot: number;
  nb_actives: number;
  nb_sans_echeance: number;
}

/**
 * Réponse de GET /licences/dashboard.
 * Recalculé à chaque appel côté backend (aucun cache) : les statuts
 * reflètent toujours la date du jour — ne rien recalculer côté front.
 */
export interface DashboardLicences {
  resume: ResumeDashboardLicences;
  repartition_cout_par_categorie: {
    categorie: string;
    cout_mensuel_fcfa: number;
  }[];
  repartition_cout_par_type_tarification: {
    type: TypeModeleTarification | string;
    libelle: string | null;
    cout_mensuel_fcfa: number;
  }[];
  alertes: AlerteLicence[];
  echeances_prochains_90_jours: EcheanceLicence[];
  licences: LicenceDashboardDetail[];
}

/** GET /licences/dashboard */
export async function getDashboardLicences(): Promise<DashboardLicences> {
  return api(`${LICENCES_DASHBOARD_BASE}/licences/dashboard`, {
    rawJson: true,
  });
}

/**
 * POST /licences/{licence_id}/renouveler
 * Renouveler = pousser `date_renouvellement` en avant ; la réponse est
 * le nouveau badge calculé pour cette date.
 */
export async function renouvelerLicence(
  licenceId: string,
  nouvelleDateRenouvellement: string, // format ISO YYYY-MM-DD
): Promise<BadgeStatutLicence> {
  return api(
    `${LICENCES_DASHBOARD_BASE}/licences/${encodeURIComponent(licenceId)}/renouveler`,
    {
      method: "POST",
      body: { nouvelle_date_renouvellement: nouvelleDateRenouvellement },
      rawJson: true,
    },
  );
}

/** Ligne de GET /licences/{licence_id}/historique-renouvellements (plus récent d'abord). */
export interface RenouvellementHistoriqueItem {
  ancienne_date: string | null;
  nouvelle_date: string;
  cout_mensuel_fcfa: number | null;
  renouvele_par: string;
  date: string;
}

/** GET /licences/{licence_id}/historique-renouvellements */
export async function getHistoriqueRenouvellements(
  licenceId: string,
): Promise<RenouvellementHistoriqueItem[]> {
  return api(
    `${LICENCES_DASHBOARD_BASE}/licences/${encodeURIComponent(licenceId)}/historique-renouvellements`,
    { rawJson: true },
  );
}
