import React, { useEffect, useState, useCallback } from 'react'
import { Trash2Icon, Loader2Icon, ExternalLinkIcon, AlertCircleIcon } from 'lucide-react'
import { apiFetch } from '../lib/api'
import { tt } from '@/i18n/translate';

interface OffreAdminItem {
  slug: string
  poste: string
  entreprise: string
  categorie_metier: string
  type_contrat: string
  localisation_ville: string
  statut: string
  image: string | null
  url_source: string
  date: string | null
  created_at: string
}

const LABEL_STATUT: Record<string, string> = {
  publie: 'Publiée',
  brouillon: 'Brouillon',
  expiree: 'Expirée',
}

const STYLE_STATUT: Record<string, string> = {
  publie: 'bg-green-50 text-green-700 border-green-200',
  brouillon: 'bg-amber-50 text-amber-700 border-amber-200',
  expiree: 'bg-gray-100 text-gray-600 border-gray-200',
}

export function OffresList() {
  const [offres, setOffres] = useState<OffreAdminItem[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [filtreStatut, setFiltreStatut] = useState<string>('')
  const [suppression, setSuppression] = useState<string | null>(null)

  const charger = useCallback(() => {
    setOffres(null)
    setError(null)
    const params = new URLSearchParams()
    if (filtreStatut) params.set('statut', filtreStatut)
    apiFetch(`/admin/emploi?${params.toString()}`)
      .then((data) => setOffres(data as OffreAdminItem[]))
      .catch((err) => setError(err instanceof Error ? err.message : tt("Chargement impossible")))
  }, [filtreStatut])

  useEffect(() => {
    charger()
  }, [charger])

  async function handleSupprimer(slug: string) {
    if (!window.confirm(tt("Supprimer définitivement cette offre ?"))) return
    setSuppression(slug)
    try {
      await apiFetch(`/admin/emploi/${encodeURIComponent(slug)}`, { method: 'DELETE' })
      setOffres((prev) => prev?.filter((o) => o.slug !== slug) ?? null)
    } catch (err) {
      setError(err instanceof Error ? err.message : tt("Suppression impossible"))
    } finally {
      setSuppression(null)
    }
  }

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-6">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="text-base font-semibold text-gray-900">{tt("Offres d'emploi en ligne")}</h2>
        <select
          value={filtreStatut}
          onChange={(e) => setFiltreStatut(e.target.value)}
          className="rounded-md border border-gray-300 px-2 py-1.5 text-sm text-gray-700"
        >
          <option value="">{tt("Tous statuts")}</option>
          <option value="publie">{tt("Publiées")}</option>
          <option value="brouillon">{tt("Brouillons")}</option>
          <option value="expiree">{tt("Expirées")}</option>
        </select>
      </div>

      {error && (
        <p role="alert" className="mb-4 flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          <AlertCircleIcon className="h-4 w-4 shrink-0" /> {error}
        </p>
      )}

      {!offres && !error && (
        <div className="flex items-center justify-center py-10 text-gray-400">
          <Loader2Icon className="h-5 w-5 animate-spin" />
        </div>
      )}

      {offres && offres.length === 0 && (
        <p className="py-8 text-center text-sm text-gray-500">{tt("Aucune offre pour ce filtre.")}</p>
      )}

      {offres && offres.length > 0 && (
        <ul className="divide-y divide-gray-100">
          {offres.map((o) => (
            <li key={o.slug} className="flex items-start gap-4 py-4">
              <div className="h-14 w-14 shrink-0 rounded-md bg-gray-100 overflow-hidden">
                {o.image && <img src={o.image} alt="" className="h-full w-full object-cover" />}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${STYLE_STATUT[o.statut] || ''}`}>
                    {LABEL_STATUT[o.statut] || o.statut}
                  </span>
                  <span className="text-[11px] text-gray-400">{o.categorie_metier || '—'}</span>
                  <span className="text-[11px] text-gray-400">{o.type_contrat || '—'}</span>
                  <span className="text-[11px] text-gray-400">{o.localisation_ville || '—'}</span>
                </div>
                <p className="truncate text-sm font-medium text-gray-900">{o.poste}</p>
                <p className="truncate text-xs text-gray-500">{o.entreprise}</p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {o.statut === 'publie' && (
                  <a
                    href={`https://rhmanager.site/emplois/${o.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-md p-2 text-gray-400 hover:bg-gray-50 hover:text-gray-700"
                    aria-label={tt("Voir l'offre publiée")}
                  >
                    <ExternalLinkIcon className="h-4 w-4" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => handleSupprimer(o.slug)}
                  disabled={suppression === o.slug}
                  className="rounded-md p-2 text-gray-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                  aria-label={tt("Supprimer l'offre")}
                >
                  {suppression === o.slug ? (
                    <Loader2Icon className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2Icon className="h-4 w-4" />
                  )}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}