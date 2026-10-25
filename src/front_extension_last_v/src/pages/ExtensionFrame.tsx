import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ExternalLink, Loader2, RefreshCw } from 'lucide-react';

import { getExtensionAccessUrl, extensionErrorMessage } from '../lib/extensions';
import { useInstalledExtensions } from '../hooks/useInstalledExtensions';
import { BrandMark } from '../components/BrandMark';
import { EXT_BASE } from '../routes';

type FrameState = { url: string | null; error: string | null; loaded: boolean };

/**
 * Affiche le site d'une extension dans l'espace rh_manager.
 *
 * Un ticket SSO (GET /api/extensions/{key}/access) est demandé une fois par extension
 * ouverte dans cet onglet ; « Recharger » en redemande un. Les extensions déjà ouvertes
 * restent montées (masquées) pour permettre de passer de l'une à l'autre sans rechargement.
 */
export function ExtensionFrame() {
  const { slug } = useParams<{ slug: string }>();
  const { items } = useInstalledExtensions();
  const [frames, setFrames] = useState<Record<string, FrameState>>({});
  const requested = useRef(new Set<string>());

  const load = useCallback((key: string) => {
    requested.current.add(key);
    setFrames((prev) => ({ ...prev, [key]: { url: null, error: null, loaded: false } }));
    getExtensionAccessUrl(key)
      .then(({ url }) => {
        setFrames((prev) => ({ ...prev, [key]: { url, error: null, loaded: false } }));
      })
      .catch((err) => {
        console.error(`[extensions] GET /api/extensions/${key}/access a échoué`, err);
        setFrames((prev) => ({
          ...prev,
          [key]: { url: null, error: extensionErrorMessage(err), loaded: false },
        }));
      });
  }, []);

  useEffect(() => {
    if (slug && !requested.current.has(slug)) load(slug);
  }, [slug, load]);

  const nameOf = (key: string) => items.find((item) => item.key === key)?.name ?? key;
  const cur = slug ? frames[slug] : undefined;

  const desktop = typeof document !== 'undefined' && document.body.classList.contains('desktop');
  const height = desktop
    ? 'calc(100vh - var(--titlebar) - var(--tabbar) - var(--statusbar) - 4rem)'
    : 'calc(100vh - 10rem)';

  return (
    <section className="flex flex-col" style={{ height, minHeight: 420 }}>
      <header className="flex items-center gap-2 mb-3 shrink-0">
        <Link
          to={EXT_BASE}
          className="inline-flex items-center gap-1.5 h-8 px-2 rounded text-[12px] font-medium text-ink-600 hover:bg-ink-100/70 hover:text-ink-900 transition-colors duration-150 ease-out shrink-0"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          Catalogue
        </Link>

        <nav
          aria-label="Extensions installées"
          className="flex items-center gap-1 overflow-x-auto min-w-0 flex-1 no-scrollbar"
        >
          {items.map((item) => {
            const active = item.key === slug;
            return (
              <Link
                key={item.key}
                to={`${EXT_BASE}/${item.key}/ouvrir`}
                aria-current={active ? 'page' : undefined}
                className={[
                  'inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border text-[12px] font-medium whitespace-nowrap transition-colors duration-150 ease-out',
                  active
                    ? 'bg-white border-ink-300 text-ink-900 shadow-flat'
                    : 'border-transparent text-ink-600 hover:bg-ink-100/70 hover:text-ink-900',
                ].join(' ')}
              >
                <BrandMark slug={item.key} className="h-4 w-4" />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1 shrink-0">
          {slug && (
            <button
              type="button"
              onClick={() => load(slug)}
              title="Recharger (nouvelle session sécurisée)"
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded text-[12px] font-medium text-ink-600 hover:bg-ink-100/70 hover:text-ink-900 transition-colors duration-150 ease-out"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden />
              Recharger
            </button>
          )}
          {slug && (
            <Link
              to={`${EXT_BASE}/${slug}`}
              className="inline-flex items-center h-8 px-3 rounded text-[12px] font-medium text-ink-600 hover:bg-ink-100/70 hover:text-ink-900 transition-colors duration-150 ease-out"
            >
              Configurer
            </Link>
          )}
        </div>
      </header>

      <div className="relative flex-1 min-h-0 rounded-md border border-ink-200 bg-white overflow-hidden shadow-flat">
        {Object.entries(frames).map(([key, f]) =>
          f.url ? (
            <iframe
              key={key}
              src={f.url}
              title={nameOf(key)}
              onLoad={() =>
                setFrames((prev) =>
                  prev[key] ? { ...prev, [key]: { ...prev[key], loaded: true } } : prev,
                )
              }
              className={key === slug ? 'h-full w-full border-0' : 'hidden'}
              referrerPolicy="no-referrer"
              allow="clipboard-write; fullscreen"
            />
          ) : null,
        )}

        {slug && !cur?.url && !cur?.error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-ink-500">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
            <p className="text-[12px] font-medium">Ouverture de la session sécurisée…</p>
          </div>
        )}

        {cur?.error && slug && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center bg-white">
            <AlertCircle className="h-5 w-5 text-ink-500" aria-hidden />
            <p className="text-[13px] font-medium text-ink-900 max-w-md">{cur.error}</p>
            <button
              type="button"
              onClick={() => load(slug)}
              className="inline-flex items-center h-8 px-3 rounded border border-ink-200 bg-white text-[12px] font-semibold text-ink-800 hover:border-ink-300 transition-colors duration-150 ease-out"
            >
              Réessayer
            </button>
          </div>
        )}

        {cur?.url && !cur.loaded && (
          <div className="absolute inset-0 flex items-center justify-center bg-white">
            <Loader2 className="h-5 w-5 animate-spin text-ink-400" aria-hidden />
          </div>
        )}

        {cur?.url && (
          <a
            href={cur.url}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-ink-200 bg-white/95 text-[11px] font-semibold text-ink-700 shadow-flat hover:border-ink-300 hover:text-ink-900 transition-colors duration-150 ease-out"
          >
            <ExternalLink className="h-3 w-3" aria-hidden />
            Ouvrir dans le navigateur
          </a>
        )}
      </div>
    </section>
  );
}

export default ExtensionFrame;