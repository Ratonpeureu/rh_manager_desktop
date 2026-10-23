import React, { useEffect, useState } from 'react';
import { AlertCircleIcon, CheckIcon, Loader2Icon, PlusIcon, RefreshCwIcon, XIcon } from 'lucide-react';

import type { ExtensionSyncScope, SyncScopePayload } from '../../lib/extensions';
import type { BrandTheme } from './ConnectionSection';

const MODES: {value: string;label: string;help: string;}[] = [
{ value: 'none', label: 'Rien', help: 'Aucun élément de cette ressource n’est envoyé.' },
{ value: 'all', label: 'Tout', help: 'Tous les éléments de la ressource sont envoyés.' },
{ value: 'selected', label: 'Une sélection', help: 'Seuls les identifiants listés sont envoyés.' },
{ value: 'by_category', label: 'Par catégorie', help: 'Filtre sur la catégorie renseignée.' }];


interface ResourceScopeCardProps {
  resourceType: string;
  scope: ExtensionSyncScope | undefined;
  brand: BrandTheme;
  onSave: (payload: SyncScopePayload) => Promise<void>;
}

function ResourceScopeCard({ resourceType, scope, brand, onSave }: ResourceScopeCardProps) {
  const [mode, setMode] = useState<string>(scope?.mode ?? '');
  const [selectedIds, setSelectedIds] = useState<string[]>(scope?.selected_ids ?? []);
  const [idDraft, setIdDraft] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>(scope?.category_filter ?? '');
  const [autoSync, setAutoSync] = useState<boolean>(scope?.auto_sync_new_items ?? true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMode(scope?.mode ?? '');
    setSelectedIds(scope?.selected_ids ?? []);
    setCategoryFilter(scope?.category_filter ?? '');
    setAutoSync(scope?.auto_sync_new_items ?? true);
  }, [scope]);

  function addId() {
    const value = idDraft.trim();
    if (!value || selectedIds.includes(value)) {
      setIdDraft('');
      return;
    }
    setSelectedIds((current) => [...current, value]);
    setIdDraft('');
  }

  async function handleSave() {
    if (!mode) return;
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      await onSave({
        resource_type: resourceType,
        mode,
        selected_ids: selectedIds,
        category_filter: categoryFilter.trim() === '' ? null : categoryFilter.trim(),
        auto_sync_new_items: autoSync
      });
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Enregistrement impossible.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <article className="rounded-2xl border border-ash-200 bg-paper p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-display text-base font-semibold text-ash-900">{resourceType}</h4>
        <span
          className="rounded-md px-2 py-1 text-[11px] font-semibold uppercase tracking-wide"
          style={
          scope ?
          { backgroundColor: brand.signatureSoft, color: brand.signature } :
          { backgroundColor: '#f2f2ee', color: '#5a5a52' }
          }>
          {scope ? `Périmètre : ${scope.mode}` : 'Non configuré'}
        </span>
      </div>

      <fieldset className="mt-4">
        <legend className="text-xs font-semibold uppercase tracking-wide text-ash-500">
          Ce qui est synchronisé
        </legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {MODES.map((item) => {
            const active = mode === item.value;
            return (
              <label
                key={item.value}
                className="flex cursor-pointer gap-2.5 rounded-xl border px-3.5 py-3 transition-colors duration-150 ease-out"
                style={{
                  borderColor: active ? brand.signature : '#dededa',
                  backgroundColor: active ? brand.signatureSoft : 'transparent'
                }}>
                <input
                  type="radio"
                  name={`mode-${resourceType}`}
                  value={item.value}
                  checked={active}
                  onChange={() => setMode(item.value)}
                  className="mt-1 h-3.5 w-3.5 shrink-0"
                  style={{ accentColor: brand.signature }} />
                
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-ash-900">{item.label}</span>
                  <span className="mt-0.5 block text-xs leading-5 text-ash-600">{item.help}</span>
                </span>
              </label>);

          })}
        </div>
      </fieldset>

      <div className="mt-4 grid gap-4">
        <div>
          <label
            htmlFor={`ids-${resourceType}`}
            className="text-xs font-semibold uppercase tracking-wide text-ash-500">
            Identifiants sélectionnés
          </label>
          <div className="mt-1.5 flex gap-2">
            <input
              id={`ids-${resourceType}`}
              type="text"
              value={idDraft}
              onChange={(event) => setIdDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  addId();
                }
              }}
              className="w-full rounded-xl border border-ash-300 bg-paper px-3.5 py-2.5 text-sm text-ash-900 outline-none transition-colors duration-150 ease-out focus:border-ash-900" />
            
            <button
              type="button"
              onClick={addId}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-ash-300 px-3 py-2 text-sm font-semibold text-ash-900 transition-colors duration-150 ease-out hover:bg-ash-100">
              <PlusIcon className="h-4 w-4" aria-hidden="true" />
              Ajouter
            </button>
          </div>
          {selectedIds.length > 0 &&
          <ul className="mt-2.5 flex flex-wrap gap-1.5">
              {selectedIds.map((id) =>
            <li key={id}>
                  <span
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium"
                style={{ backgroundColor: brand.signatureSoft, color: brand.signature }}>
                    {id}
                    <button
                  type="button"
                  onClick={() => setSelectedIds((current) => current.filter((v) => v !== id))}
                  aria-label={`Retirer ${id}`}
                  className="transition-opacity duration-150 ease-out hover:opacity-70">
                      <XIcon className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                </li>
            )}
            </ul>
          }
        </div>

        <div>
          <label
            htmlFor={`category-${resourceType}`}
            className="text-xs font-semibold uppercase tracking-wide text-ash-500">
            Filtre par catégorie
          </label>
          <input
            id={`category-${resourceType}`}
            type="text"
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            className="mt-1.5 w-full rounded-xl border border-ash-300 bg-paper px-3.5 py-2.5 text-sm text-ash-900 outline-none transition-colors duration-150 ease-out focus:border-ash-900" />
          
        </div>

        <label className="flex items-center gap-2.5">
          <input
            type="checkbox"
            checked={autoSync}
            onChange={(event) => setAutoSync(event.target.checked)}
            className="h-4 w-4"
            style={{ accentColor: brand.signature }} />
          
          <span className="text-sm text-ash-900">
            Synchroniser automatiquement les nouveaux éléments
          </span>
        </label>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving || !mode}
          className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-opacity duration-150 ease-out hover:opacity-90 disabled:opacity-50"
          style={{ backgroundColor: brand.signature, color: brand.onSignature }}>
          {saving ?
          <Loader2Icon className="h-4 w-4 animate-spin" aria-hidden="true" /> :

          <CheckIcon className="h-4 w-4" aria-hidden="true" />
          }
          Enregistrer
        </button>
        {!mode && <span className="text-xs text-ash-500">Choisissez ce qui doit être synchronisé.</span>}
        {saved && !saving && <span className="text-xs font-medium text-ash-600">Enregistré.</span>}
      </div>

      {error &&
      <p role="alert" className="mt-3 flex items-start gap-2 rounded-xl bg-ash-100 px-4 py-3 text-sm text-ash-900">
          <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      }
    </article>);

}

interface ScopeSectionProps {
  supportedResources: string[];
  scopes: ExtensionSyncScope[];
  loading: boolean;
  error: string | null;
  brand: BrandTheme;
  onReload: () => void;
  onSave: (payload: SyncScopePayload) => Promise<void>;
}

export function ScopeSection({
  supportedResources,
  scopes,
  loading,
  error,
  brand,
  onReload,
  onSave
}: ScopeSectionProps) {
  return (
    <section aria-labelledby="config-scopes" className="border-b border-ash-200/70 px-6 py-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id="config-scopes" className="font-display text-lg font-semibold text-ash-900">
            Périmètre de synchronisation
          </h3>
          <p className="mt-1 text-sm leading-6 text-ash-600">
            Une règle par ressource supportée, enregistrée séparément côté rh_manager.
          </p>
        </div>
        <button
          type="button"
          onClick={onReload}
          className="inline-flex items-center gap-1.5 rounded-xl border border-ash-300 px-3 py-2 text-sm font-semibold text-ash-900 transition-colors duration-150 ease-out hover:bg-ash-100">
          <RefreshCwIcon className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Recharger
        </button>
      </div>

      {error &&
      <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl bg-ash-100 px-4 py-3 text-sm text-ash-900">
          <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      }

      {supportedResources.length === 0 ?
      <p className="mt-4 rounded-xl bg-ash-100/70 px-4 py-3 text-sm text-ash-600">
          Cette extension ne déclare aucune ressource synchronisable.
        </p> :
      loading && scopes.length === 0 ?
      <div className="mt-4 grid gap-3">
          {supportedResources.map((resource) =>
        <div key={resource} className="h-40 animate-pulse rounded-2xl bg-ash-100" />
        )}
        </div> :

      <div className="mt-4 grid gap-4">
          {supportedResources.map((resource) =>
        <ResourceScopeCard
          key={resource}
          resourceType={resource}
          scope={scopes.find((item) => item.resource_type === resource)}
          brand={brand}
          onSave={onSave} />

        )}
        </div>
      }
    </section>);

}