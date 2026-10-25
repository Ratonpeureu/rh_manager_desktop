import { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ExternalLink, Loader2 } from 'lucide-react';

import { getExtensionAccessUrl, extensionErrorMessage } from '../lib/extensions';
import { useInstalledExtensions } from '../hooks/useInstalledExtensions';
import { isTauriApp } from '../utils/env';

/* ════════════════════════════════════════════════════════════════════
   DESKTOP : ticket SSO demandé UNIQUEMENT au clic, ouverture dans le
   navigateur système (window.open est intercepté par installNativeLinks
   → openUrl). Aucune iframe, aucun média externe dans la WebView.
   ════════════════════════════════════════════════════════════════════ */
function ExtensionDesktopLauncher({ slug }: { slug?: string }) {
  const { items } = useInstalledExtensions();
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [opened, setOpened] = useState(false);

  const entry = items.find((i) => i.key === slug) ?? null;
  const title = entry?.name ?? slug ?? 'Extension';

  async function openInBrowser() {
    if (!slug || opening) return;
    setOpening(true);
    setError(null);
    setOpened(false);
    try {
      const { url } = await getExtensionAccessUrl(slug); // ticket à usage unique
      window.open(url, '_blank', 'noopener,noreferrer');
      setOpened(true);
    } catch (err) {
      console.error(`[extensions] GET /api/extensions/${slug}/access a échoué`, err);
      setError(extensionErrorMessage(err));
    } finally {
      setOpening(false);
    }
  }

  return (
    <section className="mx-auto flex max-w-xl flex-col items-center gap-5 py-20 text-center">
      <h1 className="font-display text-3xl text-ink-900">{title}</h1>
      <p className="text-sm text-ink-600">
        Dans l'application de bureau, {title} s'ouvre dans votre navigateur avec une
        session sécurisée à usage unique.
      </p>

      <button
        type="button"
        onClick={openInBrowser}
        disabled={opening}
        className="btn-accent h-11 px-6 disabled:opacity-60">
        {opening ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        ) : (
          <ExternalLink className="h-4 w-4" aria-hidden />
        )}
        {opening ? 'Ouverture…' : `Ouvrir ${title}`}
      </button>

      {opened && !error && (
        <p className="text-xs font-medium text-ink-500">
          Ouvert dans le navigateur. Vous pouvez relancer pour obtenir un nouveau ticket.
        </p>
      )}

      {error && (
        <div className="flex max-w-md items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-left text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span className="break-words">{error}</span>
        </div>
      )}

      <div className="flex items-center gap-2">
        <Link to="/app/extensions" className="btn-outline h-9 text-xs">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Catalogue
        </Link>
        <Link to={`/app/extensions/${slug}`} className="btn-outline h-9 text-xs">
          Configurer
        </Link>
      </div>
    </section>
  );
}

/* ════════════════════════════════════════════════════════════════════
   WEB : comportement existant (iframe + ticket SSO)
   ════════════════════════════════════════════════════════════════════ */
function ExtensionWebFrame({ slug }: { slug?: string }) {
  const { items } = useInstalledExtensions();
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [frameLoaded, setFrameLoaded] = useState(false);
  const requested = useRef<string | null>(null);

  const entry = items.find((item) => item.key === slug) ?? null;

  useEffect(() => {
    if (!slug || requested.current === slug) return;
    requested.current = slug;

    let cancelled = false;
    setUrl(null);
    setError(null);
    setFrameLoaded(false);

    getExtensionAccessUrl(slug)
      .then(({ url: accessUrl }) => {
        if (!cancelled) setUrl(accessUrl);
      })
      .catch((err) => {
        console.error(`[extensions] GET /api/extensions/${slug}/access a échoué`, err);
        if (!cancelled) setError(extensionErrorMessage(err));
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  const title = entry?.name ?? slug ?? 'Extension';

  return (
    <section className="flex flex-col h-[calc(100vh-10rem)] min-h-[420px]">
      <header className="flex items-center gap-3 mb-3 shrink-0">
        <Link
          to="/app/extensions"
          className="inline-flex items-center gap-1.5 h-8 px-2 rounded text-[12px] font-medium text-ink-600 hover:bg-ink-100/70 hover:text-ink-900 transition-colors duration-150 ease-out">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          Catalogue
        </Link>
        <h1 className="font-display text-lg text-ink-900 leading-none truncate">{title}</h1>
        <div className="ml-auto flex items-center gap-2">
          <Link
            to={`/app/extensions/${slug}`}
            className="inline-flex items-center h-8 px-3 rounded text-[12px] font-medium text-ink-600 hover:bg-ink-100/70 hover:text-ink-900 transition-colors duration-150 ease-out">
            Configurer
          </Link>
        </div>
      </header>

      <div className="relative flex-1 rounded-md border border-ink-200 bg-white overflow-hidden shadow-flat">
        {!url && !error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-ink-500">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
            <p className="text-[12px] font-medium">Ouverture de la session sécurisée…</p>
          </div>
        )}

        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
            <AlertCircle className="h-5 w-5 text-ink-500" aria-hidden />
            <p className="text-[13px] font-medium text-ink-900 max-w-md">{error}</p>
            <button
              type="button"
              onClick={() => {
                requested.current = null;
                setError(null);
                setUrl(null);
              }}
              className="inline-flex items-center h-8 px-3 rounded border border-ink-200 bg-white text-[12px] font-semibold text-ink-800 hover:border-ink-300 transition-colors duration-150 ease-out">
              Réessayer
            </button>
          </div>
        )}

        {url && (
          <>
            {!frameLoaded && (
              <div className="absolute inset-0 flex items-center justify-center bg-white">
                <Loader2 className="h-5 w-5 animate-spin text-ink-400" aria-hidden />
              </div>
            )}
            <iframe
              src={url}
              title={title}
              onLoad={() => setFrameLoaded(true)}
              className="h-full w-full border-0"
              referrerPolicy="no-referrer"
              allow="clipboard-write; fullscreen"
            />
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-ink-200 bg-white/95 text-[11px] font-semibold text-ink-700 shadow-flat hover:border-ink-300 hover:text-ink-900 transition-colors duration-150 ease-out">
              <ExternalLink className="h-3 w-3" aria-hidden />
              Ouvrir dans un onglet
            </a>
          </>
        )}
      </div>
    </section>
  );
}

export function ExtensionFrame() {
  const { slug } = useParams<{ slug: string }>();
  return isTauriApp ? <ExtensionDesktopLauncher slug={slug} /> : <ExtensionWebFrame slug={slug} />;
}

export default ExtensionFrame;