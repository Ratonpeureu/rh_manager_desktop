import React, { useMemo, useState } from 'react';

import { Link } from 'react-router-dom';
import { MenuIcon, XIcon } from 'lucide-react';

import { CalculateursMenu } from './CalculateursMenu';
import { CALCULATEURS, FAMILLES } from '@/components/calculateurs/registry';
import { OutilsRhMenu } from './OutilsRhMenu';
import { OUTILS_RH } from './OutilsRhMenu';
import logoRhManager from '../../../assets/logo.webp';
import { LanguageSwitcher } from '@/i18n/LanguageSwitcher';

export function Header() {
  const [menuMobile, setMenuMobile] = useState(false);

  const groupes = useMemo(
    () =>
      FAMILLES.map((famille) => ({
        famille,
        items: CALCULATEURS.filter((c) => c.famille === famille),
      })).filter((g) => g.items.length > 0),
    [],
  );

  return (
    <header className="sticky top-0 z-50 border-b border-ink-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-6">
        <Link
          to="/"
          aria-label="rh_manager — accueil"
          className="flex shrink-0 items-center gap-2.5"
        >
          {/* Logo en lock-up : on contraint la HAUTEUR, la largeur suit le ratio. */}
          <img
            src={logoRhManager}
            alt="Logo rh_manager"
            height={102}
            className="h-9 w-auto max-w-[170px] shrink-0 object-contain"
          />
        </Link>

        <nav
          aria-label="Navigation principale"
          className="hidden items-center gap-8 text-sm font-semibold text-ink-600 md:flex"
        >
          <Link
            to="/guides/config_pai"
            className="transition-colors duration-150 hover:text-ink-900"
          >
            Paie Sénégal
          </Link>

          <CalculateursMenu />

          <OutilsRhMenu />

          <Link
            to="/extensions"
            className="transition-colors duration-150 hover:text-ink-900"
          >
            Extensions
          </Link>

          <Link
            to="/modules#module-disciplinaire"
            className="transition-colors duration-150 hover:text-ink-900"
          >
            Discipline RH
          </Link>

          <Link
            to="/actualites"
            className="transition-colors duration-150 hover:text-ink-900"
          >
            Blog RH
          </Link>

          <Link
            to="/emplois"
            className="transition-colors duration-150 hover:text-ink-900"
          >
            Emploi
          </Link>
        </nav>

        <div className="flex shrink-0 items-center gap-3">
          <LanguageSwitcher compact />
          <Link
            to="/login"
            className="hidden text-sm font-semibold text-ink-600 transition-colors duration-150 hover:text-ink-900 sm:inline-flex"
          >
            Se connecter
          </Link>

          <Link
            to="/signup"
            className="btn-primary inline-flex items-center justify-center whitespace-nowrap"
          >
            Essai gratuit
          </Link>

          <button
            type="button"
            aria-expanded={menuMobile}
            aria-controls="nav-mobile"
            aria-label={menuMobile ? 'Fermer le menu' : 'Ouvrir le menu'}
            onClick={() => setMenuMobile((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-ink-200 text-ink-700 md:hidden"
          >
            {menuMobile ? (
              <XIcon className="h-4 w-4" aria-hidden="true" />
            ) : (
              <MenuIcon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {menuMobile && (
        <div
          id="nav-mobile"
          className="max-h-[70vh] overflow-y-auto border-t border-ink-200 bg-white px-6 py-4 md:hidden"
        >
          <details className="group border-b border-ink-100 pb-3">
            <summary className="flex cursor-pointer list-none items-center justify-between py-2 text-sm font-semibold text-ink-900">
              Calculateurs
              <span className="text-ink-400 group-open:hidden">+</span>
              <span className="hidden text-ink-400 group-open:inline">−</span>
            </summary>

            <div className="mt-2 space-y-4">
              {groupes.map((groupe) => (
                <div key={groupe.famille}>
                  <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-400">
                    {groupe.famille}
                  </div>
                  <ul>
                    {groupe.items.map((calc) => (
                      <li key={calc.slug}>
                        <Link
                          to={`/calculateurs/${calc.slug}`}
                          onClick={() => setMenuMobile(false)}
                          className="block py-1.5 text-sm text-ink-600"
                        >
                          {calc.titre}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}

              <Link
                to="/calculateurs"
                onClick={() => setMenuMobile(false)}
                className="block py-1.5 text-sm font-semibold text-accent-600"
              >
                Tous les calculateurs
              </Link>
            </div>
          </details>

          <details className="group border-b border-ink-100 pb-3">
            <summary className="flex cursor-pointer list-none items-center justify-between py-2 text-sm font-semibold text-ink-900">
              Outils gratuits
              <span className="text-ink-400 group-open:hidden">+</span>
              <span className="hidden text-ink-400 group-open:inline">−</span>
            </summary>
            <ul className="mt-2">
              {OUTILS_RH.map((outil) => (
                <li key={outil.slug}>
                  <Link
                    to={outil.to}
                    onClick={() => setMenuMobile(false)}
                    className="block py-1.5 text-sm text-ink-600"
                  >
                    {outil.titre}
                  </Link>
                </li>
              ))}
            </ul>
          </details>

          {[
            { to: '/guides/config_pai', label: 'Paie Sénégal' },
            { to: '/extensions', label: 'Extensions' },
            { to: '/modules#module-disciplinaire', label: 'Discipline RH' },
            { to: '/actualites', label: 'Blog RH' },
            { to: '/emplois', label: 'Emploi' },
          ].map((lien) => (
            <Link
              key={lien.to}
              to={lien.to}
              onClick={() => setMenuMobile(false)}
              className="block border-b border-ink-100 py-3 text-sm font-semibold text-ink-700"
            >
              {lien.label}
            </Link>
          ))}

          <div className="pt-3"><LanguageSwitcher /></div>
        </div>
      )}
    </header>
  );
}