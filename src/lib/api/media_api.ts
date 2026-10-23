// lib/api/media_api.ts — client pour le router /api/entites (médias & données dynamiques)

import { api, buildUrl, getToken, ApiError } from '../api'

const BASE = '/api/entites'

// ── Types ────────────────────────────────────────────────────────────────

export type EntiteType = 'dac' | 'structure' | string

export type MediaType = 'photo' | 'document' | 'extrait' | string

export type TypeValeur = 'texte' | 'nombre' | 'date' | 'booleen' | 'liste' | string

export interface EntiteMediaDTO {
  id: string
  nom: string
  description?: string | null
  media_type: MediaType
  mime_type: string
  taille_octets: number
  tags: string[]
  meta?: Record<string, any>
  ordre: number
  created_at: string
  thumbnail_b64?: string | null
  /** Présent uniquement si la liste est demandée avec avec_contenu=true. */
  contenu_b64?: string | null
}

export interface UploadMediaResult {
  ok: boolean
  media_id: string
  nom: string
  media_type: MediaType
  taille_octets: number
  mime_type: string
}

export interface EntiteMediaMeta {
  nom?: string
  description?: string
  tags?: string[]
  meta?: Record<string, any>
  ordre?: number
  media_type?: MediaType
}

export interface EntiteDonneeDTO {
  id: string
  cle: string
  valeur?: string | null
  type_valeur: TypeValeur
  libelle?: string | null
  ordre: number
}

export interface EntiteDonneeCreate {
  cle: string
  valeur?: string | null
  type_valeur?: TypeValeur
  libelle?: string | null
  groupe?: string | null
  ordre?: number
}

export interface DonneesEntiteResponse {
  entite_type: string
  entite_id: string
  /** groupes[nom_groupe] = liste de champs ; groupe par défaut = "__default__". */
  groupes: Record<string, EntiteDonneeDTO[]>
  total_champs: number
}

export interface EntiteMediaComplet {
  id: string
  nom: string
  media_type: MediaType
  mime_type: string
  taille_octets: number
  tags: string[]
  ordre: number
  thumbnail_b64?: string | null
  created_at: string
}

export interface EntiteDonneeComplet {
  id: string
  cle: string
  libelle: string
  valeur?: string | null
  type_valeur: TypeValeur
}

export interface EntiteCompleteResponse {
  entite_type: string
  entite_id: string
  intitule: string
  nb_medias: number
  nb_champs: number
  photos: EntiteMediaComplet[]
  documents: EntiteMediaComplet[]
  donnees: Record<string, EntiteDonneeComplet[]>
}

export interface Blob_ {
  blob: Blob
  filename: string
}

// ── Helper interne : download binaire authentifié ──────────────────────────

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
  const filename = match ? match[1] : 'fichier'
  return { blob: await res.blob(), filename }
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
// MÉDIAS (photos, documents, extraits)
// ═══════════════════════════════════════════════════════════════════════

/** POST /{entite_type}/{entite_id}/medias/upload — upload photo ou document. */
export async function uploadMediaEntite(
  entiteType: EntiteType,
  entiteId: string,
  payload: {
    file: File
    media_type?: MediaType
    nom?: string
    description?: string
    tags?: string[]
    ordre?: number
    created_by?: string
  },
): Promise<UploadMediaResult> {
  const fd = new FormData()
  fd.append('file', payload.file)
  fd.append('media_type', payload.media_type ?? 'photo')
  fd.append('nom', payload.nom ?? '')
  fd.append('description', payload.description ?? '')
  fd.append('tags', (payload.tags ?? []).join(','))
  fd.append('ordre', String(payload.ordre ?? 0))
  fd.append('created_by', payload.created_by ?? '')

  return api(`${BASE}/${entiteType}/${entiteId}/medias/upload`, {
    method: 'POST',
    formData: fd,
    rawJson: true,
  })
}

/** GET /{entite_type}/{entite_id}/medias — liste des médias. */
export async function listMediasEntite(
  entiteType: EntiteType,
  entiteId: string,
  opts: { media_type?: MediaType; avec_contenu?: boolean } = {},
): Promise<EntiteMediaDTO[]> {
  return api(`${BASE}/${entiteType}/${entiteId}/medias`, {
    query: {
      media_type: opts.media_type,
      avec_contenu: opts.avec_contenu ?? false,
    },
    rawJson: true,
  })
}

/** GET /{entite_type}/{entite_id}/medias/{media_id}/download — contenu brut. */
export async function downloadMediaEntite(
  entiteType: EntiteType,
  entiteId: string,
  mediaId: string,
): Promise<Blob_> {
  return downloadBinaire(
    `${BASE}/${entiteType}/${entiteId}/medias/${mediaId}/download`,
  )
}

/** PUT /{entite_type}/{entite_id}/medias/{media_id} — MAJ métadonnées. */
export async function updateMediaEntite(
  entiteType: EntiteType,
  entiteId: string,
  mediaId: string,
  body: EntiteMediaMeta,
): Promise<{ ok: boolean; media_id: string }> {
  return api(`${BASE}/${entiteType}/${entiteId}/medias/${mediaId}`, {
    method: 'PUT',
    body,
    rawJson: true,
  })
}

/** DELETE /{entite_type}/{entite_id}/medias/{media_id} — désactive le média. */
export async function deleteMediaEntite(
  entiteType: EntiteType,
  entiteId: string,
  mediaId: string,
): Promise<{ ok: boolean }> {
  return api(`${BASE}/${entiteType}/${entiteId}/medias/${mediaId}`, {
    method: 'DELETE',
    rawJson: true,
  })
}

/** PUT /{entite_type}/{entite_id}/medias/reordonner — réordonne les médias. */
export async function reordonnerMediasEntite(
  entiteType: EntiteType,
  entiteId: string,
  ordre: { id: string; ordre: number }[],
): Promise<{ ok: boolean; nb_mis_a_jour: number }> {
  return api(`${BASE}/${entiteType}/${entiteId}/medias/reordonner`, {
    method: 'PUT',
    body: ordre,
    rawJson: true,
  })
}

// ═══════════════════════════════════════════════════════════════════════
// DONNÉES DYNAMIQUES (champs libres)
// ═══════════════════════════════════════════════════════════════════════

/** GET /{entite_type}/{entite_id}/donnees — champs dynamiques groupés. */
export async function getDonneesEntite(
  entiteType: EntiteType,
  entiteId: string,
  groupe?: string,
): Promise<DonneesEntiteResponse> {
  return api(`${BASE}/${entiteType}/${entiteId}/donnees`, {
    query: { groupe },
    rawJson: true,
  })
}

/** POST /{entite_type}/{entite_id}/donnees — ajoute ou met à jour un champ. */
export async function setDonneeEntite(
  entiteType: EntiteType,
  entiteId: string,
  donnee: EntiteDonneeCreate,
  createdBy = '',
): Promise<{ ok: boolean; cle: string }> {
  return api(`${BASE}/${entiteType}/${entiteId}/donnees`, {
    method: 'POST',
    body: {
      cle: donnee.cle,
      valeur: donnee.valeur ?? null,
      type_valeur: donnee.type_valeur ?? 'texte',
      libelle: donnee.libelle ?? null,
      groupe: donnee.groupe ?? null,
      ordre: donnee.ordre ?? 0,
    },
    query: { created_by: createdBy },
    rawJson: true,
  })
}

/** POST /{entite_type}/{entite_id}/donnees/bulk — sauvegarde en masse. */
export async function setDonneesBulk(
  entiteType: EntiteType,
  entiteId: string,
  donnees: EntiteDonneeCreate[],
  opts: { created_by?: string; remplacer_tout?: boolean } = {},
): Promise<{ ok: boolean; nb_champs: number }> {
  return api(`${BASE}/${entiteType}/${entiteId}/donnees/bulk`, {
    method: 'POST',
    body: {
      donnees: donnees.map((d) => ({
        cle: d.cle,
        valeur: d.valeur ?? null,
        type_valeur: d.type_valeur ?? 'texte',
        libelle: d.libelle ?? null,
        groupe: d.groupe ?? null,
        ordre: d.ordre ?? 0,
      })),
    },
    query: {
      created_by: opts.created_by ?? '',
      remplacer_tout: opts.remplacer_tout ?? false,
    },
    rawJson: true,
  })
}

/** DELETE /{entite_type}/{entite_id}/donnees/{cle} — supprime un champ. */
export async function deleteDonneeEntite(
  entiteType: EntiteType,
  entiteId: string,
  cle: string,
): Promise<{ ok: boolean; cle: string }> {
  return api(
    `${BASE}/${entiteType}/${entiteId}/donnees/${encodeURIComponent(cle)}`,
    { method: 'DELETE', rawJson: true },
  )
}

/** DELETE /{entite_type}/{entite_id}/donnees — supprime tous les champs. */
export async function deleteToutesDonneesEntite(
  entiteType: EntiteType,
  entiteId: string,
): Promise<{ ok: boolean }> {
  return api(`${BASE}/${entiteType}/${entiteId}/donnees`, {
    method: 'DELETE',
    rawJson: true,
  })
}

// ═══════════════════════════════════════════════════════════════════════
// VUE COMPLÈTE (infos + médias + données)
// ═══════════════════════════════════════════════════════════════════════

/** GET /{entite_type}/{entite_id}/complet — point d'entrée unique pour le front. */
export async function getEntiteComplete(
  entiteType: EntiteType,
  entiteId: string,
): Promise<EntiteCompleteResponse> {
  return api(`${BASE}/${entiteType}/${entiteId}/complet`, { rawJson: true })
}