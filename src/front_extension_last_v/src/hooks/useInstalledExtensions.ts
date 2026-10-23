import { useCallback, useEffect, useRef, useState } from 'react';

import { useAuth } from '@/lib/auth';

import {
  listMarketplaceExtensions,
  extensionErrorMessage,
  type MarketplaceExtension,
} from '../lib/extensions';

/**
 * Une extension est « installée » dès que le backend ne la dit plus
 * `not_installed` — seule valeur littérale produite par
 * GET /api/extensions/marketplace en l'absence d'ExtensionInstallation.
 */
function isInstalled(entry: MarketplaceExtension): boolean {
  return entry.installation_status !== 'not_installed';
}

/**
 * Extensions installées de l'entreprise courante.
 *
 * Exporté SOUS LES DEUX FORMES : les consommateurs existants utilisent
 * l'import nommé (`import { useInstalledExtensions }`), et l'export par défaut
 * est conservé pour ne casser aucun appelant. Ne pas retirer l'un des deux.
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

  return { items, loading, error, reload };
}

export default useInstalledExtensions;