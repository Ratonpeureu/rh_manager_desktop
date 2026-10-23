import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { createMemoryRouter } from 'react-router-dom'
import { useAuth } from '@/lib/auth'
import { prefsStore } from './prefs'
import { windowLabel } from './platform'

type MemRouter = ReturnType<typeof createMemoryRouter>
export const NEW_TAB_PATH = '/app/__nouvel-onglet'
const MAX_TABS = 14

export interface Tab { id: string; path: string; pinned: boolean; reloadKey: number }
interface State { tabs: Tab[]; activeId: string }

const uid = () => Math.random().toString(36).slice(2, 9)
const mk = (path: string): Tab => ({ id: uid(), path, pinned: false, reloadKey: 0 })
const normalize = (p: string) => (p.startsWith('/') ? p : '/' + p)

function loadInitial(key: string): State {
  let st: State | null = null
  const open = sessionStorage.getItem('rh_desktop_open')
  if (windowLabel === 'main') {
    try {
      const p = JSON.parse(localStorage.getItem(key) || 'null')
      if (p && Array.isArray(p.tabs) && p.tabs.length) {
        st = {
          tabs: p.tabs.map((t: any) => ({ id: t.id || uid(), path: t.path || '/app', pinned: !!t.pinned, reloadKey: 0 })),
          activeId: p.activeId,
        }
      }
    } catch {}
  }
  if (open && windowLabel !== 'main') {
    const t = mk(decodeURIComponent(open))
    return { tabs: [t], activeId: t.id }
  }
  if (!st) { const t = mk('/app'); st = { tabs: [t], activeId: t.id } }
  if (open) { const t = mk(decodeURIComponent(open)); st = { tabs: [...st.tabs, t], activeId: t.id } }
  if (!st.tabs.some((t) => t.id === st!.activeId)) st.activeId = st.tabs[0].id
  return st
}

export interface TabsApi {
  tabs: Tab[]
  activeId: string
  active: Tab
  openTab: (path: string, o?: { background?: boolean; forceNew?: boolean }) => void
  openOrFocus: (path: string) => void
  navigateActive: (path: string) => void
  closeTab: (id?: string) => void
  closeOthers: (id: string) => void
  closeRight: (id: string) => void
  closeAll: () => void
  activate: (id: string) => void
  next: () => void
  prev: () => void
  goToIndex: (n: number) => void
  move: (from: number, to: number) => void
  togglePin: (id?: string) => void
  duplicate: (id?: string) => void
  reload: (id?: string) => void
  reopen: () => void
  updatePath: (id: string, path: string) => void
  goBack: () => void
  goForward: () => void
  registerRouter: (id: string, r: MemRouter | null) => void
}

const Ctx = createContext<TabsApi | null>(null)
export const useTabs = () => {
  const v = useContext(Ctx)
  if (!v) throw new Error('useTabs hors <TabsProvider>')
  return v
}

export function TabsProvider({ children }: { children: ReactNode }) {
  const { entreprise } = useAuth()
  const key = `rh_desktop_tabs:${entreprise?.id ?? 'anon'}`
  const [state, setState] = useState<State>(() => loadInitial(key))
  const ref = useRef(state)
  const closed = useRef<string[]>([])
  const routers = useRef(new Map<string, MemRouter>())

  const commit = useCallback((fn: (s: State) => State) => {
    const n = fn(ref.current)
    ref.current = n
    setState(n)
  }, [])

  useEffect(() => { sessionStorage.removeItem('rh_desktop_open') }, [])
  useEffect(() => {
    if (windowLabel !== 'main') return
    try {
      localStorage.setItem(key, JSON.stringify({ tabs: state.tabs.map(({ id, path, pinned }) => ({ id, path, pinned })), activeId: state.activeId }))
    } catch {}
  }, [state, key])

  const api = useMemo<TabsApi>(() => {
    const cur = () => ref.current
    const idxOf = (id: string) => cur().tabs.findIndex((t) => t.id === id)

    const activate = (id: string) => commit((s) => (s.tabs.some((t) => t.id === id) ? { ...s, activeId: id } : s))

    const openTab: TabsApi['openTab'] = (path, o = {}) => {
      path = normalize(path)
      const ex = !o.forceNew ? cur().tabs.find((t) => t.path === path) : undefined
      if (ex) { if (!o.background) activate(ex.id); return }
      const t = mk(path)
      commit((s) => {
        let tabs = [...s.tabs, t]
        if (tabs.length > MAX_TABS) {
          const victim = tabs.find((x) => !x.pinned && x.id !== t.id && x.id !== s.activeId)
          if (victim) tabs = tabs.filter((x) => x.id !== victim.id)
        }
        return { tabs, activeId: o.background ? s.activeId : t.id }
      })
    }

    const closeTab = (id = cur().activeId) => {
      const s = cur()
      const i = idxOf(id)
      if (i < 0) return
      const t = s.tabs[i]
      if (!t.path.includes('__nouvel-onglet')) closed.current.push(t.path)
      routers.current.delete(id)
      let tabs = s.tabs.filter((x) => x.id !== id)
      let activeId = s.activeId
      if (!tabs.length) { const n = mk(NEW_TAB_PATH); tabs = [n]; activeId = n.id }
      else if (activeId === id) activeId = (tabs[i] ?? tabs[i - 1] ?? tabs[0]).id
      commit(() => ({ tabs, activeId }))
    }

    return {
      tabs: state.tabs,
      activeId: state.activeId,
      active: state.tabs.find((t) => t.id === state.activeId) ?? state.tabs[0],
      openTab,
      openOrFocus: (path) => {
        const base = path.split('?')[0]
        const ex = cur().tabs.find((t) => t.path.split('?')[0] === base)
        ex ? activate(ex.id) : openTab(path)
      },
      navigateActive: (path) => { routers.current.get(cur().activeId)?.navigate(path) },
      closeTab,
      closeOthers: (id) => commit((s) => ({ tabs: s.tabs.filter((t) => t.id === id || t.pinned), activeId: id })),
      closeRight: (id) => commit((s) => {
        const i = s.tabs.findIndex((t) => t.id === id)
        const tabs = s.tabs.filter((t, k) => k <= i || t.pinned)
        return { tabs, activeId: tabs.some((t) => t.id === s.activeId) ? s.activeId : id }
      }),
      closeAll: () => { const n = mk(NEW_TAB_PATH); commit(() => ({ tabs: [n], activeId: n.id })) },
      activate,
      next: () => { const s = cur(); const i = idxOf(s.activeId); activate(s.tabs[(i + 1) % s.tabs.length].id) },
      prev: () => { const s = cur(); const i = idxOf(s.activeId); activate(s.tabs[(i - 1 + s.tabs.length) % s.tabs.length].id) },
      goToIndex: (n) => { const s = cur(); activate((n >= 8 ? s.tabs[s.tabs.length - 1] : s.tabs[n])?.id ?? s.activeId) },
      move: (from, to) => commit((s) => {
        if (from === to || from < 0 || to < 0 || from >= s.tabs.length || to >= s.tabs.length) return s
        const tabs = [...s.tabs]
        const [m] = tabs.splice(from, 1)
        tabs.splice(to, 0, m)
        return { ...s, tabs }
      }),
      togglePin: (id = cur().activeId) => commit((s) => {
        const tabs = s.tabs.map((t) => (t.id === id ? { ...t, pinned: !t.pinned } : t))
        return { ...s, tabs: [...tabs.filter((t) => t.pinned), ...tabs.filter((t) => !t.pinned)] }
      }),
      duplicate: (id = cur().activeId) => { const t = cur().tabs.find((x) => x.id === id); if (t) openTab(t.path, { forceNew: true }) },
      reload: (id = cur().activeId) => commit((s) => ({ ...s, tabs: s.tabs.map((t) => (t.id === id ? { ...t, reloadKey: t.reloadKey + 1 } : t)) })),
      reopen: () => { const p = closed.current.pop(); if (p) openTab(p, { forceNew: true }) },
      updatePath: (id, path) => {
        if (cur().tabs.find((t) => t.id === id)?.path === path) return
        commit((s) => ({ ...s, tabs: s.tabs.map((t) => (t.id === id ? { ...t, path } : t)) }))
        if (!path.includes('__nouvel-onglet')) {
          prefsStore.set((p) => ({ recent: [path, ...p.recent.filter((x) => x !== path)].slice(0, 12) }))
        }
      },
      goBack: () => { routers.current.get(cur().activeId)?.navigate(-1) },
      goForward: () => { routers.current.get(cur().activeId)?.navigate(1) },
      registerRouter: (id, r) => { r ? routers.current.set(id, r) : routers.current.delete(id) },
    }
  }, [state, commit])

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}