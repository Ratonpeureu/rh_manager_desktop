import React, { useState } from 'react'
import { BriefcaseIcon, Loader2Icon, AlertCircleIcon, CheckCircle2Icon } from 'lucide-react'
import { apiFetch } from '../lib/api'

interface GenerateResponse {
  task_id: string
  status: string
}

export function GenerateOffresForm() {
  const [prompt, setPrompt] = useState('')
  const [ville, setVille] = useState('')
  const [nbOffres, setNbOffres] = useState(5)
  const [autoPublish, setAutoPublish] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<GenerateResponse | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (loading || !prompt.trim()) return
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const data = (await apiFetch('/admin/emploi/generate', {
        method: 'POST',
        body: JSON.stringify({
          prompt: prompt.trim(),
          ville: ville.trim() || undefined,
          nb_offres: nbOffres,
          auto_publish: autoPublish,
        }),
      })) as GenerateResponse
      setResult(data)
      setPrompt('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-6">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 rounded-md bg-gray-900 p-2 text-white">
          <BriefcaseIcon className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base font-semibold text-gray-900">
            Générer des offres d'emploi
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Recherche via Serper, résumé réécrit et redirection vers l'offre d'origine
            pour postuler. Lancé en tâche de fond.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div>
          <label htmlFor="emploi-prompt" className="block text-sm font-medium text-gray-700">
            Type de poste recherché
          </label>
          <textarea
            id="emploi-prompt"
            required
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ex. : développeur Python, comptable, chargé de recrutement"
            className="mt-2 w-full resize-y rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900"
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          <div>
            <label htmlFor="emploi-ville" className="block text-sm font-medium text-gray-700">
              Ville (optionnel)
            </label>
            <input
              id="emploi-ville"
              type="text"
              value={ville}
              onChange={(e) => setVille(e.target.value)}
              placeholder="Ex. : Dakar"
              className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900"
            />
          </div>

          <div>
            <label htmlFor="emploi-nb" className="block text-sm font-medium text-gray-700">
              Nombre d'offres
            </label>
            <input
              id="emploi-nb"
              type="number"
              min={1}
              max={15}
              value={nbOffres}
              onChange={(e) => setNbOffres(Number(e.target.value))}
              className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900"
            />
          </div>

          <div className="flex items-end">
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={autoPublish}
                onChange={(e) => setAutoPublish(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-gray-900 focus:ring-gray-900"
              />
              Publier automatiquement
            </label>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || !prompt.trim()}
          className="inline-flex items-center gap-2 rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2Icon className="h-4 w-4 animate-spin" aria-hidden="true" />
              Lancement…
            </>
          ) : (
            'Lancer la génération'
          )}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-5 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}

      {result && (
        <div role="status" className="mt-5 rounded-md border border-green-200 bg-green-50 px-3 py-3 text-sm text-green-800">
          <p className="flex items-center gap-2 font-medium">
            <CheckCircle2Icon className="h-4 w-4" aria-hidden="true" />
            {result.status}
          </p>
          <p className="mt-1 font-mono text-xs text-green-700">task_id : {result.task_id}</p>
        </div>
      )}
    </section>
  )
}