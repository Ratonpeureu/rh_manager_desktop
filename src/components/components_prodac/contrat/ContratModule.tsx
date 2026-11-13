import React, { useEffect, useMemo, useState, useRef } from 'react'
import {
  FileSignature,
  UploadCloud,
  RefreshCw,
  Trash2,
  FileText,
  FileCode,
  Sparkles,
  Eye,
  Wand2,
  Settings2,
  Paperclip,
  X,
  ChevronRight,
  CheckCircle2,
  Printer,
  ShieldCheck,
  History,
  PenLine,
  Layers,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '../ui/Button'
import { Field, Input, Select, Textarea } from '../ui/Field'
import { EmptyState } from '../ui/Panel'
import { LoadingBlock } from '../ui/Loading'
import { Modal } from '../ui/Modal'
import { toArray } from '../ui/Helper'
import {
  contratsTemplatesList,
  contratsTemplateDetail,
  contratsTemplateScan,
  contratsTemplateValidate,
  contratsTemplateDelete,
  contratsParEmploye,
  contratsListAll,
  contratGenerer,
  contratsBatchGenerer,
  contratDownloadPdf,
  contratDownloadDocx,
  contratView,
  contratPrint,
  contratSigner,
  contratGetSignature,
  contratVerifyIntegrity,
  contratHistory,
  typeContratsList,
  typeContratCreate,
  typeContratGet,
  typeContratUpdate,
  typeContratDelete,
  contratsTaskStatus,
  contratDetail,
  TemplateContratItem,
  TemplateContratDetail,
  ContratListItem,
  ContratDetail,
  TypeContratOut,
} from '@/lib/api/contrat_api'
import { saveBlob } from '@/lib/api/templating_contrat_api'
import { createPortal } from 'react-dom'
import { tt } from '@/i18n/translate';

const CREATED_BY = 'web'

const STATUT_TEMPLATE_OPTIONS = [
  'pending',
  'analysing',
  'ready',
  'error',
]

const STATUT_CONTRAT_OPTIONS = [
  'brouillon',
  'genere',
  'signe_employe',
  'signe_rh',
  'signe',
  'archive',
]

/* FormSection — repris à l'identique du style AgentCreateForm */
function FormSection({
  step,
  eyebrow,
  title,
  icon: Icon,
  children,
  action,
}: {
  step: string
  eyebrow: string
  title: string
  icon: any
  children: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <section className="panel p-6 lg:p-7 animate-slide-up">
      <div className="flex items-center gap-3 mb-6">
        <div
          className="h-10 w-10 rounded-md flex items-center justify-center text-ink-900 shrink-0 shadow-raise relative"
          style={{
            background: 'linear-gradient(135deg, #E8F76B 0%, #C2DE0A 100%)',
            boxShadow:
              '0 1px 0 0 rgb(114 132 1 / 0.5), inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 2px 8px -2px rgb(164 189 1 / 0.4)',
          }}
        >
          <Icon className="h-[18px] w-[18px]" strokeWidth={2.4} />
          <span className="absolute -top-1.5 -end-1.5 h-5 w-5 rounded bg-ink-900 text-white text-[10px] font-mono font-bold flex items-center justify-center shadow-flat">
            {step}
          </span>
        </div>
        <div className="flex-1 section-rule mb-0 pb-3">
          <div className="label-micro mb-1">{eyebrow}</div>
          <h2 className="section-title text-2xl">{title}</h2>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children}
    </section>
  )
}

export interface ContratsModuleProps {
  /** Agent (matricule/id) auquel rattacher prévisualisation / génération / contrats. */
  agentId?: string
  /** Libellé d'affichage de l'agent courant (optionnel). */
  agentLabel?: string
}

/**
 * Module Contrats — couvre l'intégralité de l'API /api/contrats.
 * Conçu pour être inséré dans le formulaire CreateAgent (FormSection style).
 */
export function ContratsModule({
  agentId = '',
  agentLabel,
}: ContratsModuleProps) {
  const [templates, setTemplates] = useState<TemplateContratItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [fType, setFType] = useState('')
  const [fStatut, setFStatut] = useState('')

  const [detailId, setDetailId] = useState<string | null>(null)
  const [scanOpen, setScanOpen] = useState(false)
  const [typesOpen, setTypesOpen] = useState(false)

  // Types de contrat (pour filtres + upload)
  const [types, setTypes] = useState<TypeContratOut[]>([])

  // Contrats de l'employé (groupés par type)
  const [contratsParType, setContratsParType] = useState<
    Record<string, ContratListItem[]>
  >({})
  const [contratsLoading, setContratsLoading] = useState(false)

  const loadTypes = async () => {
    try {
      const res = await typeContratsList()
      setTypes(toArray<TypeContratOut>(res))
    } catch {
      setTypes([])
    }
  }

  const loadTemplates = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await contratsTemplatesList({
        type_contrat_code: fType || undefined,
        statut: fStatut || undefined,
      })
      setTemplates(toArray<TemplateContratItem>(res?.templates ?? res))
    } catch (e: any) {
      setError(
        e?.message || tt("Erreur lors du chargement des templates de contrats."),
      )
      setTemplates([])
    } finally {
      setLoading(false)
    }
  }

  const loadContrats = async () => {
    if (!agentId) {
      setContratsParType({})
      return
    }
    setContratsLoading(true)
    try {
      const res = await contratsParEmploye(agentId)
      setContratsParType(res?.contrats_par_type ?? {})
    } catch {
      setContratsParType({})
    } finally {
      setContratsLoading(false)
    }
  }

  useEffect(() => {
    loadTypes()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    loadTemplates()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fType, fStatut])

  useEffect(() => {
    loadContrats()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agentId])

  const dl = async (fn: () => Promise<{ blob: Blob; filename: string }>) => {
    try {
      const res = await fn()
      saveBlob(res)
    } catch (e: any) {
      toast.error(e?.message || tt("Téléchargement impossible"))
    }
  }

  const deleteTemplate = async (id: string) => {
    if (!window.confirm(tt("Archiver ce template de contrat ?"))) return
    const t = toast.loading(tt("Suppression…"))
    try {
      await contratsTemplateDelete(id)
      toast.success(tt("Template archivé"), { id: t })
      if (detailId === id) setDetailId(null)
      loadTemplates()
    } catch (e: any) {
      toast.error(e?.message || tt("Suppression impossible"), { id: t })
    }
  }

  const validateTemplate = async (id: string) => {
    const t = toast.loading(tt("Validation…"))
    try {
      await contratsTemplateValidate(id)
      toast.success(tt("Template validé"), { id: t })
      loadTemplates()
    } catch (e: any) {
      toast.error(e?.message || tt("Validation impossible"), { id: t })
    }
  }

  const contratsFlat = useMemo(
    () => Object.values(contratsParType).flat(),
    [contratsParType],
  )

  return createPortal(
    <>
      <FormSection
        step="C"
        eyebrow={tt("Contrats")}
        title={tt("Modèles de contrats")}
        icon={FileSignature}
        action={
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setTypesOpen(true)}
            >
              <Layers size={14} />{" "}{tt("Types")}</Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setScanOpen(true)}
            >
              <UploadCloud size={14} />{" "}{tt("Scanner un modèle")}</Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={loadTemplates}
            >
              <RefreshCw size={14} />{" "}{tt("Rafraîchir")}</Button>
          </div>
        }
      >
        {/* Filtres backend */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
          <Field label={tt("Type de contrat")}>
            <Select value={fType} onChange={(e) => setFType(e.target.value)}>
              <option value="">{tt("Tous les types")}</option>
              {types.map((t) => (
                <option key={t.code} value={t.code}>
                  {t.libelle || t.code}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={tt("Statut")}>
            <Select
              value={fStatut}
              onChange={(e) => setFStatut(e.target.value)}
            >
              <option value="">{tt("Tous les statuts")}</option>
              {STATUT_TEMPLATE_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        {loading ? (
          <LoadingBlock label={tt("Chargement des modèles…")} />
        ) : error ? (
          <EmptyState
            icon={X}
            title={tt("Erreur")}
            description={error}
            action={
              <Button variant="outline" onClick={loadTemplates}>
                <RefreshCw size={14} />{" "}{tt("Réessayer")}</Button>
            }
          />
        ) : templates.length === 0 ? (
          <EmptyState
            icon={FileSignature}
            title={tt("Aucun modèle de contrat")}
            description={tt("Scanne un modèle (image / PDF) pour démarrer.")}
            action={
              <Button variant="accent" onClick={() => setScanOpen(true)}>
                <UploadCloud size={16} />{" "}{tt("Scanner un modèle")}</Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {templates.map((tp) => (
              <div
                key={tp.id}
                className="panel p-4 flex flex-col gap-3 transition-all hover:shadow-raise-lg"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-display text-base text-ink-900 truncate">
                      {tp.nom}
                    </div>
                    <div className="text-[11px] text-ink-500 flex flex-wrap gap-x-2 mt-0.5">
                      {tp.type_contrat_code && (
                        <span className="tag">{tp.type_contrat_code}</span>
                      )}
                      {tp.statut && <span className="tag">{tp.statut}</span>}
                      <span>v{tp.version}</span>
                      {typeof tp.confiance_scan === 'number' && (
                        <span>{tt("{{round}}% scan", { round: Math.round(tp.confiance_scan * 100) })}</span>
                      )}
                    </div>
                  </div>
                </div>
                {tp.avertissements && tp.avertissements.length > 0 && (
                  <div className="text-[11px] text-accent-700">{tt("{{length}} avertissement(s)", { length: tp.avertissements.length })}</div>
                )}
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDetailId(tp.id)}
                  >
                    <Settings2 size={14} />{" "}{tt("Ouvrir")}</Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => validateTemplate(tp.id)}
                  >
                    <CheckCircle2 size={14} />{" "}{tt("Valider")}</Button>
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    className="ms-auto"
                    onClick={() => deleteTemplate(tp.id)}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </FormSection>

      {/* CONTRATS DE L'EMPLOYÉ */}
      <FormSection
        step="C2"
        eyebrow={tt("Dossier")}
        title={agentLabel ? tt("Contrats · {{agentLabel}}", { agentLabel }) : tt("Contrats de l’employé")}
        icon={FileText}
        action={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={loadContrats}
            disabled={!agentId}
          >
            <RefreshCw size={14} />{" "}{tt("Rafraîchir")}</Button>
        }
      >
        {!agentId ? (
          <EmptyState
            icon={FileText}
            title={tt("Employé non enregistré")}
            description={tt("Les contrats générés apparaîtront ici une fois l’agent créé.")}
          />
        ) : contratsLoading ? (
          <LoadingBlock label={tt("Chargement des contrats…")} />
        ) : contratsFlat.length === 0 ? (
          <EmptyState
            icon={FileText}
            title={tt("Aucun contrat")}
            description={tt("Aucun contrat généré pour cet employé.")}
          />
        ) : (
          <div className="space-y-5">
            {Object.entries(contratsParType).map(([type, liste]) => (
              <div key={type} className="space-y-2">
                <div className="label-micro">{type}</div>
                {liste.map((c) => (
                  <ContratRow
                    key={c.id}
                    contrat={c}
                    onChanged={loadContrats}
                  />
                ))}
              </div>
            ))}
          </div>
        )}
      </FormSection>

      {/* Détail / génération d'un template de contrat */}
      {detailId && (
        <ContratTemplateModal
          templateId={detailId}
          agentId={agentId}
          onClose={() => setDetailId(null)}
          onChanged={() => {
            loadTemplates()
            loadContrats()
          }}
        />
      )}

      {/* Scan d'un modèle */}
      {scanOpen && (
        <ScanContratModal
          types={types}
          onClose={() => setScanOpen(false)}
          onCreated={() => {
            loadTemplates()
            setScanOpen(false)
          }}
        />
      )}

      {/* Gestion des types de contrat */}
      {typesOpen && (
        <TypesContratModal
          onClose={() => setTypesOpen(false)}
          onChanged={loadTypes}
        />
      )}
    </>,
    document.body
  )
}

/* ── Ligne de contrat généré (download / view / print / signature / intégrité / historique / détail) ── */
function ContratRow({
  contrat,
  onChanged,
}: {
  contrat: ContratListItem
  onChanged: () => void
}) {
  const [detail, setDetail] = useState<ContratDetail | null>(null)
  const [busy, setBusy] = useState(false)
  const [signOpen, setSignOpen] = useState(false)

  const dl = async (fn: () => Promise<{ blob: Blob; filename: string }>) => {
    try {
      const res = await fn()
      saveBlob(res)
    } catch (e: any) {
      toast.error(e?.message || tt("Téléchargement impossible"))
    }
  }

  const view = async () => {
    try {
      const res = await contratView(contrat.id)
      const url = URL.createObjectURL(res.blob)
      window.open(url, '_blank', 'noopener,noreferrer')
      setTimeout(() => URL.revokeObjectURL(url), 60000)
    } catch (e: any) {
      toast.error(e?.message || tt("Aperçu impossible"))
    }
  }

  const print = async () => {
    const t = toast.loading(tt("Préparation impression…"))
    try {
      const res = await contratPrint(contrat.id)
      toast.success(res?.instructions || tt("Impression prête"), { id: t })
      if (res?.print_url) {
        window.open(res.print_url, '_blank', 'noopener,noreferrer')
      }
    } catch (e: any) {
      toast.error(e?.message || tt("Impression impossible"), { id: t })
    }
  }

  const verify = async () => {
    const t = toast.loading(tt("Vérification intégrité…"))
    try {
      const res = await contratVerifyIntegrity(contrat.id)
      if (res.is_valid) toast.success(res.message || tt("Intégrité valide"), { id: t })
      else toast.error(res.message || tt("Intégrité invalide"), { id: t })
    } catch (e: any) {
      toast.error(e?.message || tt("Vérification impossible"), { id: t })
    }
  }

  const showDetail = async () => {
    if (detail) {
      setDetail(null)
      return
    }
    setBusy(true)
    try {
      const res = await contratDetail(contrat.id)
      setDetail(res)
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur détail contrat"))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="panel p-3">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          className="min-w-0 text-start"
          onClick={showDetail}
          disabled={busy}
        >
          <div className="font-medium text-ink-900 truncate flex items-center gap-1">
            {contrat.type_contrat_code || contrat.id}{' '}
            <ChevronRight size={13} className="text-ink-400" />
          </div>
          <div className="text-[11px] text-ink-500 flex flex-wrap gap-x-3">
            {contrat.employe_nom && <span>{contrat.employe_nom}</span>}
            {contrat.statut && <span>{contrat.statut}</span>}
            {contrat.date_generation && <span>{contrat.date_generation}</span>}
            {contrat.a_signer && (
              <span className="text-accent-700">{tt("à signer")}</span>
            )}
          </div>
        </button>
        <div className="flex flex-wrap items-center gap-1.5 shrink-0 justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => dl(() => contratDownloadDocx(contrat.id))}
          >
            <FileCode size={14} />{" "}{tt("DOCX")}</Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => dl(() => contratDownloadPdf(contrat.id))}
          >
            <FileText size={14} />{" "}{tt("PDF")}</Button>
          <Button type="button" variant="ghost" size="sm" onClick={view}>
            <Eye size={14} />{" "}{tt("Voir")}</Button>
          <Button type="button" variant="ghost" size="sm" onClick={print}>
            <Printer size={14} />{" "}{tt("Imprimer")}</Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setSignOpen(true)}
          >
            <PenLine size={14} />{" "}{tt("Signer")}</Button>
          <Button type="button" variant="ghost" size="sm" onClick={verify}>
            <ShieldCheck size={14} />{" "}{tt("Intégrité")}</Button>
        </div>
      </div>

      {detail && (
        <div className="mt-3 space-y-3">
          <div className="text-[11px] text-ink-600 flex flex-wrap gap-x-3 gap-y-1">
            <span>{tt("PDF :")}{" "}{detail.has_pdf ? 'oui' : 'non'}</span>
            <span>{tt("DOCX :")}{" "}{detail.has_docx ? 'oui' : 'non'}</span>
            <span>{tt("Signé employé :")}{" "}{detail.has_signature_employe ? 'oui' : 'non'}
            </span>
            <span>{tt("Signé RH :")}{" "}{detail.has_signature_rh ? 'oui' : 'non'}</span>
            {detail.hash_contenu && <span>hash : {detail.hash_contenu}</span>}
          </div>
          <pre className="text-[11px] font-mono text-ink-700 bg-ink-50 rounded-md p-3 overflow-x-auto max-h-[320px] overflow-y-auto">
            {JSON.stringify(detail, null, 2)}
          </pre>
          <ContratHistoryBlock contratId={contrat.id} />
        </div>
      )}

      {signOpen && (
        <ContratSignerModal
          contratId={contrat.id}
          onClose={() => setSignOpen(false)}
          onSigned={() => {
            setSignOpen(false)
            onChanged()
          }}
        />
      )}
    </div>
  )
}

/* ── Historique d'un contrat ──────────────────────────────────────── */
function ContratHistoryBlock({ contratId }: { contratId: string }) {
  const [timeline, setTimeline] = useState<
    { event: string; date: string; actor: string }[] | null
  >(null)
  const [busy, setBusy] = useState(false)

  const load = async () => {
    setBusy(true)
    try {
      const res = await contratHistory(contratId)
      setTimeline(toArray(res?.timeline))
    } catch (e: any) {
      toast.error(e?.message || tt("Historique indisponible"))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <Button type="button" variant="ghost" size="sm" onClick={load} loading={busy}>
        <History size={14} />{" "}{tt("Historique")}</Button>
      {timeline && (
        <ul className="mt-2 space-y-1">
          {timeline.length === 0 ? (
            <li className="text-[11px] text-ink-500">{tt("Aucun événement.")}</li>
          ) : (
            timeline.map((ev, i) => (
              <li key={i} className="text-[11px] text-ink-600 flex gap-2">
                <span className="font-mono text-ink-400">{ev.date}</span>
                <span className="font-medium text-ink-900">{ev.event}</span>
                <span className="text-ink-500">{ev.actor}</span>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}

/* ── Signature d'un contrat ───────────────────────────────────────── */
function ContratSignerModal({
  contratId,
  onClose,
  onSigned,
}: {
  contratId: string
  onClose: () => void
  onSigned: () => void
}) {
  const [type, setType] = useState<'employe' | 'rh'>('employe')
  const [signatureB64, setSignatureB64] = useState('')
  const [dateSignature, setDateSignature] = useState('')
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const loadExisting = async () => {
    try {
      const res = await contratGetSignature(contratId, type)
      if (res?.signature_b64) setSignatureB64(res.signature_b64)
    } catch (e: any) {
      toast.error(e?.message || tt("Aucune signature existante"))
    }
  }

  const onFile = (f: File) => {
    const reader = new FileReader()
    reader.onload = () => setSignatureB64(String(reader.result || ''))
    reader.readAsDataURL(f)
  }

  const submit = async () => {
    if (!signatureB64) {
      toast.error(tt("Signature requise"))
      return
    }
    setBusy(true)
    const t = toast.loading(tt("Signature…"))
    try {
      await contratSigner(contratId, {
        type_signature: type,
        signature_b64: signatureB64,
        date_signature: dateSignature || undefined,
      })
      toast.success(tt("Contrat signé"), { id: t })
      onSigned()
    } catch (e: any) {
      toast.error(e?.message || tt("Signature impossible"), { id: t })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={tt("Signer le contrat")}
      subtitle={tt("Signature employé ou RH (base64)")}
      icon={PenLine}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            <X size={14} />{" "}{tt("Annuler")}</Button>
          <Button variant="accent" onClick={submit} loading={busy}>
            <PenLine size={14} />{" "}{tt("Signer")}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label={tt("Type de signature")}>
            <Select
              value={type}
              onChange={(e) => setType(e.target.value as 'employe' | 'rh')}
            >
              <option value="employe">employe</option>
              <option value="rh">rh</option>
            </Select>
          </Field>
          <Field label={tt("Date signature")} hint="optionnel">
            <Input
              type="date"
              value={dateSignature}
              onChange={(e) => setDateSignature(e.target.value)}
            />
          </Field>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) onFile(f)
          }}
        />
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileRef.current?.click()}
          >
            <UploadCloud size={14} />{" "}{tt("Image de signature")}</Button>
          <Button type="button" variant="ghost" size="sm" onClick={loadExisting}>
            <Eye size={14} />{" "}{tt("Charger l'existante")}</Button>
        </div>

        <Field label={tt("Signature (base64)")} required>
          <Textarea
            value={signatureB64}
            onChange={(e) => setSignatureB64(e.target.value)}
            placeholder={tt("data:image/png;base64,…")}
          />
        </Field>

        {signatureB64 && signatureB64.startsWith('data:image') && (
          <img
            src={signatureB64}
            alt={tt("Aperçu signature")}
            className="max-h-24 rounded border border-ink-200 bg-paper"
          />
        )}
      </div>
    </Modal>
  )
}

/* ── Scan modèle de contrat (route /templates/scan) ─────────────────── */
function ScanContratModal({
  types,
  onClose,
  onCreated,
}: {
  types: TypeContratOut[]
  onClose: () => void
  onCreated: () => void
}) {
  const [file, setFile] = useState<File | null>(null)
  const [nom, setNom] = useState('')
  const [type, setType] = useState(types[0]?.code ?? 'CDI')
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const submit = async () => {
    if (!file) {
      toast.error(tt("Sélectionne une image ou un PDF"))
      return
    }
    if (!nom.trim()) {
      toast.error(tt("Le nom est requis"))
      return
    }
    setBusy(true)
    const t = toast.loading(tt("Scan du modèle…"))
    try {
      const res = await contratsTemplateScan({
        type_contrat_code: type,
        nom_template: nom.trim(),
        file,
      })
      toast.success(res?.message || tt("Scan lancé — analyse en cours"), { id: t })
      onCreated()
    } catch (e: any) {
      toast.error(e?.message || tt("Échec du scan"), { id: t })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={tt("Scanner un modèle de contrat")}
      subtitle={tt("Image / PDF — analysé ")}
      icon={UploadCloud}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            <X size={14} />{" "}{tt("Annuler")}</Button>
          <Button variant="accent" onClick={submit} loading={busy}>
            <UploadCloud size={14} />{" "}{tt("Scanner")}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <input
          ref={fileRef}
          type="file"
          accept="image/*,application/pdf"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) {
              setFile(f)
              if (!nom) setNom(f.name.replace(/\.[^.]+$/, ''))
            }
          }}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="w-full rounded-xl border-2 border-dashed border-ink-300 bg-ink-50/40 hover:bg-ink-50 transition-colors p-6 text-center"
        >
          {file ? (
            <div className="flex items-center justify-center gap-3">
              <FileCode className="h-8 w-8 text-accent-600" />
              <div className="text-start">
                <div className="font-medium text-ink-900 truncate max-w-xs">
                  {file.name}
                </div>
                <div className="text-xs text-ink-500">{tt("{{toFixed}} Ko", { toFixed: (file.size / 1024).toFixed(0) })}</div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 text-ink-500">
              <UploadCloud className="h-8 w-8 text-ink-400" />
              <span className="text-sm">{tt("Cliquer pour choisir une image ou un PDF")}</span>
            </div>
          )}
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label={tt("Nom du modèle")} required>
            <Input
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              placeholder={tt("Nom du modèle")}
            />
          </Field>
          <Field label={tt("Type de contrat")}>
            <Select value={type} onChange={(e) => setType(e.target.value)}>
              {types.length === 0 ? (
                <option value="CDI">{tt("CDI")}</option>
              ) : (
                types.map((t) => (
                  <option key={t.code} value={t.code}>
                    {t.libelle || t.code}
                  </option>
                ))
              )}
            </Select>
          </Field>
        </div>
      </div>
    </Modal>
  )
}

/* ── Détail template contrat : détail, validation, génération ─────── */
function ContratTemplateModal({
  templateId,
  agentId,
  onClose,
  onChanged,
}: {
  templateId: string
  agentId: string
  onClose: () => void
  onChanged: () => void
}) {
  const [tpl, setTpl] = useState<TemplateContratDetail | null>(null)
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [tab, setTab] = useState<'detail' | 'generation'>('detail')

  // Génération
  const [donneesStr, setDonneesStr] = useState('{}')
  const [genererResult, setGenererResult] = useState<any>(null)

  const load = async () => {
    setLoading(true)
    try {
      const res = await contratsTemplateDetail(templateId)
      setTpl(res)
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur chargement template"))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateId])

  const validate = async () => {
    setBusy(true)
    const t = toast.loading(tt("Validation…"))
    try {
      await contratsTemplateValidate(templateId)
      toast.success(tt("Template validé"), { id: t })
      await load()
      onChanged()
    } catch (e: any) {
      toast.error(e?.message || tt("Validation impossible"), { id: t })
    } finally {
      setBusy(false)
    }
  }

  const parseDonnees = (): Record<string, any> | null => {
    const raw = donneesStr.trim()
    if (!raw) return {}
    try {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object') return parsed
      toast.error(tt("Les données personnalisées doivent être un objet JSON"))
      return null
    } catch {
      toast.error(tt("JSON invalide dans les données personnalisées"))
      return null
    }
  }

  const generer = async () => {
    if (!agentId) {
      toast.error(tt("Un employé est requis pour générer le contrat"))
      return
    }
    const donnees = parseDonnees()
    if (donnees === null) return
    setBusy(true)
    const t = toast.loading(tt("Génération du contrat…"))
    try {
      const res = await contratGenerer(agentId, {
        template_id: templateId,
        donnees_personnalisees: Object.keys(donnees).length ? donnees : undefined,
      })
      setGenererResult(res)
      toast.success(res?.message || tt("Génération lancée"), { id: t })
      onChanged()
    } catch (e: any) {
      toast.error(e?.message || tt("Échec de la génération"), { id: t })
    } finally {
      setBusy(false)
    }
  }

  const TabBtn = ({
    id,
    icon: Icon,
    label,
  }: {
    id: typeof tab
    icon: any
    label: string
  }) => (
    <button
      type="button"
      onClick={() => setTab(id)}
      className={`inline-flex items-center gap-1.5 px-3 h-9 rounded-md text-sm font-medium border transition-colors ${tab === id ? 'bg-ink-900 text-white border-ink-900' : 'bg-paper text-ink-600 border-ink-200 hover:bg-ink-100'}`}
    >
      <Icon size={14} /> {label}
    </button>
  )

  return (
    <Modal
      open
      onClose={onClose}
      title={tpl?.nom || tt("Modèle de contrat")}
      subtitle={`${tpl?.type_contrat_code ?? ''}${tpl?.statut ? ' · ' + tpl.statut : ''}${tpl ? ' · v' + tpl.version : ''}`}
      icon={FileSignature}
      wide
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            <X size={14} />{" "}{tt("Fermer")}</Button>
          {tab === 'detail' && (
            <Button variant="accent" onClick={validate} loading={busy}>
              <CheckCircle2 size={14} />{" "}{tt("Valider le template")}</Button>
          )}
          {tab === 'generation' && (
            <Button
              variant="accent"
              onClick={generer}
              loading={busy}
              disabled={!agentId}
            >
              <Wand2 size={14} />{" "}{tt("Générer le contrat")}</Button>
          )}
        </>
      }
    >
      {loading ? (
        <LoadingBlock label={tt("Chargement…")} />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <TabBtn id="detail" icon={FileText} label={tt("Détail")} />
            <TabBtn id="generation" icon={Wand2} label={tt("Génération")} />
          </div>

          {tab === 'detail' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="panel p-3">
                  <div className="label-micro mb-1">{tt("Confiance scan")}</div>
                  <div className="text-ink-900 font-medium">
                    {typeof tpl?.confiance_scan === 'number'
                      ? `${Math.round(tpl.confiance_scan * 100)}%`
                      : '—'}
                  </div>
                </div>
                <div className="panel p-3">
                  <div className="label-micro mb-1">{tt("Pages")}</div>
                  <div className="text-ink-900 font-medium">
                    {tpl?.nb_pages ?? '—'}
                  </div>
                </div>
                <div className="panel p-3">
                  <div className="label-micro mb-1">{tt("Créé par")}</div>
                  <div className="text-ink-900 font-medium">
                    {tpl?.created_by ?? '—'}
                  </div>
                </div>
                <div className="panel p-3">
                  <div className="label-micro mb-1">{tt("Validé par")}</div>
                  <div className="text-ink-900 font-medium">
                    {tpl?.validated_by ?? '—'}
                  </div>
                </div>
              </div>

              {tpl?.avertissements && tpl.avertissements.length > 0 && (
                <div className="rounded-md border border-accent-300 bg-accent-50 px-3 py-2 text-xs text-accent-700">
                  <ul className="list-disc ps-4 space-y-0.5">
                    {tpl.avertissements.map((a, i) => (
                      <li key={i}>{a}</li>
                    ))}
                  </ul>
                </div>
              )}

              {tpl?.notes_scan && (
                <Field label={tt("Notes du scan")}>
                  <pre className="text-[12px] font-mono text-ink-700 bg-ink-50 rounded-md p-3 overflow-x-auto whitespace-pre-wrap">
                    {tpl.notes_scan}
                  </pre>
                </Field>
              )}

              <Field label={tt("Champs détectés")}>
                <pre className="text-[12px] font-mono text-ink-700 bg-ink-50 rounded-md p-3 overflow-x-auto max-h-[300px] overflow-y-auto">
                  {JSON.stringify(tpl?.champs_detectes ?? {}, null, 2)}
                </pre>
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label={tt("Éléments graphiques")}>
                  <pre className="text-[12px] font-mono text-ink-700 bg-ink-50 rounded-md p-3 overflow-x-auto max-h-[220px] overflow-y-auto">
                    {JSON.stringify(tpl?.elements_graphiques ?? {}, null, 2)}
                  </pre>
                </Field>
                <Field label={tt("Style info")}>
                  <pre className="text-[12px] font-mono text-ink-700 bg-ink-50 rounded-md p-3 overflow-x-auto max-h-[220px] overflow-y-auto">
                    {JSON.stringify(tpl?.style_info ?? {}, null, 2)}
                  </pre>
                </Field>
              </div>

              <Field label={tt("Auto-fill config")}>
                <pre className="text-[12px] font-mono text-ink-700 bg-ink-50 rounded-md p-3 overflow-x-auto max-h-[220px] overflow-y-auto">
                  {JSON.stringify(tpl?.auto_fill_config ?? {}, null, 2)}
                </pre>
              </Field>
            </div>
          )}

          {tab === 'generation' && (
            <div className="space-y-4">
              <div className="rounded-md border border-ink-200 bg-ink-50/60 px-3 py-2 text-xs text-ink-600">{tt("Employé cible :")}{" "}<span className="font-semibold text-ink-900">
                  {agentId || tt("— aucun —")}
                </span>
                {!agentId &&
                  tt(" (enregistre l’agent d’abord pour générer)")}
              </div>

              <Field
                label={tt("Données personnalisées")}
                hint={tt("Données personnels")}
              >
                <Textarea
                  value={donneesStr}
                  onChange={(e) => setDonneesStr(e.target.value)}
                  placeholder={tt("{ \"cle\": \"valeur\" }")}
                  className="font-mono text-[12px]"
                />
              </Field>

              {genererResult && (
                <div className="space-y-2">
                  <div className="rounded-md border border-ink-200 bg-ink-50/60 px-3 py-2 text-xs text-ink-600 flex items-center gap-2">
                    <CheckCircle2 size={14} className="text-accent-600" />
                    <span>{tt("Tâche :")}{" "}{genererResult.task_id || '—'} —{' '}
                      {genererResult.estimated_duration || ''}
                    </span>
                  </div>
                  <pre className="text-[12px] font-mono text-ink-700 bg-ink-50 rounded-md p-3 overflow-x-auto">
                    {JSON.stringify(genererResult, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}

/* ── Gestion des types de contrat (CRUD /types) ───────────────────── */
function TypesContratModal({
  onClose,
  onChanged,
}: {
  onClose: () => void
  onChanged: () => void
}) {
  const [types, setTypes] = useState<TypeContratOut[]>([])
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)

  // Formulaire création / édition
  const [editCode, setEditCode] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [libelle, setLibelle] = useState('')
  const [description, setDescription] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const res = await typeContratsList()
      setTypes(toArray<TypeContratOut>(res))
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur chargement des types"))
      setTypes([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const resetForm = () => {
    setEditCode(null)
    setCode('')
    setLibelle('')
    setDescription('')
  }

  const editType = (t: TypeContratOut) => {
    setEditCode(t.code)
    setCode(t.code)
    setLibelle(t.libelle)
    setDescription(t.description)
  }

  const submit = async () => {
    if (!code.trim() || !libelle.trim()) {
      toast.error(tt("Code et libellé requis"))
      return
    }
    setBusy(true)
    const t = toast.loading(editCode ? tt("Mise à jour…") : tt("Création…"))
    try {
      if (editCode) {
        await typeContratUpdate(editCode, {
          libelle: libelle.trim(),
          description: description.trim(),
        })
        toast.success(tt("Type mis à jour"), { id: t })
      } else {
        await typeContratCreate({
          code: code.trim(),
          libelle: libelle.trim(),
          description: description.trim() || undefined,
        })
        toast.success(tt("Type créé"), { id: t })
      }
      resetForm()
      await load()
      onChanged()
    } catch (e: any) {
      toast.error(e?.message || tt("Échec"), { id: t })
    } finally {
      setBusy(false)
    }
  }

  const remove = async (c: string) => {
    if (!window.confirm(tt("Supprimer le type \"{{c}}\" ?", { c }))) return
    const t = toast.loading(tt("Suppression…"))
    try {
      await typeContratDelete(c)
      toast.success(tt("Type supprimé"), { id: t })
      if (editCode === c) resetForm()
      await load()
      onChanged()
    } catch (e: any) {
      toast.error(e?.message || tt("Suppression impossible"), { id: t })
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={tt("Types de contrat")}
      subtitle={tt("Configuration des catégories de contrats")}
      icon={Layers}
      wide
      footer={
        <Button variant="outline" onClick={onClose} disabled={busy}>
          <X size={14} />{" "}{tt("Fermer")}</Button>
      }
    >
      <div className="space-y-5">
        {/* Formulaire */}
        <div className="panel p-4 space-y-3">
          <div className="label-micro">
            {editCode ? tt("Éditer · {{editCode}}", { editCode }) : tt("Nouveau type")}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label={tt("Code")} required>
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder={tt("CDI")}
                disabled={!!editCode}
              />
            </Field>
            <Field label={tt("Libellé")} required>
              <Input
                value={libelle}
                onChange={(e) => setLibelle(e.target.value)}
                placeholder={tt("Contrat à durée indéterminée")}
              />
            </Field>
          </div>
          <Field label={tt("Description")}>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </Field>
          <div className="flex items-center gap-2">
            <Button variant="accent" onClick={submit} loading={busy}>
              {editCode ? <CheckCircle2 size={14} /> : <Wand2 size={14} />}{' '}
              {editCode ? tt("Mettre à jour") : tt("Créer")}
            </Button>
            {editCode && (
              <Button variant="ghost" onClick={resetForm} disabled={busy}>
                <X size={14} />{" "}{tt("Annuler")}</Button>
            )}
          </div>
        </div>

        {/* Liste */}
        {loading ? (
          <LoadingBlock label={tt("Chargement des types…")} />
        ) : types.length === 0 ? (
          <EmptyState
            icon={Layers}
            title={tt("Aucun type")}
            description={tt("Crée un premier type de contrat.")}
          />
        ) : (
          <div className="space-y-2">
            {types.map((t) => (
              <div
                key={t.code}
                className="panel p-3 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-[11px] bg-ink-100 border border-ink-200 rounded px-1.5 py-0.5 text-ink-700">
                      {t.code}
                    </span>
                    {!t.actif && <span className="tag">inactif</span>}
                  </div>
                  <div className="mt-1 font-medium text-ink-900">
                    {t.libelle}
                  </div>
                  {t.description && (
                    <div className="text-xs text-ink-500">{t.description}</div>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => editType(t)}
                  >
                    <Settings2 size={14} />{" "}{tt("Éditer")}</Button>
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() => remove(t.code)}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  )
}