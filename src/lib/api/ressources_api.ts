import { api } from "@/lib/api";

const P = "/api/ressources";

/**
 * CONTRAT ATTENDU DE `api(path, opts)` :
 *  - opts.headers : fusionné dans les en-têtes de la requête
 *  - opts.body : si c'est un FormData, il doit être passé tel quel au fetch
 *    (pas de JSON.stringify, pas de Content-Type forcé — le navigateur pose
 *    lui-même le boundary multipart).
 *  - opts.rawJson : renvoie le JSON brut de la réponse.
 */

// ═══════════════════════════════════════════════════════════════════
// TOKEN PUBLIC (JWT PublicUser — distinct du token applicatif)
// ═══════════════════════════════════════════════════════════════════

let tokenRessources: string | null = null;

export function setTokenRessources(token: string | null): void {
  tokenRessources = token;
}

export function getTokenRessources(): string | null {
  return tokenRessources;
}

function authHeaders(): Record<string, string> {
  return tokenRessources ? { Authorization: `Bearer ${tokenRessources}` } : {};
}

// ═══════════════════════════════════════════════════════════════════
// TYPES (calqués exactement sur les réponses du router)
// ═══════════════════════════════════════════════════════════════════

/** POST /auth/register et POST /auth/login */
export interface TokenReponse {
  access_token: string;
  token_type: string;
}

/**
 * GET /arbre — noeud produit par lister_arbre().
 * `description` et `types_suggeres` viennent de RessourceCategorie ; leur
 * nullabilité n'est pas contractualisée côté router, on la laisse ouverte.
 */
export interface ArbreNoeud {
  id: string;
  code: string;
  libelle: string;
  description: string | null;
  types_suggeres: string[] | null;
  nb_documents: number;
  enfants: ArbreNoeud[];
}

/** GET /categorie/{categorie_id}/documents */
export interface DocumentCategorie {
  id: string;
  titre: string;
  description: string | null;
  extension: string;
  taille_octets: number;
  nb_telechargements: number;
  /** ISO 8601 (created_at.isoformat()) */
  date: string;
  url: string;
}

/** GET /recherche */
export interface DocumentRecherche {
  id: string;
  titre: string;
  categorie_id: string;
  extension: string;
  url: string;
}

/** POST /proposer */
export interface PropositionReponse {
  status: string;
  document_id: string;
}

export interface ProposerDocumentBody {
  categorie_id: string;
  titre: string;
  description?: string | null;
  email?: string | null;
  fichier: File;
}

// ═══════════════════════════════════════════════════════════════════
// AUTH PUBLIQUE
// ═══════════════════════════════════════════════════════════════════

/** POST /api/ressources/auth/register */
export async function registerRessources(body: {
  email: string;
  password: string;
  nom?: string;
}): Promise<TokenReponse> {
  return api(`${P}/auth/register`, {
    method: "POST",
    body: { email: body.email, password: body.password, nom: body.nom ?? "" },
    rawJson: true,
  });
}

/** POST /api/ressources/auth/login */
export async function loginRessources(body: {
  email: string;
  password: string;
}): Promise<TokenReponse> {
  return api(`${P}/auth/login`, {
    method: "POST",
    body: { email: body.email, password: body.password },
    rawJson: true,
  });
}

// ═══════════════════════════════════════════════════════════════════
// ARBRE ET CONSULTATION PUBLIQUE
// ═══════════════════════════════════════════════════════════════════

/** GET /api/ressources/arbre */
export async function getArbreRessources(): Promise<ArbreNoeud[]> {
  return api(`${P}/arbre`, { rawJson: true });
}

/**
 * GET /api/ressources/categorie/{categorie_id}/documents?page=N
 * Pagination serveur : 50 documents par page, `page` commence à 1.
 */
export const DOCUMENTS_PAR_PAGE = 50;

export async function getDocumentsCategorie(
  categorieId: string,
  page = 1,
): Promise<DocumentCategorie[]> {
  return api(
    `${P}/categorie/${encodeURIComponent(categorieId)}/documents?page=${page}`,
    { rawJson: true },
  );
}

/** GET /api/ressources/recherche?q=... */
export async function rechercherRessources(
  q: string,
): Promise<DocumentRecherche[]> {
  return api(`${P}/recherche?q=${encodeURIComponent(q)}`, { rawJson: true });
}

/**
 * GET /api/ressources/documents/{document_id}/telecharger
 * Le back répond par une RedirectResponse vers l'URL publique du fichier et
 * incrémente le compteur : on laisse le navigateur suivre la redirection.
 */
export function urlTelechargement(documentId: string): string {
  return `${P}/documents/${encodeURIComponent(documentId)}/telecharger`;
}

export function telechargerDocument(documentId: string): void {
  window.open(urlTelechargement(documentId), "_blank", "noopener,noreferrer");
}

// ═══════════════════════════════════════════════════════════════════
// DÉPÔT
// ═══════════════════════════════════════════════════════════════════

/**
 * POST /api/ressources/proposer (multipart/form-data)
 * Champs Form() du router : categorie_id, titre, description?, email?, fichier.
 * Token public optionnel : sans token le back autorise un unique dépôt anonyme
 * par IP et exige alors un email.
 */
export async function proposerDocument(
  body: ProposerDocumentBody,
): Promise<PropositionReponse> {
  const form = new FormData();
  form.append("categorie_id", body.categorie_id);
  form.append("titre", body.titre);
  if (body.description) form.append("description", body.description);
  if (body.email) form.append("email", body.email);
  form.append("fichier", body.fichier);

  return api(`${P}/proposer`, {
    method: "POST",
    body: form,
    headers: authHeaders(),
    rawJson: true,
  });
}


/** GET /api/ressources/categorie/{code} */
export interface CategorieDetail {
  id: string;
  code: string;
  libelle: string;
  description: string | null;
  types_suggeres: string[] | null;
}

export interface CategorieParCodeReponse {
  categorie: CategorieDetail;
  documents: DocumentCategorie[]; // + slug renvoyé par _serialiser_document_liste
}

/** GET /api/ressources/categorie/{code}/document/{slug} */
export interface DocumentDetail {
  id: string;
  slug: string;
  titre: string;
  description: string | null;
  extension: string;
  taille_octets: number;
  mime_type: string | null;
  nb_telechargements: number;
  date: string;
  url: string;
}

export interface DocumentParSlugReponse {
  categorie: { id: string; code: string; libelle: string };
  document: DocumentDetail;
}

export async function getCategorieParCode(
  code: string,
  page = 1,
): Promise<CategorieParCodeReponse> {
  return api(
    `${P}/categorie/${encodeURIComponent(code)}?page=${page}`,
    { rawJson: true },
  );
}

export async function getDocumentParSlug(
  categorieCode: string,
  documentSlug: string,
): Promise<DocumentParSlugReponse> {
  return api(
    `${P}/categorie/${encodeURIComponent(categorieCode)}/document/${encodeURIComponent(documentSlug)}`,
    { rawJson: true },
  );
}














