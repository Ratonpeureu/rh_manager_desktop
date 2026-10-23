import React from 'react';
import { Link } from 'react-router-dom';
import { extensions } from '../data/extensions';
import { BrandMark } from './BrandMark';
import { EXT_BASE, extPath } from '../routes';

export function Footer() {
  return (
    <footer className="mt-24 border-t border-ash-200 bg-paper">
      <div className="mx-auto grid max-w-shell gap-10 px-5 py-14 lg:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
        <div>
          <p className="font-display text-lg font-semibold tracking-tight text-ash-900">
            Suite RH — Marketplace
          </p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-ash-500">
            Des extensions indépendantes, une même gamme visuelle. Documentation utilisateur complète
            pour chaque produit, servie par rh_manager.
          </p>
        </div>

        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-ash-400">Extensions</h2>
          <ul className="mt-4 space-y-2.5">
            {extensions.map((extension) =>
            <li key={extension.slug}>
                <Link
                to={extPath(extension.slug)}
                className="group flex items-center gap-2.5 text-sm font-medium text-ash-600 transition-colors duration-150 ease-out hover:text-ash-900">
                  <BrandMark slug={extension.slug} className="h-5 w-5" />
                  {extension.name}
                </Link>
              </li>
            )}
          </ul>
        </div>

        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-ash-400">Ressources</h2>
          <ul className="mt-4 space-y-2.5 text-sm font-medium text-ash-600">
            <li>
              <Link to={`${EXT_BASE}/documentation`} className="transition-colors duration-150 ease-out hover:text-ash-900">
                Guides utilisateur
              </Link>
            </li>
            <li>
              <Link to={`${EXT_BASE}/marque`} className="transition-colors duration-150 ease-out hover:text-ash-900">
                Système de marque
              </Link>
            </li>
            <li>
              <Link to={`${EXT_BASE}/marque#formats`} className="transition-colors duration-150 ease-out hover:text-ash-900">
                Formats d’icônes
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-ash-200">
        <p className="mx-auto max-w-shell px-5 py-6 text-xs text-ash-400 lg:px-8">
          {extensions.map((extension) => extension.name).join(', ')} — extensions du même
          portefeuille produit, décrites et servies par rh_manager.
        </p>
      </div>
    </footer>);

}