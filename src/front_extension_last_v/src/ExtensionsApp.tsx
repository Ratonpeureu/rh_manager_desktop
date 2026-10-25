import React, { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { Loader2Icon } from 'lucide-react';
import './index.css';
import { useExtensionsData } from './hooks/useExtensionsData';
import { Header } from './components/Header';

/**
 * Coque du module Extensions : en-tête, pied de page et état de chargement du
 * catalogue. Les pages sont rendues par le routeur unique de l'application via
 * <Outlet /> — il n'y a plus aucun routeur interne à ce module.
 */
export function ExtensionsApp() {
  const { status, retry } = useExtensionsData();
  const desktop = typeof document !== 'undefined' && document.body.classList.contains('desktop');

  return (
    <div className={desktop ? 'ext-scope -m-5 lg:-m-6' : 'ext-scope -m-4 lg:-m-8'}>
      <div className="flex min-h-full w-full flex-col bg-canvas font-sans">
        <Header />

        <div className="flex-1">
          {status === 'loading' &&
          <div className="flex min-h-[60vh] items-center justify-center gap-3 text-ash-500">
              <Loader2Icon className="h-5 w-5 animate-spin" aria-hidden="true" />
              <p className="text-sm">Chargement du catalogue…</p>
            </div>
          }

          {status === 'error' &&
          <div className="mx-auto max-w-md px-5 py-24 text-center">
              <h1 className="font-display text-xl font-semibold text-ash-900">
                Catalogue indisponible
              </h1>
              <p className="mt-2 text-sm leading-6 text-ash-600">
                Les extensions n’ont pas pu être récupérées. Vérifiez votre
                connexion puis réessayez.
              </p>
              <button
              type="button"
              onClick={retry}
              className="mt-6 rounded-xl bg-ash-900 px-4 py-2.5 text-sm font-semibold text-paper transition-opacity duration-150 ease-out hover:opacity-90">
              
                Réessayer
              </button>
            </div>
          }

          {status === 'ready' &&
          <Suspense
            fallback={
            <div className="flex min-h-[60vh] items-center justify-center gap-3 text-ash-500">
                  <Loader2Icon className="h-5 w-5 animate-spin" aria-hidden="true" />
                  <p className="text-sm">Chargement…</p>
                </div>
            }>
            
              <Outlet />
            </Suspense>
          }
        </div>

      </div>
    </div>);

}

export default ExtensionsApp;