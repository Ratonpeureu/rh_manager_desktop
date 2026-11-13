import React, { useEffect, useState, useCallback } from 'react'
import { Trash2Icon, Loader2Icon, ExternalLinkIcon, AlertCircleIcon } from 'lucide-react'
import { apiFetch } from '../lib/api'
import { tt } from '@/i18n/translate';

interface ArticleAdminItem {
  slug: string
  titre: string
  chapo: string
  categorie: string
  statut: string
  source: string
  image: string | null
  date: string | null
  created_at: string
}

const LABEL_STATUT: Record<string, string> = {
  publie: 'Publié',
  brouillon: 'Brouillon',
  archive: 'Archivé',
}

const STYLE_STATUT: Record<string, string> = {
  publie: 'bg-green-50 text-green-700 border-green-200',
  brouillon: 'bg-amber-50 text-amber-700 border-amber-200',
  archive: 'bg-gray-100 text-gray-600 border-gray-200',
}

export function ArticleList() {
  const [articles, setArticles] = useState<ArticleAdminItem[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [filtreStatut, setFiltreStatut] = useState<string>('')
  const [suppression, setSuppression] = useState<string | null>(null)

  const charger = useCallback(() => {
    setArticles(null)
    setError(null)
    const params = new URLSearchParams()
    if (filtreStatut) params.set('statut', filtreStatut)
    apiFetch(`/admin/blog?${params.toString()}`)
      .then((data) => setArticles(data as ArticleAdminItem[]))
      .catch((err) => setError(err instanceof Error ? err.message : tt("Chargement impossible")))
  }, [filtreStatut])

  useEffect(() => {
    charger()
  }, [charger])

  async function handleSupprimer(slug: string) {
    if (!window.confirm(tt("Supprimer définitivement cet article ?"))) return
    setSuppression(slug)
    try {
      await apiFetch(`/admin/blog/${encodeURIComponent(slug)}`, { method: 'DELETE' })
      setArticles((prev) => prev?.filter((a) => a.slug !== slug) ?? null)
    } catch (err) {
      setError(err instanceof Error ? err.message : tt("Suppression impossible"))
    } finally {
      setSuppression(null)
    }
  }

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-6">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="text-base font-semibold text-gray-900">{tt("Articles")}</h2>
        <select
          value={filtreStatut}
          onChange={(e) => setFiltreStatut(e.target.value)}
          className="rounded-md border border-gray-300 px-2 py-1.5 text-sm text-gray-700"
        >
          <option value="">{tt("Tous statuts")}</option>
          <option value="publie">{tt("Publiés")}</option>
          <option value="brouillon">{tt("Brouillons")}</option>
          <option value="archive">{tt("Archivés")}</option>
        </select>
      </div>

      {error && (
        <p role="alert" className="mb-4 flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          <AlertCircleIcon className="h-4 w-4 shrink-0" /> {error}
        </p>
      )}

      {!articles && !error && (
        <div className="flex items-center justify-center py-10 text-gray-400">
          <Loader2Icon className="h-5 w-5 animate-spin" />
        </div>
      )}

      {articles && articles.length === 0 && (
        <p className="py-8 text-center text-sm text-gray-500">{tt("Aucun article pour ce filtre.")}</p>
      )}

      {articles && articles.length > 0 && (
        <ul className="divide-y divide-gray-100">
          {articles.map((a) => (
            <li key={a.slug} className="flex items-start gap-4 py-4">
              <div className="h-14 w-20 shrink-0 rounded-md bg-gray-100 overflow-hidden">
                {a.image && <img src={a.image} alt="" className="h-full w-full object-cover" />}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${STYLE_STATUT[a.statut] || ''}`}>
                    {LABEL_STATUT[a.statut] || a.statut}
                  </span>
                  <span className="text-[11px] text-gray-400">{a.categorie}</span>
                  {a.source === 'ia_admin' && (
                    <span className="text-[11px] text-gray-400">{tt("· généré par IA")}</span>
                  )}
                </div>
                <p className="truncate text-sm font-medium text-gray-900">{a.titre}</p>
                <p className="truncate text-xs text-gray-500">{a.chapo}</p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {a.statut === 'publie' && (
                  <a
                    href={`https://rhmanager.site/actualites/${a.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-md p-2 text-gray-400 hover:bg-gray-50 hover:text-gray-700"
                    aria-label={tt("Voir l'article publié")}
                  >
                    <ExternalLinkIcon className="h-4 w-4" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => handleSupprimer(a.slug)}
                  disabled={suppression === a.slug}
                  className="rounded-md p-2 text-gray-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                  aria-label={tt("Supprimer l'article")}
                >
                  {suppression === a.slug ? (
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