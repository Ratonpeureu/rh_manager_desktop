import React, { useState } from 'react';
import { AlertCircleIcon, Loader2Icon, PlayIcon, RefreshCwIcon } from 'lucide-react';

import type { ExtensionSyncLogEntry, TriggerSyncResult } from '../../lib/extensions';
import type { BrandTheme } from './ConnectionSection';
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

function formatDate(value: string | null): string {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString(appLocale());
}

interface SyncSectionProps {
  history: ExtensionSyncLogEntry[];
  loading: boolean;
  error: string | null;
  brand: BrandTheme;
  onReload: () => void;
  onRun: () => Promise<TriggerSyncResult>;
}

export function SyncSection({ history, loading, error, brand, onReload, onRun }: SyncSectionProps) {
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState<TriggerSyncResult | null>(null);
  const [runError, setRunError] = useState<string | null>(null);

  async function handleRun() {
    setRunning(true);
    setRunError(null);
    setRunResult(null);
    try {
      setRunResult(await onRun());
    } catch (err) {
      setRunError(err instanceof Error ? err.message : tt("Lancement impossible."));
    } finally {
      setRunning(false);
    }
  }

  return (
    <section aria-labelledby="config-sync" className="px-6 py-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id="config-sync" className="font-display text-lg font-semibold text-ash-900">{tt("Synchronisation")}</h3>
          <p className="mt-1 text-sm leading-6 text-ash-600">{tt("Déclenchement manuel et 50 dernières exécutions enregistrées.")}</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onReload}
            className="inline-flex items-center gap-1.5 rounded-xl border border-ash-300 px-3 py-2 text-sm font-semibold text-ash-900 transition-colors duration-150 ease-out hover:bg-ash-100">
            <RefreshCwIcon className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />{tt("Historique")}</button>
          <button
            type="button"
            onClick={handleRun}
            disabled={running}
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-opacity duration-150 ease-out hover:opacity-90 disabled:opacity-60"
            style={{ backgroundColor: brand.signature, color: brand.onSignature }}>
            {running ?
            <Loader2Icon className="h-4 w-4 animate-spin" aria-hidden="true" /> :

            <PlayIcon className="h-4 w-4" aria-hidden="true" />
            }{tt("Lancer maintenant")}</button>
        </div>
      </div>

      {runResult &&
      <p
        className="mt-4 rounded-xl px-4 py-3 text-sm"
        style={{ backgroundColor: brand.signatureSoft, color: brand.signature }}>{tt("{{status}} · tâche", { status: runResult.status })}{" "}<span className="font-mono">{runResult.task_id}</span>
        </p>
      }

      {(runError || error) &&
      <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl bg-ash-100 px-4 py-3 text-sm text-ash-900">
          <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {runError ?? error}
        </p>
      }

      {loading && history.length === 0 ?
      <div className="mt-5 grid gap-2">
          {[0, 1, 2].map((index) =>
        <div key={index} className="h-16 animate-pulse rounded-xl bg-ash-100" />
        )}
        </div> :
      history.length === 0 ?
      <p className="mt-5 rounded-xl bg-ash-100/70 px-4 py-3 text-sm text-ash-600">{tt("Aucune synchronisation enregistrée pour l’instant.")}</p> :

      <ol className="mt-5 grid gap-2">
          {history.map((entry, index) =>
        <li key={`${entry.started_at}-${index}`} className="rounded-xl border border-ash-200 px-4 py-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-ash-900">{entry.resource_type}</span>
                <span
              className="rounded-md px-2 py-1 text-[11px] font-semibold uppercase tracking-wide"
              style={{ backgroundColor: brand.signatureSoft, color: brand.signature }}>
                  {entry.status}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-ash-600">
                {formatDate(entry.started_at)} → {formatDate(entry.finished_at)}
              </p>
              <p className="mt-1.5 text-xs text-ash-600">{tt("{{items_created}} créés · {{items_updated}} mis à jour · {{items_failed}} en échec", { items_created: entry.items_created, items_updated: entry.items_updated, items_failed: entry.items_failed })}</p>
              {entry.error_summary && <p className="mt-1.5 text-xs text-ash-900">{entry.error_summary}</p>}
            </li>
        )}
        </ol>
      }
    </section>);

}