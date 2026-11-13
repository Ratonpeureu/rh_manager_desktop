import { createStore } from './store'
import { tt } from '@/i18n/translate';

export type AssistantState = 'closed' | 'open' | 'minimized'
export type DockMode = 'floating' | 'side'
export type MascotMode = 'libre' | 'perche' | 'masque'

export const MASCOT_MODES: { v: MascotMode; l: string; hint: string }[] = [
  { v: 'libre', l: tt("Libre"), hint: tt("Rubi se promène et vole") },
  { v: 'perche', l: tt("Perché"), hint: tt("Rubi reste sur le bouton (discret)") },
  { v: 'masque', l: tt("Masqué"), hint: tt("Aucune mascotte") },
]

export interface AssistantPrefs {
  dock: DockMode
  width: number
  height: number
  mascot: MascotMode
  includePage: boolean
}

/** Préférences persistées */
export const assistantPrefs = createStore<AssistantPrefs>(
  { dock: 'floating', width: 460, height: 620, mascot: 'perche', includePage: false },
  'rh_desktop_assistant',
)

export interface PendingAsk { id: number; text: string; withPage: boolean }

/** État éphémère (non persisté) */
export const assistantUI = createStore<{
  state: AssistantState
  unread: number
  pending: PendingAsk | null
  draft: string | null
  clearTick: number
}>({ state: 'closed', unread: 0, pending: null, draft: null, clearTick: 0 })

export const openAssistant = () => assistantUI.set({ state: 'open', unread: 0 })
export const closeAssistant = () => assistantUI.set({ state: 'closed' })
export const minimizeAssistant = () => assistantUI.set({ state: 'minimized' })
export const toggleAssistant = () =>
  assistantUI.set((s) => (s.state === 'open' ? { state: 'closed' } : { state: 'open', unread: 0 }))
export const toggleAssistantDock = () =>
  assistantPrefs.set((p) => ({ dock: p.dock === 'side' ? 'floating' : 'side' }))
export const requestClearAssistant = () => assistantUI.set((s) => ({ clearTick: s.clearTick + 1 }))

/** Passe au mode de mascotte suivant et renvoie son libellé */
export function cycleMascot(): string {
  const cur = assistantPrefs.get().mascot
  const i = MASCOT_MODES.findIndex((m) => m.v === cur)
  const next = MASCOT_MODES[(i + 1) % MASCOT_MODES.length]
  assistantPrefs.set({ mascot: next.v })
  return next.l
}

/**
 * Ouvre l'assistant avec une question.
 * - send:true  → envoie directement (withPage joint le contenu de l'onglet actif)
 * - send:false → pré-remplit seulement la zone de saisie
 */
export function askAssistant(text: string, opts: { send?: boolean; withPage?: boolean } = {}) {
  if (opts.send) {
    assistantUI.set({ state: 'open', unread: 0, pending: { id: Date.now(), text, withPage: !!opts.withPage } })
  } else {
    assistantUI.set({ state: 'open', unread: 0, draft: text })
  }
}