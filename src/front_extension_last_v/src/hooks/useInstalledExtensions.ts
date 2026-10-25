import { useCallback, useEffect, useRef, useState } from 'react';

import { useAuth } from '@/lib/auth';

import {
  listMarketplaceExtensions,
  extensionErrorMessage,
  EXTENSIONS_CHANGED_EVENT,
  type MarketplaceExtension,
} from '../lib/extensions';

function isInstalled(entry: MarketplaceExtension): boolean {
  return entry.installation_status !== 'not_installed';
}

/**
 * Extensions installées de l'entreprise courante.
 * Se recharge tout seul quand EXTENSIONS_CHANGED_EVENT est émis (install / connexion / déconnexion).
 * Exporté SOUS LES DEUX FORMES (nommé + défaut) : ne retirer ni l'un ni l'autre.
 */
export function useInstalledExtensions() {
  const { isAuthenticated } = useAuth();
  const [items, setItems] = useState<MarketplaceExtension[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const reload = useCallback(async () => {
    if (!isAuthenticated) {
      if (mounted.current) {
        setItems([]);
        setLoading(false);
        setError(null);
      }
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const catalog = await listMarketplaceExtensions();
      if (!mounted.current) return;
      setItems(catalog.filter(isInstalled));
    } catch (err) {
      console.error('[extensions] chargement de la nav a échoué', err);
      if (!mounted.current) return;
      setItems([]);
      setError(extensionErrorMessage(err));
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    const onChanged = () => {
      void reload();
    };
    window.addEventListener(EXTENSIONS_CHANGED_EVENT, onChanged);
    return () => window.removeEventListener(EXTENSIONS_CHANGED_EVENT, onChanged);
  }, [reload]);

  return { items, loading, error, reload };
}

export default useInstalledExtensions;