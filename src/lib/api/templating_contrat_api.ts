
import { api, buildUrl, getToken, ApiError } from '@/lib/api'

const PREFIX = '/api/templating_contrat'

// ═══════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════

export type TemplateStatut = 'analysing' | 'ready' | 'error' | string

export type VariableGroupe =
  | 'employeur'
  | 'employe'
  | 'contrat'
  | 'remuneration'
  | 'periode_essai'
  | 'signature'
  | 'autre'
  | string

export type VariableType = 'text' | 'number' | 'date' | 'select' | string

export interface TemplateVariable {
  id_variable: string
  placeholder: string
  label: string
  description_front?: string
  groupe?: VariableGroupe
  source_mapping: string
  type?: VariableType
  valeur_exemple?: string
  obligatoire?: boolean
  valeur_defaut?: string
  format_date?: string | null
  options?: string[]
  hint_rh?: string
  sensible?: boolean
  ordre_affichage?: number
}

export interface TemplateConfig {
  id: string
  entreprise_id?: string
  nom: string
  type_contrat_code: string
  statut: TemplateStatut
  texte_original?: string
  texte_avec_placeholders?: string
  champs_variables?: TemplateVariable[]
  nb_variables_detectees?: number
  nb_variables_mappees?: number
  fichier_nom_original?: string
  docx_taille_octets?: number
  version_analyse?: number
  erreur_analyse?: string | null
  created_by?: string
  created_at?: string | null
  updated_at?: string | null
  [key: string]: any
}

export interface ContratGenere {
  id: string
  entreprise_id?: string
  employe_id: string
  template_id: string
  type_contrat_code: string
  donnees_employe?: Record<string, any>
  donnees_personnalisees?: Record<string, any>
  hash_contenu?: string
  statut?: string
  date_generation?: string
  a_pdf?: boolean
  a_docx?: boolean
  [key: string]: any
}

export interface MetaCategorie {
  code: string
  libelle: string
}

/** Variable enrichie renvoyée par la prévisualisation (résolution DB + overrides). */
export interface VariablePreview {
  id_variable: string
  placeholder: string
  label: string
  description_front: string
  groupe: VariableGroupe
  hint_rh: string
  ordre_affichage: number
  source_mapping: string
  est_manuel: boolean
  type: VariableType
  obligatoire: boolean
  format_date?: string | null
  options: string[]
  sensible: boolean
  valeur_db: string
  valeur_exemple: string
  valeur_defaut: string
  valeur_override?: string | null
  valeur_finale: string
  est_vide: boolean
  peut_overrider: boolean
  a_valeur_auto: boolean
}

export interface VariablePosition {
  placeholder: string
  variable_id: string
  paragraph_index: number
  run_index: number
  start: number
  end: number
}

export interface TemplateDocument {
  type: string
  nom: string
  taille?: number
  url_download: string
}

export interface GenererContratOptions {
  overrides?: Record<string, string>
  generer_pdf?: boolean
  sauvegarder?: boolean
}

export interface Blob_ {
  blob: Blob
  filename: string
}

// ═══════════════════════════════════════════════════════════════════════
// TEMPLATES — CRUD (routes Celery → polling auto)
// ═══════════════════════════════════════════════════════════════════════

/** GET / — liste les templates de l'entreprise (tâche Celery). */
export async function templatesList(
  opts: {
    type_contrat_code?: string
    statut?: string
  } = {},
): Promise<TemplateConfig[]> {
  return api(`${PREFIX}/`, {
    query: {
      type_contrat_code: opts.type_contrat_code,
      statut: opts.statut,
    },
  })
}

/** POST /upload — upload d'un DOCX modèle + analyse LLM (tâche Celery). */
export async function templateUpload(payload: {
  fichier: File
  nom: string
  type_contrat_code?: string
  created_by?: string
}): Promise<TemplateConfig> {
  const fd = new FormData()
  fd.append('fichier', payload.fichier)
  fd.append('nom', payload.nom)
  fd.append('type_contrat_code', payload.type_contrat_code ?? 'CDI')
  fd.append('created_by', payload.created_by ?? '')
  return api(`${PREFIX}/upload`, { method: 'POST', formData: fd })
}

/** GET /{template_id} — détail synchrone (renvoie directement le template). */
export async function templateGet(templateId: string): Promise<TemplateConfig> {
  return api(`${PREFIX}/${templateId}`, { rawJson: true })
}

/** POST /{template_id}/reanalyser — relance l'analyse LLM (tâche Celery). */
export async function templateReanalyser(
  templateId: string,
): Promise<TemplateConfig> {
  return api(`${PREFIX}/${templateId}/reanalyser`, { method: 'POST' })
}

/** PUT /{template_id}/texte — met à jour le texte annoté (tâche Celery). */
export async function templateUpdateTexte(
  templateId: string,
  nouveauTexte: string,
): Promise<TemplateConfig> {
  return api(`${PREFIX}/${templateId}/texte`, {
    method: 'PUT',
    body: { nouveau_texte: nouveauTexte },
  })
}

/** PATCH /{template_id}/variables/{id_variable} — édite une variable (tâche Celery). */
export async function templateUpdateVariable(
  templateId: string,
  idVariable: string,
  updates: Partial<TemplateVariable>,
): Promise<TemplateConfig> {
  return api(`${PREFIX}/${templateId}/variables/${idVariable}`, {
    method: 'PATCH',
    body: updates,
  })
}

/** DELETE /{template_id} — suppression synchrone (204). */
export async function templateDelete(templateId: string): Promise<void> {
  await api(`${PREFIX}/${templateId}`, { method: 'DELETE', rawJson: true })
}

// ═══════════════════════════════════════════════════════════════════════
// PRÉVISUALISATION & GÉNÉRATION
// ═══════════════════════════════════════════════════════════════════════

/**
 * Prévisualise les variables résolues pour un employé.
 * GET (sans overrides) ou POST (avec overrides) — même tâche Celery côté backend.
 */
export async function templatePrevisualiser(
  templateId: string,
  employeId: string,
  overrides?: Record<string, string>,
): Promise<VariablePreview[]> {
  if (overrides && Object.keys(overrides).length > 0) {
    return api(`${PREFIX}/${templateId}/previsualiser/${employeId}`, {
      method: 'POST',
      body: { overrides },
    })
  }
  return api(`${PREFIX}/${templateId}/previsualiser/${employeId}`)
}

/**
 * Variante query-param : GET /{template_id}/previsualiser?employe_id=...
 * (utile si le front travaille avec employe_id en query).
 */
export async function templatePrevisualiserQuery(
  templateId: string,
  employeId: string,
  overrides?: Record<string, string>,
): Promise<VariablePreview[]> {
  if (overrides && Object.keys(overrides).length > 0) {
    return api(`${PREFIX}/${templateId}/previsualiser`, {
      method: 'POST',
      query: { employe_id: employeId },
      body: { overrides },
    })
  }
  return api(`${PREFIX}/${templateId}/previsualiser`, {
    query: { employe_id: employeId },
  })
}

/** POST /{template_id}/generer/{employe_id} — génère & sauvegarde le contrat (tâche Celery). */
export async function templateGenererContrat(
  templateId: string,
  employeId: string,
  opts: GenererContratOptions = {},
): Promise<ContratGenere> {
  return api(`${PREFIX}/${templateId}/generer/${employeId}`, {
    method: 'POST',
    body: {
      overrides: opts.overrides ?? {},
      generer_pdf: opts.generer_pdf ?? true,
      sauvegarder: opts.sauvegarder ?? true,
    },
  })
}

/** POST /{template_id}/generer?employe_id=... — variante query-param (tâche Celery). */
export async function templateGenererContratQuery(
  templateId: string,
  employeId: string,
  opts: GenererContratOptions = {},
): Promise<ContratGenere> {
  return api(`${PREFIX}/${templateId}/generer`, {
    method: 'POST',
    query: { employe_id: employeId },
    body: {
      overrides: opts.overrides ?? {},
      generer_pdf: opts.generer_pdf ?? true,
      sauvegarder: opts.sauvegarder ?? true,
    },
  })
}

// ═══════════════════════════════════════════════════════════════════════
// DOWNLOADS (binaire — contournent api(), utilisent buildUrl + fetch)
// ═══════════════════════════════════════════════════════════════════════

/** Helper interne : télécharge un binaire authentifié et renvoie { blob, filename }. */
async function downloadBinaire(path: string): Promise<Blob_> {
  const t = getToken()
  const headers: Record<string, string> = {}
  if (t) headers['Authorization'] = `Bearer ${t}`

  const res = await fetch(buildUrl(path), {
    headers,
    credentials: 'include',
  })

  if (!res.ok) {
    let data: any = null
    try {
      data = await res.json()
    } catch {}
    throw new ApiError(
      data?.detail || data?.message || `Erreur ${res.status}`,
      res.status,
      data,
    )
  }

  const cd = res.headers.get('content-disposition') || ''
  const match = cd.match(/filename="?([^"]+)"?/i)
  const filename = match ? match[1] : 'document'

  return { blob: await res.blob(), filename }
}

/** GET /contrats/{contrat_id}/download/docx */
export async function contratDownloadDocx(contratId: string): Promise<Blob_> {
  return downloadBinaire(`${PREFIX}/contrats/${contratId}/download/docx`)
}

/** GET /contrats/{contrat_id}/download/pdf */
export async function contratDownloadPdf(contratId: string): Promise<Blob_> {
  return downloadBinaire(`${PREFIX}/contrats/${contratId}/download/pdf`)
}

/** GET /{template_id}/download/docx-modele — DOCX annoté (avec placeholders). */
export async function templateDownloadModele(
  templateId: string,
): Promise<Blob_> {
  return downloadBinaire(`${PREFIX}/${templateId}/download/docx-modele`)
}

/** GET /{template_id}/download/original — DOCX original tel qu'uploadé. */
export async function templateDownloadOriginal(
  templateId: string,
): Promise<Blob_> {
  return downloadBinaire(`${PREFIX}/${templateId}/download/original`)
}

/**
 * POST /{template_id}/apercu-visuel?employe_id=... — DOCX rempli (aperçu, non stocké).
 * Renvoie le binaire directement.
 */
export async function templateApercuVisuel(
  templateId: string,
  employeId: string,
  overrides: Record<string, string> = {},
): Promise<Blob_> {
  const t = getToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (t) headers['Authorization'] = `Bearer ${t}`

  const res = await fetch(
    buildUrl(`${PREFIX}/${templateId}/apercu-visuel`, {
      employe_id: employeId,
    }),
    {
      method: 'POST',
      headers,
      credentials: 'include',
      body: JSON.stringify({ overrides }),
    },
  )

  if (!res.ok) {
    let data: any = null
    try {
      data = await res.json()
    } catch {}
    throw new ApiError(
      data?.detail || data?.message || `Erreur ${res.status}`,
      res.status,
      data,
    )
  }

  return { blob: await res.blob(), filename: 'apercu.docx' }
}

/** Déclenche un téléchargement navigateur à partir d'un { blob, filename }. */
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

// ═══════════════════════════════════════════════════════════════════════
// CONTRATS GÉNÉRÉS
// ═══════════════════════════════════════════════════════════════════════

/** GET /employes/{employe_id}/contrats — liste (tâche Celery). */
export async function contratsEmploye(
  employeId: string,
): Promise<ContratGenere[]> {
  return api(`${PREFIX}/employes/${employeId}/contrats`)
}

/** GET /employes/{employe_id}/contrats-sync — liste synchrone. */
export async function contratsEmployeSync(
  employeId: string,
): Promise<ContratGenere[]> {
  return api(`${PREFIX}/employes/${employeId}/contrats-sync`, {
    rawJson: true,
  })
}

/** GET /contrats/{contrat_id} — détail synchrone. */
export async function contratGet(contratId: string): Promise<ContratGenere> {
  return api(`${PREFIX}/contrats/${contratId}`, { rawJson: true })
}

/** POST /contrats/{contrat_id}/attacher/{employe_id} — rattache un contrat (tâche Celery). */
export async function contratAttacher(
  contratId: string,
  employeId: string,
): Promise<ContratGenere> {
  return api(`${PREFIX}/contrats/${contratId}/attacher/${employeId}`, {
    method: 'POST',
  })
}

/** DELETE /contrats/{contrat_id} — suppression synchrone (204). */
export async function contratDelete(contratId: string): Promise<void> {
  await api(`${PREFIX}/contrats/${contratId}`, {
    method: 'DELETE',
    rawJson: true,
  })
}

// ═══════════════════════════════════════════════════════════════════════
// ROUTES COMPLÉMENTAIRES (synchrones)
// ═══════════════════════════════════════════════════════════════════════

/** GET /meta/categories — types de contrat de l'entreprise. */
export async function metaCategories(): Promise<{
  categories: MetaCategorie[]
}> {
  return api(`${PREFIX}/meta/categories`, { rawJson: true })
}

/** GET /{template_id}/historique — historique (placeholder backend). */
export async function templateHistorique(
  templateId: string,
  limit = 100,
): Promise<{ historique: any[]; total: number }> {
  return api(`${PREFIX}/${templateId}/historique`, {
    query: { limit },
    rawJson: true,
  })
}

/** GET /{template_id}/documents — liste des documents attachés. */
export async function templateDocuments(
  templateId: string,
): Promise<{ documents: TemplateDocument[] }> {
  return api(`${PREFIX}/${templateId}/documents`, { rawJson: true })
}

/** GET /{template_id}/variables-positions — positions des placeholders dans le DOCX. */
export async function templateVariablesPositions(
  templateId: string,
): Promise<{ variables_positions: VariablePosition[] }> {
  return api(`${PREFIX}/${templateId}/variables-positions`, { rawJson: true })
}
