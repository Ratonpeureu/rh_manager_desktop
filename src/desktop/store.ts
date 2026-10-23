import { useSyncExternalStore } from 'react'

export function createStore<T extends object>(initial: T, persistKey?: string) {
  let state: T = initial
  if (persistKey) {
    try {
      const raw = localStorage.getItem(persistKey)
      if (raw) state = { ...initial, ...JSON.parse(raw) }
    } catch {}
  }
  const listeners = new Set<() => void>()
  const get = () => state
  const set = (patch: Partial<T> | ((s: T) => Partial<T>)) => {
    const p = typeof patch === 'function' ? patch(state) : patch
    state = { ...state, ...p }
    if (persistKey) {
      try { localStorage.setItem(persistKey, JSON.stringify(state)) } catch {}
    }
    listeners.forEach((l) => l())
  }
  const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
  const use = () => useSyncExternalStore(subscribe, get)
  return { get, set, subscribe, use }
}