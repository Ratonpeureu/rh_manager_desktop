import { useCallback, useState } from 'react';

import { getExtensionAccessUrl, extensionErrorMessage } from '../lib/extensions';

/**
 * Ouverture du site d'une extension via un ticket SSO à usage unique.
 *
 * L'onglet est ouvert SYNCHRONEMENT dans le handler de clic, avant tout
 * `await` : un `window.open()` postérieur à une promesse est considéré comme
 * non déclenché par l'utilisateur et bloqué par le navigateur.
 */
export function useExtensionAccess() {
  const [openingKey, setOpeningKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const open = useCallback(async (extensionKey: string) => {
    setError(null);
    setOpeningKey(extensionKey);

    const tab = window.open('', '_blank', 'noopener,noreferrer');

    try {
      const { url } = await getExtensionAccessUrl(extensionKey);
      if (tab) tab.location.href = url;
      else window.location.href = url; // onglet refusé : navigation en place
    } catch (err) {
      tab?.close();
      console.error(`[extensions] GET /extensions/${extensionKey}/access a échoué`, err);
      setError(extensionErrorMessage(err));
    } finally {
      setOpeningKey(null);
    }
  }, []);

  return { open, openingKey, error };
}



export default useExtensionAccess







