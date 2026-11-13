import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react'
import toast from 'react-hot-toast'
import {
  Plus, X, RotateCcw, ChevronRight, ChevronLeft, Pin, Copy, AppWindow, Minus, Maximize, LogOut, Power, Printer,
  FileSpreadsheet, Star, Scissors, ClipboardPaste, Undo2, Redo2, Search, PanelLeft, EyeOff, ZoomIn, ZoomOut,
  Bug, Command, Keyboard, Settings, Info, Download, UserPlus, Mail, Video, CalendarPlus, Clock, RefreshCw,Sparkles,
  ArrowLeft, ArrowRight, Pointer, Layers, type LucideIcon,
} from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { useTabs, NEW_TAB_PATH } from './TabsContext'
import { NAV } from './nav'
import { getPrefs, setPrefs, usePrefs, uiStore, openPalette } from './prefs'
import { splitSpec } from './shortcuts'
import { win, applyZoom, callRust, copyText, pasteText, checkForUpdates, isTauri } from './platform'
import { clickWhenAvailable, exportTableCsv, refreshActiveData, findBestTable } from './domActions'
import { resolveNav } from './nav'
import {
  toggleAssistant, toggleAssistantDock, requestClearAssistant, askAssistant, cycleMascot,
} from './assistantStore'
import { tt } from '@/i18n/translate';

export interface Command {
  id: string
  title: string
  group: string
  icon?: LucideIcon
  shortcut?: string
  keywords?: string
  hidden?: boolean
  when?: () => boolean
  run: () => void | Promise<void>
}

interface CommandsApi {
  commands: Command[]
  byId: Map<string, Command>
  run: (id: string) => void
  bindings: (c: Command) => string[]
  shortcutOf: (id: string) => string | undefined
  toggleFavorite: (path: string) => void
  openWindow: (path: string) => void
}
const Ctx = createContext<CommandsApi | null>(null)
export const useCommands = () => { const v = useContext(Ctx); if (!v) throw new Error(tt("useCommands hors provider")); return v }

const ZOOMS = [0.67, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2]
const stepZoom = (dir: 1 | -1) => {
  const cur = getPrefs().zoom
  const i = ZOOMS.reduce((best, z, k) => (Math.abs(z - cur) < Math.abs(ZOOMS[best] - cur) ? k : best), 0)
  const z = ZOOMS[Math.min(ZOOMS.length - 1, Math.max(0, i + dir))]
  setPrefs({ zoom: z }); applyZoom(z)
}

export function CommandsProvider({ children }: { children: ReactNode }) {
  const tabs = useTabs()
  const prefs = usePrefs()
  const { logout } = useAuth()

  const openWindow = useCallback((path: string) => { callRust('open_window', { path: encodeURIComponent(path) }) }, [])
  const toggleFavorite = useCallback((path: string) => {
    setPrefs((p) => ({ favorites: p.favorites.includes(path) ? p.favorites.filter((x) => x !== path) : [...p.favorites, path] }))
  }, [])

  const commands = useMemo<Command[]>(() => {
    const L: Command[] = []
    const add = (id: string, title: string, group: string, run: Command['run'], o: Partial<Command> = {}) => L.push({ id, title, group, run, ...o })
    const sel = () => window.getSelection()?.toString() ?? ''

    // Palette
    add('palette.open', 'Palette de commandes', 'Général', () => openPalette('>'), { icon: Command, shortcut: 'Mod+K|Mod+Shift+P' })
    add('palette.goto', 'Aller à une page…', 'Général', () => openPalette(''), { icon: Search, shortcut: 'Mod+G' })
    add('palette.tabs', "Basculer d'onglet…", 'Onglets', () => openPalette('#'), { icon: Layers, shortcut: 'Mod+P' })
    add('palette.employee', 'Rechercher un employé…', 'Général', () => openPalette('@'), { icon: Search, shortcut: 'Mod+Shift+F' })

    // Onglets
    add('tab.new', 'Nouvel onglet', 'Onglets', () => tabs.openTab(NEW_TAB_PATH, { forceNew: true }), { icon: Plus, shortcut: 'Mod+T' })
    add('tab.close', "Fermer l'onglet", 'Onglets', () => tabs.closeTab(), { icon: X, shortcut: 'Mod+W' })
    add('tab.reopen', "Rouvrir l'onglet fermé", 'Onglets', () => tabs.reopen(), { icon: RotateCcw, shortcut: 'Mod+Shift+T' })
    add('tab.next', 'Onglet suivant', 'Onglets', () => tabs.next(), { icon: ChevronRight, shortcut: 'Mod+Tab|Mod+Alt+Right|Mod+PageDown' })
    add('tab.prev', 'Onglet précédent', 'Onglets', () => tabs.prev(), { icon: ChevronLeft, shortcut: 'Mod+Shift+Tab|Mod+Alt+Left|Mod+PageUp' })
    add('tab.pin', "Épingler / désépingler l'onglet", 'Onglets', () => tabs.togglePin(), { icon: Pin, shortcut: 'Mod+Alt+K' })
    add('tab.duplicate', "Dupliquer l'onglet", 'Onglets', () => tabs.duplicate(), { icon: Copy, shortcut: 'Mod+Alt+D' })
    add('tab.closeOthers', 'Fermer les autres onglets', 'Onglets', () => tabs.closeOthers(tabs.activeId), { icon: X })
    add('tab.closeAll', 'Fermer tous les onglets', 'Onglets', () => tabs.closeAll(), { icon: X })
    for (let n = 1; n <= 9; n++) add(`tab.${n}`, `Aller à l'onglet ${n}`, 'Onglets', () => tabs.goToIndex(n - 1), { shortcut: `Mod+${n}`, hidden: true })

    // Fenêtre
    add('window.new', 'Nouvelle fenêtre', 'Fenêtre', () => openWindow(tabs.active.path), { icon: AppWindow, shortcut: 'Mod+Shift+N' })
    add('window.minimize', 'Réduire la fenêtre', 'Fenêtre', () => win.minimize(), { icon: Minus })
    add('window.maximize', 'Agrandir / restaurer la fenêtre', 'Fenêtre', () => win.toggleMaximize(), { icon: Maximize })
    add('window.fullscreen', 'Plein écran', 'Fenêtre', () => win.toggleFullscreen(), { icon: Maximize, shortcut: 'F11' })
    add('window.alwaysOnTop', 'Toujours au premier plan', 'Fenêtre', () => { const v = !getPrefs().alwaysOnTop; setPrefs({ alwaysOnTop: v }); win.setAlwaysOnTop(v) }, { icon: Pin })
    add('window.hide', 'Masquer dans la zone de notification', 'Fenêtre', () => win.hide(), { icon: EyeOff, shortcut: 'Mod+Shift+H' })
    add('app.quit', "Quitter RH Manager", 'Fenêtre', () => win.quit(), { icon: Power, shortcut: 'Mod+Q' })

    // Navigation
    add('nav.back', 'Page précédente', 'Navigation', () => tabs.goBack(), { icon: ArrowLeft, shortcut: 'Alt+Left' })
    add('nav.forward', 'Page suivante', 'Navigation', () => tabs.goForward(), { icon: ArrowRight, shortcut: 'Alt+Right' })
    NAV.filter((n) => !n.hidden).forEach((n) => add(`nav.${n.id}`, `Aller à : ${n.label}`, 'Navigation', () => tabs.openOrFocus(n.path), { icon: n.icon, shortcut: n.shortcut, keywords: n.keywords, hidden: true }))

    // Page
    add('page.refresh', 'Actualiser les données', 'Page', () => { if (!refreshActiveData()) tabs.reload() }, { icon: RefreshCw, shortcut: 'F5' })
    add('page.reload', "Recharger l'onglet (complet)", 'Page', () => tabs.reload(), { icon: RotateCcw, shortcut: 'Mod+Shift+R' })
    add('page.print', 'Imprimer la page…', 'Page', () => window.print(), { icon: Printer, shortcut: 'Mod+Alt+P' })
    add('export.csv', 'Exporter le tableau en CSV…', 'Page', () => exportTableCsv(null, resolveNav(tabs.active.path).label), { icon: FileSpreadsheet, shortcut: 'Mod+Shift+E', when: () => !!findBestTable() })
    add('page.favorite', 'Ajouter / retirer des favoris', 'Page', () => toggleFavorite(tabs.active.path.split('?')[0]), { icon: Star, shortcut: 'Mod+D' })
    add('page.copyPath', 'Copier le chemin de la page', 'Page', () => { copyText(tabs.active.path); toast.success(tt("Chemin copié")) }, { icon: Copy })

    // Édition
    add('edit.undo', 'Annuler', 'Édition', () => { document.execCommand('undo') }, { icon: Undo2 })
    add('edit.redo', 'Rétablir', 'Édition', () => { document.execCommand('redo') }, { icon: Redo2 })
    add('edit.cut', 'Couper', 'Édition', async () => { await copyText(sel()); document.execCommand('delete') }, { icon: Scissors })
    add('edit.copy', 'Copier', 'Édition', () => { copyText(sel()) }, { icon: Copy })
    add('edit.paste', 'Coller', 'Édition', async () => { const t = await pasteText(); if (t) document.execCommand('insertText', false, t) }, { icon: ClipboardPaste })
    add('edit.selectAll', 'Tout sélectionner', 'Édition', () => { document.execCommand('selectAll') })
    add('edit.find', 'Rechercher dans la page', 'Édition', () => uiStore.set({ find: true }), { icon: Search, shortcut: 'Mod+F' })

    // Affichage
    add('view.sidebar', 'Afficher / réduire la barre latérale', 'Affichage', () => setPrefs((p) => ({ sidebarOpen: !p.sidebarOpen })), { icon: PanelLeft, shortcut: 'Mod+B' })
    add('view.statusbar', 'Afficher / masquer la barre de statut', 'Affichage', () => setPrefs((p) => ({ statusbar: !p.statusbar })))
    add('view.zen', 'Mode zen (sans barres)', 'Affichage', () => setPrefs((p) => ({ zen: !p.zen })), { icon: EyeOff, shortcut: 'Mod+Shift+M' })
    add('view.zoomIn', 'Zoom avant', 'Affichage', () => stepZoom(1), { icon: ZoomIn, shortcut: 'Mod+=|Mod++' })
    add('view.zoomOut', 'Zoom arrière', 'Affichage', () => stepZoom(-1), { icon: ZoomOut, shortcut: 'Mod+-' })
    add('view.zoomReset', 'Taille réelle (100 %)', 'Affichage', () => { setPrefs({ zoom: 1 }); applyZoom(1) }, { shortcut: 'Mod+0' })
    add('view.devtools', 'Outils de développement', 'Affichage', () => { callRust('toggle_devtools') }, { icon: Bug, shortcut: 'F12|Mod+Shift+I' })

    // Actions métier rapides (clic automatique du bouton d'action de la page cible)
    add('action.newEmployee', 'Nouvel employé', 'Actions', () => tabs.openTab('/app/employes/nouveau'), { icon: UserPlus, shortcut: 'Mod+Alt+N', keywords: 'créer employé' })
    add('action.compose', 'Composer un message', 'Actions', () => { tabs.openOrFocus('/app/emails'); clickWhenAvailable(['composer']) }, { icon: Mail, shortcut: 'Mod+Alt+M', keywords: 'email écrire' })
    add('action.newMeeting', 'Nouvelle réunion vidéo', 'Actions', () => { tabs.openOrFocus('/app/visio'); clickWhenAvailable(['nouvelle réunion']) }, { icon: Video, shortcut: 'Mod+Alt+V' })
    add('action.newEvent', 'Nouvel événement agenda', 'Actions', () => { tabs.openOrFocus('/app/calendrier'); clickWhenAvailable(['nouvel événement']) }, { icon: CalendarPlus, shortcut: 'Mod+Alt+E' })
    add('action.quickPunch', 'Ouvrir le pointage rapide', 'Actions', () => tabs.openOrFocus('/app/pointage'), { icon: Clock, shortcut: 'Mod+Alt+T', keywords: 'badgeage' })
    add('action.newRequest', 'Nouvelle demande RH', 'Actions', () => { tabs.openOrFocus('/app/manage_demande'); clickWhenAvailable(['créer une demande']) }, { icon: Pointer })
    add('action.newSanction', 'Nouvelle sanction', 'Actions', () => { tabs.openOrFocus('/app/displinaire'); clickWhenAvailable(['nouvelle sanction']) })
    add('assistant.toggle', 'Assistant IA (Rubi)', 'Assistant', () => toggleAssistant(), { icon: Sparkles, shortcut: 'Mod+Shift+A', keywords: 'chat ia rubi aide mascotte' })
    add('assistant.page', 'Demander à Rubi : résumer la page', 'Assistant', () => askAssistant('Résume le contenu de cette page en points clés.', { send: true, withPage: true }), { icon: Sparkles, keywords: 'résumé page ia' })
    add('assistant.dock', 'Assistant : ancrer à droite / flottant', 'Assistant', () => toggleAssistantDock(), { icon: PanelLeft })
    add('assistant.clear', "Assistant : effacer la conversation", 'Assistant', () => requestClearAssistant(), { icon: RotateCcw })
    add('assistant.mascot', 'Mascotte Rubi : changer de mode', 'Assistant', () => { toast.success(tt("Mascotte : {{cycleMascot}}", { cycleMascot: cycleMascot() })) }, { icon: Sparkles, keywords: 'libre perché masqué' })

    // Application
    add('settings.open', 'Préférences du logiciel', 'Application', () => uiStore.set({ settings: true }), { icon: Settings, shortcut: 'Mod+,' })
    add('help.shortcuts', 'Raccourcis clavier', 'Application', () => uiStore.set({ shortcuts: true }), { icon: Keyboard, shortcut: 'F1|Mod+/' })
    add('help.about', 'À propos de RH Manager', 'Application', () => uiStore.set({ about: true }), { icon: Info })
    add('help.docs', 'Documentation', 'Application', () => tabs.openOrFocus('/app/docs'))
    add('update.check', 'Rechercher une mise à jour…', 'Application', () => checkForUpdates(false), { icon: Download, when: () => isTauri })
    add('auth.logout', 'Se déconnecter', 'Application', () => { logout() }, { icon: LogOut, shortcut: 'Mod+Shift+Q' })
    //add('auth.logout', 'Se déconnecter', 'Application', () => { logout(); window.location.replace('/login') }, { icon: LogOut, shortcut: 'Mod+Shift+Q' })
    return L
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabs, logout, openWindow, toggleFavorite])

  const api = useMemo<CommandsApi>(() => {
    const byId = new Map(commands.map((c) => [c.id, c]))
    const bindingSpec = (c: Command) => (c.id in prefs.keybindings ? prefs.keybindings[c.id] : c.shortcut)
    return {
      commands,
      byId,
      run: (id) => {
        const c = byId.get(id)
        if (!c || (c.when && !c.when())) return
        setPrefs((p) => ({ recentCommands: [id, ...p.recentCommands.filter((x) => x !== id)].slice(0, 8) }))
        void c.run()
      },
      bindings: (c) => splitSpec(bindingSpec(c)),
      shortcutOf: (id) => { const c = byId.get(id); return c ? bindingSpec(c) : undefined },
      toggleFavorite,
      openWindow,
    }
  }, [commands, prefs.keybindings, toggleFavorite, openWindow])

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}