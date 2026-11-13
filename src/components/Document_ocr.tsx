import React, { useCallback, useMemo, useState } from 'react'
import { Sparkles, FileText, FileSpreadsheet, Save, Wand2 } from 'lucide-react'
import toast from 'react-hot-toast'
import {
  documentScan,
  documentEditIA,
  documentScanConfirmer,
  type ScanDocumentResult,
  type DocumentEditMode,
} from '@/lib/api'
import { pdfApercuToObjectUrl }from '@/lib/api_routes/templating_api'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'
import { tt } from '@/i18n/translate';

export function DocumentScanReview({ file, onValidated }: { file: File; onValidated: (docId: string) => void }) {
  const [loading, setLoading] = useState(true)
  const [scan, setScan] = useState<ScanDocumentResult | null>(null)
  const [editMode, setEditMode] = useState<DocumentEditMode>('structure')
  const [instruction, setInstruction] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  React.useEffect(() => {
    (async () => {
      setLoading(true)
      try {
        const r = await documentScan(file)
        if (!r.ok) {
          toast.error(r.erreur ?? tt("Échec du scan"))
          return
        }
        setScan(r)
      } catch (e: any) {
        toast.error(e?.message ?? tt("Erreur lors du scan"))
      } finally {
        setLoading(false)
      }
    })()
  }, [file])

  const pdfUrl = useMemo(
    () => (scan?.pdf_apercu_b64 ? pdfApercuToObjectUrl(scan.pdf_apercu_b64) : null),
    [scan?.pdf_apercu_b64],
  )

  const textValue = editMode === 'simple'
    ? scan?.texte_integral ?? ''
    : scan?.structure_markdown ?? ''

  const setTextValue = (v: string) => {
    if (!scan) return
    if (editMode === 'simple') setScan({ ...scan, texte_integral: v })
    else setScan({ ...scan, structure_markdown: v })
  }

  const applyIA = useCallback(async () => {
    if (!scan || !instruction.trim()) return
    setAiLoading(true)
    try {
      const r = await documentEditIA({
        mode: editMode,
        contenu_actuel: textValue,
        instruction,
        titre: scan.metadonnees_proposees.name,
        format_recommande: scan.format_recommande,
      })
      if (editMode === 'simple') {
        setScan({ ...scan, texte_integral: r.texte_integral ?? scan.texte_integral })
      } else {
        setScan({
          ...scan,
          structure_markdown: r.structure_markdown ?? scan.structure_markdown,
          fichier_genere_b64: r.fichier_genere_b64 ?? scan.fichier_genere_b64,
          fichier_genere_ext: r.fichier_genere_ext ?? scan.fichier_genere_ext,
          fichier_genere_mime: r.fichier_genere_mime ?? scan.fichier_genere_mime,
          pdf_apercu_b64: r.pdf_apercu_b64 ?? scan.pdf_apercu_b64,
        })
      }
      if (r.resume_modification) toast.success(r.resume_modification)
      if (r.avertissement) toast.error(r.avertissement)
      setInstruction('')
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur IA"))
    } finally {
      setAiLoading(false)
    }
  }, [scan, editMode, textValue, instruction])

  const save = useCallback(async () => {
    if (!scan) return
    setSaving(true)
    try {
      const r = await documentScanConfirmer({
        metadonnees: scan.metadonnees_proposees,
        fichier_genere_b64: scan.fichier_genere_b64,
        fichier_genere_ext: scan.fichier_genere_ext,
        fichier_genere_mime: scan.fichier_genere_mime,
        texte_integral: scan.texte_integral,
        structure_markdown: scan.structure_markdown,
      })
      toast.success(tt("Document enregistré"))
      onValidated(r.document_id)
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur lors de la sauvegarde"))
    } finally {
      setSaving(false)
    }
  }, [scan, onValidated])

  if (loading) {
    return (
      <div className="panel p-8 flex items-center justify-center">
        <Spinner /> <span className="ms-2 text-sm text-ink-600">{tt("Analyse du document…")}</span>
      </div>
    )
  }

  if (!scan) return null

  const FormatIcon = scan.format_recommande === 'xlsx' ? FileSpreadsheet : FileText

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FormatIcon className="h-4 w-4 text-accent-600" />
          <span className="font-display text-lg text-ink-900">
            {scan.metadonnees_proposees.name}
          </span>
          <span className="tag">{scan.format_recommande.toUpperCase()}</span>
        </div>
        <Button onClick={save} disabled={saving} className="btn-accent">
          {saving ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" strokeWidth={2.6} />}{tt("Enregistrer")}</Button>
      </div>

      {scan.avertissements?.length > 0 && (
        <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          {scan.avertissements.join(' ')}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-4">
        {/* ─── Aperçu PDF du fichier généré ─── */}
        <div className="panel overflow-hidden">
          <div className="p-3 border-b border-ink-200 bg-ink-50 label-micro">{tt("Aperçu")}</div>
          {pdfUrl ? (
            <iframe src={pdfUrl} className="w-full h-[600px]" title={tt("Aperçu du document")} />
          ) : (
            <div className="p-8 text-center text-sm text-ink-500">{tt("Aperçu indisponible — seul le texte est éditable.")}</div>
          )}
        </div>

        {/* ─── Panneau texte éditable ─── */}
        <div className="panel p-4 space-y-3">
          <div className="inline-flex items-center bg-white border-2 border-ink-200 rounded-lg p-1 shadow-flat">
            {(['structure', 'simple'] as DocumentEditMode[]).map((m) => (
              <button
                key={m}
                onClick={() => setEditMode(m)}
                className={[
                  'px-3 h-8 text-[12px] font-semibold rounded-md transition-all',
                  editMode === m ? 'btn-accent' : 'text-ink-700 hover:bg-ink-50',
                ].join(' ')}
              >
                {m === 'structure' ? tt("Document structuré") : tt("Texte simple")}
              </button>
            ))}
          </div>

          <textarea
            value={textValue}
            onChange={(e) => setTextValue(e.target.value)}
            className="w-full rounded-md border border-ink-200 bg-white px-3 py-2 text-sm font-mono min-h-[360px]"
            spellCheck={false}
          />

          <div className="flex items-center gap-2">
            <input
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
              placeholder={tt("Ex: résume cette section, ajoute un paragraphe sur..., corrige les fautes...")}
              className="flex-1 h-10 rounded-md border border-ink-200 bg-white px-3 text-sm"
            />
            <Button onClick={applyIA} disabled={aiLoading || !instruction.trim()} className="btn-outline">
              {aiLoading ? <Spinner className="h-4 w-4" /> : <Wand2 className="h-4 w-4" strokeWidth={2.6} />}
              <Sparkles className="h-3.5 w-3.5" />{" "}{tt("IA")}</Button>
          </div>
        </div>
      </div>
    </div>
  )
}