import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate, Outlet, RouterProvider } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import '@/index.css'
import './desktop.css'

import { renderApp } from '@/lib/renderApp'
import { AuthProvider, useAuth } from '@/lib/auth'
import { AbonnementProvider } from '@/lib/AbonnementContext'
import { installTauriFetch, installNativeLinks } from './platform'
import { GuestTitleBar } from './TitleBar'

/* Boot : l'URL de départ « index.html?open=… » est normalisée pour le routeur navigateur */
installTauriFetch()
installNativeLinks()
{
  const url = new URL(location.href)
  const open = url.searchParams.get('open')
  if (open) sessionStorage.setItem('rh_desktop_open', open)
  if (url.pathname.endsWith('index.html') || url.pathname === '/' || url.search) {
    history.replaceState(null, '', '/app')
  }
}

const DesktopShell = lazy(() => import('./DesktopShell'))
const LoginPage = lazy(() => import('@/pages/LoginPage'))
const SignupPage = lazy(() => import('@/pages/SignupPage'))
const ForgotPage = lazy(() => import('@/pages/ForgetPassword'))

function Splash() {
  return <div className="h-full flex items-center justify-center text-ink-400 text-sm">Chargement…</div>
}

function GuestFrame() {
  const { isAuthenticated } = useAuth()
  if (isAuthenticated) return <Navigate to="/app" replace />
  return (
    <div className="dk-root h-screen flex flex-col bg-ink-50 overflow-hidden">
      <GuestTitleBar />
      <div className="flex-1 min-h-0 overflow-y-auto">
        <Suspense fallback={<Splash />}><Outlet /></Suspense>
      </div>
    </div>
  )
}

function AuthGate() {
  const { isAuthenticated } = useAuth()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return <Suspense fallback={<Splash />}><Outlet /></Suspense>
}

const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/app" replace /> },
  {
    element: <GuestFrame />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/signup', element: <SignupPage /> },
      { path: '/forgot_password', element: <ForgotPage /> },
    ],
  },
  { element: <AuthGate />, children: [{ path: '/app/*', element: <DesktopShell /> }] },
  { path: '*', element: <Navigate to="/app" replace /> },
])

const queryClient = new QueryClient()

renderApp({
  routesElement: (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AbonnementProvider>
          <Toaster position="bottom-right" toastOptions={{ style: { background: '#1c1c1c', color: '#e5e5e5', border: '1px solid #262626', fontSize: '13px' } }} />
          <RouterProvider router={router} />
        </AbonnementProvider>
      </AuthProvider>
    </QueryClientProvider>
  ),
  errorHandler: (e) => console.error('[desktop]', e),
  loadingElement: <Splash />,
})