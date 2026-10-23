import { createStore } from './store'

export interface Prefs {
  sidebarOpen: boolean
  sidebarWidth: number
  statusbar: boolean
  zen: boolean
  zoom: number
  closeToTray: boolean
  nativeNotifs: boolean
  alwaysOnTop: boolean
  favorites: string[]
  recent: string[]
  recentCommands: string[]
  keybindings: Record<string, string>
  collapsedGroups: Record<string, boolean>
}

export const prefsStore = createStore<Prefs>(
  {
    sidebarOpen: true,
    sidebarWidth: 248,
    statusbar: true,
    zen: false,
    zoom: 1,
    closeToTray: false,
    nativeNotifs: true,
    alwaysOnTop: false,
    favorites: ['/app', '/app/pointage', '/app/employes'],
    recent: [],
    recentCommands: [],
    keybindings: {},
    collapsedGroups: {},
  },
  'rh_desktop_prefs',
)
export const usePrefs = prefsStore.use
export const getPrefs = prefsStore.get
export const setPrefs = prefsStore.set

/* ── UI éphémère ── */
export const uiStore = createStore({
  palette: false,
  paletteQuery: '',
  shortcuts: false,
  settings: false,
  about: false,
  find: false,
})
export const useUI = uiStore.use
export const openPalette = (q = '') => uiStore.set({ palette: true, paletteQuery: q })

/* ── Badges (notifications / mails non lus) ── */
export const badgeStore = createStore({ notifs: 0, mails: 0 })
export const useBadgesStore = badgeStore.use