import type {
  ChampFormulaire,
  SourceCatalogue,
  VariableModele,
  NamespaceObjet,
  DocumentGenere,
  Modele,
} from '@/lib/document_temp_api'
import { CATEGORIE_BULLETIN } from '@/lib/document_temp_api'
import { tt } from '@/i18n/translate';
// ═════════════ Vocabulaire RH (aucun terme technique affiché) ═════════════

const GROUPES: Record<string, string> = {
  employeur: 'Employeur',
  employe: 'Employé',
  contrat: 'Contrat',
  remuneration: 'Rémunération',
  periode_essai: "Période d'essai",
  signature: 'Signature',
  autre: 'Autres informations',
}

export const ORDRE_GROUPES = ['employeur', 'employe', 'contrat', 'remuneration', 'periode_essai', 'signature', 'autre']

export const libelleGroupe = (g: string) =>
  GROUPES[g] ?? (g ? g.charAt(0).toUpperCase() + g.slice(1) : 'Autres informations')

export const LIBELLE_TYPE: Record<string, string> = {
  text: tt("Texte"),
  date: 'Date',
  number: 'Nombre',
  select: 'Choix dans une liste',
}


const ROLES: Record<string, string> = { employe: 'Employé', directeur: 'Directeur', rh: 'Ressources humaines' }
export const libelleRole = (r: string) => ROLES[r] ?? (r ? r.charAt(0).toUpperCase() + r.slice(1) : 'Élément')

export const LIBELLE_MODE: Record<string, string> = {
  dessous: 'sous la mention',
  sur_ligne: 'sur la ligne',
  droite: 'à droite de la mention',
}


export const LIBELLE_OBJET: Record<NamespaceObjet, string> = {
  bulletin: 'Bulletin de paie',
  demande_rh: 'Demande RH',
  sanction: 'Sanction',
  conge: 'Congé',
}


export { CATEGORIE_BULLETIN }
export const estBulletinPaie = (m?: { categorie_document?: string | null } | null): boolean =>
  m?.categorie_document === CATEGORIE_BULLETIN

/** Libellé RH d'une catégorie (la valeur technique reste BULLETIN_PAIE). */
export const libelleCategorie = (c?: string | null): string =>
  c === CATEGORIE_BULLETIN ? 'Bulletin de paie' : (c ?? '')

/** Formats de date proposés (seuls jetons supportés  : yyyy, MM, dd, HH, mm, ss). */
export const FORMATS_DATE = [
  { valeur: 'dd/MM/yyyy', exemple: '05/10/2026' },
  { valeur: 'dd-MM-yyyy', exemple: '05-10-2026' },
  { valeur: 'yyyy-MM-dd', exemple: '2026-10-05' },
]

/** « Rempli par … » à partir de la clé de source. */
export function libelleSource(source: string, catalogue: SourceCatalogue[]): string {
  if (source === 'manuel') return 'À saisir à chaque document'
  const c = catalogue.find((x) => x.key === source)
  return c ? `Automatique : ${c.label}` : 'Automatique'
}

export function etatModele(m: Pick<Modele, 'statut'>): { texte: string; ton: 'info' | 'ok' | 'erreur' | 'neutre' } {
  switch (m.statut) {
    case 'analysing':
      return { texte: 'Analyse en cours…', ton: 'info' }
    case 'ready':
      return { texte: 'Prêt', ton: 'ok' }
    case 'error':
      return { texte: "L'analyse a échoué", ton: 'erreur' }
    default:
      return { texte: m.statut, ton: 'neutre' }
  }
}

export function etatDocument(d: Pick<DocumentGenere, 'statut'>): string {
  return ({ genere: 'Généré', signe: 'Signé', archive: 'Archivé' } as Record<string, string>)[d.statut] ?? d.statut
}

/** Messages lisibles. `status` est lu sur l'ApiError (d'après son constructeur : message, status, data). */
export function messageHumain(e: unknown): string {
  const status = (e as any)?.status as number | undefined
  const msg = e instanceof Error ? e.message : String(e)
  if (status === 413) return 'Le fichier est trop volumineux.'
  if (status === 415) return "Ce type de fichier n'est pas accepté."
  if (status === 409) return "Ce modèle n'est pas encore prêt. Patientez ou relancez l'analyse."
  if (status === 404) return 'Élément introuvable (il a peut-être été supprimé).'
  if (status === 422 && msg.includes('[object Object]')) return 'Certains champs obligatoires sont vides.'
  if (msg.includes('[object Object]')) return 'Une erreur est survenue.'
  return msg
}

// ═════════════ Aperçu du modèle sans {{...}} ═════════════

export type Segment =
  | { kind: 'texte'; texte: string }
  | { kind: 'champ'; key: string; label: string; exemple: string }

/** Une ligne de `texte_avec_placeholders` → morceaux de texte + pastilles de champ. */
export function segmenter(ligne: string, vars: Map<string, VariableModele>): Segment[] {
  const out: Segment[] = []
  let dernier = 0
  for (const m of ligne.matchAll(/\{\{(V\d{3,})\}\}/g)) {
    const i = m.index ?? 0
    if (i > dernier) out.push({ kind: 'texte', texte: ligne.slice(dernier, i) })
    const v = vars.get(m[1])
    out.push(v ? { kind: 'champ', key: v.key, label: v.label, exemple: v.exemple } : { kind: 'texte', texte: '…' })
    dernier = i + m[0].length
  }
  if (dernier < ligne.length) out.push({ kind: 'texte', texte: ligne.slice(dernier) })
  return out
}

export function lignesApercu(modele: Modele): { lignes: Segment[][]; vars: Map<string, VariableModele> } {
  const vars = new Map((modele.variables ?? []).map((v) => [v.key, v]))
  const lignes = (modele.texte_avec_placeholders ?? '').split('\n').map((l) => segmenter(l, vars))
  return { lignes, vars }
}

function elementDe(n: Node | null): Element | null {
  if (!n) return null
  return n instanceof Element ? n : n.parentElement
}

/**
 * Texte sélectionné par le RH dans l'aperçu, ou null si invalide.
 * Contrat de rendu : chaque ligne est un élément portant `data-ligne`
 * (style `white-space: pre-wrap`), chaque pastille un élément portant `data-champ`.
 * Refuse : sélection sur plusieurs lignes, ou touchant un champ existant.
 * Le backend peut répondre 422 « Texte introuvable » si le texte sélectionné ne correspond pas
 * exactement (espaces spéciaux, par exemple) : afficher un message invitant à resélectionner.
 */
export function fragmentSelectionne(racine: HTMLElement): string | null {
  const sel = window.getSelection()
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null
  const r = sel.getRangeAt(0)
  if (!racine.contains(r.commonAncestorContainer)) return null
  const debut = elementDe(r.startContainer)
  const fin = elementDe(r.endContainer)
  const a = debut?.closest('[data-ligne]')
  const b = fin?.closest('[data-ligne]')
  if (!a || a !== b) return null
  if (debut?.closest('[data-champ]') || fin?.closest('[data-champ]')) return null
  if (r.cloneContents().querySelector('[data-champ]')) return null
  const t = sel.toString().trim()
  return t || null
}

// ═════════════ Dates : saisie ISO (input date) ⇄ texte dans le document ═════════════

const JETONS = /yyyy|MM|dd|HH|mm|ss/g

export function formaterDate(d: Date, fmt = 'dd/MM/yyyy'): string {
  const p = (n: number, l = 2) => String(n).padStart(l, '0')
  const vals: Record<string, string> = {
    yyyy: p(d.getFullYear(), 4),
    MM: p(d.getMonth() + 1),
    dd: p(d.getDate()),
    HH: p(d.getHours()),
    mm: p(d.getMinutes()),
    ss: p(d.getSeconds()),
  }
  return fmt.replace(JETONS, (j) => vals[j])
}

export function isoVersTexte(iso: string, fmt?: string | null): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!m) return iso
  return formaterDate(new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])), fmt || 'dd/MM/yyyy')
}

export function texteVersIso(texte: string, fmt?: string | null): string | null {
  const ordre: string[] = []
  const motif = (fmt || 'dd/MM/yyyy')
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(JETONS, (j) => {
      ordre.push(j)
      return j === 'yyyy' ? '(\\d{4})' : '(\\d{2})'
    })
  const m = new RegExp(`^${motif}$`).exec(texte.trim())
  if (!m) return null
  const v: Record<string, string> = {}
  ordre.forEach((j, i) => {
    v[j] = m[i + 1]
  })
  return v.yyyy && v.MM && v.dd ? `${v.yyyy}-${v.MM}-${v.dd}` : null
}

// ═════════════ Formulaire de génération ═════════════

export type Saisies = Record<string, string>
export type ChoixPortee = Record<string, 'employe' | 'entreprise'>

export const valeurCourante = (c: ChampFormulaire, s: Saisies): string => s[c.key] ?? c.valeur_auto

/** Même règle que le backend : obligatoire et valeur finale vide. */
export const estManquant = (c: ChampFormulaire, s: Saisies): boolean => c.obligatoire && !valeurCourante(c, s).trim()

export const compterManquants = (champs: ChampFormulaire[], s: Saisies): number =>
  champs.filter((c) => estManquant(c, s)).length

/** N'envoie que ce qui diffère de la valeur automatique (une valeur vidée volontairement est envoyée). */
export function construireOverrides(champs: ChampFormulaire[], s: Saisies): Record<string, string> {
  const out: Record<string, string> = {}
  for (const c of champs) {
    const brut = s[c.key]
    if (brut === undefined) continue
    const v = brut.trim()
    if (v !== c.valeur_auto) out[c.key] = v
  }
  return out
}

/** Portée de mémorisation : uniquement pour les champs saisis, non sensibles (le backend ne mémorise pas les sensibles). */
export function construirePortees(
  champs: ChampFormulaire[],
  overrides: Record<string, string>,
  choix: ChoixPortee,
): Record<string, 'employe' | 'entreprise'> {
  const out: Record<string, 'employe' | 'entreprise'> = {}
  for (const c of champs) if (c.key in overrides && !c.sensible && choix[c.key]) out[c.key] = choix[c.key]
  return out
}

export interface GroupeChamps {
  groupe: string
  libelle: string
  champs: ChampFormulaire[]
}

/** À compléter en haut ; les champs déjà remplis automatiquement dans une zone repliable. */
export function repartirChamps(
  champs: ChampFormulaire[],
  s: Saisies,
): {
  aCompleter: GroupeChamps[]
  remplisAuto: GroupeChamps[]
} {
  const grouper = (liste: ChampFormulaire[]): GroupeChamps[] => {
    const m = new Map<string, ChampFormulaire[]>()
    for (const c of liste) m.set(c.groupe || 'autre', [...(m.get(c.groupe || 'autre') ?? []), c])
    return [...m.entries()]
      .sort(([a], [b]) => {
        const ia = ORDRE_GROUPES.indexOf(a),
          ib = ORDRE_GROUPES.indexOf(b)
        return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)
      })
      .map(([groupe, cs]) => ({ groupe, libelle: libelleGroupe(groupe), champs: cs }))
  }
  const auto = (c: ChampFormulaire) => c.source !== 'manuel' && !!c.valeur_auto && !estManquant(c, s)
  return {
    aCompleter: grouper(champs.filter((c) => !auto(c))),
    remplisAuto: grouper(champs.filter(auto)),
  }
}
