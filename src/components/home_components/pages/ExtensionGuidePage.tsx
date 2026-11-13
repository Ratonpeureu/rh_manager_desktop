import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeftIcon } from 'lucide-react';
import { Header } from '@/components/home_components/sections/Header';
import { Footer } from '@/components/home_components/sections/footer';
import { ExtensionBrandMark } from '@/components/home_components/extensions/ExtensionBrandMark';
import { ExtensionLottie } from '@/components/home_components/extensions/ExtensionLottie';
import { ExtensionGuideView } from '@/components/home_components/extensions/ExtensionGuideView';
import { useExtensionCatalog } from '@/components/home_components/hooks/useExtensionCatalog';
import { findExtensionBySlug } from '@/components/home_components/lib/extensionsApi';
import { EXTENSIONS_BASE_PATH, extensionGuidePath } from '../lib/extensionsEndpoints';
import { tt } from '@/i18n/translate';

/**
 * Guide public d'une extension.
 * Même structure documentaire que les autres guides rh_manager : en-tête de
 * marque, sommaire ancré, sections Markdown, FAQ. Lecture seule, sans session.
 */
export function ExtensionGuidePage() {
  const { slug } = useParams<{slug: string;}>();
  const { items, status } = useExtensionCatalog();
  const extension = findExtensionBySlug(items, slug);
  const others = items.filter((item) => item.key !== extension?.key);

  if (!extension) {
    return (
      <div className="w-full bg-ink-50 text-ink-900">
        <Header />
        <main className="mx-auto max-w-3xl px-6 py-24">
          <h1 className="section-title mb-4">
            {status === 'loading' ? tt("Chargement du guide…") : tt("Extension introuvable")}
          </h1>
          {status !== 'loading' &&
          <>
              <p className="mb-6 text-ink-600">{tt("Aucune extension ne correspond à « {{slug}} ». Le catalogue a peut-être évolué.", { slug })}</p>
              <Link to={EXTENSIONS_BASE_PATH} className="btn-outline">{tt("Voir toutes les extensions")}</Link>
            </>
          }
        </main>
        <Footer />
      </div>);

  }

  return (
    <div className="w-full bg-ink-50 text-ink-900">
      <Header />

      <main>
        {/* En-tête aux couleurs de l'extension. Le Lottie est clippé par le
             conteneur `relative overflow-hidden` : aucun débordement possible. */}
        <header
          className="relative overflow-hidden border-b border-ink-200"
          style={{ backgroundColor: extension.signatureSoft }}>
          
          <div
            className="pointer-events-none absolute -end-10 -top-16 h-72 w-72 opacity-70"
            aria-hidden="true">
            
            <ExtensionLottie src={extension.lottieSrc} className="h-full w-full" />
          </div>

          <div className="relative mx-auto max-w-7xl px-6 py-14">
            <Link
              to={EXTENSIONS_BASE_PATH}
              className="mb-8 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-700 transition-colors duration-150 ease-out hover:text-ink-900">
              
              <ChevronLeftIcon className="h-4 w-4" aria-hidden="true" />{tt("Marketplace")}</Link>

            <div className="flex flex-wrap items-center gap-6">
              <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-ink-200 bg-white shadow-raise">
                <ExtensionBrandMark extension={extension} className="h-12 w-12" animated />
              </span>
              <div className="min-w-0">
                <span
                  className="inline-flex rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.12em]"
                  style={{ backgroundColor: extension.signature, color: extension.onSignature }}>
                  
                  {extension.category}
                </span>
                <h1 className="mt-2 font-display text-5xl leading-none tracking-tight text-ink-900">
                  {extension.name}
                </h1>
                <p className="mt-2 text-sm font-semibold" style={{ color: extension.signature }}>
                  {extension.tagline}
                </p>
              </div>
            </div>

            <p className="mt-6 max-w-2xl text-[15px] leading-7 text-ink-700">
              {extension.longDescription || extension.shortDescription}
            </p>

            {(extension.version || extension.publisher || extension.updated) &&
            <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-2 text-xs text-ink-600">
                {extension.publisher &&
              <div>
                    <dt className="label-micro">{tt("Éditeur")}</dt>
                    <dd className="mt-0.5 font-semibold text-ink-900">{extension.publisher}</dd>
                  </div>
              }
                {extension.version &&
              <div>
                    <dt className="label-micro">{tt("Version")}</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-ink-900">
                      v{extension.version}
                    </dd>
                  </div>
              }
                {extension.updated &&
              <div>
                    <dt className="label-micro">{tt("Mise à jour")}</dt>
                    <dd className="mt-0.5 font-semibold text-ink-900">{extension.updated}</dd>
                  </div>
              }
              </dl>
            }
          </div>
        </header>

        <div className="mx-auto max-w-7xl px-6 py-16">
          <ExtensionGuideView extension={extension} />

          {others.length > 0 &&
          <div className="mt-20 border-t border-ink-200 pt-10">
              <div className="label-micro mb-4">{tt("Autres guides d’extensions")}</div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {others.map((other) =>
              <Link
                key={other.key}
                to={extensionGuidePath(other.slug)}
                className="panel panel-hover flex items-center gap-3 p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900">
                
                    <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-ink-200"
                  style={{ backgroundColor: other.signatureSoft }}>
                  
                      <ExtensionBrandMark extension={other} className="h-6 w-6" />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-display text-lg leading-none text-ink-900">
                        {other.name}
                      </span>
                      <span className="mt-1 block truncate text-xs text-ink-500">
                        {other.tagline}
                      </span>
                    </span>
                  </Link>
              )}
              </div>
            </div>
          }
        </div>
      </main>

      <Footer />
    </div>);

}