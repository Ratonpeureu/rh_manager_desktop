import { useEffect, useRef, useState } from 'react'
import { Bell, Minus, Square, Copy as Restore, X, Search, ChevronDown, User, Settings, CreditCard, LogOut,Sparkles } from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { useCommands } from './commands'
import { useTabs } from './TabsContext'
import { win } from './platform'
import { badgeStore, openPalette } from './prefs'
import { useSyncExternalStore } from 'react'
import { formatCombo } from './shortcuts'
import { showContextMenu } from './ui'
import { windowMenu } from './contextProviders'
import { usePrefs } from './prefs'
import logoUrl from '@/assets/logo.webp'
import { assistantUI } from './assistantStore'
import { tt } from '@/i18n/translate';

export function WindowControls() {
  const [max, setMax] = useState(false)
  useEffect(() => {
    let un: (() => void) | undefined
    const sync = () => win.isMaximized().then(setMax)
    sync()
    win.onResized(sync).then((u) => (un = u))
    return () => un?.()
  }, [])
  const btn = 'h-full w-[46px] inline-flex items-center justify-center text-ink-700 hover:bg-ink-100 transition-colors'
  return (
    <div className="flex h-full shrink-0">
      <button className={btn} onClick={() => win.minimize()} aria-label={tt("Réduire")}><Minus className="h-3.5 w-3.5" /></button>
      <button className={btn} onClick={() => win.toggleMaximize()} aria-label={tt("Agrandir")}>
        {max ? <Restore className="h-3 w-3" /> : <Square className="h-3 w-3" />}
      </button>
      <button className={btn + ' hover:!bg-red-600 hover:!text-white'} onClick={() => win.close()} aria-label={tt("Fermer")}><X className="h-4 w-4" /></button>
    </div>
  )
}

const Logo = () => (
  <img src={logoUrl} alt={tt("RH Manager")} draggable={false} className="h-[18px] w-[18px] shrink-0 object-contain" />
)

export function GuestTitleBar() {
  return (
    <div className="dk-chrome h-[var(--titlebar)] flex items-center bg-white border-b border-ink-200 z-[80] relative" data-tauri-drag-region onDoubleClick={() => win.toggleMaximize()}>
      <div className="flex items-center gap-2 ps-3 flex-1 pointer-events-none"><Logo /><span className="text-[12px] font-semibold text-ink-700">{tt("RH Manager")}</span></div>
      <WindowControls />
    </div>
  )
}

const MENUS: { label: string; items: (string | '-')[] }[] = [
  { label: tt("Fichier"), items: ['tab.new', 'window.new', '-', 'tab.close', 'tab.reopen', '-', 'page.print', 'export.csv', '-', 'settings.open', '-', 'window.hide', 'auth.logout', 'app.quit'] },
  { label: tt("Édition"), items: ['edit.undo', 'edit.redo', '-', 'edit.cut', 'edit.copy', 'edit.paste', 'edit.selectAll', '-', 'edit.find'] },
  { label: tt("Affichage"), items: ['view.sidebar', 'view.statusbar', 'view.zen', '-', 'view.zoomIn', 'view.zoomOut', 'view.zoomReset', '-', 'window.fullscreen', 'window.alwaysOnTop', '-', 'page.refresh', 'page.reload', 'view.devtools'] },
  { label: tt("Aller à"), items: ['palette.goto', 'palette.tabs', 'palette.employee', '-', 'nav.dashboard', 'nav.pointage', 'nav.employes', 'nav.conges', 'nav.paie', 'nav.calendrier', 'nav.emails', 'nav.notifications', 'nav.visio', '-', 'nav.back', 'nav.forward'] },
  { label: tt("Actions"), items: ['action.newEmployee', 'action.compose', 'action.newMeeting', 'action.newEvent', 'action.quickPunch', '-', 'action.newRequest', 'action.newSanction', '-', 'page.favorite', 'page.copyPath'] },
  { label: tt("Fenêtre"), items: ['tab.next', 'tab.prev', 'tab.pin', 'tab.duplicate', 'tab.closeOthers', 'tab.closeAll', '-', 'window.minimize', 'window.maximize'] },
  { label: tt("Aide"), items: ['assistant.toggle', 'assistant.page', 'assistant.mascot', '-', 'help.shortcuts', 'palette.open', 'help.docs', '-', 'update.check', 'help.about'] },
]

function MenuBar() {
  const { byId, run, shortcutOf } = useCommands()
  const [open, setOpen] = useState<number | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (open === null) return
    const down = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(null) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null) }
    window.addEventListener('mousedown', down)
    window.addEventListener('keydown', key)
    return () => { window.removeEventListener('mousedown', down); window.removeEventListener('keydown', key) }
  }, [open])

  return (
    <div ref={ref} className="flex items-center h-full">
      {MENUS.map((m, i) => (
        <div key={m.label} className="relative h-full flex items-center">
          <button
            onMouseDown={(e) => { e.preventDefault(); setOpen(open === i ? null : i) }}
            onMouseEnter={() => open !== null && setOpen(i)}
            className={['h-7 px-2.5 rounded text-[12px] font-medium', open === i ? 'bg-ink-100 text-ink-900' : 'text-ink-700 hover:bg-ink-100'].join(' ')}
          >{m.label}</button>
          {open === i && (
            <div className="absolute start-0 top-full mt-0.5 min-w-[270px] rounded-lg border border-ink-200 bg-white py-1 shadow-raise-lg z-[300]">
              {m.items.map((id, k) => {
                if (id === '-') return <div key={k} className="my-1 h-px bg-ink-150" />
                const c = byId.get(id)
                if (!c) return null
                const disabled = !!c.when && !c.when()
                const Icon = c.icon
                return (
                  <button
                    key={id}
                    disabled={disabled}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => { setOpen(null); setTimeout(() => run(id), 0) }}
                    className="w-full flex items-center gap-2.5 px-3 h-8 text-start text-[12.5px] text-ink-800 hover:bg-accent-50 disabled:opacity-40"
                  >
                    <span className="w-4">{Icon && <Icon className="h-3.5 w-3.5 text-ink-500" />}</span>
                    <span className="flex-1 truncate">{c.title.replace(/^Aller à : /, '')}</span>
                    <span className="text-[10.5px] font-mono text-ink-400">{formatCombo(shortcutOf(id))}</span>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

export function TitleBar() {
  const { entreprise, logout } = useAuth()
  const tabs = useTabs()
  const { run, shortcutOf } = useCommands()
  const notifs = useSyncExternalStore(badgeStore.subscribe, () => badgeStore.get().notifs)
  const aiUnread = useSyncExternalStore(assistantUI.subscribe, () => assistantUI.get().unread)

  const prefs = usePrefs()
  const openWindowMenu = (e: React.MouseEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
    showContextMenu(r.left, r.bottom + 2, windowMenu({ run, shortcut: shortcutOf, alwaysOnTop: prefs.alwaysOnTop }))
  }

  const userMenu = (e: React.MouseEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
    showContextMenu(r.right - 230, r.bottom + 4, [
      { type: 'label', label: entreprise?.nom || entreprise?.email || tt("Compte") },
      { label: tt("Profil entreprise"), icon: User, onClick: () => tabs.openOrFocus('/app/profil') },
      { label: tt("Paramètres entreprise"), icon: Settings, onClick: () => tabs.openOrFocus('/app/parametres') },
      { label: tt("Abonnement"), icon: CreditCard, onClick: () => tabs.openOrFocus('/app/abonnement') },
      { label: tt("Préférences du logiciel"), icon: Settings, shortcut: shortcutOf('settings.open'), onClick: () => run('settings.open') },
      { type: 'separator' },
      { label: tt("Se déconnecter"), icon: LogOut, danger: true, onClick: () => { logout(); window.location.replace('/login') } },
    ])
  }

  return (
    <div className="dk-chrome h-[var(--titlebar)] flex items-center bg-white border-b border-ink-200 z-[80] relative" data-tauri-drag-region onDoubleClick={(e) => { if ((e.target as HTMLElement).hasAttribute('data-tauri-drag-region')) win.toggleMaximize() }}>
      <button onClick={openWindowMenu} className="h-full ps-3 pe-2 flex items-center hover:bg-ink-100 transition-colors" title={tt("Menu de la fenêtre")}>
        <Logo />
      </button>
      <MenuBar />
      <div className="flex-1 h-full flex items-center justify-center px-4" data-tauri-drag-region data-ctx="window" data-ctx-only="true">
        <button
          onClick={() => openPalette('')}
          className="h-7 w-full max-w-[460px] inline-flex items-center gap-2 px-3 rounded-md border border-ink-200 bg-ink-50 text-[12px] text-ink-500 hover:bg-white hover:border-ink-300 transition-colors"
        >
          <Search className="h-3.5 w-3.5" />
          <span className="flex-1 text-start truncate">{tt("Rechercher une page, un employé, une commande…")}</span>
          <span className="font-mono text-[10.5px] text-ink-400">{formatCombo('Mod+K')}</span>
        </button>
      </div>
      <button onClick={() => run('assistant.toggle')} className="relative h-7 w-8 me-0.5 inline-flex items-center justify-center rounded hover:bg-ink-100 text-ink-700" title={tt("Assistant IA ({{formatCombo}})", { formatCombo: formatCombo(shortcutOf('assistant.toggle')) })}>
        <Sparkles className="h-4 w-4" />
        {aiUnread > 0 && <span className="absolute top-0 end-0 min-w-[15px] h-[15px] px-1 rounded-full bg-accent-500 text-ink-900 text-[9px] font-bold flex items-center justify-center">{aiUnread > 9 ? '9+' : aiUnread}</span>}
      </button>
      <button onClick={() => tabs.openOrFocus('/app/notifications')} className="relative h-7 w-8 me-1 inline-flex items-center justify-center rounded hover:bg-ink-100 text-ink-700" title={tt("Notifications")}>
        <Bell className="h-4 w-4" />
        {notifs > 0 && <span className="absolute top-0 end-0 min-w-[15px] h-[15px] px-1 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">{notifs > 99 ? '99+' : notifs}</span>}
      </button>
      <button onClick={userMenu} className="h-7 me-2 ps-1 pe-2 inline-flex items-center gap-1.5 rounded hover:bg-ink-100">
        <span className="h-5 w-5 rounded-full bg-ink-900 text-accent-400 text-[10px] font-bold flex items-center justify-center">{(entreprise?.nom?.[0] || 'E').toUpperCase()}</span>
        <span className="text-[12px] font-medium text-ink-800 max-w-[120px] truncate hidden lg:inline">{entreprise?.nom || tt("Entreprise")}</span>
        <ChevronDown className="h-3 w-3 text-ink-400" />
      </button>
      <WindowControls />
    </div>
  )
}