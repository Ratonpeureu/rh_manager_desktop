import { createContext, useContext, useEffect, useRef } from 'react'

const ActiveCtx = createContext(true)
export const TabActiveProvider = ActiveCtx.Provider
export const useIsTabActive = () => useContext(ActiveCtx)

/** Comme setInterval, mais seulement si l'onglet est actif ET la fenêtre visible. Rafraîchit au retour. */
export function usePolling(fn: () => void | Promise<void>, ms: number, immediate = true) {
  const active = useIsTabActive()
  const ref = useRef(fn)
  ref.current = fn
  useEffect(() => {
    if (!active) return
    const run = () => { if (document.visibilityState === 'visible') void ref.current() }
    if (immediate) run()
    const id = window.setInterval(run, ms)
    document.addEventListener('visibilitychange', run)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', run) }
  }, [active, ms, immediate])
}