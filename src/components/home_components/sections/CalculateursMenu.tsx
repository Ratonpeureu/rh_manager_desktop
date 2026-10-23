import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDownIcon, ArrowRightIcon } from 'lucide-react';
import { CALCULATEURS, FAMILLES } from '@/components/calculateurs/registry';
import { useFermetureExterieure } from './useFermetureExterieure';

const EASE = [0.23, 1, 0.32, 1] as const;

export function CalculateursMenu() {
  const [ouvert, setOuvert] = useState(false);
  const conteneurRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | null>(null);
  const location = useLocation();

  const fermer = useCallback(() => setOuvert(false), []);
  useFermetureExterieure(conteneurRef, ouvert, fermer);

  // Ferme le menu dès que la route change.
  const derniereRoute = useRef(location.pathname);
  if (derniereRoute.current !== location.pathname) {
    derniereRoute.current = location.pathname;
    if (ouvert) setOuvert(false);
  }

  const annulerTimer = () => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  };

  const groupes = useMemo(
    () =>
      FAMILLES.map((famille) => ({
        famille,
        items: CALCULATEURS.filter((c) => c.famille === famille),
      })).filter((g) => g.items.length > 0),
    [],
  );

  const actif = location.pathname.startsWith('/calculateurs');

  return (
    <div
      ref={conteneurRef}
      className="relative"
      onMouseEnter={() => {
        annulerTimer();
        setOuvert(true);
      }}
      onMouseLeave={() => {
        annulerTimer();
        timer.current = window.setTimeout(() => setOuvert(false), 120);
      }}
    >
      <button
        type="button"
        aria-expanded={ouvert}
        aria-haspopup="true"
        aria-controls="menu-calculateurs"
        onClick={() => setOuvert((v) => !v)}
        className={`inline-flex items-center gap-1 rounded-md py-1 transition-colors duration-150 hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2 ${
          actif || ouvert ? 'text-ink-900' : ''
        }`}
      >
        Calculateurs
        <ChevronDownIcon
          className={`h-4 w-4 transition-transform duration-200 ${
            ouvert ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {ouvert && (
          <motion.div
            id="menu-calculateurs"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: EASE }}
            style={{ width: 'min(64rem, calc(100vw - 3rem))' }}
            className="absolute left-1/2 top-full z-50 -translate-x-1/2 pt-3"
          >
            <div className="overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-xl shadow-ink-900/5">
              <div className="grid grid-cols-2 gap-x-8 gap-y-7 p-6 lg:grid-cols-4">
                {groupes.map((groupe) => (
                  <div key={groupe.famille} className="min-w-0">
                    <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-400">
                      {groupe.famille}
                    </div>
                    <ul className="space-y-0.5">
                      {groupe.items.map((calc) => {
                        const { Icone } = calc;
                        return (
                          <li key={calc.slug}>
                            <Link
                              to={`/calculateurs/${calc.slug}`}
                              onClick={fermer}
                              className="flex items-start gap-3 rounded-lg px-2 py-2 transition-colors duration-150 hover:bg-ink-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
                            >
                              <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-ink-200 bg-ink-50">
                                <Icone
                                  className="h-3.5 w-3.5 text-accent-600"
                                  aria-hidden={true}
                                />
                              </span>
                              <span className="min-w-0">
                                <span className="block text-sm font-semibold leading-snug text-ink-900">
                                  {calc.titre}
                                </span>
                                <span className="mt-0.5 block text-xs font-normal leading-snug text-ink-500">
                                  {calc.chapo}
                                </span>
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between border-t border-ink-200 bg-ink-50 px-6 py-3">
                <p className="text-xs font-normal text-ink-500">
                  Barèmes, plafonds et taux lus côté serveur.
                </p>
                <Link
                  to="/calculateurs"
                  onClick={fermer}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-900 hover:text-accent-600"
                >
                  Tous les calculateurs
                  <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}