import React, { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import toast from 'react-hot-toast'
import {
  CheckCircle2,
  Download,
  Eraser,
  FileCode,
  FileText,
  FolderOpen,
  Loader2,
  PenLine,
  PenTool,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import {
  type DocumentGenere,
  documentDelete,
  documentDownloadDocx,
  documentDownloadPdf,
  documentGet,
  documentSigner,
  documentVerifierIntegrite,
  documentView,
  saveBlob,
} from '@/lib/document_temp_api'
import { StatutBadge } from './DocSection'
import { messageHumain } from './docxRender'

import { SignaturePlacementModal } from './SignaturePlacementModal'
import type { SignataireOption } from './SignaturesOptionsEditor'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

interface DocumentViewerModalProps {
  documentId: string
  onClose: () => void
  onChanged?: () => void
  signataires?: SignataireOption[]
}


type Action = 'pdf' | 'docx' | 'integrite' | 'suppression' | 'signature'
type Signataire = 'employe' | 'rh'

const formaterDate = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString(appLocale(), { day: '2-digit', month: 'long', year: 'numeric' }) : null

export function DocumentViewerModal({ documentId, onClose, onChanged, signataires }: DocumentViewerModalProps) {
  const [meta, setMeta] = useState<DocumentGenere | null>(null)
  const [metaLoading, setMetaLoading] = useState(true)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewErreur, setPreviewErreur] = useState<string | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [action, setAction] = useState<Action | null>(null)
  const [integrite, setIntegrite] = useState<boolean | null>(null)
  const [signataire, setSignataire] = useState<Signataire | null>(null)
  const urlRef = useRef<string | null>(null)
  const [placement, setPlacement] = useState(false)

  const aPdf = Boolean(meta?.has_pdf ?? meta?.a_pdf)
  const aDocx = (meta?.has_docx ?? meta?.a_docx) !== false

  const libererApercu = () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    urlRef.current = null
    setPreviewUrl(null)
  }

  const chargerApercu = useCallback(async (m: DocumentGenere) => {
    libererApercu()
    setPreviewErreur(null)
    if (!(m.has_pdf ?? m.a_pdf)) return
    setPreviewLoading(true)
    try {
      const preview = await documentView(m.id)
      const url = URL.createObjectURL(preview.blob)
      urlRef.current = url
      setPreviewUrl(url)
    } catch (e: unknown) {
      setPreviewErreur(messageHumain(e))
    } finally {
      setPreviewLoading(false)
    }
  }, [])

  const charger = useCallback(async () => {
    setMetaLoading(true)
    setErreur(null)
    try {
      const m = await documentGet(documentId)
      setMeta(m)
      await chargerApercu(m)
    } catch (e: unknown) {
      setErreur(messageHumain(e))
    } finally {
      setMetaLoading(false)
    }
  }, [documentId, chargerApercu])

  useEffect(() => {
    setIntegrite(null)
    setSignataire(null)
    void charger()
    return () => libererApercu()
  }, [charger])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !placement) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, placement])

  const executer = async (a: Action, fn: () => Promise<void>) => {
    setAction(a)
    setErreur(null)
    try {
      await fn()
    } catch (e: unknown) {
      setErreur(messageHumain(e))
    } finally {
      setAction(null)
    }
  }

  const telechargerPdf = () => executer('pdf', async () => saveBlob(await documentDownloadPdf(documentId)))
  const telechargerDocx = () => executer('docx', async () => saveBlob(await documentDownloadDocx(documentId)))

  const verifier = () =>
    executer('integrite', async () => {
      const res = await documentVerifierIntegrite(documentId)
      setIntegrite(res.is_valid)
    })

  const supprimer = () => {
    if (!window.confirm(tt("Supprimer définitivement ce document ?"))) return
    void executer('suppression', async () => {
      await documentDelete(documentId)
      toast.success(tt("Document supprimé"))
      onChanged?.()
      onClose()
    })
  }

  const signer = (signature_b64: string) =>
    executer('signature', async () => {
      if (!signataire) return
      await documentSigner(documentId, { type_signature: signataire, signature_b64 })
      toast.success(signataire === 'employe' ? tt("Signature de l'employé enregistrée") : tt("Signature RH enregistrée"))
      setSignataire(null)
      setIntegrite(null)
      onChanged?.()
      const m = await documentGet(documentId)
      setMeta(m)
      await chargerApercu(m)
    })

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="absolute inset-0 bg-ink-900/50 backdrop-blur-sm" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="doc-viewer-titre"
        className="relative flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-xl bg-white shadow-raise-lg animate-slide-up"
      >
        <div className="flex items-start justify-between gap-3 border-b border-ink-200 px-6 py-4">
          <div className="min-w-0">
            <div className="label-micro mb-1">{meta?.categorie_document || tt("Document")}</div>
            <h2 id="doc-viewer-titre" className="truncate font-serif text-xl text-ink-900">
              {meta?.nom_document || tt("Document")}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-900"
            aria-label={tt("Fermer")}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {metaLoading ? (
          <div className="flex h-[60vh] items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-ink-400" />
          </div>
        ) : !meta ? (
          <div className="flex h-[50vh] flex-col items-center justify-center gap-3 px-6 text-center text-sm text-ink-600">
            <FolderOpen className="h-8 w-8 text-ink-300" />
            {erreur || tt("Document introuvable.")}
            <Button variant="outline" onClick={() => void charger()}>{tt("Réessayer")}</Button>
          </div>
        ) : (
          <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_20rem] lg:overflow-hidden">
            {/* Aperçu */}
            <section className="min-h-0 bg-ink-50 p-4 lg:overflow-hidden" aria-label={tt("Aperçu du document")}>
              {previewLoading ? (
                <div className="flex h-[70vh] items-center justify-center rounded-md border border-ink-200 bg-white">
                  <Loader2 className="h-6 w-6 animate-spin text-ink-400" />
                </div>
              ) : previewUrl ? (
                <iframe
                  src={previewUrl}
                  title={meta.nom_document || tt("Aperçu du document")}
                  className="h-[70vh] w-full rounded-md border border-ink-200 bg-white"
                />
              ) : (
                <div className="flex h-[70vh] flex-col items-center justify-center gap-3 rounded-md border border-ink-200 bg-white px-6 text-center text-sm text-ink-500">
                  <FolderOpen className="h-8 w-8 text-ink-300" />
                  <span className="max-w-sm">
                    {previewErreur ||
                      tt("Aucune version PDF n'a été créée pour ce document. Vous pouvez télécharger la version Word.")}
                  </span>
                  {aDocx && (
                    <Button variant="outline" onClick={() => void telechargerDocx()} loading={action === 'docx'}>
                      <FileCode className="h-4 w-4" />{" "}{tt("Télécharger la version Word")}</Button>
                  )}
                </div>
              )}
            </section>

            {/* Informations & actions */}
            <aside className="space-y-5 border-t border-ink-200 p-5 lg:overflow-y-auto lg:border-s lg:border-t-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-ink-900">{tt("État")}</span>
                <StatutBadge statut={meta.statut} type="document" />
              </div>

              <dl className="space-y-2 text-sm">
                {meta.employe_nom && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-500">{tt("Employé")}</dt>
                    <dd className="truncate text-end font-medium text-ink-900">{meta.employe_nom}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-500">{tt("Créé le")}</dt>
                  <dd className="text-end text-ink-900">{formaterDate(meta.date_generation) ?? '—'}</dd>
                </div>
              </dl>

              <div className="space-y-2">
                {aPdf && (
                  <Button
                    variant="accent"
                    className="w-full"
                    onClick={() => void telechargerPdf()}
                    loading={action === 'pdf'}
                  >
                    <Download className="h-4 w-4" />{" "}{tt("Télécharger le PDF")}</Button>
                )}
                {aDocx && (
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => void telechargerDocx()}
                    loading={action === 'docx'}
                  >
                    <FileCode className="h-4 w-4" />{" "}{tt("Télécharger la version Word")}</Button>
                )}
              </div>

              {/* Signatures */}
              <div className="space-y-3 border-t border-ink-200 pt-4">
                <h3 className="text-sm font-semibold text-ink-900">{tt("Signatures")}</h3>
                <LigneSignature
                  libelle="Employé"
                  date={meta.date_signature_employe}
                  actif={signataire === 'employe'}
                  onSigner={() => setSignataire('employe')}
                />
                <LigneSignature
                  libelle="Ressources humaines"
                  date={meta.date_signature_rh}
                  actif={signataire === 'rh'}
                  onSigner={() => setSignataire('rh')}
                />
                {aPdf && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => setPlacement(true)}
                    disabled={!signataires || signataires.length === 0}
                  >
                    <PenTool className="h-4 w-4" />{" "}{tt("Placer les signatures sur le PDF")}</Button>
                )}

                {signataire && (
                  <PadSignature
                    titre={signataire === 'employe' ? "Signature de l'employé" : 'Signature RH'}
                    busy={action === 'signature'}
                    onAnnuler={() => setSignataire(null)}
                    onValider={(b64) => void signer(b64)}
                  />
                )}
              </div>

              {/* Authenticité */}
              <div className="space-y-2 border-t border-ink-200 pt-4">
                <h3 className="text-sm font-semibold text-ink-900">{tt("Authenticité")}</h3>
                {integrite === null ? (
                  <p className="text-xs text-ink-500">{tt("Vérifiez que le document n'a pas été modifié depuis sa création.")}</p>
                ) : integrite ? (
                  <div className="flex items-start gap-2 rounded-md border border-accent-300 bg-accent-50 px-3 py-2 text-xs text-accent-700">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />{tt("Le document est identique à l'original.")}</div>
                ) : (
                  <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />{tt("Le contenu ne correspond plus à l'original.")}</div>
                )}
                <Button variant="outline" size="sm" onClick={() => void verifier()} loading={action === 'integrite'}>
                  <ShieldCheck className="h-4 w-4" />{" "}{tt("Vérifier")}</Button>
              </div>

              {erreur && (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{erreur}</div>
              )}

              <div className="border-t border-ink-200 pt-4">
                <Button variant="danger" size="sm" onClick={supprimer} loading={action === 'suppression'}>
                  <Trash2 className="h-4 w-4" />{" "}{tt("Supprimer le document")}</Button>
              </div>
            </aside>
          </div>
        )}
      </div>
      {placement && (
        <SignaturePlacementModal
          documentId={documentId}
          signataires={signataires ?? []}
          onClose={() => setPlacement(false)}
          onApplied={() => {
            onChanged?.()
            void charger() // recharge l'aperçu PDF avec les signatures
          }}
        />
      )}
    
    
    
    
    </div>,
    window.document.body,
  )
}

function LigneSignature({
  libelle,
  date,
  actif,
  onSigner,
}: {
  libelle: string
  date?: string | null
  actif: boolean
  onSigner: () => void
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="text-sm text-ink-800">{libelle}</div>
        {date ? (
          <div className="flex items-center gap-1 text-[11px] text-accent-700">
            <CheckCircle2 className="h-3 w-3" />{" "}{tt("Signé le {{formaterDate}}", { formaterDate: formaterDate(date) })}</div>
        ) : (
          <div className="text-[11px] text-ink-500">{tt("Pas encore signé")}</div>
        )}
      </div>
      {!actif && (
        <Button variant="ghost" size="sm" onClick={onSigner}>
          <PenLine className="h-4 w-4" />{" "}{tt("Signer")}</Button>
      )}
    </div>
  )
}

function PadSignature({
  titre,
  busy,
  onAnnuler,
  onValider,
}: {
  titre: string
  busy: boolean
  onAnnuler: () => void
  onValider: (b64: string) => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const dessin = useRef(false)
  const [vide, setVide] = useState(true)

  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    const ratio = window.devicePixelRatio || 1
    const r = c.getBoundingClientRect()
    c.width = r.width * ratio
    c.height = r.height * ratio
    const ctx = c.getContext('2d')
    if (!ctx) return
    ctx.scale(ratio, ratio)
    ctx.lineWidth = 2
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#111827'
  }, [])

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  const debut = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = e.currentTarget.getContext('2d')
    if (!ctx) return
    e.currentTarget.setPointerCapture(e.pointerId)
    dessin.current = true
    const p = point(e)
    ctx.beginPath()
    ctx.moveTo(p.x, p.y)
  }

  const trait = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dessin.current) return
    const ctx = e.currentTarget.getContext('2d')
    if (!ctx) return
    const p = point(e)
    ctx.lineTo(p.x, p.y)
    ctx.stroke()
    if (vide) setVide(false)
  }

  const fin = () => {
    dessin.current = false
  }

  const effacer = () => {
    const c = canvasRef.current
    const ctx = c?.getContext('2d')
    if (!c || !ctx) return
    ctx.save()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, c.width, c.height)
    ctx.restore()
    setVide(true)
  }

  const valider = () => {
    const c = canvasRef.current
    if (!c || vide) return
    onValider(c.toDataURL('image/png').split(',')[1] ?? '')
  }

  return (
    <div className="space-y-2 rounded-md border border-ink-200 bg-ink-50/60 p-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-ink-700">{titre}</span>
        <button
          type="button"
          onClick={effacer}
          className="inline-flex items-center gap-1 text-[11px] text-ink-500 transition-colors hover:text-ink-900"
        >
          <Eraser className="h-3 w-3" />{" "}{tt("Effacer")}</button>
      </div>
      <canvas
        ref={canvasRef}
        aria-label={tt("Zone de signature")}
        className="h-32 w-full cursor-crosshair rounded border border-dashed border-ink-300 bg-white"
        style={{ touchAction: 'none' }}
        onPointerDown={debut}
        onPointerMove={trait}
        onPointerUp={fin}
        onPointerLeave={fin}
      />
      <p className="text-[11px] text-ink-500">{tt("Signez dans le cadre avec la souris ou le doigt.")}</p>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onAnnuler} disabled={busy}>{tt("Annuler")}</Button>
        <Button variant="accent" size="sm" onClick={valider} loading={busy} disabled={vide}>
          <FileText className="h-4 w-4" />{" "}{tt("Valider la signature")}</Button>
      </div>
    </div>
  )
}
