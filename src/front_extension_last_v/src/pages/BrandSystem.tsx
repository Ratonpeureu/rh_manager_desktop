import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightIcon } from 'lucide-react';
import { extensions } from '../data/extensions';
import { iconFormats, systemRules, families } from '../data/marketplace';
import { BrandMark } from '../components/BrandMark';
import { CopyButton } from '../components/CopyButton';
import { extPath } from '../routes';

export function BrandSystem() {
  return (
    <main className="mx-auto max-w-shell px-5 py-16 lg:px-8">
      <div className="max-w-2xl">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-ash-500">
          Système de marque
        </p>
        <h1 className="mt-4 font-display text-[40px] font-bold leading-[1.08] tracking-tight text-ash-900">
          Une gamme de marques cohérentes
        </h1>
        <p className="mt-5 text-[17px] leading-8 text-ash-600">
          Les règles transversales qui permettent aux vignettes de cohabiter dans un même catalogue,
          puis la charte détaillée de chaque produit — telles que publiées par rh_manager.
        </p>
      </div>

      {systemRules.length > 0 &&
      <section className="mt-14">
          <h2 className="font-display text-2xl font-bold tracking-tight text-ash-900">
            Cohérence transversale
          </h2>
          <div className="mt-6 grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
            {systemRules.map((rule) =>
          <div key={rule.title} className="border-t-2 border-ash-900 pt-4">
                <h3 className="text-[15px] font-semibold text-ash-900">{rule.title}</h3>
                <p className="mt-2 text-sm leading-6 text-ash-600">{rule.text}</p>
              </div>
          )}
          </div>
        </section>
      }

      {iconFormats.length > 0 &&
      <section id="formats" className="mt-16 scroll-mt-24">
          <h2 className="font-display text-2xl font-bold tracking-tight text-ash-900">
            Formats d’icône à produire
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {iconFormats.map((format) =>
          <div key={format.label} className="rounded-2xl border border-ash-200 bg-paper p-5">
                <code className="font-mono text-xs text-ash-500">{format.size}</code>
                <h3 className="mt-2 text-[15px] font-semibold text-ash-900">{format.label}</h3>
                <p className="mt-2 text-sm leading-6 text-ash-600">{format.detail}</p>
              </div>
          )}
          </div>
        </section>
      }

      <section className="mt-16">
        <h2 className="font-display text-2xl font-bold tracking-tight text-ash-900">
          Les vignettes côte à côte
        </h2>
        <p className="mt-3 max-w-2xl text-[15px] leading-7 text-ash-600">
          Rendu en vignette catalogue 400 × 400, fond de couleur pleine reprenant la signature du
          produit.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {extensions.map((extension) =>
          <Link
            key={extension.slug}
            to={extPath(extension.slug, 'marque')}
            className="group flex aspect-square flex-col justify-between rounded-3xl p-6 transition-transform duration-200 ease-out hover:-translate-y-1"
            style={{ backgroundColor: extension.signature }}>
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-paper">
                <BrandMark slug={extension.slug} className="h-10 w-10" animated />
              </span>
              <span>
                <span
                className="block font-display text-2xl font-bold tracking-tight"
                style={{ color: extension.onSignature }}>
                  {extension.name}
                </span>
                {extension.logoShape &&
              <span
                className="block text-sm"
                style={{ color: extension.onSignature, opacity: 0.85 }}>
                    {extension.logoShape}
                  </span>
              }
              </span>
            </Link>
          )}
        </div>
      </section>

      {families.length > 0 &&
      <section className="mt-16">
          <h2 className="font-display text-2xl font-bold tracking-tight text-ash-900">
            Familles de rendu
          </h2>
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            {families.map((family) =>
          <div key={family.key} className="rounded-2xl border border-ash-200 bg-paper p-6">
                <p className="text-xs font-semibold uppercase tracking-wide text-ash-400">
                  {family.label}
                </p>
                <h3
              className="mt-3 text-xl font-semibold tracking-tight text-ash-900"
              style={family.display ? { fontFamily: `"${family.display}", sans-serif` } : undefined}>
                  {family.headline}
                </h3>
                <p className="mt-3 text-sm leading-7 text-ash-600">{family.text}</p>
              </div>
          )}
          </div>
        </section>
      }

      <section className="mt-16">
        <h2 className="font-display text-2xl font-bold tracking-tight text-ash-900">
          Charte par produit
        </h2>
        <div className="mt-6 space-y-4">
          {extensions.map((extension) =>
          <article key={extension.slug} className="rounded-3xl border border-ash-200 bg-paper p-7">
              <div className="flex flex-wrap items-center gap-4">
                <span
                className="flex h-12 w-12 items-center justify-center rounded-xl"
                style={{ backgroundColor: extension.signatureSoft }}>
                  <BrandMark slug={extension.slug} className="h-7 w-7" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-xl font-bold tracking-tight text-ash-900">
                    {extension.name}
                  </h3>
                  <p className="text-sm text-ash-500">{extension.tagline}</p>
                </div>
                <Link
                to={extPath(extension.slug, 'marque')}
                className="ml-auto inline-flex items-center gap-1.5 text-sm font-semibold text-ash-900 transition-colors duration-150 ease-out hover:text-ash-600">
                  Charte complète
                  <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              {extension.palette.length > 0 &&
            <div className="mt-6 flex flex-wrap gap-2">
                  {extension.palette.map((entry) =>
              <span
                key={entry.name + entry.hex}
                className="inline-flex items-center gap-2 rounded-lg border border-ash-200 py-1 pl-1 pr-2">
                      <span
                  className="h-6 w-6 rounded-md"
                  style={{ backgroundColor: entry.hex }}
                  aria-hidden="true" />
                
                      <span className="font-mono text-[12px] text-ash-600">{entry.hex}</span>
                    </span>
              )}
                </div>
            }

              <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-ash-400">
                    Typographie
                  </p>
                  <p className="mt-2 text-sm leading-6 text-ash-700">
                    {[extension.typography.display, extension.typography.sans, extension.typography.mono].
                  filter(Boolean).
                  join(' · ') || '—'}
                  </p>
                  <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-ash-400">
                    Concept de logo
                  </p>
                  <p className="mt-2 text-sm leading-6 text-ash-700">
                    {extension.logo.direction ?? extension.logo.concept ?? '—'}
                  </p>
                </div>
                {extension.logo.primaryPrompt &&
              <div className="rounded-2xl bg-ash-50 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-ash-400">
                        Prompt de génération IA
                      </p>
                      <CopyButton value={extension.logo.primaryPrompt} accent={extension.signature} />
                    </div>
                    <p className="mt-3 font-mono text-[12px] leading-6 text-ash-600">
                      {extension.logo.primaryPrompt}
                    </p>
                  </div>
              }
              </div>
            </article>
          )}
        </div>
      </section>
    </main>);

}