// components/home_components/sections/ExtensionsShowcase.tsx
import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRightIcon, PuzzleIcon } from 'lucide-react';
import { SectionHeader } from './SectionHeader';
import { ExtensionCard } from '../extensions/ExtensionCard';
import { useExtensionCatalog } from '../hooks/useExtensionCatalog';
import { EXTENSIONS_BASE_PATH, extensionGuidePath } from '../lib/extensionsEndpoints';

/**
 * Vitrine publique du marketplace.
 *
 * Aucune session requise : le catalogue est hydraté par `useExtensionCatalog()`
 * (endpoints publics `/content`, `/guide`, `/logo`, `/lottie`). Le statut
 * d'installation n'est volontairement PAS affiché — ici on met les extensions
 * en avant et on ouvre leur guide, on ne gère pas leur connexion.
 */
export function ExtensionsShowcase() {
  const { items, status } = useExtensionCatalog();
  const [hero, ...rest] = items;

  return (
    <section id="extensions" className="py-24">
      <div className="mx-auto max-w-7xl px-6">
        <div className="mb-12 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeader
            eyebrow="Marketplace"
            title="Des extensions signées, prêtes à brancher"
            description="Chaque extension a sa marque, son logo et son guide utilisateur. Ouvrez la documentation publique, sans compte."
          />
          <Link to={EXTENSIONS_BASE_PATH} className="btn-outline mb-12 shrink-0 whitespace-nowrap">
            Tout le marketplace
            <ArrowUpRightIcon className="ml-2 h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {status === 'error' && (
          <p className="mb-6 text-sm text-ink-500">
            Catalogue affiché en mode dégradé : les fiches détaillées seront complétées dès que
            rh_manager répond.
          </p>
        )}

        {hero && (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.3fr_1fr]">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
              className="h-full"
            >
              {/* ✅ SUPPRIMER le Link autour de ExtensionCard */}
              <ExtensionCard extension={hero} featured />
            </motion.div>

            <div className="space-y-4">
              {rest.map((extension, idx) => (
                <motion.div
                  key={extension.key}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.26, delay: idx * 0.05, ease: [0.23, 1, 0.32, 1] }}
                >
                  {/* ✅ SUPPRIMER le Link autour de ExtensionCard */}
                  <ExtensionCard extension={extension} />
                </motion.div>
              ))}

              <Link
                to={EXTENSIONS_BASE_PATH}
                className="panel panel-hover flex items-center gap-3 p-5 text-sm font-bold text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-ink-200 bg-accent-50 shadow-flat">
                  <PuzzleIcon className="h-5 w-5 text-accent-600" aria-hidden="true" />
                </span>
                Voir toutes les extensions et leurs guides
                <ArrowUpRightIcon className="ml-auto h-4 w-4 text-ink-500" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}