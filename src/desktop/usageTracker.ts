import { useEffect, useRef } from 'react'
import { get, set } from 'idb-keyval'
import { usageEnvoyerTempsActif, usageParametres, type UsageParametres } from '@/lib/api_routes/usage_api'
import { APP_VERSION } from '@/lib/queryClient'
import { windowLabel } from './platform'

interface Bucket { minute: number; nav: string; s: number }

const TICK_MS = 5_000
const PERSIST_MS = 15_000
const RETRY_PARAMS_MS = 30_000
const MAX_PAR_ENVOI = 400
const EVENTS = ['keydown', 'mousedown', 'mousemove', 'wheel', 'pointerdown', 'touchstart', 'scroll'] as const

function deviceId(): string {
  try {
    let v = localStorage.getItem('rh_usage_device')
    if (!v) {
      v = crypto.randomUUID()
      localStorage.setItem('rh_usage_device', v)
    }
    return v
  } catch {
    return 'inconnu'
  }
}

/** Démarre le suivi du temps actif. Retourne la fonction d'arrêt. */
export function startUsageTracker(o: { entrepriseId: string; getNavId: () => string }): () => void {
  let stopped = false
  let params: UsageParametres | null = null
  let lastInput = 0
  let lastTick = Date.now()
  let sending = false
  const timers: number[] = []
  const buckets = new Map<string, Bucket>()
  const appareil = `${deviceId()}:${windowLabel}`
  const qkey = `rh_usage_q:${o.entrepriseId}:${windowLabel}`
  const cle = (m: number, n: string) => `${m}|${n}`

  const onInput = () => { lastInput = Date.now() }
  EVENTS.forEach((e) => window.addEventListener(e, onInput, { capture: true, passive: true }))

  const persist = () => { void set(qkey, [...buckets.values()]).catch(() => {}) }

  const tick = () => {
    const p = params
    const now = Date.now()
    const dt = Math.min(now - lastTick, 2 * TICK_MS) / 1000
    lastTick = now
    if (!p) return
    const actif =
      document.visibilityState === 'visible' &&
      document.hasFocus() &&
      now - lastInput < p.inactivite_s * 1000
    if (!actif) return
    const minute = Math.floor(now / 60_000) * 60
    const nav = o.getNavId()
    const k = cle(minute, nav)
    const b = buckets.get(k) ?? { minute, nav, s: 0 }
    b.s = Math.min(60, b.s + dt)
    buckets.set(k, b)
  }

  const flush = async (force: boolean) => {
    const p = params
    if (sending || !p || !navigator.onLine) return
    const nowS = Date.now() / 1000
    const minuteCourante = Math.floor(nowS / 60) * 60
    const plusVieux = nowS - p.age_max_jours * 86400

    for (const [k, b] of buckets) {
      if (b.minute < plusVieux) buckets.delete(k)                                  // refusé par le serveur de toute façon
      else if (b.minute < minuteCourante && Math.round(b.s) < 1) buckets.delete(k) // bruit < 0,5 s
    }
    const lot = [...buckets.values()].filter(
      (b) => (force || b.minute < minuteCourante) && Math.round(b.s) >= 1,
    )
    if (!lot.length) return

    sending = true
    try {
      for (let i = 0; i < lot.length; i += MAX_PAR_ENVOI) {
        const part = lot.slice(i, i + MAX_PAR_ENVOI)
        try {
          await usageEnvoyerTempsActif({
            appareil_id: appareil,
            version_app: APP_VERSION,
            tranches: part.map((b) => ({
              minute: b.minute,
              nav_id: b.nav,
              secondes: Math.min(60, Math.round(b.s)),
            })),
          })
        } catch (e: any) {
          // Erreur « définitive » (payload refusé) : on jette pour ne pas boucler. Sinon on réessaiera.
          if ([400, 413, 422].includes(e?.status)) part.forEach((b) => buckets.delete(cle(b.minute, b.nav)))
          throw e
        }
        // Les minutes closes sont acquittées ; la minute ouverte reste (renvoyée cumulée, serveur = max)
        part.forEach((b) => { if (b.minute < minuteCourante) buckets.delete(cle(b.minute, b.nav)) })
      }
    } catch {
      /* réseau / serveur : nouvel essai au prochain flush */
    } finally {
      sending = false
      persist()
    }
  }

  const onVisibility = () => {
    if (document.visibilityState === 'hidden') { void flush(true); persist() }
  }
  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('pagehide', persist)

  void (async () => {
    try {
      const saved = await get<Bucket[]>(qkey)
      for (const b of saved ?? []) {
        if (!b || typeof b.minute !== 'number' || typeof b.nav !== 'string' || typeof b.s !== 'number') continue
        const k = cle(b.minute, b.nav)
        const ex = buckets.get(k)
        buckets.set(k, ex ? { ...ex, s: Math.max(ex.s, b.s) } : b)
      }
    } catch { /* file illisible : on repart de zéro */ }

    // Sans paramètres serveur (seuil d'inactivité), rien n'est compté : aucune valeur par défaut inventée.
    while (!stopped && !params) {
      try { params = await usageParametres() }
      catch { await new Promise((r) => setTimeout(r, RETRY_PARAMS_MS)) }
    }
    const p = params as UsageParametres | null
    if (stopped || !p) return

    lastTick = Date.now()
    timers.push(window.setInterval(tick, TICK_MS))
    timers.push(window.setInterval(() => void flush(false), p.flush_s * 1000))
    timers.push(window.setInterval(persist, PERSIST_MS))
    void flush(false)
  })()

  return () => {
    stopped = true
    timers.forEach((t) => window.clearInterval(t))
    EVENTS.forEach((e) => window.removeEventListener(e, onInput, { capture: true } as any))
    document.removeEventListener('visibilitychange', onVisibility)
    window.removeEventListener('pagehide', persist)
    persist()
    void flush(true)
  }
}

/** Hook à monter une fois dans le shell desktop (une instance par fenêtre). */
export function useUsageTracker(entrepriseId: string | undefined, getNavId: () => string) {
  const ref = useRef(getNavId)
  ref.current = getNavId
  useEffect(() => {
    if (!entrepriseId) return
    return startUsageTracker({ entrepriseId, getNavId: () => ref.current() })
  }, [entrepriseId])
}