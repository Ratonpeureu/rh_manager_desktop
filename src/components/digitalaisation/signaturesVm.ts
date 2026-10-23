import type { PositionPlacee, RapportSignatures, ZonePlacee } from '@/lib/document_temp_api'
import { LIBELLE_MODE, libelleRole } from './docxRender'

export interface PageDims {
  largeurPx: number
  hauteurPx: number
}

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi)

export const aspectElement = (e: { largeur_px: number; hauteur_px: number }) => e.largeur_px / e.hauteur_px

/** Hauteur en % de page qui conserve le ratio de l'image pour une largeur en % donnée. */
export function hauteurPctDepuisLargeur(largeurPct: number, aspect: number, page: PageDims): number {
  return (largeurPct * page.largeurPx) / (aspect * page.hauteurPx)
}

/** Redimensionnement proportionnel (limites du backend : largeur 1–80 %, hauteur 1–50 %), reste dans la page. */
export function redimensionner(
  pos: PositionPlacee,
  nouvelleLargeurPct: number,
  aspect: number,
  page: PageDims,
): PositionPlacee {
  let l = clamp(nouvelleLargeurPct, 1, 80)
  let h = hauteurPctDepuisLargeur(l, aspect, page)
  if (h > 50) {
    h = 50
    l = (h * aspect * page.hauteurPx) / page.largeurPx
  }
  return {
    ...pos,
    largeur_pct: l,
    hauteur_pct: h,
    x_pct: clamp(pos.x_pct, 0, 100 - l),
    y_pct: clamp(pos.y_pct, 0, 100 - h),
  }
}

/** Déplacement en pixels d'affichage → % de page, borné à la page. */
export function deplacer(pos: PositionPlacee, dxPx: number, dyPx: number, page: PageDims): PositionPlacee {
  return {
    ...pos,
    x_pct: clamp(pos.x_pct + (dxPx / page.largeurPx) * 100, 0, 100 - pos.largeur_pct),
    y_pct: clamp(pos.y_pct + (dyPx / page.hauteurPx) * 100, 0, 100 - pos.hauteur_pct),
  }
}

/**
 * Taille « naturelle » d'un élément ajouté à la main, avec les proportions du backend.
 * Le backend vise la largeur de la partie VISIBLE de l'image ; ici la cible s'applique à l'image
 * entière : suffisant pour un placement manuel que le RH ajuste ensuite.
 */
export function tailleNaturelle(
  el: { type_image: string; largeur_px: number; hauteur_px: number },
  page: PageDims,
  proportions: { cible_signature: number; cible_tampon: number },
  depart: { scan_id: string; page: number; x_pct: number; y_pct: number },
): PositionPlacee {
  const cible = el.type_image === 'tampon' ? proportions.cible_tampon : proportions.cible_signature
  return redimensionner(
    { ...depart, largeur_pct: cible * 100, hauteur_pct: 1, rotation: 0, opacite: 1, ordre_z: el.type_image === 'tampon' ? 2 : 1 },
    cible * 100,
    aspectElement(el),
    page,
  )
}

export function phraseZone(z: ZonePlacee): string {
  const ou = z.ancre_texte ? `${LIBELLE_MODE[z.mode ?? 'dessous'] ?? ''} « ${z.ancre_texte} »` : 'dans la zone libre détectée'
  return `${libelleRole(z.role)} : page ${z.page}, ${ou}`
}

export function resumeRapport(r: RapportSignatures): {
  placees: string[]
  nonPlacees: string[]
  avertissements: string[]
  aVerifier: boolean
} {
  return {
    placees: r.zones.map(phraseZone),
    nonPlacees: r.non_placees.map((n) => `${libelleRole(n.role)} : ${n.raison}`),
    avertissements: r.avertissements,
    // à faire relire : détection par mots-clés ou image seule, taille très réduite, confiance basse
    aVerifier: r.mode !== 'llm' || r.zones.some((z) => z.qualite === 'tres_reduite' || z.confiance < 0.6),
  }
}