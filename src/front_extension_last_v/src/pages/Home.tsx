import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { SearchIcon, XIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { extensions } from '../data/extensions';
import { families } from '../data/marketplace';
import { BrandMark } from '../components/BrandMark';
import { ExtensionCard } from '../components/ExtensionCard';
import { FamilySection } from '../components/home/FamilySection';
import { PortfolioTable } from '../components/home/PortfolioTable';
import { BrandLottie } from '../components/BrandLottie';
import { extPath } from '../routes';

export function Home() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<string>('toutes');

  /** Les familles proviennent du branding backend, jamais d'une liste locale. */
  const filters = useMemo(
    () => [
    { key: 'toutes', label: 'Toutes les extensions' },
    ...families.map((family) => ({ key: family.key as string, label: family.label }))],

    [families.length]
  );

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return extensions.filter((extension) => {
      const matchesFilter = filter === 'toutes' || extension.family === filter;
      if (!matchesFilter) return false;
      if (!needle) return true;
      const haystack = [
      extension.name,
      extension.tagline,
      extension.category,
      extension.shortDescription,
      extension.positioning ?? '',
      ...extension.keywords,
      ...extension.features.map((feature) => feature.title)].

      join(' ').
      toLowerCase();
      return haystack.includes(needle);
    });
  }, [query, filter]);

  const isBrowsing = query.trim().length > 0 || filter !== 'toutes';
  const featured = extensions[0];
  const supporting = extensions.slice(1);

  return (
    <main>
      <section className="mx-auto max-w-shell px-5 pb-12 pt-16 lg:px-8 lg:pt-20">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-center lg:gap-16">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-ash-500">
              Suite RH · {extensions.length} extensions
            </p>
            <h1 className="mt-4 font-display text-[42px] font-bold leading-[1.05] tracking-tight text-ash-900 lg:text-[58px]">
              Le marketplace des extensions RH.
            </h1>
            <p className="mt-5 max-w-xl text-[17px] leading-8 text-ash-600">
              {extensions.map((extension) => extension.category).join(', ')}. Chaque extension
              s’installe indépendamment, avec sa propre identité et sa documentation utilisateur
              complète.
            </p>

            <div className="mt-8 flex items-center gap-2 rounded-xl border border-ash-300 bg-paper px-4 py-3 shadow-soft focus-within:border-slateblue-500">
              <SearchIcon className="h-4 w-4 shrink-0 text-ash-400" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Rechercher une extension, une fonctionnalité, un mot-clé…"
                aria-label="Rechercher une extension"
                className="w-full bg-transparent text-[15px] text-ash-900 outline-none placeholder:text-ash-400" />
              
              {query &&
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Effacer la recherche"
                className="rounded-md p-1 text-ash-400 transition-colors duration-150 ease-out hover:bg-ash-100 hover:text-ash-700">
                  <XIcon className="h-4 w-4" />
                </button>
              }
            </div>

            {filters.length > 1 &&
            <div className="mt-4 flex flex-wrap gap-2">
                {filters.map((item) =>
              <button
                key={item.key}
                type="button"
                onClick={() => setFilter(item.key)}
                aria-pressed={filter === item.key}
                className={[
                'rounded-lg border px-3 py-1.5 text-[13px] font-medium transition-colors duration-150 ease-out',
                filter === item.key ?
                'border-ash-900 bg-ash-900 text-paper' :
                'border-ash-300 bg-paper text-ash-600 hover:bg-ash-100'].
                join(' ')}>
                    {item.label}
                  </button>
              )}
              </div>
            }
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-2">
            {extensions.map((extension, index) =>
            <motion.div
              key={extension.slug}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: index * 0.05, ease: [0.23, 1, 0.32, 1] }}>
                <Link
                to={extPath(extension.slug)}
                className="relative flex aspect-square flex-col justify-between overflow-hidden rounded-3xl p-5 transition-transform duration-200 ease-out hover:-translate-y-1"
                style={{ backgroundColor: extension.signature }}
                aria-label={`${extension.name} — ${extension.tagline}`}>
                  <BrandLottie slug={extension.slug} className="absolute inset-0 h-full w-full" />
                  <span className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-paper">
                    <BrandMark slug={extension.slug} className="h-8 w-8" animated />
                  </span>
                  <span className="relative">
                    <span
                    className="block font-display text-xl font-bold tracking-tight"
                    style={{ color: extension.onSignature }}>
                      {extension.name}
                    </span>
                    <span
                    className="block text-xs"
                    style={{ color: extension.onSignature, opacity: 0.85 }}>
                      {extension.category}
                    </span>
                  </span>
                </Link>
              </motion.div>
            )}
          </div>
        </div>
      </section>

      <section id="catalogue" className="mx-auto max-w-shell scroll-mt-24 px-5 py-12 lg:px-8">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-ash-200 pb-5">
          <h2 className="font-display text-2xl font-bold tracking-tight text-ash-900">Catalogue</h2>
          <p className="text-sm text-ash-500">
            {results.length} extension{results.length > 1 ? 's' : ''}
            {isBrowsing ? ' correspondant à votre recherche' : ' disponibles'}
          </p>
        </div>

        {results.length === 0 &&
        <div className="mt-10 rounded-2xl border border-dashed border-ash-300 bg-paper p-10 text-center">
            <p className="font-display text-lg font-semibold text-ash-900">
              Aucune extension ne correspond
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ash-600">
              Essayez un autre terme, ou réinitialisez la recherche pour revoir tout le catalogue.
            </p>
            <button
            type="button"
            onClick={() => {
              setQuery('');
              setFilter('toutes');
            }}
            className="mt-6 rounded-xl bg-ash-900 px-4 py-2.5 text-sm font-semibold text-paper transition-opacity duration-150 ease-out hover:opacity-90">
              Réinitialiser
            </button>
          </div>
        }

        {results.length > 0 && !isBrowsing && featured &&
        <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
            <ExtensionCard extension={featured} featured />
            <div className="grid content-start gap-4">
              {supporting.map((extension) =>
            <ExtensionCard key={extension.slug} extension={extension} />
            )}
            </div>
          </div>
        }

        {results.length > 0 && isBrowsing &&
        <div className="mt-8 grid gap-4 md:grid-cols-2">
            {results.map((extension) =>
          <ExtensionCard key={extension.slug} extension={extension} />
          )}
          </div>
        }
      </section>

      <FamilySection />
      <PortfolioTable />
    </main>);

}