import { useCallback, useEffect, useState } from 'react';
import { extensions, loadExtensions, subscribeExtensions } from '../data/extensions';
import { loadMarketplaceBranding, subscribeMarketplaceBranding } from '../data/marketplace';

type Status = 'loading' | 'ready' | 'error';

/**
 * Hydrate le catalogue (descripteurs + guides + médias) et le branding
 * transversal depuis le backend, puis suit leurs mises à jour.
 */
export function useExtensionsData() {
  const [status, setStatus] = useState<Status>(() => extensions.length > 0 ? 'ready' : 'loading');
  const [, forceRender] = useState(0);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const bump = () => forceRender((n) => n + 1);
    const offExtensions = subscribeExtensions(bump);
    const offBranding = subscribeMarketplaceBranding(bump);

    if (extensions.length === 0) setStatus('loading');

    let alive = true;
    Promise.allSettled([loadExtensions(), loadMarketplaceBranding()]).
    then(() => {
      if (!alive) return;
      setStatus(extensions.length > 0 ? 'ready' : 'error');
    }).
    catch(() => alive && setStatus('error'));

    return () => {
      alive = false;
      offExtensions();
      offBranding();
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return { status, extensions, retry };
}

export default useExtensionsData