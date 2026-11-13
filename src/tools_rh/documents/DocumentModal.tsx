import React, { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Check,
  Download,
  Loader2,
  Paperclip,
  X,
} from 'lucide-react'

import type {
  DocumentStatus,
  DocumentSummary,
  DocumentType,
} from '@/lib/manage_docs'
import { Button } from '@/tools_rh/components/ui/custom-button'
import {
  Field,
  Input,
  Select,
  Textarea,
} from '@/tools_rh/components/ui/form-elements'

import { DocumentPreview } from './DocumentPreview'
import {
  CREATABLE_TYPES,
  type DocType,
  formatSize,
  getDocumentStatusMeta,
  getDocumentTypeMeta,
} from './constants'
import { tt } from '@/i18n/translate';

interface DocumentModalProps {
  document?: DocumentSummary | null
  mode: 'create' | 'edit' | 'view'
  defaultType?: DocType
  lockType?: boolean
  onClose: () => void
  onSubmit: (
    data: {
      name: string
      type: DocumentType
      category: string
      employee: string
      tags: string[]
      content: string
      status: DocumentStatus
    },
    newFile: File | null,
    replaceFile: File | null,
  ) => Promise<void>
  onDownload?: (id: string) => void
}

export function DocumentModal({
  document,
  mode,
  defaultType,
  lockType,
  onClose,
  onSubmit,
  onDownload,
}: DocumentModalProps) {
  const initialType = document?.type ?? defaultType ?? 'document'
  const initialStatus = document?.status ?? 'draft'

  const [form, setForm] = useState({
    name: document?.name ?? '',
    type: initialType,
    category: document?.category ?? '',
    employee: document?.employee ?? '',
    tags: document?.tags?.join(', ') ?? '',
    content: '',
    status: initialStatus,
  })

  const [newFile, setNewFile] = useState<File | null>(null)
  const [replaceFile, setReplaceFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)

  const submittingRef = useRef(false)
  const isReadOnly = mode === 'view'

  /**
   * Préserve également un type déjà renvoyé  s'il ne fait pas
   * partie des types créables historiques.
   */
  const typeOptions = Array.from(
    new Set<DocumentType>(
      lockType
        ? [initialType]
        : [initialType, ...CREATABLE_TYPES],
    ),
  )

  /**
   * Le statut reçu du backend reste affichable, même s'il est différent des
   * trois statuts connus par l’interface.
   */
  const statusOptions = Array.from(
    new Set<DocumentStatus>([
      initialStatus,
      'draft',
      'validated',
      'archived',
    ]),
  )

  const updateForm = <Key extends keyof typeof form>(
    key: Key,
    value: (typeof form)[Key],
  ) => {
    setForm((current) => ({
      ...current,
      [key]: value,
    }))
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()

    if (submittingRef.current) {
      return
    }

    submittingRef.current = true
    setSaving(true)

    try {
      await onSubmit(
        {
          name: form.name.trim(),
          type: form.type,
          category: form.category.trim(),
          employee: form.employee.trim(),
          tags: form.tags
            .split(',')
            .map((tag) => tag.trim())
            .filter(Boolean),
          content: form.content,
          status: form.status,
        },
        newFile,
        replaceFile,
      )
    } finally {
      submittingRef.current = false
      setSaving(false)
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div
        className="absolute inset-0 bg-ink-900/50 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-xl bg-white shadow-raise-lg animate-slide-up">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-ink-200 bg-white px-6 py-4">
          <h2 className="font-serif text-xl text-ink-900">
            {mode === 'create'
              ? tt("Nouveau document")
              : mode === 'edit'
                ? tt("Modifier le document")
                : tt("Détails du document")}
          </h2>

          <div className="flex items-center gap-2">
            {document && onDownload && (
              <Button
                type="button"
                variant="outline"
                onClick={() => onDownload(document.id)}
              >
                <Download className="h-4 w-4" />{tt("Télécharger")}</Button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-md text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-900"
              aria-label={tt("Fermer")}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {document && (
            <section className="space-y-2">
              <p className="text-sm font-semibold text-ink-900">{tt("Document")}</p>

              <DocumentPreview docId={document.id} />
            </section>
          )}

          <Field label={tt("Nom du document")} required>
            <Input
              value={form.name}
              onChange={(event) => updateForm('name', event.target.value)}
              placeholder={tt("Ex. : Contrat de travail")}
              readOnly={isReadOnly}
              required
            />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label={tt("Type de document")} required>
              <Select
                value={form.type}
                onChange={(event) =>
                  updateForm('type', event.target.value)
                }
                disabled={isReadOnly || lockType}
              >
                {typeOptions.map((item) => {
                  const meta = getDocumentTypeMeta(item)

                  return (
                    <option key={item} value={item}>
                      {meta.label}
                    </option>
                  )
                })}
              </Select>
            </Field>

            <Field label={tt("Catégorie")}>
              <Input
                value={form.category}
                onChange={(event) =>
                  updateForm('category', event.target.value)
                }
                placeholder={tt("Ex. : Fournitures, Recrutement…")}
                readOnly={isReadOnly}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label={tt("Employé concerné")}>
              <Input
                value={form.employee}
                onChange={(event) =>
                  updateForm('employee', event.target.value)
                }
                placeholder={tt("Ex. : Martin Dupont")}
                readOnly={isReadOnly}
              />
            </Field>

            <Field label={tt("Statut")}>
              <Select
                value={form.status}
                onChange={(event) =>
                  updateForm('status', event.target.value)
                }
                disabled={isReadOnly}
              >
                {statusOptions.map((status) => {
                  const meta = getDocumentStatusMeta(status)

                  return (
                    <option key={status} value={status}>
                      {meta.label}
                    </option>
                  )
                })}
              </Select>
            </Field>
          </div>

          <Field label={tt("Tags")} hint={tt("Séparez les tags par des virgules")}>
            <Input
              value={form.tags}
              onChange={(event) => updateForm('tags', event.target.value)}
              placeholder={tt("Ex. : Q1, 2024, important")}
              readOnly={isReadOnly}
            />
          </Field>

          {!document && (
            <Field label={tt("Contenu / Notes")}>
              <Textarea
                value={form.content}
                onChange={(event) =>
                  updateForm('content', event.target.value)
                }
                placeholder={tt("Ajoutez des notes ou du contenu texte…")}
                readOnly={isReadOnly}
                className="min-h-[120px]"
              />
            </Field>
          )}

          {mode === 'create' && (
            <Field
              label={tt("Fichier (optionnel)")}
              hint={tt("Laissez vide pour créer un document de notes uniquement")}
            >
              <div className="flex items-center gap-3">
                <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border border-ink-200 bg-white px-3 text-sm text-ink-700 hover:bg-ink-50">
                  <Paperclip className="h-4 w-4" />{tt("Choisir un fichier")}<input
                    type="file"
                    className="hidden"
                    onChange={(event) =>
                      setNewFile(event.target.files?.[0] ?? null)
                    }
                  />
                </label>

                {newFile && (
                  <span className="flex items-center gap-2 truncate text-xs text-ink-600">
                    {newFile.name} · {formatSize(newFile.size)}

                    <button
                      type="button"
                      onClick={() => setNewFile(null)}
                      className="text-ink-400 hover:text-danger"
                      aria-label={tt("Retirer le fichier")}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                )}
              </div>
            </Field>
          )}

          {mode === 'edit' && document && (
            <Field
              label={tt("Remplacer le fichier (optionnel)")}
              hint={tt("Laissez vide pour conserver le fichier existant")}
            >
              <div className="flex items-center gap-3">
                <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border border-ink-200 bg-white px-3 text-sm text-ink-700 hover:bg-ink-50">
                  <Paperclip className="h-4 w-4" />{tt("Choisir un fichier")}<input
                    type="file"
                    className="hidden"
                    onChange={(event) =>
                      setReplaceFile(event.target.files?.[0] ?? null)
                    }
                  />
                </label>

                {replaceFile && (
                  <span className="flex items-center gap-2 truncate text-xs text-ink-600">
                    {replaceFile.name} · {formatSize(replaceFile.size)}

                    <button
                      type="button"
                      onClick={() => setReplaceFile(null)}
                      className="text-ink-400 hover:text-danger"
                      aria-label={tt("Retirer le fichier")}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                )}
              </div>
            </Field>
          )}

          <div className="flex justify-end gap-3 border-t border-ink-200 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={saving}
            >
              {isReadOnly ? tt("Fermer") : tt("Annuler")}
            </Button>

            {!isReadOnly && (
              <Button type="submit" variant="accent" disabled={saving}>
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4" />
                )}

                {mode === 'create' ? tt("Créer") : tt("Enregistrer")}
              </Button>
            )}
          </div>
        </form>
      </div>
    </div>,
    window.document.body,
  )
}