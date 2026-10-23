import React, { useCallback, useEffect, useState, useRef } from 'react'
import { createPortal } from 'react-dom'
import {
  Check,
  FileCode2,
  FileText,
  Loader2,
  ScanLine,
  Sparkles,
  Type,
  X,
} from 'lucide-react'
import { useDropzone } from 'react-dropzone'
import { Button } from '@/tools_rh/components/ui/custom-button'
import {
  Field,
  Input,
  Label,
  Select,
} from '@/tools_rh/components/ui/form-elements'
import { cn } from '@/tools_rh/lib/utils'
import {
  confirmScannedDocument,
  editScannedDocumentWithAi,
  getScanTaskStatus,
  scanDocument,
  type DocumentEditMode,
  type GeneratedDocumentFormat,
  type ScanTaskStatus,
} from '@/lib/manage_docs'
import { CREATABLE_TYPES, DocType, TYPE_META } from './constants'
interface ScanDocumentModalProps {
  defaultType?: DocType
  onClose: () => void
  onConfirmed: () => void
}
interface ScanMetadata {
  name?: string
  type?: string
  category?: string
  tags?: string[]
  employee?: string | null
  meta_data?: {
    structure_markdown?: string
    texte_integral?: string
    format_recommande?: GeneratedDocumentFormat
    [key: string]: unknown
  }
  [key: string]: unknown
}
interface ScanTaskPayload {
  ok?: boolean
  erreur?: string
  avertissement?: string
  avertissements?: string[]
  mode?: DocumentEditMode
  metadonnees_proposees?: ScanMetadata
  structure_markdown?: string
  texte_integral?: string
  fichier_genere_b64?: string
  fichier_genere_ext?: GeneratedDocumentFormat
  fichier_genere_mime?: string
  format_recommande?: GeneratedDocumentFormat
  pdf_apercu_b64?: string
}
const TASK_POLL_INTERVAL = 1200
function getTaskPayload(task: ScanTaskStatus): ScanTaskPayload | null {
  if (!task.result || typeof task.result !== 'object') return null
  return task.result as ScanTaskPayload
}
function pdfB64ToObjectUrl(pdfB64: string): string {
  const binary = atob(pdfB64)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return URL.createObjectURL(
    new Blob([bytes], {
      type: 'application/pdf',
    }),
  )
}
function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, milliseconds)
  })
}
export function ScanDocumentModal({
  defaultType,
  onClose,
  onConfirmed,
}: ScanDocumentModalProps) {
  type Step = 'upload' | 'review'
  const [step, setStep] = useState<Step>('upload')
  const [scanning, setScanning] = useState(false)
  const [applying, setApplying] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<ScanTaskPayload | null>(null)
  const [name, setName] = useState('')
  const [type, setType] = useState<DocType>(defaultType || 'document')
  const [category, setCategory] = useState('')
  const [tags, setTags] = useState('')
  const [employee, setEmployee] = useState('')
  const [mode, setMode] = useState<DocumentEditMode>('structure')
  const [structureText, setStructureText] = useState('')
  const [simpleText, setSimpleText] = useState('')
  const [fichierB64, setFichierB64] = useState<string | null>(null)
  const [fichierExt, setFichierExt] = useState<GeneratedDocumentFormat | null>(
    null,
  )
  const [fichierMime, setFichierMime] = useState<string | null>(null)
  const [pdfUrl, setPdfUrl] = useState<string | null>(null)
  const [instruction, setInstruction] = useState('')
  const [avertissements, setAvertissements] = useState<string[]>([])
  const mountedRef = useRef(true)
  const pdfUrlRef = useRef<string | null>(null)
  const setPdfFromB64 = useCallback((value: string | null | undefined) => {
    if (pdfUrlRef.current) {
      URL.revokeObjectURL(pdfUrlRef.current)
      pdfUrlRef.current = null
    }
    if (!value) {
      setPdfUrl(null)
      return
    }
    const nextUrl = pdfB64ToObjectUrl(value)
    pdfUrlRef.current = nextUrl
    setPdfUrl(nextUrl)
  }, [])
  useEffect(() => {
    return () => {
      mountedRef.current = false
      if (pdfUrlRef.current) {
        URL.revokeObjectURL(pdfUrlRef.current)
        pdfUrlRef.current = null
      }
    }
  }, [])
  const waitForTask = useCallback(
    async (taskId: string): Promise<ScanTaskPayload> => {
      while (mountedRef.current) {
        const status = await getScanTaskStatus(taskId)
        const state = status.state.toUpperCase()
        if (state === 'SUCCESS') {
          const payload = getTaskPayload(status)
          if (!payload) {
            throw new Error(
              'Tâche termine sans résultat exploitable.',
            )
          }
          if (payload.ok === false) {
            throw new Error(
              payload.erreur ||
                payload.avertissement ||
                'Le traitement n’a pas abouti.',
            )
          }
          return payload
        }
        if (state === 'FAILURE') {
          throw new Error(status.error || 'Le traitement  a échoué.')
        }
        await wait(TASK_POLL_INTERVAL)
      }
      throw new Error('La fenêtre a été fermée avant la fin du traitement.')
    },
    [],
  )
  const hydrateReview = useCallback(
    (payload: ScanTaskPayload, fallbackName?: string) => {
      const metadata = payload.metadonnees_proposees || {}
      setResult(payload)
      setName(metadata.name || fallbackName || '')
      setType((metadata.type as DocType) || defaultType || 'document')
      setCategory(metadata.category || '')
      setTags(Array.isArray(metadata.tags) ? metadata.tags.join(', ') : '')
      setEmployee(metadata.employee || '')
      setStructureText(
        payload.structure_markdown ||
          metadata.meta_data?.structure_markdown ||
          '',
      )
      setSimpleText(
        payload.texte_integral || metadata.meta_data?.texte_integral || '',
      )
      setFichierB64(payload.fichier_genere_b64 || null)
      setFichierExt(
        payload.fichier_genere_ext || payload.format_recommande || null,
      )
      setFichierMime(payload.fichier_genere_mime || null)
      setAvertissements(
        payload.avertissements ||
          (payload.avertissement ? [payload.avertissement] : []),
      )
      setMode(
        payload.mode || (payload.structure_markdown ? 'structure' : 'simple'),
      )
      setPdfFromB64(payload.pdf_apercu_b64)
      setStep('review')
    },
    [defaultType, setPdfFromB64],
  )
  const handleFile = useCallback(
    async (file: File) => {
      setScanning(true)
      setError(null)
      try {
        const submission = await scanDocument(file)
        const payload = await waitForTask(submission.task_id)
        if (!mountedRef.current) return
        hydrateReview(payload, file.name)
      } catch (caughtError) {
        if (!mountedRef.current) return
        setError(
          caughtError instanceof Error
            ? caughtError.message
            : 'Erreur lors du scan du document.',
        )
      } finally {
        if (mountedRef.current) setScanning(false)
      }
    },
    [hydrateReview, waitForTask],
  )
  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (acceptedFiles[0]) {
        void handleFile(acceptedFiles[0])
      }
    },
    [handleFile],
  )
  const { getInputProps, getRootProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    disabled: scanning,
  })
  const currentContent = mode === 'structure' ? structureText : simpleText
  const handleApply = async () => {
    if (!instruction.trim()) return
    setApplying(true)
    setError(null)
    try {
      const submission = await editScannedDocumentWithAi({
        mode,
        contenu_actuel: currentContent,
        instruction: instruction.trim(),
        titre: name || 'Document',
        format_recommande: fichierExt || 'docx',
      })
      const payload = await waitForTask(submission.task_id)
      if (!mountedRef.current) return
      if (
        payload.mode === 'structure' &&
        typeof payload.structure_markdown === 'string'
      ) {
        setStructureText(payload.structure_markdown)
      }
      if (
        payload.mode === 'simple' &&
        typeof payload.texte_integral === 'string'
      ) {
        setSimpleText(payload.texte_integral)
      }
      if (payload.fichier_genere_b64) {
        setFichierB64(payload.fichier_genere_b64)
      }
      if (payload.fichier_genere_ext) {
        setFichierExt(payload.fichier_genere_ext)
      }
      if (payload.fichier_genere_mime) {
        setFichierMime(payload.fichier_genere_mime)
      }
      if (typeof payload.pdf_apercu_b64 === 'string') {
        setPdfFromB64(payload.pdf_apercu_b64)
      }
      if (payload.avertissement) {
        setAvertissements((current) => [
          ...current,
          payload.avertissement as string,
        ])
      }
      if (payload.avertissements?.length) {
        setAvertissements((current) => [...current, ...payload.avertissements!])
      }
      setInstruction('')
    } catch (caughtError) {
      if (!mountedRef.current) return
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Erreur lors de l’édition IA.',
      )
    } finally {
      if (mountedRef.current) setApplying(false)
    }
  }
  const handleConfirm = async () => {
    if (!result || !name.trim()) return
    setConfirming(true)
    setError(null)
    try {
      const base = result.metadonnees_proposees || {}
      const metadonnees: Record<string, unknown> = {
        ...base,
        name: name.trim(),
        type,
        category: category.trim(),
        tags: tags
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean),
        employee: employee.trim() || null,
        meta_data: {
          ...(base.meta_data || {}),
          texte_integral: simpleText || base.meta_data?.texte_integral || null,
          structure_markdown:
            structureText || base.meta_data?.structure_markdown || null,
          format_recommande:
            fichierExt || base.meta_data?.format_recommande || null,
        },
      }
      const confirmation = await confirmScannedDocument({
        metadonnees,
        fichier_genere_b64: fichierB64,
        fichier_genere_ext: fichierExt,
        fichier_genere_mime: fichierMime,
        texte_integral: simpleText || null,
        structure_markdown: structureText || null,
      })
      if (!confirmation.ok) {
        setError('La validation a échoué.')
        return
      }
      onConfirmed()
      onClose()
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Erreur lors de la validation.',
      )
    } finally {
      if (mountedRef.current) setConfirming(false)
    }
  }
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div
        className="absolute inset-0 bg-ink-900/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative flex max-h-[92vh] w-full max-w-5xl flex-col rounded-xl bg-white shadow-raise-lg animate-slide-up">
        <div className="flex items-center justify-between gap-3 border-b border-ink-200 px-6 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white shadow-flat"
              style={{
                background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
              }}
            >
              <ScanLine className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-xl leading-tight text-ink-900">
                Scanner un document
              </h2>
              <p className="truncate text-xs text-ink-500">
                {step === 'upload'
                  ? 'OCR, analyse et génération pilotés '
                  : 'Aperçu, édition assistée puis validation'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ink-500 hover:bg-ink-100 hover:text-ink-900"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {error && (
            <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}

          {step === 'upload' ? (
            <div
              {...getRootProps()}
              className={cn(
                'cursor-pointer rounded-xl border-2 border-dashed p-12 text-center transition-all',
                isDragActive
                  ? 'border-accent-400 bg-accent-50'
                  : 'border-ink-200 bg-white hover:border-ink-300',
                scanning && 'pointer-events-none opacity-60',
              )}
            >
              <input {...getInputProps()} />
              {scanning ? (
                <Loader2 className="mx-auto mb-3 h-10 w-10 animate-spin text-accent-600" />
              ) : (
                <ScanLine
                  className={cn(
                    'mx-auto mb-3 h-10 w-10',
                    isDragActive ? 'text-accent-600' : 'text-ink-400',
                  )}
                />
              )}
              <p className="text-sm font-medium text-ink-700">
                {scanning
                  ? 'Traitement en cours…'
                  : isDragActive
                    ? 'Déposez le document à scanner'
                    : 'Glissez-déposez un document à scanner ou cliquez'}
              </p>
              <p className="mt-1 text-xs text-ink-400">
                Le fichier est traité et analysé exclusivement .
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="space-y-2">
                <Label>Aperçu (PDF)</Label>
                {pdfUrl ? (
                  <iframe
                    src={pdfUrl}
                    title="Aperçu PDF"
                    className="block h-[60vh] w-full rounded-md border border-ink-200 bg-white"
                  />
                ) : (
                  <div className="flex h-[60vh] flex-col items-center justify-center gap-2 rounded-md border border-ink-200 bg-ink-50 text-sm text-ink-500">
                    <FileText className="h-8 w-8 text-ink-300" />
                    <span>Aucun aperçu disponible</span>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div className="flex w-max items-center gap-1 rounded-md border border-ink-200 bg-white p-1">
                  <button
                    type="button"
                    onClick={() => setMode('structure')}
                    className={cn(
                      'inline-flex h-8 items-center gap-1.5 rounded px-3 text-sm font-medium transition-colors',
                      mode === 'structure'
                        ? 'bg-accent-100 text-accent-700'
                        : 'text-ink-500 hover:bg-ink-50',
                    )}
                  >
                    <FileCode2 className="h-4 w-4" />
                    Structure
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('simple')}
                    className={cn(
                      'inline-flex h-8 items-center gap-1.5 rounded px-3 text-sm font-medium transition-colors',
                      mode === 'simple'
                        ? 'bg-accent-100 text-accent-700'
                        : 'text-ink-500 hover:bg-ink-50',
                    )}
                  >
                    <Type className="h-4 w-4" />
                    Simple
                  </button>
                </div>

                <Field
                  label={
                    mode === 'structure'
                      ? 'Source (Markdown du fichier)'
                      : 'Texte brut'
                  }
                >
                  <textarea
                    value={mode === 'structure' ? structureText : simpleText}
                    onChange={(event) => {
                      if (mode === 'structure') {
                        setStructureText(event.target.value)
                      } else {
                        setSimpleText(event.target.value)
                      }
                    }}
                    spellCheck={false}
                    className={cn(
                      'h-[28vh] w-full rounded-md border border-ink-200 bg-white p-3 text-sm text-ink-800 focus:outline-none focus:ring-2 focus:ring-accent-300',
                      mode === 'structure' && 'font-mono',
                    )}
                  />
                </Field>

                <Field
                  label="Instruction IA"
                  hint="Ex. : « résume », « ajoute une clause », « corrige les fautes »"
                >
                  <div className="flex items-center gap-2">
                    <Input
                      value={instruction}
                      onChange={(event) => setInstruction(event.target.value)}
                      placeholder="Décrivez la modification à appliquer…"
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault()
                          void handleApply()
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="accent"
                      onClick={() => void handleApply()}
                      disabled={applying || !instruction.trim()}
                    >
                      {applying ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Sparkles className="h-4 w-4" />
                      )}
                      Appliquer
                    </Button>
                  </div>
                </Field>

                {avertissements.length > 0 && (
                  <ul className="list-disc space-y-0.5 pl-4 text-[11px] text-ink-500">
                    {avertissements.map((avertissement, index) => (
                      <li key={`${avertissement}-${index}`}>{avertissement}</li>
                    ))}
                  </ul>
                )}

                <div className="space-y-4 border-t border-ink-100 pt-2">
                  <Field label="Nom du document" required>
                    <Input
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      required
                    />
                  </Field>

                  <div className="grid grid-cols-2 gap-4">
                    <Field label="Type" required>
                      <Select
                        value={type}
                        onChange={(event) =>
                          setType(event.target.value as DocType)
                        }
                      >
                        {CREATABLE_TYPES.map((item) => (
                          <option key={item} value={item}>
                            {TYPE_META[item].label}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Catégorie">
                      <Input
                        value={category}
                        onChange={(event) => setCategory(event.target.value)}
                      />
                    </Field>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <Field label="Employé concerné">
                      <Input
                        value={employee}
                        onChange={(event) => setEmployee(event.target.value)}
                      />
                    </Field>
                    <Field label="Tags" hint="Séparés par des virgules">
                      <Input
                        value={tags}
                        onChange={(event) => setTags(event.target.value)}
                      />
                    </Field>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 border-t border-ink-200 px-6 py-4">
          {step === 'review' ? (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setStep('upload')
                  setResult(null)
                  setPdfFromB64(null)
                }}
                disabled={confirming || applying}
              >
                Recommencer
              </Button>
              <Button
                type="button"
                variant="accent"
                onClick={() => void handleConfirm()}
                disabled={confirming || applying || !name.trim()}
              >
                {confirming ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
                Valider et créer
              </Button>
            </>
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={scanning}
            >
              Fermer
            </Button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
