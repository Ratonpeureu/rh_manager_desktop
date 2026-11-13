import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircleIcon, XIcon } from 'lucide-react';
import type { Extension } from '../../types/extension';
import type { UseExtensionInstallation } from '../../hooks/useExtensionInstallation';
import { BrandMark } from '../BrandMark';
import { ConnectionSection, type BrandTheme } from './ConnectionSection';
import { ScopeSection } from './ScopeSection';
import { SyncSection } from './SyncSection';
import { tt } from '@/i18n/translate';

interface ExtensionConfiguratorProps {
  extension: Extension;
  installation: UseExtensionInstallation;
  open: boolean;
  onClose: () => void;
  /** Déclenché après une connexion réussie : la page referme le panneau et focus l'icône config. */
  onInstalled: () => void;
}

export function ExtensionConfigurator({
  extension,
  installation,
  open,
  onClose,
  onInstalled
}: ExtensionConfiguratorProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  const {
    entry,
    isConnected,
    marketplaceLoading,
    marketplaceError,
    install,
    installing,
    installError,
    scopes,
    scopesLoading,
    scopesError,
    reloadScopes,
    saveScope,
    history,
    historyLoading,
    historyError,
    reloadHistory,
    connect,
    disconnect,
    runSync
  } = installation;

  const brand: BrandTheme = {
    signature: extension.signature,
    signatureSoft: extension.signatureSoft,
    onSignature: extension.onSignature
  };

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    if (panel && !panel.contains(document.activeElement)) panel.focus();
  }, [open]);

  useEffect(() => {
    if (open && isConnected) {
      void reloadScopes();
      void reloadHistory();
    }
  }, [open, isConnected, reloadScopes, reloadHistory]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end" role="presentation">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="absolute inset-0 bg-ash-900/40"
            onClick={onClose}
          />

          <motion.div
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={tt("Configuration de {{name}}", { name: extension.name })}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 24 }}
            transition={{ duration: 0.26, ease: [0.23, 1, 0.32, 1] }}
            className="relative flex h-full w-full max-w-2xl flex-col overflow-y-auto bg-paper shadow-soft outline-none">
            <header
              className="sticky top-0 z-10 flex items-start justify-between gap-4 px-6 py-5"
              style={{ backgroundColor: extension.signatureSoft }}>
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-paper">
                  <BrandMark slug={extension.slug} className="h-7 w-7" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-xl font-bold tracking-tight text-ash-900">{tt("Configurer {{name}}", { name: extension.name })}</h2>
                  <p className="mt-0.5 text-sm" style={{ color: extension.signature }}>
                    {extension.tagline}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label={tt("Fermer la configuration")}
                className="rounded-xl bg-paper p-2 text-ash-600 transition-colors duration-150 ease-out hover:text-ash-900">
                <XIcon className="h-4 w-4" aria-hidden="true" />
              </button>
            </header>

            {marketplaceLoading && !entry ? (
              <div className="grid gap-3 px-6 py-7">
                {[0, 1, 2].map((index) => (
                  <div key={index} className="h-24 animate-pulse rounded-2xl bg-ash-100" />
                ))}
              </div>
            ) : !entry ? (
              <p
                role="alert"
                className="m-6 flex items-start gap-2 rounded-xl bg-ash-100 px-4 py-3 text-sm text-ash-900">
                <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                {marketplaceError ?? tt("Catalogue indisponible.")}
              </p>
            ) : (
              <>
                <ConnectionSection
                  extensionName={extension.name}
                  entry={entry}
                  brand={brand}
                  onInstall={install}
                  installing={installing}
                  installError={installError}
                  onConnect={connect}
                  onDisconnect={disconnect}
                  onConnected={onInstalled}
                  autoFocus
                />

                {isConnected && (
                  <>
                    <ScopeSection
                      supportedResources={entry.supported_resources}
                      scopes={scopes}
                      loading={scopesLoading}
                      error={scopesError}
                      brand={brand}
                      onReload={() => void reloadScopes()}
                      onSave={saveScope}
                    />

                    <SyncSection
                      history={history}
                      loading={historyLoading}
                      error={historyError}
                      brand={brand}
                      onReload={() => void reloadHistory()}
                      onRun={runSync}
                    />
                  </>
                )}
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}