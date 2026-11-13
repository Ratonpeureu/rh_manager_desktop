import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { Plus, X, Pin, Loader2 } from 'lucide-react'
import { useTabs, type Tab } from './TabsContext'
import { resolveNav } from './nav'
import { tabRoutes } from './routes'
import { PaneBoundary, showContextMenu } from './ui'
import { useCommands } from './commands'
import { TabActiveProvider, TabSignalProvider } from './tabActive'
import { preloadIntent } from './preload'
import { tt } from '@/i18n/translate';

/** Un onglet inactif depuis plus de 10 min est démonté (chemin + scroll conservés). */
const HIBERNATE_AFTER_MS = 10 * 60_000
const SWEEP_EVERY_MS = 60_000
/** Scroll mémorisé hors React : survit à l'hibernation. Clé = `${tab.id}:${tab.reloadKey}`. */
const scrollStore = new Map<string, number>()

/* ═════════ Barre d'onglets ═════════ */
export function TabBar() {
  const tabs = useTabs()
  const { openWindow, toggleFavorite, run } = useCommands()
  const [dragIdx, setDragIdx] = useState<number | null>(null)
  const [overIdx, setOverIdx] = useState<number | null>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scroller.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [tabs.activeId, tabs.tabs.length])

  const menu = (t: Tab, i: number) => (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation()
    showContextMenu(e.clientX, e.clientY, [
      { label: tt("Fermer"), shortcut: 'Mod+W', icon: X, onClick: () => tabs.closeTab(t.id) },
      { label: tt("Fermer les autres"), onClick: () => tabs.closeOthers(t.id) },
      { label: tt("Fermer les onglets à droite"), disabled: i === tabs.tabs.length - 1, onClick: () => tabs.closeRight(t.id) },
      { type: 'separator' },
      { label: t.pinned ? tt("Désépingler") : tt("Épingler"), icon: Pin, onClick: () => tabs.togglePin(t.id) },
      { label: tt("Dupliquer"), onClick: () => tabs.duplicate(t.id) },
      { label: tt("Recharger"), onClick: () => tabs.reload(t.id) },
      { label: tt("Ouvrir dans une nouvelle fenêtre"), onClick: () => openWindow(t.path) },
      { label: tt("Ajouter aux favoris"), onClick: () => toggleFavorite(t.path.split('?')[0]) },
      { type: 'separator' },
      { label: tt("Rouvrir l'onglet fermé"), shortcut: 'Mod+Shift+T', onClick: () => tabs.reopen() },
    ])
  }

  return (
    <div className="dk-chrome h-[var(--tabbar)] flex items-end bg-ink-100/70 border-b border-ink-200">
      <div
        ref={scroller}
        className="flex items-end overflow-x-auto no-scrollbar min-w-0 h-full"
        onWheel={(e) => { if (scroller.current && Math.abs(e.deltaY) > Math.abs(e.deltaX)) scroller.current.scrollLeft += e.deltaY }}
      >
        {tabs.tabs.map((t, i) => {
          const n = resolveNav(t.path)
          const active = t.id === tabs.activeId
          return (
            <div
              key={t.id}
              data-active={active}
              draggable
              onDragStart={() => setDragIdx(i)}
              onDragOver={(e) => { e.preventDefault(); setOverIdx(i) }}
              onDragEnd={() => { if (dragIdx !== null && overIdx !== null) tabs.move(dragIdx, overIdx); setDragIdx(null); setOverIdx(null) }}
              onMouseEnter={() => preloadIntent(t.path)}
              onMouseDown={(e) => { if (e.button === 1) { e.preventDefault(); tabs.closeTab(t.id) } else if (e.button === 0) tabs.activate(t.id) }}
              onContextMenu={menu(t, i)}
              className={[
                'group relative h-[calc(var(--tabbar)-4px)] flex items-center gap-2 px-3 border border-b-0 rounded-t-md me-0.5 text-[12px] cursor-default transition-colors',
                t.pinned ? 'w-[44px] justify-center px-0' : 'min-w-[120px] max-w-[210px]',
                active ? 'bg-white border-ink-200 text-ink-900 font-semibold' : 'bg-transparent border-transparent text-ink-600 hover:bg-white/70',
                overIdx === i && dragIdx !== null && dragIdx !== i ? 'ring-2 ring-accent-400' : '',
              ].join(' ')}
              title={n.label}
            >
              {active && <span className="absolute inset-x-0 top-0 h-[2px] rounded-t bg-accent-500" />}
              <n.icon className="h-3.5 w-3.5 shrink-0" />
              {!t.pinned && <span className="flex-1 truncate">{n.label}</span>}
              {t.pinned ? <Pin className="absolute top-0.5 end-0.5 h-2.5 w-2.5 text-accent-600" /> : (
                <button
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={(e) => { e.stopPropagation(); tabs.closeTab(t.id) }}
                  className="h-4 w-4 rounded inline-flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-ink-200"
                  aria-label={tt("Fermer l'onglet")}
                ><X className="h-3 w-3" /></button>
              )}
            </div>
          )
        })}
      </div>
      <button onClick={() => run('tab.new')} className="h-7 w-7 mb-0.5 ms-1 inline-flex items-center justify-center rounded-md text-ink-600 hover:bg-white" title={tt("Nouvel onglet (Ctrl+T)")}>
        <Plus className="h-4 w-4" />
      </button>
      <div className="flex-1 h-full" onDoubleClick={() => run('tab.new')} data-ctx="tabbar" data-ctx-only="true" />
    </div>
  )
}

/* ═════════ Zone des onglets : un routeur mémoire par onglet ═════════ */
function PaneSpinner() {
  return <div className="h-full min-h-[300px] flex items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-ink-400" /></div>
}

function TabPane({ tab, active }: { tab: Tab; active: boolean }) {
  const { updatePath, registerRouter, reload } = useTabs()
  const router = useMemo(() => createMemoryRouter(tabRoutes, { initialEntries: [tab.path] }), []) // eslint-disable-line
  const ref = useRef<HTMLDivElement>(null)
  const scrollKey = `${tab.id}:${tab.reloadKey}`

  // Signal d'annulation lié à la durée de vie du pane (compatible StrictMode : recréé à la demande)
  const ctl = useRef<AbortController | null>(null)
  const getSignal = useCallback(() => {
    if (!ctl.current || ctl.current.signal.aborted) ctl.current = new AbortController()
    return ctl.current.signal
  }, [])
  useEffect(() => () => { ctl.current?.abort(); ctl.current = null }, [])

  useEffect(() => {
    registerRouter(tab.id, router)
    const unsub = router.subscribe((s) => updatePath(tab.id, s.location.pathname + s.location.search))
    return () => { unsub(); registerRouter(tab.id, null) }
  }, [router]) // eslint-disable-line

  useLayoutEffect(() => {
    if (active && ref.current) ref.current.scrollTop = scrollStore.get(scrollKey) ?? 0
  }, [active, scrollKey])

  return (
    <div
      ref={ref}
      data-tab-pane={tab.id}
      data-active={active}
      onScroll={(e) => { if (active && e.target === ref.current) scrollStore.set(scrollKey, ref.current!.scrollTop) }}
      className="absolute inset-0 overflow-y-auto overflow-x-hidden"
      style={{ display: active ? 'block' : 'none' }}
    >
      <div className="p-5 lg:p-6 pb-10">
        <PaneBoundary onReload={() => reload(tab.id)}>
          <Suspense fallback={<PaneSpinner />}>
            <TabActiveProvider value={active}>
              <TabSignalProvider value={getSignal}>
                {/* v7_startTransition : l'ancienne page reste visible jusqu'à ce que la nouvelle soit prête */}
                <RouterProvider router={router} future={{ v7_startTransition: true }} />
              </TabSignalProvider>
            </TabActiveProvider>
          </Suspense>
        </PaneBoundary>
      </div>
    </div>
  )
}

export function TabHost() {
  const { tabs, activeId } = useTabs()
  const mounted = useRef(new Set<string>())              // onglets actuellement montés
  const inactiveSince = useRef(new Map<string, number>()) // depuis quand un onglet n'est plus actif
  const activeRef = useRef(activeId)
  const [, bump] = useState(0)

  activeRef.current = activeId
  mounted.current.add(activeId) // un onglet hibernant se remonte dès qu'on l'active

  useEffect(() => {
    const ids = new Set(tabs.map((t) => t.id))
    for (const id of [...mounted.current]) if (!ids.has(id)) mounted.current.delete(id)
    for (const id of [...inactiveSince.current.keys()]) if (!ids.has(id)) inactiveSince.current.delete(id)
    inactiveSince.current.delete(activeId)
    const now = Date.now()
    for (const t of tabs) if (t.id !== activeId && !inactiveSince.current.has(t.id)) inactiveSince.current.set(t.id, now)
  }, [tabs, activeId])

  // Hibernation : on démonte l'arbre React des onglets inactifs depuis > 10 min.
  // Pour protéger un formulaire en cours de saisie, ajoute data-keep-alive sur son conteneur.
  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = Date.now()
      let changed = false
      for (const id of [...mounted.current]) {
        if (id === activeRef.current) continue
        const since = inactiveSince.current.get(id)
        if (since === undefined || now - since < HIBERNATE_AFTER_MS) continue
        if (document.querySelector(`[data-tab-pane="${id}"] [data-keep-alive]`)) continue
        mounted.current.delete(id)
        changed = true
      }
      if (changed) bump((n) => n + 1)
    }, SWEEP_EVERY_MS)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <>
      {tabs.filter((t) => mounted.current.has(t.id)).map((t) => (
        <TabPane key={`${t.id}:${t.reloadKey}`} tab={t} active={t.id === activeId} />
      ))}
    </>
  )
}