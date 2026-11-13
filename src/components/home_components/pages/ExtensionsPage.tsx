import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeftIcon } from 'lucide-react';
import { Header } from '@/components/home_components/sections/Header';
import { Footer } from '@/components/home_components/sections/footer';
import { ExtensionCard } from '@/components/home_components/extensions/ExtensionCard';
import { useExtensionCatalog } from '@/components/home_components/hooks/useExtensionCatalog';
import { tt } from '@/i18n/translate';

/** Catalogue public : mise en avant + accès direct aux guides. Aucune session. */
export function ExtensionsPage() {
  const { items } = useExtensionCatalog();
  const [hero, ...rest] = items;

  return (
    <div className="w-full bg-ink-50 text-ink-900">
      <Header />

      <main className="mx-auto max-w-7xl px-6 py-16">
        <Link
          to="/"
          className="mb-8 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-600 transition-colors duration-150 ease-out hover:text-ink-900">
          
          <ChevronLeftIcon className="h-4 w-4" aria-hidden="true" />{tt("Retour à l’accueil")}</Link>

        <div className="mb-12 max-w-3xl">
          <div className="label-micro mb-3">{tt("Marketplace rh_manager")}</div>
          <h1 className="section-title mb-4">{tt("Extensions officielles")}</h1>
          <p className="text-lg leading-relaxed text-ink-600">{tt("Quatre extensions maintenues par l’équipe rh_manager, chacune avec sa marque et sa documentation publique. Consultez les guides librement, sans compte.")}</p>
        </div>

        {hero &&
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.3fr_1fr]">
            <ExtensionCard extension={hero} featured />
            <div className="space-y-4">
              {rest.map((extension) =>
            <ExtensionCard key={extension.key} extension={extension} />
            )}
            </div>
          </div>
        }
      </main>

      <Footer />
    </div>);

}