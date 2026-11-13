import React, { useEffect, useRef, useState } from 'react'
import { AlertTriangle, Eye, FileText, Loader2, Receipt, RefreshCw, Tag, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import mammoth from 'mammoth'
import { Button } from '@/components/ui/Button'
import {
  type Modele,
  documentTemplateDelete,
  documentTemplateDownloadVierge,
  documentTemplateReanalyser,
} from '@/lib/document_temp_api'
import { StatutBadge } from './DocSection'
import { getOrConvertDocxHtml } from './docHtmlCache'
import { LIBELLE_OBJET, estBulletinPaie, libelleCategorie, messageHumain } from './docxRender'
import { tt } from '@/i18n/translate';

/**
 * Carte d'un modèle. L'aperçu affiche la version imprimable (espaces vides à la place des champs) :
 * aucun repère technique n'est montré au RH.
 */
export function TemplateCard({
  tpl,
  onOpen,
  onChanged,
}: {
  tpl: Modele
  onOpen: () => void
  onChanged: () => void
}) {
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const [html, setHtml] = useState('')
  const [busy, setBusy] = useState<null | 'analyse' | 'suppression'>(null)
  const [visible, setVisible] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const pret = tpl.statut === 'ready'
  const bulletin = estBulletinPaie(tpl)

  useEffect(() => {
    if (!rootRef.current) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '200px' },
    )
    observer.observe(rootRef.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!visible || !pret) return
    let vivant = true
    setState('loading')
    getOrConvertDocxHtml(`vierge:${tpl.id}:${tpl.version_analyse}:${tpl.updated_at ?? ''}`, async () => {
      const { blob } = await documentTemplateDownloadVierge(tpl.id)
      const arrayBuffer = await blob.arrayBuffer()
      const res = await mammoth.convertToHtml({ arrayBuffer })
      return res.value
    })
      .then((h) => {
        if (!vivant) return
        setHtml(h)
        setState('ready')
      })
      .catch(() => {
        if (vivant) setState('error')
      })
    return () => {
      vivant = false
    }
  }, [tpl.id, tpl.version_analyse, tpl.updated_at, visible, pret])

  const reanalyser = async () => {
    setBusy('analyse')
    const t = toast.loading(tt("Nouvelle analyse du document…"))
    try {
      await documentTemplateReanalyser(tpl.id)
      toast.success(tt("Analyse terminée"), { id: t })
      onChanged()
    } catch (e: unknown) {
      toast.error(messageHumain(e), { id: t })
    } finally {
      setBusy(null)
    }
  }

  const supprimer = async () => {
    if (!window.confirm(tt("Supprimer le modèle « {{nom}} » ?", { nom: tpl.nom }))) return
    setBusy('suppression')
    const t = toast.loading(tt("Suppression…"))
    try {
      await documentTemplateDelete(tpl.id)
      toast.success(tt("Modèle supprimé"), { id: t })
      onChanged()
    } catch (e: unknown) {
      toast.error(messageHumain(e), { id: t })
    } finally {
      setBusy(null)
    }
  }

  const nbChamps = tpl.nb_variables_detectees ?? 0
  const nbAuto = tpl.nb_variables_mappees ?? 0

  return (
    <div
      ref={rootRef}
      className={`panel panel-hover group flex flex-col overflow-hidden animate-slide-up ${
        bulletin ? 'ring-1 ring-accent-300' : ''
      }`}
      data-ctx="template" data-id={tpl.id} data-label={tpl.nom}
    >
      <button
        type="button"
        onClick={onOpen}
        title={tt("Ouvrir le modèle")}
        className="relative block w-full overflow-hidden border-b border-ink-200 bg-ink-50/50 text-start"
        style={{ aspectRatio: '210 / 297', maxHeight: 320 }}
      >
        <div className="absolute inset-0 overflow-hidden px-5 py-6">
          {state === 'ready' && (
            <div
              className="break-words text-[10px] leading-relaxed text-ink-800"
              style={{ fontFamily: 'Georgia, serif' }}
              dangerouslySetInnerHTML={{ __html: html }}
            />
          )}
        </div>

        {tpl.statut === 'analysing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-ink-50/70 px-4 text-center">
            <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
            <span className="text-[11px] font-medium text-ink-600">{tt("Lecture du document en cours…")}</span>
          </div>
        )}

        {tpl.statut === 'error' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center">
            <AlertTriangle size={26} className="text-red-400" />
            <span className="text-[11px] font-medium text-red-700">{tt("L'analyse a échoué")}</span>
            {tpl.erreur_analyse && <span className="line-clamp-3 text-[11px] text-ink-500">{tpl.erreur_analyse}</span>}
          </div>
        )}

        {pret && (state === 'loading' || state === 'idle') && (
          <div className="absolute inset-0 flex items-center justify-center bg-ink-50/60">
            <Loader2 className="h-6 w-6 animate-spin text-ink-400" />
          </div>
        )}

        {pret && state === 'error' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center">
            <FileText size={28} className="text-ink-300" />
            <span className="text-[11px] text-ink-500">{tt("Aperçu indisponible")}</span>
          </div>
        )}

        <div className="absolute inset-0 flex items-center justify-center bg-ink-900/0 opacity-0 transition-[opacity,background-color] duration-200 group-hover:bg-ink-900/25 group-hover:opacity-100">
          <span className="inline-flex h-9 items-center gap-1.5 rounded-md bg-white px-3 text-[12px] font-semibold text-ink-900 shadow-lift">
            <Eye size={15} />{" "}{tt("Ouvrir")}</span>
        </div>

        {tpl.categorie_document && (
          <div className="absolute start-2 top-2 max-w-[60%]">
            {bulletin ? (
              <span className="inline-flex h-6 max-w-full items-center gap-1 rounded-md border border-accent-300 bg-accent-50 px-2 text-[11px] font-bold text-accent-700 shadow-flat">
                <Receipt size={11} className="shrink-0" />
                <span className="truncate">{libelleCategorie(tpl.categorie_document)}</span>
              </span>
            ) : (
              <span className="inline-flex h-6 max-w-full items-center gap-1 truncate rounded-md bg-white/95 px-2 font-mono text-[11px] font-bold text-ink-900 shadow-flat">
                <Tag size={11} className="shrink-0" />
                <span className="truncate">{tpl.categorie_document}</span>
              </span>
            )}
          </div>
        )}
        <div className="absolute end-2 top-2">
          <StatutBadge statut={tpl.statut} />
        </div>
      </button>

      <div className="flex flex-1 flex-col gap-3 p-3.5">
        <div className="min-w-0">
          <div className="truncate font-medium text-ink-900">{tpl.nom}</div>
          <div className="mt-0.5 text-[11px] text-ink-500">
            {tt("{{nbChamps}} champ(s) · {{nbAuto}} rempli(s) automatiquement", { nbChamps, nbAuto })}
          </div>
          {bulletin && (
            <div className={`mt-1 text-[11px] font-medium ${pret ? 'text-accent-700' : 'text-ink-500'}`}>
              {pret
                ? tt("Disponible dans la Paie › Modèles de bulletin")
                : tt("Sera disponible dans la Paie une fois prêt")}
            </div>
          )}
          {(tpl.objets_lies ?? []).length > 0 && !bulletin && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {(tpl.objets_lies ?? []).map((o) => (
                <span key={o} className="tag">
                  {LIBELLE_OBJET[o] ?? o}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="mt-auto flex items-center gap-1.5">
          <Button onClick={onOpen} variant="outline" size="sm" className="flex-1">
            <Eye size={14} />{" "}{tt("Ouvrir")}</Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={reanalyser}
            loading={busy === 'analyse'}
            disabled={busy !== null}
            title={tt("Relancer l'analyse")}
            aria-label={tt("Relancer l'analyse")}
          >
            <RefreshCw size={14} />
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={supprimer}
            loading={busy === 'suppression'}
            disabled={busy !== null}
            title={tt("Supprimer le modèle")}
            aria-label={tt("Supprimer le modèle")}
          >
            <Trash2 size={14} />
          </Button>
        </div>
      </div>
    </div>
  )
}