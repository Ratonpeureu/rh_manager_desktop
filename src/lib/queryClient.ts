import { QueryClient, defaultShouldDehydrateQuery, type Query } from '@tanstack/react-query'
import type { Persister, PersistedClient } from '@tanstack/react-query-persist-client'
import { get, set, del, keys } from 'idb-keyval'

export const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'dev'

/** Durée de vie du cache persisté. gcTime DOIT être ≥ maxAge, sinon les requêtes sont purgées avant d'être persistées. */
export const QUERY_MAX_AGE = 24 * 60 * 60 * 1000
export const PERSIST_KEY_PREFIX = 'rh_rq_cache:'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: QUERY_MAX_AGE,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})

/* ── Données jamais écrites sur disque ──
   Convention : 1er segment de queryKey, ou meta: { persist: false } sur la requête. */
const SENSITIVE_ROOTS = new Set(['coffre', 'coffre-fort', 'bulletins', 'secure', 'secret', 'auth', 'badges'])

export function shouldDehydrateQuery(query: Query): boolean {
  if (!defaultShouldDehydrateQuery(query)) return false
  if (query.meta?.persist === false) return false
  const root = String(query.queryKey[0] ?? '')
  return !SENSITIVE_ROOTS.has(root)
}

/* ── Persistance IndexedDB (debounce 1 s + flush à la fermeture) ── */
export function createIdbPersister(key: string): Persister {
  let timer: ReturnType<typeof setTimeout> | undefined
  let latest: PersistedClient | undefined

  const flush = () => {
    clearTimeout(timer)
    if (latest) void set(key, latest).catch(() => {})
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flush()
    })
  }

  return {
    persistClient(client) {
      latest = client
      clearTimeout(timer)
      timer = setTimeout(flush, 1000)
    },
    async restoreClient() {
      try {
        return await get<PersistedClient>(key)
      } catch {
        return undefined
      }
    },
    async removeClient() {
      clearTimeout(timer)
      latest = undefined
      try {
        await del(key)
      } catch {
        /* noop */
      }
    },
  }
}

/** Déconnexion volontaire : on efface tout ce qui a été persisté. */
export async function clearAllPersistedQueries() {
  try {
    for (const k of await keys()) {
      if (typeof k === 'string' && k.startsWith(PERSIST_KEY_PREFIX)) await del(k)
    }
  } catch {
    /* noop */
  }
}