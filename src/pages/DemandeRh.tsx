import React, { useCallback, useEffect, useMemo, useState, useRef } from 'react'
import toast, { Toaster } from 'react-hot-toast'
import {
  Inbox,
  Layers,
  RefreshCw,
  Eye,
  FileText,
  FileCode,
  Download,
  Check,
  X,
  Loader2,
  CalendarDays,
  Clock,
  Tag,
  Paperclip,
  User,
  Briefcase,
  Building2,
  Send,
  Plus,
  Settings,
  FileSignature,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Field, Select } from '@/components/ui/Field'
import { LoadingBlock } from '@/components/ui/Loading'
import { toArray } from '@/components/components_prodac/ui/Helper'
import { SlidePanelLayout } from '@/components/components_prodac/ui/SlidePanelLayout'
import { StatutBadge } from '@/components/digitalaisation/DocSection'
import { getEmployes } from '@/lib/api_routes/emp_api'
import { documentTemplatesList, type Modele } from '@/lib/document_temp_api'
import {
  type CompteurWorkflow,
  type DemandeRHItem,
  type DemandeRHDetailOut,
  type ListeDemandesRHOut,
  type TypeDemandeInfo,
  type TypeDemandeRHEmiseInfo,
  type DemandeRHEmiseItem,
  type ListeDemandesRHEmisesOut,
  type ConfigTemplateOut,
  demandesRhTypes,
  listerDemandesRh,
  getDemandeRhDetail,
  getApercuDemandeRh,
  telechargerDocumentDemandeRh,
  telechargerJustificatifDemandeRh,
  traiterDemandeRh,
  saveBlob,
  getTypesDemandesRHEmises,
  creerDemandeRH,
  listerDemandesRHEmises,
  listerConfigTemplates,
  upsertConfigTemplate,
} from '@/lib/demande_rh_api'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

// ══════════════════════════════════════════════════════════════════
//  TYPES LOCAUX
// ══════════════════════════════════════════════════════════════════

type Employe = {
  id: string
  matricule?: string
  prenom?: string
  nom?: string
}

type OngletType = 'recues' | 'emises' | 'config'

const PANEL_WIDTH = 'min(56rem, 96vw)'

// ══════════════════════════════════════════════════════════════════
//  HELPERS
// ══════════════════════════════════════════════════════════════════

function normaliserEmployes(res: any): Employe[] {
  return toArray<any>(res).map((e: any) => ({
    id: String(e?.id ?? e?.matricule ?? ''),
    matricule: e?.matricule != null ? String(e.matricule) : undefined,
    prenom: e?.prenom,
    nom: e?.nom,
  }))
}

function fmtDate(v?: string | null): string {
  if (!v) return '—'
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return String(v)
  return d.toLocaleDateString(appLocale(), {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

// ══════════════════════════════════════════════════════════════════
//  COMPOSANTS DE BASE
// ══════════════════════════════════════════════════════════════════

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
  count?: number
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-2 px-4 h-10 rounded-md text-sm font-semibold transition-all border ${
        active
          ? 'bg-accent-50 border-accent-300 text-ink-900 shadow-flat'
          : 'bg-transparent border-transparent text-ink-500 hover:text-ink-800'
      }`}
    >
      {icon}
      {label}
      {typeof count === 'number' && (
        <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-md text-[11px] font-bold font-mono bg-ink-100 text-ink-600">
          {count}
        </span>
      )}
    </button>
  )
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode
  label: string
  value: React.ReactNode
}) {
  return (
    <div className="flex items-start gap-2 py-1.5">
      <span className="mt-0.5 text-ink-400">{icon}</span>
      <div className="min-w-0">
        <div className="text-[11px] uppercase tracking-wide text-ink-400 font-semibold">
          {label}
        </div>
        <div className="text-sm text-ink-800 break-words">{value}</div>
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════
//  APERÇU DOCUMENT
// ══════════════════════════════════════════════════════════════════

function ApercuDocument({
  demandeId,
  aDocument,
}: {
  demandeId: string
  aDocument: boolean
}) {
  const [state, setState] = useState<'loading' | 'ready' | 'empty' | 'error'>('loading')
  const [src, setSrc] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    if (!aDocument) {
      setState('empty')
      return
    }
    ;(async () => {
      setState('loading')
      try {
        const res = await getApercuDemandeRh(demandeId)
        if (!mounted.current) return
        setMessage(res.message ?? null)
        if (res.a_document && res.apercu_b64) {
          setSrc(`data:image/png;base64,${res.apercu_b64}`)
          setState('ready')
        } else {
          setState('empty')
        }
      } catch {
        if (!mounted.current) return
        setState('error')
      }
    })()
    return () => {
      mounted.current = false
    }
  }, [demandeId, aDocument])

  return (
    <div
      className="relative w-full bg-ink-50/50 border border-ink-200 rounded-md overflow-hidden"
      style={{ aspectRatio: '210 / 297', maxHeight: 340 }}
    >
      {state === 'ready' && src && (
        <img
          src={src}
          alt={tt("Aperçu du document")}
          className="absolute inset-0 h-full w-full object-contain"
        />
      )}
      {state === 'loading' && (
        <div className="absolute inset-0 flex items-center justify-center bg-ink-50/60">
          <Loader2 className="h-6 w-6 animate-spin text-ink-400" />
        </div>
      )}
      {state === 'empty' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center px-4">
          <FileText size={28} className="text-ink-300" />
          <span className="text-[11px] text-ink-500">{message || tt("Aucun document")}</span>
        </div>
      )}
      {state === 'error' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center px-4">
          <FileText size={28} className="text-ink-300" />
          <span className="text-[11px] text-ink-500">{tt("Aperçu indisponible")}</span>
        </div>
      )}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════
//  ONGLET REÇUES — Carte + Détail
// ══════════════════════════════════════════════════════════════════

function DemandeCard({
  demande,
  onOpen,
}: {
  demande: DemandeRHItem
  onOpen: () => void
}) {
  const nom = demande.employe_nom || demande.employe_id
  return (
    <div className="panel panel-hover overflow-hidden flex flex-col group animate-slide-up">
      <button
        onClick={onOpen}
        title={tt("Ouvrir la demande")}
        className="relative block w-full bg-ink-50/50 border-b border-ink-200 overflow-hidden text-start"
        style={{ aspectRatio: '210 / 297', maxHeight: 320 }}
      >
        <div className="absolute inset-0 overflow-hidden">
          <ApercuDocument demandeId={demande.id} aDocument={demande.a_template} />
        </div>
        <div className="absolute inset-0 flex items-center justify-center bg-ink-900/0 group-hover:bg-ink-900/25 transition-all opacity-0 group-hover:opacity-100">
          <span className="inline-flex items-center gap-1.5 px-3 h-9 rounded-md bg-white shadow-lift text-[12px] font-semibold text-ink-900">
            <Eye size={15} />{" "}{tt("Ouvrir")}</span>
        </div>
        <div className="absolute top-2 start-2">
          <span className="inline-flex items-center gap-1 px-2 h-6 rounded-md bg-white/95 shadow-flat text-[11px] font-mono font-bold text-ink-900">
            <Tag size={11} /> {demande.type_demande}
          </span>
        </div>
        <div className="absolute top-2 end-2">
          <StatutBadge statut={demande.statut} />
        </div>
      </button>

      <div className="p-3.5 flex flex-col gap-3 flex-1">
        <div className="min-w-0">
          <div className="font-medium text-ink-900 truncate">{demande.label}</div>
          <div className="text-[11px] text-ink-500 mt-0.5 flex items-center gap-1.5 truncate">
            <User size={11} /> {nom}
            {demande.employe_matricule ? ` · ${demande.employe_matricule}` : ''}
          </div>
          <div className="text-[11px] text-ink-500 mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
            <span className="inline-flex items-center gap-1">
              <Layers size={11} /> {demande.workflow}
            </span>
            <span className="inline-flex items-center gap-1">
              <CalendarDays size={11} /> {fmtDate(demande.date_debut)}
              {demande.date_fin ? ` → ${fmtDate(demande.date_fin)}` : ''}
            </span>
          </div>
          <div className="text-[11px] text-ink-500 mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
            <span className="inline-flex items-center gap-1">
              <Clock size={11} /> {demande.delai_rh_jours} j
            </span>
            {demande.justificatif_requis && (
              <span className="inline-flex items-center gap-1">
                <Paperclip size={11} />{" "}{tt("Justificatif requis")}</span>
            )}
          </div>
        </div>

        <div className="mt-auto">
          <Button onClick={onOpen} variant="outline" size="sm" className="w-full">
            <Eye size={14} />{" "}{tt("Ouvrir la demande")}</Button>
        </div>
      </div>
    </div>
  )
}

function DemandeDetailPanel({
  demandeId,
  onClose,
  onChanged,
}: {
  demandeId: string
  onClose: () => void
  onChanged: () => void
}) {
  const [detail, setDetail] = useState<DemandeRHDetailOut | null>(null)
  const [loading, setLoading] = useState(true)
  const [reponse, setReponse] = useState('')
  const [busy, setBusy] = useState(false)
  const mounted = useRef(true)

  const charger = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getDemandeRhDetail(demandeId)
      if (!mounted.current) return
      setDetail(res)
      setReponse(res.reponse ?? '')
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur chargement de la demande"))
    } finally {
      if (mounted.current) setLoading(false)
    }
  }, [demandeId])

  useEffect(() => {
    mounted.current = true
    charger()
    return () => {
      mounted.current = false
    }
  }, [charger])

  const dlJustificatif = async () => {
    const toastId = toast.loading(tt("Téléchargement du justificatif…"))
    try {
      const res = await telechargerJustificatifDemandeRh(demandeId)
      saveBlob(res)
      toast.success(tt("Justificatif téléchargé"), { id: toastId })
    } catch (e: any) {
      toast.error(e?.message || tt("Téléchargement impossible"), { id: toastId })
    }
  }

  const dl = async (format: 'docx' | 'pdf') => {
    const t = toast.loading(tt("Téléchargement…"))
    try {
      const res = await telechargerDocumentDemandeRh(demandeId, format)
      saveBlob(res)
      toast.success(tt("Document téléchargé"), { id: t })
    } catch (e: any) {
      toast.error(e?.message || tt("Téléchargement impossible"), { id: t })
    }
  }

  const traiter = async (action: 'approuver' | 'rejeter') => {
    setBusy(true)
    const t = toast.loading(action === 'approuver' ? tt("Approbation…") : tt("Rejet…"))
    try {
      const res = await traiterDemandeRh(demandeId, { action, reponse })
      toast.success(res.message || tt("Demande traitée"), { id: t })
      onChanged()
      await charger()
    } catch (e: any) {
      toast.error(e?.message || tt("Échec du traitement"), { id: t })
    } finally {
      if (mounted.current) setBusy(false)
    }
  }

  if (loading || !detail) {
    return (
      <div className="h-full flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-ink-200">
          <div className="label-micro flex items-center gap-2">
            <Inbox size={12} />{" "}{tt("Demande RH")}</div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X size={16} />
          </Button>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <LoadingBlock label={tt("Chargement…")} />
        </div>
      </div>
    )
  }

  const nom = detail.employe_nom || detail.employe_id
  const enAttente = detail.statut === 'en_attente'

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-start justify-between gap-3 px-6 py-4 border-b border-ink-200 bg-paper">
        <div className="min-w-0">
          <div className="label-micro flex items-center gap-2 mb-1">
            <Inbox size={12} />{" "}{tt("Demande RH · {{type_demande}}", { type_demande: detail.type_demande })}</div>
          <h2 className="font-display text-2xl text-ink-900 tracking-tight truncate">
            {detail.label}
          </h2>
          <div className="mt-1 flex items-center gap-2">
            <StatutBadge statut={detail.statut} />
            <span className="text-[11px] text-ink-500 inline-flex items-center gap-1">
              <Layers size={11} /> {detail.workflow}
            </span>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={onClose}>
          <X size={16} />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
        <section className="panel p-4">
          <div className="label-micro mb-2">{tt("Employé")}</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6">
            <InfoRow
              icon={<User size={14} />}
              label={tt("Nom")}
              value={`${nom}${detail.employe_matricule ? ` · ${detail.employe_matricule}` : ''}`}
            />
            <InfoRow icon={<Briefcase size={14} />} label={tt("Poste")} value={detail.employe_poste || '—'} />
            <InfoRow icon={<Building2 size={14} />} label={tt("Département")} value={detail.employe_departement || '—'} />
          </div>
        </section>

        <section className="panel p-4">
          <div className="label-micro mb-2">{tt("Détail")}</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6">
            {detail.justificatif_present && (
              <div className="mt-3 pt-3 border-t border-ink-150 col-span-2">
                <Button variant="outline" size="sm" onClick={dlJustificatif}>
                  <Paperclip size={14} />{" "}{tt("Télécharger le justificatif")}</Button>
              </div>
            )}
            <InfoRow icon={<CalendarDays size={14} />} label={tt("Date de début")} value={fmtDate(detail.date_debut)} />
            <InfoRow icon={<CalendarDays size={14} />} label={tt("Date de fin")} value={fmtDate(detail.date_fin)} />
            <InfoRow icon={<Clock size={14} />} label={tt("Délai RH")} value={`${detail.delai_rh_jours} jour(s)`} />
            <InfoRow
              icon={<Paperclip size={14} />}
              label={tt("Justificatif")}
              value={
                detail.justificatif_present
                  ? detail.justificatif_nom || 'Fichier joint'
                  : detail.justificatif_requis
                    ? 'Requis — non joint'
                    : 'Non requis'
              }
            />
          </div>
          {detail.description && (
            <div className="mt-3">
              <div className="text-[11px] uppercase tracking-wide text-ink-400 font-semibold mb-1">{tt("Description")}</div>
              <p className="text-sm text-ink-800 whitespace-pre-wrap">{detail.description}</p>
            </div>
          )}
          {detail.reponse && (
            <div className="mt-3">
              <div className="text-[11px] uppercase tracking-wide text-ink-400 font-semibold mb-1">{tt("Réponse enregistrée")}</div>
              <p className="text-sm text-ink-800 whitespace-pre-wrap">{detail.reponse}</p>
            </div>
          )}
        </section>

        {detail.solde_conge && (
          <section className="panel p-4">
            <div className="label-micro mb-2">{tt("Solde de congé")}</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6">
              {Object.entries(detail.solde_conge).map(([k, v]) => (
                <InfoRow
                  key={k}
                  icon={<Clock size={14} />}
                  label={k}
                  value={typeof v === 'object' ? JSON.stringify(v) : String(v ?? '—')}
                />
              ))}
            </div>
          </section>
        )}

        {detail.a_template && (
          <section className="panel p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="label-micro">{tt("Document")}</div>
              {detail.document_disponible && (
                <div className="flex items-center gap-1.5">
                  <Button variant="outline" size="sm" onClick={() => dl('docx')}>
                    <FileCode size={14} />{" "}{tt("DOCX")}</Button>
                  <Button variant="outline" size="sm" onClick={() => dl('pdf')}>
                    <Download size={14} />{" "}{tt("PDF")}</Button>
                </div>
              )}
            </div>
            <ApercuDocument demandeId={detail.id} aDocument={detail.document_disponible} />
          </section>
        )}
      </div>

      <div className="border-t border-ink-200 px-6 py-4 bg-paper space-y-3">
        <Field label={tt("Réponse")}>
          <textarea
            value={reponse}
            onChange={(e) => setReponse(e.target.value)}
            rows={2}
            placeholder={tt("Message adressé à l'employé (facultatif)…")}
            className="w-full rounded-md border border-ink-200 bg-white px-3 py-2 text-sm text-ink-800 outline-none focus:border-accent-400 resize-none"
          />
        </Field>
        <div className="flex items-center gap-2">
          <Button
            variant="accent"
            className="flex-1"
            loading={busy}
            disabled={!enAttente || busy}
            onClick={() => traiter('approuver')}
          >
            <Check size={16} />{" "}{tt("Approuver")}</Button>
          <Button
            variant="danger"
            className="flex-1"
            loading={busy}
            disabled={!enAttente || busy}
            onClick={() => traiter('rejeter')}
          >
            <X size={16} />{" "}{tt("Rejeter")}</Button>
        </div>
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════
//  ONGLET ÉMISES — section + modal création
// ══════════════════════════════════════════════════════════════════

function EmisesSection() {
  const [data, setData] = useState<ListeDemandesRHEmisesOut | null>(null)
  const [types, setTypes] = useState<Record<string, TypeDemandeRHEmiseInfo>>({})
  const [loading, setLoading] = useState(true)
  const [creerOpen, setCreerOpen] = useState(false)
  const [detailId, setDetailId] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const [d, t] = await Promise.all([
        listerDemandesRHEmises(),
        getTypesDemandesRHEmises(),
      ])
      setData(d)
      setTypes(t)
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur chargement"))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  if (loading) return <LoadingBlock label={tt("Chargement…")} />

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button variant="accent" onClick={() => setCreerOpen(true)}>
          <Plus size={16} />{" "}{tt("Créer une demande RH")}</Button>
      </div>

      {(data?.demandes ?? []).length === 0 ? (
        <section className="panel py-16 text-center">
          <Inbox size={24} className="text-ink-400 mx-auto mb-2" />
          <div className="text-sm text-ink-600">{tt("Aucune demande émise par le RH")}</div>
          <div className="text-[11px] text-ink-400 mt-1">{tt("Cliquez sur « Créer une demande RH » pour envoyer une demande à un employé.")}</div>
        </section>
      ) : (
        <section className="panel divide-y divide-ink-100">
          {data!.demandes.map((d) => (
            <div
              key={d.id}
              className="p-4 flex items-center justify-between gap-4 hover:bg-ink-50/40 transition-colors cursor-pointer"
              onClick={() => setDetailId(d.id)}
            >
              <div className="min-w-0 flex-1">
                <div className="font-medium text-ink-900 truncate">{d.objet}</div>
                <div className="text-[11px] text-ink-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                  <span className="inline-flex items-center gap-1">
                    <Layers size={11} /> {d.label}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <User size={11} /> {d.employe_nom}
                    {d.employe_matricule ? ` · ${d.employe_matricule}` : ''}
                  </span>
                  {d.date_limite_reponse && (
                    <span className="inline-flex items-center gap-1">
                      <Clock size={11} /> limite : {fmtDate(d.date_limite_reponse)}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <StatutBadge statut={d.statut} />
                <Eye size={14} className="text-ink-400" />
              </div>
            </div>
          ))}
        </section>
      )}

      {creerOpen && (
        <CreerDemandeRHModal
          types={types}
          onClose={() => setCreerOpen(false)}
          onCreated={() => {
            setCreerOpen(false)
            refresh()
          }}
        />
      )}

      {detailId && (
        <EmiseDetailModal demandeId={detailId} onClose={() => setDetailId(null)} />
      )}
    </div>
  )
}

function EmiseDetailModal({
  demandeId,
  onClose,
}: {
  demandeId: string
  onClose: () => void
}) {
  const [detail, setDetail] = useState<DemandeRHEmiseItem | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    listerDemandesRHEmises()
      .then((r) => {
        const found = r.demandes.find((x) => x.id === demandeId)
        setDetail(found || null)
      })
      .catch(() => setDetail(null))
      .finally(() => setLoading(false))
  }, [demandeId])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/40 p-4">
      <div className="bg-paper rounded-lg shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-display text-xl">{tt("Détail de la demande")}</h3>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X size={16} />
            </Button>
          </div>

          {loading ? (
            <LoadingBlock label={tt("Chargement…")} />
          ) : !detail ? (
            <div className="text-sm text-ink-500">{tt("Demande introuvable")}</div>
          ) : (
            <div className="space-y-3">
              <InfoRow icon={<Tag size={14} />} label={tt("Type")} value={detail.label} />
              <InfoRow icon={<User size={14} />} label={tt("Employé")} value={`${detail.employe_nom} · ${detail.employe_matricule}`} />
              <InfoRow icon={<FileText size={14} />} label={tt("Objet")} value={detail.objet} />
              <InfoRow icon={<Clock size={14} />} label={tt("Statut")} value={<StatutBadge statut={detail.statut} />} />
              {detail.date_limite_reponse && (
                <InfoRow icon={<CalendarDays size={14} />} label={tt("Limite de réponse")} value={fmtDate(detail.date_limite_reponse)} />
              )}
              {detail.reponse_employe && (
                <InfoRow icon={<FileText size={14} />} label={tt("Réponse de l'employé")} value={detail.reponse_employe} />
              )}
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <Button variant="ghost" onClick={onClose} className="flex-1">{tt("Fermer")}</Button>
          </div>
        </div>
      </div>
    </div>
  )
}

function CreerDemandeRHModal({
  types,
  onClose,
  onCreated,
}: {
  types: Record<string, TypeDemandeRHEmiseInfo>
  onClose: () => void
  onCreated: () => void
}) {
  const [employes, setEmployes] = useState<Employe[]>([])
  const [employeId, setEmployeId] = useState('')
  const [type, setType] = useState(Object.keys(types)[0] || 'justification_absence')
  const [objet, setObjet] = useState('')
  const [message, setMessage] = useState('')
  const [delai, setDelai] = useState(3)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    getEmployes(true)
      .then((r) => setEmployes(normaliserEmployes(r)))
      .catch(() => setEmployes([]))
  }, [])

  useEffect(() => {
    if (types[type]) setDelai(types[type].delai_defaut || 3)
  }, [type, types])

  const submit = async () => {
    if (!employeId || !objet || !message) {
      toast.error(tt("Employé, objet et message sont requis"))
      return
    }
    setBusy(true)
    const t = toast.loading(tt("Création…"))
    try {
      const res = await creerDemandeRH({
        employe_id: employeId,
        type_demande: type,
        objet,
        message,
        delai_reponse_jours: delai,
      })
      toast.success(
        res.a_document
          ? tt("Demande créée · document généré · email envoyé")
          : tt("Demande créée · email envoyé"),
        { id: t },
      )
      onCreated()
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur"), { id: t })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/40 p-4">
      <div className="bg-paper rounded-lg shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-display text-xl">{tt("Nouvelle demande RH")}</h3>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X size={16} />
            </Button>
          </div>

          <Field label={tt("Employé destinataire")}>
            <Select value={employeId} onChange={(e) => setEmployeId(e.target.value)}>
              <option value="">{tt("— Choisir —")}</option>
              {employes.map((e) => (
                <option key={e.id} value={e.id}>
                  {[e.prenom, e.nom].filter(Boolean).join(' ')}
                  {e.matricule ? ` · ${e.matricule}` : ''}
                </option>
              ))}
            </Select>
          </Field>

          <Field label={tt("Type de demande")}>
            <Select value={type} onChange={(e) => setType(e.target.value)}>
              {Object.entries(types).map(([code, info]) => (
                <option key={code} value={code}>
                  {info.label}
                </option>
              ))}
            </Select>
          </Field>

          <Field label={tt("Objet")}>
            <input
              value={objet}
              onChange={(e) => setObjet(e.target.value)}
              className="w-full h-10 rounded-md border border-ink-200 px-3 text-sm"
              placeholder={tt("Ex: Absence du 01/11/2026")}
            />
          </Field>

          <Field label={tt("Message")}>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={5}
              className="w-full rounded-md border border-ink-200 px-3 py-2 text-sm resize-none"
              placeholder={tt("Corps du message envoyé à l'employé…")}
            />
          </Field>

          <Field label={tt("Délai de réponse (jours)")}>
            <input
              type="number"
              value={delai}
              onChange={(e) => setDelai(parseInt(e.target.value) || 0)}
              className="w-full h-10 rounded-md border border-ink-200 px-3 text-sm"
              min={0}
            />
          </Field>

          <div className="flex gap-2 pt-2">
            <Button variant="ghost" onClick={onClose} className="flex-1">{tt("Annuler")}</Button>
            <Button variant="accent" onClick={submit} loading={busy} className="flex-1">
              <Send size={16} />{" "}{tt("Créer et envoyer")}</Button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════
//  ONGLET CONFIGURATION — templates par type de demande
// ══════════════════════════════════════════════════════════════════

function ConfigTemplatesSection() {
  const [typesRecues, setTypesRecues] = useState<Record<string, TypeDemandeInfo>>({})
  const [typesEmises, setTypesEmises] = useState<Record<string, TypeDemandeRHEmiseInfo>>({})
  const [templates, setTemplates] = useState<Modele[]>([])
  const [configs, setConfigs] = useState<ConfigTemplateOut[]>([])
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const [tr, te, tpl, c] = await Promise.all([
        demandesRhTypes(),
        getTypesDemandesRHEmises(),
        documentTemplatesList({ statut: 'ready' }),
        listerConfigTemplates(),
      ])
      setTypesRecues(tr || {})
      setTypesEmises(te || {})
      setTemplates(tpl || [])
      setConfigs(c || [])
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur chargement config"))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const save = async (type_demande: string, template_id: string | null, extra: any = {}) => {
    try {
      await upsertConfigTemplate(type_demande, { template_id, ...extra })
      const c = await listerConfigTemplates()
      setConfigs(c)
      toast.success(tt("Configuration enregistrée"))
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur"))
    }
  }

  if (loading) return <LoadingBlock label={tt("Chargement…")} />

  const groupes = [
    {
      titre: 'Demandes Employé → RH',
      sous_titre: 'Templates des documents générés lorsqu’un employé soumet une demande.',
      rows: Object.entries(typesRecues).map(([code, info]) => ({
        code,
        label: info.label,
        workflow: info.workflow,
      })),
    },
    {
      titre: 'Demandes RH → Employé',
      sous_titre: 'Templates des documents envoyés à un employé par le RH.',
      rows: Object.entries(typesEmises).map(([code, info]) => ({
        code,
        label: info.label,
        workflow: 'rh_emis',
      })),
    },
  ]

  return (
    <div className="space-y-6">
      <section className="panel p-4">
        <div className="label-micro mb-1 flex items-center gap-2">
          <Settings size={12} />{" "}{tt("Configuration")}</div>
        <p className="text-sm text-ink-600">{tt("Associez à chaque type de demande un template DOCX. Le RH pourra ainsi générer automatiquement les documents associés (lettres, attestations, demandes de justification, etc.).")}</p>
        <p className="text-[11px] text-ink-400 mt-1">{tt("Seuls les modèles au statut")}{" "}<span className="font-mono">ready</span>{" "}{tt("apparaissent. Aucun template associé = document texte simple sans pièce jointe.")}</p>
      </section>

      {groupes.map((g) => (
        <section key={g.titre} className="panel overflow-hidden">
          <div className="px-4 py-3 bg-ink-50 border-b border-ink-200">
            <div className="font-medium text-ink-900">{g.titre}</div>
            <div className="text-[11px] text-ink-500 mt-0.5">{g.sous_titre}</div>
          </div>
          {g.rows.length === 0 ? (
            <div className="p-6 text-center text-sm text-ink-500">{tt("Aucun type de demande dans ce groupe.")}</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-start text-ink-500 text-[11px] uppercase tracking-wide">
                  <th className="px-4 py-2 font-semibold">{tt("Type de demande")}</th>
                  <th className="px-4 py-2 font-semibold w-24">{tt("Workflow")}</th>
                  <th className="px-4 py-2 font-semibold">{tt("Template associé")}</th>
                </tr>
              </thead>
              <tbody>
                {g.rows.map(({ code, label, workflow }) => {
                  const cfg = configs.find((c) => c.type_demande === code)
                  return (
                    <tr key={code} className="border-t border-ink-100 hover:bg-ink-50/30">
                      <td className="px-4 py-2.5 align-top">
                        <div className="font-medium text-ink-900">{label}</div>
                        <div className="text-[11px] text-ink-400 font-mono">{code}</div>
                      </td>
                      <td className="px-4 py-2.5 align-top">
                        <span className="inline-flex items-center gap-1 text-[11px] text-ink-500">
                          <Layers size={11} /> {workflow}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 align-top">
                        <div className="flex items-center gap-2">
                          <select
                            value={cfg?.template_id ?? ''}
                            onChange={(e) => save(code, e.target.value || null)}
                            className="flex-1 h-9 rounded-md border border-ink-200 bg-white px-2 text-sm text-ink-800 outline-none focus:border-accent-400"
                          >
                            <option value="">{tt("— Aucun —")}</option>
                            {templates.map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.nom}
                                {t.categorie_document ? ` · ${t.categorie_document}` : ''}
                              </option>
                            ))}
                          </select>
                          {cfg?.template_id && (
                            <FileSignature size={14} className="text-accent-500 shrink-0" />
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </section>
      ))}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════
//  PAGE PRINCIPALE
// ══════════════════════════════════════════════════════════════════

export default function ManageDemandePage() {
  const [onglet, setOnglet] = useState<OngletType>('recues')

  // ─── État onglet "Reçues" ────────────────────────────────
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<ListeDemandesRHOut | null>(null)
  const [types, setTypes] = useState<Record<string, TypeDemandeInfo>>({})
  const [employes, setEmployes] = useState<Employe[]>([])
  const [filtreWorkflow, setFiltreWorkflow] = useState('')
  const [filtreStatut, setFiltreStatut] = useState('')
  const [filtreType, setFiltreType] = useState('')
  const [filtreEmploye, setFiltreEmploye] = useState('')
  const [du, setDu] = useState('')
  const [au, setAu] = useState('')
  const [openDemandeId, setOpenDemandeId] = useState<string | null>(null)

  const loadDemandes = useCallback(async () => {
    try {
      const res = await listerDemandesRh({
        workflow: filtreWorkflow || undefined,
        statut: filtreStatut || undefined,
        type_demande: filtreType || undefined,
        employe_id: filtreEmploye || undefined,
        du: du || undefined,
        au: au || undefined,
      })
      setData(res)
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur chargement des demandes"))
    }
  }, [filtreWorkflow, filtreStatut, filtreType, filtreEmploye, du, au])

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      await loadDemandes()
    } finally {
      setLoading(false)
    }
  }, [loadDemandes])

  useEffect(() => {
    demandesRhTypes()
      .then((res) => setTypes(res || {}))
      .catch(() => setTypes({}))
    getEmployes(true)
      .then((res) => setEmployes(normaliserEmployes(res)))
      .catch(() => setEmployes([]))
  }, [])

  useEffect(() => {
    if (onglet === 'recues') refresh()
  }, [refresh, onglet])

  const demandes = data?.demandes ?? []
  const compteurs = data?.compteurs_workflow ?? {}

  const statutsDispo = useMemo(() => {
    const set = new Set<string>()
    demandes.forEach((d) => {
      if (d.statut) set.add(String(d.statut))
    })
    return Array.from(set)
  }, [demandes])

  const totalToutesWorkflows = useMemo(
    () =>
      Object.values(compteurs).reduce(
        (acc: number, c: CompteurWorkflow) => acc + (c.total ?? 0),
        0,
      ),
    [compteurs],
  )

  const panelOpen = !!openDemandeId

  return (
    <div className="relative">
      <Toaster position="top-right" />

      <SlidePanelLayout.Content shift={panelOpen} width={PANEL_WIDTH}>
        <div className="space-y-6 pb-16 animate-fade-in">
          {/* HEADER */}
          <header className="relative panel overflow-hidden animate-slide-up bg-paper">
            <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />
            <div className="relative flex items-end justify-between gap-6 flex-wrap px-6 lg:px-8 py-6">
              <div>
                <div className="label-micro mb-3 flex items-center gap-2">
                  <Inbox size={12} />{" "}{tt("Ressources humaines · Demandes")}</div>
                <h1 className="font-display text-4xl md:text-5xl leading-[1.05] text-ink-900 tracking-tight">{tt("Gestion des demandes")}</h1>
                <p className="mt-2 max-w-xl text-sm text-ink-600">{tt("Consultez les demandes reçues, créez des demandes RH vers les employés, et configurez les templates par type.")}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {onglet === 'recues' && (
                  <Button variant="outline" onClick={refresh}>
                    <RefreshCw size={16} />{" "}{tt("Actualiser")}</Button>
                )}
              </div>
            </div>

            {/* Onglets principaux */}
            <div className="relative px-6 lg:px-8 pb-4 flex items-center gap-1 flex-wrap">
              <TabButton
                active={onglet === 'recues'}
                onClick={() => setOnglet('recues')}
                icon={<Inbox size={16} />}
                label={tt("Reçues")}
                count={totalToutesWorkflows}
              />
              <TabButton
                active={onglet === 'emises'}
                onClick={() => setOnglet('emises')}
                icon={<Send size={16} />}
                label={tt("Émises par le RH")}
              />
              <TabButton
                active={onglet === 'config'}
                onClick={() => setOnglet('config')}
                icon={<Settings size={16} />}
                label={tt("Configuration")}
              />
            </div>
          </header>

          {/* ═══ ONGLET REÇUES ═══ */}
          {onglet === 'recues' && (
            <>
              {/* Filtres */}
              <section className="panel p-4 flex flex-col lg:flex-row flex-wrap gap-3 items-stretch lg:items-end animate-slide-up">
                <Field label={tt("Type de demande")}>
                  <Select
                    className="w-56"
                    value={filtreType}
                    onChange={(e) => setFiltreType(e.target.value)}
                  >
                    <option value="">{tt("Tous les types")}</option>
                    {Object.entries(types).map(([code, info]) => (
                      <option key={code} value={code}>
                        {info.label || code}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label={tt("Statut")}>
                  <Select
                    className="w-44"
                    value={filtreStatut}
                    onChange={(e) => setFiltreStatut(e.target.value)}
                  >
                    <option value="">{tt("Tous les statuts")}</option>
                    {statutsDispo.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label={tt("Employé")}>
                  <Select
                    className="w-64"
                    value={filtreEmploye}
                    onChange={(e) => setFiltreEmploye(e.target.value)}
                  >
                    <option value="">{tt("Tous les employés")}</option>
                    {employes.map((e) => (
                      <option key={e.id} value={String(e.id)}>
                        {[e.prenom, e.nom].filter(Boolean).join(' ') || e.id}
                        {e.matricule ? ` · ${e.matricule}` : ''}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label={tt("Du")}>
                  <input
                    type="date"
                    value={du}
                    onChange={(e) => setDu(e.target.value)}
                    className="w-40 h-10 rounded-md border border-ink-200 bg-white px-3 text-sm text-ink-800 outline-none focus:border-accent-400"
                  />
                </Field>

                <Field label={tt("Au")}>
                  <input
                    type="date"
                    value={au}
                    onChange={(e) => setAu(e.target.value)}
                    className="w-40 h-10 rounded-md border border-ink-200 bg-white px-3 text-sm text-ink-800 outline-none focus:border-accent-400"
                  />
                </Field>

                <div className="text-xs text-ink-500 font-semibold lg:ms-auto self-end pb-2.5">
                  {`${data?.total ?? demandes.length} demande(s) · ${data?.en_attente ?? 0} en attente`}
                </div>
              </section>

              {/* Onglets workflow */}
              <div className="panel px-2 py-1 flex items-center gap-1 flex-wrap">
                <TabButton
                  active={filtreWorkflow === ''}
                  onClick={() => setFiltreWorkflow('')}
                  icon={<Layers size={16} />}
                  label={tt("Toutes")}
                  count={totalToutesWorkflows}
                />
                {Object.entries(compteurs).map(([wf, c]) => (
                  <TabButton
                    key={wf}
                    active={filtreWorkflow === wf}
                    onClick={() => setFiltreWorkflow(wf)}
                    icon={<Layers size={16} />}
                    label={wf}
                    count={c.total ?? 0}
                  />
                ))}
              </div>

              {/* Grille */}
              {loading ? (
                <LoadingBlock label={tt("Chargement…")} />
              ) : demandes.length === 0 ? (
                <section className="panel py-20 text-center animate-slide-up">
                  <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white border border-ink-200 shadow-raise mb-3">
                    <Inbox size={24} className="text-ink-400" />
                  </div>
                  <div className="text-sm text-ink-600 font-medium">{tt("Aucune demande")}</div>
                  <div className="text-[11px] text-ink-400 mt-1">{tt("Aucune demande ne correspond aux filtres sélectionnés.")}</div>
                </section>
              ) : (
                <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {demandes.map((d) => (
                    <DemandeCard
                      key={d.id}
                      demande={d}
                      onOpen={() => setOpenDemandeId(d.id)}
                    />
                  ))}
                </section>
              )}
            </>
          )}

          {/* ═══ ONGLET ÉMISES ═══ */}
          {onglet === 'emises' && <EmisesSection />}

          {/* ═══ ONGLET CONFIG ═══ */}
          {onglet === 'config' && <ConfigTemplatesSection />}
        </div>
      </SlidePanelLayout.Content>

      {/* Panneau détail demande reçue */}
      <SlidePanelLayout
        open={panelOpen}
        onClose={() => setOpenDemandeId(null)}
        width={PANEL_WIDTH}
        className="border-s border-ink-200 bg-paper !overflow-hidden"
      >
        {openDemandeId && (
          <DemandeDetailPanel
            demandeId={openDemandeId}
            onClose={() => setOpenDemandeId(null)}
            onChanged={loadDemandes}
          />
        )}
      </SlidePanelLayout>
    </div>
  )
}