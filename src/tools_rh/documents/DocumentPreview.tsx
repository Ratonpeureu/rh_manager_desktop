import React, { useEffect, useState } from 'react'
import { Download, FileText, FolderOpen, Loader2 } from 'lucide-react'
import {
  downloadDocument,
  fetchDocumentPreview,
  triggerBlobDownload,
  DocumentPreviewData,
} from '@/lib/manage_docs'
import { Button } from '@/tools_rh/components/ui/custom-button'
import { tt } from '@/i18n/translate';
interface DocumentPreviewProps {
  docId: string
}
export function DocumentPreview({ docId }: DocumentPreviewProps) {
  const [loading, setLoading] = useState(true)
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [preview, setPreview] = useState<DocumentPreviewData | null>(null)
  useEffect(() => {
    let active = true
    let previewUrl: string | null = null
    setLoading(true)
    setError(null)
    setPreview(null)
    void (async () => {
      try {
        const result = await fetchDocumentPreview(docId)
        if (!active) {
          URL.revokeObjectURL(result.url)
          return
        }
        previewUrl = result.url
        setPreview(result)
      } catch (caughtError) {
        if (!active) return
        setError(
          caughtError instanceof Error
            ? caughtError.message
            : tt("Impossible de charger l’aperçu du document."),
        )
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [docId])
  const handleDownload = async () => {
    setDownloading(true)
    setError(null)
    try {
      const file = await downloadDocument(docId)
      triggerBlobDownload(file.blob, file.filename)
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : tt("Impossible de télécharger le document."),
      )
    } finally {
      setDownloading(false)
    }
  }
  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center rounded-md border border-ink-200 bg-ink-50">
        <Loader2 className="h-6 w-6 animate-spin text-ink-400" />
      </div>
    )
  }
  if (!preview) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-3 rounded-md border border-ink-200 bg-ink-50 text-sm text-ink-500">
        <FolderOpen className="h-8 w-8 text-ink-300" />
        <span>{error || tt("Aucun aperçu disponible.")}</span>
        <Button
          type="button"
          variant="outline"
          onClick={() => void handleDownload()}
          disabled={downloading}
        >
          {downloading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}{tt("Télécharger le document")}</Button>
      </div>
    )
  }
  return (
    <div className="space-y-3">
      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="h-[60vh] overflow-hidden rounded-md border border-ink-200 bg-ink-50">
        <iframe
          src={preview.url}
          title={tt("Aperçu de {{filename}}", { filename: preview.filename })}
          className="h-full w-full bg-white"
        />
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2 text-xs text-ink-500">
          <FileText className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{preview.filename}</span>
        </div>

        <Button
          type="button"
          variant="accent"
          onClick={() => void handleDownload()}
          disabled={downloading}
        >
          {downloading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}{tt("Télécharger")}</Button>
      </div>
    </div>
  )
}
