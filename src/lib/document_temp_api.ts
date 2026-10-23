import { api, buildUrl, getToken, ApiError } from '@/lib/api'

const PREFIX = '/api/documents-generes'
export const CATEGORIE_BULLETIN = 'BULLETIN_PAIE'
export function toArray<T = any>(v: any): T[] {
  if (Array.isArray(v)) return v as T[]
  if (v == null) return []
  if (typeof v === 'object') {
    for (const k of ['result', 'variables', 'items', 'results', 'data', 'documents', 'categories']) {
      if (Array.isArray(v[k])) return v[k] as T[]
    }
  }
  return []
}

// ═════════════════════════ TYPES ═════════════════════════
export type TypeChamp = 'text' | 'date' | 'number' | 'select'
export type FormatFichier = 'docx' | 'xlsx'
export type StyleBlanc = 'underscore' | 'pointilles' | 'tirets' | 'personnalise'
export type NamespaceObjet = 'bulletin' | 'demande_rh' | 'sanction' | 'conge'

/** Champ d'un modèle (renvoyé  dans `variables`). */
export interface VariableModele {
  key: string                 // "V001" — identifiant technique, jamais affiché
  placeholder: string         // "{{V001}}" — jamais affiché
  label: string
  source: string              // "manuel" ou clé du catalogue (ex: "employe.nom")
  concept: string
  type: TypeChamp
  options: string[]
  groupe: string
  obligatoire: boolean
  sensible: boolean
  format: string | null
  valeur_defaut: string
  ordre: number
  exemple: string
}

export interface Modele {
  id: string
  nom: string
  categorie_document: string
  description?: string | null
  statut: 'analysing' | 'ready' | 'error' | 'archive' | string
  erreur_analyse?: string | null
  nb_variables_detectees: number
  nb_variables_mappees: number
  version_analyse: number
  fichier_nom_original?: string | null
  format_fichier?: FormatFichier
  objets_lies?: NamespaceObjet[]
  created_at?: string | null
  updated_at?: string | null
  created_by?: string | null
  texte_avec_placeholders?: string | null   // seulement via documentTemplateGet
  variables?: VariableModele[]              // seulement via documentTemplateGet
}

export interface SourceCatalogue { key: string; label: string; type: TypeChamp }

export interface Limites {
  taille_max_mo: number
  formats: string[]
  blancs: { id: StyleBlanc; exemple: string }[]
  blanc_defaut: StyleBlanc
  blanc_longueur_max: number
}

export interface Suggestion {
  id: string; valeur: string; nb_utilisations: number; specifique_employe: boolean; concept: string
}

export interface ChampFormulaire {
  key: string
  label: string
  groupe: string
  type: TypeChamp
  options: string[]
  source: string
  concept: string
  obligatoire: boolean
  sensible: boolean
  exemple: string
  format: string | null
  valeur_auto: string
  valeur_override: string | null
  valeur_finale: string
  suggestions: Suggestion[]
  manquant: boolean
}

export interface Formulaire {
  template_id: string
  employe_id: string
  nb_champs: number
  nb_manquants: number
  champs: ChampFormulaire[]
}

export interface ReglageBlanc {
  blanc_style?: StyleBlanc
  blanc_longueur?: number
  blanc_personnalise?: string
}



export interface GenererOptions extends ReglageBlanc {
  overrides?: Record<string, string>
  portees?: Record<string, 'employe' | 'entreprise'>
  externes?: Partial<Record<NamespaceObjet, string>>
  nom_document?: string | null
  generer_pdf?: boolean
  sauvegarder?: boolean
  autoriser_blancs?: boolean
  // ── Apposition de signatures à la génération ──
  apposer_signatures?: boolean
  /** rôle → ids de ScannedElement, ex. { directeur: ["<scan_id>"], employe: [...] } */
  signatures?: Record<string, string[]>
  signatures_obligatoires?: boolean
  reglages_signature?: Record<string, number> | null
  roles_signature?: Record<string, string> | null
}


export interface ResultatGeneration {
  document_id: string | null
  doc_rh_id: string | null
  nom_fichier: string | null
  format: FormatFichier
  template_id: string
  employe_id: string
  categorie_document: string
  pdf_disponible: boolean
  nb_champs_vides: number
  fichier_b64: string
  pdf_b64: string | null
  signatures: RapportSignatures | null
}

export type ResultatLot = {
  employe_id: string
  document_id?: string
  doc_rh_id?: string
  nb_champs_vides?: number
  erreur?: string
}[]

export interface ObjetLie { id: string; libelle: string }

export interface MemoireItem {
  id: string; concept: string; label: string; valeur: string
  nb_utilisations: number; employe_id: string | null; derniere_utilisation: string
}

export interface DocumentGenere {
  id: string
  employe_id: string
  template_id: string
  categorie_document: string
  nom_document?: string | null
  statut: 'genere' | 'signe' | 'archive' | string
  hash_contenu?: string | null
  date_generation?: string | null
  date_signature_employe?: string | null
  date_signature_rh?: string | null
  a_pdf?: boolean
  a_docx?: boolean
  has_pdf?: boolean
  has_docx?: boolean
  employe_nom?: string
  donnees_source?: Record<string, any> | null
  donnees_personnalisees?: Record<string, any> | null
}

export interface PageDocuments {
  total: number; page: number; per_page: number; pages: number; documents: DocumentGenere[]
}

export interface Blob_ { blob: Blob; filename: string }

export const MIME_FORMAT: Record<string, string> = {
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pdf: 'application/pdf',
}

// ═════════════════════════ MODÈLES ═════════════════════════
/** Les modèles archivés (= supprimés côté RH) sont masqués. */
export async function documentTemplatesList(
  opts: { categorie_document?: string; statut?: string } = {},
): Promise<Modele[]> {
  const data = await api(`${PREFIX}/templates`, {
    query: { categorie_document: opts.categorie_document, statut: opts.statut },
    rawJson: true,
  })
  return toArray<Modele>(data).filter((m) => m.statut !== 'archive')
}

export async function documentCategories(): Promise<string[]> {
  return toArray<string>(await api(`${PREFIX}/templates/categories`, { rawJson: true }))
}

export async function documentLimites(): Promise<Limites> {
  return api(`${PREFIX}/limites`, { rawJson: true })
}

/** Upload + analyse (tâche Celery : api() attend la fin). Renvoie le modèle. */
export async function documentTemplateUpload(payload: {
  fichier: File
  nom: string
  categorie_document: string
  objets_lies?: NamespaceObjet[]
  created_by?: string
}): Promise<Modele> {
  const fd = new FormData()
  fd.append('fichier', payload.fichier)
  fd.append('nom', payload.nom)
  fd.append('categorie_document', payload.categorie_document)
  fd.append('objets_lies', (payload.objets_lies ?? []).join(','))
  fd.append('created_by', payload.created_by ?? '')
  const res: any = await api(`${PREFIX}/templates/upload`, { method: 'POST', formData: fd })
  // le worker renvoie {error} si le document est refusé avant l'analyse (vide, trop de blocs…)
  if (res && typeof res === 'object' && 'error' in res && !('id' in res)) {
    throw new Error(String(res.error))
  }
  return res
}

export async function documentTemplateGet(templateId: string): Promise<Modele> {
  return api(`${PREFIX}/templates/${templateId}`, { rawJson: true })
}

export async function documentTemplateReanalyser(templateId: string): Promise<Modele> {
  const res: any = await api(`${PREFIX}/templates/${templateId}/reanalyser`, { method: 'POST' })
  if (res && typeof res === 'object' && 'error' in res && !('id' in res)) {
    throw new Error(String(res.error))
  }
  return res
}

export async function documentTemplateDelete(templateId: string): Promise<void> {
  await api(`${PREFIX}/templates/${templateId}`, { method: 'DELETE', rawJson: true })
}

// ═════════════════════════ CHAMPS D'UN MODÈLE ═════════════════════════
export async function documentSources(objets: NamespaceObjet[] = []): Promise<SourceCatalogue[]> {
  return toArray<SourceCatalogue>(
    await api(`${PREFIX}/sources`, { query: { objets: objets.join(',') }, rawJson: true }),
  )
}

export async function documentVariableAjouter(templateId: string, payload: {
  fragment: string; label: string; source?: string; concept?: string; type?: TypeChamp; obligatoire?: boolean
}): Promise<Modele> {
  return api(`${PREFIX}/templates/${templateId}/variables`, {
    method: 'POST', rawJson: true,
    body: {
      fragment: payload.fragment, label: payload.label, source: payload.source ?? 'manuel',
      concept: payload.concept ?? null, type: payload.type ?? 'text',
      obligatoire: payload.obligatoire ?? true,
    },
  })
}

export async function documentVariableModifier(
  templateId: string, key: string, patch: Partial<Omit<VariableModele, 'key' | 'placeholder' | 'exemple'>>,
): Promise<Modele> {
  return api(`${PREFIX}/templates/${templateId}/variables/${key}`, {
    method: 'PATCH', rawJson: true, body: patch,
  })
}

/** Retire le champ et remet le texte d'origine dans le modèle. */
export async function documentVariableSupprimer(templateId: string, key: string): Promise<Modele> {
  return api(`${PREFIX}/templates/${templateId}/variables/${key}`, { method: 'DELETE', rawJson: true })
}

// ═════════════════════════ FORMULAIRE & GÉNÉRATION ═════════════════════════
export async function documentObjetsLister(ns: NamespaceObjet, employeId: string): Promise<ObjetLie[]> {
  return toArray<ObjetLie>(await api(`${PREFIX}/objets/${ns}/${employeId}`, { rawJson: true }))
}

/** Remplace l'ancienne prévisualisation : valeurs auto + saisies + suggestions + champs manquants. */
export async function documentFormulaire(
  templateId: string, employeId: string,
  opts: { externes?: Partial<Record<NamespaceObjet, string>>; overrides?: Record<string, string> } = {},
): Promise<Formulaire> {
  return api(`${PREFIX}/templates/${templateId}/formulaire/${employeId}`, {
    method: 'POST', rawJson: true,
    body: { externes: opts.externes ?? {}, overrides: opts.overrides ?? {} },
  })
}

/** Synchrone : le fichier revient en base64 dans la réponse. */

export async function documentGenerer(
  templateId: string, employeId: string, opts: GenererOptions = {},
): Promise<ResultatGeneration> {
  return api(`${PREFIX}/templates/${templateId}/generer/${employeId}`, {
    method: 'POST', rawJson: true,
    body: {
      overrides: opts.overrides ?? {},
      portees: opts.portees ?? {},
      externes: opts.externes ?? {},
      nom_document: opts.nom_document ?? null,
      generer_pdf: opts.generer_pdf ?? true,
      sauvegarder: opts.sauvegarder ?? true,
      autoriser_blancs: opts.autoriser_blancs ?? false,
      blanc_style: opts.blanc_style ?? null,
      blanc_longueur: opts.blanc_longueur ?? null,
      blanc_personnalise: opts.blanc_personnalise ?? null,
      apposer_signatures: opts.apposer_signatures ?? false,
      signatures: opts.signatures ?? {},
      signatures_obligatoires: opts.signatures_obligatoires ?? false,
      reglages_signature: opts.reglages_signature ?? null,
      roles_signature: opts.roles_signature ?? null,
    },
  })
}
/** Tâche Celery (api() attend la fin). Réservé aux modèles sans objets liés. */
export async function documentGenererBatch(
  templateId: string, employeIds: string[],
  opts: { overrides?: Record<string, string> } & ReglageBlanc = {},
): Promise<ResultatLot> {
  const res: any = await api(`${PREFIX}/templates/${templateId}/generer-batch`, {
    method: 'POST',
    body: {
      employe_ids: employeIds, overrides: opts.overrides ?? {},
      blanc_style: opts.blanc_style ?? null,
      blanc_longueur: opts.blanc_longueur ?? null,
      blanc_personnalise: opts.blanc_personnalise ?? null,
    },
  })
  if (Array.isArray(res)) return res
  if (res && typeof res === 'object' && 'error' in res) throw new Error(String(res.error))
  return toArray(res)
}

// ═════════════════════════ MÉMOIRE ═════════════════════════
export async function documentMemoireLister(concept?: string): Promise<MemoireItem[]> {
  return toArray<MemoireItem>(await api(`${PREFIX}/memoire`, { query: { concept }, rawJson: true }))
}
export async function documentMemoireSupprimer(id: string): Promise<void> {
  await api(`${PREFIX}/memoire/${id}`, { method: 'DELETE', rawJson: true })
}

// ═════════════════════════ DOCUMENTS GÉNÉRÉS ═════════════════════════
export async function documentsEmploye(
  employeId: string, opts: { categorie_document?: string; statut?: string } = {},
): Promise<DocumentGenere[]> {
  return toArray<DocumentGenere>(await api(`${PREFIX}/employes/${employeId}`, {
    query: { categorie_document: opts.categorie_document, statut: opts.statut }, rawJson: true,
  }))
}

export async function documentsListerTous(opts: {
  categorie_document?: string; statut?: string; employe_nom?: string
  date_depuis?: string; page?: number; per_page?: number
} = {}): Promise<PageDocuments> {
  return api(`${PREFIX}/`, { query: { ...opts }, rawJson: true })
}

export async function documentGet(documentId: string): Promise<DocumentGenere> {
  return api(`${PREFIX}/${documentId}`, { rawJson: true })
}

export async function documentSigner(documentId: string, payload: {
  type_signature: 'employe' | 'rh'; signature_b64: string; date_signature?: string
}): Promise<{ document_id: string; statut: string }> {
  return api(`${PREFIX}/${documentId}/signer`, {
    method: 'POST', rawJson: true,
    body: {
      type_signature: payload.type_signature,
      signature_b64: payload.signature_b64,
      date_signature: payload.date_signature ?? null,
    },
  })
}

export async function documentVerifierIntegrite(documentId: string): Promise<{
  document_id: string; is_valid: boolean; hash_stored: string | null; hash_calculated: string | null
}> {
  return api(`${PREFIX}/${documentId}/verify-integrity`, { rawJson: true })
}

export async function documentDelete(documentId: string): Promise<void> {
  await api(`${PREFIX}/${documentId}`, { method: 'DELETE', rawJson: true })
}

// ═════════════════════════ TÉLÉCHARGEMENTS (fetch) ═════════════════════════
async function downloadBinaire(
  path: string, query?: Record<string, any>, fallbackFilename = 'document',
): Promise<Blob_> {
  const t = getToken()
  const headers: Record<string, string> = {}
  if (t) headers['Authorization'] = `Bearer ${t}`

  const res = await fetch(buildUrl(path, query), { headers, credentials: 'include' })
  if (!res.ok) {
    let data: any = null
    try { data = await res.json() } catch {}
    throw new ApiError(data?.detail || data?.message || `Erreur ${res.status}`, res.status, data)
  }
  const cd = res.headers.get('content-disposition') || ''
  const star = cd.match(/filename\*=UTF-8''([^;]+)/i)
  const plain = cd.match(/filename="?([^";]+)"?/i)
  const filename = star ? decodeURIComponent(star[1]) : plain ? plain[1] : fallbackFilename
  return { blob: await res.blob(), filename }
}

export const documentDownloadDocx = (id: string) => downloadBinaire(`${PREFIX}/${id}/download/docx`, undefined, `document_${id}`)
export const documentDownloadPdf = (id: string) => downloadBinaire(`${PREFIX}/${id}/download/pdf`, undefined, `document_${id}.pdf`)
export const documentView = (id: string) => downloadBinaire(`${PREFIX}/${id}/view`, undefined, `document_${id}.pdf`)

/** Modèle technique (contient les repères internes) — à réserver à un menu « avancé ». */
export const documentTemplateDownloadModele = (id: string) =>
  downloadBinaire(`${PREFIX}/templates/${id}/download/docx-modele`)

/** Version imprimable à remplir à la main. */
export const documentTemplateDownloadVierge = (
  id: string, blanc: ReglageBlanc & { style_blanc?: StyleBlanc } = {},
) => downloadBinaire(`${PREFIX}/templates/${id}/download/docx-vierge`, {
  style_blanc: blanc.blanc_style ?? blanc.style_blanc ?? 'pointilles',
  longueur: blanc.blanc_longueur,
  personnalise: blanc.blanc_personnalise,
})

/** Fichier reçu en base64 (réponse de documentGenerer) → Blob_ prêt à enregistrer / afficher. */
export function b64VersBlob(b64: string, format: string, filename: string): Blob_ {
  const bin = atob(b64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return { blob: new Blob([bytes], { type: MIME_FORMAT[format] ?? 'application/octet-stream' }), filename }
}

export function saveBlob(payload: Blob_) {
  const url = URL.createObjectURL(payload.blob)
  const a = document.createElement('a')
  a.href = url
  a.download = payload.filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}






// ── Signatures apposées par l'IA ──
export type SignaturesParRole = Record<string, string[]>   // rôle → ids de ScannedElement

export interface PositionPlacee {
  scan_id: string
  page: number
  x_pct: number
  y_pct: number
  largeur_pct: number
  hauteur_pct: number
  rotation: number
  opacite: number
  ordre_z: number
}

export interface ZonePlacee {
  role: string
  page: number
  ancre_id: string | null
  ancre_texte: string
  mode: 'dessous' | 'sur_ligne' | 'droite' | null
  echelle: number
  qualite: 'ideale' | 'reduite' | 'tres_reduite'
  confiance: number
  source: 'llm' | 'regles' | 'vision'
  raison: string
}

export interface RapportSignatures {
  mode: 'llm' | 'vision' | 'regles' | 'aucun'
  positions: PositionPlacee[]
  zones: ZonePlacee[]
  non_placees: { role: string; raison: string }[]
  avertissements: string[]
  pages_analysees: number[]
}
