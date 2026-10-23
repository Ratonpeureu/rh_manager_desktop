import { useCallback, useEffect, useRef, useState } from 'react';

import { useAuth } from '@/lib/auth';
import {
  listMarketplaceExtensions,
  installExtension,
  connectExtension,
  disconnectExtension,
  getExtensionScopes,
  setExtensionScope,
  triggerExtensionSync,
  getExtensionSyncHistory,
  type MarketplaceExtension,
  type InstallExtensionResult,
  extensionErrorMessage,
  type ExtensionSyncScope,
  type ExtensionSyncLogEntry,
  type SyncScopePayload,
  type ConnectExtensionPayload,
  type TriggerSyncResult
} from '../lib/extensions';


function errorStatus(error: unknown): number | null {
  if (error && typeof error === 'object' && 'status' in error) {
    const status = (error as { status?: unknown }).status;
    return typeof status === 'number' ? status : null;
  }
  return null;
}

/**
 * Le slug de route EST la clé backend — comparaison stricte, aucune
 * normalisation, aucune correspondance devinée côté client. Si un slug ne
 * matche pas, c'est que le backend et les routes divergent : le correctif est
 * backend, jamais un rattrapage ici.
 */
export interface UseExtensionInstallation {
  /** Entrée du catalogue backend correspondant au slug, ou null si absente. */
  entry: MarketplaceExtension | null;
  /** Clé exacte attendue par les routes d'installation. */
  installKey: string | null;
  /** Statut brut renvoyé  (`not_installed`, `connected`, ...). */
  status: string | null;
  isConnected: boolean;
  /** Vrai tant que le backend n'a créé aucune installation pour cette entreprise. */
  isInstallable: boolean;
  marketplaceLoading: boolean;
  marketplaceError: string | null;
  reloadMarketplace: () => Promise<void>;

  install: () => Promise<InstallExtensionResult>;
  installing: boolean;
  installError: string | null;

  scopes: ExtensionSyncScope[];
  scopesLoading: boolean;
  scopesError: string | null;
  reloadScopes: () => Promise<void>;
  saveScope: (payload: SyncScopePayload) => Promise<void>;

  history: ExtensionSyncLogEntry[];
  historyLoading: boolean;
  historyError: string | null;
  reloadHistory: () => Promise<void>;

  connect: (payload: ConnectExtensionPayload) => Promise<void>;
  disconnect: () => Promise<void>;
  runSync: () => Promise<TriggerSyncResult>;
}

export function useExtensionInstallation(slug?: string): UseExtensionInstallation {
  // Le routeur `/extensions` est authentifié : tant que le contexte d'auth n'a
  // pas de token, tout appel part sans `Authorization` et se solde par un 401
  // qui déclenche la redirection vers /login. On attend donc l'auth.
  const { isAuthenticated } = useAuth();

  const [entry, setEntry] = useState<MarketplaceExtension | null>(null);
  const [marketplaceLoading, setMarketplaceLoading] = useState(true);
  const [marketplaceError, setMarketplaceError] = useState<string | null>(null);

  const [installing, setInstalling] = useState(false);
  const [installError, setInstallError] = useState<string | null>(null);

  const [scopes, setScopes] = useState<ExtensionSyncScope[]>([]);
  const [scopesLoading, setScopesLoading] = useState(false);
  const [scopesError, setScopesError] = useState<string | null>(null);

  const [history, setHistory] = useState<ExtensionSyncLogEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const installKey = entry?.key ?? null;

  const reloadMarketplace = useCallback(async () => {
    // Sans slug, on ne laisse pas le chargement bloqué à true : sinon le bouton
    // d'installation reste éternellement sur « Chargement… ».
    if (!slug) {
      if (mounted.current) {
        setEntry(null);
        setMarketplaceLoading(false);
        setMarketplaceError('Slug de route manquant : la route ne fournit pas de paramètre `slug`.');
      }
      return;
    }

    // Idem si l'utilisateur n'est pas (encore) authentifié : on n'envoie pas
    // une requête vouée au 401, et on ne reste pas en chargement infini.
    if (!isAuthenticated) {
      if (mounted.current) {
        setEntry(null);
        setMarketplaceLoading(false);
        setMarketplaceError('Non authentifié : reconnectez-vous pour accéder aux extensions.');
      }
      return;
    }

    setMarketplaceLoading(true);
    setMarketplaceError(null);
    try {
      const catalog = await listMarketplaceExtensions();
      const found = catalog.find((item) => item.key === slug) ?? null;
      if (!mounted.current) return;
      setEntry(found);
      if (!found) {
        setMarketplaceError(
          `Clé « ${slug} » absente du catalogue. Clés reçues : ${
            catalog.map((item) => item.key).join(', ') || '(catalogue vide)'
          }`
        );
      }
    } catch (error) {
      // Log avant le garde `mounted` : en StrictMode le premier montage est
      // démonté aussitôt, l'erreur du premier appel serait sinon avalée.
      console.error('[extensions] GET /extensions/marketplace a échoué', error);
      if (!mounted.current) return;
      setEntry(null);
      setMarketplaceError(`Catalogue injoignable : ${extensionErrorMessage(error)}`);
    } finally {
      if (mounted.current) setMarketplaceLoading(false);
    }
  }, [slug, isAuthenticated]);

  useEffect(() => {
    void reloadMarketplace();
  }, [reloadMarketplace]);

  const reloadScopes = useCallback(async () => {
    if (!installKey) return;
    setScopesLoading(true);
    setScopesError(null);
    try {
      const data = await getExtensionScopes(installKey);
      if (!mounted.current) return;
      setScopes(data);
    } catch (error) {
      // 404 = extension non installée : ce n'est pas une anomalie, juste un état.
      if (errorStatus(error) === 404) {
        if (mounted.current) {
          setScopes([]);
          setScopesError(null);
        }
        return;
      }
      console.error(`[extensions] GET /extensions/${installKey}/scopes a échoué`, error);
      if (!mounted.current) return;
      setScopes([]);
      setScopesError(extensionErrorMessage(error));
    } finally {
      if (mounted.current) setScopesLoading(false);
    }
  }, [installKey]);

  const reloadHistory = useCallback(async () => {
    if (!installKey) return;
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const data = await getExtensionSyncHistory(installKey);
      if (!mounted.current) return;
      setHistory(data);
    } catch (error) {
      if (errorStatus(error) === 404) {
        if (mounted.current) {
          setHistory([]);
          setHistoryError(null);
        }
        return;
      }
      console.error(`[extensions] GET /extensions/${installKey}/sync-history a échoué`, error);
      if (!mounted.current) return;
      setHistory([]);
      setHistoryError(extensionErrorMessage(error));
    } finally {
      if (mounted.current) setHistoryLoading(false);
    }
  }, [installKey]);

  const install = useCallback(async () => {
    if (!installKey) throw new Error('Extension inconnue du catalogue.');
    if (!isAuthenticated) throw new Error('Non authentifié : reconnectez-vous pour installer une extension.');
    setInstalling(true);
    setInstallError(null);
    try {
      const result = await installExtension(installKey);
      // Le statut vient du backend, on ne le devine pas. Le catalogue d'abord :
      // scopes et historique dépendent d'une installation existante côté serveur.
      await reloadMarketplace();
      await reloadScopes();
      await reloadHistory();
      return result;
    } catch (error) {
      console.error(`[extensions] POST /extensions/${installKey}/install a échoué`, error);
      // 409 : l'installation existe déjà (double clic, onglet concurrent).
      // L'état local est simplement en retard — on le resynchronise.
      if (errorStatus(error) === 409) {
        await reloadMarketplace();
        await reloadScopes();
        await reloadHistory();
      }
      if (mounted.current) setInstallError(extensionErrorMessage(error));
      throw error; // l'appelant décide de l'affichage
    } finally {
      if (mounted.current) setInstalling(false);
    }
  }, [installKey, isAuthenticated, reloadMarketplace, reloadScopes, reloadHistory]);

  const connect = useCallback(
    async (payload: ConnectExtensionPayload) => {
      if (!installKey) throw new Error('Extension inconnue du catalogue .');
      await connectExtension(installKey, payload);
      await reloadMarketplace();
      await reloadScopes();
      await reloadHistory();
    },
    [installKey, reloadMarketplace, reloadScopes, reloadHistory]
  );

  const disconnect = useCallback(async () => {
    if (!installKey) throw new Error('Extension inconnue du catalogue .');
    await disconnectExtension(installKey);
    await reloadMarketplace();
    await reloadScopes();
    await reloadHistory();
  }, [installKey, reloadMarketplace, reloadScopes, reloadHistory]);
  const saveScope = useCallback(
    async (payload: SyncScopePayload) => {
      if (!installKey) throw new Error('Extension inconnue du catalogue .');
      await setExtensionScope(installKey, payload);
      await reloadScopes();
    },
    [installKey, reloadScopes]
  );

  const runSync = useCallback(async () => {
    if (!installKey) throw new Error('Extension inconnue du catalogue .');
    const result = await triggerExtensionSync(installKey);
    await reloadHistory();
    return result;
  }, [installKey, reloadHistory]);

  return {
    entry,
    installKey,
    status: entry?.installation_status ?? null,
    isConnected: entry?.installation_status === 'connected',
    isInstallable: entry?.installation_status === 'not_installed',
    marketplaceLoading,
    marketplaceError,
    reloadMarketplace,
    install,
    installing,
    installError,
    scopes,
    scopesLoading,
    scopesError,
    reloadScopes,
    saveScope,
    history,
    historyLoading,
    historyError,
    reloadHistory,
    connect,
    disconnect,
    runSync
  };
}







export default useExtensionInstallation