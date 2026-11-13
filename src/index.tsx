import { Suspense } from 'react';
import { toast, Toaster } from 'react-hot-toast';
import { RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { createAppRouter } from './router';
import { AuthProvider, useAuth } from '@/lib/auth';
import { renderApp } from './lib/renderApp';
import favicon from '@/assets/favico.webp';
import './index.css';
import { initI18n } from './i18n';
import { AbonnementProvider } from '@/lib/AbonnementContext';
import LoadingSpinner from './components/LoadingSpinner';
import { ChatWidget } from '@/components/ChatWidget';

const queryClient = new QueryClient();
const router = createAppRouter();

window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  window.location.reload();
});

/**
 * Monté UNE SEULE FOIS, à la racine, en dehors de tout <Suspense> de pages.
 * Il ne sera donc jamais démonté par les transitions de routes lazy.
 * On ne l'affiche que si l'utilisateur est authentifié.
 */
function RootChatWidget() {
  const { entreprise } = useAuth();
  return entreprise ? <ChatWidget /> : null;
}

function App() {
  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#1c1c1c',
            color: '#e5e5e5',
            border: '1px solid #262626',
            fontSize: '13px',
          },
        }}
      />

      <Suspense fallback={<LoadingSpinner fullScreen />}>
        <RouterProvider router={router} future={{ v7_startTransition: true }} />
      </Suspense>

      {/* 🔑 Hors Suspense → jamais remplacé par le fallback des pages lazy */}
      <RootChatWidget />
    </>
  );
}

initI18n().catch(() => undefined).finally(() => { void import('./main'); });
renderApp({
  routesElement: (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AbonnementProvider>
          <App />
        </AbonnementProvider>
      </AuthProvider>
    </QueryClientProvider>
  ),
  errorHandler: (error) => {
    toast.error(error.message);
  },
  loadingElement: <LoadingSpinner fullScreen />,
  favicon,
});