import React, { useState } from 'react'
import {
  RocketIcon,
  Loader2Icon,
  AlertCircleIcon,
  CheckCircle2Icon,
} from 'lucide-react'
import { apiFetch } from '../../lib/api'

interface DraftResponse {
  status: string
}

export function DraftFromReleaseForm() {
  const [titre, setTitre] = useState('')
  const [description, setDescription] = useState('')
  const [categorie, setCategorie] = useState('produit')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<DraftResponse | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (loading || !titre.trim() || !description.trim()) return
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const params = new URLSearchParams({
        titre: titre.trim(),
        description: description.trim(),
        categorie,
      })
      const data = (await apiFetch(
        `/admin/blog/draft-from-release?${params.toString()}`,
        { method: 'POST' },
      )) as DraftResponse
      setResult(data)
      setTitre('')
      setDescription('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-6">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 rounded-md bg-gray-100 p-2 text-gray-700">
          <RocketIcon className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base font-semibold text-gray-900">
            Brouillon depuis une nouvelle fonctionnalité
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Crée un article en brouillon annonçant une sortie. Jamais publié
            automatiquement : relecture puis publication manuelle.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div>
          <label
            htmlFor="release-titre"
            className="block text-sm font-medium text-gray-700"
          >
            Titre de la fonctionnalité
          </label>
          <input
            id="release-titre"
            type="text"
            required
            value={titre}
            onChange={(e) => setTitre(e.target.value)}
            placeholder="Ex. : export de la paie au format bancaire"
            className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900"
          />
        </div>

        <div>
          <label
            htmlFor="release-description"
            className="block text-sm font-medium text-gray-700"
          >
            Description
          </label>
          <textarea
            id="release-description"
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-2 w-full resize-y rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900"
          />
          <p className="mt-1 text-xs text-gray-500">
            Les 160 premiers caractères servent de chapô.
          </p>
        </div>

        <div className="sm:w-1/2">
          <label
            htmlFor="release-categorie"
            className="block text-sm font-medium text-gray-700"
          >
            Catégorie
          </label>
          <input
            id="release-categorie"
            type="text"
            required
            value={categorie}
            onChange={(e) => setCategorie(e.target.value)}
            className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900"
          />
        </div>

        <button
          type="submit"
          disabled={loading || !titre.trim() || !description.trim()}
          className="inline-flex items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-900 transition-colors duration-150 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2Icon className="h-4 w-4 animate-spin" aria-hidden="true" />
              Création…
            </>
          ) : (
            'Créer le brouillon'
          )}
        </button>
      </form>

      {error && (
        <p
          role="alert"
          className="mt-5 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          <AlertCircleIcon
            className="mt-0.5 h-4 w-4 shrink-0"
            aria-hidden="true"
          />
          {error}
        </p>
      )}

      {result && (
        <p
          role="status"
          className="mt-5 flex items-center gap-2 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800"
        >
          <CheckCircle2Icon className="h-4 w-4" aria-hidden="true" />
          {result.status}
        </p>
      )}
    </section>
  )
}