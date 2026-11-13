import { useEffect, useRef } from 'react'
import { EyeOff } from 'lucide-react'
import { listen } from '@tauri-apps/api/event'
import { useAuth } from '@/lib/auth'
import { CallProvider } from '@/lib/video/CallProvider'
import { ChatWidget } from '@/components/ChatWidget'
//import { notifNonLuesCount, notifGenList } from '@/lib/api_routes/notif_api'
//import { rhEmailsUnreadCount } from '@/lib/api_routes/email_api'

import { useQuery } from '@tanstack/react-query'
import { notifGenList } from '@/lib/api_routes/notif_api'
import { fetchBadges } from '@/lib/api_routes/badges_api'
import { warmChunks } from './preload'
import { useUsageTracker } from './usageTracker'
import { TabsProvider, useTabs } from './TabsContext'
import { CommandsProvider, useCommands } from './commands'
import { TitleBar } from './TitleBar'
import { Sidebar } from './Sidebar'
import { TabBar, TabHost } from './TabBar'
import { StatusBar } from './StatusBar'
import { FindBar } from './FindBar'
import { CommandPalette } from './CommandPalette'
import { ShortcutsDialog, SettingsDialog, AboutDialog } from './Dialogs'
import { CallOverlay } from './CallOverlay'
import { ResizeHandles } from './ResizeHandles'
import { ContextMenuHost, installGlobalContextMenu, type CtxEnv } from './ui'
import { usePrefs, getPrefs, setPrefs, badgeStore } from './prefs'
import { eventToCombo } from './shortcuts'
import { applyZoom, callRust, checkForUpdates, isTauri, notifyNative, windowLabel, win } from './platform'
//import { resolveNav } from './nav'
import { NAV, resolveNav } from './nav'

import { appReady, splashStatus } from './splashBridge'
import './contextProviders'
import { tt } from '@/i18n/translate'; // enregistre les menus contextuels (cartes, fenêtre, barre d'onglets)


/* ── Raccourcis clavier globaux ── */
function useGlobalKeys() {
  const { commands, bindings, run } = useCommands()
  const ref = useRef({ commands, bindings, run })
  ref.current = { commands, bindings, run }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((window as any).__rebinding) return
      const combo = eventToCombo(e)
      if (!combo) return
      const { commands, bindings, run } = ref.current
      const cmd = commands.find((c) => bindings(c).includes(combo))
      if (!cmd || (cmd.when && !cmd.when())) return
      e.preventDefault(); e.stopPropagation()
      run(cmd.id)
    }
    // Ctrl + molette = zoom
    const onWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return
      e.preventDefault()
      ref.current.run(e.deltaY < 0 ? 'view.zoomIn' : 'view.zoomOut')
    }
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('wheel', onWheel, { passive: false })
    return () => { window.removeEventListener('keydown', onKey, true); window.removeEventListener('wheel', onWheel) }
  }, [])
}

/* ── Menu contextuel global ── */
function useGlobalContextMenu() {
  const tabs = useTabs()
  const prefs = usePrefs()
  const { run, shortcutOf, toggleFavorite, openWindow } = useCommands()
  const env = useRef<CtxEnv>(null as any)
  env.current = { tabs, prefs, run, shortcut: shortcutOf, toggleFavorite, openWindow }
  useEffect(() => installGlobalContextMenu(() => env.current), [])
}

/* ── Ctrl+clic / clic molette sur un lien interne → nouvel onglet ── */
function useLinkInterceptors() {
  const tabs = useTabs()
  const ref = useRef(tabs)
  ref.current = tabs
  useEffect(() => {
    const handle = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.('a[href]') as HTMLAnchorElement | null
      if (!a || a.hasAttribute('download')) return
      const href = a.getAttribute('href') || ''
      if (!href.startsWith('/app')) return
      if (e.ctrlKey || e.metaKey || e.button === 1 || a.target === '_blank') {
        e.preventDefault(); e.stopPropagation()
        ref.current.openTab(href, { background: !e.shiftKey, forceNew: false })
      }
    }
    const noAutoscroll = (e: MouseEvent) => { if (e.button === 1 && (e.target as HTMLElement).closest?.('a[href]')) e.preventDefault() }
    document.addEventListener('click', handle, true)
    document.addEventListener('auxclick', handle, true)
    document.addEventListener('mousedown', noAutoscroll, true)
    return () => { document.removeEventListener('click', handle, true); document.removeEventListener('auxclick', handle, true); document.removeEventListener('mousedown', noAutoscroll, true) }
  }, [])
}

/* ── Démarrage : zoom, tray, événements natifs, mises à jour ── */
function useDesktopBoot() {
  const tabs = useTabs()
  const ref = useRef(tabs)
  ref.current = tabs
  useEffect(() => {
    void splashStatus('Préparation des onglets…', 80)
    const p = getPrefs()
    applyZoom(p.zoom)
    callRust('set_close_to_tray', { enabled: p.closeToTray })
    if (p.alwaysOnTop) win.setAlwaysOnTop(true)
    let un: (() => void) | undefined
    if (isTauri) listen<string>('desktop:navigate', (e) => ref.current.openOrFocus(e.payload)).then((u) => (un = u))
    const t = setTimeout(() => checkForUpdates(true), 8000)

    // Interface montée : on ferme le launcher après le premier rendu…
    requestAnimationFrame(() => requestAnimationFrame(() => {
      appReady()
      // …puis on précharge les chunks, UN par créneau d'inactivité :
      // onglets restaurés → récents → favoris → reste de la navigation.
      setTimeout(() => {
        const prefs = getPrefs()
        warmChunks([
          ...ref.current.tabs.map((x) => x.path),
          ...prefs.recent,
          ...prefs.favorites,
          ...NAV.filter((n) => !n.hidden).map((n) => n.path),
        ])
      }, 1200)
    }))
    return () => { un?.(); clearTimeout(t) }
  }, [])

  const active = tabs.active
  useEffect(() => { document.title = `${resolveNav(active.path).label} — RH Manager` }, [active.path])
}

/* ── Badges + notifications natives ── */
function useBadges() {
  useEffect(() => {
    let alive = true
    let timer: number | undefined
    let inflight = false
    let prevN: number | null = null
    let prevM: number | null = null

    const tick = async () => {
      if (inflight) return
      inflight = true
      try {
        const b = await fetchBadges()
        if (!alive) return
        const cur = badgeStore.get()
        const notifs = b.notifs ?? cur.notifs
        const mails = b.mails ?? cur.mails

        if (notifs !== cur.notifs || mails !== cur.mails) {
          badgeStore.set({ notifs, mails })
          callRust('set_tray_badge', { unread: notifs + mails })
        }

        const idle = document.hidden || !document.hasFocus()
        if (getPrefs().nativeNotifs && idle) {
          if (prevN !== null && notifs > prevN) {
            const last = await notifGenList({ non_lu_only: true, limit: 1 }).catch(() => null)
            const it = last?.notifications?.[0]
            notifyNative(it?.titre || 'RH Manager', it?.corps || `${notifs - prevN} nouvelle(s) notification(s)`)
          }
          if (prevM !== null && mails > prevM) notifyNative('RH Manager', `${mails - prevM} nouveau(x) message(s)`)
        }
        prevN = notifs; prevM = mails
      } catch { /* réseau : on réessaie au prochain cycle */ }
      finally { inflight = false }
    }

    const schedule = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(async () => { await tick(); if (alive) schedule() }, document.hidden ? 120_000 : 45_000)
    }
    const onVis = () => { if (!document.hidden) { void tick(); schedule() } }

    void tick(); schedule()
    document.addEventListener('visibilitychange', onVis)
    return () => { alive = false; window.clearTimeout(timer); document.removeEventListener('visibilitychange', onVis) }
  }, [])
}


function ShellInner() {
  const prefs = usePrefs()
  const { entreprise } = useAuth()
  const tabs = useTabs()
  useUsageTracker(entreprise?.id, () => resolveNav(tabs.active.path).id)
  useGlobalKeys()
  useGlobalContextMenu()
  useLinkInterceptors()
  useDesktopBoot()
  useBadges()

  return (
    <div className="dk-root h-screen w-screen flex flex-col bg-ink-50 overflow-hidden">
      {!prefs.zen && <TitleBar />}
      <div
        className="flex flex-1 min-h-0"
        style={{
          paddingRight: 'var(--chat-side-offset, 0px)',
          transition: 'var(--chat-side-transition, padding-right 200ms cubic-bezier(0.23, 1, 0.32, 1))',
        }}
      >
        {!prefs.zen && <Sidebar />}
        <div className="flex-1 min-w-0 flex flex-col">
          {!prefs.zen && <TabBar />}
          {/* transform → les éléments « fixed » des pages restent confinés à cette zone */}
          <div className="dk-main relative flex-1 min-h-0" style={{ transform: 'translateZ(0)' }}>
            <TabHost />
            <FindBar />
          </div>
        </div>
      </div>
      {!prefs.zen && prefs.statusbar && <StatusBar />}
      {prefs.zen && (
        <button onClick={() => setPrefs({ zen: false })} className="dk-chrome fixed top-2 end-3 z-[90] h-7 px-3 rounded-full bg-ink-900/80 text-white text-[11px] inline-flex items-center gap-1.5 opacity-30 hover:opacity-100 transition-opacity">
          <EyeOff className="h-3 w-3" />{" "}{tt("Quitter le mode zen")}</button>
      )}
      <CallOverlay />
      <CommandPalette />
      <ShortcutsDialog />
      <SettingsDialog />
      <AboutDialog />
      <ContextMenuHost />
      <ResizeHandles />
      {entreprise && windowLabel === 'main' && <ChatWidget key={entreprise.id} />}
    </div>
  )
}

export default function DesktopShell() {
  return (
    <TabsProvider>
      <CallProvider>
        <CommandsProvider>
          <ShellInner />
        </CommandsProvider>
      </CallProvider>
    </TabsProvider>
  )
}