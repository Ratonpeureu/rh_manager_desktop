import React, { useCallback, useEffect, useState,useMemo } from 'react'
import toast, { Toaster } from 'react-hot-toast'
import { Bookmark, ChevronLeft, ChevronRight, FileStack, FileText, Layers, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Field'
import { LoadingBlock } from '@/components/ui/Loading'
import { toArray } from '@/components/components_prodac/ui/Helper'
import { SlidePanelLayout } from '@/components/components_prodac/ui/SlidePanelLayout'
import { getEmployes } from '@/lib/api_routes/emp_api'
import {
  type DocumentGenere,
  type MemoireItem,
  type Modele,
  documentCategories,
  documentMemoireLister,
  documentMemoireSupprimer,
  documentsEmploye,
  documentsListerTous,
  documentTemplatesList,
} from '@/lib/document_temp_api'
import { DocumentCard } from './DocumentCard'
import { DocumentViewerModal } from './DocumentViewerModal'
import { TemplateCard } from './TemplateCard'
import { type Employe, TemplateEditorPanel, employeLabel } from './TemplateEditorPanel'
import { TemplateUploadModal } from './TemplateUploadModal'
import { etatDocument, etatModele,libelleCategorie, messageHumain } from './docxRender'
import type { SignataireOption } from './SignaturesOptionsEditor'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';
type SousTab = 'modeles' | 'documents' | 'memoire'

const PANEL_WIDTH = 'min(56rem, 96vw)'
const STATUTS_MODELE = ['ready', 'analysing', 'error']
const STATUTS_DOCUMENT = ['genere', 'signe', 'archive']

function getEmployesFromResponse(response: unknown): Employe[] {
  const payload =
    response && typeof response === 'object' && 'result' in response ? (response as { result?: unknown }).result : response
  return toArray<Employe>(payload).filter((employe) => typeof employe.id === 'string' && employe.id.length > 0)
}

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
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-md border px-4 text-sm font-semibold transition-colors ${
        active ? 'border-accent-300 bg-accent-50 text-ink-900 shadow-flat' : 'border-transparent bg-transparent text-ink-500 hover:text-ink-800'
      }`}
    >
      {icon}
      {label}
      <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-md bg-ink-100 px-1.5 font-mono text-[11px] font-bold text-ink-600">
        {count}
      </span>
    </button>
  )
}

function EtatVide({ icon, titre, texte, action }: { icon: React.ReactNode; titre: string; texte?: string; action?: React.ReactNode }) {
  return (
    <section className="panel py-20 text-center animate-slide-up">
      <div className="mb-3 inline-flex h-14 w-14 items-center justify-center rounded-full border border-ink-200 bg-white shadow-raise">
        {icon}
      </div>
      <div className="text-sm font-medium text-ink-600">{titre}</div>
      {texte && <div className="mt-1 text-[11px] text-ink-400">{texte}</div>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </section>
  )
}

export default function DigitalisateurPage() {
  const [sousTab, setSousTab] = useState<SousTab>('modeles')

  const [templates, setTemplates] = useState<Modele[]>([])
  const [loadingTemplates, setLoadingTemplates] = useState(true)
  const [documents, setDocuments] = useState<DocumentGenere[]>([])
  const [loadingDocuments, setLoadingDocuments] = useState(true)
  const [totalDocuments, setTotalDocuments] = useState(0)
  const [pages, setPages] = useState(1)

  const [categories, setCategories] = useState<string[]>([])
  const [employes, setEmployes] = useState<Employe[]>([])

  const [filtreCategorie, setFiltreCategorie] = useState('')
  const [filtreStatutModele, setFiltreStatutModele] = useState('')
  const [filtreEmploye, setFiltreEmploye] = useState('')
  const [filtreStatutDocument, setFiltreStatutDocument] = useState('')
  const [filtreDepuis, setFiltreDepuis] = useState('')
  const [page, setPage] = useState(1)

  const [memoire, setMemoire] = useState<MemoireItem[]>([])
  const [loadingMemoire, setLoadingMemoire] = useState(true)
  const [filtreConcept, setFiltreConcept] = useState('')
  const [conceptsConnus, setConceptsConnus] = useState<{ concept: string; label: string }[]>([])
  const [suppressionMemoire, setSuppressionMemoire] = useState<string | null>(null)

  const [showUpload, setShowUpload] = useState(false)
  const [openTemplateId, setOpenTemplateId] = useState<string | null>(null)
  const [openDocumentId, setOpenDocumentId] = useState<string | null>(null)

  const signataires: SignataireOption[] = useMemo(
    () => employes.map((e) => ({ id: e.id, label: employeLabel(e) })),
    [employes],
  )

  const loadReferenceData = useCallback(async () => {
    const [categoriesResult, employesResult] = await Promise.allSettled([documentCategories(), getEmployes(true)])
    setCategories(categoriesResult.status === 'fulfilled' ? categoriesResult.value : [])
    setEmployes(employesResult.status === 'fulfilled' ? getEmployesFromResponse(employesResult.value) : [])
  }, [])

  const loadTemplates = useCallback(async () => {
    setLoadingTemplates(true)
    try {
      setTemplates(
        await documentTemplatesList({
          categorie_document: filtreCategorie || undefined,
          statut: filtreStatutModele || undefined,
        }),
      )
    } catch (error: unknown) {
      toast.error(messageHumain(error))
      setTemplates([])
    } finally {
      setLoadingTemplates(false)
    }
  }, [filtreCategorie, filtreStatutModele])

  const loadDocuments = useCallback(async () => {
    setLoadingDocuments(true)
    try {
      if (filtreEmploye) {
        const liste = await documentsEmploye(filtreEmploye, {
          categorie_document: filtreCategorie || undefined,
          statut: filtreStatutDocument || undefined,
        })
        setDocuments(liste)
        setTotalDocuments(liste.length)
        setPages(1)
      } else {
        const res = await documentsListerTous({
          categorie_document: filtreCategorie || undefined,
          statut: filtreStatutDocument || undefined,
          date_depuis: filtreDepuis || undefined,
          page,
        })
        const liste = toArray<DocumentGenere>(res?.documents)
        setDocuments(liste)
        setTotalDocuments(res?.total ?? liste.length)
        setPages(Math.max(1, res?.pages ?? 1))
      }
    } catch (error: unknown) {
      toast.error(messageHumain(error))
      setDocuments([])
      setTotalDocuments(0)
    } finally {
      setLoadingDocuments(false)
    }
  }, [filtreCategorie, filtreEmploye, filtreStatutDocument, filtreDepuis, page])

  const loadMemoire = useCallback(async () => {
    setLoadingMemoire(true)
    try {
      const liste = await documentMemoireLister(filtreConcept || undefined)
      setMemoire(liste)
      if (!filtreConcept) {
        const vus = new Map<string, string>()
        liste.forEach((m) => {
          if (m.concept && !vus.has(m.concept)) vus.set(m.concept, m.label || m.concept)
        })
        setConceptsConnus([...vus.entries()].map(([concept, label]) => ({ concept, label })))
      }
    } catch (error: unknown) {
      toast.error(messageHumain(error))
      setMemoire([])
    } finally {
      setLoadingMemoire(false)
    }
  }, [filtreConcept])

  const oublierValeur = async (item: MemoireItem) => {
    if (!window.confirm(tt("Ne plus proposer « {{valeur}} » pour « {{label}} » ?", { valeur: item.valeur, label: item.label }))) return
    setSuppressionMemoire(item.id)
    try {
      await documentMemoireSupprimer(item.id)
      toast.success(tt("Valeur oubliée"))
      void loadMemoire()
    } catch (error: unknown) {
      toast.error(messageHumain(error))
    } finally {
      setSuppressionMemoire(null)
    }
  }

  useEffect(() => {
    void loadReferenceData()
  }, [loadReferenceData])

  useEffect(() => {
    void loadMemoire()
  }, [loadMemoire])

  useEffect(() => {
    void loadTemplates()
  }, [loadTemplates])

  useEffect(() => {
    void loadDocuments()
  }, [loadDocuments])

  const refresh = () => {
    void loadReferenceData()
    void loadTemplates()
    void loadDocuments()
    void loadMemoire()
  }

  const changerFiltre = (setter: (v: string) => void) => (v: string) => {
    setter(v)
    setPage(1)
  }

  const panelOpen = openTemplateId !== null
  const loading = sousTab === 'modeles' ? loadingTemplates : sousTab === 'documents' ? loadingDocuments : loadingMemoire
  const nomEmploye = (id: string | null) => {
    if (!id) return "Toute l'entreprise"
    const e = employes.find((x) => x.id === id)
    return e ? employeLabel(e) : id
  }

  return (
    <div className="relative">
      <Toaster position="top-right" toastOptions={{ style: { fontSize: 13 } }} />

      <SlidePanelLayout.Content shift={panelOpen} width={PANEL_WIDTH}>
        <div className="space-y-6 pb-16 animate-fade-in">
          <header className="panel relative overflow-hidden bg-paper animate-slide-up">
            <div className="absolute inset-x-0 bottom-0 h-[3px] bg-accent-500" />
            <div className="relative flex flex-wrap items-end justify-between gap-6 px-6 py-6 lg:px-8">
              <div>
                <div className="label-micro mb-3 flex items-center gap-2">
                  <FileStack size={12} />{tt("Documents RH")}</div>
                <h1 className="font-display text-4xl leading-[1.05] tracking-tight text-ink-900 md:text-5xl">{tt("Modèles de documents")}</h1>
                <p className="mt-2 max-w-xl text-sm text-ink-600">{tt("Importez un modèle, vérifiez les informations à remplir, puis créez les documents de vos employés en quelques clics.")}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button variant="accent" onClick={() => setShowUpload(true)}>
                  <Plus size={16} />{tt("Importer un modèle")}</Button>
                <Button variant="outline" onClick={refresh}>
                  <RefreshCw size={16} />{tt("Actualiser")}</Button>
              </div>
            </div>

            <div className="relative flex items-center gap-1 overflow-x-auto px-6 pb-4 lg:px-8">
              <TabButton
                active={sousTab === 'modeles'}
                onClick={() => setSousTab('modeles')}
                icon={<FileText size={16} />}
                label={tt("Modèles")}
                count={templates.length}
              />
              <TabButton
                active={sousTab === 'documents'}
                onClick={() => setSousTab('documents')}
                icon={<Layers size={16} />}
                label={tt("Documents créés")}
                count={totalDocuments}
              />
              <TabButton
                active={sousTab === 'memoire'}
                onClick={() => setSousTab('memoire')}
                icon={<Bookmark size={16} />}
                label={tt("Valeurs retenues")}
                count={memoire.length}
              />
            </div>
          </header>

          {sousTab === 'memoire' ? (
            <section className="panel flex flex-col items-stretch gap-3 p-4 animate-slide-up lg:flex-row lg:items-end">
              <Field label={tt("Information")}>
                <Select className="w-full lg:w-64" value={filtreConcept} onChange={(e) => setFiltreConcept(e.target.value)}>
                  <option value="">{tt("Toutes")}</option>
                  {conceptsConnus.map((c) => (
                    <option key={c.concept} value={c.concept}>
                      {c.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <p className="max-w-md self-end pb-2.5 text-xs text-ink-500">{tt("Valeurs que vous avez choisi de retenir : elles sont proposées lors de la création des prochains documents.")}</p>
              <div className="self-end pb-2.5 text-xs font-semibold text-ink-500 lg:ms-auto">{tt("{{length}} valeur(s)", { length: memoire.length })}</div>
            </section>
          ) : (
          <section className="panel flex flex-col items-stretch gap-3 p-4 animate-slide-up lg:flex-row lg:flex-wrap lg:items-end">
            <Field label={tt("Type de document")}>
              <Select className="w-full lg:w-56" value={filtreCategorie} onChange={(e) => changerFiltre(setFiltreCategorie)(e.target.value)}>
                <option value="">{tt("Tous les types")}</option>
                {categories.map((categorie) => (
                  <option key={categorie} value={categorie}>
                    {libelleCategorie(categorie)}
                  </option>
                ))}
              </Select>
            </Field>

            {sousTab === 'modeles' ? (
              <Field label={tt("État")}>
                <Select className="w-full lg:w-48" value={filtreStatutModele} onChange={(e) => setFiltreStatutModele(e.target.value)}>
                  <option value="">{tt("Tous")}</option>
                  {STATUTS_MODELE.map((s) => (
                    <option key={s} value={s}>
                      {etatModele({ statut: s }).texte}
                    </option>
                  ))}
                </Select>
              </Field>
            ) : (
              <>
                <Field label={tt("Employé")}>
                  <Select className="w-full lg:w-64" value={filtreEmploye} onChange={(e) => changerFiltre(setFiltreEmploye)(e.target.value)}>
                    <option value="">{tt("Tous les employés")}</option>
                    {employes.map((employe) => (
                      <option key={employe.id} value={employe.id}>
                        {employeLabel(employe)}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label={tt("État")}>
                  <Select
                    className="w-full lg:w-40"
                    value={filtreStatutDocument}
                    onChange={(e) => changerFiltre(setFiltreStatutDocument)(e.target.value)}
                  >
                    <option value="">{tt("Tous")}</option>
                    {STATUTS_DOCUMENT.map((s) => (
                      <option key={s} value={s}>
                        {etatDocument({ statut: s })}
                      </option>
                    ))}
                  </Select>
                </Field>
                {!filtreEmploye && (
                  <Field label={tt("Créés depuis le")}>
                    <Input
                      type="date"
                      className="w-full lg:w-44"
                      value={filtreDepuis}
                      onChange={(e) => changerFiltre(setFiltreDepuis)(e.target.value)}
                    />
                  </Field>
                )}
              </>
            )}

            <div className="self-end pb-2.5 text-xs font-semibold text-ink-500 lg:ms-auto">
              {sousTab === 'modeles' ? tt("{{length}} modèle(s)", { length: templates.length }) : tt("{{totalDocuments}} document(s)", { totalDocuments })}
            </div>
          </section>
          )}

          {loading ? (
            <LoadingBlock label={tt("Chargement…")} />
          ) : sousTab === 'memoire' ? (
            memoire.length === 0 ? (
              <EtatVide
                icon={<Bookmark size={24} className="text-ink-400" />}
                titre="Aucune valeur retenue"
                texte="Lors de la création d'un document, choisissez « Retenir cette valeur » sur une information saisie."
              />
            ) : (
              <section className="panel overflow-x-auto bg-paper animate-slide-up">
                <table className="w-full text-start text-sm">
                  <thead className="border-b border-ink-200 text-[11px] uppercase tracking-wider text-ink-500">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-semibold">{tt("Information")}</th>
                      <th scope="col" className="px-4 py-3 font-semibold">{tt("Valeur")}</th>
                      <th scope="col" className="px-4 py-3 font-semibold">{tt("Proposée pour")}</th>
                      <th scope="col" className="px-4 py-3 text-end font-semibold">{tt("Utilisations")}</th>
                      <th scope="col" className="px-4 py-3 font-semibold">{tt("Dernière fois")}</th>
                      <th scope="col" className="px-4 py-3">
                        <span className="sr-only">{tt("Actions")}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink-100">
                    {memoire.map((m) => (
                      <tr key={m.id}>
                        <td className="px-4 py-2.5 text-ink-600">{m.label || m.concept}</td>
                        <td className="max-w-xs truncate px-4 py-2.5 font-medium text-ink-900">{m.valeur}</td>
                        <td className="px-4 py-2.5 text-ink-600">{nomEmploye(m.employe_id)}</td>
                        <td className="px-4 py-2.5 text-end font-mono text-ink-700">{m.nb_utilisations}</td>
                        <td className="px-4 py-2.5 text-ink-600">
                          {m.derniere_utilisation ? new Date(m.derniere_utilisation).toLocaleDateString(appLocale()) : '—'}
                        </td>
                        <td className="px-4 py-2.5 text-end">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void oublierValeur(m)}
                            loading={suppressionMemoire === m.id}
                            aria-label={tt("Oublier {{valeur}}", { valeur: m.valeur })}
                          >
                            <Trash2 size={14} />{" "}{tt("Oublier")}</Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )
          ) : sousTab === 'modeles' ? (
            templates.length === 0 ? (
              <EtatVide
                icon={<FileText size={24} className="text-ink-400" />}
                titre="Aucun modèle"
                texte={filtreCategorie || filtreStatutModele ? 'Aucun modèle pour ces filtres.' : undefined}
                action={
                  <Button variant="accent" onClick={() => setShowUpload(true)}>
                    <Plus size={16} />{tt("Importer mon premier modèle")}</Button>
                }
              />
            ) : (
              <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {templates.map((template) => (
                  <TemplateCard
                    key={template.id}
                    tpl={template}
                    onOpen={() => setOpenTemplateId(template.id)}
                    onChanged={() => void loadTemplates()}
                  />
                ))}
              </section>
            )
          ) : documents.length === 0 ? (
            <EtatVide
              icon={<Layers size={24} className="text-ink-400" />}
              titre="Aucun document"
              texte="Créez un document depuis un modèle."
            />
          ) : (
            <>
              <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {documents.map((document) => (
                  <DocumentCard key={document.id} doc={document} onOpen={() => setOpenDocumentId(document.id)} />
                ))}
              </section>
              {pages > 1 && (
                <nav className="flex items-center justify-center gap-3" aria-label={tt("Pagination")}>
                  <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>
                    <ChevronLeft size={14} />{" "}{tt("Précédent")}</Button>
                  <span className="font-mono text-xs text-ink-600">
                    {page} / {pages}
                  </span>
                  <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(pages, p + 1))} disabled={page >= pages}>{tt("Suivant")}{" "}<ChevronRight size={14} />
                  </Button>
                </nav>
              )}
            </>
          )}
        </div>
      </SlidePanelLayout.Content>

      {showUpload && (
        <TemplateUploadModal
          onClose={() => setShowUpload(false)}
          onCreated={(modele) => {
            void loadTemplates()
            void loadReferenceData()
            setSousTab('modeles')
            setOpenTemplateId(modele.id)
          }}
        />
      )}

      <SlidePanelLayout
        open={panelOpen}
        onClose={() => setOpenTemplateId(null)}
        width={PANEL_WIDTH}
        className="border-s border-ink-200 bg-paper !overflow-hidden"
      >
        {openTemplateId && (
          <TemplateEditorPanel
            templateId={openTemplateId}
            employes={employes}
            signataires={signataires} 
            onClose={() => setOpenTemplateId(null)}
            onChanged={() => {
              void loadTemplates()
              void loadDocuments()
            }}
            onDocumentGenerated={(documentId) => {
              setOpenTemplateId(null)
              setOpenDocumentId(documentId)
            }}
          />
        )}
      </SlidePanelLayout>

      {openDocumentId && (
        <DocumentViewerModal
          documentId={openDocumentId}
          onClose={() => setOpenDocumentId(null)}
          onChanged={() => void loadDocuments()}
          signataires={signataires}
        />
      )}
    </div>
  )
}
