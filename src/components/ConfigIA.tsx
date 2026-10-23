import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Loader2,
  Settings2,
  ShieldCheck,
  X,
} from 'lucide-react';

import {
  getChatConfigSources,
  updateChatConfigSources,
  type SourceDisponible,
} from '@/lib/api_routes/chat_ia';

type ConfigIAProps = {
  className?: string;
};

function formatSourceName(key: string) {
  return key
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function ConfigIA({ className = '' }: ConfigIAProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [sources, setSources] = useState<SourceDisponible[]>([]);
  const [activeSources, setActiveSources] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;

    async function loadConfig() {
      setLoading(true);
      setError(null);
      setSaved(false);

      try {
        const config = await getChatConfigSources();

        if (cancelled) return;

        setSources(config.sources_disponibles);
        setActiveSources(config.sources_actives);
      } catch (err) {
        if (cancelled) return;

        setError(
          err instanceof Error
            ? err.message
            : 'Impossible de charger la configuration du chatbot.',
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadConfig();

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  const toggleSource = (sourceKey: string) => {
    setSaved(false);

    setActiveSources((currentSources) => {
      if (currentSources.includes(sourceKey)) {
        return currentSources.filter((key) => key !== sourceKey);
      }

      return [...currentSources, sourceKey];
    });
  };

  const saveConfig = async () => {
    setSaving(true);
    setError(null);
    setSaved(false);

    try {
      const config = await updateChatConfigSources(activeSources);

      setSources(config.sources_disponibles);
      setActiveSources(config.sources_actives);
      setSaved(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Impossible de sauvegarder la configuration.',
      );
    } finally {
      setSaving(false);
    }
  };

  const closeModal = () => {
    if (saving) return;
    setIsOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={`h-8 w-8 rounded-md flex items-center justify-center text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-900 ${className}`}
        title="Configurer les accès du chatbot"
        aria-label="Configurer les accès du chatbot"
      >
        <Settings2 className="h-3.5 w-3.5" />
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-[10000] flex items-center justify-center bg-ink-900/40 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="config-ia-title"
            className="flex max-h-[calc(100vh-2rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-ink-200 bg-paper shadow-raise-lg"
          >
            <header className="flex shrink-0 items-center gap-3 border-b border-ink-200 bg-white px-5 py-4">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-accent-600 text-ink-900"
                style={{
                  background:
                    'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
                  boxShadow:
                    'inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 2px 8px -2px rgb(245 197 24 / 0.5)',
                }}
              >
                <ShieldCheck className="h-5 w-5" />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-ink-500">
                  Configuration
                </p>

                <h2
                  id="config-ia-title"
                  className="font-display text-xl leading-tight text-ink-900"
                >
                  Accès aux données IA
                </h2>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="flex h-8 w-8 items-center justify-center rounded-md text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-900 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Fermer la configuration"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
              <div className="mb-5 rounded-xl border border-accent-200 bg-accent-50 px-4 py-3">
                <p className="text-sm leading-relaxed text-ink-800">
                  Choisissez les sources que l'assistant IA est autorisé à
                  consulter. Les sources non activées restent inaccessibles.
                </p>
              </div>

              {error && (
                <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {loading ? (
                <div className="flex min-h-[240px] items-center justify-center">
                  <div className="flex items-center gap-2 text-sm text-ink-500">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Chargement des sources disponibles...
                  </div>
                </div>
              ) : sources.length === 0 ? (
                <div className="rounded-xl border border-ink-200 bg-white px-4 py-8 text-center text-sm text-ink-500">
                  Aucune source disponible.
                </div>
              ) : (
                <div className="space-y-2">
                  {sources.map((source) => {
                    const isActive = activeSources.includes(source.key);

                    return (
                      <button
                        key={source.key}
                        type="button"
                        onClick={() => toggleSource(source.key)}
                        aria-pressed={isActive}
                        className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition-all ${
                          isActive
                            ? 'border-accent-500 bg-accent-50 shadow-flat'
                            : 'border-ink-200 bg-white hover:border-accent-300 hover:bg-ink-50'
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                            isActive
                              ? 'border-accent-600 bg-accent-500 text-ink-900'
                              : 'border-ink-300 bg-white text-transparent'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" strokeWidth={3} />
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-ink-900">
                            {formatSourceName(source.key)}
                          </span>

                          <span className="mt-1 block text-xs leading-relaxed text-ink-500">
                            {source.description}
                          </span>

                          <span className="mt-2 block text-[10px] font-mono uppercase tracking-[0.08em] text-ink-400">
                            {source.champs_autorises.length} champs accessibles
                            {' · '}
                            {source.champs_filtrables.length} filtres
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-ink-200 bg-white px-5 py-4">
              <span className="text-xs text-ink-500">
                {activeSources.length === 0
                  ? 'Aucun accès activé'
                  : `${activeSources.length} source${
                      activeSources.length > 1 ? 's' : ''
                    } activée${
                      activeSources.length > 1 ? 's' : ''
                    }`}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-lg border border-ink-200 bg-white px-4 py-2 text-sm font-semibold text-ink-700 transition-colors hover:bg-ink-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Annuler
                </button>

                <button
                  type="button"
                  onClick={saveConfig}
                  disabled={loading || saving}
                  className="flex items-center gap-2 rounded-lg border border-accent-600 px-4 py-2 text-sm font-semibold text-ink-900 transition-all hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
                  style={{
                    background:
                      'linear-gradient(180deg, #FFE26B 0%, #F5C518 100%)',
                    boxShadow:
                      '0 1px 0 0 rgb(184 136 0 / 0.6), inset 0 1px 0 0 rgb(255 255 255 / 0.7)',
                  }}
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {saved ? 'Enregistré' : 'Enregistrer'}
                </button>
              </div>
            </footer>
          </div>
        </div>
      )}
    </>
  );
}