import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Search, User, CornerDownLeft, type LucideIcon } from 'lucide-react'
//import { getEmployes } from '@/lib/api_routes/emp_api'
import { queryClient } from '@/lib/queryClient'
import { employesQuery } from '@/lib/queries'
import { preloadIntent } from './preload'

import { useUI, uiStore, usePrefs } from './prefs'
import { useCommands } from './commands'
import { useTabs } from './TabsContext'
import { NAV, resolveNav } from './nav'
import { formatCombo } from './shortcuts'
import { tt } from '@/i18n/translate';

interface Entry {
  key: string; title: string; hint?: string; group: string; icon: LucideIcon; shortcut?: string;path?: string
  haystack: string; run: (m: { shift: boolean; alt: boolean }) => void
}

const strip = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
function score(q: string, text: string) {
  if (!q) return 1
  const t = strip(text), s = strip(q)
  if (t === s) return 1000
  const idx = t.indexOf(s)
  if (idx >= 0) return 600 - Math.min(idx, 200) + (idx === 0 ? 150 : 0)
  let i = 0, sc = 0, last = -2
  for (let k = 0; k < t.length && i < s.length; k++) {
    if (t[k] === s[i]) { sc += last === k - 1 ? 8 : 3; last = k; i++ }
  }
  return i === s.length ? sc : 0
}

async function loadEmployees() {
  const r = await queryClient.fetchQuery(employesQuery(true)).catch(() => [])
  return Array.isArray(r) ? r : []
}

export function CommandPalette() {
  const ui = useUI()
  const prefs = usePrefs()
  const tabs = useTabs()
  const { commands, run, shortcutOf } = useCommands()
  const [q, setQ] = useState('')
  const [idx, setIdx] = useState(0)
  const [emps, setEmps] = useState<any[]>([])
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (ui.palette) { setQ(ui.paletteQuery); setIdx(0); setTimeout(() => inputRef.current?.focus(), 0) }
  }, [ui.palette])

  const mode = ['>', '@', '#'].includes(q[0]) ? q[0] : ''
  const term = (mode ? q.slice(1) : q).trim()
  useEffect(() => { if (ui.palette && mode === '@') loadEmployees().then(setEmps) }, [ui.palette, mode])

  const close = () => uiStore.set({ palette: false })

  const entries = useMemo<Entry[]>(() => {
    const pages: Entry[] = NAV.filter((n) => !n.hidden).map((n) => ({
      key: 'p:' + n.id, h: n.path, title: n.label, group: 'Pages', icon: n.icon, shortcut: n.shortcut, hint: n.group,
      haystack: `${n.label} ${n.keywords ?? ''} ${n.group}`,
      run: (m) => (m.shift ? tabs.openTab(n.path, { forceNew: true }) : tabs.openOrFocus(n.path)),
    }))
    const cmds: Entry[] = commands.filter((c) => !c.hidden && (!c.when || c.when())).map((c) => ({
      key: 'c:' + c.id, title: c.title, group: 'Commandes', icon: c.icon ?? Search, shortcut: shortcutOf(c.id), hint: c.group,
      haystack: `${c.title} ${c.keywords ?? ''} ${c.group}`, run: () => run(c.id),
    }))
    const tabEntries: Entry[] = tabs.tabs.map((t, i) => {
      const n = resolveNav(t.path)
      return { key: 't:' + t.id, title: n.label, path: t.path, hint: t.path, group: 'Onglets ouverts', icon: n.icon, shortcut: i < 9 ? `Mod+${i + 1}` : undefined,
        haystack: `${n.label} ${t.path}`, run: () => tabs.activate(t.id) }
    })
    if (mode === '>') return cmds
    if (mode === '#') return tabEntries
    if (mode === '@') {
      return emps.map((e: any) => ({
        key: 'e:' + e.id, group: 'Employés', icon: User,
        title: `${e.prenom ?? ''} ${e.nom ?? ''}`.trim() || String(e.id),
        hint: [e.matricule, e.poste].filter(Boolean).join(' · ') + '   ↵ fiche · Alt+↵ badge · Maj+↵ nouvel onglet',
        haystack: `${e.prenom} ${e.nom} ${e.matricule} ${e.poste} ${e.email}`,
        run: (m) => {
          const p = m.alt ? `/app/badge?emp=${e.id}` : `/app/employes/${e.id}`
          m.shift ? tabs.openTab(p, { forceNew: true }) : tabs.openOrFocus(p)
        },
      }))
    }
    if (!term) {
      const recent: Entry[] = prefs.recent.slice(0, 6).map((p) => {
        const n = resolveNav(p)
        return { key: 'r:' + p, title: n.label,path: p, hint: p, group: 'Récents', icon: n.icon, haystack: n.label, run: () => tabs.openOrFocus(p) }
      })
      const freq = prefs.recentCommands.map((id) => cmds.find((c) => c.key === 'c:' + id)).filter(Boolean).slice(0, 5) as Entry[]
      return [...recent, ...freq.map((e) => ({ ...e, group: 'Commandes récentes' })), ...tabEntries.map((e) => ({ ...e })), ...pages]
    }
    return [...tabEntries, ...pages, ...cmds]
  }, [mode, term, commands, tabs, prefs.recent, prefs.recentCommands, emps])

  const shown = useMemo(() => {
    if (!term) return entries.slice(0, 80)
    return entries
      .map((e) => ({ e, s: score(term, e.haystack) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 60)
      .map((x) => x.e)
  }, [entries, term])

  useEffect(() => setIdx(0), [q])
  useEffect(() => { listRef.current?.querySelector(`[data-idx="${idx}"]`)?.scrollIntoView({ block: 'nearest' }) }, [idx])

  if (!ui.palette) return null

  const choose = (e: Entry | undefined, ev: { shiftKey: boolean; altKey: boolean }) => {
    if (!e) return
    close()
    setTimeout(() => e.run({ shift: ev.shiftKey, alt: ev.altKey }), 0)
  }

  let lastGroup = ''
  return createPortal(
    <div className="dk-chrome fixed inset-0 z-[200] flex items-start justify-center pt-[12vh] bg-ink-900/35 backdrop-blur-[2px] animate-fade-in" onMouseDown={close}>
      <div className="w-[640px] max-w-[92vw] rounded-xl border border-ink-200 bg-white shadow-raise-lg overflow-hidden" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 px-4 h-12 border-b border-ink-200">
          <Search className="h-4 w-4 text-ink-400" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={tt("Page, commande…   (> commandes · @ employés · # onglets)")}
            className="flex-1 bg-transparent outline-none text-[14px] text-ink-900 placeholder:text-ink-400 select-text"
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setIdx((i) => Math.min(shown.length - 1, i + 1)) }
              else if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => Math.max(0, i - 1)) }
              else if (e.key === 'Enter') { e.preventDefault(); choose(shown[idx], e) }
              else if (e.key === 'Escape') { e.preventDefault(); close() }
              else if (e.key === 'Backspace' && q.length === 1 && mode) setQ('')
            }}
          />
          {mode && <span className="tag-accent">{mode === '>' ? tt("Commandes") : mode === '@' ? tt("Employés") : tt("Onglets")}</span>}
        </div>
        <div ref={listRef} className="max-h-[52vh] overflow-y-auto py-1">
          {shown.length === 0 && <div className="py-10 text-center text-sm text-ink-500">{mode === '@' && !emps.length ? tt("Chargement des employés…") : tt("Aucun résultat")}</div>}
          {shown.map((e, i) => {
            const header = e.group !== lastGroup ? e.group : null
            lastGroup = e.group
            const Icon = e.icon
            return (
              <div key={e.key}>
                {header && <div className="px-4 pt-2 pb-1 label-micro">{header}</div>}
                <button
                  data-idx={i}
                  onMouseMove={() => { setIdx(i); if (e.path) preloadIntent(e.path) }}
                  onClick={(ev) => choose(e, ev)}
                  className={['w-full flex items-center gap-3 px-4 h-9 text-start', i === idx ? 'bg-accent-50' : ''].join(' ')}
                >
                  <Icon className="h-4 w-4 text-ink-500 shrink-0" />
                  <span className="text-[13px] font-medium text-ink-900 truncate">{e.title}</span>
                  {e.hint && <span className="text-[11px] text-ink-400 truncate flex-1">{e.hint}</span>}
                  {!e.hint && <span className="flex-1" />}
                  {e.shortcut && <span className="text-[10.5px] font-mono text-ink-500 bg-ink-100 border border-ink-200 rounded px-1.5 py-0.5">{formatCombo(e.shortcut)}</span>}
                  {i === idx && <CornerDownLeft className="h-3.5 w-3.5 text-ink-400" />}
                </button>
              </div>
            )
          })}
        </div>
        <div className="flex items-center gap-4 px-4 h-8 border-t border-ink-200 bg-ink-50 text-[10.5px] text-ink-500">
          <span>{tt("↑↓ naviguer")}</span><span>{tt("↵ ouvrir")}</span><span>{tt("Maj+↵ nouvel onglet")}</span><span className="ms-auto">{tt("Échap fermer")}</span>
        </div>
      </div>
    </div>,
    document.body,
  )
}