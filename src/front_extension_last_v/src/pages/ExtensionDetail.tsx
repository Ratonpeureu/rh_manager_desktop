import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeftIcon,
  DownloadIcon,
  Loader2Icon,
  RefreshCwIcon,
  SettingsIcon,
  ShieldCheckIcon,
  StarIcon
} from 'lucide-react';
import { Link, NavLink, useParams, useLocation } from 'react-router-dom';

import { getExtension } from '../data/extensions';
import { useExtensionInstallation } from '../hooks/useExtensionInstallation';
import { BrandMark } from '../components/BrandMark';
import { ExtensionConfigurator } from '../components/extension/ExtensionConfigurator';
import { OverviewPanel } from '../components/detail/OverviewPanel';
import { BrandPanel } from '../components/detail/BrandPanel';
import { GuideView } from '../components/doc/GuideView';
import { NotFound } from './NotFound';
import { EXT_BASE, extPath } from '../routes';
import { tt } from '@/i18n/translate';

type Tab = 'apercu' | 'documentation' | 'marque';

interface ExtensionDetailProps {
  tab: Tab;
}

export function ExtensionDetail({ tab }: ExtensionDetailProps) {
  const { slug } = useParams<{ slug: string }>();
  const { hash } = useLocation();
  const extension = getExtension(slug);
  const installation = useExtensionInstallation(slug);
  const { entry, status, isConnected, marketplaceLoading, marketplaceError, reloadMarketplace } =
    installation;

  const [configOpen, setConfigOpen] = useState(false);
  const [highlightConfig, setHighlightConfig] = useState(false);
  const configButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView();
        return;
      }
    }
    window.scrollTo({ top: 0 });
    document.querySelector<HTMLElement>('[data-tab-pane][data-active="true"]')?.scrollTo({ top: 0 });
  }, [slug, tab, hash]);

  // Après une installation réussie : on referme le panneau, on met le focus
  // sur l'icône de configuration et on l'anime pour inviter à configurer.
  useEffect(() => {
    if (!highlightConfig) return;
    configButtonRef.current?.focus();
    const timer = window.setTimeout(() => setHighlightConfig(false), 2600);
    return () => window.clearTimeout(timer);
  }, [highlightConfig]);

  if (!extension) return <NotFound />;

  const tabs: { key: Tab; label: string; to: string }[] = [
    { key: 'apercu', label: tt("Aperçu"), to: extPath(extension.slug) },
    {
      key: 'documentation',
      label: tt("Documentation"),
      to: extPath(extension.slug, 'documentation')
    },
    { key: 'marque', label: tt("Marque & assets"), to: extPath(extension.slug, 'marque') }
  ];

  // Un état = un libellé. « Indisponible » est réservé au seul cas où le
  // backend a répondu sans erreur mais ne connaît pas cette extension.
  const installLabel = marketplaceLoading
    ? 'Chargement…'
    : marketplaceError
      ? 'Réessayer'
      : !entry
        ? 'Indisponible'
        : isConnected
          ? 'Gérer l’installation'
          : 'Installer l’extension';

  function handlePrimaryAction() {
    if (marketplaceError) {
      void reloadMarketplace();
      return;
    }
    setConfigOpen(true);
  }

  function handleInstalled() {
    setConfigOpen(false);
    setHighlightConfig(true);
  }

  return (
    <main className="pb-8">
      <div style={{ backgroundColor: extension.signatureSoft }}>
        <div className="mx-auto max-w-shell px-5 pb-10 pt-8 lg:px-8">
          <Link
            to={EXT_BASE}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ash-600 transition-colors duration-150 ease-out hover:text-ash-900">
            <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />{tt("Catalogue")}</Link>

          <div className="mt-7 flex flex-col gap-7 lg:flex-row lg:items-start">
            <motion.span
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
              className="flex h-24 w-24 shrink-0 items-center justify-center rounded-3xl bg-paper shadow-soft">
              <BrandMark slug={extension.slug} className="h-14 w-14" animated />
            </motion.span>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-md bg-paper px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-ash-600">
                  {extension.category}
                </span>
                {extension.personality && (
                  <span
                    className="rounded-md px-2 py-1 text-[11px] font-semibold uppercase tracking-wide"
                    style={{ backgroundColor: extension.signature, color: extension.onSignature }}>
                    {extension.personality}
                  </span>
                )}
                {status && (
                  <span className="rounded-md bg-paper px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-ash-600">
                    {status}
                  </span>
                )}
              </div>

              <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-ash-900 lg:text-5xl">
                {extension.name}
              </h1>
              <p className="mt-2 text-lg font-medium" style={{ color: extension.signature }}>
                {extension.tagline}
              </p>
              <p className="mt-4 max-w-2xl text-[15px] leading-7 text-ash-600">
                {extension.shortDescription}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-ash-600">
                {extension.rating && (
                  <span className="inline-flex items-center gap-1.5 font-medium text-ash-900">
                    <StarIcon className="h-4 w-4" aria-hidden="true" /> {extension.rating}
                    {extension.reviews && (
                      <span className="font-normal text-ash-500">{tt("({{reviews}} avis)", { reviews: extension.reviews })}</span>
                    )}
                  </span>
                )}
                {extension.installs && (
                  <span className="inline-flex items-center gap-1.5">
                    <DownloadIcon className="h-4 w-4" aria-hidden="true" /> {extension.installs}{' '}
                    installations
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheckIcon className="h-4 w-4" aria-hidden="true" />{" "}{tt("Données isolées par entreprise")}</span>
              </div>
            </div>

            <div className="flex shrink-0 flex-col gap-2 lg:w-56">
              <div className="flex items-stretch gap-2">
                <button
                  type="button"
                  onClick={handlePrimaryAction}
                  disabled={marketplaceLoading}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-opacity duration-150 ease-out hover:opacity-90 disabled:opacity-60"
                  style={{
                    backgroundColor: extension.signature,
                    color: extension.onSignature
                  }}>
                  {marketplaceLoading && (
                    <Loader2Icon className="h-4 w-4 animate-spin" aria-hidden="true" />
                  )}
                  {!marketplaceLoading && marketplaceError && (
                    <RefreshCwIcon className="h-4 w-4" aria-hidden="true" />
                  )}
                  {installLabel}
                </button>

                {isConnected && (
                  <span className="relative inline-flex">
                    {highlightConfig && (
                      <motion.span
                        aria-hidden="true"
                        initial={{ opacity: 0.55, scale: 1 }}
                        animate={{ opacity: 0, scale: 1.35 }}
                        transition={{
                          duration: 0.28,
                          ease: [0.23, 1, 0.32, 1],
                          repeat: 3,
                          repeatDelay: 0.32
                        }}
                        className="pointer-events-none absolute inset-0 rounded-xl"
                        style={{ backgroundColor: extension.signature }}
                      />
                    )}
                    <button
                      ref={configButtonRef}
                      type="button"
                      onClick={() => setConfigOpen(true)}
                      aria-label={tt("Configurer {{name}}", { name: extension.name })}
                      title={tt("Configurer l’extension")}
                      className="relative inline-flex items-center justify-center rounded-xl border bg-paper px-3.5 py-3 outline-none transition-colors duration-150 ease-out focus-visible:ring-2"
                      style={{
                        borderColor: extension.signature,
                        color: extension.signature
                      }}>
                      <SettingsIcon className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </span>
                )}
              </div>

              <Link
                to={extPath(extension.slug, 'documentation')}
                className="rounded-xl border border-ash-300 bg-paper px-5 py-3 text-center text-sm font-semibold text-ash-900 transition-colors duration-150 ease-out hover:bg-ash-100">{tt("Lire le guide")}</Link>

              {marketplaceError && (
                <p
                  role="alert"
                  className="rounded-xl bg-ash-100 px-3 py-2 text-xs leading-5 text-ash-900">
                  {marketplaceError}
                </p>
              )}

              {isConnected && highlightConfig && (
                <p
                  className="rounded-xl px-3 py-2 text-center text-xs font-medium"
                  style={{ backgroundColor: extension.signatureSoft, color: extension.signature }}>{tt("Installation terminée — configurez le périmètre.")}</p>
              )}

              {(extension.version || extension.updated) && (
                <p className="mt-1 text-center text-xs text-ash-500">
                  {[extension.version ? `Version ${extension.version}` : null, extension.updated]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="border-t border-ash-200/70">
          <div
            className="mx-auto flex max-w-shell gap-1 overflow-x-auto px-5 lg:px-8"
            role="tablist">
            {tabs.map((item) => (
              <NavLink
                key={item.key}
                to={item.to}
                end={item.key === 'apercu'}
                className="relative whitespace-nowrap px-4 py-3.5 text-sm font-semibold transition-colors duration-150 ease-out"
                style={{ color: item.key === tab ? extension.signature : '#5a5a52' }}>
                {item.label}
                {item.key === tab && (
                  <motion.span
                    layoutId="tab-underline"
                    className="absolute inset-x-2 bottom-0 h-[3px] rounded-t"
                    style={{ backgroundColor: extension.signature }}
                    transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                  />
                )}
              </NavLink>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-shell px-5 py-14 lg:px-8">
        {tab === 'apercu' && <OverviewPanel extension={extension} />}
        {tab === 'documentation' && <GuideView extension={extension} />}
        {tab === 'marque' && <BrandPanel extension={extension} />}
      </div>

      <ExtensionConfigurator
        extension={extension}
        installation={installation}
        open={configOpen}
        onClose={() => setConfigOpen(false)}
        onInstalled={handleInstalled}
      />
    </main>
  );
}