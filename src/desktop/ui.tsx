import { Component, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ErrorInfo, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import toast from 'react-hot-toast'
import {
  Check, ChevronRight, Copy, ExternalLink, Plus, RefreshCw, ArrowLeft, ArrowRight, Printer, Star, Download,
  Scissors, ClipboardPaste, Undo2, Redo2, Search, Table, FileSpreadsheet, User, IdCard, Pencil, Link2,Sparkles,
  AppWindow, Command, Clock, ZoomIn, ZoomOut, MousePointerClick, type LucideIcon,
} from 'lucide-react'
import { createStore } from './store'
import { formatCombo } from './shortcuts'
import type { TabsApi } from './TabsContext'
import { copyText, pasteText, openExternal, saveBlobNative, isTauri, callRust } from './platform'
import { tableRows, findBestTable, exportTableCsv } from './domActions'
import { openPalette, type Prefs } from './prefs'
import { resolveNav } from './nav'
import { askAssistant } from './assistantStore'
import { tt } from '@/i18n/translate';
/* ═════════ Types & store ═════════ */
export type MenuItem =
  | { type?: 'item'; label: string; icon?: LucideIcon; shortcut?: string; onClick?: () => void; disabled?: boolean; danger?: boolean; checked?: boolean; submenu?: MenuItem[] }
  | { type: 'separator' }
  | { type: 'label'; label: string }

const ctxStore = createStore<{ open: boolean; x: number; y: number; items: MenuItem[] }>({ open: false, x: 0, y: 0, items: [] })

function tidy(items: MenuItem[]): MenuItem[] {
  const out: MenuItem[] = []
  for (const it of items) {
    if (it.type === 'separator' && (!out.length || out[out.length - 1].type === 'separator')) continue
    out.push(it)
  }
  while (out.length && out[out.length - 1].type === 'separator') out.pop()
  return out
}
export const showContextMenu = (x: number, y: number, items: MenuItem[]) => {
  const clean = tidy(items)
  if (clean.length) ctxStore.set({ open: true, x, y, items: clean })
}
export const hideContextMenu = () => { if (ctxStore.get().open) ctxStore.set({ open: false }) }

/** À utiliser dans n'importe quel composant : <div onContextMenu={useContextMenu(() => [...])}> */
export function useContextMenu(build: () => MenuItem[]) {
  return (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    showContextMenu(e.clientX, e.clientY, build())
  }
}

/** Fournisseurs de menus personnalisés : <tr data-ctx="employe" data-id="42"> */
export const customProviders: Record<string, (el: HTMLElement, env: CtxEnv) => MenuItem[] | null> = {}
export const registerContextProvider = (kind: string, fn: (typeof customProviders)[string]) => { customProviders[kind] = fn }

/* ═════════ Composant ═════════ */
function Panel({ items, x, y, flipX, depth, onClose, onBack }: {
  items: MenuItem[]; x: number; y: number; flipX?: number; depth: number; onClose: () => void; onBack?: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ left: x, top: y })
  const [focus, setFocus] = useState(-1)
  const [sub, setSub] = useState<{ i: number; x: number; y: number; flipX: number } | null>(null)

  useLayoutEffect(() => {
    const r = ref.current!.getBoundingClientRect()
    let left = x + r.width > innerWidth - 4 ? (flipX ?? x) - r.width : x
    let top = y + r.height > innerHeight - 4 ? innerHeight - r.height - 4 : y
    setPos({ left: Math.max(4, left), top: Math.max(4, top) })
  }, [x, y, flipX])

  const actionable = items.map((it, i) => ((!it.type || it.type === 'item') && !(it as any).disabled ? i : -1)).filter((i) => i >= 0)

  const activate = (i: number, el?: HTMLElement) => {
    const it = items[i] as Extract<MenuItem, { label: string }> & { submenu?: MenuItem[] }
    if (!it || it.type === 'separator' || it.type === 'label') return
    if (it.submenu && el) {
      const r = el.getBoundingClientRect()
      setSub({ i, x: r.right - 2, y: r.top - 4, flipX: r.left + 2 })
    } else if ((it as any).onClick) { onClose(); setTimeout(() => (it as any).onClick(), 0) }
  }

  useEffect(() => {
    if (sub) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onBack ? onBack() : onClose(); return }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        const pos = actionable.indexOf(focus)
        const n = e.key === 'ArrowDown' ? (pos + 1) % actionable.length : (pos - 1 + actionable.length) % actionable.length
        setFocus(actionable[pos < 0 && e.key === 'ArrowUp' ? actionable.length - 1 : n])
      } else if (e.key === 'ArrowLeft' && onBack) { e.preventDefault(); onBack() }
      else if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
        if (focus < 0) return
        e.preventDefault()
        const row = ref.current?.querySelector<HTMLElement>(`[data-i="${focus}"]`)
        if (e.key === 'ArrowRight' && !(items[focus] as any).submenu) return
        activate(focus, row ?? undefined)
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  })

  return (
    <>
      <div
        ref={ref}
        data-ctx-menu
        className="dk-chrome fixed z-[1000] min-w-[230px] max-w-[320px] rounded-lg border border-ink-200 bg-white py-1 shadow-raise-lg text-[12.5px] animate-fade-in"
        style={{ left: pos.left, top: pos.top }}
        onContextMenu={(e) => e.preventDefault()}
      >
        {items.map((it, i) => {
          if (it.type === 'separator') return <div key={i} className="my-1 h-px bg-ink-150" />
          if (it.type === 'label') return <div key={i} className="px-3 pt-1.5 pb-1 label-micro">{it.label}</div>
          const Icon = it.icon
          return (
            <button
              key={i}
              data-i={i}
              disabled={it.disabled}
              onMouseEnter={(e) => { setFocus(i); it.submenu ? activate(i, e.currentTarget) : setSub(null) }}
              onClick={(e) => activate(i, e.currentTarget)}
              className={[
                'w-full flex items-center gap-2.5 px-3 h-8 text-start transition-colors',
                it.disabled ? 'opacity-40 cursor-not-allowed' : focus === i ? 'bg-accent-50' : '',
                it.danger ? 'text-danger' : 'text-ink-800',
              ].join(' ')}
            >
              <span className="w-4 shrink-0 flex justify-center">
                {it.checked ? <Check className="h-3.5 w-3.5" /> : Icon ? <Icon className="h-3.5 w-3.5 text-ink-500" /> : null}
              </span>
              <span className="flex-1 truncate">{it.label}</span>
              {it.shortcut && <span className="text-[10.5px] font-mono text-ink-400">{formatCombo(it.shortcut)}</span>}
              {it.submenu && <ChevronRight className="h-3.5 w-3.5 text-ink-400" />}
            </button>
          )
        })}
      </div>
      {sub && (
        <Panel
          items={(items[sub.i] as any).submenu}
          x={sub.x} y={sub.y} flipX={sub.flipX} depth={depth + 1}
          onClose={onClose} onBack={() => setSub(null)}
        />
      )}
    </>
  )
}

export function ContextMenuHost() {
  const s = useSyncExternalStore(ctxStore.subscribe, ctxStore.get)
  useEffect(() => {
    if (!s.open) return
    const down = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest('[data-ctx-menu]')) hideContextMenu() }
    const close = () => hideContextMenu()
    window.addEventListener('mousedown', down, true)
    window.addEventListener('blur', close)
    window.addEventListener('resize', close)
    window.addEventListener('wheel', close, { passive: true })
    return () => {
      window.removeEventListener('mousedown', down, true)
      window.removeEventListener('blur', close)
      window.removeEventListener('resize', close)
      window.removeEventListener('wheel', close)
    }
  }, [s.open])
  if (!s.open) return null
  return createPortal(<Panel items={s.items} x={s.x} y={s.y} depth={0} onClose={hideContextMenu} />, document.body)
}

/* ═════════ Résolveurs contextuels (selon l'endroit cliqué) ═════════ */
export interface CtxEnv {
  tabs: TabsApi
  prefs: Prefs
  run: (id: string) => void
  shortcut: (id: string) => string | undefined
  toggleFavorite: (path: string) => void
  openWindow: (path: string) => void
}

const EMP_RE = /^\/app\/employes\/([^/?#]+)(?:\/modifier)?/
function employeeIdOf(path: string): string | null {
  const m = EMP_RE.exec(path)
  if (m && m[1] !== 'nouveau') return decodeURIComponent(m[1])
  const q = /[?&](?:employe|emp)=([^&#]+)/.exec(path)
  return q ? decodeURIComponent(q[1]) : null
}

function employeeMenu(id: string, env: CtxEnv): MenuItem[] {
  return [
    { type: 'label', label: tt("Employé") },
    { label: tt("Ouvrir la fiche"), icon: User, onClick: () => env.tabs.openOrFocus(`/app/employes/${id}`) },
    { label: tt("Modifier la fiche"), icon: Pencil, onClick: () => env.tabs.openTab(`/app/employes/${id}/modifier`) },
    { label: tt("Générer son badge"), icon: IdCard, onClick: () => env.tabs.openTab(`/app/badge?emp=${id}`) },
    { label: tt("Aller au pointage"), icon: Clock, onClick: () => env.tabs.openOrFocus('/app/pointage') },
    { label: tt("Copier l'identifiant"), icon: Copy, onClick: () => { copyText(id); toast.success(tt("Identifiant copié")) } },
  ]
}

function editableMenu(el: HTMLInputElement | HTMLTextAreaElement): MenuItem[] {
  const ro = (el as any).readOnly || (el as any).disabled
  const hasSel = (el.selectionStart ?? 0) !== (el.selectionEnd ?? 0)
  const exec = (c: string) => () => { el.focus(); document.execCommand(c) }
  return [
    { label: tt("Annuler"), icon: Undo2, shortcut: 'Mod+Z', disabled: ro, onClick: exec('undo') },
    { label: tt("Rétablir"), icon: Redo2, shortcut: 'Mod+Y', disabled: ro, onClick: exec('redo') },
    { type: 'separator' },
    { label: tt("Couper"), icon: Scissors, shortcut: 'Mod+X', disabled: ro || !hasSel, onClick: async () => { await copyText(window.getSelection()?.toString() || el.value.slice(el.selectionStart ?? 0, el.selectionEnd ?? 0)); el.focus(); document.execCommand('delete') } },
    { label: tt("Copier"), icon: Copy, shortcut: 'Mod+C', disabled: !hasSel, onClick: () => copyText(el.value.slice(el.selectionStart ?? 0, el.selectionEnd ?? 0)) },
    { label: tt("Coller"), icon: ClipboardPaste, shortcut: 'Mod+V', disabled: ro, onClick: async () => { const t = await pasteText(); if (t) { el.focus(); document.execCommand('insertText', false, t) } } },
    { label: tt("Supprimer"), disabled: ro || !hasSel, onClick: () => { el.focus(); document.execCommand('delete') } },
    { type: 'separator' },
    { label: tt("Tout sélectionner"), shortcut: 'Mod+A', onClick: () => { el.focus(); (el as any).select?.() } },
  ]
}

function linkMenu(a: HTMLAnchorElement, env: CtxEnv): MenuItem[] {
  const url = new URL(a.href, location.href)
  const internal = url.origin === location.origin
  const path = url.pathname + url.search
  if (!internal) {
    return [
      { label: tt("Ouvrir dans le navigateur"), icon: ExternalLink, onClick: () => openExternal(a.href) },
      { label: tt("Copier l'adresse du lien"), icon: Link2, onClick: () => { copyText(a.href); toast.success(tt("Lien copié")) } },
    ]
  }
  if (a.hasAttribute('download')) return [{ label: tt("Enregistrer sous…"), icon: Download, onClick: () => a.click() }]
  if (!path.startsWith('/app')) return []
  const items: MenuItem[] = [
    { label: tt("Ouvrir"), icon: MousePointerClick, onClick: () => a.click() },
    { label: tt("Ouvrir dans un nouvel onglet"), icon: Plus, shortcut: 'Ctrl+clic', onClick: () => env.tabs.openTab(path, { forceNew: true }) },
    { label: tt("Ouvrir dans une nouvelle fenêtre"), icon: AppWindow, onClick: () => env.openWindow(path) },
    { label: tt("Copier le chemin"), icon: Link2, onClick: () => { copyText(path); toast.success(tt("Chemin copié")) } },
  ]
  const emp = employeeIdOf(path)
  if (emp) items.push({ type: 'separator' }, ...employeeMenu(emp, env))
  return items
}

function imageMenu(img: HTMLImageElement): MenuItem[] {
  const name = (img.alt || 'image').replace(/[^\w-]+/g, '_') + '.png'
  const getBlob = async () => (await fetch(img.currentSrc || img.src)).blob()
  return [
    { label: tt("Enregistrer l'image sous…"), icon: Download, onClick: async () => { try { const p = await saveBlobNative(await getBlob(), name); if (p) toast.success(tt("Image enregistrée")) } catch { toast.error(tt("Enregistrement impossible")) } } },
    { label: tt("Copier l'image"), icon: Copy, onClick: async () => { try { const b = await getBlob(); await navigator.clipboard.write([new ClipboardItem({ [b.type || 'image/png']: b })]); toast.success(tt("Image copiée")) } catch { toast.error(tt("Copie impossible")) } } },
  ]
}

function selectionMenu(sel: string): MenuItem[] {
  const short = sel.length > 28 ? sel.slice(0, 28) + '…' : sel
  return [
    { label: tt("Demander à Rubi"), icon: Sparkles, onClick: () => askAssistant(`À propos de ce texte :\n« ${sel.length > 1500 ? sel.slice(0, 1500) + '…' : sel} »\n\n`) },
    { label: tt("Copier"), icon: Copy, shortcut: 'Mod+C', onClick: () => copyText(sel) },
    { label: tt("Rechercher « {{short}} » dans l'application", { short }), icon: Search, onClick: () => openPalette(sel) },
    { label: tt("Rechercher « {{short}} » dans le web", { short }), icon: ExternalLink, onClick: () => openExternal('https://www.google.com/search?q=' + encodeURIComponent(sel)) },
  ]
}

function tableMenu(cell: HTMLTableCellElement): MenuItem[] {
  const row = cell.closest('tr') as HTMLTableRowElement | null
  const table = cell.closest('table') as HTMLTableElement | null
  if (!row || !table) return []
  const txt = (el: Element) => ((el as HTMLElement).innerText ?? el.textContent ?? '').replace(/\s+/g, ' ').trim()
  const col = cell.cellIndex
  const items: MenuItem[] = [
    { type: 'label', label: tt("Tableau") },
    { label: tt("Copier la cellule"), icon: Copy, onClick: () => { copyText(txt(cell)); toast.success(tt("Cellule copiée")) } },
    { label: tt("Copier la ligne"), icon: Copy, onClick: () => { copyText(Array.from(row.cells).map(txt).join('\t')); toast.success(tt("Ligne copiée")) } },
    { label: tt("Copier la colonne"), icon: Copy, onClick: () => { copyText(Array.from(table.rows).map((r) => (r.cells[col] ? txt(r.cells[col]) : '')).join('\n')); toast.success(tt("Colonne copiée")) } },
    { label: tt("Copier tout le tableau"), icon: Table, onClick: () => { copyText(tableRows(table).map((r) => r.join('\t')).join('\n')); toast.success(tt("Tableau copié")) } },
    { label: tt("Exporter le tableau en CSV…"), icon: FileSpreadsheet, onClick: () => exportTableCsv(table) },
  ]
  const a = row.querySelector<HTMLAnchorElement>('a[href^="/app"]')
  const btn = row.querySelector<HTMLElement>('button')
  if (a) items.splice(1, 0, { label: tt("Ouvrir l'élément"), icon: MousePointerClick, onClick: () => a.click() })
  else if (btn && /détail|ouvrir|voir/i.test(btn.textContent || '')) items.splice(1, 0, { label: tt("Ouvrir l'élément"), icon: MousePointerClick, onClick: () => btn.click() })
  return items
}

function pageMenu(env: CtxEnv): MenuItem[] {
  const path = env.tabs.active.path
  const fav = env.prefs.favorites.includes(path.split('?')[0])
  const sc = env.shortcut
  return [
    { label: tt("Retour"), icon: ArrowLeft, shortcut: sc('nav.back'), onClick: () => env.run('nav.back') },
    { label: tt("Avance"), icon: ArrowRight, shortcut: sc('nav.forward'), onClick: () => env.run('nav.forward') },
    { label: tt("Actualiser les données"), icon: RefreshCw, shortcut: sc('page.refresh'), onClick: () => env.run('page.refresh') },
    { type: 'separator' },
    { label: fav ? tt("Retirer des favoris") : tt("Ajouter aux favoris"), icon: Star, shortcut: sc('page.favorite'), onClick: () => env.toggleFavorite(path.split('?')[0]) },
    { label: tt("Dupliquer l'onglet"), icon: Copy, onClick: () => env.run('tab.duplicate') },
    { label: tt("Ouvrir dans une nouvelle fenêtre"), icon: AppWindow, shortcut: sc('window.new'), onClick: () => env.run('window.new') },
    { type: 'separator' },
    { label: tt("Imprimer…"), icon: Printer, shortcut: sc('page.print'), onClick: () => env.run('page.print') },
    { label: tt("Exporter le tableau en CSV…"), icon: FileSpreadsheet, shortcut: sc('export.csv'), disabled: !findBestTable(), onClick: () => env.run('export.csv') },
    { type: 'separator' },
    { label: tt("Zoom"), icon: ZoomIn, submenu: [
      { label: tt("Agrandir"), icon: ZoomIn, shortcut: sc('view.zoomIn'), onClick: () => env.run('view.zoomIn') },
      { label: tt("Réduire"), icon: ZoomOut, shortcut: sc('view.zoomOut'), onClick: () => env.run('view.zoomOut') },
      { label: tt("Taille réelle"), shortcut: sc('view.zoomReset'), onClick: () => env.run('view.zoomReset') },
    ] },
    { label: tt("Palette de commandes…"), icon: Command, shortcut: sc('palette.open'), onClick: () => env.run('palette.open') },
    ...(import.meta.env.DEV ? ([{ label: tt("Inspecter"), onClick: () => callRust('toggle_devtools') }] as MenuItem[]) : []),
  ]
}

export function buildContextItems(e: MouseEvent, env: CtxEnv): MenuItem[] {
  const target = e.target as HTMLElement
  const groups: MenuItem[][] = []
  const push = (g?: MenuItem[] | null) => { if (g && g.length) groups.push(g) }

  const custom = target.closest<HTMLElement>('[data-ctx]')

  if (custom) {
    const kind = custom.dataset.ctx!
    push(customProviders[kind]?.(custom, env) ?? (kind === 'employe' && custom.dataset.id ? employeeMenu(custom.dataset.id, env) : null))
    // data-ctx-only="true" : on n'affiche QUE le menu de cet élément (barre de titre, zone vide des onglets)
    if (custom.dataset.ctxOnly === 'true') return groups.flat()
  }
  const editable = target.closest<HTMLElement>('input:not([type=checkbox]):not([type=radio]):not([type=range]), textarea')
  if (editable) push(editableMenu(editable as HTMLInputElement))
  const link = target.closest<HTMLAnchorElement>('a[href]')
  if (link) push(linkMenu(link, env))
  const img = target.closest('img') as HTMLImageElement | null
  if (img) push(imageMenu(img))
  const sel = window.getSelection()?.toString().trim()
  if (sel && !editable) push(selectionMenu(sel))
  const cell = target.closest('td,th') as HTMLTableCellElement | null
  if (cell && !editable) push(tableMenu(cell))
  if (!editable) push(pageMenu(env))

  const out: MenuItem[] = []
  groups.forEach((g, i) => { if (i) out.push({ type: 'separator' }); out.push(...g) })
  return out
}

export function installGlobalContextMenu(getEnv: () => CtxEnv) {
  const handler = (e: MouseEvent) => {
    if (e.defaultPrevented) return
    const t = e.target as HTMLElement
    if (t.closest('[data-native-ctx]')) return
    e.preventDefault()
    showContextMenu(e.clientX, e.clientY, buildContextItems(e, getEnv()))
  }
  document.addEventListener('contextmenu', handler)
  return () => document.removeEventListener('contextmenu', handler)
}


/* ═════════ Garde-fou d'erreur par onglet ═════════ */
export class PaneBoundary extends Component<{ children: ReactNode; onReload: () => void }, { err: Error | null }> {
  state = { err: null as Error | null }

  static getDerivedStateFromError(err: unknown) {
    if (err instanceof Error) return { err }
    let msg = 'Erreur inconnue'
    try { msg = typeof err === 'string' ? err : JSON.stringify(err) } catch {}
    return { err: new Error(msg) }
  }

  componentDidCatch(err: unknown, info: ErrorInfo) {
    console.error('[PaneBoundary]', err, info.componentStack)
  }

  render() {
    const { err } = this.state
    if (!err) return this.props.children
    return (
      <div className="py-20 text-center">
        <h2 className="font-display text-2xl text-ink-900">{tt("Cette page a rencontré une erreur")}</h2>
        <p className="text-sm text-danger mt-3 max-w-xl mx-auto break-words select-text">{err.message || tt("Erreur sans message")}</p>
        {err.stack && (
          <details className="mt-3 max-w-2xl mx-auto text-start">
            <summary className="text-[11px] text-ink-500 cursor-default">{tt("Détails techniques")}</summary>
            <pre className="mt-2 max-h-56 overflow-auto rounded-md border border-ink-200 bg-white p-3 text-[10.5px] text-ink-600 select-text whitespace-pre-wrap">{err.stack}</pre>
          </details>
        )}
        <button className="btn-accent mt-5" onClick={this.props.onReload}>{tt("Recharger l'onglet")}</button>
      </div>
    )
  }
}





