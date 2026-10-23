
import { useEffect, useState } from 'react'
import { getToken } from '@/lib/api'
import {
  listMarketplaceExtensions,
  extensionErrorMessage,
  type MarketplaceExtension,
} from '../../front_extension_last_v/src/lib/extensions'
import { EXT_BASE, extPath } from '../../front_extension_last_v/src/routes'

// ── Chemins dérivés du module Extensions ────────────────────────────────────

/** Catalogue complet des extensions. */
export const EXTENSIONS_CATALOG_PATH = EXT_BASE

/** Hub documentaire (tous les guides). */
export const EXTENSIONS_DOCUMENTATION_PATH = `${EXT_BASE}/documentation`

/**
 * Fiche d'une extension. Le catalogue marketplace expose `key` ; les slugs de
 * route du module sont identiques aux clés backend (slugByKey dans
 * front_extension_last_v/src/data/extensions.ts).
 */
export function extensionDetailPath(extensionKey: string): string {
  return extPath(extensionKey)
}

/** Guide (onglet documentation) d'une extension. */
export function extensionGuidePath(extensionKey: string): string {
  return extPath(extensionKey, 'documentation')
}

/** Chemin de connexion qui ramène l'utilisateur au marketplace après login. */
export const EXTENSIONS_LOGIN_PATH = `/login?_redirect=${encodeURIComponent(
  EXT_BASE,
)}`

// ── Cache module : un seul appel par session ────────────────────────────────

let _promise: Promise<MarketplaceExtension[]> | null = null

function load(): Promise<MarketplaceExtension[]> {
  if (!_promise) {
    _promise = listMarketplaceExtensions().catch((error) => {
      _promise = null
      throw error
    })
  }
  return _promise
}

export function invalidateMarketplaceExtensionsCache(): void {
  _promise = null
}

// ── Hook ────────────────────────────────────────────────────────────────────

export interface MarketplaceExtensionsState {
  extensions: MarketplaceExtension[]
  loading: boolean
  /** Message relayé du backend (`detail` FastAPI), sans reformulation. */
  error: string | null
  /** Faux quand aucun token n'est présent : l'API n'a pas été appelée. */
  authenticated: boolean
}

export function useMarketplaceExtensions(): MarketplaceExtensionsState {
  const authenticated = Boolean(getToken())
  const [state, setState] = useState<{
    extensions: MarketplaceExtension[]
    loading: boolean
    error: string | null
  }>({
    extensions: [],
    loading: authenticated,
    error: null,
  })

  useEffect(() => {
    if (!authenticated) {
      setState({ extensions: [], loading: false, error: null })
      return
    }

    let active = true
    setState((previous) => ({ ...previous, loading: true, error: null }))

    load()
      .then((extensions) => {
        if (active) setState({ extensions, loading: false, error: null })
      })
      .catch((error: unknown) => {
        if (active)
          setState({
            extensions: [],
            loading: false,
            error: extensionErrorMessage(error),
          })
      })

    return () => {
      active = false
    }
  }, [authenticated])

  return { ...state, authenticated }
}

/**
 * Libellé d'affichage du statut d'installation.
 *
 * Seules les deux valeurs testées explicitement côté backend sont traduites
 * ("not_installed" et "connected") ; toute autre valeur est affichée telle
 * quelle, sans interprétation côté front.
 */
export function installationStatusLabel(status: string): string {
  if (status === 'not_installed') return 'Non installée'
  if (status === 'connected') return 'Connectée'
  return status
}
