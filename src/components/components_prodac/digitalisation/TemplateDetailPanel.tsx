import React, { useEffect, useMemo, useState, useRef } from 'react'
import {
  X,
  RefreshCw,
  FileDown,
  FileText,
  FileCode,
  Save,
  Eye,
  Pencil,
  Wand2,
  History,
  Sparkles,
  Tag,
  Settings2,
  Paperclip,
  Trash2,
  FileSignature,
  ChevronRight,
  CheckCircle2,
  Plus,
  Search,
  MapPin,
  Download,
} from 'lucide-react'
import toast from 'react-hot-toast'
import mammoth from 'mammoth'
import { Button } from '../ui/Button'
import { Field, Input, Select } from '../ui/Field'
import { EmptyState } from '../ui/Panel'
import { LoadingBlock } from '../ui/Loading'
import { RichTextEditor, RichTextEditorHandle } from './RichEditorText'
import { StatutBadge } from './DocSection'
import { toArray } from '../ui/Helper'
import {
  TemplateConfig,
  TemplateVariable,
  VariablePreview,
  ContratGenere,
  TemplateDocument,
  VariablePosition,
  MetaCategorie,
  templateGet,
  templateReanalyser,
  templateUpdateTexte,
  templateUpdateVariable,
  templateDelete,
  templatePrevisualiser,
  templateGenererContrat,
  templateDocuments,
  templateVariablesPositions,
  templateHistorique,
  templateApercuVisuel,
  templateDownloadModele,
  templateDownloadOriginal,
  metaCategories,
  contratsEmploye,
  contratGet,
  contratAttacher,
  contratDelete,
  contratDownloadDocx,
  contratDownloadPdf,
  saveBlob,
} from '@/lib/api/templating_contrat_api'
import { Employe } from '@/lib/type'
import {
  DetailVariable,
  VariableEditor,
  VariableFormFields,
} from './DetailVariable'
import { createPortal } from 'react-dom'

const CREATED_BY = 'web'
/**
 * Pages principales de l'espace template.
 * "editeur" est le centre par défaut : il occupe TOUTE la largeur.
 * Les autres pages remplacent intégralement le contenu (navigation par page,
 * pas de panneau latéral fixe).
 */
type MainPage =
  | 'editeur'
  | 'apercu'
  | 'variables'
  | 'generation'
  | 'contrats'
  | 'documents'
  | 'positions'
  | 'historique'
/** Jeton inséré dans l'éditeur — placeholder backend (cf. champs_variables). */
function tokenFor(v: TemplateVariable) {
  return v.placeholder
}
/** Clé d'override / d'identification côté front = placeholder backend. */
function varKey(v: TemplateVariable) {
  return v.placeholder ?? v.id_variable
}
/* ── Onglet de navigation principal (barre du haut) ───────────────── */
function NavTab({
  active,
  onClick,
  icon: Icon,
  children,
  count,
}: {
  active: boolean
  onClick: () => void
  icon: any
  children: React.ReactNode
  count?: number
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative inline-flex items-center gap-1.5 px-3.5 h-11 text-sm font-medium whitespace-nowrap transition-colors ${active ? 'text-ink-900' : 'text-ink-500 hover:text-ink-800'}`}
    >
      <Icon size={15} />
      {children}
      {count != null && (
        <span
          className={`ml-0.5 text-[10px] font-mono px-1 rounded ${active ? 'bg-accent-100 text-accent-700' : 'bg-ink-100 text-ink-500'}`}
        >
          {count}
        </span>
      )}
      {active && (
        <span className="absolute left-2 right-2 -bottom-px h-0.5 rounded-full bg-ink-900" />
      )}
    </button>
  )
}
export function TemplateDetailPanel({
  templateId,
  employes,
  onClose,
  onChanged,
}: {
  templateId: string | null
  employes: Employe[]
  onClose: () => void
  onChanged: () => void
}) {
  const editorRef = useRef<RichTextEditorHandle>(null)
  const [tpl, setTpl] = useState<TemplateConfig | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  // page principale affichée plein écran
  const [page, setPage] = useState<MainPage>('editeur')
  // méta : types de contrat de l'entreprise (résolution libellé)
  const [categories, setCategories] = useState<MetaCategorie[]>([])
  // texte annoté
  const [texteDraft, setTexteDraft] = useState('')
  const [texteDirty, setTexteDirty] = useState(false)
  // variable en édition (modal complet, optionnel)
  const [editVar, setEditVar] = useState<TemplateVariable | null>(null)
  // variable en édition (popover ancré au clic sur un jeton dans l'éditeur)
  const [varPopover, setVarPopover] = useState<{
    variable: TemplateVariable
    rect: DOMRect | null
  } | null>(null)
  // prévisualisation / génération
  const [employeId, setEmployeId] = useState('')
  const [overrides, setOverrides] = useState<Record<string, string>>({})
  const [preview, setPreview] = useState<VariablePreview[] | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [apercuHtml, setApercuHtml] = useState<string>('')
  const [apercuLoading, setApercuLoading] = useState(false)
  const [genererPdf, setGenererPdf] = useState(true)
  const [nomFichier, setNomFichier] = useState('')
  // recherche dans la liste de variables
  const [varSearch, setVarSearch] = useState('')
  // contrats générés (par employé — route backend /employes/{id}/contrats)
  const [contrats, setContrats] = useState<ContratGenere[]>([])
  const [contratsLoading, setContratsLoading] = useState(false)
  const [contratDetail, setContratDetail] = useState<ContratGenere | null>(null)
  const [attachTarget, setAttachTarget] = useState<ContratGenere | null>(null)
  const [attachEmploye, setAttachEmploye] = useState('')
  // documents attachés au template
  const [docs, setDocs] = useState<TemplateDocument[]>([])
  const [docsLoading, setDocsLoading] = useState(false)
  // positions des placeholders dans le DOCX
  const [positions, setPositions] = useState<VariablePosition[]>([])
  const [positionsLoading, setPositionsLoading] = useState(false)
  // historique
  const [hist, setHist] = useState<any[]>([])
  const [histLoading, setHistLoading] = useState(false)
  const variables: TemplateVariable[] = useMemo(
    () => toArray<TemplateVariable>(tpl?.champs_variables ?? []),
    [tpl],
  )
  const variablesFiltered = useMemo(() => {
    const q = varSearch.trim().toLowerCase()
    if (!q) return variables
    return variables.filter((v) => {
      const key = varKey(v).toLowerCase()
      return (
        key.includes(q) ||
        (v.label ?? '').toLowerCase().includes(q) ||
        (v.groupe ?? '').toLowerCase().includes(q) ||
        (v.source_mapping ?? '').toLowerCase().includes(q)
      )
    })
  }, [variables, varSearch])
  const typeLibelle = useMemo(() => {
    if (!tpl?.type_contrat_code) return ''
    const c = categories.find((x) => x.code === tpl.type_contrat_code)
    return c?.libelle ?? tpl.type_contrat_code
  }, [categories, tpl])
  const previewStats = useMemo(() => {
    const list = preview ?? []
    return {
      nb_variables: list.length,
      nb_vides_obligatoires: list.filter((v) => v.est_vide && v.obligatoire)
        .length,
      nb_auto: list.filter((v) => v.a_valeur_auto).length,
      nb_manuels: list.filter((v) => v.est_manuel).length,
    }
  }, [preview])
  const loadTemplate = async () => {
    if (!templateId) return
    setLoading(true)
    setError(null)
    try {
      const t = await templateGet(templateId)
      setTpl(t)
      setTexteDraft(t?.texte_avec_placeholders ?? '')
      setTexteDirty(false)
      setNomFichier(t?.nom ? `${t.nom}` : '')
    } catch (e: any) {
      setError(e?.message || 'Erreur lors du chargement du template.')
      setTpl(null)
    } finally {
      setLoading(false)
    }
  }
  const loadCategories = async () => {
    try {
      const res = await metaCategories()
      setCategories(toArray<MetaCategorie>(res?.categories ?? []))
    } catch {
      /* silencieux : simple résolution de libellé */
    }
  }
  useEffect(() => {
    if (templateId) {
      setPage('editeur')
      setPreview(null)
      setApercuHtml('')
      setOverrides({})
      setContrats([])
      setDocs([])
      setPositions([])
      setHist([])
      setVarPopover(null)
      setVarSearch('')
      setContratDetail(null)
      loadTemplate()
      loadCategories()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateId])
  const loadContrats = async () => {
    if (!employeId) {
      setContrats([])
      return
    }
    setContratsLoading(true)
    try {
      const res = await contratsEmploye(employeId)
      setContrats(toArray<ContratGenere>(res))
    } catch (e: any) {
      toast.error(e?.message || 'Erreur contrats')
    } finally {
      setContratsLoading(false)
    }
  }
  const loadDocs = async () => {
    if (!templateId) return
    setDocsLoading(true)
    try {
      const res = await templateDocuments(templateId)
      setDocs(toArray<TemplateDocument>(res?.documents ?? []))
    } catch (e: any) {
      toast.error(e?.message || 'Erreur documents')
    } finally {
      setDocsLoading(false)
    }
  }
  const loadPositions = async () => {
    if (!templateId) return
    setPositionsLoading(true)
    try {
      const res = await templateVariablesPositions(templateId)
      setPositions(toArray<VariablePosition>(res?.variables_positions ?? []))
    } catch (e: any) {
      toast.error(e?.message || 'Erreur positions')
    } finally {
      setPositionsLoading(false)
    }
  }
  const loadHist = async () => {
    if (!templateId) return
    setHistLoading(true)
    try {
      const res = await templateHistorique(templateId, 100)
      setHist(toArray<any>(res?.historique ?? []))
    } catch (e: any) {
      toast.error(e?.message || 'Erreur historique')
    } finally {
      setHistLoading(false)
    }
  }
  useEffect(() => {
    if (page === 'contrats') loadContrats()
    if (page === 'documents') loadDocs()
    if (page === 'positions') loadPositions()
    if (page === 'historique') loadHist()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page])
  /* ── Aperçu variables résolues (backend previsualiser) ────────── */
  const runPreview = async () => {
    if (!templateId) return
    if (!employeId) {
      toast.error('Sélectionnez un employé pour aperçu')
      return
    }
    setPreviewLoading(true)
    try {
      const ov = Object.keys(overrides).length ? overrides : undefined
      const data = await templatePrevisualiser(templateId, employeId, ov)
      setPreview(toArray<VariablePreview>(data))
    } catch (e: any) {
      toast.error(e?.message || 'Échec de la prévisualisation')
      setPreview(null)
    } finally {
      setPreviewLoading(false)
    }
  }
  /* ── Aperçu visuel : DOCX rempli (apercu-visuel) → HTML via mammoth ── */
  const runApercuVisuel = async () => {
    if (!templateId || !employeId) {
      toast.error('Sélectionnez un employé pour l’aperçu visuel')
      return
    }
    setApercuLoading(true)
    try {
      const { blob } = await templateApercuVisuel(
        templateId,
        employeId,
        Object.keys(overrides).length ? overrides : {},
      )
      if (blob.type.includes('html') || blob.type.includes('text')) {
        setApercuHtml(await blob.text())
      } else {
        const arrayBuffer = await blob.arrayBuffer()
        const result = await mammoth.convertToHtml({
          arrayBuffer,
        })
        setApercuHtml(result.value)
      }
    } catch (e: any) {
      toast.error(e?.message || 'Échec de l’aperçu visuel')
      setApercuHtml('')
    } finally {
      setApercuLoading(false)
    }
  }
  const ouvrirApercu = async () => {
    setPage('apercu')
    if (!employeId) return
    await runPreview()
  }
  /* ── Actions template ─────────────────────────────────────────── */
  const reanalyser = async () => {
    if (!templateId) return
    setBusy(true)
    const t = toast.loading('Ré-analyse LLM en cours…')
    try {
      await templateReanalyser(templateId)
      toast.success('Ré-analyse lancée', {
        id: t,
      })
      await loadTemplate()
      onChanged()
    } catch (e: any) {
      toast.error(e?.message || 'Échec de la ré-analyse', {
        id: t,
      })
    } finally {
      setBusy(false)
    }
  }
  const saveTexte = async () => {
    if (!templateId) return
    setBusy(true)
    const t = toast.loading('Enregistrement du texte…')
    try {
      await templateUpdateTexte(templateId, texteDraft)
      toast.success('Texte enregistré', {
        id: t,
      })
      setTexteDirty(false)
      await loadTemplate()
      onChanged()
    } catch (e: any) {
      toast.error(e?.message || 'Échec de l’enregistrement', {
        id: t,
      })
    } finally {
      setBusy(false)
    }
  }
  const supprimerTemplate = async () => {
    if (!templateId) return
    if (!window.confirm('Supprimer définitivement ce template ?')) return
    setBusy(true)
    const t = toast.loading('Suppression…')
    try {
      await templateDelete(templateId)
      toast.success('Template supprimé', {
        id: t,
      })
      onChanged()
      onClose()
    } catch (e: any) {
      toast.error(e?.message || 'Échec de la suppression', {
        id: t,
      })
    } finally {
      setBusy(false)
    }
  }
  const saveVariable = async (v: TemplateVariable) => {
    if (!templateId) return
    setBusy(true)
    const t = toast.loading('Mise à jour de la variable…')
    try {
      await templateUpdateVariable(templateId, v.id_variable, {
        label: v.label,
        description_front: v.description_front,
        groupe: v.groupe,
        hint_rh: v.hint_rh,
        source_mapping: v.source_mapping,
        type: v.type,
        obligatoire: v.obligatoire,
        valeur_defaut: v.valeur_defaut,
        format_date: v.format_date,
        options: v.options,
        sensible: v.sensible,
        ordre_affichage: v.ordre_affichage,
      })
      toast.success('Variable mise à jour', {
        id: t,
      })
      setEditVar(null)
      setVarPopover(null)
      await loadTemplate()
      onChanged()
    } catch (e: any) {
      toast.error(e?.message || 'Échec de la mise à jour', {
        id: t,
      })
    } finally {
      setBusy(false)
    }
  }
  /* ── Génération ───────────────────────────────────────────────── */
  const generer = async () => {
    if (!templateId || !employeId) return
    setBusy(true)
    const t = toast.loading('Génération du document…')
    try {
      const contrat = await templateGenererContrat(templateId, employeId, {
        overrides: Object.keys(overrides).length ? overrides : {},
        generer_pdf: genererPdf,
        sauvegarder: true,
      })
      toast.success('Document généré', {
        id: t,
      })
      onChanged()
      setPage('contrats')
      await loadContrats()
      if (contrat?.id) {
        const detail = await contratGet(contrat.id)
        setContratDetail(detail)
      }
    } catch (e: any) {
      toast.error(e?.message || 'Échec de la génération', {
        id: t,
      })
    } finally {
      setBusy(false)
    }
  }
  /* ── Contrats générés ─────────────────────────────────────────── */
  const openContratDetail = async (c: ContratGenere) => {
    try {
      const detail = await contratGet(c.id)
      setContratDetail(detail)
    } catch (e: any) {
      toast.error(e?.message || 'Erreur détail contrat')
    }
  }
  const doAttach = async () => {
    if (!attachTarget || !attachEmploye) return
    setBusy(true)
    const t = toast.loading('Rattachement du contrat à l’employé…')
    try {
      await contratAttacher(attachTarget.id, attachEmploye)
      toast.success('Contrat rattaché', {
        id: t,
      })
      setAttachTarget(null)
      setAttachEmploye('')
      await loadContrats()
    } catch (e: any) {
      toast.error(e?.message || 'Échec du rattachement', {
        id: t,
      })
    } finally {
      setBusy(false)
    }
  }
  const doDeleteContrat = async (c: ContratGenere) => {
    if (!window.confirm('Supprimer ce contrat généré ?')) return
    setBusy(true)
    const t = toast.loading('Suppression du contrat…')
    try {
      await contratDelete(c.id)
      toast.success('Contrat supprimé', {
        id: t,
      })
      if (contratDetail?.id === c.id) setContratDetail(null)
      await loadContrats()
    } catch (e: any) {
      toast.error(e?.message || 'Échec de la suppression', {
        id: t,
      })
    } finally {
      setBusy(false)
    }
  }
  const dl = async (fn: () => Promise<void>) => {
    try {
      await fn()
    } catch (e: any) {
      toast.error(e?.message || 'Téléchargement impossible')
    }
  }
  // Clic sur une variable (page Variables) → insère le jeton dans l'éditeur.
  const insertVariable = (v: TemplateVariable) => {
    setPage('editeur')
    requestAnimationFrame(() => {
      editorRef.current?.insertText(tokenFor(v))
      setTexteDirty(true)
    })
  }
  // Clic sur un jeton {{...}} dans l'éditeur → ouvre le détail de la variable en popover.
  const handleVariableTokenClick = (key: string, rect: DOMRect | null) => {
    const v = variables.find(
      (x) => x.placeholder === `{{${key}}}` || x.placeholder === key,
    )
    if (!v) {
      toast.error(`Variable inconnue : ${key}`)
      return
    }
    setVarPopover({
      variable: v,
      rect,
    })
  }
  if (!templateId) return null
  return (
    <div className="relative flex h-full flex-col">
      {/* En-tête */}
      <div className="border-b border-ink-200 bg-paper/95 backdrop-blur px-5 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display text-xl text-ink-900 truncate">
                {tpl?.nom || 'Template'}
              </h2>
              <StatutBadge statut={tpl?.statut} />
            </div>
            <p className="text-xs text-ink-500 mt-0.5 flex items-center gap-2 flex-wrap">
              {typeLibelle && (
                <span className="inline-flex items-center gap-1">
                  <Tag size={11} /> {typeLibelle}
                </span>
              )}
              {tpl?.fichier_nom_original && (
                <span className="tag">{tpl.fichier_nom_original}</span>
              )}
              <span>{variables.length} variable(s)</span>
              {tpl?.nb_variables_detectees != null && (
                <span>{tpl.nb_variables_detectees} détectée(s)</span>
              )}
              {tpl?.nb_variables_mappees != null && (
                <span>{tpl.nb_variables_mappees} mappée(s)</span>
              )}
            </p>
            {tpl?.erreur_analyse && (
              <p className="text-xs text-danger mt-1">{tpl.erreur_analyse}</p>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label="Fermer"
          >
            <X size={16} />
          </Button>
        </div>

        {/* Actions globales */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {page === 'editeur' && (
            <Button
              variant="accent"
              size="sm"
              onClick={saveTexte}
              loading={busy}
              disabled={!texteDirty}
            >
              <Save size={14} /> Enregistrer le texte
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={reanalyser}
            loading={busy}
          >
            <Sparkles size={14} /> Ré-analyser (LLM)
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              dl(async () => saveBlob(await templateDownloadModele(templateId)))
            }
          >
            <FileCode size={14} /> DOCX annoté
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              dl(async () =>
                saveBlob(await templateDownloadOriginal(templateId)),
              )
            }
          >
            <FileDown size={14} /> Original
          </Button>
          <Button variant="ghost" size="sm" onClick={loadTemplate}>
            <RefreshCw size={14} /> Rafraîchir
          </Button>
          <Button
            variant="danger"
            size="sm"
            className="ml-auto"
            onClick={supprimerTemplate}
            loading={busy}
          >
            <Trash2 size={14} /> Supprimer
          </Button>
        </div>

        {/* Navigation principale par pages (montée en haut) */}
        <div className="mt-2 flex items-center gap-1 overflow-x-auto border-t border-ink-100">
          <NavTab
            active={page === 'editeur'}
            onClick={() => setPage('editeur')}
            icon={Pencil}
          >
            Éditeur
          </NavTab>
          <NavTab active={page === 'apercu'} onClick={ouvrirApercu} icon={Eye}>
            Aperçu
          </NavTab>
          <NavTab
            active={page === 'generation'}
            onClick={() => setPage('generation')}
            icon={Wand2}
          >
            Génération
          </NavTab>
          <NavTab
            active={page === 'contrats'}
            onClick={() => setPage('contrats')}
            icon={FileSignature}
          >
            Contrats
          </NavTab>
      
          
        </div>
      </div>

      {/* Corps : une seule page plein écran à la fois */}
      <div className="flex-1 overflow-hidden bg-ink-50/30">
        {loading ? (
          <div className="p-5">
            <LoadingBlock label="Chargement du template…" />
          </div>
        ) : error ? (
          <div className="p-5">
            <EmptyState
              icon={X}
              title="Erreur"
              description={error}
              action={
                <Button variant="outline" onClick={loadTemplate}>
                  <RefreshCw size={14} /> Réessayer
                </Button>
              }
            />
          </div>
        ) : !tpl ? (
          <div className="p-5">
            <EmptyState
              icon={FileText}
              title="Introuvable"
              description="Aucun template recu."
            />
          </div>
        ) : (
          <div className="h-full overflow-y-auto">
            {/* ── PAGE ÉDITEUR ── */}
            {page === 'editeur' && (
              <div className="mx-auto max-w-5xl px-5 py-5 space-y-3">
                <p className="text-xs text-ink-500">
                  Document annoté — clique un jeton surligné{' '}
                  <span className="font-mono">{'{{VAR_NNN}}'}</span> dans le
                  texte pour ouvrir et éditer sa variable directement. Pour
                  insérer une nouvelle variable, va dans l’onglet{' '}
                  <button
                    type="button"
                    className="underline hover:text-ink-800"
                    onClick={() => setPage('variables')}
                  >
                    Variables
                  </button>
                  .
                </p>
                <RichTextEditor
                  ref={editorRef}
                  value={texteDraft}
                  onChange={(html) => {
                    setTexteDraft(html)
                    setTexteDirty(true)
                  }}
                  onVariableClick={handleVariableTokenClick}
                  placeholder="Texte annoté du template…"
                  minHeight={620}
                />
              </div>
            )}

            {/* ── PAGE APERÇU ── */}
            {page === 'apercu' && (
              <div className="mx-auto max-w-5xl px-5 py-5 space-y-3">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-end gap-3 flex-wrap">
                    <Field
                      label="Employé"
                      hint="Renseigne les valeurs depuis sa fiche"
                    >
                      <Select
                        value={employeId}
                        onChange={(e) => setEmployeId(e.target.value)}
                      >
                        <option value="">— Sans employé —</option>
                        {employes.map((e) => (
                          <option key={e.id} value={String(e.id)}>
                            {e.prenom} {e.nom} · {e.id}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={runPreview}
                      loading={previewLoading}
                    >
                      <RefreshCw size={14} /> Recalculer
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={runApercuVisuel}
                      loading={apercuLoading}
                    >
                      <Eye size={14} /> Aperçu visuel (DOCX)
                    </Button>
                  </div>
                  <div className="text-xs text-ink-500">
                    {preview && (
                      <>
                        {previewStats.nb_variables} variables ·{' '}
                        <span className="text-danger">
                          {previewStats.nb_vides_obligatoires} obligatoires
                          vides
                        </span>{' '}
                        · {previewStats.nb_auto} auto ·{' '}
                        {previewStats.nb_manuels} manuels
                      </>
                    )}
                  </div>
                </div>

                {previewLoading ? (
                  <LoadingBlock label="Calcul de l'aperçu…" />
                ) : !preview ? (
                  <EmptyState
                    icon={Eye}
                    title="Aucun aperçu"
                    description="Sélectionnez un employé et cliquez Recalculer."
                  />
                ) : (
                  <PreviewDocumentRendu
                    texte={tpl.texte_avec_placeholders ?? ''}
                    variables={preview}
                  />
                )}

                {/* Aperçu visuel DOCX rendu (apercu-visuel) */}
                {apercuLoading ? (
                  <LoadingBlock label="Rendu de l'aperçu visuel…" />
                ) : apercuHtml ? (
                  <div className="panel bg-paper min-h-[420px] px-8 py-10 shadow-inner">
                    <div className="label-micro mb-3">Aperçu visuel (DOCX)</div>
                    <div
                      className="font-serif text-sm leading-relaxed text-ink-900 whitespace-pre-wrap break-words"
                      style={{
                        fontFamily: 'Georgia, serif',
                        fontSize: 14,
                        lineHeight: 1.8,
                      }}
                      dangerouslySetInnerHTML={{
                        __html: apercuHtml,
                      }}
                    />
                  </div>
                ) : null}
              </div>
            )}

            {/* ── PAGE VARIABLES ── */}
            {page === 'variables' && (
              <div className="mx-auto max-w-6xl px-5 py-5 space-y-4">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="relative flex-1 min-w-[220px] max-w-md">
                    <Search
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400"
                    />
                    <Input
                      value={varSearch}
                      onChange={(e) => setVarSearch(e.target.value)}
                      placeholder="Rechercher une variable…"
                      className="pl-9"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={ouvrirApercu}
                      loading={previewLoading}
                    >
                      <Eye size={14} /> Aperçu
                    </Button>
                  </div>
                </div>

                {variablesFiltered.length === 0 ? (
                  <EmptyState
                    icon={Settings2}
                    title="Aucune variable"
                    description={
                      varSearch
                        ? 'Aucune variable ne correspond à votre recherche.'
                        : 'Aucune variable pour ce template.'
                    }
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {variablesFiltered.map((v) => {
                      const key = varKey(v)
                      return (
                        <div key={v.id_variable} className="panel p-3 bg-paper">
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              className="min-w-0 text-left group"
                              title="Insérer le jeton dans le document"
                              onClick={() => insertVariable(v)}
                            >
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-mono text-[11px] bg-ink-100 border border-ink-200 rounded px-1.5 py-0.5 text-ink-700 group-hover:bg-accent-50 group-hover:border-accent-300 group-hover:text-accent-700 transition-colors inline-flex items-center gap-1">
                                  <Plus size={10} /> {tokenFor(v)}
                                </span>
                                {v.type && (
                                  <span className="tag">{v.type}</span>
                                )}
                                {v.obligatoire && (
                                  <span className="tag !text-accent-700 !border-accent-300 !bg-accent-50">
                                    obligatoire
                                  </span>
                                )}
                                {v.sensible && (
                                  <span className="tag !text-red-700 !border-red-300 !bg-red-50">
                                    sensible
                                  </span>
                                )}
                              </div>
                              <div className="mt-1.5 font-medium text-ink-900">
                                {v.label || '—'}
                              </div>
                              {v.description_front && (
                                <div className="text-xs text-ink-500 mt-0.5 line-clamp-2">
                                  {v.description_front}
                                </div>
                              )}
                              <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-ink-500">
                                {v.groupe && <span>Groupe : {v.groupe}</span>}
                                {v.source_mapping && (
                                  <span>Mapping : {v.source_mapping}</span>
                                )}
                                {v.hint_rh && <span>Astuce : {v.hint_rh}</span>}
                              </div>
                            </button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setEditVar(v)}
                              aria-label="Éditer la variable"
                            >
                              <Settings2 size={14} />
                            </Button>
                          </div>

                          {/* Override (valeur forcée) */}
                          <div className="mt-3 border-t border-ink-200 pt-3">
                            <Field label="Valeur forcée (override)" hint={key}>
                              {v.options?.length ? (
                                <Select
                                  value={overrides[key] ?? ''}
                                  onChange={(e) =>
                                    setOverrides((o) => ({
                                      ...o,
                                      [key]: e.target.value,
                                    }))
                                  }
                                >
                                  <option value="">— défaut —</option>
                                  {v.options.map((opt) => (
                                    <option key={opt} value={opt}>
                                      {opt}
                                    </option>
                                  ))}
                                </Select>
                              ) : (
                                <Input
                                  value={overrides[key] ?? ''}
                                  placeholder={
                                    v.valeur_defaut ?? v.valeur_exemple ?? ''
                                  }
                                  onChange={(e) =>
                                    setOverrides((o) => ({
                                      ...o,
                                      [key]: e.target.value,
                                    }))
                                  }
                                />
                              )}
                            </Field>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ── PAGE GÉNÉRATION ── */}
            {page === 'generation' && (
              <div className="mx-auto max-w-3xl px-5 py-5 space-y-4">
                <Field
                  label="Employé"
                  hint="Obligatoire pour générer le document"
                  required
                >
                  <Select
                    value={employeId}
                    onChange={(e) => setEmployeId(e.target.value)}
                  >
                    <option value="">— Sélectionner un employé —</option>
                    {employes.map((e) => (
                      <option key={e.id} value={String(e.id)}>
                        {e.prenom} {e.nom} · {e.id}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label="Nom du fichier (optionnel)">
                  <Input
                    value={nomFichier}
                    onChange={(e) => setNomFichier(e.target.value)}
                    placeholder="document.docx"
                  />
                </Field>

                <label className="flex items-center gap-2 text-sm text-ink-700">
                  <input
                    type="checkbox"
                    checked={genererPdf}
                    onChange={(e) => setGenererPdf(e.target.checked)}
                    className="accent-accent-500"
                  />
                  Générer aussi le PDF
                </label>

                {variables.length > 0 && (
                  <div className="panel p-4 space-y-3 bg-paper">
                    <div className="label-micro">Valeurs (overrides)</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {variables.map((v) => {
                        const key = varKey(v)
                        return (
                          <Field
                            key={v.id_variable}
                            label={v.label || key}
                            hint={key}
                            required={v.obligatoire}
                          >
                            {v.options?.length ? (
                              <Select
                                value={overrides[key] ?? ''}
                                onChange={(e) =>
                                  setOverrides((o) => ({
                                    ...o,
                                    [key]: e.target.value,
                                  }))
                                }
                              >
                                <option value="">— défaut —</option>
                                {v.options.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </Select>
                            ) : (
                              <Input
                                value={overrides[key] ?? ''}
                                placeholder={
                                  v.valeur_defaut ?? v.valeur_exemple ?? ''
                                }
                                onChange={(e) =>
                                  setOverrides((o) => ({
                                    ...o,
                                    [key]: e.target.value,
                                  }))
                                }
                              />
                            )}
                          </Field>
                        )
                      })}
                    </div>
                  </div>
                )}

                <Button
                  variant="accent"
                  size="md"
                  onClick={generer}
                  loading={busy}
                  disabled={!employeId}
                  className="w-full"
                >
                  <Wand2 size={15} /> Générer le document
                </Button>
              </div>
            )}

            {/* ── PAGE CONTRATS GÉNÉRÉS (par employé) ── */}
            {page === 'contrats' && (
              <div className="mx-auto max-w-4xl px-5 py-5 space-y-3">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <Field label="Employé" hint="Liste ses contrats générés">
                    <Select
                      value={employeId}
                      onChange={(e) => {
                        setEmployeId(e.target.value)
                      }}
                    >
                      <option value="">— Sélectionner un employé —</option>
                      {employes.map((e) => (
                        <option key={e.id} value={String(e.id)}>
                          {e.prenom} {e.nom} · {e.id}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={loadContrats}
                    disabled={!employeId}
                  >
                    <RefreshCw size={14} /> Rafraîchir
                  </Button>
                </div>

                {!employeId ? (
                  <EmptyState
                    icon={FileSignature}
                    title="Sélectionnez un employé"
                    description="Les contrats générés sont listés par employé."
                  />
                ) : contratsLoading ? (
                  <LoadingBlock label="Chargement des contrats…" />
                ) : contrats.length === 0 ? (
                  <EmptyState
                    icon={FileSignature}
                    title="Aucun contrat"
                    description="Aucun contrat généré pour cet employé."
                  />
                ) : (
                  contrats.map((c) => (
                    <div key={c.id} className="panel p-4 bg-paper">
                      <div className="flex items-start justify-between gap-3">
                        <button
                          className="min-w-0 text-left"
                          onClick={() => openContratDetail(c)}
                        >
                          <div className="font-medium text-ink-900 truncate flex items-center gap-1">
                            {c.type_contrat_code || c.id}{' '}
                            <ChevronRight size={13} className="text-ink-400" />
                          </div>
                          <div className="text-[11px] text-ink-500 mt-0.5 flex flex-wrap gap-x-3">
                            {c.statut && <span>{c.statut}</span>}
                            {c.date_generation && (
                              <span>{c.date_generation}</span>
                            )}
                            <span>Employé : {c.employe_id}</span>
                            {c.a_docx && <span className="tag">DOCX</span>}
                            {c.a_pdf && <span className="tag">PDF</span>}
                          </div>
                        </button>
                      </div>

                      <div className="mt-3 flex items-center gap-1.5 flex-wrap">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={!c.id}
                          onClick={() =>
                            dl(async () =>
                              saveBlob(await contratDownloadDocx(c.id)),
                            )
                          }
                        >
                          <FileCode size={14} /> DOCX
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={!c.id}
                          onClick={() =>
                            dl(async () =>
                              saveBlob(await contratDownloadPdf(c.id)),
                            )
                          }
                        >
                          <FileText size={14} /> PDF
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setAttachTarget(c)
                            setAttachEmploye('')
                          }}
                        >
                          <Paperclip size={14} /> Rattacher
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          className="ml-auto"
                          onClick={() => doDeleteContrat(c)}
                        >
                          <Trash2 size={14} /> Supprimer
                        </Button>
                      </div>

                      {attachTarget?.id === c.id && (
                        <div className="mt-3 flex items-end gap-2 border-t border-ink-200 pt-3">
                          <Field label="Employé" className="flex-1">
                            <Select
                              value={attachEmploye}
                              onChange={(e) => setAttachEmploye(e.target.value)}
                            >
                              <option value="">— Sélectionner —</option>
                              {employes.map((e) => (
                                <option
                                  key={e.id}
                                  value={String(e.id)}
                                >
                                  {e.prenom} {e.nom} · {e.id}
                                </option>
                              ))}
                            </Select>
                          </Field>
                          <Button
                            variant="accent"
                            size="md"
                            onClick={doAttach}
                            loading={busy}
                            disabled={!attachEmploye}
                          >
                            <CheckCircle2 size={14} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="md"
                            onClick={() => setAttachTarget(null)}
                          >
                            <X size={14} />
                          </Button>
                        </div>
                      )}

                      {contratDetail?.id === c.id && (
                        <pre className="mt-3 text-[11px] font-mono text-ink-700 bg-ink-50 rounded-md p-3 overflow-x-auto">
                          {JSON.stringify(contratDetail, null, 2)}
                        </pre>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {/* ── PAGE DOCUMENTS DU TEMPLATE ── */}
            {page === 'documents' && (
              <div className="mx-auto max-w-4xl px-5 py-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="label-micro">
                    {docs.length} document(s) attaché(s)
                  </div>
                  <Button variant="ghost" size="sm" onClick={loadDocs}>
                    <RefreshCw size={14} /> Rafraîchir
                  </Button>
                </div>

                {docsLoading ? (
                  <LoadingBlock label="Chargement des documents…" />
                ) : docs.length === 0 ? (
                  <EmptyState
                    icon={Paperclip}
                    title="Aucun document"
                    description="Aucun document attaché à ce template."
                  />
                ) : (
                  docs.map((d, i) => (
                    <div key={`${d.type}-${i}`} className="panel p-4 bg-paper">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-medium text-ink-900 truncate">
                            {d.nom}
                          </div>
                          <div className="text-[11px] text-ink-500 mt-0.5 flex flex-wrap gap-x-3">
                            <span className="tag">{d.type}</span>
                            {d.taille != null && <span>{d.taille} octets</span>}
                          </div>
                        </div>
                        <a
                          href={d.url_download}
                          className="btn shrink-0 inline-flex items-center gap-1.5 text-sm"
                          target="_blank"
                          rel="noreferrer"
                        >
                          <Download size={14} /> Télécharger
                        </a>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* ── PAGE POSITIONS DES PLACEHOLDERS ── */}
            {page === 'positions' && (
              <div className="mx-auto max-w-4xl px-5 py-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="label-micro">
                    {positions.length} position(s) de placeholder
                  </div>
                  <Button variant="ghost" size="sm" onClick={loadPositions}>
                    <RefreshCw size={14} /> Rafraîchir
                  </Button>
                </div>

                {positionsLoading ? (
                  <LoadingBlock label="Chargement des positions…" />
                ) : positions.length === 0 ? (
                  <EmptyState
                    icon={MapPin}
                    title="Aucune position"
                    description="Aucune position de placeholder."
                  />
                ) : (
                  <div className="panel bg-paper overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-[11px] uppercase tracking-wider text-ink-500 border-b border-ink-200">
                          <th className="px-4 py-2 font-semibold">
                            Placeholder
                          </th>
                          <th className="px-4 py-2 font-semibold">Variable</th>
                          <th className="px-4 py-2 font-semibold">
                            Paragraphe
                          </th>
                          <th className="px-4 py-2 font-semibold">Run</th>
                          <th className="px-4 py-2 font-semibold">Début</th>
                          <th className="px-4 py-2 font-semibold">Fin</th>
                        </tr>
                      </thead>
                      <tbody>
                        {positions.map((p, i) => (
                          <tr
                            key={`${p.variable_id}-${i}`}
                            className="border-b border-ink-100 last:border-0"
                          >
                            <td className="px-4 py-2 font-mono text-[11px] text-ink-700">
                              {p.placeholder}
                            </td>
                            <td className="px-4 py-2 font-mono text-[11px] text-ink-500">
                              {p.variable_id}
                            </td>
                            <td className="px-4 py-2 text-ink-700">
                              {p.paragraph_index}
                            </td>
                            <td className="px-4 py-2 text-ink-700">
                              {p.run_index}
                            </td>
                            <td className="px-4 py-2 text-ink-700">
                              {p.start}
                            </td>
                            <td className="px-4 py-2 text-ink-700">{p.end}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* ── PAGE HISTORIQUE ── */}
            {page === 'historique' && (
              <div className="mx-auto max-w-3xl px-5 py-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="label-micro">{hist.length} entrée(s)</div>
                  <Button variant="ghost" size="sm" onClick={loadHist}>
                    <RefreshCw size={14} /> Rafraîchir
                  </Button>
                </div>

                {histLoading ? (
                  <LoadingBlock label="Chargement de l’historique…" />
                ) : hist.length === 0 ? (
                  <EmptyState
                    icon={History}
                    title="Aucun historique"
                    description="Aucune action enregistrée pour ce template."
                  />
                ) : (
                  <ol className="relative border-l border-ink-200 ml-2 space-y-4">
                    {hist.map((h, i) => (
                      <li key={h.id ?? i} className="ml-4">
                        <span className="absolute -left-[5px] mt-1.5 w-2.5 h-2.5 rounded-full bg-accent-500 border-2 border-paper" />
                        <div className="text-sm font-medium text-ink-900">
                          {h.action || 'Action'}
                        </div>
                        {h.detail && (
                          <div className="text-xs text-ink-600">{h.detail}</div>
                        )}
                        <div className="text-[11px] text-ink-400 mt-0.5 flex gap-3">
                          {(h.timestamp || h.date) && (
                            <span>{h.timestamp || h.date}</span>
                          )}
                          {h.acteur_id && <span>par {h.acteur_id}</span>}
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Édition d'une variable (modal complet) */}
      {editVar && (
        <VariableEditor
          variable={editVar}
          busy={busy}
          onClose={() => setEditVar(null)}
          onSave={saveVariable}
        />
      )}

      {/* Détail d'une variable (popover ancré au clic sur un jeton dans l'éditeur) */}
      {varPopover && (
        <DetailVariable
          templateId={templateId}
          variable={varPopover.variable}
          employes={employes}
          agentId={employeId}
          onAgentChange={setEmployeId}
          override={overrides[varKey(varPopover.variable)] ?? ''}
          onOverrideChange={(val) =>
            setOverrides((o) => ({
              ...o,
              [varKey(varPopover.variable)]: val,
            }))
          }
          busy={busy}
          onClose={() => setVarPopover(null)}
          onSave={saveVariable}
        />
      )}
    </div>
  )
}
function PreviewDocumentRendu({
  texte,
  variables,
}: {
  texte: string
  variables: VariablePreview[]
}) {
  // Version avec surlignage HTML pour les variables vides
  const renduHtml = useMemo(() => {
    let t = texte
    // Trier du plus long placeholder au plus court pour éviter les substitutions partielles
    const sorted = [...variables].sort(
      (a, b) => (b.placeholder?.length ?? 0) - (a.placeholder?.length ?? 0),
    )
    for (const v of sorted) {
      if (!v.placeholder) continue
      const val = v.valeur_finale || ''
      const escaped = val
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
      if (!val) {
        const color = v.obligatoire ? '#fecaca' : '#e5e7eb'
        const textColor = v.obligatoire ? '#991b1b' : '#6b7280'
        t = t
          .split(v.placeholder)
          .join(
            `<mark style="background:${color};color:${textColor};border-radius:3px;padding:0 2px;font-size:11px" title="${v.label}">${v.placeholder}</mark>`,
          )
      } else {
        t = t
          .split(v.placeholder)
          .join(
            `<span style="color:#166534;font-weight:500" title="${v.label}: ${val}">${escaped}</span>`,
          )
      }
    }
    return t
  }, [texte, variables])
  return (
    <div className="space-y-3">
      {/* Légende */}
      <div className="flex items-center gap-4 text-xs text-ink-500 flex-wrap">
        <span className="flex items-center gap-1">
          <mark
            style={{
              background: '#fecaca',
              color: '#991b1b',
              borderRadius: 3,
              padding: '0 4px',
            }}
          >
            {'{{VAR}}'}
          </mark>
          Obligatoire vide
        </span>
        <span className="flex items-center gap-1">
          <mark
            style={{
              background: '#e5e7eb',
              color: '#6b7280',
              borderRadius: 3,
              padding: '0 4px',
            }}
          >
            {'{{VAR}}'}
          </mark>
          Optionnel vide
        </span>
        <span
          className="flex items-center gap-1"
          style={{
            color: '#166534',
            fontWeight: 500,
          }}
        >
          Valeur remplie
        </span>
      </div>

      {/* Document rendu */}
      <div className="panel bg-paper min-h-[560px] px-8 py-10 shadow-inner">
        <div
          className="font-serif text-sm leading-relaxed text-ink-900 whitespace-pre-wrap break-words"
          dangerouslySetInnerHTML={{
            __html: renduHtml,
          }}
          style={{
            fontFamily: 'Georgia, serif',
            fontSize: 14,
            lineHeight: 1.8,
          }}
        />
      </div>

      {/* Tableau récap des variables vides obligatoires */}
      {variables.filter((v) => v.est_vide && v.obligatoire).length > 0 && (
        <div className="panel bg-paper p-4">
          <div className="label-micro mb-2 text-danger">
            Champs obligatoires manquants
          </div>
          <div className="space-y-1">
            {variables
              .filter((v) => v.est_vide && v.obligatoire)
              .map((v) => (
                <div
                  key={v.placeholder}
                  className="flex items-center gap-2 text-xs text-danger"
                >
                  <span className="font-mono bg-red-50 border border-red-200 rounded px-1">
                    {v.placeholder}
                  </span>
                  <span>{v.label}</span>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  )
}
