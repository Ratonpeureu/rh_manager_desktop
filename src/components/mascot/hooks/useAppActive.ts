import { useSyncExternalStore } from 'react'

/** true = fenêtre visible ET au premier plan. Sert à geler la mascotte (CPU/batterie). */
let active = typeof document === 'undefined' ? true : !document.hidden && document.hasFocus()
const subs = new Set<() => void>()
let wired = false

function update() {
  const next = !document.hidden && document.hasFocus()
  if (next === active) return
  active = next
  subs.forEach((f) => f())
}

function subscribe(cb: () => void) {
  if (!wired) {
    wired = true
    document.addEventListener('visibilitychange', update)
    window.addEventListener('focus', update)
    window.addEventListener('blur', update)
  }
  subs.add(cb)
  return () => { subs.delete(cb) }
}

export const getAppActive = () => active
export const useAppActive = () => useSyncExternalStore(subscribe, () => active, () => true)