import { createContext, useContext, useEffect, useRef } from 'react'

const ActiveCtx = createContext(true)
export const TabActiveProvider = ActiveCtx.Provider
export const useIsTabActive = () => useContext(ActiveCtx)

/**
 * Signal d'annulation lié à la vie de l'onglet (abort à la fermeture ou à l'hibernation).
 * Usage : const getSignal = useTabSignal();  api('/api/…', { signal: getSignal() })
 *         ou dans useQuery : queryFn: ({ signal }) => api('/api/…', { signal })
 */
const SignalCtx = createContext<() => AbortSignal | undefined>(() => undefined)
export const TabSignalProvider = SignalCtx.Provider
export const useTabSignal = () => useContext(SignalCtx)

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