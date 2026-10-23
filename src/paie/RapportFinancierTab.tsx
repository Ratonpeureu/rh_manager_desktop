import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useRef,
  createElement,
} from 'react'
import toast, { Toaster } from 'react-hot-toast'
import {
  FileBarChart,
  Plus,
  RefreshCw,
  CheckCircle,
  Clock,
  Sparkles,
  X,
  Download,
  Eye,
  Calendar,
  TrendingUp,
  AlertTriangle,
  FileText,
  Layers,
  FileType2,
  ZoomIn,
  ZoomOut,
  Loader2,
} from 'lucide-react'
import { api } from '../lib/api'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Field } from '../components/ui/Field'
import { LoadingBlock, Spinner } from '../components/ui/Loading'
import { createPortal } from 'react-dom'
/* ═══════════════════════════════════════════════════════════════════════
   PDF.JS — worker configuré une seule fois (rendu miniature + viewer)
   ═══════════════════════════════════════════════════════════════════════ */
import * as pdfjsLib from 'pdfjs-dist'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
;(pdfjsLib as any).GlobalWorkerOptions.workerSrc = pdfWorker
/* ═══════════════════════════════════════════════════════════════════════
   CLIENTS API — 100% backend (polling task via api())
   États financiers : /api/etats-financiers
   Rapports IA      : /api/rapports-financiers
   ═══════════════════════════════════════════════════════════════════════ */
// ── États financiers ──────────────────────────────────────────────
function etatGenerer(annee: number, trimestre: number, generePar = '') {
  return api('/api/etats-financiers/generer', {
    method: 'POST',
    query: {
      annee,
      trimestre,
      genere_par: generePar,
    },
  })
}
function etatLister(annee?: number) {
  return api('/api/etats-financiers/', {
    query: {
      annee,
    },
  })
}
function etatGet(etatId: string) {
  return api(`/api/etats-financiers/${etatId}`)
}
function etatValider(etatId: string, validePar: string) {
  return api(`/api/etats-financiers/${etatId}/valider`, {
    method: 'POST',
    query: {
      valide_par: validePar,
    },
  })
}
function etatPdf(etatId: string) {
  return api(`/api/etats-financiers/${etatId}/pdf`)
}
function etatDocx(etatId: string) {
  return api(`/api/etats-financiers/${etatId}/docx`)
}
// ── Rapports IA ───────────────────────────────────────────────────
function rapportGenerer(etatFinancierId: string, generePar = '') {
  return api('/api/rapports-financiers/generer', {
    method: 'POST',
    query: {
      etat_financier_id: etatFinancierId,
      genere_par: generePar,
    },
  })
}
function rapportLister() {
  return api('/api/rapports-financiers/')
}
function rapportGet(rapportId: string, avecGraphiques = true) {
  return api(`/api/rapports-financiers/${rapportId}`, {
    query: {
      avec_graphiques: avecGraphiques,
    },
  })
}
function rapportPdf(rapportId: string) {
  return api(`/api/rapports-financiers/${rapportId}/pdf`)
}
/* ═══════════════════════════════════════════════════════════════════════
   HELPERS D'AFFICHAGE (présentation uniquement)
   ═══════════════════════════════════════════════════════════════════════ */
const FCFA = (v: any) =>
  v == null || isNaN(Number(v))
    ? '—'
    : new Intl.NumberFormat('fr-FR').format(Math.round(Number(v))) + ' FCFA'
const labelPeriode = (e: any) => `T${e?.trimestre}/${e?.annee}`
const TRIMESTRE_LABELS: Record<number, string> = {
  1: 'T1 · Jan–Mar',
  2: 'T2 · Avr–Juin',
  3: 'T3 · Juil–Sep',
  4: 'T4 · Oct–Déc',
}
function StatutTag({ statut }: { statut?: string }) {
  const map: Record<
    string,
    {
      cls: string
      label: string
    }
  > = {
    brouillon: {
      cls: 'tag',
      label: 'Brouillon',
    },
    valide: {
      cls: 'tag-success',
      label: 'Validé',
    },
    generation: {
      cls: 'tag-accent',
      label: 'Génération…',
    },
    pret: {
      cls: 'tag-success',
      label: 'Prêt',
    },
    erreur: {
      cls: 'tag-danger',
      label: 'Erreur',
    },
  }
  const m = map[statut ?? ''] ?? {
    cls: 'tag',
    label: statut ?? '—',
  }
  return <span className={m.cls}>{m.label}</span>
}
/* ═══════════════════════════════════════════════════════════════════════
   PDF — décodage base64 → Uint8Array + téléchargements
   ═══════════════════════════════════════════════════════════════════════ */
function b64ToBytes(b64: string): Uint8Array {
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
}
function downloadBytes(bytes: Uint8Array, filename: string, mime: string) {
  const blob = new Blob([bytes], {
    type: mime,
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
/** Cache mémoire des bytes PDF par état (évite de re-fetch pour miniature + viewer). */
const pdfBytesCache = new Map<string, Uint8Array>()
async function chargerPdfBytes(etatId: string): Promise<Uint8Array> {
  const cached = pdfBytesCache.get(etatId)
  if (cached) return cached
  const res = await etatPdf(etatId)
  const b64 = res?.pdf_b64
  if (!b64) throw new Error('PDF indisponible')
  const bytes = b64ToBytes(b64)
  pdfBytesCache.set(etatId, bytes)
  return bytes
}
/** Cache mémoire des bytes PDF par rapport IA (miniature de carte). */
const rapportPdfBytesCache = new Map<string, Uint8Array>()
async function chargerRapportPdfBytes(rapportId: string): Promise<Uint8Array> {
  const cached = rapportPdfBytesCache.get(rapportId)
  if (cached) return cached
  const res = await rapportPdf(rapportId)
  const b64 = res?.pdf_b64
  if (!b64) throw new Error('PDF indisponible')
  const bytes = b64ToBytes(b64)
  rapportPdfBytesCache.set(rapportId, bytes)
  return bytes
}
/* ═══════════════════════════════════════════════════════════════════════
   CARTE APERÇU — miniature 1ʳᵉ page du PDF officiel de l'état financier
   ═══════════════════════════════════════════════════════════════════════ */
function EtatCard({
  etat,
  onOpen,
  onValider,
  onGenererRapport,
  validating,
  generatingRapport,
}: {
  etat: any
  onOpen: () => void
  onValider: () => void
  onGenererRapport: () => void
  validating: boolean
  generatingRapport: boolean
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'error'>(
    'loading',
  )
  useEffect(() => {
    let cancelled = false
    let renderTask: any = null
    ;(async () => {
      setState('loading')
      try {
        const bytes = await chargerPdfBytes(etat.id)
        if (cancelled) return
        const doc = await (pdfjsLib as any).getDocument({
          data: bytes.slice(),
        }).promise
        const page = await doc.getPage(1)
        const canvas = canvasRef.current
        if (!canvas || cancelled) return
        const containerW = canvas.parentElement?.clientWidth ?? 260
        const base = page.getViewport({
          scale: 1,
        })
        const scale = (containerW * (window.devicePixelRatio || 1)) / base.width
        const viewport = page.getViewport({
          scale,
        })
        canvas.width = viewport.width
        canvas.height = viewport.height
        canvas.style.width = '100%'
        canvas.style.height = 'auto'
        const ctx = canvas.getContext('2d')!
        renderTask = page.render({
          canvasContext: ctx,
          viewport,
        })
        await renderTask.promise
        if (!cancelled) setState('ready')
      } catch (e) {
        if (!cancelled) setState('error')
      }
    })()
    return () => {
      cancelled = true
      try {
        renderTask?.cancel()
      } catch {
        /* noop */
      }
    }
  }, [etat.id])
  const effectif =
    (etat.nb_fonctionnaires ?? 0) +
    (etat.nb_contractuels ?? 0) +
    (etat.nb_vacataires ?? 0) +
    (etat.nb_stagiaires ?? 0)
  return (
    <div className="panel panel-hover overflow-hidden flex flex-col group animate-slide-up">
      {/* Aperçu document — cliquable pour ouvrir le viewer */}
      <button
        onClick={onOpen}
        title="Ouvrir le document PDF"
        className="relative block w-full bg-ink-50/50 border-b border-ink-200 overflow-hidden text-left"
        style={{
          aspectRatio: '210 / 297',
          maxHeight: 320,
        }}
      >
        <div className="absolute inset-0 overflow-hidden">
          <canvas ref={canvasRef} className="w-full block" />
        </div>
        {state === 'loading' && (
          <div className="absolute inset-0 flex items-center justify-center bg-ink-50/60">
            <Loader2
              className="h-6 w-6 animate-spin"
              style={{
                color: '#928E7C',
              }}
            />
          </div>
        )}
        {state === 'error' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center px-4">
            <FileText
              size={28}
              style={{
                color: '#B8B49F',
              }}
            />
            <span className="text-[11px] text-ink-500">
              Aperçu indisponible
            </span>
          </div>
        )}
        {/* Overlay au survol */}
        <div className="absolute inset-0 flex items-center justify-center bg-ink-900/0 group-hover:bg-ink-900/25 transition-all opacity-0 group-hover:opacity-100">
          <span className="inline-flex items-center gap-1.5 px-3 h-9 rounded-md bg-white shadow-lift text-[12px] font-semibold text-ink-900">
            <Eye size={15} /> Ouvrir le PDF
          </span>
        </div>
        {/* Badge période */}
        <div className="absolute top-2 left-2">
          <span className="inline-flex items-center gap-1 px-2 h-6 rounded-md bg-white/95 shadow-flat text-[11px] font-mono font-bold text-ink-900">
            {labelPeriode(etat)}
          </span>
        </div>
        <div className="absolute top-2 right-2">
          <StatutTag statut={etat.statut} />
        </div>
      </button>

      {/* Métadonnées + actions */}
      <div className="p-3.5 flex flex-col gap-3 flex-1">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <div className="label-micro">Coût total</div>
            <div className="font-mono text-[13px] font-semibold text-ink-900 tabular-nums">
              {FCFA(etat.cout_total_entreprise)}
            </div>
          </div>
          <div className="text-right">
            <div className="label-micro">Effectif</div>
            <div className="font-mono text-[13px] font-semibold text-ink-900 tabular-nums">
              {effectif}
            </div>
          </div>
        </div>
        <div className="mt-auto flex items-center gap-1.5">
          <Button onClick={onOpen} className="btn-outline h-8 flex-1">
            <Eye size={14} /> Voir
          </Button>
          {etat.statut === 'brouillon' && (
            <Button
              onClick={onValider}
              disabled={validating}
              className="btn-outline h-8"
            >
              {validating ? (
                <Spinner className="h-3.5 w-3.5" />
              ) : (
                <CheckCircle
                  size={14}
                  style={{
                    color: '#059669',
                  }}
                />
              )}
              Valider
            </Button>
          )}
          {etat.statut === 'valide' && (
            <Button
              onClick={onGenererRapport}
              disabled={generatingRapport}
              className="btn-accent h-8"
            >
              {generatingRapport ? (
                <Spinner className="h-3.5 w-3.5" />
              ) : (
                <Sparkles size={14} />
              )}
              Rapport IA
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
/* ═══════════════════════════════════════════════════════════════════════
   CARTE APERÇU — RAPPORT IA : miniature 1ʳᵉ page du PDF du rapport
   (même logique de rendu que EtatCard, via rapportPdf(id))
   ═══════════════════════════════════════════════════════════════════════ */
function RapportCard({
  rapport,
  onOpen,
}: {
  rapport: any
  onOpen: () => void
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'error'>(
    'loading',
  )
  useEffect(() => {
    let cancelled = false
    let renderTask: any = null
    ;(async () => {
      setState('loading')
      try {
        const bytes = await chargerRapportPdfBytes(rapport.id)
        if (cancelled) return
        const doc = await (pdfjsLib as any).getDocument({
          data: bytes.slice(),
        }).promise
        const page = await doc.getPage(1)
        const canvas = canvasRef.current
        if (!canvas || cancelled) return
        const containerW = canvas.parentElement?.clientWidth ?? 260
        const base = page.getViewport({
          scale: 1,
        })
        const scale = (containerW * (window.devicePixelRatio || 1)) / base.width
        const viewport = page.getViewport({
          scale,
        })
        canvas.width = viewport.width
        canvas.height = viewport.height
        canvas.style.width = '100%'
        canvas.style.height = 'auto'
        const ctx = canvas.getContext('2d')!
        renderTask = page.render({
          canvasContext: ctx,
          viewport,
        })
        await renderTask.promise
        if (!cancelled) setState('ready')
      } catch (e) {
        if (!cancelled) setState('error')
      }
    })()
    return () => {
      cancelled = true
      try {
        renderTask?.cancel()
      } catch {
        /* noop */
      }
    }
  }, [rapport.id])
  const nbPeriodes = Array.isArray(rapport.periodes_comparees)
    ? rapport.periodes_comparees.length
    : 0
  return (
    <div className="panel panel-hover overflow-hidden flex flex-col group animate-slide-up">
      {/* Aperçu document — cliquable pour ouvrir le détail (vue inchangée) */}
      <button
        onClick={onOpen}
        title="Ouvrir le rapport"
        className="relative block w-full bg-ink-50/50 border-b border-ink-200 overflow-hidden text-left"
        style={{
          aspectRatio: '210 / 297',
          maxHeight: 320,
        }}
      >
        <div className="absolute inset-0 overflow-hidden">
          <canvas ref={canvasRef} className="w-full block" />
        </div>
        {state === 'loading' && (
          <div className="absolute inset-0 flex items-center justify-center bg-ink-50/60">
            <Loader2
              className="h-6 w-6 animate-spin"
              style={{
                color: '#928E7C',
              }}
            />
          </div>
        )}
        {state === 'error' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center px-4">
            <Sparkles
              size={28}
              style={{
                color: '#B8B49F',
              }}
            />
            <span className="text-[11px] text-ink-500">
              Aperçu indisponible
            </span>
          </div>
        )}
        {/* Overlay au survol */}
        <div className="absolute inset-0 flex items-center justify-center bg-ink-900/0 group-hover:bg-ink-900/25 transition-all opacity-0 group-hover:opacity-100">
          <span className="inline-flex items-center gap-1.5 px-3 h-9 rounded-md bg-white shadow-lift text-[12px] font-semibold text-ink-900">
            <Eye size={15} /> Ouvrir le rapport
          </span>
        </div>
        {/* Badge période */}
        <div className="absolute top-2 left-2">
          <span className="inline-flex items-center gap-1 px-2 h-6 rounded-md bg-white/95 shadow-flat text-[11px] font-mono font-bold text-ink-900">
            {labelPeriode(rapport)}
          </span>
        </div>
        <div className="absolute top-2 right-2">
          <StatutTag statut={rapport.statut} />
        </div>
      </button>

      {/* Métadonnées + actions */}
      <div className="p-3.5 flex flex-col gap-3 flex-1">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <div className="label-micro">Généré le</div>
            <div className="font-mono text-[13px] font-semibold text-ink-900 tabular-nums">
              {rapport.date_generation
                ? new Date(rapport.date_generation).toLocaleDateString('fr-FR')
                : '—'}
            </div>
          </div>
          <div className="text-right">
            <div className="label-micro">Périodes comparées</div>
            <div className="font-mono text-[13px] font-semibold text-ink-900 tabular-nums">
              {nbPeriodes}
            </div>
          </div>
        </div>
        <div className="mt-auto flex items-center gap-1.5">
          <Button onClick={onOpen} className="btn-outline h-8 flex-1">
            <Eye size={14} /> Voir
          </Button>
        </div>
      </div>
    </div>
  )
}
/* ═══════════════════════════════════════════════════════════════════════
   VIEWER PDF PLEIN ÉCRAN — rendu multi-pages via pdf.js + zoom + downloads
   ═══════════════════════════════════════════════════════════════════════ */
function PdfViewer({ etat, onClose }: { etat: any; onClose: () => void }) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [zoom, setZoom] = useState(1.1)
  const [downloadingPdf, setDownloadingPdf] = useState(false)
  const [downloadingDocx, setDownloadingDocx] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const docRef = useRef<any>(null)
  const renderAll = useCallback(async (scale: number) => {
    const doc = docRef.current
    const container = containerRef.current
    if (!doc || !container) return
    container.innerHTML = ''
    const dpr = window.devicePixelRatio || 1
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i)
      const viewport = page.getViewport({
        scale: scale * dpr,
      })
      const canvas = document.createElement('canvas')
      canvas.width = viewport.width
      canvas.height = viewport.height
      canvas.style.width = `${viewport.width / dpr}px`
      canvas.style.height = `${viewport.height / dpr}px`
      canvas.className = 'mx-auto mb-4 rounded-md shadow-lift bg-white'
      container.appendChild(canvas)
      const ctx = canvas.getContext('2d')!
      await page.render({
        canvasContext: ctx,
        viewport,
      }).promise
    }
  }, [])
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoading(true)
      setError(null)
      try {
        const bytes = await chargerPdfBytes(etat.id)
        if (cancelled) return
        const doc = await (pdfjsLib as any).getDocument({
          data: bytes.slice(),
        }).promise
        docRef.current = doc
        await renderAll(zoom)
        if (!cancelled) setLoading(false)
      } catch (e: any) {
        if (!cancelled) {
          setError(e?.message ?? 'PDF indisponible')
          setLoading(false)
        }
      }
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [etat.id])
  // Re-rendu au changement de zoom (une fois le doc chargé)
  useEffect(() => {
    if (!docRef.current || loading) return
    renderAll(zoom)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom])
  const handleDownloadPdf = async () => {
    setDownloadingPdf(true)
    try {
      const bytes = await chargerPdfBytes(etat.id)
      downloadBytes(
        bytes,
        `etat_financier_${labelPeriode(etat)}.pdf`,
        'application/pdf',
      )
      toast.success('PDF téléchargé')
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur téléchargement PDF')
    } finally {
      setDownloadingPdf(false)
    }
  }
  const handleDownloadDocx = async () => {
    setDownloadingDocx(true)
    try {
      const res = await etatDocx(etat.id)
      const b64 = res?.docx_b64
      if (!b64) throw new Error('DOCX indisponible')
      downloadBytes(
        b64ToBytes(b64),
        `etat_financier_${labelPeriode(etat)}.docx`,
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      )
      toast.success('Word (.docx) téléchargé')
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur téléchargement DOCX')
    } finally {
      setDownloadingDocx(false)
    }
  }
  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col bg-ink-900/60 backdrop-blur-sm animate-fade-in">
      {/* Barre d'outils */}
      <div className="shrink-0 px-4 lg:px-6 py-3 bg-white border-b border-ink-200 flex items-center gap-3 shadow-flat">
        <div
          className="h-9 w-9 rounded-md flex items-center justify-center text-ink-900 shadow-raise shrink-0"
          style={{
            background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
          }}
        >
          <FileBarChart size={18} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="label-micro">
            État financier · {labelPeriode(etat)}
          </div>
          <div className="font-display text-lg text-ink-900 leading-tight truncate">
            Document officiel
          </div>
        </div>
        <StatutTag statut={etat.statut} />
        <div className="hidden sm:flex items-center gap-1 mx-1">
          <button
            onClick={() =>
              setZoom((z) => Math.max(0.6, +(z - 0.15).toFixed(2)))
            }
            className="h-8 w-8 rounded-md border border-ink-200 bg-white shadow-flat hover:bg-ink-50 inline-flex items-center justify-center"
            title="Dézoomer"
          >
            <ZoomOut size={15} />
          </button>
          <span className="text-[11px] font-mono text-ink-600 w-10 text-center tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() =>
              setZoom((z) => Math.min(2.2, +(z + 0.15).toFixed(2)))
            }
            className="h-8 w-8 rounded-md border border-ink-200 bg-white shadow-flat hover:bg-ink-50 inline-flex items-center justify-center"
            title="Zoomer"
          >
            <ZoomIn size={15} />
          </button>
        </div>
        <Button
          onClick={handleDownloadPdf}
          disabled={downloadingPdf}
          className="btn-outline h-9"
        >
          {downloadingPdf ? (
            <Spinner className="h-4 w-4" />
          ) : (
            <Download size={15} />
          )}
          PDF
        </Button>
        <Button
          onClick={handleDownloadDocx}
          disabled={downloadingDocx}
          className="btn-outline h-9"
        >
          {downloadingDocx ? (
            <Spinner className="h-4 w-4" />
          ) : (
            <FileType2 size={15} />
          )}
          Word
        </Button>
        <button
          onClick={onClose}
          className="h-9 w-9 rounded-md border border-ink-200 bg-white shadow-flat hover:bg-ink-50 inline-flex items-center justify-center shrink-0"
          title="Fermer"
        >
          <X size={18} />
        </button>
      </div>

      {/* Zone de rendu */}
      <div className="flex-1 overflow-auto p-4 lg:p-8">
        {loading ? (
          <div className="py-24 flex justify-center">
            <Spinner className="h-7 w-7" />
          </div>
        ) : error ? (
          <div className="max-w-md mx-auto mt-16 rounded-md border border-red-200 bg-red-50 p-4 text-[13px] text-red-800">
            <div className="flex items-center gap-2 font-semibold mb-1">
              <AlertTriangle size={16} />
              Erreur
            </div>
            {error}
          </div>
        ) : (
          <div ref={containerRef} className="max-w-3xl mx-auto" />
        )}
      </div>
    </div>,
    document.body,
  )
}
/* ═══════════════════════════════════════════════════════════════════════
   MODAL — DÉTAIL D'UN RAPPORT IA (graphiques base64 + narrations)
   ═══════════════════════════════════════════════════════════════════════ */
function RapportDetail({
  rapportId,
  onClose,
}: {
  rapportId: string
  onClose: () => void
}) {
  const [loading, setLoading] = useState(true)
  const [rapport, setRapport] = useState<any | null>(null)
  const [downloading, setDownloading] = useState(false)
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const r = await rapportGet(rapportId, true)
        if (!cancelled) setRapport(r)
      } catch (e: any) {
        if (!cancelled) toast.error(e?.message ?? 'Rapport introuvable')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [rapportId])
  const handlePdf = async () => {
    setDownloading(true)
    try {
      const res = await rapportPdf(rapportId)
      const b64 = res?.pdf_b64
      if (!b64) throw new Error('PDF indisponible')
      downloadBytes(
        b64ToBytes(b64),
        `rapport_financier_${rapport ? labelPeriode(rapport) : rapportId}.pdf`,
        'application/pdf',
      )
      toast.success('PDF téléchargé')
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur téléchargement PDF')
    } finally {
      setDownloading(false)
    }
  }
  const graphiques = useMemo(
    () => (Array.isArray(rapport?.graphiques) ? rapport.graphiques : []),
    [rapport],
  )
  const pointsAttention = useMemo(
    () =>
      Array.isArray(rapport?.points_attention) ? rapport.points_attention : [],
    [rapport],
  )
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-10 pb-10 px-4 overflow-y-auto bg-ink-900/40 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-4xl panel overflow-hidden animate-slide-up shadow-lift">
        <div className="relative px-6 py-4 border-b border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent flex items-center gap-3">
          <div
            className="h-10 w-10 rounded-md flex items-center justify-center text-ink-900 shadow-raise shrink-0"
            style={{
              background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
            }}
          >
            <Sparkles size={22} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="label-micro">
              Rapport financier IA {rapport ? `· ${labelPeriode(rapport)}` : ''}
            </div>
            <div className="font-display text-2xl text-ink-900 leading-tight truncate">
              Analyse trimestrielle
            </div>
          </div>
          {rapport && <StatutTag statut={rapport.statut} />}
          <Button
            onClick={handlePdf}
            disabled={downloading || loading || rapport?.statut !== 'pret'}
            className="btn-outline"
          >
            {downloading ? (
              <Spinner className="h-4 w-4" />
            ) : (
              <Download size={16} />
            )}
            PDF
          </Button>
          <button
            onClick={onClose}
            className="h-8 w-8 rounded-md border border-ink-200 bg-white shadow-flat hover:bg-ink-50 inline-flex items-center justify-center shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-6 py-5 space-y-6 max-h-[74vh] overflow-y-auto">
          {loading ? (
            <div className="py-16 flex justify-center">
              <Spinner className="h-6 w-6" />
            </div>
          ) : !rapport ? (
            <div className="py-16 text-center text-sm text-ink-500">
              Rapport introuvable
            </div>
          ) : rapport.statut === 'erreur' ? (
            <div className="rounded-md border border-red-200 bg-red-50 p-4 text-[13px] text-red-800">
              <div className="flex items-center gap-2 font-semibold mb-1">
                <AlertTriangle size={16} />
                Génération en erreur
              </div>
              {rapport.erreur || 'Erreur inconnue'}
            </div>
          ) : (
            <>
              {Array.isArray(rapport.periodes_comparees) &&
                rapport.periodes_comparees.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="label-micro mr-1">
                      Périodes comparées :
                    </span>
                    {rapport.periodes_comparees.map((p: any, i: number) => (
                      <span key={i} className="tag">
                        <Calendar size={11} />T{p.trimestre}/{p.annee}
                      </span>
                    ))}
                  </div>
                )}

              <div>
                <div className="label-micro mb-2 flex items-center gap-1.5">
                  <FileText size={13} />
                  Synthèse exécutive
                </div>
                <p className="text-[13px] text-ink-700 leading-relaxed whitespace-pre-line">
                  {rapport.synthese_executive || '—'}
                </p>
              </div>

              <div>
                <div className="label-micro mb-2 flex items-center gap-1.5">
                  <TrendingUp size={13} />
                  Analyse comparative
                </div>
                <p className="text-[13px] text-ink-700 leading-relaxed whitespace-pre-line">
                  {rapport.analyse_comparative || '—'}
                </p>
              </div>

              {pointsAttention.length > 0 && (
                <div>
                  <div className="label-micro mb-2 flex items-center gap-1.5">
                    <AlertTriangle size={13} />
                    Points d'attention
                  </div>
                  <ul className="space-y-1.5">
                    {pointsAttention.map((pt: string, i: number) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 p-2.5 rounded-md border border-ink-200 bg-white shadow-flat text-[12px] text-ink-800"
                      >
                        <span className="inline-block w-[6px] h-[6px] rounded-full bg-accent-500 mt-1.5 shrink-0" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {graphiques.length > 0 && (
                <div className="space-y-4">
                  <div className="label-micro flex items-center gap-1.5">
                    <Layers size={13} />
                    Graphiques & analyses
                  </div>
                  {graphiques.map((g: any) => (
                    <div
                      key={g.id ?? g.code}
                      className="rounded-md border border-ink-200 bg-white shadow-flat overflow-hidden"
                    >
                      <div className="px-4 py-2.5 border-b border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent">
                        <div className="text-sm font-semibold text-ink-900">
                          {g.titre}
                        </div>
                      </div>
                      {g.image_png_b64 && (
                        <div className="p-4 flex justify-center bg-ink-50/30">
                          <img
                            src={`data:image/png;base64,${g.image_png_b64}`}
                            alt={g.titre}
                            className="max-w-full h-auto rounded-md border border-ink-200 shadow-flat"
                          />
                        </div>
                      )}
                      {g.narration_ia && (
                        <p className="px-4 py-3 text-[12px] text-ink-700 leading-relaxed whitespace-pre-line border-t border-ink-200/60">
                          {g.narration_ia}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div>
                <div className="label-micro mb-2 flex items-center gap-1.5">
                  <CheckCircle size={13} />
                  Recommandations
                </div>
                <p className="text-[13px] text-ink-700 leading-relaxed whitespace-pre-line">
                  {rapport.recommandations || '—'}
                </p>
              </div>
            </>
          )}
        </div>

        <div className="px-6 py-4 border-t border-ink-200 bg-gradient-to-t from-ink-50/40 to-transparent flex items-center justify-end gap-2">
          <Button onClick={onClose} className="btn-ghost">
            Fermer
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
/* ═══════════════════════════════════════════════════════════════════════
   MODAL — GÉNÉRER UN ÉTAT FINANCIER (année + trimestre, 100% sélecteurs)
   ═══════════════════════════════════════════════════════════════════════ */
function GenererEtatModal({
  onClose,
  onDone,
}: {
  onClose: () => void
  onDone: () => void | Promise<void>
}) {
  const now = new Date()
  const anneesDispo = useMemo(() => {
    const y = now.getFullYear()
    return Array.from(
      {
        length: 8,
      },
      (_, i) => y - i,
    )
  }, [])
  const [annee, setAnnee] = useState<number>(now.getFullYear())
  const [trimestre, setTrimestre] = useState<number>(
    Math.floor(now.getMonth() / 3) + 1,
  )
  const [generePar, setGenerePar] = useState('')
  const [busy, setBusy] = useState(false)
  const handleGenerer = async () => {
    setBusy(true)
    try {
      await etatGenerer(annee, trimestre, generePar)
      toast.success(`État T${trimestre}/${annee} généré`)
      await onDone()
      onClose()
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur génération')
    } finally {
      setBusy(false)
    }
  }
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 pb-10 px-4 overflow-y-auto bg-ink-900/40 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-lg panel overflow-hidden animate-slide-up shadow-lift">
        <div className="relative px-6 py-4 border-b border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent flex items-center gap-3">
          <div
            className="h-10 w-10 rounded-md flex items-center justify-center text-ink-900 shadow-raise shrink-0"
            style={{
              background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
            }}
          >
            <Plus size={22} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="label-micro">Nouvel état financier</div>
            <div className="font-display text-2xl text-ink-900 leading-tight">
              Agréger un trimestre
            </div>
          </div>
          <button
            onClick={onClose}
            className="h-8 w-8 rounded-md border border-ink-200 bg-white shadow-flat hover:bg-ink-50 inline-flex items-center justify-center shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Année *">
              <select
                className="input-base"
                value={annee}
                onChange={(e) => setAnnee(Number(e.target.value))}
              >
                {anneesDispo.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Trimestre *">
              <select
                className="input-base"
                value={trimestre}
                onChange={(e) => setTrimestre(Number(e.target.value))}
              >
                {[1, 2, 3, 4].map((t) => (
                  <option key={t} value={t}>
                    {TRIMESTRE_LABELS[t]}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field
            label="Généré par"
            hint="Optionnel — nom ou identifiant de l'auteur"
          >
            <Input
              value={generePar}
              onChange={(e) => setGenerePar(e.target.value)}
              placeholder="Ex : Service comptabilité"
            />
          </Field>

          <div className="flex items-start gap-2 p-2.5 rounded-md bg-ink-50/60 border border-ink-200">
            <Clock
              size={14}
              style={{
                color: '#6E6A5A',
                marginTop: 2,
              }}
            />
            <div className="text-[11px] text-ink-600 leading-relaxed">
              L'état agrège tous les bulletins validés du trimestre. Un état
              brouillon existant pour cette période sera remplacé.
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-ink-200 bg-gradient-to-t from-ink-50/40 to-transparent flex items-center justify-end gap-2">
          <Button onClick={onClose} className="btn-ghost">
            Annuler
          </Button>
          <Button
            onClick={handleGenerer}
            disabled={busy}
            className="btn-accent"
          >
            {busy ? <Spinner className="h-4 w-4" /> : <Plus size={16} />}
            Générer l'état
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
/* ═══════════════════════════════════════════════════════════════════════
   COMPOSANT PRINCIPAL — TAB RAPPORT FINANCIER
   ═══════════════════════════════════════════════════════════════════════ */
type SousTab = 'etats' | 'rapports'
export default function RapportFinancierTab() {
  const [sousTab, setSousTab] = useState<SousTab>('etats')
  const [loading, setLoading] = useState(true)
  const [etats, setEtats] = useState<any[]>([])
  const [rapports, setRapports] = useState<any[]>([])
  const [filtreAnnee, setFiltreAnnee] = useState<string>('') // '' = toutes
  const [filtreAnneeRapport, setFiltreAnneeRapport] = useState<string>('') // '' = toutes
  const [showGenererEtat, setShowGenererEtat] = useState(false)
  const [openEtat, setOpenEtat] = useState<any | null>(null)
  const [openRapportId, setOpenRapportId] = useState<string | null>(null)
  const [validating, setValidating] = useState<string | null>(null)
  const [generatingRapport, setGeneratingRapport] = useState<string | null>(
    null,
  )
  const refresh = useCallback(async () => {
    try {
      const [es, rs] = await Promise.all([
        etatLister(filtreAnnee ? Number(filtreAnnee) : undefined).catch(
          () => [],
        ),
        rapportLister().catch(() => []),
      ])
      setEtats(Array.isArray(es) ? es : [])
      setRapports(Array.isArray(rs) ? rs : [])
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur de chargement')
    } finally {
      setLoading(false)
    }
  }, [filtreAnnee])
  useEffect(() => {
    refresh()
  }, [refresh])
  // Années disponibles pour le filtre (dérivées des états chargés)
  const anneesFiltre = useMemo(() => {
    const set = new Set<number>()
    etats.forEach((e) => {
      if (e?.annee) set.add(Number(e.annee))
    })
    const now = new Date().getFullYear()
    for (let i = 0; i < 5; i++) set.add(now - i)
    return Array.from(set).sort((a, b) => b - a)
  }, [etats])
  // Années disponibles pour le filtre des rapports (dérivées des rapports chargés)
  const anneesFiltreRapport = useMemo(() => {
    const set = new Set<number>()
    rapports.forEach((r) => {
      if (r?.annee) set.add(Number(r.annee))
    })
    const now = new Date().getFullYear()
    for (let i = 0; i < 5; i++) set.add(now - i)
    return Array.from(set).sort((a, b) => b - a)
  }, [rapports])
  // Rapports filtrés par année (présentation uniquement, pas de logique métier)
  const rapportsFiltres = useMemo(() => {
    if (!filtreAnneeRapport) return rapports
    return rapports.filter(
      (r) => Number(r?.annee) === Number(filtreAnneeRapport),
    )
  }, [rapports, filtreAnneeRapport])
  const handleValider = async (etat: any, validePar: string) => {
    setValidating(etat.id)
    try {
      await etatValider(etat.id, validePar)
      toast.success(`État ${labelPeriode(etat)} validé`)
      await refresh()
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur validation')
    } finally {
      setValidating(null)
    }
  }
  const handleGenererRapport = async (etat: any) => {
    setGeneratingRapport(etat.id)
    try {
      const res = await rapportGenerer(etat.id)
      toast.success('Rapport IA généré')
      await refresh()
      if (res?.id) setOpenRapportId(res.id)
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur génération rapport')
    } finally {
      setGeneratingRapport(null)
    }
  }
  const stats = useMemo(
    () => ({
      etats: etats.length,
      valides: etats.filter((e) => e.statut === 'valide').length,
      rapports: rapports.length,
      prets: rapports.filter((r) => r.statut === 'pret').length,
    }),
    [etats, rapports],
  )
  if (loading) return <LoadingBlock label="Chargement…" />
  return (
    <div className="relative space-y-6 pb-16 animate-fade-in">
      <Toaster position="top-right" />

      {/* HEADER */}
      <header
        className="relative panel overflow-hidden animate-slide-up"
        style={{
          background:
            'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 55%, #FFFDF2 100%)',
        }}
      >
        <div
          className="absolute inset-0 pointer-events-none opacity-50"
          style={{
            backgroundImage:
              'radial-gradient(rgba(15,14,10,0.06) 1px, transparent 1px)',
            backgroundSize: '14px 14px',
          }}
        />
        <div
          className="absolute -top-24 -right-24 h-72 w-72 rounded-full pointer-events-none"
          style={{
            background:
              'radial-gradient(circle, rgba(16, 185, 129, 0.45) 0%, transparent 70%)',
          }}
        />
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />
        <div className="relative flex items-end justify-between gap-6 flex-wrap px-6 lg:px-8 py-6">
          <div>
            <div className="label-micro mb-3 flex items-center gap-2">
              <FileBarChart
                size={12}
                style={{
                  color: '#D97706',
                }}
              />
              Paie · Rapport financier
            </div>
            <h1 className="font-display text-4xl md:text-5xl leading-[1.05] text-ink-900 tracking-tight">
              États &{' '}
              <em className="not-italic relative inline-block">
                <span className="relative z-10 text-gradient-y">rapports</span>
                <span
                  className="absolute left-0 right-0 bottom-1 h-3 -z-0 rounded-sm"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(245,197,24,0.4) 0%, rgba(245,197,24,0.15) 100%)',
                  }}
                />
              </em>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-ink-600">
              Agrégez les bulletins validés en{' '}
              <strong>états financiers trimestriels</strong> (SYSOHADA) et
              générez des <strong>rapports IA</strong> comparatifs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {sousTab === 'etats' && (
              <Button
                onClick={() => setShowGenererEtat(true)}
                className="btn-accent"
              >
                <Plus size={16} />
                Nouvel état
              </Button>
            )}
            <Button onClick={refresh} className="btn-outline">
              <RefreshCw size={16} />
              Actualiser
            </Button>
          </div>
        </div>

        <div className="relative px-6 lg:px-8 pb-4 flex items-center gap-1">
          <TabButton
            active={sousTab === 'etats'}
            onClick={() => setSousTab('etats')}
            icon={<FileBarChart size={16} />}
            label="États financiers"
            count={etats.length}
          />
          <TabButton
            active={sousTab === 'rapports'}
            onClick={() => setSousTab('rapports')}
            icon={<Sparkles size={16} />}
            label="Rapports IA"
            count={rapports.length}
          />
        </div>
      </header>

      {/* COMPTEURS */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Counter label="États financiers" value={stats.etats} tone="ink" />
        <Counter label="États validés" value={stats.valides} tone="emerald" />
        <Counter label="Rapports IA" value={stats.rapports} tone="amber" />
        <Counter label="Rapports prêts" value={stats.prets} tone="rose" />
      </section>

      {/* ─────────────── ONGLET ÉTATS FINANCIERS (cartes d'aperçu) ─────────────── */}
      {sousTab === 'etats' && (
        <>
          <section className="panel p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center animate-slide-up">
            <Field label="Filtrer par année">
              <select
                className="input-base w-56"
                value={filtreAnnee}
                onChange={(e) => setFiltreAnnee(e.target.value)}
              >
                <option value="">Toutes les années</option>
                {anneesFiltre.map((y) => (
                  <option key={y} value={String(y)}>
                    {y}
                  </option>
                ))}
              </select>
            </Field>
            <div className="text-xs text-ink-500 font-semibold lg:ml-auto self-end pb-2.5">
              {etats.length} état(s)
            </div>
          </section>

          {etats.length === 0 ? (
            <section className="panel py-20 text-center animate-slide-up">
              <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white border border-ink-200 shadow-raise mb-3">
                <FileBarChart
                  size={24}
                  style={{
                    color: '#928E7C',
                  }}
                />
              </div>
              <div className="text-sm text-ink-600 font-medium">
                Aucun état financier
              </div>
              <div className="mt-4 flex justify-center">
                <Button
                  onClick={() => setShowGenererEtat(true)}
                  className="btn-accent"
                >
                  <Plus size={16} />
                  Générer mon premier état
                </Button>
              </div>
            </section>
          ) : (
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {etats.map((e) => (
                <EtatCard
                  key={e.id}
                  etat={e}
                  onOpen={() => setOpenEtat(e)}
                  onValider={() => {
                    const validePar = prompt('Nom / identifiant du valideur :')
                    if (validePar && validePar.trim())
                      handleValider(e, validePar.trim())
                  }}
                  onGenererRapport={() => handleGenererRapport(e)}
                  validating={validating === e.id}
                  generatingRapport={generatingRapport === e.id}
                />
              ))}
            </section>
          )}
        </>
      )}

      {/* ─────────────── ONGLET RAPPORTS IA (cartes d'aperçu) ─────────────── */}
      {sousTab === 'rapports' && (
        <>
          <section className="panel p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center animate-slide-up">
            <Field label="Filtrer par année">
              <select
                className="input-base w-56"
                value={filtreAnneeRapport}
                onChange={(e) => setFiltreAnneeRapport(e.target.value)}
              >
                <option value="">Toutes les années</option>
                {anneesFiltreRapport.map((y) => (
                  <option key={y} value={String(y)}>
                    {y}
                  </option>
                ))}
              </select>
            </Field>
            <div className="text-xs text-ink-500 font-semibold lg:ml-auto self-end pb-2.5">
              {rapportsFiltres.length} rapport(s)
            </div>
          </section>

          {rapportsFiltres.length === 0 ? (
            <section className="panel py-20 text-center animate-slide-up">
              <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white border border-ink-200 shadow-raise mb-3">
                <Sparkles
                  size={24}
                  style={{
                    color: '#928E7C',
                  }}
                />
              </div>
              <div className="text-sm text-ink-600 font-medium">
                Aucun rapport IA
              </div>
              <div className="text-[11px] text-ink-400 mt-1">
                Générez un rapport depuis un état financier validé.
              </div>
            </section>
          ) : (
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {rapportsFiltres.map((r) => (
                <RapportCard
                  key={r.id}
                  rapport={r}
                  onOpen={() => setOpenRapportId(r.id)}
                />
              ))}
            </section>
          )}
        </>
      )}

      {/* MODALS */}
      {showGenererEtat && (
        <GenererEtatModal
          onClose={() => setShowGenererEtat(false)}
          onDone={refresh}
        />
      )}
      {openEtat && (
        <PdfViewer etat={openEtat} onClose={() => setOpenEtat(null)} />
      )}
      {openRapportId && (
        <RapportDetail
          rapportId={openRapportId}
          onClose={() => setOpenRapportId(null)}
        />
      )}
    </div>
  )
}
/* ═══════════════════════════════════════════════════════════════════════
   PETITS COMPOSANTS UI PARTAGÉS
   ═══════════════════════════════════════════════════════════════════════ */
function TabButton({
  active,
  onClick,
  icon,
  label,
  count,
}: {
  active: boolean
  onClick: () => void
  icon: React.ReactNode
  label: string
  count: number
}) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-2 px-4 h-10 rounded-md text-sm font-semibold transition-all"
      style={{
        background: active
          ? 'linear-gradient(135deg, #FFFDF2 0%, #FFF8D6 100%)'
          : 'transparent',
        border: active ? '1px solid #F5C518' : '1px solid transparent',
        color: active ? '#0F0E0A' : '#494638',
        boxShadow: active ? '0 2px 8px -2px rgba(245,197,24,0.35)' : undefined,
      }}
    >
      {icon}
      {label}
      <span
        className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-md text-[11px] font-bold font-mono"
        style={{
          background: active ? '#FFE26B' : '#F5F2E5',
          color: '#494638',
        }}
      >
        {count}
      </span>
    </button>
  )
}
function Counter({
  label,
  value,
  tone,
}: {
  label: string
  value: number
  tone: 'ink' | 'emerald' | 'amber' | 'rose'
}) {
  const tones = {
    ink: {
      border: '#D9D6C6',
      dot: 'linear-gradient(135deg, #928E7C 0%, #494638 100%)',
      text: '#2F2D24',
    },
    emerald: {
      border: '#A7F3D0',
      dot: 'linear-gradient(135deg, #34D399 0%, #059669 100%)',
      text: '#065F46',
    },
    amber: {
      border: '#FDE68A',
      dot: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)',
      text: '#92400E',
    },
    rose: {
      border: '#FECACA',
      dot: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)',
      text: '#991B1B',
    },
  }[tone]
  return (
    <div
      className="panel panel-hover px-4 py-3"
      style={{
        borderColor: tones.border,
      }}
    >
      <div className="flex items-center gap-2 mb-1.5">
        <span
          className="inline-block w-[10px] h-[10px] rounded-[2px]"
          style={{
            background: tones.dot,
          }}
        />
        <span
          className="label-micro"
          style={{
            color: tones.text,
            opacity: 0.75,
          }}
        >
          {label}
        </span>
      </div>
      <div
        className="font-mono text-2xl font-bold tabular-nums"
        style={{
          color: tones.text,
        }}
      >
        {value}
      </div>
    </div>
  )
}
