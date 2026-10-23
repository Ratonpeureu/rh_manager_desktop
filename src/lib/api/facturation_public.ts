import { api } from "@/lib/api";

const P = "/api/public/facturation";

/**
 * CONTRAT ATTENDU DE `api(path, opts)` :
 *  - opts.headers : fusionné dans les en-têtes de la requête
 *  - opts.body : si c'est un FormData, il doit être passé tel quel au fetch
 *    (pas de JSON.stringify, pas de Content-Type forcé — le navigateur pose
 *    lui-même le boundary multipart).
 *  - opts.rawJson : renvoie le JSON brut de la réponse.
 *  - opts.rawResponse : renvoie l'objet `Response` sans le parser. Nécessaire
 *    pour POST /generer-pdf qui répond un StreamingResponse application/pdf
 *    (et pose le nom de fichier dans Content-Disposition).
 *
 * Aucune logique métier ici : chaque fonction est un simple fetch vers le
 * backend, seule source de vérité. Les erreurs HTTP (415, 413, 429, 410, 422)
 * sont remontées telles quelles par `api`.
 */

// ═══════════════════════════════════════════════════════════════════
// CONSTANTES MIROIR DU BACKEND (scan_public_service.py)
// Utilisées uniquement pour l'affichage / l'attribut accept ; la seule
// validation qui compte est celle du backend.
// ═══════════════════════════════════════════════════════════════════

/** TAILLE_MAX_OCTETS_PUBLIC = 8 * 1024 * 1024 */
export const TAILLE_MAX_OCTETS_PUBLIC = 8 * 1024 * 1024;
/** QUOTA_QUOTIDIEN_SCAN_PUBLIC = 5 */
export const QUOTA_QUOTIDIEN_SCAN_PUBLIC = 5;
/** REDIS_TTL_RESULTAT = 3600 (1h) */
export const TTL_RESULTAT_SECONDES = 3600;

// ═══════════════════════════════════════════════════════════════════
// TYPES (calqués exactement sur les réponses du router)
// ═══════════════════════════════════════════════════════════════════

/** POST /scan */
export interface ScanLanceReponse {
  task_id: string;
  message: string;
}

/**
 * `champs_detectes` = l'entête produite par _parse_entete /
 * _normaliser_resultat_llm. Seules les clés lues explicitement côté backend
 * sont contractualisées ici ; le reste est laissé ouvert.
 */
export type ChampsDetectes = {
  emetteur_nom?: string | null;
  ninea?: string | null;
  date_emission?: string | null;
  client_nom?: string | null;
  type_document?: string | null;
  note_ia?: string | null;
} & Record<string, unknown>;

/** Une ligne de _parse_lignes : seule `description` est lue côté backend. */


export type LigneDetectee = {
  description?: string | null;
  quantite?: number | string | null;
  prix_unitaire_ht?: number | string | null;
  taux_tva?: number | string | null;
} & Record<string, unknown>;


/** Les totaux de _parse_totaux : seul `total_ttc` est lu côté backend. */

export type TotauxDetectes = {
  total_ttc?: number | string | null;
  total_ht?: number | string | null;
  total_tva?: number | string | null;
  taux_tva_detecte?: number | string | null;
  /** Code ISO détecté  (EUR, XOF, USD...) — null si aucun
   * symbole/code n'était identifiable sur le document. Ne jamais supposer
   * une devise par défaut côté front : c'est le backend qui détecte, ou
   * rien. */
  devise?: string | null;
} & Record<string, unknown>;



/** Retour de scanner_document_facture_public() quand le texte a été extrait. */
export interface ScanReussi {
  ok: true;
  /** "llm" | "llm+regex" | "regex" */
  source: string;
  confiance_globale: number;
  champs_detectes: ChampsDetectes;
  lignes_detectees: LigneDetectee[];
  totaux_detectes: TotauxDetectes;
  /** classifier_document_ohada() — forme non contractualisée par le router */
  classification_ohada: Record<string, unknown> | null;
  /** _generer_avertissements() — forme non contractualisée par le router */
  avertissements: unknown[];
}

/** Retour de scanner_document_facture_public() sans texte extrait. */
export interface ScanEchoue {
  ok: false;
  erreur: string;
}

export type ResultatScanPublic = ScanReussi | ScanEchoue;

/** GET /scan/resultat/{task_id} */
export type ResultatTacheScan =
  | { state: "PENDING"; status: string }
  | { state: "FAILURE"; error: string }
  | { state: "SUCCESS"; result: ResultatScanPublic }
  | { state: string };

/** Corps de POST /generer-pdf (LigneFacturePublique) */
export interface LigneFacturePubliqueBody {
  description: string;
  quantite: number;
  prix_unitaire_ht: number;
  taux_tva: number;
}

export interface GenererFacturePublicBody {
  entreprise_nom: string;
  entreprise_adresse?: string;
  entreprise_telephone?: string;
  entreprise_email?: string;
  client_nom: string;
  client_raison_sociale?: string | null;
  client_adresse?: string;
  client_ninea?: string | null;
  numero?: string | null;
  date_emission: string;
  date_echeance?: string | null;
  conditions_paiement?: string | null;
  notes?: string | null;
  /** Code ISO (EUR, XOF, USD...) confirmé/choisi par l'utilisateur — jamais
   * une valeur par défaut imposée côté front. */
  devise?: string | null;
  lignes: LigneFacturePubliqueBody[];
}

/** GET /stats */
export interface StatsPubliquesReponse {
  total_factures_scannees: number;
}

// ═══════════════════════════════════════════════════════════════════
// SCAN OCR (asynchrone, quota IP, aucune auth)
// ═══════════════════════════════════════════════════════════════════

/**
 * POST /api/public/facturation/scan (multipart/form-data)
 * Champ File() du router : `file`. Le backend refuse tout ce qui n'est pas
 * une image (415), au-delà de 8 Mo (413), et au-delà du quota du jour (429).
 */
export async function scannerFacturePublic(
  file: File,
): Promise<ScanLanceReponse> {
  const form = new FormData();
  form.append("file", file);

  return api(`${P}/scan`, {
    method: "POST",
    formData: form,   // ← corrigé (était `body: form`)
    auth: false,       // outil public — jamais besoin du token entreprise
    rawJson: true,     // empêche api() de tenter un auto-poll sur task_id
                        // avec le mauvais chemin par défaut /auth/task-result
  });
}



/**
 * GET /api/public/facturation/scan/resultat/{task_id}
 * Le task_id sert de jeton d'accès. 410 si le résultat a expiré (TTL 1h).
 */
export async function getResultatScanPublic(
  taskId: string,
): Promise<ResultatTacheScan> {
  return api(`${P}/scan/resultat/${encodeURIComponent(taskId)}`, {
    auth: false,
    rawJson: true,
  });
}

// ═══════════════════════════════════════════════════════════════════
// GÉNÉRATION PDF (synchrone, aucune persistance)
// ═══════════════════════════════════════════════════════════════════

/**
 * POST /api/public/facturation/generer-pdf
 * Répond un PDF en flux ; les totaux (HT / TVA / TTC) sont recalculés par le
 * backend dans construire_facture_depuis_formulaire — jamais côté front.
 */


export async function genererPdfFacturePublique(
  body: GenererFacturePublicBody,
): Promise<{ blob: Blob; filename: string }> {
  const reponse: Response = await api(`${P}/generer-pdf`, {
    method: "POST",
    body,
    auth: false,
    rawResponse: true,
  });

  const disposition = reponse.headers.get("Content-Disposition") ?? "";
  const trouve = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);

  return {
    blob: await reponse.blob(),
    filename: trouve ? decodeURIComponent(trouve[1]) : "facture.pdf",
  };
}

/** Déclenche le téléchargement du PDF renvoyé . */
export async function telechargerPdfFacturePublique(
  body: GenererFacturePublicBody,
): Promise<string> {
  const { blob, filename } = await genererPdfFacturePublique(body);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Ne PAS révoquer immédiatement : mobile n'a pas encore commencé le transfert.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return filename;
}




// ═══════════════════════════════════════════════════════════════════
// STATS PUBLIQUES
// ═══════════════════════════════════════════════════════════════════

export async function getStatsPubliques(): Promise<StatsPubliquesReponse> {
  return api(`${P}/stats`, { auth: false, rawJson: true });
}