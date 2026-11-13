import { useRef, useState, useSyncExternalStore } from 'react'
import { ChevronDown, ChevronRight, Star, Search, Puzzle, Settings, PanelLeft } from 'lucide-react'
import { NAV, NAV_GROUPS, resolveNav, basePath, type NavItem } from './nav'
import { useTabs } from './TabsContext'
import { usePrefs, setPrefs, badgeStore } from './prefs'
import { showContextMenu } from './ui'
import { useCommands } from './commands'
import { formatCombo } from './shortcuts'
// import { useInstalledExtensions } from '@/front_extension_last_v/src/hooks/useInstalledExtensions'
// import { BrandMark } from '@/front_extension_last_v/src/components/BrandMark'
import { preloadIntent } from './preload'
import { tt } from '@/i18n/translate';

export function Sidebar() {
  const prefs = usePrefs()
  const tabs = useTabs()
  const { toggleFavorite, openWindow, run } = useCommands()
  const badges = useSyncExternalStore(badgeStore.subscribe, badgeStore.get)
  //const { items: installedExts } = useInstalledExtensions()
  const [filter, setFilter] = useState('')
  const dragging = useRef(false)

  const activeBase = basePath(tabs.active.path)
  const activeNavId = resolveNav(tabs.active.path).id
  const open = prefs.sidebarOpen
  const width = open ? prefs.sidebarWidth : 52

  const go = (n: NavItem, e: React.MouseEvent) => (e.ctrlKey || e.metaKey || e.button === 1 ? tabs.openTab(n.path, { forceNew: true, background: !e.shiftKey }) : tabs.openOrFocus(n.path))

  const menuFor = (n: NavItem) => (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation()
    const fav = prefs.favorites.includes(n.path)
    showContextMenu(e.clientX, e.clientY, [
      { label: tt("Ouvrir"), onClick: () => tabs.openOrFocus(n.path) },
      { label: tt("Ouvrir dans un nouvel onglet"), onClick: () => tabs.openTab(n.path, { forceNew: true }) },
      { label: tt("Ouvrir dans une nouvelle fenêtre"), onClick: () => openWindow(n.path) },
      { type: 'separator' },
      { label: fav ? tt("Retirer des favoris") : tt("Ajouter aux favoris"), icon: Star, onClick: () => toggleFavorite(n.path) },
    ])
  }

  const Row = ({ n }: { n: NavItem }) => {
    const isActive = n.id === activeNavId || (n.path === activeBase)
    const count = n.badge ? badges[n.badge === 'notifs' ? 'notifs' : 'mails'] : 0
    return (
      <button
        onClick={(e) => go(n, e)}
        onAuxClick={(e) => e.button === 1 && go(n, e)}
        onContextMenu={menuFor(n)}
        onMouseEnter={() => preloadIntent(n.path)}
        onFocus={() => preloadIntent(n.path)}
        title={open ? undefined : `${n.label}${n.shortcut ? ' (' + formatCombo(n.shortcut) + ')' : ''}`}
        className={[
          'relative w-full flex items-center gap-2.5 rounded-md text-[12.5px] transition-colors',
          open ? 'h-8 px-2.5' : 'h-9 justify-center',
          isActive ? 'font-semibold text-ink-900' : 'text-ink-600 hover:bg-ink-100 hover:text-ink-900',
        ].join(' ')}
        style={isActive ? { background: 'linear-gradient(180deg,#FFFDF2,#FFF8D6)', boxShadow: 'inset 0 0 0 1px #F5C518' } : undefined}
      >
        <n.icon className="h-4 w-4 shrink-0" strokeWidth={isActive ? 2.4 : 2} />
        {open && <span className="flex-1 truncate text-start">{n.label}</span>}
        {open && n.shortcut && !count && <span className="text-[10px] font-mono text-ink-400">{formatCombo(n.shortcut)}</span>}
        {count > 0 && (
          open
            ? <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">{count > 99 ? '99+' : count}</span>
            : <span className="absolute top-1 end-2 h-2 w-2 rounded-full bg-red-500" />
        )}
      </button>
    )
  }

  const q = filter.trim().toLowerCase()
  //const extItems = installedExts.filter((x) => !q || x.name.toLowerCase().includes(q))
  const visible = (n: NavItem) => !n.hidden && (!q || `${n.label} ${n.keywords ?? ''}`.toLowerCase().includes(q))
  const favItems = prefs.favorites.map((p) => NAV.find((n) => n.path === p)).filter(Boolean) as NavItem[]

  const startResize = (e: React.MouseEvent) => {
    e.preventDefault()
    dragging.current = true
    const move = (ev: MouseEvent) => { if (dragging.current) setPrefs({ sidebarWidth: Math.min(380, Math.max(200, ev.clientX)) }) }
    const up = () => { dragging.current = false; window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up) }
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup', up)
  }

  return (
    <aside className="dk-chrome relative shrink-0 flex flex-col bg-paper-plain border-e border-ink-200" style={{ width }}>
      <div className="flex items-center gap-1 p-2">
        <button onClick={() => run('view.sidebar')} className="h-8 w-8 inline-flex items-center justify-center rounded-md hover:bg-ink-100 text-ink-600" title={tt("Réduire / agrandir (Ctrl+B)")}>
          <PanelLeft className="h-4 w-4" />
        </button>
        {open && (
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-400" />
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') { const f = NAV.find(visible); if (f) { tabs.openOrFocus(f.path); setFilter('') } }
                if (e.key === 'Escape') setFilter('')
              }}
              placeholder={tt("Filtrer…")}
              className="w-full h-8 ps-7 pe-2 rounded-md border border-ink-200 bg-white text-[12px] outline-none focus:border-accent-500 select-text"
            />
          </div>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-2 pb-2 space-y-3 dk-scroll">
        {!q && favItems.length > 0 && (
          <div>
            {open && <div className="px-2 pb-1 label-micro flex items-center gap-1"><Star className="h-3 w-3" />{" "}{tt("Favoris")}</div>}
            <div className="space-y-0.5">{favItems.map((n) => <Row key={'f' + n.id} n={n} />)}</div>
          </div>
        )}
        {NAV_GROUPS.map((g) => {
          const items = NAV.filter((n) => n.group === g && visible(n))
          if (!items.length) return null
          const collapsed = open && !q && prefs.collapsedGroups[g]
          return (
            <div key={g}>
              {open ? (
                <button
                  onClick={() => setPrefs((p) => ({ collapsedGroups: { ...p.collapsedGroups, [g]: !p.collapsedGroups[g] } }))}
                  className="w-full px-2 pb-1 label-micro flex items-center gap-1 hover:text-ink-800"
                >
                  {collapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />} {g}
                </button>
              ) : <div className="my-1 mx-2 h-px bg-ink-200" />}
              {!collapsed && <div className="space-y-0.5">{items.map((n) => <Row key={n.id} n={n} />)}</div>}
            </div>
          )
        })}

        {/*
        {extItems.length > 0 && (
          <div>
            {open
              ? <div className="px-2 pb-1 label-micro flex items-center gap-1"><Puzzle className="h-3 w-3" /> Extensions installées</div>
              : <div className="my-1 mx-2 h-px bg-ink-200" />}
            <div className="space-y-0.5">
              {extItems.map((x) => {
                const path = `/app/extensions/${x.key}/ouvrir`
                const isActive = tabs.active.path.startsWith(`/app/extensions/${x.key}`)
                return (
                  <button
                    key={x.key}
                    onClick={(e) => (e.ctrlKey || e.metaKey ? tabs.openTab(path, { forceNew: true, background: !e.shiftKey }) : tabs.openOrFocus(path))}
                    title={open ? undefined : x.name}
                    className={[
                      'relative w-full flex items-center gap-2.5 rounded-md text-[12.5px] transition-colors',
                      open ? 'h-8 px-2.5' : 'h-9 justify-center',
                      isActive ? 'font-semibold text-ink-900' : 'text-ink-600 hover:bg-ink-100 hover:text-ink-900',
                    ].join(' ')}
                    style={isActive ? { background: 'linear-gradient(180deg,#FFFDF2,#FFF8D6)', boxShadow: 'inset 0 0 0 1px #F5C518' } : undefined}
                  >
                    <BrandMark slug={x.key} className="h-4 w-4 shrink-0" />
                    {open && <span className="flex-1 truncate text-start">{x.name}</span>}
                  </button>
                )
              })}
            </div>
          </div>
        )}
        */}


      </nav>

      <div className="p-2 border-t border-ink-200">
        <button onClick={() => run('settings.open')} className={['w-full h-8 flex items-center gap-2 rounded-md text-[12px] text-ink-600 hover:bg-ink-100', open ? 'px-2.5' : 'justify-center'].join(' ')}>
          <Settings className="h-4 w-4" />{open && <span>{tt("Préférences")}</span>}
        </button>
      </div>
      {open && <div onMouseDown={startResize} className="absolute top-0 end-[-2px] w-[5px] h-full cursor-col-resize hover:bg-accent-400/50 z-10" />}
    </aside>
  )
}