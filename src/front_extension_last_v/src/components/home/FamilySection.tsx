import React from 'react';
import { Link } from 'react-router-dom';
import { extensions } from '../../data/extensions';
import { BrandMark } from '../BrandMark';
import { extPath } from '../../routes';
import { tt } from '@/i18n/translate';

export function FamilySection() {
  if (extensions.length === 0) return null;

  return (
    <section className="mx-auto max-w-shell px-5 py-20 lg:px-8">
      <div className="max-w-2xl">
        <h2 className="font-display text-3xl font-bold tracking-tight text-ash-900 lg:text-4xl">{tt("{{length}} extensions, {{length}} domaines", { length: extensions.length })}</h2>
        <p className="mt-4 text-[16px] leading-8 text-ash-600">{tt("Chaque extension couvre un domaine métier distinct. Voici ce que chacune résout et les capacités qu’elle apporte une fois installée.")}</p>
      </div>

      <div className="mt-10 grid gap-5 lg:grid-cols-2">
        {extensions.map((extension) =>
        <article key={extension.slug} className="rounded-3xl border border-ash-200 bg-paper p-7 shadow-soft">
            <div className="flex items-center gap-2">
              <span
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: extension.signature }}
              aria-hidden="true" />
            
              <span className="ms-1 text-xs font-semibold uppercase tracking-wide text-ash-400">
                {extension.category}
              </span>
            </div>

            <h3 className="mt-4 text-2xl font-semibold tracking-tight text-ash-900">
              {extension.tagline}
            </h3>
            {extension.positioning &&
          <p className="mt-3 text-[15px] leading-7 text-ash-600">{extension.positioning}</p>
          }

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {extension.features.slice(0, 4).map((feature) =>
            <Link
              key={feature.title}
              to={extPath(extension.slug)}
              className="group flex items-center gap-3 rounded-xl border border-ash-200 p-3.5 transition-colors duration-150 ease-out hover:bg-ash-50">
                  <BrandMark slug={extension.slug} className="h-8 w-8" />
                  <span className="min-w-0">
                    <span className="block truncate font-display text-[15px] font-semibold text-ash-900">
                      {feature.title}
                    </span>
                    <span className="block truncate text-xs text-ash-500">{feature.description}</span>
                  </span>
                </Link>
            )}
            </div>
          </article>
        )}
      </div>
    </section>);

}