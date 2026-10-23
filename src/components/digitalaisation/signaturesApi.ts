import * as appo from '@/lib/api/apposition_api' // ← seule ligne à adapter (chemin de votre apposition_api.ts)
import type { PositionPlacee, RapportSignatures, SignaturesParRole } from '@/lib/document_temp_api'

export type ScannedElementDTO = appo.ScannedElementDTO
export type RenduPages = appo.RenduPagesResult

/** Les tâches Celery renvoient {error} en cas d'échec : on le transforme en exception. */
function verifier<T>(res: unknown): T {
  if (res && typeof res === 'object' && !Array.isArray(res) && 'error' in (res as object)) {
    throw new Error(String((res as { error: unknown }).error))
  }
  return res as T
}

export async function elementsDuSignataire(signataireId: string): Promise<ScannedElementDTO[]> {
  return verifier(await appo.appositionListerElements(signataireId))
}

export async function pagesDuDocument(documentId: string, dpi = 110): Promise<RenduPages> {
  return verifier(await appo.appositionRendrePages('document', documentId, dpi))
}

export async function apposerSurDocument(documentId: string, positions: PositionPlacee[]) {
  return verifier<appo.ApposerResult>(
    await appo.appositionApposer('document', documentId, { positions, sauvegarder: true }),
  )
}

export async function suggererSignatures(documentId: string, signatures: SignaturesParRole): Promise<RapportSignatures> {
  return verifier<RapportSignatures>(
    await appo.appositionSuggerer<RapportSignatures>('document', documentId, { signatures }),
  )
}

/** Proportions du backend (mêmes valeurs que la détection automatique). */
export async function proportionsParDefaut(): Promise<{ cible_signature: number; cible_tampon: number }> {
  const r = await appo.appositionReglages()
  return { cible_signature: r.cible_signature ?? 0.22, cible_tampon: r.cible_tampon ?? 0.17 }
}