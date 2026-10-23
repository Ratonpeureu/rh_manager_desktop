// lib/signatures.ts
// API client — Signatures & Tampons
// Backend prefix : /api/signatures
//
// Aligné sur lib/api.ts. Toutes les routes de ce module sont SYNCHRONES
// (elles renvoient directement le JSON, pas de { task_id }), donc on passe
// systématiquement rawJson: true pour éviter que api() ne tente un polling.

import { api } from '../api'

const PREFIX = '/api/signatures'

// ═══════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════

export type TypeImage = 'signature' | 'tampon'

export type CouleurTampon = 'auto' | 'bleu' | 'rouge' | 'noir'

/** Réponse de POST /traiter-image (traitement sans sauvegarde). */
export interface TraiterImageResult {
  image_traitee_b64: string
  apercu_b64: string
  type_detecte: string
  taille_px: [number, number]
  taille_ko: number
  format: string
}

/** Réponse de /scanner/save et /upload (élément sauvegardé en base). */
export interface ScanResponse {
  id: string
  type_image: TypeImage | string
  type_detecte: string
  largeur_px: number
  hauteur_px: number
  taille_ko: number
  format: string
  apercu_b64?: string | null
  employe_id?: string | null
  notes?: string | null
}

export interface TraiterImageOptions {
  seuil_blanc?: number
  contraste?: number
  tolerance_fond?: number
  [key: string]: any
}

// ═══════════════════════════════════════════════════════════════════════
// ROUTES
// ═══════════════════════════════════════════════════════════════════════

/**
 * POST /traiter-image — traite une image brute (scan/photo) et renvoie
 * le PNG nettoyé à fond transparent. AUCUNE sauvegarde en base.
 */
export async function traiterImage(payload: {
  image_b64: string
  type_image: TypeImage
  couleur_tampon?: CouleurTampon
  options?: TraiterImageOptions
}): Promise<TraiterImageResult> {
  return api(`${PREFIX}/traiter-image`, {
    method: 'POST',
    body: {
      image_b64: payload.image_b64,
      type_image: payload.type_image,
      couleur_tampon: payload.couleur_tampon ?? 'auto',
      options: payload.options ?? null,
    },
    rawJson: true,
  })
}

/**
 * POST /scanner/save — traite l'image ET la sauvegarde (ScannedElement).
 * Renvoie l'élément créé (201).
 */
export async function scanAndSave(payload: {
  image_b64: string
  type_image: TypeImage
  couleur_tampon?: CouleurTampon
  options?: TraiterImageOptions
  employe_id?: string | null
  notes?: string | null
}): Promise<ScanResponse> {
  return api(`${PREFIX}/scanner/save`, {
    method: 'POST',
    body: {
      image_b64: payload.image_b64,
      type_image: payload.type_image,
      couleur_tampon: payload.couleur_tampon ?? 'auto',
      options: payload.options ?? null,
      employe_id: payload.employe_id ?? null,
      notes: payload.notes ?? null,
    },
    rawJson: true,
  })
}

/**
 * POST /upload — envoie un fichier image (PNG/JPG…), le backend le convertit,
 * le traite et le sauvegarde. Renvoie l'élément créé (201).
 * Le fichier doit être une image et faire moins de 10 Mo.
 */
export async function uploadEtTraiter(payload: {
  fichier: File
  type_image: TypeImage
  couleur_tampon?: CouleurTampon
  employe_id?: string | null
  notes?: string | null
}): Promise<ScanResponse> {
  const fd = new FormData()
  fd.append('fichier', payload.fichier)
  fd.append('type_image', payload.type_image)
  fd.append('couleur_tampon', payload.couleur_tampon ?? 'auto')
  if (payload.employe_id) fd.append('employe_id', payload.employe_id)
  if (payload.notes) fd.append('notes', payload.notes)

  return api(`${PREFIX}/upload`, {
    method: 'POST',
    formData: fd,
    rawJson: true,
  })
}

// ═══════════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════════

/** Convertit un File image en base64 pur (sans le préfixe data:...;base64,). */
export function fileToBase64Pur(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => {
      const result = String(r.result || '')
      const clean = result.includes(',') ? result.split(',')[1] : result
      resolve(clean)
    }
    r.onerror = () => reject(r.error || new Error('Erreur lecture fichier'))
    r.readAsDataURL(file)
  })
}

/** Construit une source d'image (<img src>) à partir d'un PNG base64 traité. */
export function b64ToPngSrc(b64: string): string {
  const clean = b64.startsWith('data:') ? b64 : `data:image/png;base64,${b64}`
  return clean
}

/** Construit une source d'aperçu JPEG à partir d'un base64 d'aperçu. */
export function b64ToJpegSrc(b64: string): string {
  const clean = b64.startsWith('data:') ? b64 : `data:image/jpeg;base64,${b64}`
  return clean
}
