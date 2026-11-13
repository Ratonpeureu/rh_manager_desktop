import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { Copy, Search } from 'lucide-react'
import { Input } from '@/components/ui/Field'
import { LoadingBlock } from '@/components/ui/Loading'
import { documentSources } from '@/lib/document_temp_api'
import { messageHumain } from './docxRender'
import { tt } from '@/i18n/translate';

/** Liste copiable des données automatiques disponibles pour un modèle de bulletin. */
export function PlaceholdersBulletin({ compact = false }: { compact?: boolean }) {
  const [cles, setCles] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [erreur, setErreur] = useState<string | null>(null)
  const [recherche, setRecherche] = useState('')

  useEffect(() => {
    let vivant = true
    documentSources(['bulletin'])
      .then((liste) => {
        if (vivant) setCles(liste.map((s) => s.key).filter((k) => k.startsWith('bulletin.')))
      })
      .catch((e: unknown) => {
        if (vivant) setErreur(messageHumain(e))
      })
      .finally(() => {
        if (vivant) setLoading(false)
      })
    return () => {
      vivant = false
    }
  }, [])

  const filtrees = useMemo(() => {
    const t = recherche.trim().toLowerCase()
    return t ? cles.filter((c) => c.toLowerCase().includes(t)) : cles
  }, [cles, recherche])

  const copier = async (cle: string) => {
    try {
      await navigator.clipboard.writeText(`{{${cle}}}`)
      toast.success(tt("Copié"))
    } catch {
      toast.error(tt("Copie impossible"))
    }
  }

  if (loading) return <LoadingBlock label={tt("Chargement des données du bulletin…")} />
  if (erreur) return <p className="text-sm text-red-700">{erreur}</p>

  return (
    <div className={compact ? 'space-y-2' : 'space-y-3 px-5 py-5'}>
      <div>
        <h3 className="text-sm font-semibold text-ink-900">{tt("Données automatiques du bulletin ({{length}})", { length: cles.length })}</h3>
        <p className="text-[11px] text-ink-500">{tt("Écrivez ces repères directement dans votre document Word. Ils sont remplacés par les montants du bulletin au moment de l'édition. Cliquez pour copier.")}</p>
      </div>
      <div className="relative">
        <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-ink-400" />
        <Input value={recherche} onChange={(e) => setRecherche(e.target.value)} placeholder={tt("Rechercher…")} className="ps-9" />
      </div>
      <div
        className={`${compact ? 'max-h-48' : 'max-h-[60vh]'} flex flex-wrap gap-1.5 overflow-y-auto rounded-md border border-ink-200 bg-white p-2`}
      >
        {filtrees.length === 0 ? (
          <span className="p-2 text-xs text-ink-500">{tt("Aucun résultat.")}</span>
        ) : (
          filtrees.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => void copier(c)}
              title={tt("Copier")}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-ink-200 bg-ink-50 px-2 font-mono text-[11px] hover:border-accent-400"
            >
              {`{{${c}}}`}
              <Copy className="h-3 w-3 text-ink-400" />
            </button>
          ))
        )}
      </div>
    </div>
  )
}