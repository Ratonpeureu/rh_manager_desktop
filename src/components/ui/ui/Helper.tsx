import {
  StructureOrg,
} from '@/lib/type';

import { motion, AnimatePresence } from 'framer-motion'

/* ═══════════════════════════════════════════════════════════════════════
   Helpers d'extraction (lecture des données backend uniquement)
═══════════════════════════════════════════════════════════════════════ */
export function toArray<T = any>(x: any): T[] {
  if (Array.isArray(x)) return x
  if (x && typeof x === 'object') {
    if (Array.isArray(x.data)) return x.data
    if (Array.isArray(x.items)) return x.items
    if (Array.isArray(x.results)) return x.results
    if (Array.isArray(x.result)) return x.result
    if (Array.isArray(x.racines)) return x.racines
    if (Array.isArray(x.arbre)) return x.arbre
    if (Array.isArray(x.structures)) return x.structures
    if (Array.isArray(x.enfants)) return x.enfants
    if (Array.isArray(x.postes)) return x.postes
    if (Array.isArray(x.employes)) return x.employes
    if (Array.isArray(x.agents)) return x.agents
    if (Array.isArray(x.historique)) return x.historique
    if (Array.isArray(x.evenements)) return x.evenements
    if (Array.isArray(x.resultats)) return x.resultats
  }
  return []
}

export function today(): string {
  return new Date().toISOString().slice(0, 10)
}


/** Nœud d'arbre renvoyé par orgStructuresArbre (StructureOrg + enfants imbriqués). */
type Noeud = StructureOrg & {
  enfants?: Noeud[]
}
export function childrenOf(n: Noeud): Noeud[] {
  return Array.isArray(n.enfants) ? n.enfants : []
}
/** Aplatit l'arbre en liste (utile pour les selects de parent / déplacement). */
export function flatten(nodes: Noeud[]): Noeud[] {
  const out: Noeud[] = []
  const walk = (n: Noeud) => {
    out.push(n)
    childrenOf(n).forEach(walk)
  }
  nodes.forEach(walk)
  return out
}
/** Initiales pour l'avatar de secours. */
export function initials(...parts: (string | undefined | null)[]): string {
  const s = parts.filter(Boolean).join(' ').trim()
  if (!s) return '—'
  return s
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')
}
/** Photo base64 -> data URL (si déjà préfixée, on laisse tel quel). */
export function photoSrc(b64?: string | null): string | null {
  if (!b64) return null
  if (b64.startsWith('data:')) return b64
  return `data:image/jpeg;base64,${b64}`
}

