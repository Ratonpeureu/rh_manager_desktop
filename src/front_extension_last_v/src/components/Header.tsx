import React, { useState } from 'react';
import { MenuIcon, XIcon, LayoutGridIcon } from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { EXT_BASE } from '../routes';
import { tt } from '@/i18n/translate';

const links = [
{ to: EXT_BASE, label: tt("Catalogue") },
{ to: `${EXT_BASE}/documentation`, label: tt("Documentation") },
{ to: `${EXT_BASE}/marque`, label: tt("Système de marque") }];


export function Header() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  return (
    <header className="sticky top-0 z-40 border-b border-ash-200 bg-canvas/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-shell items-center gap-6 px-5 lg:px-8">
        <Link
          to={EXT_BASE}
          className="flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-slateblue-500"
          onClick={() => setOpen(false)}>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ash-900 text-paper">
            <LayoutGridIcon className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display text-[17px] font-semibold tracking-tight text-ash-900">{tt("Suite RH")}{" "}<span className="text-ash-400">/</span>{" "}{tt("Marketplace")}</span>
        </Link>

        <nav className="ms-auto hidden items-center gap-1 md:flex" aria-label={tt("Navigation principale")}>
          {links.map((link) =>
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === EXT_BASE}
            className={({ isActive }) =>
            [
            'rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 ease-out',
            isActive || link.to !== EXT_BASE && location.pathname.startsWith(link.to) ?
            'bg-ash-100 text-ash-900' :
            'text-ash-600 hover:bg-ash-100/70 hover:text-ash-900'].
            join(' ')
            }>
              {link.label}
            </NavLink>
          )}
        </nav>

        <div className="ms-auto flex items-center gap-2 md:ms-0">
          <a
            href="#catalogue"
            className="hidden rounded-lg bg-slateblue-500 px-4 py-2 text-sm font-semibold text-paper transition-colors duration-150 ease-out hover:bg-slateblue-600 md:inline-flex">{tt("Explorer les extensions")}</a>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-label={open ? tt("Fermer le menu") : tt("Ouvrir le menu")}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-ash-200 bg-paper text-ash-700 transition-colors duration-150 ease-out hover:bg-ash-100 md:hidden">
            {open ? <XIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open &&
      <nav className="border-t border-ash-200 bg-paper px-5 py-3 md:hidden" aria-label={tt("Navigation mobile")}>
          {links.map((link) =>
        <NavLink
          key={link.to}
          to={link.to}
          end={link.to === EXT_BASE}
          onClick={() => setOpen(false)}
          className={({ isActive }) =>
          [
          'block rounded-lg px-3 py-2.5 text-sm font-medium',
          isActive ? 'bg-ash-100 text-ash-900' : 'text-ash-600'].
          join(' ')
          }>
              {link.label}
            </NavLink>
        )}
        </nav>
      }
    </header>);

}