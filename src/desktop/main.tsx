import { lazy, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { createMemoryRouter, Navigate, Outlet, RouterProvider } from 'react-router-dom'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { Toaster } from 'react-hot-toast'

// Polices auto-hébergées (plus aucune requête Google Fonts)
import '@fontsource/inter/latin-300.css'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/inter/latin-700.css'
import '@fontsource/inter/latin-800.css'
import '@fontsource/jetbrains-mono/latin-400.css'
import '@fontsource/jetbrains-mono/latin-500.css'
import '@fontsource/jetbrains-mono/latin-600.css'
import '@fontsource/instrument-serif/latin-400.css'
import '@fontsource/instrument-serif/latin-400-italic.css'

import '@/index.css'
import './desktop.css'

import { renderApp } from '@/lib/renderApp'
import { AuthProvider, useAuth } from '@/lib/auth'
import { AbonnementProvider } from '@/lib/AbonnementContext'
import { getToken, TOKEN_EXPIRED_EVENT } from '@/lib/api'
import {
  APP_VERSION,
  PERSIST_KEY_PREFIX,
  QUERY_MAX_AGE,
  clearAllPersistedQueries,
  createIdbPersister,
  queryClient,
  shouldDehydrateQuery,
} from '@/lib/queryClient'
import { installTauriFetch, installNativeLinks } from './platform'
import { GuestTitleBar } from './TitleBar'
import { appReady, splashStatus } from './splashBridge'
import { tt } from '@/i18n/translate';

/* ── Boot ─────────────────────────────────────────────────────────────── */
installTauriFetch()
installNativeLinks()
void splashStatus('Chargement de l’interface…', 30)

const GUEST_PATHS = ['/login', '/signup', '/forgot_password']
let initialGuestPath = '/login'
{
  const url = new URL(location.href)
  const open = url.searchParams.get('open')
  if (open) sessionStorage.setItem('rh_desktop_open', open)
  if (GUEST_PATHS.includes(url.pathname)) initialGuestPath = url.pathname + url.search
  if (url.pathname !== '/' || url.search) history.replaceState(null, '', '/')
}

/* ── Import du shell lancé IMMÉDIATEMENT si une session existe (avant tout rendu) ── */
const loadShell = () => import('./DesktopShell')
if (getToken()) void loadShell()

const DesktopShell = lazy(loadShell)
const LoginPage = lazy(() => import('@/pages/LoginPage'))
const SignupPage = lazy(() => import('@/pages/SignupPage'))
const ForgotPage = lazy(() => import('@/pages/ForgetPassword'))

function Splash() {
  return <div className="h-screen flex items-center justify-center text-ink-400 text-sm">{tt("Chargement…")}</div>
}

/* ── Écrans invités (routeur mémoire isolé) ───────────────────────────── */
function GuestFrame() {
  useEffect(() => {
    appReady()
    // Pendant que l'utilisateur tape son mot de passe, on charge déjà le shell.
    const t = window.setTimeout(() => void loadShell(), 300)
    return () => window.clearTimeout(t)
  }, [])
  return (
    <div className="dk-root h-screen flex flex-col bg-ink-50 overflow-hidden">
      <GuestTitleBar />
      <div className="flex-1 min-h-0 overflow-y-auto">
        <Suspense fallback={<Splash />}><Outlet /></Suspense>
      </div>
    </div>
  )
}

function GuestApp() {
  const router = useMemo(
    () =>
      createMemoryRouter(
        [
          {
            element: <GuestFrame />,
            children: [
              { path: '/login', element: <LoginPage /> },
              { path: '/signup', element: <SignupPage /> },
              { path: '/forgot_password', element: <ForgotPage /> },
              { path: '*', element: <Navigate to="/login" replace /> },
            ],
          },
        ],
        { initialEntries: [initialGuestPath] },
      ),
    [],
  )
  return <RouterProvider router={router} future={{ v7_startTransition: true }} />
}

/* ── Racine : AUCUN routeur au-dessus du shell ────────────────────────── */
function Root() {
  const { isAuthenticated } = useAuth()
  if (!isAuthenticated) return <GuestApp />
  return (
    <Suspense fallback={<Splash />}>
      <DesktopShell />
    </Suspense>
  )
}

/* ── Cache de données : stale-while-revalidate persistant (IndexedDB), isolé par entreprise ── */
function QueryShell({ children }: { children: ReactNode }) {
  const { isAuthenticated, entreprise } = useAuth()
  const entId = entreprise?.id ?? 'anon'
  const expiredRef = useRef(false)

  useEffect(() => {
    const onExpired = () => { expiredRef.current = true }
    window.addEventListener(TOKEN_EXPIRED_EVENT, onExpired)
    return () => window.removeEventListener(TOKEN_EXPIRED_EVENT, onExpired)
  }, [])

  const persistOptions = useMemo(
    () => ({
      persister: createIdbPersister(PERSIST_KEY_PREFIX + entId),
      maxAge: QUERY_MAX_AGE,
      buster: `${APP_VERSION}:${entId}`, // nouvelle version d'app ou autre entreprise → cache ignoré
      dehydrateOptions: { shouldDehydrateQuery },
    }),
    [entId],
  )

  useEffect(() => {
    if (isAuthenticated) { expiredRef.current = false; return }
    queryClient.clear() // mémoire : toujours vidée
    // Déconnexion volontaire → on efface aussi le disque. Session expirée → on le garde (ré-ouverture instantanée).
    if (!expiredRef.current) void clearAllPersistedQueries()
  }, [isAuthenticated])

  return (
    <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
      {children}
    </PersistQueryClientProvider>
  )
}

renderApp({
  routesElement: (
    <AuthProvider>
      <QueryShell>
        <AbonnementProvider>
          <Toaster
            position="bottom-right"
            toastOptions={{ style: { background: '#1c1c1c', color: '#e5e5e5', border: '1px solid #262626', fontSize: '13px' } }}
          />
          <Root />
        </AbonnementProvider>
      </QueryShell>
    </AuthProvider>
  ),
  errorHandler: (e) => console.error('[desktop]', e),
  loadingElement: <Splash />,
})