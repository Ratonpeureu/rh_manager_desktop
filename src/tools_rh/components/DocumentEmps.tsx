import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Download,
  Eye,
  FileText,
  FileSignature,
  ImageIcon,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react'

import { Button } from '@/components/ui/Button'

import {
  deleteEmployeeDocument,
  deleteEmployeePhoto,
  downloadEmployeeDocument,
  downloadEmployeePhoto,
  getEmployeeDocuments,
  getEmployeePhotos,
  replaceEmployeeDocument,
  type EmployeeFileMeta,
  uploadEmployeeDocument,
  uploadEmployeePhoto,
} from '@/lib/api_routes/emp_api'

import {
  documentDownloadDocx,
  documentDownloadPdf,
  documentsEmploye,
  documentView,
  type DocumentGenere,
} from '@/lib/document_temp_api'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

type EmployeeDocumentTab = 'overview' | 'documents' | 'photos' | 'rh'

type EmployeeDocumentsTabsProps = {
  employeeId: string
  employeeName?: string
  readOnly?: boolean
}

type PreviewState = {
  url: string
  filename: string
} | null

export default function EmployeeDocumentsTabs({
  employeeId,
  employeeName = 'Employé',
  readOnly = false,
}: EmployeeDocumentsTabsProps) {
  const [activeTab, setActiveTab] = useState<EmployeeDocumentTab>('overview')

  const [employeeDocuments, setEmployeeDocuments] = useState<
    EmployeeFileMeta[]
  >([])

  const [employeePhotos, setEmployeePhotos] = useState<EmployeeFileMeta[]>([])
  const [generatedDocuments, setGeneratedDocuments] = useState<
    DocumentGenere[]
  >([])

  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState<PreviewState>(null)

  const refreshData = useCallback(async () => {
    if (!employeeId) return

    setLoading(true)
    setError('')

    try {
      const [documents, photos, rhDocuments] = await Promise.all([
        getEmployeeDocuments(employeeId),
        getEmployeePhotos(employeeId),
        documentsEmploye(employeeId).catch(() => []),
      ])

      setEmployeeDocuments(Array.isArray(documents) ? documents : [])
      setEmployeePhotos(Array.isArray(photos) ? photos : [])
      setGeneratedDocuments(Array.isArray(rhDocuments) ? rhDocuments : [])

      const photoEntries = await Promise.all(
        (Array.isArray(photos) ? photos : []).map(async (photo) => {
          try {
            const file = await downloadEmployeePhoto(employeeId, photo.id)

            return [photo.id, URL.createObjectURL(file.blob)] as const
          } catch {
            return [photo.id, ''] as const
          }
        }),
      )

      setPhotoUrls((current) => {
        Object.values(current).forEach((url) => URL.revokeObjectURL(url))

        return Object.fromEntries(
          photoEntries.filter(([, url]) => Boolean(url)),
        )
      })
    } catch (requestError: any) {
      setError(
        requestError?.message ||
          tt("Impossible de charger les ressources de cet employé."),
      )
    } finally {
      setLoading(false)
    }
  }, [employeeId])

  useEffect(() => {
    void refreshData()
  }, [refreshData])

  useEffect(() => {
    return () => {
      Object.values(photoUrls).forEach((url) => URL.revokeObjectURL(url))
    }
  }, [photoUrls])

  useEffect(() => {
    return () => {
      if (preview?.url) {
        URL.revokeObjectURL(preview.url)
      }
    }
  }, [preview])

  const stats = useMemo(
    () => ({
      documents: employeeDocuments.length,
      photos: employeePhotos.length,
      rhDocuments: generatedDocuments.length,
      signed: generatedDocuments.filter(
        (document) => document.statut === 'signe',
      ).length,
    }),
    [employeeDocuments, employeePhotos, generatedDocuments],
  )

  const uploadDocuments = async (files: FileList | null) => {
    if (!files?.length || readOnly) return

    setUploading(true)
    setError('')

    try {
      for (const file of Array.from(files)) {
        await uploadEmployeeDocument(employeeId, file)
      }

      const documents = await getEmployeeDocuments(employeeId)
      setEmployeeDocuments(Array.isArray(documents) ? documents : [])
    } catch (requestError: any) {
      setError(
        requestError?.message || tt("Impossible d’ajouter le document."),
      )
    } finally {
      setUploading(false)
    }
  }

  const uploadPhotos = async (files: FileList | null) => {
    if (!files?.length || readOnly) return

    setUploading(true)
    setError('')

    try {
      for (const file of Array.from(files)) {
        await uploadEmployeePhoto(employeeId, file, {
          typePhoto: 'photo',
        })
      }

      await refreshData()
    } catch (requestError: any) {
      setError(requestError?.message || tt("Impossible d’ajouter la photo."))
    } finally {
      setUploading(false)
    }
  }

  const deleteDocument = async (documentId: string) => {
    if (readOnly) return

    const confirmed = window.confirm(
      tt("Supprimer définitivement ce document employé ?"),
    )

    if (!confirmed) return

    try {
      await deleteEmployeeDocument(employeeId, documentId)

      setEmployeeDocuments((documents) =>
        documents.filter((document) => document.id !== documentId),
      )
    } catch (requestError: any) {
      setError(requestError?.message || tt("Impossible de supprimer le document."))
    }
  }

  const deletePhoto = async (photoId: string) => {
    if (readOnly) return

    const confirmed = window.confirm(
      tt("Supprimer définitivement cette photo employé ?"),
    )

    if (!confirmed) return

    try {
      await deleteEmployeePhoto(employeeId, photoId)

      setEmployeePhotos((photos) =>
        photos.filter((photo) => photo.id !== photoId),
      )

      setPhotoUrls((urls) => {
        if (urls[photoId]) {
          URL.revokeObjectURL(urls[photoId])
        }

        const nextUrls = { ...urls }
        delete nextUrls[photoId]

        return nextUrls
      })
    } catch (requestError: any) {
      setError(requestError?.message || tt("Impossible de supprimer la photo."))
    }
  }

  const downloadEmployeeFile = async (document: EmployeeFileMeta) => {
    try {
      const file = await downloadEmployeeDocument(employeeId, document.id)

      triggerBlobDownload(
        file.blob,
        file.filename || document.filename || `document_${document.id}`,
      )
    } catch (requestError: any) {
      setError(requestError?.message || tt("Impossible de télécharger le document."))
    }
  }

  const replaceEmployeeFile = async (
    documentId: string,
    files: FileList | null,
  ) => {
    const file = files?.[0]

    if (!file || readOnly) return

    setUploading(true)
    setError('')

    try {
      await replaceEmployeeDocument(employeeId, documentId, file)

      const documents = await getEmployeeDocuments(employeeId)
      setEmployeeDocuments(Array.isArray(documents) ? documents : [])
    } catch (requestError: any) {
      setError(
        requestError?.message || tt("Impossible de remplacer le document."),
      )
    } finally {
      setUploading(false)
    }
  }

  const downloadGeneratedDocument = async (document: DocumentGenere) => {
    try {
      const file = document.has_pdf
        ? await documentDownloadPdf(document.id)
        : await documentDownloadDocx(document.id)

      triggerBlobDownload(
        file.blob,
        file.filename ||
          document.nom_document ||
          `document-rh-${document.id}`,
      )
    } catch (requestError: any) {
      setError(
        requestError?.message ||
          tt("Impossible de télécharger le document RH généré."),
      )
    }
  }

  const previewGeneratedDocument = async (document: DocumentGenere) => {
    try {
      if (preview?.url) {
        URL.revokeObjectURL(preview.url)
      }

      const file = await documentView(document.id)

      setPreview({
        url: URL.createObjectURL(file.blob),
        filename: file.filename || document.nom_document || 'Document RH',
      })
    } catch (requestError: any) {
      setError(
        requestError?.message || tt("Impossible de prévisualiser le document."),
      )
    }
  }

  const closePreview = () => {
    if (preview?.url) {
      URL.revokeObjectURL(preview.url)
    }

    setPreview(null)
  }

  const tabs: Array<{
    id: EmployeeDocumentTab
    label: string
    count: number
    icon: typeof FileText
  }> = [
    {
      id: 'overview',
      label: tt("Vue d’ensemble"),
      count: stats.documents + stats.photos + stats.rhDocuments,
      icon: FileText,
    },
    {
      id: 'documents',
      label: tt("Documents employés"),
      count: stats.documents,
      icon: FileText,
    },
    {
      id: 'photos',
      label: tt("Photos"),
      count: stats.photos,
      icon: ImageIcon,
    },
    {
      id: 'rh',
      label: tt("Documents RH"),
      count: stats.rhDocuments,
      icon: FileSignature,
    },
  ]

  return (
    <section className="space-y-5">
      <header className="panel overflow-hidden">
        <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="label-micro mb-2">{tt("Dossier employé")}</div>

            <h2 className="font-display text-2xl text-ink-900">{tt("Documents & médias · {{employeeName}}", { employeeName })}</h2>

            <p className="mt-1 text-sm text-ink-600">{tt("Consultez les pièces ajoutées à la fiche, les photos et les documents générés par les RH.")}</p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refreshData()}
            loading={loading}
          >
            <RefreshCw className="h-3.5 w-3.5" />{tt("Actualiser")}</Button>
        </div>

        <nav
          aria-label={tt("Catégories du dossier employé")}
          className="flex overflow-x-auto border-t border-ink-200 px-3 pt-3 gap-1"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={[
                  'shrink-0 inline-flex items-center gap-2 rounded-t-md px-3 py-2.5 text-sm font-semibold transition-colors',
                  isActive
                    ? 'bg-accent-50 text-ink-900 border border-b-0 border-accent-400'
                    : 'text-ink-500 hover:bg-ink-50 hover:text-ink-900',
                ].join(' ')}
              >
                <Icon className="h-4 w-4" />
                {tab.label}

                <span
                  className={[
                    'min-w-5 rounded-full px-1.5 py-0.5 text-center text-[10px] font-mono',
                    isActive
                      ? 'bg-accent-400 text-ink-900'
                      : 'bg-ink-100 text-ink-600',
                  ].join(' ')}
                >
                  {tab.count}
                </span>
              </button>
            )
          })}
        </nav>
      </header>

      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-md border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger"
        >
          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError('')}
            className="shrink-0"
            aria-label={tt("Fermer le message d’erreur")}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {loading ? (
        <div className="panel flex min-h-64 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-accent-600" />
        </div>
      ) : (
        <>
          {activeTab === 'overview' && (
            <OverviewTab
              stats={stats}
              employeeDocuments={employeeDocuments}
              employeePhotos={employeePhotos}
              generatedDocuments={generatedDocuments}
              onChangeTab={setActiveTab}
            />
          )}

          {activeTab === 'documents' && (
            <EmployeeDocumentsTab
              documents={employeeDocuments}
              uploading={uploading}
              readOnly={readOnly}
              onUpload={uploadDocuments}
              onDownload={downloadEmployeeFile}
              onReplace={replaceEmployeeFile}
              onDelete={deleteDocument}
            />
          )}

          {activeTab === 'photos' && (
            <EmployeePhotosTab
              photos={employeePhotos}
              photoUrls={photoUrls}
              uploading={uploading}
              readOnly={readOnly}
              onUpload={uploadPhotos}
              onDelete={deletePhoto}
            />
          )}

          {activeTab === 'rh' && (
            <GeneratedRhDocumentsTab
              documents={generatedDocuments}
              onPreview={previewGeneratedDocument}
              onDownload={downloadGeneratedDocument}
            />
          )}
        </>
      )}

      {preview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={tt("Aperçu de {{filename}}", { filename: preview.filename })}
        >
          <div className="flex h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-lg bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-ink-200 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink-900">
                  {preview.filename}
                </p>
                <p className="text-[11px] text-ink-500">{tt("Prévisualisation du document RH")}</p>
              </div>

              <button
                type="button"
                onClick={closePreview}
                className="rounded-md p-2 text-ink-500 hover:bg-ink-100 hover:text-ink-900"
                aria-label={tt("Fermer l’aperçu")}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <iframe
              title={preview.filename}
              src={preview.url}
              className="min-h-0 flex-1 bg-ink-100"
            />
          </div>
        </div>
      )}
    </section>
  )
}

function OverviewTab({
  stats,
  employeeDocuments,
  employeePhotos,
  generatedDocuments,
  onChangeTab,
}: {
  stats: {
    documents: number
    photos: number
    rhDocuments: number
    signed: number
  }
  employeeDocuments: EmployeeFileMeta[]
  employeePhotos: EmployeeFileMeta[]
  generatedDocuments: DocumentGenere[]
  onChangeTab: (tab: EmployeeDocumentTab) => void
}) {
  const recentItems = [
    ...employeeDocuments.map((document) => ({
      id: `employee-${document.id}`,
      name: document.filename || `Document ${document.id}`,
      type: 'Document employé',
      date: document.created_at,
      tab: 'documents' as EmployeeDocumentTab,
      icon: FileText,
    })),
    ...employeePhotos.map((photo) => ({
      id: `photo-${photo.id}`,
      name: photo.description || photo.filename || 'Photo employé',
      type: 'Photo',
      date: photo.created_at,
      tab: 'photos' as EmployeeDocumentTab,
      icon: ImageIcon,
    })),
    ...generatedDocuments.map((document) => ({
      id: `rh-${document.id}`,
      name: document.nom_document || 'Document RH généré',
      type: 'Document RH',
      date: document.date_generation,
      tab: 'rh' as EmployeeDocumentTab,
      icon: FileSignature,
    })),
  ]
    .sort(
      (first, second) =>
        new Date(second.date || 0).getTime() -
        new Date(first.date || 0).getTime(),
    )
    .slice(0, 6)

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label={tt("Documents ajoutés")}
          value={stats.documents}
          icon={FileText}
          onClick={() => onChangeTab('documents')}
        />

        <StatCard
          label={tt("Photos")}
          value={stats.photos}
          icon={ImageIcon}
          onClick={() => onChangeTab('photos')}
        />

        <StatCard
          label={tt("Documents RH")}
          value={stats.rhDocuments}
          icon={FileSignature}
          onClick={() => onChangeTab('rh')}
        />

        <StatCard
          label={tt("Documents signés")}
          value={stats.signed}
          icon={FileSignature}
          onClick={() => onChangeTab('rh')}
        />
      </div>

      <div className="panel p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="label-micro">{tt("Activité récente")}</div>
            <h3 className="font-display text-xl text-ink-900">{tt("Dernières ressources ajoutées")}</h3>
          </div>
        </div>

        {recentItems.length === 0 ? (
          <EmptyState
            icon={FolderIcon}
            title={tt("Aucune ressource enregistrée")}
            description={tt("Les documents, photos et fichiers RH apparaîtront ici.")}
          />
        ) : (
          <div className="divide-y divide-ink-150">
            {recentItems.map((item) => {
              const Icon = item.icon

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeTab(item.tab)}
                  className="flex w-full items-center gap-3 py-3 text-start transition-colors hover:bg-ink-50"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent-50 text-accent-700">
                    <Icon className="h-4 w-4" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink-900">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-ink-500">
                      {item.type} · {formatDate(item.date)}
                    </p>
                  </div>

                  <span className="text-xs font-semibold text-ink-500">{tt("Voir")}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

function EmployeeDocumentsTab({
  documents,
  uploading,
  readOnly,
  onUpload,
  onDownload,
  onReplace,
  onDelete,
}: {
  documents: EmployeeFileMeta[]
  uploading: boolean
  readOnly: boolean
  onUpload: (files: FileList | null) => Promise<void>
  onDownload: (document: EmployeeFileMeta) => Promise<void>
  onReplace: (documentId: string, files: FileList | null) => Promise<void>
  onDelete: (documentId: string) => Promise<void>
}) {
  return (
    <div className="panel p-5">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="label-micro">{tt("Dossier employé")}</div>
          <h3 className="font-display text-xl text-ink-900">{tt("Documents ajoutés à la fiche")}</h3>
          <p className="mt-1 text-sm text-ink-600">{tt("Contrats, pièces d’identité, justificatifs et documents internes.")}</p>
        </div>

        {!readOnly && (
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-ink-200 bg-white px-3 py-2 text-sm font-semibold text-ink-800 shadow-flat hover:border-accent-500">
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}{tt("Ajouter des documents")}<input
              type="file"
              multiple
              className="hidden"
              disabled={uploading}
              onChange={(event) => {
                void onUpload(event.target.files)
                event.currentTarget.value = ''
              }}
            />
          </label>
        )}
      </div>

      {documents.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={tt("Aucun document employé")}
          description={tt("Ajoutez un contrat, une pièce d’identité ou tout document utile au dossier.")}
        />
      ) : (
        <div className="space-y-2">
          {documents.map((document) => (
            <article
              key={document.id}
              className="flex flex-col gap-3 rounded-md border border-ink-200 bg-white p-3 sm:flex-row sm:items-center"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-ink-100 text-ink-700">
                <FileText className="h-4 w-4" />
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink-900">
                  {document.filename || tt("Document {{id}}", { id: document.id })}
                </p>

                <p className="mt-0.5 text-[11px] font-mono text-ink-500">
                  {document.mime_type || tt("Type non renseigné")} ·{' '}
                  {formatDate(document.created_at)}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <IconActionButton
                  label={tt("Télécharger")}
                  icon={Download}
                  onClick={() => void onDownload(document)}
                />

                {!readOnly && (
                  <label className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-ink-600 hover:bg-ink-100 hover:text-ink-900">
                    <RefreshCw className="h-4 w-4" />
                    <span className="sr-only">{tt("Remplacer le document")}</span>

                    <input
                      type="file"
                      className="hidden"
                      onChange={(event) => {
                        void onReplace(document.id, event.target.files)
                        event.currentTarget.value = ''
                      }}
                    />
                  </label>
                )}

                {!readOnly && (
                  <IconActionButton
                    label={tt("Supprimer")}
                    icon={Trash2}
                    danger
                    onClick={() => void onDelete(document.id)}
                  />
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

function EmployeePhotosTab({
  photos,
  photoUrls,
  uploading,
  readOnly,
  onUpload,
  onDelete,
}: {
  photos: EmployeeFileMeta[]
  photoUrls: Record<string, string>
  uploading: boolean
  readOnly: boolean
  onUpload: (files: FileList | null) => Promise<void>
  onDelete: (photoId: string) => Promise<void>
}) {
  return (
    <div className="panel p-5">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="label-micro">{tt("Galerie")}</div>
          <h3 className="font-display text-xl text-ink-900">{tt("Photos de l’employé")}</h3>
          <p className="mt-1 text-sm text-ink-600">{tt("Photo de profil, CNI, signature ou autres visuels utiles.")}</p>
        </div>

        {!readOnly && (
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-ink-200 bg-white px-3 py-2 text-sm font-semibold text-ink-800 shadow-flat hover:border-accent-500">
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}{tt("Ajouter des photos")}<input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              disabled={uploading}
              onChange={(event) => {
                void onUpload(event.target.files)
                event.currentTarget.value = ''
              }}
            />
          </label>
        )}
      </div>

      {photos.length === 0 ? (
        <EmptyState
          icon={ImageIcon}
          title={tt("Aucune photo enregistrée")}
          description={tt("Ajoutez des photos de profil, signatures ou pièces visuelles.")}
        />
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {photos.map((photo) => (
            <article
              key={photo.id}
              className="overflow-hidden rounded-md border border-ink-200 bg-white shadow-flat"
            >
              <div className="aspect-square bg-ink-50">
                {photoUrls[photo.id] ? (
                  <img
                    src={photoUrls[photo.id]}
                    alt={photo.description || photo.filename || tt("Photo employé")}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <ImageIcon className="h-8 w-8 text-ink-300" />
                  </div>
                )}
              </div>

              <div className="space-y-2 p-3">
                <p className="truncate text-xs font-semibold text-ink-900">
                  {photo.description ||
                    photo.filename ||
                    photo.type_photo ||
                    tt("Photo employé")}
                </p>

                <p className="text-[10px] font-mono text-ink-500">
                  {photo.type_photo || 'photo'} · {formatDate(photo.created_at)}
                </p>

                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => void onDelete(photo.id)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-danger hover:text-ink-900"
                  >
                    <Trash2 className="h-3 w-3" />{tt("Supprimer")}</button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

function GeneratedRhDocumentsTab({
  documents,
  onPreview,
  onDownload,
}: {
  documents: DocumentGenere[]
  onPreview: (document: DocumentGenere) => Promise<void>
  onDownload: (document: DocumentGenere) => Promise<void>
}) {
  return (
    <div className="panel p-5">
      <div className="mb-5">
        <div className="label-micro">{tt("Production RH")}</div>
        <h3 className="font-display text-xl text-ink-900">{tt("Documents RH générés pour cet employé")}</h3>
        <p className="mt-1 text-sm text-ink-600">{tt("Contrats, avenants, attestations, courriers et documents générés depuis les modèles RH.")}</p>
      </div>

      {documents.length === 0 ? (
        <EmptyState
          icon={FileSignature}
          title={tt("Aucun document RH généré")}
          description={tt("Les documents créés depuis vos modèles RH pour cet employé apparaîtront ici.")}
        />
      ) : (
        <div className="space-y-2">
          {documents.map((document) => (
            <article
              key={document.id}
              className="flex flex-col gap-3 rounded-md border border-ink-200 bg-white p-3 sm:flex-row sm:items-center"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent-50 text-accent-700">
                <FileSignature className="h-4 w-4" />
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink-900">
                  {document.nom_document ||
                    document.categorie_document ||
                    tt("Document RH")}
                </p>

                <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-ink-500">
                  <span>{document.categorie_document || tt("Document RH")}</span>
                  <span>·</span>
                  <span>{formatDate(document.date_generation)}</span>
                  <span>·</span>
                  <DocumentStatusBadge status={document.statut} />
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {document.has_pdf && (
                  <IconActionButton
                    label={tt("Prévisualiser")}
                    icon={Eye}
                    onClick={() => void onPreview(document)}
                  />
                )}

                <IconActionButton
                  label={tt("Télécharger")}
                  icon={Download}
                  onClick={() => void onDownload(document)}
                />
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

function StatCard({
  label,
  value,
  icon: Icon,
  onClick,
}: {
  label: string
  value: number
  icon: typeof FileText
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group rounded-lg border border-ink-200 bg-white p-4 text-start shadow-flat transition-all hover:-translate-y-0.5 hover:border-accent-400 hover:shadow-raise"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-500">
            {label}
          </p>

          <p className="mt-2 text-3xl font-bold tabular-nums text-ink-900">
            {value}
          </p>
        </div>

        <div className="flex h-10 w-10 items-center justify-center rounded-md bg-accent-50 text-accent-700 transition-transform group-hover:scale-105">
          <Icon className="h-4 w-4" />
        </div>
      </div>
    </button>
  )
}

function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof FileText
  title: string
  description: string
}) {
  return (
    <div className="rounded-md border border-dashed border-ink-300 bg-ink-50/40 px-5 py-12 text-center">
      <Icon className="mx-auto h-7 w-7 text-ink-400" />
      <h4 className="mt-3 text-sm font-semibold text-ink-900">{title}</h4>
      <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-ink-500">
        {description}
      </p>
    </div>
  )
}

function IconActionButton({
  label,
  icon: Icon,
  danger = false,
  onClick,
}: {
  label: string
  icon: typeof Download
  danger?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={[
        'inline-flex h-9 w-9 items-center justify-center rounded-md transition-colors',
        danger
          ? 'text-danger hover:bg-danger/10 hover:text-danger'
          : 'text-ink-600 hover:bg-ink-100 hover:text-ink-900',
      ].join(' ')}
    >
      <Icon className="h-4 w-4" />
    </button>
  )
}

function DocumentStatusBadge({ status }: { status: string }) {
  const normalized = String(status || '').toLowerCase()

  const label =
    normalized === 'signe'
      ? 'Signé'
      : normalized === 'genere'
        ? 'Généré'
        : normalized === 'archive'
          ? 'Archivé'
          : normalized === 'ready'
            ? 'Prêt'
            : status || 'Brouillon'

  const className =
    normalized === 'signe' || normalized === 'ready'
      ? 'tag-success'
      : normalized === 'archive'
        ? 'tag'
        : 'tag-accent'

  return <span className={className}>{label}</span>
}

function FolderIcon(props: React.ComponentProps<typeof FileText>) {
  return <FileText {...props} />
}

function formatDate(value?: string | null) {
  if (!value) return 'Date inconnue'

  try {
    return new Date(value).toLocaleDateString(appLocale(), {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  } catch {
    return value
  }
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')

  anchor.href = url
  anchor.download = filename

  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()

  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}