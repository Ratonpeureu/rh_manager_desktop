import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  ExternalLink,
  Loader2,
  Puzzle,
  Settings2,
  AlertCircle,
} from 'lucide-react';

import { cn } from '@/lib/utils';
import { useInstalledExtensions } from '../front_extension_last_v/src/hooks/useInstalledExtensions';
import { tt } from '@/i18n/translate';

const EASE = [0.23, 1, 0.32, 1] as const;

/**
 * Groupe « Extensions » de la navigation latérale.
 *
 * La liste vient exclusivement de GET /api/extensions/marketplace (filtrée sur
 * les installations existantes par `useInstalledExtensions`). Aucun catalogue
 * local, aucun domaine en dur : le backend ne sérialise pas `web_url`, et
 * l'accès au site d'une extension passe par la page intégrée
 * /app/extensions/:slug/ouvrir qui demande elle-même un ticket SSO à usage
 * unique via GET /api/extensions/{key}/access.
 *
 * Statut brut du backend :
 *   - `connected`   → l'ouverture est possible (le endpoint /access l'exige)
 *   - tout le reste → seule la page de configuration est accessible
 */
export default function ExtensionsNavGroup() {
  const location = useLocation();
  const onExtensions = location.pathname.startsWith('/app/extensions');
  const [open, setOpen] = useState(onExtensions);
  const { items, loading, error } = useInstalledExtensions();

  // On ouvre le groupe quand l'utilisateur arrive sur une route extensions,
  // sans jamais le refermer de force : son pliage manuel reste prioritaire.
  useEffect(() => {
    if (onExtensions) setOpen(true);
  }, [onExtensions]);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="nav-extensions-list"
        className={cn(
          'group relative flex w-full items-center gap-2.5 mx-2 px-3 h-10 rounded-md',
          'text-[13px] font-medium transition-colors duration-150 ease-out select-none',
          onExtensions
            ? 'text-ink-900 font-semibold'
            : 'text-ink-600 hover:text-ink-900 hover:bg-ink-100/70',
        )}
        style={{ width: 'calc(100% - 1rem)' }}
      >
        {onExtensions && (
          <span
            className="absolute inset-0 rounded-md pointer-events-none"
            style={{
              background: 'linear-gradient(180deg, #FFFDF2 0%, #FFF8D6 100%)',
              boxShadow:
                'inset 0 0 0 1px #F5C518, 0 1px 0 0 rgb(184 136 0 / 0.08), 0 2px 6px -1px rgb(245 197 24 / 0.25)',
            }}
            aria-hidden
          />
        )}

        <span
          className={cn(
            'relative z-10 h-7 w-7 shrink-0 rounded flex items-center justify-center transition-colors duration-150 ease-out',
            onExtensions
              ? 'shadow-flat'
              : 'border border-transparent group-hover:bg-white group-hover:shadow-flat group-hover:border-ink-200',
          )}
          style={
            onExtensions
              ? {
                  background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
                  boxShadow:
                    'inset 0 1px 0 0 rgb(255 255 255 / 0.6), 0 1px 0 0 rgb(184 136 0 / 0.4)',
                }
              : undefined
          }
        >
          <Puzzle
            className={cn(
              'h-3.5 w-3.5 transition-colors duration-150 ease-out',
              onExtensions ? 'text-ink-900' : 'text-ink-500 group-hover:text-ink-900',
            )}
            strokeWidth={onExtensions ? 2.4 : 2}
          />
        </span>

        <span className="relative z-10 truncate flex-1 text-start">{tt("Extensions")}</span>

        {!loading && items.length > 0 && (
          <span className="relative z-10 px-1.5 h-4 rounded-full bg-ink-200 text-ink-700 text-[9px] font-bold flex items-center tabular-nums">
            {items.length}
          </span>
        )}

        {loading && (
          <Loader2 className="relative z-10 h-3.5 w-3.5 animate-spin text-ink-400" aria-hidden />
        )}

        <ChevronDown
          className={cn(
            'relative z-10 h-3.5 w-3.5 text-ink-500 transition-transform duration-150 ease-out',
            open && 'rotate-180',
          )}
          strokeWidth={2.4}
          aria-hidden
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id="nav-extensions-list"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE }}
            className="overflow-hidden"
          >
            <ul className="mt-1 ms-[26px] me-2 border-s border-ink-200 ps-2 space-y-0.5">
              {error && (
                <li className="flex items-start gap-1.5 px-2 py-2 text-[11px] text-ink-600">
                  <AlertCircle className="mt-px h-3 w-3 shrink-0" aria-hidden />
                  <span>{error}</span>
                </li>
              )}

              {!error && !loading && items.length === 0 && (
                <li className="px-2 py-2 text-[11px] text-ink-500">{tt("Aucune extension installée.")}</li>
              )}

              {items.map((ext) => {
                const detailPath = `/app/extensions/${ext.key}`;
                const connected = ext.installation_status === 'connected';

                return (
                  <li key={ext.key} className="flex items-center gap-1">
                    {connected ? (
                      <NavLink
                        to={`${detailPath}/ouvrir`}
                        title={tt("Ouvrir {{name}}", { name: ext.name })}
                        className={({ isActive }) =>
                          cn(
                            'group flex flex-1 min-w-0 items-center gap-2 rounded px-2 h-8 text-[12px] font-medium transition-colors duration-150 ease-out',
                            isActive
                              ? 'bg-ink-100 text-ink-900 font-semibold'
                              : 'text-ink-600 hover:bg-ink-100/70 hover:text-ink-900',
                          )
                        }
                      >
                        <StatusDot connected={connected} />
                        <span className="truncate flex-1">{ext.name}</span>
                        <ExternalLink
                          className="h-3 w-3 shrink-0 text-ink-400 group-hover:text-ink-700"
                          aria-hidden
                        />
                      </NavLink>
                    ) : (
                      <NavLink
                        to={detailPath}
                        end
                        className={({ isActive }) =>
                          cn(
                            'flex flex-1 min-w-0 items-center gap-2 rounded px-2 h-8 text-[12px] font-medium transition-colors duration-150 ease-out',
                            isActive
                              ? 'bg-ink-100 text-ink-900 font-semibold'
                              : 'text-ink-600 hover:bg-ink-100/70 hover:text-ink-900',
                          )
                        }
                      >
                        <StatusDot connected={connected} />
                        <span className="truncate">{ext.name}</span>
                      </NavLink>
                    )}

                    <NavLink
                      to={detailPath}
                      end
                      title={tt("Configurer {{name}}", { name: ext.name })}
                      aria-label={tt("Configurer {{name}}", { name: ext.name })}
                      className={({ isActive }) =>
                        cn(
                          'flex h-7 w-7 shrink-0 items-center justify-center rounded transition-colors duration-150 ease-out',
                          isActive
                            ? 'text-ink-900 bg-ink-100'
                            : 'text-ink-400 hover:text-ink-900 hover:bg-ink-100/70',
                        )
                      }
                    >
                      <Settings2 className="h-3 w-3" aria-hidden />
                    </NavLink>
                  </li>
                );
              })}

              <li className="pt-1">
                <NavLink
                  to="/app/extensions"
                  end
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2 rounded px-2 h-8 text-[11px] font-semibold uppercase tracking-wider transition-colors duration-150 ease-out',
                      isActive
                        ? 'text-accent-700'
                        : 'text-ink-500 hover:text-ink-900 hover:bg-ink-100/70',
                    )
                  }
                >{tt("Catalogue")}</NavLink>
              </li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StatusDot({ connected }: { connected: boolean }) {
  return (
    <span
      className={cn(
        'h-1.5 w-1.5 shrink-0 rounded-full',
        connected ? 'bg-success' : 'bg-ink-300',
      )}
      title={connected ? tt("Connectée") : tt("Installée, non connectée")}
      aria-hidden
    />
  );
}