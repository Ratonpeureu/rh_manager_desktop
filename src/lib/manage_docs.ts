import { api } from './api'

// ── Types JSON communs ─────────────────────────────────────────────────

export type JsonPrimitive = string | number | boolean | null

export type JsonValue =
  | JsonPrimitive
  | JsonObject
  | JsonValue[]

export interface JsonObject {
  [key: string]: JsonValue
}

// ── Types documents ────────────────────────────────────────────────────

export type DocumentType =
  | 'facture'
  | 'cv'
  | 'paye'
  | 'document'
  | 'formulaire'
  | 'rapport'
  | string

export type DocumentStatus =
  | 'draft'
  | 'validated'
  | 'archived'
  | string

/**
 * Réponse utilisée par GET /api/documents/.
 * La sérialisation exacte est produite par list_documents().
 */
export interface DocumentSummary {
  id: string
  name: string
  type: DocumentType
  category: string
  mime_type?: string | null
  size: number
  size_human?: string
  status: DocumentStatus
  tags: string[]
  employee?: string | null
  date_created: string | null
  date_modified: string | null
  has_content?: boolean
}

/**
 * Réponse explicite de POST /api/documents/.
 * entreprise_id n'est pas renvoyé par le routeur.
 */
export interface CreatedDocument {
  id: string
  name: string
  type: DocumentType
  category: string
  date_created: string
  date_modified: string
  size: number
  content: string | null
  image_url: string | null
  tags: string[]
  status: DocumentStatus
  employee: string | null
  meta_data: JsonValue | null
}

/**
 * Le backend accepte directement un dict et le transmet à DocumentRH(**data).
 * L'index signature évite de bloquer des champs réellement supportés par le modèle.
 */
export interface DocumentPayload {
  name?: string
  type?: DocumentType
  category?: string
  size?: number
  content?: string | null
  image_url?: string | null
  tags?: string[]
  status?: DocumentStatus
  employee?: string | null
  meta_data?: JsonValue | null
  [key: string]: JsonValue | undefined
}

export interface DocumentMetadataUpdate {
  name?: string
  category?: string
  tags?: string[]
  status?: DocumentStatus
  employee?: string | null
  type?: DocumentType
  meta_data?: JsonValue | null
  content?: string
}

export interface UploadedDocument {
  id: string
  name: string
  mime_type?: string | null
  size?: number
  size_human?: string
  status?: DocumentStatus
  date_created?: string
  entreprise_id?: string
}

export interface DocumentContentReplacementResponse {
  id?: string
  name?: string
  size?: number
  size_human?: string
  date_modified?: string
  message?: string
  [key: string]: JsonValue | undefined
}

export interface BinaryFile {
  blob: Blob
  filename: string
  mimeType: string
}

/**
 * /preview retourne directement le fichier binaire.
 * Selon le fichier, la réponse peut être une image, un PDF ou un document converti en PDF.
 */
export interface DocumentPreview {
  url: string
  filename: string
  mimeType: string
}

export interface ExportedFile {
  file_b64: string
  filename: string
  mime: string
}

export interface AnalyzeDocumentSubmission {
  task_id: string
  message: string
  document_id: string
}

// ── Documents : CRUD ───────────────────────────────────────────────────

export async function listDocuments(): Promise<DocumentSummary[]> {
  return api('/api/documents/', {
    rawJson: true,
  })
}

/**
 * POST /api/documents/
 */
export async function createDocument(
  payload: DocumentPayload,
): Promise<CreatedDocument> {
  return api('/api/documents/', {
    method: 'POST',
    body: payload,
    rawJson: true,
  })
}

/**
 * PUT /api/documents/{doc_id}
 *
 * La structure retournée dépend de update_document(), non fournie
 * dans le routeur FastAPI.
 */
export async function updateDocument(
  documentId: string,
  updates: DocumentPayload,
): Promise<unknown> {
  return api(`/api/documents/${encodeURIComponent(documentId)}`, {
    method: 'PUT',
    body: updates,
    rawJson: true,
  })
}

/**
 * DELETE /api/documents/{doc_id}
 *
 * La structure retournée dépend de delete_document(), non fournie
 * dans le routeur FastAPI.
 */
export async function deleteDocument(
  documentId: string,
): Promise<unknown> {
  return api(`/api/documents/${encodeURIComponent(documentId)}`, {
    method: 'DELETE',
    rawJson: true,
  })
}

/**
 * POST /api/documents/upload
 */
export async function uploadDocument(
  file: File,
): Promise<UploadedDocument> {
  const formData = new FormData()
  formData.append('file', file)

  return api('/api/documents/upload', {
    method: 'POST',
    formData,
    rawJson: true,
  })
}

/**
 * PATCH /api/documents/{doc_id}/metadata
 *
 * Le retour dépend de update_document_metadata_service().
 */
export async function updateDocumentMetadata(
  documentId: string,
  updates: DocumentMetadataUpdate,
): Promise<unknown> {
  return api(`/api/documents/${encodeURIComponent(documentId)}/metadata`, {
    method: 'PATCH',
    body: updates,
    rawJson: true,
  })
}

/**
 * PUT /api/documents/{doc_id}/content
 */
export async function replaceDocumentContent(
  documentId: string,
  file: File,
): Promise<DocumentContentReplacementResponse> {
  const formData = new FormData()
  formData.append('file', file)

  return api(`/api/documents/${encodeURIComponent(documentId)}/content`, {
    method: 'PUT',
    formData,
    rawJson: true,
  })
}

// ── Documents : téléchargement et aperçu ───────────────────────────────

export async function downloadDocument(
  documentId: string,
): Promise<BinaryFile> {
  return fetchBinary(
    `/api/documents/${encodeURIComponent(documentId)}/download`,
    `document-${documentId}`,
  )
}

/**
 * GET /api/documents/{doc_id}/preview
 *
 * L'appelant doit appeler URL.revokeObjectURL(result.url)
 * lorsqu'il ferme le lecteur d'aperçu.
 */
export async function fetchDocumentPreview(
  documentId: string,
): Promise<DocumentPreview> {
  const file = await fetchBinary(
    `/api/documents/${encodeURIComponent(documentId)}/preview`,
    `document-${documentId}`,
  )

  return {
    url: URL.createObjectURL(file.blob),
    filename: file.filename,
    mimeType: file.mimeType,
  }
}

/**
 * GET /api/documents/file/{entreprise_id}/{filename}
 */
export async function downloadDocumentFile(
  entrepriseId: string,
  filename: string,
): Promise<BinaryFile> {
  return fetchBinary(
    `/api/documents/file/${encodeURIComponent(entrepriseId)}/${encodeURIComponent(filename)}`,
    filename,
  )
}

// ── Documents : exports ────────────────────────────────────────────────

export async function exportDocumentsExcel(): Promise<ExportedFile> {
  return api('/api/documents/export/excel', {
    rawJson: true,
  })
}

export async function exportDocumentsCsv(): Promise<ExportedFile> {
  return api('/api/documents/export/csv', {
    rawJson: true,
  })
}

/**
 * POST /api/documents/analyze
 *
 * Upload le fichier, crée le document, puis déclenche la tâche Celery d'analyse.
 * Le routeur fourni n'expose pas de route de polling dédiée à cette analyse.
 */
export async function analyzeDocumentFile(
  file: File,
): Promise<AnalyzeDocumentSubmission> {
  const formData = new FormData()
  formData.append('file', file)

  return api('/api/documents/analyze', {
    method: 'POST',
    formData,
    rawJson: true,
  })
}

// ── Formulaires ────────────────────────────────────────────────────────

export type FormType =
  | 'mood'
  | 'scale'
  | 'mixed'
  | 'classic'
  | 'nps'
  | string

export interface FormField {
  id: string
  type: string
  label: string
  required: boolean
  placeholder?: string
  options?: string[]
  min?: number
  max?: number
  [key: string]: JsonValue | undefined
}

export interface FormulaireRH {
  id: string
  entreprise_id: string
  name: string
  description: string
  fields: FormField[]
  responses: Array<Record<string, unknown>>
  date_created: string | null
  form_type?: FormType
  is_anonymous?: boolean
}

export interface FormulairePayload {
  name: string
  description?: string
  fields?: FormField[]
  form_type?: FormType
  is_anonymous?: boolean
}

export interface FormAuthorizationResponse {
  message: string
  form_id: string
  authorized_count: number
  authorized_ids: string[]
}

export interface FormNotificationResult {
  status: 'success' | 'error'
  message?: string
  email_id?: string
  form_id?: string
  employe_id?: string
  employe_email?: string
  lien?: string
  is_anonymous?: boolean
  error?: string
}

export interface FormNotificationResponse {
  message: string
  results: FormNotificationResult[]
}

export async function listForms(): Promise<FormulaireRH[]> {
  return api('/api/documents/forms', {
    rawJson: true,
  })
}

export async function createForm(
  payload: FormulairePayload,
): Promise<FormulaireRH> {
  return api('/api/documents/forms', {
    method: 'POST',
    body: payload,
    rawJson: true,
  })
}

export async function updateForm(
  formId: string,
  updates: Partial<FormulairePayload>,
): Promise<FormulaireRH> {
  return api(`/api/documents/forms/${encodeURIComponent(formId)}`, {
    method: 'PUT',
    body: updates,
    rawJson: true,
  })
}

export async function deleteForm(
  formId: string,
): Promise<{ deleted: boolean }> {
  return api(`/api/documents/forms/${encodeURIComponent(formId)}`, {
    method: 'DELETE',
    rawJson: true,
  })
}

export async function addFormResponse(
  formId: string,
  response: Record<string, unknown>,
): Promise<FormulaireRH> {
  return api(`/api/documents/forms/${encodeURIComponent(formId)}/responses`, {
    method: 'POST',
    body: response,
    rawJson: true,
  })
}

export async function getFormResponses(
  formId: string,
): Promise<Array<Record<string, unknown>>> {
  return api(`/api/documents/forms/${encodeURIComponent(formId)}/responses`, {
    rawJson: true,
  })
}

/**
 * POST /api/documents/form/{form_id}/send
 *
 * Définit la liste complète des employés autorisés.
 * Cette route n'envoie pas de notifications.
 */
export async function setFormAuthorizedEmployees(
  formId: string,
  employeIds: string[],
): Promise<FormAuthorizationResponse> {
  return api(`/api/documents/form/${encodeURIComponent(formId)}/send`, {
    method: 'POST',
    body: {
      employe_ids: employeIds,
    },
    rawJson: true,
  })
}

/**
 * POST /api/documents/forms/{form_id}/send
 *
 * Envoie les notifications. Une liste vide ou undefined est transmise
 * comme null au backend, qui notifie alors tous les employés actifs.
 */
export async function notifyFormRecipients(
  formId: string,
  employeIds?: string[],
): Promise<FormNotificationResponse> {
  return api(`/api/documents/forms/${encodeURIComponent(formId)}/send`, {
    method: 'POST',
    body: {
      employe_ids: employeIds ?? null,
    },
    rawJson: true,
  })
}

export async function sendAnonymousFormLink(
  formId: string,
  employeEmail: string,
): Promise<{ message: string; lien: string }> {
  return api(`/api/documents/forms/${encodeURIComponent(formId)}/send-anonymous`, {
    method: 'POST',
    body: {
      employe_email: employeEmail,
    },
    rawJson: true,
  })
}

// ── Formulaires : templates ────────────────────────────────────────────

export type FormTemplateKey =
  | 'mood'
  | 'scale'
  | 'nps'
  | 'classic'

export interface FormTemplate {
  key: FormTemplateKey
  name: string
  form_type: FormType
  description: string
  fields_count: number
  fields: FormField[]
  is_anonymous: boolean
}

export interface CreateFormFromTemplatePayload {
  template_key: FormTemplateKey
  name?: string
  description?: string
  extra_fields?: FormField[]
}

export async function listFormTemplates(): Promise<FormTemplate[]> {
  return api('/api/documents/forms/templates', {
    rawJson: true,
  })
}

export async function createFormFromTemplate(
  payload: CreateFormFromTemplatePayload,
): Promise<FormulaireRH> {
  return api('/api/documents/forms/from-template', {
    method: 'POST',
    body: payload,
    rawJson: true,
  })
}

// ── Rapports de formulaires ────────────────────────────────────────────

export interface FormDistributionItem {
  label: string
  value: number
  percent: number
  score?: number
  color?: string
}

export interface FormChart {
  type: string
  title: string
  data?: FormDistributionItem[]
  value?: number | null
  min?: number
  max?: number
  thresholds?: Array<{
    at: number
    color: string
  }>
}

export interface FormFieldReport {
  field_id: string
  field_type: string
  label: string
  total_answers: number
  score_moyen?: number | null
  moyenne?: number | null
  mediane?: number | null
  mode?: number | null
  min?: number
  max?: number
  score_normalized?: number | null
  satisfaction_rate?: number | null
  tendance?: 'positive' | 'neutre' | 'négative'
  positive_count?: number
  negative_count?: number
  filled_rate?: number
  avg_length?: number
  sample?: string[]
  distribution?: FormDistributionItem[]
  charts?: FormChart[]
}

export interface FormReport {
  form_id: string
  form_name: string
  form_type: FormType
  description: string
  generated_at: string
  total_responses: number
  is_anonymous: boolean
  global_score: number | null
  global_tendance: 'positive' | 'neutre' | 'négative'
  fields: FormFieldReport[]
  summary_table: Array<{
    question: string
    type: string
    reponses: number
    score?: number | null
    satisfaction?: number | null
    tendance: string
  }>
}

export async function getFormReport(
  formId: string,
): Promise<FormReport> {
  return api(`/api/documents/forms/${encodeURIComponent(formId)}/report`, {
    rawJson: true,
  })
}

// ── Rapports documents ─────────────────────────────────────────────────

export interface ReportRH {
  id: string
  entreprise_id: string
  name: string
  type: 'monthly' | 'quarterly' | 'annual' | 'custom' | string
  date_range: {
    start: string
    end: string
  }
  data: Array<{
    type: string
    label: string
    count: number
    validated: number
    draft: number
  }>
  charts: Array<{
    type: string
    title: string
    dataKey: string
  }>
  generated_at: string | null
}

export interface GenerateReportPayload {
  name: string
  type?: ReportRH['type']
  start_date: string
  end_date: string
}

export async function listReports(): Promise<ReportRH[]> {
  return api('/api/documents/reports', {
    rawJson: true,
  })
}

export async function generateReport(
  payload: GenerateReportPayload,
): Promise<ReportRH> {
  return api('/api/documents/reports', {
    method: 'POST',
    body: payload,
    rawJson: true,
  })
}

/**
 * DELETE /api/documents/reports/{report_id}
 *
 * La structure exacte dépend de delete_report().
 */
export async function deleteReport(
  reportId: string,
): Promise<unknown> {
  return api(`/api/documents/reports/${encodeURIComponent(reportId)}`, {
    method: 'DELETE',
    rawJson: true,
  })
}

// ── Rapports Excel ─────────────────────────────────────────────────────

export interface ExcelDataPoint {
  x: number
  y: number
}

export interface ExcelPairAnalysis {
  x: string
  y: string
  correlation: number
  points: ExcelDataPoint[]
  trendline?: ExcelDataPoint[]
}

export interface ExcelAnalysis {
  columns: Record<string, string>
  numeric_columns: string[]
  correlation_matrix: number[][]
  best_pair: ExcelPairAnalysis | null
  all_pairs: ExcelPairAnalysis[]
}

export interface ExcelReportSummary {
  id: string
  name: string
  filename: string
  total_rows: number
  headers: string[]
  created_at: string
  analysis_summary: {
    numeric_columns: string[]
    best_pair: ExcelPairAnalysis | null
  }
}

export interface ExcelReportMeta {
  id: string
  name: string
  filename: string
  total_rows: number
  headers: string[]
  analysis: ExcelAnalysis
  created_at: string
}

export interface ExcelReportFull extends ExcelReportMeta {
  rows: Array<Record<string, unknown>>
}

export interface ExcelRowsPage {
  rows: Array<Record<string, unknown>>
  offset: number
  limit: number
  total: number
  total_unfiltered: number
}

export interface ExcelRowsOptions {
  offset?: number
  limit?: number
  search?: string
  sort_col?: string
  sort_dir?: 'asc' | 'desc'
}

export async function listExcelReports(): Promise<ExcelReportSummary[]> {
  return api('/api/documents/excel-reports', {
    rawJson: true,
  })
}

export async function createExcelReport(
  file: File,
  name?: string,
): Promise<ExcelReportFull> {
  const formData = new FormData()
  formData.append('file', file)

  if (name) {
    formData.append('name', name)
  }

  return api('/api/documents/excel-reports', {
    method: 'POST',
    formData,
    rawJson: true,
  })
}

export async function getExcelReport(
  reportId: string,
): Promise<ExcelReportMeta> {
  return api(`/api/documents/excel-reports/${encodeURIComponent(reportId)}`, {
    rawJson: true,
  })
}

export async function getExcelReportRows(
  reportId: string,
  options: ExcelRowsOptions = {},
): Promise<ExcelRowsPage> {
  return api(
    `/api/documents/excel-reports/${encodeURIComponent(reportId)}/rows`,
    {
      query: {
        offset: options.offset ?? 0,
        limit: options.limit ?? 50,
        search: options.search,
        sort_col: options.sort_col,
        sort_dir: options.sort_dir,
      },
      rawJson: true,
    },
  )
}

/**
 * PUT /api/documents/excel-reports/{report_id}
 *
 * La structure retournée dépend de update_excel_report_service().
 */
export async function updateExcelReport(
  reportId: string,
  file: File,
  name?: string,
): Promise<unknown> {
  const formData = new FormData()
  formData.append('file', file)

  if (name) {
    formData.append('name', name)
  }

  return api(`/api/documents/excel-reports/${encodeURIComponent(reportId)}`, {
    method: 'PUT',
    formData,
    rawJson: true,
  })
}

export async function deleteExcelReport(
  reportId: string,
): Promise<{ deleted: boolean }> {
  return api(`/api/documents/excel-reports/${encodeURIComponent(reportId)}`, {
    method: 'DELETE',
    rawJson: true,
  })
}

export async function downloadExcelReport(
  reportId: string,
): Promise<BinaryFile> {
  return fetchBinary(
    `/api/documents/excel-reports/${encodeURIComponent(reportId)}/download`,
    `excel-report-${reportId}.xlsx`,
  )
}

// ── Scan OCR et édition IA ─────────────────────────────────────────────

export type DocumentEditMode =
  | 'simple'
  | 'structure'

export type GeneratedDocumentFormat =
  | 'docx'
  | 'xlsx'

export interface ScanTaskSubmission {
  task_id: string
  message: string
}

export interface ScanTaskStatus {
  state: string
  result?: Record<string, unknown>
  error?: string
}

export interface EditScannedDocumentPayload {
  mode: DocumentEditMode
  contenu_actuel: string
  instruction: string
  titre?: string
  format_recommande?: GeneratedDocumentFormat
}

export interface ConfirmScannedDocumentPayload {
  metadonnees: Record<string, unknown>
  fichier_genere_b64?: string | null
  fichier_genere_ext?: GeneratedDocumentFormat | null
  fichier_genere_mime?: string | null
  texte_integral?: string | null
  structure_markdown?: string | null
}

export interface ConfirmScannedDocumentResponse {
  ok: boolean
  document_id: string
  type_fichier: GeneratedDocumentFormat | null
}

/**
 * POST /api/documents/scan
 *
 * Le backend refuse les fichiers de plus de 10 Mo.
 */
export async function scanDocument(
  file: File,
): Promise<ScanTaskSubmission> {
  const formData = new FormData()
  formData.append('file', file)

  return api('/api/documents/scan', {
    method: 'POST',
    formData,
    rawJson: true,
  })
}

export async function getScanTaskStatus(
  taskId: string,
): Promise<ScanTaskStatus> {
  return api(
    `/api/documents/scan/task-result/${encodeURIComponent(taskId)}`,
    {
      rawJson: true,
    },
  )
}

/**
 * POST /api/documents/scan/edit-ia
 *
 * Le backend accepte seulement simple/structure et docx/xlsx.
 */
export async function editScannedDocumentWithAi(
  payload: EditScannedDocumentPayload,
): Promise<ScanTaskSubmission> {
  return api('/api/documents/scan/edit-ia', {
    method: 'POST',
    body: {
      ...payload,
      titre: payload.titre ?? 'Document',
      format_recommande: payload.format_recommande ?? 'docx',
    },
    rawJson: true,
  })
}

export async function confirmScannedDocument(
  payload: ConfirmScannedDocumentPayload,
): Promise<ConfirmScannedDocumentResponse> {
  return api('/api/documents/scan/confirmer', {
    method: 'POST',
    body: payload,
    rawJson: true,
  })
}

/**
 * GET /api/documents/scan/fichier/{fichier_id}
 *
 * Le backend renvoie actuellement toujours un nom de téléchargement .docx.
 */
export async function downloadScannedFile(
  fichierId: string,
): Promise<BinaryFile> {
  return fetchBinary(
    `/api/documents/scan/fichier/${encodeURIComponent(fichierId)}`,
    `${fichierId}.docx`,
  )
}

export async function fetchScannedPdfPreview(
  pdfId: string,
): Promise<DocumentPreview> {
  const file = await fetchBinary(
    `/api/documents/scan/pdf/${encodeURIComponent(pdfId)}`,
    `apercu-${pdfId}.pdf`,
  )

  return {
    url: URL.createObjectURL(file.blob),
    filename: file.filename,
    mimeType: file.mimeType,
  }
}

// ── Utilitaires de téléchargement ──────────────────────────────────────

export function triggerBlobDownload(
  blob: Blob,
  filename: string,
): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')

  anchor.href = url
  anchor.download = filename

  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()

  window.setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 1000)
}

export function triggerBase64Download(
  file: ExportedFile,
): void {
  const rawBase64 = file.file_b64.includes(',')
    ? file.file_b64.split(',')[1]
    : file.file_b64

  const binary = atob(rawBase64)
  const bytes = new Uint8Array(binary.length)

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }

  triggerBlobDownload(
    new Blob([bytes], {
      type: file.mime,
    }),
    file.filename,
  )
}

// ── Helpers internes ───────────────────────────────────────────────────

async function fetchBinary(
  path: string,
  fallbackFilename: string,
): Promise<BinaryFile> {
  const response = (await api(path, {
    rawResponse: true,
  })) as Response

  const disposition = response.headers.get('content-disposition') ?? ''
  const filename =
    getFilenameFromDisposition(disposition) ?? fallbackFilename

  const mimeType =
    response.headers.get('content-type')?.split(';')[0].trim() ??
    'application/octet-stream'

  return {
    blob: await response.blob(),
    filename,
    mimeType,
  }
}

function getFilenameFromDisposition(
  contentDisposition: string,
): string | null {
  const utf8Match = contentDisposition.match(
    /filename\*=UTF-8''([^;]+)/i,
  )

  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1])
    } catch {
      return utf8Match[1]
    }
  }

  const defaultMatch = contentDisposition.match(
    /filename="?([^";]+)"?/i,
  )

  return defaultMatch?.[1] ?? null
}