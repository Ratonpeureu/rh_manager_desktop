import React from 'react';
import { Link } from 'react-router-dom';
import { extensions } from '../../data/extensions';
import { BrandMark } from '../BrandMark';
import { extPath } from '../../routes';
import { tt } from '@/i18n/translate';

export function PortfolioTable() {
  if (extensions.length === 0) return null;

  const showAdoption = extensions.some((extension) => extension.installs || extension.rating);

  return (
    <section className="border-y border-ash-200 bg-paper">
      <div className="mx-auto max-w-shell px-5 py-20 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-bold tracking-tight text-ash-900 lg:text-4xl">{tt("Vue d’ensemble du portefeuille")}</h2>
          <p className="mt-4 text-[16px] leading-8 text-ash-600">{tt("Catégorie, public cible")}{showAdoption ? tt(", adoption") : ''}{" "}{tt("et capacité principale pour chaque extension du catalogue.")}</p>
        </div>

        <div className="mt-9 overflow-x-auto rounded-2xl border border-ash-200">
          <table className="w-full min-w-[720px] text-start text-sm">
            <thead className="bg-ash-50">
              <tr>
                <th scope="col" className="px-5 py-3.5 font-semibold text-ash-900">{tt("Produit")}</th>
                <th scope="col" className="px-5 py-3.5 font-semibold text-ash-900">{tt("Catégorie")}</th>
                <th scope="col" className="px-5 py-3.5 font-semibold text-ash-900">{tt("Public cible")}</th>
                {showAdoption &&
                <th scope="col" className="px-5 py-3.5 font-semibold text-ash-900">{tt("Adoption")}</th>
                }
                <th scope="col" className="px-5 py-3.5 font-semibold text-ash-900">{tt("Capacité principale")}</th>
              </tr>
            </thead>
            <tbody>
              {extensions.map((extension) =>
              <tr
                key={extension.slug}
                className="border-t border-ash-200 transition-colors duration-150 ease-out hover:bg-ash-50">
                  <td className="px-5 py-4">
                    <Link
                    to={extPath(extension.slug)}
                    className="flex items-center gap-3 font-display text-[15px] font-semibold text-ash-900">
                      <BrandMark slug={extension.slug} className="h-7 w-7" />
                      {extension.name}
                      {extension.formerName &&
                    <span className="font-sans text-xs font-normal text-ash-400">
                          ex {extension.formerName}
                        </span>
                    }
                    </Link>
                  </td>
                  <td className="px-5 py-4">
                    <span className="flex items-center gap-2">
                      <span
                      className="h-5 w-5 rounded-md border border-ash-200"
                      style={{ backgroundColor: extension.signature }}
                      aria-hidden="true" />
                    
                      {extension.version &&
                    <code className="font-mono text-[13px] text-ash-700">v{extension.version}</code>
                    }
                      <span className="text-ash-500">{extension.category}</span>
                    </span>
                  </td>
                  <td className="px-5 py-4 text-ash-600">{extension.audience ?? '—'}</td>
                  {showAdoption &&
                <td className="px-5 py-4">
                      {extension.installs &&
                  <span className="text-[15px] text-ash-900">
                          {extension.installs} installations
                        </span>
                  }
                      {extension.rating &&
                  <span className="mt-0.5 block text-xs text-ash-500">
                          {extension.rating} / 5
                          {extension.reviews ? tt("· {{reviews}} avis", { reviews: extension.reviews }) : ''}
                        </span>
                  }
                      {!extension.installs && !extension.rating &&
                  <span className="text-ash-500">—</span>
                  }
                    </td>
                }
                  <td className="px-5 py-4 text-ash-600">{extension.features[0]?.title ?? '—'}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-12 grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
          {extensions.map((extension) =>
          <div key={extension.slug} className="border-t-2 border-ash-900 pt-4">
              <h3 className="text-[15px] font-semibold text-ash-900">{extension.name}</h3>
              <p className="mt-2 text-sm leading-6 text-ash-600">
                {extension.positioning ?? extension.shortDescription}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>);

}