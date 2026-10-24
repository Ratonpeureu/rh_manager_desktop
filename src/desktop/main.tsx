import { lazy, Suspense, useEffect, useMemo } from 'react'
import { createMemoryRouter, Navigate, Outlet, RouterProvider } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import '@/index.css'
import './desktop.css'

import { renderApp } from '@/lib/renderApp'
import { AuthProvider, useAuth } from '@/lib/auth'
import { AbonnementProvider } from '@/lib/AbonnementContext'
import { installTauriFetch, installNativeLinks } from './platform'
import { GuestTitleBar } from './TitleBar'
import { appReady, splashStatus } from './splashBridge'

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
  // L'URL du navigateur n'est plus utilisée pour router : on la normalise
  if (url.pathname !== '/' || url.search) history.replaceState(null, '', '/')
}

const DesktopShell = lazy(() => import('./DesktopShell'))
const LoginPage = lazy(() => import('@/pages/LoginPage'))
const SignupPage = lazy(() => import('@/pages/SignupPage'))
const ForgotPage = lazy(() => import('@/pages/ForgetPassword'))

function Splash() {
  return <div className="h-screen flex items-center justify-center text-ink-400 text-sm">Chargement…</div>
}

/* ── Écrans invités (routeur mémoire isolé) ───────────────────────────── */
function GuestFrame() {
  useEffect(() => { appReady() }, []) // écran de connexion affiché : on ferme le launcher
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
              // après connexion la page de login navigue vers /app : l'état d'auth bascule déjà sur le shell
              { path: '*', element: <Navigate to="/login" replace /> },
            ],
          },
        ],
        { initialEntries: [initialGuestPath] },
      ),
    [],
  )
  return <RouterProvider router={router} />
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

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: 1 } },
})

renderApp({
  routesElement: (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AbonnementProvider>
          <Toaster
            position="bottom-right"
            toastOptions={{ style: { background: '#1c1c1c', color: '#e5e5e5', border: '1px solid #262626', fontSize: '13px' } }}
          />
          <Root />
        </AbonnementProvider>
      </AuthProvider>
    </QueryClientProvider>
  ),
  errorHandler: (e) => console.error('[desktop]', e),
  loadingElement: <Splash />,
})