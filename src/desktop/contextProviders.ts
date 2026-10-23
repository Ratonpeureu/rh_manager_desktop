import toast from 'react-hot-toast'
import {
  AppWindow, Copy, Download, Eye, EyeOff, Gavel, Maximize, Minus, Pencil, Pin, Plus, Power,
  RefreshCw, RotateCcw, Trash2, X, Building2, MousePointerClick, Layers,
} from 'lucide-react'
import { registerContextProvider, type MenuItem } from './ui'
import { copyText, win } from './platform'
import { findButtonByText } from './domActions'

/* ═════════ Menu de la fenêtre (barre de titre + clic sur le logo) ═════════ */
export function windowMenu(o: { run: (id: string) => void; shortcut: (id: string) => string | undefined; alwaysOnTop: boolean }): MenuItem[] {
  return [
    { label: 'Réduire', icon: Minus, onClick: () => o.run('window.minimize') },
    { label: 'Agrandir / Restaurer', icon: Maximize, onClick: () => o.run('window.maximize') },
    { label: 'Plein écran', icon: Maximize, shortcut: o.shortcut('window.fullscreen'), onClick: () => o.run('window.fullscreen') },
    { label: 'Toujours au premier plan', icon: Pin, checked: o.alwaysOnTop, onClick: () => o.run('window.alwaysOnTop') },
    { type: 'separator' },
    { label: 'Nouvelle fenêtre', icon: AppWindow, shortcut: o.shortcut('window.new'), onClick: () => o.run('window.new') },
    { label: 'Masquer dans la zone de notification', icon: EyeOff, shortcut: o.shortcut('window.hide'), onClick: () => o.run('window.hide') },
    { type: 'separator' },
    { label: 'Fermer la fenêtre', icon: X, danger: true, onClick: () => { void win.close() } },
    { label: 'Quitter RH Manager', icon: Power, danger: true, shortcut: o.shortcut('app.quit'), onClick: () => o.run('app.quit') },
  ]
}

registerContextProvider('window', (_el, env) =>
  windowMenu({ run: env.run, shortcut: env.shortcut, alwaysOnTop: env.prefs.alwaysOnTop }),
)

/* ═════════ Zone vide de la barre d'onglets ═════════ */
registerContextProvider('tabbar', (_el, env) => [
  { label: 'Nouvel onglet', icon: Plus, shortcut: env.shortcut('tab.new'), onClick: () => env.run('tab.new') },
  { label: "Rouvrir l'onglet fermé", icon: RotateCcw, shortcut: env.shortcut('tab.reopen'), onClick: () => env.run('tab.reopen') },
  { label: "Basculer d'onglet…", icon: Layers, shortcut: env.shortcut('palette.tabs'), onClick: () => env.run('palette.tabs') },
  { type: 'separator' },
  { label: 'Fermer tous les onglets', icon: X, onClick: () => env.run('tab.closeAll') },
])

/* ═════════ Helpers pour les cartes ═════════ */
const find = (el: HTMLElement, sel: string) => el.querySelector<HTMLElement>(sel)
const clickIn = (el: HTMLElement, sel: string) => () => find(el, sel)?.click()
const copy = (txt: string, msg: string) => () => { void copyText(txt); toast.success(msg) }

function copyItems(el: HTMLElement): MenuItem[] {
  const out: MenuItem[] = []
  if (el.dataset.label) out.push({ label: 'Copier le nom', icon: Copy, onClick: copy(el.dataset.label, 'Nom copié') })
  if (el.dataset.id) out.push({ label: "Copier l'identifiant", icon: Copy, onClick: copy(el.dataset.id, 'Identifiant copié') })
  return out
}

/* ═════════ Digitalisation : modèle (TemplateCard) ═════════ */
registerContextProvider('template', (el) => {
  const open = 'button[title="Ouvrir le modèle"]'
  const reanalyse = 'button[aria-label="Relancer l\'analyse"]'
  const del = 'button[aria-label="Supprimer le modèle"]'
  return [
    { type: 'label', label: 'Modèle' },
    { label: 'Ouvrir le modèle', icon: Eye, disabled: !find(el, open), onClick: clickIn(el, open) },
    { label: "Relancer l'analyse", icon: RefreshCw, disabled: !find(el, reanalyse), onClick: clickIn(el, reanalyse) },
    { type: 'separator' },
    ...copyItems(el),
    { type: 'separator' },
    { label: 'Supprimer le modèle', icon: Trash2, danger: true, disabled: !find(el, del), onClick: clickIn(el, del) },
  ]
})

/* ═════════ Digitalisation : document généré (DocumentCard) ═════════ */
registerContextProvider('document', (el) => {
  const open = 'button[title="Ouvrir le document"]'
  return [
    { type: 'label', label: 'Document' },
    { label: 'Ouvrir le document', icon: Eye, disabled: !find(el, open), onClick: clickIn(el, open) },
    { type: 'separator' },
    ...copyItems(el),
  ]
})

/* ═════════ Directions & Services : carte DAC (le bouton de la carte porte data-ctx) ═════════ */
registerContextProvider('dac', (el, env) => [
  { type: 'label', label: 'Direction / Service' },
  { label: 'Afficher le détail', icon: Building2, onClick: () => el.click() },
  { label: 'Ouvrir la page Directions & Services', icon: MousePointerClick, onClick: () => env.tabs.openOrFocus('/app/dac') },
  { type: 'separator' },
  ...copyItems(el),
])

/* ═════════ Notes de service (NoteRow) ═════════ */
registerContextProvider('note', (el) => {
  const edit = '[aria-label^="Modifier"]'
  const remove = '[aria-label^="Retirer"]'
  const voir = findButtonByText(el, ['voir'])
  return [
    { type: 'label', label: 'Note de service' },
    { label: 'Voir la note', icon: Eye, disabled: !voir, onClick: () => voir?.click() },
    { label: 'Modifier', icon: Pencil, disabled: !find(el, edit), onClick: clickIn(el, edit) },
    { type: 'separator' },
    ...copyItems(el),
    { type: 'separator' },
    { label: 'Retirer la note', icon: Trash2, danger: true, disabled: !find(el, remove), onClick: clickIn(el, remove) },
  ]
})

/* ═════════ Disciplinaire : ligne de sanction (SanctionsListe) ═════════ */
registerContextProvider('sanction', (el) => {
  const pdf = 'button[title^="Télécharger le document officiel"]'
  return [
    { type: 'label', label: 'Sanction' },
    { label: 'Ouvrir le détail', icon: Gavel, onClick: () => el.click() },
    { label: 'Télécharger le document (PDF)', icon: Download, disabled: !find(el, pdf), onClick: clickIn(el, pdf) },
    { type: 'separator' },
    ...copyItems(el),
  ]
})

/* ═════════ Disciplinaire : ligne de demande RH (DemandesSection) ═════════ */
registerContextProvider('demande', (el) => {
  const detail = findButtonByText(el, ['détail'])
  const decider = findButtonByText(el, ['décider'])
  return [
    { type: 'label', label: 'Demande RH' },
    { label: 'Voir le détail', icon: Eye, disabled: !detail, onClick: () => detail?.click() },
    { label: 'Décider', icon: Gavel, disabled: !decider, onClick: () => decider?.click() },
    { type: 'separator' },
    ...copyItems(el),
  ]
})