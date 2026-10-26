import { preloadPath as preloadRoute } from '@/routes/app-routes'
import { queryClient } from '@/lib/queryClient'
import { employesQuery, congesTableauDeBordQuery, paieConfigQuery } from '@/lib/queries'

export const preloadPath = preloadRoute

const baseOf = (p: string) => p.split('?')[0].split('#')[0]

/** Données à préchauffer en plus du chunk (utile dès que la page utilise useQuery sur la même fabrique). */
const DATA: Record<string, () => Promise<unknown>> = {
  '/app/employes': () => queryClient.prefetchQuery(employesQuery(true)),
  '/app/conges': () => queryClient.prefetchQuery(congesTableauDeBordQuery()),
  '/app/paie/config': () => queryClient.prefetchQuery(paieConfigQuery()),
}

/** À brancher sur onMouseEnter / onFocus / survol palette : chunk + données. */
export function preloadIntent(path: string) {
  void preloadRoute(path)
  void DATA[baseOf(path)]?.()
}

/* ── File d'attente : UN chunk par créneau d'inactivité (jamais de Promise.all) ── */
const idle = (cb: () => void) => {
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(cb, { timeout: 2000 })
  else window.setTimeout(cb, 200) // WebKitGTK (Linux) n'a pas toujours requestIdleCallback
}

const queue: string[] = []
const seen = new Set<string>()
let running = false

function pump() {
  if (running) return
  running = true
  const step = () => {
    const next = queue.shift()
    if (!next) {
      running = false
      return
    }
    Promise.resolve(preloadRoute(next)).finally(() => idle(step))
  }
  idle(step)
}

/** Ordre conseillé : onglets restaurés → récents → favoris → reste de la navigation. */
export function warmChunks(paths: string[]) {
  for (const raw of paths) {
    const p = baseOf(raw)
    if (seen.has(p)) continue
    seen.add(p)
    queue.push(p)
  }
  pump()
}