import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  ReactNode,
} from 'react'
import {
  // Documents
  listDocuments,
  createDocument,
  updateDocument,
  deleteDocument,
  uploadDocument,
  downloadDocument,
  triggerBlobDownload,
  fetchDocumentPreview,
  updateDocumentContent,
  updateDocumentMetadata,
  DocumentRH,
  // Forms
  listForms,
  createForm,
  addFormResponse,
  updateForm as apiUpdateForm,
  deleteForm as apiDeleteForm,
  listFormTemplates,
  createFormFromTemplate,
  getFormReport,
  sendFormToEmployee,
  sendAnonymousFormLink,
  getFormResponses,
  FormulaireRH,
  FormTemplate,
  FormTemplateKey,
  FormType,
  FormReport,
  // Reports
  listReports,
  generateReport,
  deleteReport,
  ReportRH,
  // Excel reports
  listExcelReports,
  getExcelReportById,
  getExcelReportRows,
  createExcelReport,
  updateExcelReport,
  deleteExcelReport,
  ExcelReportSummary,
  ExcelReportMeta,
  ExcelRowsPage,
  // Email & misc
  analyzeFile,
  sendFormToEmployees,
} from '@/lib/api'

import {
  rhEmailsSendToAll,
} from '@/lib/api_routes/email_api'

// ═══════════════════════════════════════════════════════
//  Types locaux
// ═══════════════════════════════════════════════════════
export interface Document {
  id: string
  name: string
  type: 'facture' | 'cv' | 'paye' | 'document' | 'formulaire' | 'rapport'
  category: string
  dateCreated: Date
  dateModified: Date
  size: number
  content?: string
  imageUrl?: string
  tags: string[]
  status: 'draft' | 'validated' | 'archived'
  employee?: string
  metadata?: Record<string, any>
}

export interface FormField {
  id: string
  type:
    | 'text' | 'number' | 'date' | 'select' | 'checkbox' | 'textarea'
    | 'email' | 'phone' | 'mood' | 'scale' | 'choice' | 'radio'
  label: string
  required: boolean
  placeholder?: string
  options?: string[]
  value?: string
  min?: number
  max?: number
}

export interface CustomForm {
  id: string
  name: string
  description: string
  formType?: FormType
  isAnonymous?: boolean
  fields: FormField[]
  dateCreated: Date
  responses: FormResponse[]
}

export interface FormResponse {
  id: string
  formId: string
  data: Record<string, any>
  submittedAt: Date
  submittedBy: string
}

export interface Report {
  id: string
  name: string
  type: 'monthly' | 'quarterly' | 'annual' | 'custom'
  dateRange: { start: Date; end: Date }
  data: any[]
  generatedAt: Date
  charts: ReportChart[]
}

export interface ReportChart {
  type: 'bar' | 'line' | 'pie' | 'area'
  title: string
  dataKey: string
}

// ═══════════════════════════════════════════════════════
//  Conversions API <-> locales
// ═══════════════════════════════════════════════════════
function docFromAPI(doc: DocumentRH): Document {
  return {
    id: doc.id,
    name: doc.name,
    type: doc.type as Document['type'],
    category: doc.category ?? '',
    dateCreated: new Date(doc.date_created),
    dateModified: new Date(doc.date_modified),
    size: doc.size ?? 0,
    content: doc.content ?? undefined,
    imageUrl: doc.image_url ?? undefined,
    tags: doc.tags ?? [],
    status: (doc.status as Document['status']) ?? 'draft',
    employee: doc.employee ?? undefined,
    metadata: (doc as any).metadata ?? (doc as any).meta_data ?? undefined,
  }
}

function formFromAPI(f: FormulaireRH): CustomForm {
  return {
    id: f.id,
    name: f.name,
    description: f.description,
    formType: f.form_type,
    isAnonymous: f.is_anonymous,
    fields: f.fields as FormField[],
    dateCreated: new Date(f.date_created),
    responses: (f.responses || []).map((r: any) => ({
      id: r.id || '',
      formId: f.id,
      data: r.data || r,
      submittedAt: new Date(r.submitted_at || r.submittedAt || Date.now()),
      submittedBy: r.submitted_by || r.submittedBy || r.employee_name || '',
    })),
  }
}

function reportFromAPI(r: ReportRH): Report {
  return {
    id: r.id,
    name: r.name,
    type: r.type as Report['type'],
    dateRange: {
      start: new Date(r.date_range.start),
      end: new Date(r.date_range.end),
    },
    data: r.data,
    generatedAt: new Date(r.generated_at),
    charts: r.charts as ReportChart[],
  }
}

// ═══════════════════════════════════════════════════════
//  Contexte
// ═══════════════════════════════════════════════════════
interface StoreContextType {
  // State
  documents: Document[]
  forms: CustomForm[]
  reports: Report[]
  excelReports: ExcelReportSummary[]
  loading: boolean

  // Global
  refresh: () => Promise<void>

  // Documents
  addDocument: (doc: Omit<Document, 'id' | 'dateCreated' | 'dateModified'>) => Promise<Document | undefined>
  updateDocument: (id: string, updates: Partial<Document>) => Promise<Document | undefined>
  deleteDocument: (id: string) => Promise<void>
  uploadDocumentFile: (file: File, metadata?: Partial<Document>) => Promise<Document | undefined>
  downloadDocumentAction: (id: string) => Promise<void>
  previewDocumentAction: (id: string) => Promise<{ url: string; mimeType: string; filename: string } | undefined>
  updateDocumentFileAction: (id: string, file: File) => Promise<void>
  updateDocumentMetadataAction: (id: string, updates: Partial<Document>) => Promise<void>

  // Forms
  addForm: (form: Omit<CustomForm, 'id' | 'dateCreated' | 'responses'>) => Promise<CustomForm | undefined>
  updateForm: (id: string, updates: Partial<CustomForm>) => Promise<CustomForm | undefined>
  deleteForm: (id: string) => Promise<void>
  addFormResponse: (formId: string, response: Omit<FormResponse, 'id' | 'formId' | 'submittedAt'>) => Promise<void>
  listFormTemplatesAction: () => Promise<FormTemplate[]>
  createFormFromTemplateAction: (payload: {
    template_key: FormTemplateKey
    name?: string
    description?: string
    extra_fields?: Array<Record<string, any>>
  }) => Promise<CustomForm | undefined>
  getFormReportAction: (formId: string) => Promise<FormReport>

  sendFormToEmployeesAction: (
    formId: string,
    employeIds: string[],
  ) => Promise<{
    message: string
    results: Array<{ status: 'success' | 'error'; [k: string]: any }>
  }>
  
  sendFormToEmployeeAction: (formId: string, employeEmail: string) => Promise<{ message: string; email_id: string }>
  sendAnonymousFormLinkAction: (formId: string, employeEmail: string) => Promise<{ message: string; lien: string }>
  getFormResponsesAction: (formId: string) => Promise<Array<Record<string, any>>>

  // Reports
  addReport: (report: Omit<Report, 'id' | 'generatedAt'>) => Promise<Report | undefined>
  deleteReport: (id: string) => Promise<void>

  // Excel reports
  loadExcelReport: (id: string) => Promise<ExcelReportMeta | undefined>
  loadExcelReportRows: (
    id: string,
    opts?: { offset?: number; limit?: number; search?: string; sort_col?: string; sort_dir?: 'asc' | 'desc' }
  ) => Promise<ExcelRowsPage | undefined>
  uploadExcelReport: (file: File, name?: string) => Promise<ExcelReportMeta | undefined>
  updateExcelReportAction: (id: string, file: File, name?: string) => Promise<ExcelReportMeta | undefined>
  deleteExcelReportAction: (id: string) => Promise<void>

  // Misc
  sendEmailToAll: (subject: string, body: string, files?: File[]) => Promise<{ message: string; count: number }>
  analyzeDocumentFile: (file: File) => Promise<any>
}

const StoreContext = createContext<StoreContextType | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [documents, setDocuments] = useState<Document[]>([])
  const [forms, setForms] = useState<CustomForm[]>([])
  const [reports, setReports] = useState<Report[]>([])
  const [excelReports, setExcelReports] = useState<ExcelReportSummary[]>([])
  const [loading, setLoading] = useState(true)

  // ─── Chargement initial ──────────────────────────────────
  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const [docsRes, frmsRes, rptsRes, xlsRes] = await Promise.allSettled([
        listDocuments(),
        listForms(),
        listReports(),
        listExcelReports(),
      ])

      if (docsRes.status === 'fulfilled') setDocuments(docsRes.value.map(docFromAPI))
      else console.warn('listDocuments failed — état précédent conservé', docsRes.reason)

      if (frmsRes.status === 'fulfilled') setForms(frmsRes.value.map(formFromAPI))
      else console.warn('listForms failed — état précédent conservé', frmsRes.reason)

      if (rptsRes.status === 'fulfilled') setReports(rptsRes.value.map(reportFromAPI))
      else console.warn('listReports failed — état précédent conservé', rptsRes.reason)

      if (xlsRes.status === 'fulfilled') setExcelReports(xlsRes.value)
      else console.warn('listExcelReports failed — état précédent conservé', xlsRes.reason)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  // ─── Documents ───────────────────────────────────────────
  const addDocument = useCallback(
    async (doc: Omit<Document, 'id' | 'dateCreated' | 'dateModified'>) => {
      try {
        const created = await createDocument({
          name: doc.name,
          type: doc.type,
          category: doc.category,
          tags: doc.tags,
          status: doc.status,
          employee: doc.employee,
          content: doc.content,
          metadata: doc.metadata,
          size: doc.size,
        })
        const local = docFromAPI(created)
        setDocuments((prev) => [local, ...prev])
        return local
      } catch (e) {
        console.error('addDocument failed', e)
        return undefined
      }
    },
    [],
  )

  const updateDocumentFn = useCallback(async (id: string, updates: Partial<Document>) => {
    try {
      const updated = await updateDocument(id, {
        name: updates.name,
        type: updates.type,
        category: updates.category,
        tags: updates.tags,
        status: updates.status,
        employee: updates.employee,
        content: updates.content,
        metadata: updates.metadata,
        size: updates.size,
      })
      const local = docFromAPI(updated)
      setDocuments((prev) => prev.map((d) => (d.id === id ? local : d)))
      return local
    } catch (e) {
      console.error('updateDocument failed', e)
      return undefined
    }
  }, [])

  const deleteDocumentFn = useCallback(async (id: string) => {
    try {
      await deleteDocument(id)
      setDocuments((prev) => prev.filter((d) => d.id !== id))
    } catch (e) {
      console.error('deleteDocument failed', e)
    }
  }, [])

  const uploadDocumentFile = useCallback(
    async (file: File, metadata?: Partial<Document>) => {
      try {
        const created = await uploadDocument(file)
        if (metadata) {
          const updated = await updateDocument(created.id, {
            name: metadata.name || created.name,
            type: metadata.type,
            category: metadata.category,
            tags: metadata.tags,
            status: metadata.status,
            employee: metadata.employee,
            content: metadata.content,
            metadata: metadata.metadata,
          })
          const local = docFromAPI(updated)
          setDocuments((prev) => [local, ...prev])
          return local
        }
        const local = docFromAPI(created)
        setDocuments((prev) => [local, ...prev])
        return local
      } catch (e) {
        console.error('uploadDocument failed', e)
        return undefined
      }
    },
    [],
  )

  const downloadDocumentAction = useCallback(async (id: string) => {
    try {
      const { blob, filename } = await downloadDocument(id)
      triggerBlobDownload(blob, filename)
    } catch (e) {
      console.error('downloadDocument failed', e)
    }
  }, [])

  const previewDocumentAction = useCallback(async (id: string) => {
    try {
      return await fetchDocumentPreview(id)
    } catch (e) {
      console.error('previewDocument failed', e)
      return undefined
    }
  }, [])

  const updateDocumentFileAction = useCallback(
    async (id: string, file: File) => {
      try {
        await updateDocumentContent(id, file)
        // Recharge uniquement la fiche document concernée si on a besoin de la taille à jour
        await refresh()
      } catch (e) {
        console.error('updateDocumentContent failed', e)
      }
    },
    [refresh],
  )

  const updateDocumentMetadataAction = useCallback(
    async (id: string, updates: Partial<Document>) => {
      try {
        await updateDocumentMetadata(id, {
          name: updates.name,
          category: updates.category,
          tags: updates.tags,
          status: updates.status,
          employee: updates.employee,
          type: updates.type,
          meta_data: updates.metadata,
          content: updates.content,
        })
        setDocuments((prev) =>
          prev.map((d) =>
            d.id === id ? { ...d, ...updates, dateModified: new Date() } : d,
          ),
        )
      } catch (e) {
        console.error('updateDocumentMetadata failed', e)
      }
    },
    [],
  )

  // ─── Formulaires ─────────────────────────────────────────
  const addFormFn = useCallback(
    async (form: Omit<CustomForm, 'id' | 'dateCreated' | 'responses'>) => {
      try {
        const created = await createForm({
          name: form.name,
          description: form.description,
          fields: form.fields,
          form_type: form.formType,
          is_anonymous: form.isAnonymous,
          responses: [],
        } as any)
        const local = formFromAPI(created)
        setForms((prev) => [local, ...prev])
        return local
      } catch (e) {
        console.error('addForm failed', e)
        return undefined
      }
    },
    [],
  )

  const updateFormFn = useCallback(async (id: string, updates: Partial<CustomForm>) => {
    try {
      const updated = await apiUpdateForm(id, {
        name: updates.name,
        description: updates.description,
        fields: updates.fields as any,
        form_type: updates.formType,
        is_anonymous: updates.isAnonymous,
      })
      const local = formFromAPI(updated)
      setForms((prev) => prev.map((f) => (f.id === id ? local : f)))
      return local
    } catch (e) {
      console.error('updateForm failed', e)
      return undefined
    }
  }, [])

  const deleteFormFn = useCallback(async (id: string) => {
    try {
      await apiDeleteForm(id)
      setForms((prev) => prev.filter((f) => f.id !== id))
    } catch (e) {
      console.error('deleteForm failed', e)
    }
  }, [])

  const addFormResponseFn = useCallback(
    async (
      formId: string,
      response: Omit<FormResponse, 'id' | 'formId' | 'submittedAt'>,
    ) => {
      try {
        const updated = await addFormResponse(formId, { ...response.data })
        const local = formFromAPI(updated)
        setForms((prev) => prev.map((f) => (f.id === formId ? local : f)))
      } catch (e) {
        console.error('addFormResponse failed', e)
      }
    },
    [],
  )

  const listFormTemplatesAction = useCallback(async () => {
    return await listFormTemplates()
  }, [])

  const createFormFromTemplateAction = useCallback(
    async (payload: {
      template_key: FormTemplateKey
      name?: string
      description?: string
      extra_fields?: Array<Record<string, any>>
    }) => {
      try {
        const created = await createFormFromTemplate(payload)
        const local = formFromAPI(created)
        setForms((prev) => [local, ...prev])
        return local
      } catch (e) {
        console.error('createFormFromTemplate failed', e)
        return undefined
      }
    },
    [],
  )

  const getFormReportAction = useCallback(async (formId: string) => {
    return await getFormReport(formId)
  }, [])

  const sendFormToEmployeeAction = useCallback(
    async (formId: string, employeEmail: string) => {
      return await sendFormToEmployee(formId, employeEmail)
    },
    [],
  )
  const sendFormToEmployeesAction = useCallback(
    async (formId: string, employeIds: string[]) => {
      return await sendFormToEmployees(formId, employeIds)
    },
    [],
  )

  const sendAnonymousFormLinkAction = useCallback(
    async (formId: string, employeEmail: string) => {
      return await sendAnonymousFormLink(formId, employeEmail)
    },
    [],
  )

  const getFormResponsesAction = useCallback(async (formId: string) => {
    return await getFormResponses(formId)
  }, [])

  // ─── Rapports ────────────────────────────────────────────
  const addReportFn = useCallback(async (report: Omit<Report, 'id' | 'generatedAt'>) => {
    try {
      const created = await generateReport({
        name: report.name,
        type: report.type,
        start_date: report.dateRange.start.toISOString().slice(0, 10),
        end_date: report.dateRange.end.toISOString().slice(0, 10),
      })
      const local = reportFromAPI(created)
      setReports((prev) => [local, ...prev])
      return local
    } catch (e) {
      console.error('addReport failed', e)
      return undefined
    }
  }, [])

  const deleteReportFn = useCallback(async (id: string) => {
    try {
      await deleteReport(id)
      setReports((prev) => prev.filter((r) => r.id !== id))
    } catch (e) {
      console.error('deleteReport failed', e)
    }
  }, [])

  // ─── Excel reports ───────────────────────────────────────
  const refreshExcel = useCallback(async () => {
    try {
      setExcelReports(await listExcelReports())
    } catch (e) {
      console.error('listExcelReports', e)
    }
  }, [])

  const loadExcelReport = useCallback(async (id: string) => {
    try {
      return await getExcelReportById(id)
    } catch (e) {
      console.error(e)
      return undefined
    }
  }, [])

  const loadExcelReportRows = useCallback(async (id: string, opts = {}) => {
    try {
      return await getExcelReportRows(id, opts)
    } catch (e) {
      console.error(e)
      return undefined
    }
  }, [])

  const uploadExcelReport = useCallback(
    async (file: File, name?: string) => {
      try {
        const created = await createExcelReport(file, name)
        await refreshExcel()
        const { rows: _rows, ...meta } = created as any
        return meta as ExcelReportMeta
      } catch (e) {
        console.error(e)
        return undefined
      }
    },
    [refreshExcel],
  )

  const updateExcelReportAction = useCallback(
    async (id: string, file: File, name?: string) => {
      try {
        const updated = await updateExcelReport(id, file, name)
        await refreshExcel()
        return updated
      } catch (e) {
        console.error('updateExcelReport', e)
        return undefined
      }
    },
    [refreshExcel],
  )

  const deleteExcelReportAction = useCallback(async (id: string) => {
    try {
      await deleteExcelReport(id)
      setExcelReports((prev) => prev.filter((r) => r.id !== id))
    } catch (e) {
      console.error('deleteExcelReport', e)
    }
  }, [])

  // ─── Misc ────────────────────────────────────────────────
  const sendEmailToAll = useCallback(
    async (subject: string, body: string, files?: File[]) => {
      return await rhEmailsSendToAll(subject, body, files)
    },
    [],
  )

  const analyzeDocumentFile = useCallback(async (file: File) => {
    // Seule route encore en Celery — polling automatique via /auth/task-result/...
    return await analyzeFile(file)
  }, [])

  return (
    <StoreContext.Provider
      value={{
        // State
        documents,
        forms,
        reports,
        excelReports,
        loading,

        // Global
        refresh,

        // Documents
        addDocument,
        updateDocument: updateDocumentFn,
        deleteDocument: deleteDocumentFn,
        uploadDocumentFile,
        downloadDocumentAction,
        previewDocumentAction,
        updateDocumentFileAction,
        updateDocumentMetadataAction,

        // Forms
        addForm: addFormFn,
        updateForm: updateFormFn,
        sendFormToEmployeesAction,
        deleteForm: deleteFormFn,
        addFormResponse: addFormResponseFn,
        listFormTemplatesAction,
        createFormFromTemplateAction,
        getFormReportAction,
        sendFormToEmployeeAction,
        sendAnonymousFormLinkAction,
        getFormResponsesAction,

        // Reports
        addReport: addReportFn,
        deleteReport: deleteReportFn,

        // Excel reports
        loadExcelReport,
        loadExcelReportRows,
        uploadExcelReport,
        updateExcelReportAction,
        deleteExcelReportAction,

        // Misc
        sendEmailToAll,
        analyzeDocumentFile,
      }}
    >
      {children}
    </StoreContext.Provider>
  )
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used within a StoreProvider')
  return ctx
}



