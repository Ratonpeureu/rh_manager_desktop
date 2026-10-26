import { lazy, type ComponentType, type LazyExoticComponent } from 'react'

export type Preloadable<T extends ComponentType<any>> = LazyExoticComponent<T> & {
  /** Lance le téléchargement/évaluation du chunk sans rien rendre. Ne rejette jamais. */
  preload: () => Promise<void>
}

const isChunkError = (e: unknown) =>
  e instanceof TypeError && e.message.includes('Failed to fetch dynamically imported module')

export function lazyWithPreload<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
): Preloadable<T> {
  let pending: Promise<{ default: T }> | null = null

  const load = () => {
    if (!pending) {
      pending = factory().catch((err) => {
        pending = null
        throw err
      })
    }
    return pending
  }

  const Comp = lazy(() =>
    load().catch((err) => {
      if (isChunkError(err)) {
        window.location.reload()
        return { default: (() => null) as unknown as T }
      }
      throw err
    }),
  ) as Preloadable<T>

  // Un préchargement raté ne doit JAMAIS recharger la page : on avale l'erreur.
  Comp.preload = () => load().then(() => undefined, () => undefined)
  return Comp
}

/** Compat : même comportement que l'ancien safeLazy de router.tsx, avec .preload() en plus. */
export const safeLazy = lazyWithPreload