import type { ComponentType } from 'react'
import { matchPath, type RouteObject } from 'react-router-dom'
import { lazyWithPreload, safeLazy, type Preloadable } from '@/lib/lazyWithPreload'

type Loader = () => Promise<{ default: ComponentType<any> }>

/* ───────────────────────── Garde d'abonnement ───────────────────────── */
export const AbonnementGuardLazy = lazyWithPreload(() =>
  import('@/abonnement/src/components/AbonnementGuard').then((m) => ({
    default: m.AbonnementGuard,
  })),
)

export const OutilsProviderLazy = lazyWithPreload(() => import('@/components/OutilsProvider'))

/* ───────────────────────── Registre path → import() ─────────────────────────
   ⚠ Ordre : les chemins spécifiques AVANT les chemins à paramètres
   (ex. /employes/nouveau avant /employes/:id) : preloadPath prend le 1er match. */
const ALWAYS_OPEN_LOADERS: Record<string, Loader> = {
  '/app/abonnement': () => import('@/abonnement/src/pages/AbonnementPage'),
  '/app/abonnement/upgrade': () => import('@/abonnement/src/pages/AbonnementUpgradePage'),
  '/app/abonnement/virement': () => import('@/abonnement/src/pages/VirementPage'),
  '/app/abonnement/paypal/succes': () => import('@/abonnement/src/pages/PaypalSuccessPage'),
  '/app/abonnement/paypal/annule': () => import('@/abonnement/src/pages/PaypalCancelPage'),
  '/app/abonnement/expire': () => import('@/abonnement/src/pages/AbonnementExpirePage'),
}

const GUARDED_LOADERS: Record<string, Loader> = {
  '/app': () => import('@/pages/DashboardPage'),
  '/app/pointage': () => import('@/pages/PointagePage'),
  '/app/employes': () => import('@/pages/EmployesPage'),
  '/app/employes/nouveau': () => import('@/pages/EmployeDetailPage'),
  '/app/employes/:id/modifier': () => import('@/pages/EmployeDetailPage'),
  '/app/employes/:id': () => import('@/pages/DetailEmployeProfilPage'),
  '/app/conges': () => import('@/pages/CongesPage'),
  '/app/gouvernance': () => import('@/pages/GouvernancePage'),
  '/app/repertoire': () => import('@/pages/RepertoirePage'),
  '/app/calendrier': () => import('@/pages/CalendrierPage'),
  '/app/visio': () => import('@/pages/VisioPage'),
  '/app/badge': () => import('@/pages/BadgePage'),
  '/app/notifications': () => import('@/pages/NotificationsPage'),
  '/app/import': () => import('@/pages/ImportPage'),
  '/app/parametres': () => import('@/pages/ParametresPage'),
  '/app/emails': () => import('@/pages/EmailsPage'),
  '/app/paie': () => import('@/paie/PaiePage'),
  '/app/paie/regles': () => import('@/paie/PaieReglesPage'),
  '/app/paie/regimes': () => import('@/paie/ols/PaieRegimesPage'),
  '/app/paie/config': () => import('@/paie/PaieConfigPage'),
  '/app/paie/bulletins': () => import('@/paie/PaieBulletinsPage'),
  '/app/paie/bulletins/:id': () => import('@/paie/PaieBulletinDetailPage'),
  '/app/paie/elements': () => import('@/paie/ols/PaieElementsPage'),
  '/app/paie/masse': () => import('@/paie/ols/PaieMassePage'),
  '/app/facturation': () => import('@/paie/Facturation'),
  '/app/recrutement': () => import('@/components/recrutement/ManageRecrutement'),
  '/app/dac': () => import('@/pages/pages_prodac/DacManage'),
  '/app/digitalisation': () => import('@/components/digitalaisation/DigitalisateurPage'),
  '/app/manage_demande': () => import('@/pages/DemandeRh'),
  '/app/docs': () => import('@/components/AppDocs'),
  '/app/automation': () => import('@/paie/PaiAutomationPage'),
  '/app/profil': () => import('@/pages/ProfilPage'),
  '/app/displinaire': () => import('@/pages/DisplinairePage'),
  '/app/usage': () => import('@/pages/UsagePage'),
}

const PAGE_LOADERS: Record<string, Loader> = { ...ALWAYS_OPEN_LOADERS, ...GUARDED_LOADERS }
const PAGE_KEYS = Object.keys(PAGE_LOADERS)

/** Un seul composant lazy par chemin, partagé entre les routes et le préchargement. */
const componentCache = new Map<string, Preloadable<ComponentType<any>>>()
function lazyFor(path: string) {
  let c = componentCache.get(path)
  if (!c) {
    c = lazyWithPreload(PAGE_LOADERS[path])
    componentCache.set(path, c)
  }
  return c
}

/* ───────────────────────── Outils RH (routes enfants) ───────────────────────── */
const DocumentsPage = safeLazy(() => import('@/tools_rh/app/documents/page'))
export const toolsRoutes = [
  { index: true, Component: safeLazy(() => import('@/tools_rh/components/dashboard-content')) },
  { path: 'documents', Component: DocumentsPage },
  { path: 'factures', Component: DocumentsPage },
  { path: 'cv', Component: DocumentsPage },
  { path: 'payes', Component: DocumentsPage },
  { path: 'formulaires', Component: safeLazy(() => import('@/tools_rh/app/formulaires/page')) },
  { path: 'rapports', Component: safeLazy(() => import('@/tools_rh/app/rapports/page')) },
  { path: 'tableaux', Component: safeLazy(() => import('@/tools_rh/app/tableaux/page')) },
  { path: 'documents-rh', Component: safeLazy(() => import('@/tools_rh/app/documents-rh/page')) },
] as unknown as RouteObject[]

/* ───────────────────────── Construction des routes ───────────────────────── */
export const abonnementAlwaysOpenRoutes = Object.keys(ALWAYS_OPEN_LOADERS).map((path) => ({
  path,
  Component: lazyFor(path),
})) as unknown as RouteObject[]

/**
 * `eager` : pages importées STATIQUEMENT (desktop uniquement) → aucun Suspense au 1er rendu.
 * Le web n'en passe aucune pour ne pas alourdir le bundle de la landing publique.
 */
export function buildGuardedRoutes(eager: Record<string, ComponentType<any>> = {}): RouteObject[] {
  const routes = Object.keys(GUARDED_LOADERS).map((path) => ({
    path,
    Component: eager[path] ?? lazyFor(path),
  }))
  routes.push({ path: '/app/outils', Component: OutilsProviderLazy as any, children: toolsRoutes } as any)
  return routes as unknown as RouteObject[]
}

export const guardedRoutes = buildGuardedRoutes()

/* ───────────────────────── Préchargement ───────────────────────── */
/** Précharge le(s) chunk(s) d'un chemin concret (ex. /app/employes/42?x=1). Ne rejette jamais. */
export function preloadPath(rawPath: string): Promise<unknown> {
  const p = rawPath.split('?')[0].split('#')[0]
  if (!p.startsWith('/app') || p === '/app/__nouvel-onglet') return Promise.resolve()

  const tasks: Promise<unknown>[] = [AbonnementGuardLazy.preload()]
  if (p.startsWith('/app/outils')) tasks.push(OutilsProviderLazy.preload())

  const key = PAGE_KEYS.find((k) => matchPath({ path: k, end: true }, p))
  if (key) tasks.push(lazyFor(key).preload())

  return Promise.allSettled(tasks)
}