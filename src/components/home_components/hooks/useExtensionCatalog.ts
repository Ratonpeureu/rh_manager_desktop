import { useEffect, useState } from 'react';
import type { Extension } from '../types/extension';
import { extensionsFallback, loadPublicExtensions } from '../lib/extensionsApi';

export type CatalogStatus = 'loading' | 'ready' | 'error';

export interface ExtensionCatalogState {
  items: Extension[];
  status: CatalogStatus;
}

/**
 * Hydratation publique du marketplace — AUCUN token, aucune session.
 *
 * Ne jamais utiliser le hook interne `useMarketplaceExtensions()` sur la
 * vitrine : il exige `getToken()` et renvoie donc une liste vide à un
 * visiteur anonyme (c'est l'origine de la section extensions vide).
 */
export function useExtensionCatalog(): ExtensionCatalogState {
  const [items, setItems] = useState<Extension[]>(extensionsFallback);
  const [status, setStatus] = useState<CatalogStatus>('loading');

  useEffect(() => {
    let active = true;
    loadPublicExtensions().
    then((extensions) => {
      if (!active) return;
      setItems(extensions);
      setStatus('ready');
    }).
    catch(() => {
      if (active) setStatus('error');
    });
    return () => {
      active = false;
    };
  }, []);

  return { items, status };
}