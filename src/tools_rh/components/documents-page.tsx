import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useDropzone } from 'react-dropzone'
import {
  Download,
  Edit,
  Eye,
  FolderOpen,
  Grid,
  LayoutDashboard,
  List,
  Loader2,
  Mail,
  Plus,
  RefreshCw,
  ScanLine,
  Search,
  Send,
  SortAsc,
  SortDesc,
  Trash2,
  Upload,
} from 'lucide-react'

import {
  createDocument,
  deleteDocument,
  downloadDocument,
  listDocuments,
  replaceDocumentContent,
  triggerBlobDownload,
  updateDocumentMetadata,
  uploadDocument,
  type DocumentStatus,
  type DocumentSummary,
  type DocumentType,
} from '@/lib/manage_docs'
import { rhEmailsSendToAll } from '@/lib/api_routes/email_api'
import { Button } from '@/tools_rh/components/ui/custom-button'
import { Input, Select } from '@/tools_rh/components/ui/form-elements'
import { EmptyState, Panel } from '@/tools_rh/components/ui/panel'
import { cn } from '@/tools_rh/lib/utils'

import {
  ALL_TYPES,
  type DocType,
  fileKey,
  formatDate,
  formatSize,
  getDocumentStatusMeta,
  getDocumentTypeMeta,
} from '../documents/constants'
import { DocumentModal } from '../documents/DocumentModal'
import { DocumentThumb } from '../documents/DocumentThumb'
import { EmailAllModal } from '../documents/EmailAllModal'
import { ScanDocumentModal } from '../documents/ScanDocumentModal'
import { SendDocumentModal } from '../documents/SendDocumentModal'
import { tt } from '@/i18n/translate';

interface DocumentsPageProps {
  filterType?: DocType
  title?: string
  subtitle?: string
}

interface ModalState {
  mode: 'create' | 'edit' | 'view'
  doc?: DocumentSummary
}

interface DocumentFormData {
  name: string
  type: DocumentType
  category: string
  employee: string
  tags: string[]
  content: string
  status: DocumentStatus
}

export default function DocumentsPage({
  filterType,
  title,
  subtitle,
}: DocumentsPageProps) {
  const [searchParams] = useSearchParams()

  const [documents, setDocuments] = useState<DocumentSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [typeFilter, setTypeFilter] = useState<DocType | 'all'>(
    filterType || 'all',
  )
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sortBy, setSortBy] = useState<'date' | 'name' | 'size'>('date')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  const [modal, setModal] = useState<ModalState | null>(
    searchParams.get('new') === 'true'
      ? { mode: 'create' }
      : null,
  )

  const [emailModal, setEmailModal] = useState(false)
  const [sendDocModal, setSendDocModal] = useState<DocumentSummary | null>(
    null,
  )
  const [scanModal, setScanModal] = useState(false)

  const [uploading, setUploading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const uploadingKeysRef = useRef<Set<string>>(new Set())
  const isUploadingRef = useRef(false)

  const refresh = useCallback(async () => {
    setLoading(true)
    setLoadError(null)

    try {
      const summaries = await listDocuments()
      setDocuments(Array.isArray(summaries) ? summaries : [])
    } catch (caughtError) {
      setLoadError(
        caughtError instanceof Error
          ? caughtError.message
          : tt("Impossible de charger les documents."),
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => {
    if (filterType) {
      setTypeFilter(filterType)
    }
  }, [filterType])

  const effectiveType = filterType || typeFilter

  const filteredDocs = useMemo(() => {
    let result = [...documents]

    if (effectiveType !== 'all') {
      result = result.filter(
        (document) => document.type === effectiveType,
      )
    }

    if (search.trim()) {
      const query = search.trim().toLowerCase()

      result = result.filter((document) => {
        return (
          document.name.toLowerCase().includes(query) ||
          document.category.toLowerCase().includes(query) ||
          document.tags.some((tag) => tag.toLowerCase().includes(query))
        )
      })
    }

    if (statusFilter !== 'all') {
      result = result.filter(
        (document) => document.status === statusFilter,
      )
    }

    result.sort((first, second) => {
      let comparison = 0

      if (sortBy === 'date') {
        comparison =
          new Date(first.date_modified ?? 0).getTime() -
          new Date(second.date_modified ?? 0).getTime()
      } else if (sortBy === 'name') {
        comparison = first.name.localeCompare(second.name)
      } else {
        comparison = first.size - second.size
      }

      return sortDir === 'asc' ? comparison : -comparison
    })

    return result
  }, [
    documents,
    effectiveType,
    search,
    sortBy,
    sortDir,
    statusFilter,
  ])

  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: documents.length,
    }

    for (const type of ALL_TYPES) {
      counts[type] = documents.filter(
        (document) => document.type === type,
      ).length
    }

    return counts
  }, [documents])

  const openDocumentModal = useCallback(
    (documentId: string, mode: 'view' | 'edit') => {
      setActionError(null)

      const document = documents.find(
        (item) => item.id === documentId,
      )

      if (!document) {
        setActionError(tt("Document introuvable dans la liste actuelle."))
        return
      }

      setModal({
        mode,
        doc: document,
      })
    },
    [documents],
  )

  const handleModalSubmit = useCallback(
    async (
      data: DocumentFormData,
      newFile: File | null,
      replaceFile: File | null,
    ) => {
      if (!modal) {
        return
      }

      setActionError(null)

      try {
        if (modal.mode === 'create') {
          if (newFile) {
            const key = fileKey(newFile)

            if (uploadingKeysRef.current.has(key)) {
              return
            }

            uploadingKeysRef.current.add(key)

            try {
              const uploaded = await uploadDocument(newFile)

              await updateDocumentMetadata(uploaded.id, {
                name: data.name || newFile.name,
                type: data.type,
                category: data.category,
                employee: data.employee || null,
                tags: data.tags,
                content: data.content,
                status: data.status,
              })
            } finally {
              uploadingKeysRef.current.delete(key)
            }
          } else {
            await createDocument({
              name: data.name,
              type: data.type,
              category: data.category,
              employee: data.employee || null,
              tags: data.tags,
              content: data.content,
              status: data.status,
              size: 0,
            })
          }
        }

        if (modal.mode === 'edit' && modal.doc) {
          await updateDocumentMetadata(modal.doc.id, {
            name: data.name,
            type: data.type,
            category: data.category,
            employee: data.employee || null,
            tags: data.tags,
            status: data.status,
          })

          if (replaceFile) {
            const key = fileKey(replaceFile)

            if (!uploadingKeysRef.current.has(key)) {
              uploadingKeysRef.current.add(key)

              try {
                await replaceDocumentContent(modal.doc.id, replaceFile)
              } finally {
                uploadingKeysRef.current.delete(key)
              }
            }
          }
        }

        await refresh()
        setModal(null)
      } catch (caughtError) {
        setActionError(
          caughtError instanceof Error
            ? caughtError.message
            : tt("Une erreur est survenue. L’opération n’a pas été enregistrée."),
        )
      }
    },
    [modal, refresh],
  )

  const handleDelete = useCallback(
    async (id: string) => {
      if (!window.confirm(tt("Supprimer ce document ?"))) {
        return
      }

      setActionError(null)

      try {
        await deleteDocument(id)
        await refresh()
      } catch (caughtError) {
        setActionError(
          caughtError instanceof Error
            ? caughtError.message
            : tt("Impossible de supprimer le document."),
        )
      }
    },
    [refresh],
  )

  const handleDownload = useCallback(async (id: string) => {
    setActionError(null)

    try {
      const file = await downloadDocument(id)
      triggerBlobDownload(file.blob, file.filename)
    } catch (caughtError) {
      setActionError(
        caughtError instanceof Error
          ? caughtError.message
          : tt("Impossible de télécharger le document."),
      )
    }
  }, [])

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (isUploadingRef.current) {
        return
      }

      isUploadingRef.current = true
      setUploading(true)
      setActionError(null)

      try {
        const seen = new Set<string>()

        const uniqueFiles = acceptedFiles.filter((file) => {
          const key = fileKey(file)

          if (seen.has(key) || uploadingKeysRef.current.has(key)) {
            return false
          }

          seen.add(key)
          return true
        })

        for (const file of uniqueFiles) {
          const key = fileKey(file)

          uploadingKeysRef.current.add(key)

          try {
            const targetType =
              filterType ||
              (typeFilter !== 'all' ? typeFilter : 'document')

            const uploaded = await uploadDocument(file)

            await updateDocumentMetadata(uploaded.id, {
              name: file.name,
              type: targetType,
              category: '',
              tags: [],
              status: 'draft',
            })
          } finally {
            uploadingKeysRef.current.delete(key)
          }
        }
      } catch (caughtError) {
        setActionError(
          caughtError instanceof Error
            ? caughtError.message
            : tt("Impossible d’importer les fichiers."),
        )
      } finally {
        await refresh()
        setUploading(false)
        isUploadingRef.current = false
      }
    },
    [filterType, refresh, typeFilter],
  )

  const { getInputProps, getRootProps, isDragActive } = useDropzone({
    onDrop,
    multiple: true,
    noClick: false,
    disabled: uploading,
  })

  const handleSendEmailToAll = useCallback(
    async (subject: string, body: string, files: File[]) => {
      setActionError(null)

      try {
        await rhEmailsSendToAll(subject, body, files)
      } catch (caughtError) {
        setActionError(
          caughtError instanceof Error
            ? caughtError.message
            : tt("Erreur lors de l’envoi."),
        )

        throw caughtError
      }
    },
    [],
  )

  const handleRefresh = useCallback(async () => {
    setRefreshing(true)

    try {
      await refresh()
    } finally {
      setRefreshing(false)
    }
  }, [refresh])

  const selectedUploadType =
    filterType ||
    (typeFilter !== 'all' ? typeFilter : 'document')

  const selectedUploadTypeMeta = getDocumentTypeMeta(
    selectedUploadType,
  )

  const pageTitle =
    title ||
    (filterType
      ? `${getDocumentTypeMeta(filterType).label}s`
      : 'Tous les documents')

  const pageSubtitle =
    subtitle ||
    `${filteredDocs.length} document${
      filteredDocs.length > 1 ? 's' : ''
    }`

  return (
    <div className="tools-rh-scope">
      <div className="space-y-6 pb-12">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <Link
              to="/app/outils"
              relative="path"
              title={tt("Retour au tableau de bord")}
              className="mt-1 flex h-10 w-10 items-center justify-center rounded-lg border border-ink-200 bg-white text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-900"
            >
              <LayoutDashboard className="h-4 w-4" />
            </Link>

            <div>
              <h1 className="font-serif text-3xl text-ink-900">
                {pageTitle}
              </h1>

              <p className="mt-1 text-sm text-ink-500">
                {loading ? tt("Chargement…") : pageSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => void handleRefresh()}
              disabled={refreshing}
            >
              <RefreshCw
                className={cn(
                  'h-4 w-4',
                  refreshing && 'animate-spin',
                )}
              />{tt("Rafraîchir")}</Button>

            <Button
              variant="outline"
              onClick={() => setEmailModal(true)}
            >
              <Mail className="h-4 w-4" />{tt("Email à tous")}</Button>

            <Button
              variant="outline"
              onClick={() => setScanModal(true)}
            >
              <ScanLine className="h-4 w-4" />{tt("Scanner")}</Button>

            <Button
              variant="accent"
              onClick={() => setModal({ mode: 'create' })}
            >
              <Plus className="h-4 w-4" />{tt("Nouveau document")}</Button>
          </div>
        </div>

        {actionError && (
          <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {actionError}
          </div>
        )}

        {loadError && (
          <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {loadError}
          </div>
        )}

        {!filterType && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTypeFilter('all')}
              className={cn(
                'inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm font-medium transition-colors',
                typeFilter === 'all'
                  ? 'border-ink-900 bg-ink-900 text-white'
                  : 'border-ink-200 bg-white text-ink-700 hover:bg-ink-50',
              )}
            >
              <FolderOpen className="h-4 w-4" />{tt("Tous")}<span
                className={cn(
                  'rounded px-1.5 py-0.5 text-xs',
                  typeFilter === 'all'
                    ? 'bg-white/20 text-white'
                    : 'bg-ink-100 text-ink-600',
                )}
              >
                {typeCounts.all}
              </span>
            </button>

            {ALL_TYPES.map((item) => {
              const meta = getDocumentTypeMeta(item)
              const Icon = meta.icon
              const active = typeFilter === item

              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setTypeFilter(item)}
                  className={cn(
                    'inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm font-medium transition-colors',
                    active
                      ? 'border-transparent text-white'
                      : 'border-ink-200 bg-white text-ink-700 hover:bg-ink-50',
                  )}
                  style={
                    active
                      ? {
                          background: meta.gradient,
                        }
                      : undefined
                  }
                >
                  <Icon className="h-4 w-4" />
                  {meta.label}

                  <span
                    className={cn(
                      'rounded px-1.5 py-0.5 text-xs',
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-ink-100 text-ink-600',
                    )}
                  >
                    {typeCounts[item] || 0}
                  </span>
                </button>
              )
            })}
          </div>
        )}

        <div
          {...getRootProps()}
          className={cn(
            'cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition-all',
            isDragActive
              ? 'border-accent-400 bg-accent-50'
              : 'border-ink-200 bg-white hover:border-ink-300',
            uploading && 'pointer-events-none opacity-60',
          )}
        >
          <input {...getInputProps()} />

          {uploading ? (
            <Loader2 className="mx-auto mb-3 h-8 w-8 animate-spin text-accent-600" />
          ) : (
            <Upload
              className={cn(
                'mx-auto mb-3 h-8 w-8',
                isDragActive
                  ? 'text-accent-600'
                  : 'text-ink-400',
              )}
            />
          )}

          <p className="text-sm text-ink-600">
            {uploading
              ? tt("Envoi en cours…")
              : isDragActive
                ? tt("Déposez les fichiers ici…")
                : tt("Glissez-déposez vos fichiers ici ou cliquez pour sélectionner")}
          </p>

          <p className="mt-1 text-xs text-ink-400">{tt("PDF, images, Word, Excel, CSV, TXT — type sélectionné :")}{" "}<span className="font-medium">
              {selectedUploadTypeMeta.label}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[200px] max-w-md flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />

            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={tt("Rechercher par nom, catégorie ou tags…")}
              className="ps-9"
            />
          </div>

          <Select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="w-40"
          >
            <option value="all">{tt("Tous les statuts")}</option>
            <option value="draft">{tt("Brouillons")}</option>
            <option value="validated">{tt("Validés")}</option>
            <option value="archived">{tt("Archivés")}</option>
          </Select>

          <Select
            value={sortBy}
            onChange={(event) => {
              setSortBy(
                event.target.value as 'date' | 'name' | 'size',
              )
            }}
            className="w-36"
          >
            <option value="date">{tt("Date")}</option>
            <option value="name">{tt("Nom")}</option>
            <option value="size">{tt("Taille")}</option>
          </Select>

          <button
            type="button"
            onClick={() => {
              setSortDir((direction) =>
                direction === 'asc' ? 'desc' : 'asc',
              )
            }}
            className="flex h-10 w-10 items-center justify-center rounded-md border border-ink-200 bg-white transition-colors hover:bg-ink-50"
            title={sortDir === 'asc' ? tt("Croissant") : tt("Décroissant")}
          >
            {sortDir === 'asc' ? (
              <SortAsc className="h-4 w-4" />
            ) : (
              <SortDesc className="h-4 w-4" />
            )}
          </button>

          <div className="flex overflow-hidden rounded-md border border-ink-200 bg-white">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={cn(
                'flex h-10 w-10 items-center justify-center transition-colors',
                viewMode === 'list'
                  ? 'bg-accent-100 text-accent-700'
                  : 'text-ink-500 hover:bg-ink-50',
              )}
              aria-label={tt("Vue liste")}
            >
              <List className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={cn(
                'flex h-10 w-10 items-center justify-center transition-colors',
                viewMode === 'grid'
                  ? 'bg-accent-100 text-accent-700'
                  : 'text-ink-500 hover:bg-ink-50',
              )}
              aria-label={tt("Vue grille")}
            >
              <Grid className="h-4 w-4" />
            </button>
          </div>
        </div>

        {loading ? (
          <Panel>
            <div className="flex items-center justify-center py-16 text-ink-500">
              <Loader2 className="me-2 h-5 w-5 animate-spin" />{tt("Chargement des documents…")}</div>
          </Panel>
        ) : filteredDocs.length === 0 ? (
          <Panel>
            <EmptyState
              icon={FolderOpen}
              title={tt("Aucun document")}
              description={tt("Ajoutez votre premier document ou importez des fichiers.")}
              action={
                <Button
                  variant="accent"
                  onClick={() => setModal({ mode: 'create' })}
                >
                  <Plus className="h-4 w-4" />{tt("Ajouter un document")}</Button>
              }
            />
          </Panel>
        ) : viewMode === 'list' ? (
          <Panel className="overflow-hidden p-0">
            <table className="table-base">
              <thead>
                <tr>
                  <th>{tt("Document")}</th>
                  <th>{tt("Catégorie")}</th>
                  <th>{tt("Modifié")}</th>
                  <th>{tt("Taille")}</th>
                  <th>{tt("Statut")}</th>
                  <th className="w-48" />
                </tr>
              </thead>

              <tbody>
                {filteredDocs.map((doc) => {
                  const meta = getDocumentTypeMeta(doc.type)
                  const status = getDocumentStatusMeta(doc.status)
                  const Icon = meta.icon

                  return (
                    <tr key={doc.id} className="group">
                      <td>
                        <div className="flex items-center gap-3">
                          <div
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white shadow-flat"
                            style={{
                              background: meta.gradient,
                            }}
                          >
                            <Icon className="h-4 w-4" />
                          </div>

                          <div className="min-w-0">
                            <p className="truncate font-medium text-ink-900">
                              {doc.name}
                            </p>

                            <p className="text-xs text-ink-500">
                              {meta.label}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="text-ink-600">
                        {doc.category || '—'}
                      </td>

                      <td className="tabular-nums text-ink-600">
                        {formatDate(doc.date_modified)}
                      </td>

                      <td className="tabular-nums text-ink-600">
                        {formatSize(doc.size)}
                      </td>

                      <td>
                        <span className={status.class}>
                          {status.label}
                        </span>
                      </td>

                      <td>
                        <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                          <ActionButton
                            label={tt("Envoyer par email")}
                            onClick={() => setSendDocModal(doc)}
                            tone="accent"
                          >
                            <Send className="h-4 w-4" />
                          </ActionButton>

                          <ActionButton
                            label={tt("Télécharger")}
                            onClick={() => void handleDownload(doc.id)}
                          >
                            <Download className="h-4 w-4" />
                          </ActionButton>

                          <ActionButton
                            label={tt("Voir")}
                            onClick={() =>
                              openDocumentModal(doc.id, 'view')
                            }
                          >
                            <Eye className="h-4 w-4" />
                          </ActionButton>

                          <ActionButton
                            label={tt("Modifier")}
                            onClick={() =>
                              openDocumentModal(doc.id, 'edit')
                            }
                          >
                            <Edit className="h-4 w-4" />
                          </ActionButton>

                          <ActionButton
                            label={tt("Supprimer")}
                            onClick={() => void handleDelete(doc.id)}
                            tone="danger"
                          >
                            <Trash2 className="h-4 w-4" />
                          </ActionButton>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </Panel>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredDocs.map((doc) => {
              const meta = getDocumentTypeMeta(doc.type)
              const status = getDocumentStatusMeta(doc.status)

              return (
                <div
                  key={doc.id}
                  className="panel panel-hover group flex flex-col overflow-hidden animate-slide-up"
                >
                  <button
                    type="button"
                    onClick={() => openDocumentModal(doc.id, 'view')}
                    title={tt("Ouvrir le document")}
                    className="relative block w-full text-start"
                  >
                    <DocumentThumb doc={doc} />

                    <div className="absolute inset-0 flex items-center justify-center bg-ink-900/0 opacity-0 transition-all group-hover:bg-ink-900/25 group-hover:opacity-100">
                      <span className="inline-flex h-9 items-center gap-1.5 rounded-md bg-white px-3 text-[12px] font-semibold text-ink-900 shadow-lift">
                        <Eye size={15} />{tt("Ouvrir")}</span>
                    </div>

                    <div className="absolute end-2 top-2">
                      <span className={status.class}>
                        {status.label}
                      </span>
                    </div>
                  </button>

                  <div className="flex flex-1 flex-col gap-3 p-4">
                    <div className="min-w-0">
                      <h3 className="mb-1 truncate font-semibold text-ink-900">
                        {doc.name}
                      </h3>

                      <p className="text-xs text-ink-500">
                        {meta.label} · {formatSize(doc.size)}
                      </p>
                    </div>

                    {doc.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {doc.tags.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="rounded bg-ink-100 px-1.5 py-0.5 text-[10px] font-medium text-ink-600"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="mt-auto flex items-center justify-between border-t border-ink-100 pt-3">
                      <span className="text-xs text-ink-500">
                        {formatDate(doc.date_modified)}
                      </span>

                      <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                        <ActionButton
                          size="small"
                          label={tt("Envoyer par email")}
                          onClick={() => setSendDocModal(doc)}
                          tone="accent"
                        >
                          <Send className="h-3.5 w-3.5" />
                        </ActionButton>

                        <ActionButton
                          size="small"
                          label={tt("Télécharger")}
                          onClick={() => void handleDownload(doc.id)}
                        >
                          <Download className="h-3.5 w-3.5" />
                        </ActionButton>

                        <ActionButton
                          size="small"
                          label={tt("Voir")}
                          onClick={() =>
                            openDocumentModal(doc.id, 'view')
                          }
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </ActionButton>

                        <ActionButton
                          size="small"
                          label={tt("Modifier")}
                          onClick={() =>
                            openDocumentModal(doc.id, 'edit')
                          }
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </ActionButton>

                        <ActionButton
                          size="small"
                          label={tt("Supprimer")}
                          onClick={() => void handleDelete(doc.id)}
                          tone="danger"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </ActionButton>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {modal && (
          <DocumentModal
            document={modal.doc}
            mode={modal.mode}
            defaultType={
              filterType ||
              (typeFilter !== 'all' ? typeFilter : 'document')
            }
            lockType={Boolean(filterType)}
            onClose={() => setModal(null)}
            onSubmit={handleModalSubmit}
            onDownload={handleDownload}
          />
        )}

        {emailModal && (
          <EmailAllModal
            onClose={() => setEmailModal(false)}
            onSend={handleSendEmailToAll}
          />
        )}

        {sendDocModal && (
          <SendDocumentModal
            doc={sendDocModal}
            onClose={() => setSendDocModal(null)}
          />
        )}

        {scanModal && (
          <ScanDocumentModal
            defaultType={
              filterType ||
              (typeFilter !== 'all' ? typeFilter : 'document')
            }
            onClose={() => setScanModal(false)}
            onConfirmed={() => {
              void refresh()
            }}
          />
        )}
      </div>
    </div>
  )
}

interface ActionButtonProps {
  children: React.ReactNode
  label: string
  onClick: () => void
  size?: 'normal' | 'small'
  tone?: 'neutral' | 'accent' | 'danger'
}

function ActionButton({
  children,
  label,
  onClick,
  size = 'normal',
  tone = 'neutral',
}: ActionButtonProps) {
  const sizeClass =
    size === 'small'
      ? 'h-7 w-7 rounded'
      : 'h-8 w-8 rounded-md'

  const toneClass =
    tone === 'accent'
      ? 'text-ink-500 hover:text-accent-700 hover:bg-accent-50'
      : tone === 'danger'
        ? 'text-ink-500 hover:text-danger hover:bg-red-50'
        : 'text-ink-500 hover:text-ink-900 hover:bg-ink-100'

  return (
    <button
      type="button"
      onClick={onClick}
      className={`${sizeClass} flex items-center justify-center ${toneClass}`}
      title={label}
      aria-label={label}
    >
      {children}
    </button>
  )
}