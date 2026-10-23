import React, { useCallback, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRightIcon,
  ChevronDownIcon,
  FolderOpenIcon,
  ScanLineIcon,
} from 'lucide-react';
import { useFermetureExterieure } from './useFermetureExterieure';

const EASE = [0.23, 1, 0.32, 1] as const;

export interface OutilRh {
  slug: string;
  to: string;
  titre: string;
  chapo: string;
  Icone: typeof ScanLineIcon;
}

/** Registre des outils gratuits — même rôle que CALCULATEURS pour les calculateurs. */
export const OUTILS_RH: OutilRh[] = [
  {
    slug: 'scanner-facture-gratuit',
    to: '/outils/scanner-facture-gratuit',
    titre: 'Scanner de facture',
    chapo: 'Photo de facture → PDF conforme, sans compte.',
    Icone: ScanLineIcon,
  },
  {
    slug: 'ressources',
    to: '/ressources',
    titre: 'Ressources RH',
    chapo: 'Modèles, conventions et référentiels à télécharger.',
    Icone: FolderOpenIcon,
  },
];

export function OutilsRhMenu() {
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

  const actif = OUTILS_RH.some((o) => location.pathname.startsWith(o.to));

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
        aria-controls="menu-outils-rh"
        onClick={() => setOuvert((v) => !v)}
        className={`inline-flex items-center gap-1 rounded-md py-1 transition-colors duration-150 hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2 ${
          actif || ouvert ? 'text-ink-900' : ''
        }`}
      >
        Outils gratuits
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
            id="menu-outils-rh"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: EASE }}
            style={{ width: 'min(34rem, calc(100vw - 3rem))' }}
            className="absolute left-1/2 top-full z-50 -translate-x-1/2 pt-3"
          >
            <div className="overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-xl shadow-ink-900/5">
              <ul className="grid grid-cols-1 gap-1 p-4 sm:grid-cols-2 sm:gap-x-6">
                {OUTILS_RH.map((outil) => {
                  const { Icone } = outil;
                  return (
                    <li key={outil.slug} className="min-w-0">
                      <Link
                        to={outil.to}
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
                            {outil.titre}
                          </span>
                          <span className="mt-0.5 block text-xs font-normal leading-snug text-ink-500">
                            {outil.chapo}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <div className="flex items-center justify-between gap-4 border-t border-ink-200 bg-ink-50 px-4 py-3">
                <p className="text-xs font-normal text-ink-500">
                  Gratuit, sans compte, sans stockage de vos documents.
                </p>
                <Link
                  to="/outils/scanner-facture-gratuit"
                  onClick={fermer}
                  className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-ink-900 hover:text-accent-600"
                >
                  Scanner une facture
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