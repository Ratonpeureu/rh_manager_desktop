import React, { useEffect, useRef, useState } from 'react'
import { Calendar, Eye, FileText, Loader2, Tag, User } from 'lucide-react'
import mammoth from 'mammoth'
import { type DocumentGenere, documentDownloadDocx } from '@/lib/document_temp_api'
import { StatutBadge } from './DocSection'
import { getOrConvertDocxHtml } from './docHtmlCache'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

interface DocumentCardProps {
  doc: DocumentGenere
  onOpen: () => void
}

export function DocumentCard({ doc, onOpen }: DocumentCardProps) {
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const [html, setHtml] = useState('')
  const [visible, setVisible] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  const aDocx = (doc.has_docx ?? doc.a_docx) !== false
  const aPdf = Boolean(doc.has_pdf ?? doc.a_pdf)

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
    if (!visible) return
    if (!aDocx) {
      setState('error')
      return
    }
    let vivant = true
    setState('loading')
    getOrConvertDocxHtml(`doc:${doc.id}:${doc.statut}`, async () => {
      const { blob } = await documentDownloadDocx(doc.id)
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
  }, [doc.id, doc.statut, visible, aDocx])

  const dateGeneration = doc.date_generation ? new Date(doc.date_generation).toLocaleDateString(appLocale()) : '—'

  return (
    <div ref={rootRef} className="panel panel-hover group flex flex-col overflow-hidden animate-slide-up" data-ctx="document" data-id={doc.id} data-label={doc.nom_document ?? ''}>
      <button
        type="button"
        onClick={onOpen}
        title={tt("Ouvrir le document")}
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

        {(state === 'loading' || state === 'idle') && (
          <div className="absolute inset-0 flex items-center justify-center bg-ink-50/60">
            <Loader2 className="h-6 w-6 animate-spin text-ink-400" />
          </div>
        )}

        {state === 'error' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center">
            <FileText size={28} className="text-ink-300" />
            <span className="text-[11px] text-ink-500">{tt("Aperçu indisponible")}</span>
          </div>
        )}

        <div className="absolute inset-0 flex items-center justify-center bg-ink-900/0 opacity-0 transition-[opacity,background-color] duration-200 group-hover:bg-ink-900/25 group-hover:opacity-100">
          <span className="inline-flex h-9 items-center gap-1.5 rounded-md bg-white px-3 text-[12px] font-semibold text-ink-900 shadow-lift">
            <Eye size={15} />{tt("Ouvrir")}</span>
        </div>

        {doc.categorie_document && (
          <div className="absolute start-2 top-2 max-w-[60%]">
            <span className="inline-flex h-6 max-w-full items-center gap-1 rounded-md bg-white/95 px-2 font-mono text-[11px] font-bold text-ink-900 shadow-flat">
              <Tag size={11} className="shrink-0" />
              <span className="truncate">{doc.categorie_document}</span>
            </span>
          </div>
        )}
        <div className="absolute end-2 top-2">
          <StatutBadge statut={doc.statut} type="document" />
        </div>
      </button>

      <div className="flex flex-1 flex-col gap-2 p-3.5">
        <div className="min-w-0">
          <div className="truncate font-medium text-ink-900">{doc.nom_document || tt("Document")}</div>
          {doc.employe_nom && (
            <div className="mt-0.5 flex items-center gap-1 text-[11px] text-ink-600">
              <User size={11} />
              <span className="truncate">{doc.employe_nom}</span>
            </div>
          )}
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-500">
            <span className="inline-flex items-center gap-1">
              <Calendar size={11} />
              {dateGeneration}
            </span>
            {aDocx && <span className="tag">{tt("Word")}</span>}
            {aPdf && <span className="tag">{tt("PDF")}</span>}
          </div>
        </div>
      </div>
    </div>
  )
}
