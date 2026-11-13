import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Gavel,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Search,
  ShieldAlert,
  Scale,
  CheckCircle2,
  Ban,
  MessageSquareWarning,
  AlertTriangle,
  FileText,
  Download,
  Eye,
  Upload,
  Settings2,
  Copy,
  ListChecks,
  X,
  ChevronDown,
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  discSanctionsList,
  discSanctionCreer,
  discSanctionDetail,
  discSanctionAnnuler,
  discSanctionMarquerAppliquee,
  discSanctionRecoursDecider,
  discConfigDocumentsList,
  discConfigDocumentSet,
  discConfigDocumentDelete,
  discSanctionDocument,
  discSanctionRegenererDocument,
  discSaveBlob,
  type SanctionAppliquee,
  type SanctionData,
  type SanctionDirectePayload,
  type DeciderRecoursPayload,
  type ConfigDocuments,
  type LigneConfigDocument,
  type ObjetDisciplinaire,
} from '@/lib/api_routes/displinaire_api'
// ⚠ ADAPTE ce chemin : c'est le fichier de ton API "documents-generes" (templater)
import {
  documentTemplatesList,
  documentTemplateUpload,
  documentSources,
  type Modele,
  type SourceCatalogue,
} from '@/lib/document_temp_api'
import { getEmployes } from '@/lib/api_routes/emp_api'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Field } from '@/components/ui/Field'
import { LoadingBlock, Spinner } from '@/components/ui/Spinner'
import {
  currentPeriode,
  formatFcfa,
  formatNum,
  shortDate,
  sanctionTypeLabel,
  TYPES_SANCTION,
  MODES_RETENUE,
  STATUTS_SANCTION,
  PageHeader,
  Counter,
  EmptyState,
  ModalShell,
} from '@/components/Helper'
import { tt } from '@/i18n/translate';

/* ════════════════════════════════════════════════════════════════════════
   SANCTIONS — liste · détail · création · modèles de documents
   ════════════════════════════════════════════════════════════════════════ */

type Onglet = 'sanctions' | 'modeles'

/* Styles d'état sélectionné (DA : jaune accent, aplat — pas de dégradé) */
const ACTIVE_STYLE: React.CSSProperties = { background: '#FFF8D6', borderColor: '#F5C518' }
const IDLE_STYLE: React.CSSProperties = { background: '#FFFFFF', borderColor: '#D9D6C6' }

const STATUT_LABELS: Record<string, string> = {
  notifiee: 'Notifiée',
  en_attente_paie: 'En attente paie',
  appliquee: 'Appliquée',
  annulee: 'Annulée',
}

/* ─── Téléchargement / aperçu d'un document de sanction ─── */
async function telechargerDocSanction(id: string, format: 'pdf' | 'docx') {
  try {
    discSaveBlob(await discSanctionDocument(id, format))
  } catch (e: any) {
    toast.error(e?.message ?? tt("Document indisponible"))
  }
}

async function apercuDocSanction(id: string) {
  try {
    const b = await discSanctionDocument(id, 'pdf')
    const url = URL.createObjectURL(b.blob)
    window.open(url, '_blank')
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  } catch (e: any) {
    toast.error(e?.message ?? tt("Aperçu indisponible"))
  }
}

/* ─── Primitives de mise en page ─── */
function StepTitle({ n, title, hint }: { n: number; title: string; hint?: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink-900 font-mono text-[11px] font-bold text-white">
        {n}
      </span>
      <div className="min-w-0">
        <h3 className="text-[14px] font-semibold leading-6 text-ink-900">{title}</h3>
        {hint && <p className="text-[12px] text-ink-500">{hint}</p>}
      </div>
    </div>
  )
}

function Step({
  n,
  title,
  hint,
  children,
}: {
  n: number
  title: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <section className="space-y-4 border-t border-ink-200 pt-5 first:border-t-0 first:pt-0">
      <StepTitle n={n} title={title} hint={hint} />
      <div className="space-y-4 sm:ps-9">{children}</div>
    </section>
  )
}

function InfoTable({ rows }: { rows: { label: string; value: React.ReactNode }[] }) {
  return (
    <div className="overflow-hidden rounded-md border border-ink-200 bg-white">
      <table className="w-full text-[13px]">
        <tbody className="divide-y divide-ink-100">
          {rows.map((r) => (
            <tr key={r.label}>
              <th
                scope="row"
                className="w-[38%] bg-ink-50 px-3 py-2.5 text-start align-top text-[12px] font-medium text-ink-500"
              >
                {r.label}
              </th>
              <td className="px-3 py-2.5 align-top text-ink-900">{r.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function CheckRow({
  checked,
  onChange,
  title,
  text,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  title: string
  text: string
}) {
  return (
    <label
      className="flex cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors"
      style={checked ? ACTIVE_STYLE : IDLE_STYLE}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 accent-accent-500"
      />
      <span>
        <span className="block text-[13px] font-semibold text-ink-900">{title}</span>
        <span className="block text-[12px] text-ink-500">{text}</span>
      </span>
    </label>
  )
}

/* ════════════════════════════════════════════════════════════════════════
   SECTION PRINCIPALE
   ════════════════════════════════════════════════════════════════════════ */
export function SanctionsSection() {
  const [onglet, setOnglet] = useState<Onglet>('sanctions')
  const [showCreate, setShowCreate] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={tt("Disciplinaire · Sanctions")}
        title={tt("Sanctions")}
        highlight={tt("& documents officiels")}
        subtitle={tt("Chaque sanction génère un document officiel, classé dans le dossier de l'agent et envoyé par email.")}
        glow="rgba(239,68,68,0.4)"
        icon={Gavel}
        actions={
          <Button onClick={() => setShowCreate(true)} className="btn-accent">
            <Plus className="h-4 w-4" strokeWidth={2.6} />{" "}{tt("Nouvelle sanction")}</Button>
        }
      />

      <div role="tablist" className="flex gap-6 border-b border-ink-200">
        <TabButton
          active={onglet === 'sanctions'}
          onClick={() => setOnglet('sanctions')}
          icon={ListChecks}
          label={tt("Sanctions")}
        />
        <TabButton
          active={onglet === 'modeles'}
          onClick={() => setOnglet('modeles')}
          icon={Settings2}
          label={tt("Modèles de documents")}
        />
      </div>

      {onglet === 'sanctions' ? (
        <SanctionsListe refreshKey={refreshKey} />
      ) : (
        <ConfigDocumentsPanel objet="sanction" />
      )}

      {showCreate && (
        <CreerSanctionModal
          onClose={() => setShowCreate(false)}
          onSaved={() => {
            setShowCreate(false)
            setOnglet('sanctions')
            setRefreshKey((k) => k + 1)
          }}
        />
      )}
    </div>
  )
}

function TabButton({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean
  onClick: () => void
  icon: React.ElementType
  label: string
}) {
  return (
    <button
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={[
        '-mb-px flex items-center gap-2 border-b-2 pb-3 pt-1 text-[13px] font-semibold whitespace-nowrap transition-colors',
        active
          ? 'border-accent-500 text-ink-900'
          : 'border-transparent text-ink-500 hover:text-ink-900',
      ].join(' ')}
    >
      <Icon className="h-4 w-4" strokeWidth={2.4} />
      {label}
    </button>
  )
}

/* ════════════════════════════════════════════════════════════════════════
   LISTE
   ════════════════════════════════════════════════════════════════════════ */
function SanctionsListe({ refreshKey }: { refreshKey: number }) {
  const [loading, setLoading] = useState(true)
  const [rows, setRows] = useState<SanctionAppliquee[]>([])
  const [employes, setEmployes] = useState<any[]>([])
  const [statut, setStatut] = useState('')
  const [typeSanction, setTypeSanction] = useState('')
  const [periode, setPeriode] = useState('')
  const [q, setQ] = useState('')
  const [detail, setDetail] = useState<SanctionAppliquee | null>(null)

  useEffect(() => {
    ;(async () => {
      try {
        const e = await getEmployes(true)
        setEmployes(Array.isArray(e) ? e : [])
      } catch {
        /* les noms resteront vides */
      }
    })()
  }, [])

  const empNom = useMemo(() => {
    const m = new Map<string, string>()
    employes.forEach((e: any) => m.set(e.id, `${e.nom ?? ''} ${e.prenom ?? ''}`.trim()))
    return m
  }, [employes])

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const r = await discSanctionsList({
        statut: statut || undefined,
        type_sanction: typeSanction || undefined,
        periode_paie: periode || undefined,
      })
      setRows(Array.isArray(r) ? r : [])
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur de chargement"))
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [statut, typeSanction, periode])

  useEffect(() => {
    refresh()
  }, [refresh, refreshKey])

  const filtered = useMemo(() => {
    const s = q.toLowerCase().trim()
    if (!s) return rows
    return rows.filter((r) =>
      `${empNom.get(r.employe_id) ?? ''} ${r.libelle ?? ''} ${r.motif ?? ''}`
        .toLowerCase()
        .includes(s),
    )
  }, [rows, q, empNom])

  const stats = useMemo(() => {
    const actives = rows.filter((r) => r.statut !== 'annulee')
    return {
      total: rows.length,
      enAttente: rows.filter((r) => r.statut === 'en_attente_paie').length,
      appliquees: rows.filter((r) => r.statut === 'appliquee').length,
      annulees: rows.filter((r) => r.statut === 'annulee').length,
      retenu: actives.reduce((acc, r) => acc + (r.montant_retenue_calcule || 0), 0),
    }
  }, [rows])

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Counter label={tt("Sanctions")} value={formatNum(stats.total)} tone="ink" />
        <Counter label={tt("En attente de paie")} value={formatNum(stats.enAttente)} tone="ink" />
        <Counter label={tt("Appliquées")} value={formatNum(stats.appliquees)} tone="ink" />
        <Counter label={tt("Total retenu")} value={formatFcfa(stats.retenu)} tone="rose" />
      </div>

      <div className="panel overflow-hidden animate-slide-up">
        {/* Barre de filtres — attachée au tableau */}
        <div className="flex flex-col gap-3 border-b border-ink-200 p-4 lg:flex-row lg:items-center">
          <div className="relative lg:flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={tt("Rechercher un employé, un libellé, un motif…")}
              className="ps-9"
              aria-label={tt("Recherche")}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:flex lg:items-center">
            <select
              value={statut}
              onChange={(e) => setStatut(e.target.value)}
              className="input-base lg:w-[170px]"
              aria-label={tt("Statut")}
            >
              {STATUTS_SANCTION.map((v) => (
                <option key={v} value={v}>
                  {v === '' ? tt("Tous les statuts") : STATUT_LABELS[v] ?? v}
                </option>
              ))}
            </select>
            <select
              value={typeSanction}
              onChange={(e) => setTypeSanction(e.target.value)}
              className="input-base lg:w-[200px]"
              aria-label={tt("Type")}
            >
              <option value="">{tt("Tous les types")}</option>
              {TYPES_SANCTION.map((t) => (
                <option key={t.v} value={t.v}>
                  {t.l}
                </option>
              ))}
            </select>
            <div className="relative lg:w-[170px]">
              <Input
                type="month"
                value={periode}
                onChange={(e) => setPeriode(e.target.value)}
                aria-label={tt("Période de paie")}
                className={periode ? 'pe-8' : ''}
              />
              {periode && (
                <button
                  onClick={() => setPeriode('')}
                  aria-label={tt("Effacer la période")}
                  className="absolute end-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-ink-400 hover:text-ink-900"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
          <Button onClick={refresh} disabled={loading} className="btn-outline shrink-0">
            {loading ? (
              <Spinner className="h-4 w-4" />
            ) : (
              <RefreshCw className="h-4 w-4" strokeWidth={2.6} />
            )}{tt("Actualiser")}</Button>
        </div>

        {loading ? (
          <div className="p-4">
            <LoadingBlock label={tt("Chargement des sanctions…")} />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={Gavel}
              title={tt("Aucune sanction")}
              text={tt("Aucune sanction ne correspond aux filtres.")}
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>{tt("Employé")}</th>
                    <th>{tt("Sanction")}</th>
                    <th>{tt("Statut")}</th>
                    <th>{tt("Période")}</th>
                    <th className="text-end">{tt("Retenue")}</th>
                    <th>{tt("Document")}</th>
                    <th>{tt("Créée le")}</th>
                    <th aria-label={tt("Actions")} />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr
                      key={r.id}
                      onClick={() => setDetail(r)}
                      className="cursor-pointer transition-colors hover:bg-ink-50"
                      data-ctx="sanction" data-id={r.id} data-label={r.libelle ?? ''}
                    >
                      <td className="whitespace-nowrap font-semibold text-ink-900">
                        {empNom.get(r.employe_id) || '—'}
                      </td>
                      <td className="max-w-[280px]">
                        <div className="truncate font-medium text-ink-900">
                          {r.libelle || '—'}
                        </div>
                        <div className="truncate text-[11px] text-ink-500">
                          {sanctionTypeLabel(r.type_sanction)}
                        </div>
                      </td>
                      <td>
                        <SanctionStatutBadge statut={r.statut} />
                      </td>
                      <td className="whitespace-nowrap font-mono text-[12px] text-ink-600">
                        {r.periode_paie || '—'}
                      </td>
                      <td className="num whitespace-nowrap text-end font-mono font-semibold">
                        {formatFcfa(r.montant_retenue_calcule)}
                      </td>
                      <td>
                        {r.document_genere_id ? (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              telechargerDocSanction(r.id, 'pdf')
                            }}
                            className="inline-flex items-center gap-1.5 rounded-md border border-ink-200 bg-white px-2 py-1 text-[11px] font-semibold text-ink-700 transition-colors hover:border-ink-400 hover:text-ink-900"
                            title={tt("Télécharger le document officiel (PDF)")}
                          >
                            <FileText className="h-3.5 w-3.5 text-accent-600" />{" "}{tt("PDF")}</button>
                        ) : (
                          <span className="text-[11px] text-ink-400">{tt("Aucun")}</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap text-[12px] text-ink-500">
                        {shortDate(r.created_at)}
                      </td>
                      <td className="text-end">
                        <span className="inline-flex items-center text-[12px] font-semibold text-ink-700">{tt("Détail")}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-ink-200 px-4 py-2.5 text-[12px] text-ink-500">{tt("{{formatNum}} sanction(s) affichée(s)", { count: filtered.length, formatNum: formatNum(filtered.length) })}</div>
          </>
        )}
      </div>

      {detail && (
        <SanctionDetailModal
          sanction={detail}
          employeNom={empNom.get(detail.employe_id) || ''}
          onClose={() => setDetail(null)}
          onChanged={async () => {
            setDetail(null)
            await refresh()
          }}
        />
      )}
    </div>
  )
}

function SanctionStatutBadge({ statut }: { statut: string }) {
  if (statut === 'appliquee') return <span className="tag-success">{tt("Appliquée")}</span>
  if (statut === 'en_attente_paie') return <span className="tag-accent">{tt("En attente paie")}</span>
  if (statut === 'notifiee') return <span className="tag">{tt("Notifiée")}</span>
  if (statut === 'annulee') return <span className="tag-danger">{tt("Annulée")}</span>
  return <span className="tag">{statut}</span>
}

/* ════════════════════════════════════════════════════════════════════════
   FORMULAIRE DE SANCTION (exports conservés : utilisés ailleurs)
   ════════════════════════════════════════════════════════════════════════ */
export function normalizeSanction(s: SanctionData): SanctionData {
  const out: SanctionData = {
    type_sanction: s.type_sanction,
    libelle: s.libelle,
    motif: s.motif || '',
    periode_paie: s.periode_paie || null,
    mode_retenue: s.mode_retenue || null,
    effet_paie: !!s.effet_paie,
    effet_planning: !!s.effet_planning,
  }
  if (s.dates_mise_a_pied && s.dates_mise_a_pied.length)
    out.dates_mise_a_pied = s.dates_mise_a_pied
  if (s.mode_retenue === 'fixe') out.montant_retenue = s.montant_retenue ?? null
  if (s.mode_retenue === 'pourcentage')
    out.pourcentage_retenue = s.pourcentage_retenue ?? null
  if (s.mode_retenue === 'horaire')
    out.nb_heures_retenue = s.nb_heures_retenue ?? null
  return out
}

/* ─── Sélecteur de dates de mise à pied (calendrier + puces) ─── */
function DatesPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [pick, setPick] = useState('')

  const add = (d: string) => {
    if (!d || value.includes(d)) return
    onChange([...value, d].sort())
    setPick('')
  }

  return (
    <div className="space-y-2">
      <Input
        type="date"
        value={pick}
        onChange={(e) => add(e.target.value)}
        aria-label={tt("Ajouter une date de mise à pied")}
      />
      {value.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {value.map((d) => (
            <span
              key={d}
              className="inline-flex items-center gap-1 rounded-md border border-ink-200 bg-white py-1 ps-2 pe-1 font-mono text-[12px] text-ink-900"
            >
              {d}
              <button
                type="button"
                onClick={() => onChange(value.filter((x) => x !== d))}
                aria-label={tt("Retirer le {{d}}", { d })}
                className="rounded p-0.5 text-ink-400 hover:bg-ink-100 hover:text-ink-900"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          <span className="self-center ps-1 text-[11px] text-ink-500">{tt("{{count}} jour(s)", { count: value.length })}</span>
        </div>
      ) : (
        <p className="text-[12px] text-ink-500">{tt("Aucune date sélectionnée.")}</p>
      )}
    </div>
  )
}

export function SanctionFields({
  value,
  onChange,
  hideEmploye = false,
  employes,
  search,
  setSearch,
}: {
  value: SanctionData & { employe_id?: string }
  onChange: (v: any) => void
  hideEmploye?: boolean
  employes?: any[]
  search?: string
  setSearch?: (s: string) => void
}) {
  const set = (k: string, v: any) =>
    onChange((d: any) => ({
      ...d,
      [k]: v,
    }))

  const filtered = useMemo(() => {
    if (!employes) return []
    const s = (search || '').toLowerCase().trim()
    if (!s) return employes.slice(0, 50)
    return employes
      .filter((e: any) =>
        `${e.nom ?? ''} ${e.prenom ?? ''} ${e.matricule ?? ''}`.toLowerCase().includes(s),
      )
      .slice(0, 50)
  }, [employes, search])

  const showEmploye = !hideEmploye && !!employes
  const offset = showEmploye ? 1 : 0

  return (
    <div className="space-y-5">
      {showEmploye && (
        <Step n={1} title={tt("Employé concerné")} hint={tt("Recherche puis sélectionne l'agent sanctionné.")}>
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <Input
              value={search}
              onChange={(e) => setSearch?.(e.target.value)}
              placeholder={tt("Nom, prénom, matricule…")}
              className="ps-9"
              aria-label={tt("Rechercher un employé")}
            />
          </div>
          <div className="max-h-[200px] divide-y divide-ink-100 overflow-y-auto rounded-md border border-ink-200 bg-white">
            {filtered.length === 0 ? (
              <div className="py-6 text-center text-[13px] text-ink-500">{tt("Aucun employé")}</div>
            ) : (
              filtered.map((e: any) => {
                const active = value.employe_id === e.id
                return (
                  <button
                    type="button"
                    key={e.id}
                    onClick={() => set('employe_id', e.id)}
                    aria-pressed={active}
                    className={[
                      'flex w-full items-center gap-3 px-3 py-2 text-start transition-colors',
                      active ? '' : 'hover:bg-ink-50',
                    ].join(' ')}
                    style={active ? { background: '#FFF8D6' } : undefined}
                  >
                    <span
                      className={[
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-bold',
                        active ? 'bg-ink-900 text-white' : 'bg-ink-100 text-ink-700',
                      ].join(' ')}
                    >
                      {`${e.nom?.[0] ?? ''}${e.prenom?.[0] ?? ''}`.toUpperCase() || '?'}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold text-ink-900">
                        {e.nom} {e.prenom}
                      </span>
                      <span className="block font-mono text-[11px] text-ink-500">
                        {e.matricule}
                      </span>
                    </span>
                    {active && <CheckCircle2 className="h-4 w-4 shrink-0 text-ink-900" />}
                  </button>
                )
              })
            )}
          </div>
        </Step>
      )}

      <Step n={1 + offset} title={tt("La sanction")} hint={tt("Nature de la sanction et justification.")}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={tt("Type de sanction *")}>
            <select
              value={value.type_sanction}
              onChange={(e) => set('type_sanction', e.target.value)}
              className="input-base"
            >
              {TYPES_SANCTION.map((t) => (
                <option key={t.v} value={t.v}>
                  {t.l}
                </option>
              ))}
            </select>
          </Field>
          <Field label={tt("Libellé *")}>
            <Input
              value={value.libelle}
              onChange={(e) => set('libelle', e.target.value)}
              placeholder={tt("Ex : Avertissement — retards répétés")}
            />
          </Field>
        </div>
        <Field label={tt("Motif")}>
          <textarea
            value={value.motif ?? ''}
            onChange={(e) => set('motif', e.target.value)}
            rows={3}
            className="input-base w-full"
            placeholder={tt("Motif détaillé…")}
          />
        </Field>
      </Step>

      <Step
        n={2 + offset}
        title={tt("Effets de la sanction")}
        hint={tt("Coche les effets à appliquer puis renseigne le détail.")}
      >
        {/* Retenue sur salaire */}
        <div className="space-y-3">
          <CheckRow
            checked={!!value.effet_paie}
            onChange={(v) => set('effet_paie', v)}
            title={tt("Effet paie")}
            text={tt("Crée une retenue sur le bulletin de la période.")}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label={tt("Période de paie (mois de déduction)")}>
              <Input
                type="month"
                value={value.periode_paie ?? ''}
                onChange={(e) => set('periode_paie', e.target.value)}
              />
            </Field>
            <Field label={tt("Mode de retenue")}>
              <select
                value={value.mode_retenue ?? ''}
                onChange={(e) => set('mode_retenue', e.target.value)}
                className="input-base"
              >
                {MODES_RETENUE.map((m) => (
                  <option key={m.v} value={m.v}>
                    {m.l}
                  </option>
                ))}
              </select>
            </Field>
            {value.mode_retenue === 'fixe' && (
              <Field label={tt("Montant fixe (FCFA)")}>
                <Input
                  type="number"
                  value={value.montant_retenue ?? ''}
                  onChange={(e) =>
                    set('montant_retenue', e.target.value === '' ? null : Number(e.target.value))
                  }
                />
              </Field>
            )}
            {value.mode_retenue === 'pourcentage' && (
              <Field label={tt("Pourcentage du brut (%)")}>
                <Input
                  type="number"
                  step="0.01"
                  value={value.pourcentage_retenue ?? ''}
                  onChange={(e) =>
                    set(
                      'pourcentage_retenue',
                      e.target.value === '' ? null : Number(e.target.value),
                    )
                  }
                />
              </Field>
            )}
            {value.mode_retenue === 'horaire' && (
              <Field label={tt("Nombre d'heures à retenir")}>
                <Input
                  type="number"
                  step="0.01"
                  value={value.nb_heures_retenue ?? ''}
                  onChange={(e) =>
                    set('nb_heures_retenue', e.target.value === '' ? null : Number(e.target.value))
                  }
                />
              </Field>
            )}
          </div>
        </div>

        {/* Mise à pied */}
        <div className="space-y-3 border-t border-ink-100 pt-4">
          <CheckRow
            checked={!!value.effet_planning}
            onChange={(v) => set('effet_planning', v)}
            title={tt("Effet planning")}
            text={tt("Enregistre les jours de mise à pied.")}
          />
          <Field label={tt("Dates de mise à pied")}>
            <DatesPicker
              value={value.dates_mise_a_pied || []}
              onChange={(arr) => set('dates_mise_a_pied', arr)}
            />
          </Field>
        </div>
      </Step>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════════════
   CRÉATION
   ════════════════════════════════════════════════════════════════════════ */
function CreerSanctionModal({
  onClose,
  onSaved,
}: {
  onClose: () => void
  onSaved: () => void | Promise<void>
}) {
  const [employes, setEmployes] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [busy, setBusy] = useState(false)
  const [conf, setConf] = useState<ConfigDocuments | null>(null)
  const [data, setData] = useState<SanctionDirectePayload>({
    employe_id: '',
    type_sanction: 'avertissement_ecrit',
    libelle: '',
    motif: '',
    periode_paie: currentPeriode(),
    mode_retenue: '',
    effet_paie: false,
    effet_planning: false,
    notifie_email: true,
  })

  useEffect(() => {
    ;(async () => {
      try {
        const e = await getEmployes(true)
        setEmployes(Array.isArray(e) ? e : [])
      } catch (e: any) {
        toast.error(e?.message ?? tt("Erreur chargement employés"))
      }
    })()
    ;(async () => {
      try {
        setConf(await discConfigDocumentsList())
      } catch {
        setConf(null)
      }
    })()
  }, [])

  const ligne: LigneConfigDocument | undefined = conf?.sanction.find(
    (l) => l.type_code === data.type_sanction,
  )
  const docPrevu = !!ligne?.configure && !!ligne?.actif

  const handleSave = async () => {
    if (!data.employe_id) {
      toast.error(tt("Sélectionne un employé"))
      return
    }
    if (!data.libelle.trim()) {
      toast.error(tt("Libellé obligatoire"))
      return
    }
    const norm = normalizeSanction(data as SanctionData)
    const payload: SanctionDirectePayload = {
      ...norm,
      employe_id: data.employe_id,
      notifie_email: data.notifie_email,
    }
    setBusy(true)
    try {
      const res = await discSanctionCreer(payload)
      if (res.document?.genere) {
        toast.success(tt("Sanction appliquée — document généré et classé au dossier"))
      } else {
        toast.success(tt("Sanction appliquée"))
        if (res.document?.raison) {
          toast(res.document.raison, { icon: '⚠️', duration: 6000 })
        }
      }
      await onSaved()
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur création"))
    } finally {
      setBusy(false)
    }
  }

  return (
    <ModalShell
      onClose={onClose}
      icon={ShieldAlert}
      eyebrow={tt("Nouvelle sanction")}
      title={tt("Sanction disciplinaire")}
      footer={
        <>
          <Button onClick={onClose} className="btn-ghost">{tt("Annuler")}</Button>
          <Button onClick={handleSave} disabled={busy} className="btn-primary">
            {busy ? (
              <Spinner className="h-4 w-4" />
            ) : (
              <Save className="h-4 w-4" strokeWidth={2.6} />
            )}{" "}{tt("Appliquer")}</Button>
        </>
      }
    >
      <div className="space-y-5">
        <SanctionFields
          value={data}
          onChange={setData as any}
          employes={employes}
          search={search}
          setSearch={setSearch}
        />

        <Step
          n={4}
          title={tt("Document & notification")}
          hint={tt("Ce qui sera produit et envoyé à l'agent.")}
        >
          <div className="flex items-start gap-3 rounded-md border border-ink-200 bg-white p-3">
            <span
              className={[
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-md',
                docPrevu ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600',
              ].join(' ')}
            >
              <FileText className="h-4 w-4" />
            </span>
            <div className="text-[12px] leading-relaxed text-ink-700">
              {docPrevu ? (
                <>
                  <div className="text-[13px] font-semibold text-ink-900">{tt("Document officiel automatique")}</div>{tt("Le modèle")}{" "}<b>{ligne?.template_nom}</b>{" "}{tt("sera rempli avec les données de la sanction, classé dans le dossier de l'agent et joint à l'email.")}</>
              ) : (
                <>
                  <div className="text-[13px] font-semibold text-ink-900">{tt("Aucun modèle pour ce type")}</div>{tt("Seul un email d'information sera envoyé. Configure un modèle dans l'onglet « Modèles de documents ».")}</>
              )}
            </div>
          </div>

          <CheckRow
            checked={!!data.notifie_email}
            onChange={(v) =>
              setData((d) => ({
                ...d,
                notifie_email: v,
              }))
            }
            title={tt("Envoyer par email interne")}
            text={tt("Message + détail de la sanction + document officiel en pièce jointe.")}
          />
        </Step>
      </div>
    </ModalShell>
  )
}

/* ════════════════════════════════════════════════════════════════════════
   DÉTAIL
   ════════════════════════════════════════════════════════════════════════ */
function SanctionDetailModal({
  sanction,
  employeNom,
  onClose,
  onChanged,
}: {
  sanction: SanctionAppliquee
  employeNom: string
  onClose: () => void
  onChanged: () => void | Promise<void>
}) {
  const [full, setFull] = useState<SanctionAppliquee | null>(sanction)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [annulNote, setAnnulNote] = useState('')
  const [recoursDecision, setRecoursDecision] = useState<'maintenu' | 'annule' | 'allege'>(
    'maintenu',
  )
  const [recoursNote, setRecoursNote] = useState('')
  const [nouveauMontant, setNouveauMontant] = useState('')

  const reload = useCallback(async () => {
    try {
      const s = await discSanctionDetail(sanction.id)
      setFull(s)
    } catch {
      /* garde version liste */
    }
  }, [sanction.id])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoading(true)
      try {
        const s = await discSanctionDetail(sanction.id)
        if (!cancelled) setFull(s)
      } catch {
        /* */
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [sanction.id])

  const s = full || sanction

  const handleAnnuler = async () => {
    if (!confirm(tt("Annuler cette sanction ?"))) return
    setBusy(true)
    try {
      await discSanctionAnnuler(s.id, annulNote || null)
      toast.success(tt("Sanction annulée"))
      await onChanged()
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur"))
    } finally {
      setBusy(false)
    }
  }

  const handleMarquerAppliquee = async () => {
    setBusy(true)
    try {
      await discSanctionMarquerAppliquee(s.id)
      toast.success(tt("Sanction marquée appliquée"))
      await onChanged()
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur"))
    } finally {
      setBusy(false)
    }
  }

  const handleRecours = async () => {
    const payload: DeciderRecoursPayload = {
      decision: recoursDecision,
      note: recoursNote || null,
    }
    if (recoursDecision === 'allege') {
      if (!nouveauMontant) {
        toast.error(tt("Nouveau montant requis"))
        return
      }
      payload.nouveau_montant = Number(nouveauMontant)
    }
    setBusy(true)
    try {
      await discSanctionRecoursDecider(s.id, payload)
      toast.success(tt("Recours statué"))
      await reload()
      await onChanged()
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur"))
    } finally {
      setBusy(false)
    }
  }

  const annulee = s.statut === 'annulee'

  return (
    <ModalShell
      onClose={onClose}
      icon={Gavel}
      eyebrow={sanctionTypeLabel(s.type_sanction)}
      title={s.libelle || tt("Sanction")}
      footer={
        <Button onClick={onClose} className="btn-ghost">{tt("Fermer")}</Button>
      }
    >
      {loading ? (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      ) : (
        <div className="space-y-6">
          {/* En-tête : l'essentiel en un coup d'œil */}
          <div className="overflow-hidden rounded-md border border-ink-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-100 px-4 py-3">
              <div className="min-w-0">
                <div className="text-[11px] text-ink-500">{tt("Employé")}</div>
                <div className="truncate text-[15px] font-semibold text-ink-900">
                  {employeNom || '—'}
                </div>
              </div>
              <SanctionStatutBadge statut={s.statut} />
            </div>
            <div className="grid grid-cols-2 divide-x divide-ink-100">
              <div className="px-4 py-3">
                <div className="text-[11px] text-ink-500">{tt("Retenue calculée")}</div>
                <div className="font-mono text-[20px] font-bold text-rose-600">
                  {formatFcfa(s.montant_retenue_calcule)}
                </div>
              </div>
              <div className="px-4 py-3">
                <div className="text-[11px] text-ink-500">{tt("Jours de mise à pied")}</div>
                <div className="font-mono text-[20px] font-bold text-ink-900">
                  {formatNum(s.nb_jours_mise_a_pied)}
                </div>
              </div>
            </div>
          </div>

          {annulee && (
            <div className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-[13px] font-medium text-danger">
              <Ban className="h-4 w-4 shrink-0" />{" "}{tt("Cette sanction est annulée.")}</div>
          )}

          {/* 1 — Informations */}
          <section className="space-y-3">
            <StepTitle n={1} title={tt("Informations")} />
            <InfoTable
              rows={[
                { label: tt("Type"), value: sanctionTypeLabel(s.type_sanction) },
                {
                  label: tt("Période de paie"),
                  value: <span className="font-mono">{s.periode_paie || '—'}</span>,
                },
                { label: tt("Créée le"), value: shortDate(s.created_at) },
                {
                  label: tt("Motif"),
                  value: s.motif ? (
                    <span className="whitespace-pre-line">{s.motif}</span>
                  ) : (
                    <span className="text-ink-400">—</span>
                  ),
                },
                {
                  label: tt("Dates de mise à pied"),
                  value:
                    s.dates_mise_a_pied && s.dates_mise_a_pied.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {s.dates_mise_a_pied.map((dt) => (
                          <span key={dt} className="tag font-mono">
                            {dt}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-ink-400">—</span>
                    ),
                },
              ]}
            />
          </section>

          {/* 2 — Document officiel */}
          <section className="space-y-3">
            <StepTitle n={2} title={tt("Document officiel")} />
            <DocumentOfficielBlock sanction={s} onRegenerated={reload} />
          </section>

          {/* 3 — Recours */}
          <section className="space-y-3">
            <StepTitle n={3} title={tt("Recours de l'employé")} />
            {s.recours_employe ? (
              <div className="overflow-hidden rounded-md border border-ink-200 bg-white">
                <div className="space-y-2 p-4">
                  <div className="text-[11px] text-ink-500">{tt("Déposé le {{shortDate}}", { shortDate: shortDate(s.date_recours) })}</div>
                  <p className="whitespace-pre-line border-s-2 border-accent-500 ps-3 text-[13px] text-ink-900">
                    {s.recours_employe}
                  </p>
                  {s.decision_recours && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="tag-accent">{s.decision_recours}</span>
                      {s.note_recours_rh && (
                        <span className="text-[12px] text-ink-600">{s.note_recours_rh}</span>
                      )}
                    </div>
                  )}
                </div>

                {!annulee && (
                  <div className="space-y-3 border-t border-ink-100 bg-ink-50 p-4">
                    <div className="flex items-center gap-1.5 text-[13px] font-semibold text-ink-900">
                      <Scale className="h-4 w-4 text-accent-600" />{" "}{tt("Statuer sur le recours")}</div>
                    <div
                      role="radiogroup"
                      className="grid grid-cols-3 overflow-hidden rounded-md border border-ink-200 bg-white"
                    >
                      <DecisionTile
                        active={recoursDecision === 'maintenu'}
                        onClick={() => setRecoursDecision('maintenu')}
                        icon={CheckCircle2}
                        label={tt("Maintenu")}
                      />
                      <DecisionTile
                        active={recoursDecision === 'annule'}
                        onClick={() => setRecoursDecision('annule')}
                        icon={Ban}
                        label={tt("Annuler")}
                      />
                      <DecisionTile
                        active={recoursDecision === 'allege'}
                        onClick={() => setRecoursDecision('allege')}
                        icon={MessageSquareWarning}
                        label={tt("Alléger")}
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {recoursDecision === 'allege' && (
                        <Field label={tt("Nouveau montant (FCFA)")}>
                          <Input
                            type="number"
                            value={nouveauMontant}
                            onChange={(e) => setNouveauMontant(e.target.value)}
                          />
                        </Field>
                      )}
                      <Field
                        label={tt("Note")}
                        className={recoursDecision === 'allege' ? '' : 'sm:col-span-2'}
                      >
                        <Input
                          value={recoursNote}
                          onChange={(e) => setRecoursNote(e.target.value)}
                          placeholder={tt("Commentaire RH (optionnel)…")}
                        />
                      </Field>
                    </div>
                    <div className="flex justify-end">
                      <Button onClick={handleRecours} disabled={busy} className="btn-accent">
                        {busy ? (
                          <Spinner className="h-4 w-4" />
                        ) : (
                          <Scale className="h-4 w-4" strokeWidth={2.6} />
                        )}{" "}{tt("Enregistrer la décision")}</Button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="rounded-md border border-dashed border-ink-200 px-4 py-3 text-[12px] text-ink-500">{tt("Aucun recours déposé par l'employé.")}</p>
            )}
          </section>

          {/* 4 — Actions */}
          {!annulee && (
            <section className="space-y-3">
              <StepTitle n={4} title={tt("Actions")} />

              {s.statut !== 'appliquee' && (
                <div className="flex flex-col gap-3 rounded-md border border-ink-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="text-[13px] font-semibold text-ink-900">{tt("Marquer comme appliquée")}</div>
                    <div className="text-[12px] text-ink-500">{tt("Confirme que la sanction a été exécutée.")}</div>
                  </div>
                  <Button
                    onClick={handleMarquerAppliquee}
                    disabled={busy}
                    className="btn-outline shrink-0"
                  >
                    {busy ? (
                      <Spinner className="h-4 w-4" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" strokeWidth={2.6} />
                    )}{" "}{tt("Marquer appliquée")}</Button>
                </div>
              )}

              <div className="space-y-3 rounded-md border border-red-200 bg-white p-4">
                <div className="flex items-center gap-1.5 text-[13px] font-semibold text-danger">
                  <AlertTriangle className="h-4 w-4" />{" "}{tt("Annuler la sanction")}</div>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                  <Field label={tt("Note d'annulation")} className="sm:flex-1">
                    <Input
                      value={annulNote}
                      onChange={(e) => setAnnulNote(e.target.value)}
                      placeholder={tt("Raison de l'annulation (optionnel)…")}
                    />
                  </Field>
                  <Button onClick={handleAnnuler} disabled={busy} className="btn-danger shrink-0">
                    {busy ? (
                      <Spinner className="h-4 w-4" />
                    ) : (
                      <Trash2 className="h-4 w-4" strokeWidth={2.6} />
                    )}{" "}{tt("Annuler la sanction")}</Button>
                </div>
              </div>
            </section>
          )}
        </div>
      )}
    </ModalShell>
  )
}

/* ─── Bloc « Document officiel » ─── */
function DocumentOfficielBlock({
  sanction,
  onRegenerated,
}: {
  sanction: SanctionAppliquee
  onRegenerated: () => void | Promise<void>
}) {
  const [busy, setBusy] = useState(false)
  const [renvoyer, setRenvoyer] = useState(false)
  const aDoc = !!sanction.document_genere_id

  const regenerer = async () => {
    setBusy(true)
    try {
      const res = await discSanctionRegenererDocument(sanction.id, renvoyer)
      toast.success(renvoyer ? tt("Document régénéré et renvoyé par email") : tt("Document régénéré"))
      if (res.document && !res.document.genere && res.document.raison) {
        toast(res.document.raison, { icon: '⚠️' })
      }
      await onRegenerated()
    } catch (e: any) {
      toast.error(e?.message ?? tt("Régénération impossible"))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="overflow-hidden rounded-md border border-ink-200 bg-white">
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span
            className={[
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-md',
              aDoc ? 'bg-ink-900 text-white' : 'bg-ink-100 text-ink-400',
            ].join(' ')}
          >
            <FileText className="h-4 w-4" />
          </span>
          <div>
            <div className="text-[13px] font-semibold text-ink-900">
              {aDoc ? tt("Document disponible") : tt("Aucun document")}
            </div>
            <div className="text-[12px] text-ink-500">
              {aDoc
                ? tt("Classé dans le dossier de l’agent.")
                : tt("Aucun modèle configuré pour ce type au moment de la création, ou génération échouée.")}
            </div>
          </div>
        </div>
        {aDoc && (
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button onClick={() => apercuDocSanction(sanction.id)} className="btn-outline">
              <Eye className="h-4 w-4" strokeWidth={2.6} />{" "}{tt("Aperçu")}</Button>
            <Button
              onClick={() => telechargerDocSanction(sanction.id, 'pdf')}
              className="btn-outline"
            >
              <Download className="h-4 w-4" strokeWidth={2.6} />{" "}{tt("PDF")}</Button>
            <Button
              onClick={() => telechargerDocSanction(sanction.id, 'docx')}
              className="btn-outline"
            >
              <Download className="h-4 w-4" strokeWidth={2.6} />{" "}{tt("Word")}</Button>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2 border-t border-ink-100 bg-ink-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <label className="flex cursor-pointer items-center gap-2 text-[12px] font-medium text-ink-700">
            <input
              type="checkbox"
              checked={renvoyer}
              onChange={(e) => setRenvoyer(e.target.checked)}
              className="h-4 w-4 accent-accent-500"
            />{tt("Renvoyer l'email à l'employé")}</label>
          {aDoc && (
            <div className="ps-6 text-[11px] text-ink-400">{tt("Régénérer crée un nouveau document dans le dossier ; l'ancien est conservé.")}</div>
          )}
        </div>
        <Button onClick={regenerer} disabled={busy} className="btn-ghost shrink-0">
          {busy ? (
            <Spinner className="h-4 w-4" />
          ) : (
            <RefreshCw className="h-4 w-4" strokeWidth={2.6} />
          )}{' '}
          {aDoc ? tt("Régénérer le document") : tt("Générer le document")}
        </Button>
      </div>
    </div>
  )
}

/* ─── Tuile de décision (contrôle segmenté) ─── */
function DecisionTile({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean
  onClick: () => void
  icon: React.ElementType
  label: string
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={[
        'flex items-center justify-center gap-1.5 border-s border-ink-200 px-2 py-2.5 text-[12px] font-semibold transition-colors first:border-s-0',
        active ? 'text-ink-900' : 'text-ink-500 hover:bg-ink-50 hover:text-ink-900',
      ].join(' ')}
      style={active ? { background: '#FFF8D6', boxShadow: 'inset 0 -2px 0 #F5C518' } : undefined}
    >
      <Icon className="h-4 w-4" strokeWidth={2.4} />
      {label}
    </button>
  )
}

/* ════════════════════════════════════════════════════════════════════════
   CONFIGURATEUR — quel modèle Word pour quel type
   Réutilisable pour les demandes RH : <ConfigDocumentsPanel objet="demande_rh" />
   ════════════════════════════════════════════════════════════════════════ */
type Brouillon = { template_id: string; generer_pdf: boolean }

export function ConfigDocumentsPanel({ objet }: { objet: ObjetDisciplinaire }) {
  const [loading, setLoading] = useState(true)
  const [lignes, setLignes] = useState<LigneConfigDocument[]>([])
  const [modeles, setModeles] = useState<Modele[]>([])
  const [brouillons, setBrouillons] = useState<Record<string, Brouillon>>({})
  const [busyKey, setBusyKey] = useState<string | null>(null)
  const [showImport, setShowImport] = useState(false)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const [conf, tpls] = await Promise.all([discConfigDocumentsList(), documentTemplatesList()])
      const ls = conf[objet] ?? []
      setLignes(ls)
      setModeles(
        tpls.filter((m) => m.statut === 'ready' && (m.objets_lies ?? []).includes(objet as any)),
      )
      const b: Record<string, Brouillon> = {}
      ls.forEach((l) => {
        b[l.type_code] = { template_id: l.template_id ?? '', generer_pdf: l.generer_pdf }
      })
      setBrouillons(b)
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur de chargement"))
    } finally {
      setLoading(false)
    }
  }, [objet])

  useEffect(() => {
    refresh()
  }, [refresh])

  const setB = (code: string, patch: Partial<Brouillon>) =>
    setBrouillons((b) => ({ ...b, [code]: { ...b[code], ...patch } }))

  const enregistrer = async (l: LigneConfigDocument) => {
    const b = brouillons[l.type_code]
    if (!b?.template_id) {
      toast.error(tt("Choisis un modèle"))
      return
    }
    setBusyKey(l.type_code)
    try {
      await discConfigDocumentSet(objet, l.type_code, {
        template_id: b.template_id,
        generer_pdf: b.generer_pdf,
        actif: true,
      })
      toast.success(tt("Modèle associé"))
      await refresh()
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur"))
    } finally {
      setBusyKey(null)
    }
  }

  const retirer = async (l: LigneConfigDocument) => {
    if (!confirm(tt("Retirer le modèle pour « {{type_label}} » ?", { type_label: l.type_label }))) return
    setBusyKey(l.type_code)
    try {
      await discConfigDocumentDelete(objet, l.type_code)
      toast.success(tt("Modèle retiré"))
      await refresh()
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur"))
    } finally {
      setBusyKey(null)
    }
  }

  if (loading) return <LoadingBlock label={tt("Chargement des modèles…")} />

  return (
    <div className="space-y-5">
      {modeles.length === 0 && (
        <EmptyState
          icon={FileText}
          title={tt("Aucun modèle disponible")}
          text={tt("Importe un document Word : il sera analysé puis associé au type choisi.")}
        />
      )}

      <div className="panel overflow-hidden animate-slide-up">
        <div className="flex flex-col gap-3 border-b border-ink-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-2xl text-[13px] text-ink-700">{tt("Associe un")}{" "}<b>{tt("modèle Word")}</b>{" "}{tt("à chaque type. À la création, le document est rempli avec les données, classé dans le dossier de l'agent et joint à l'email.")}</p>
          <div className="flex shrink-0 gap-2">
            <Button onClick={refresh} className="btn-outline">
              <RefreshCw className="h-4 w-4" strokeWidth={2.6} />{" "}{tt("Actualiser")}</Button>
            <Button onClick={() => setShowImport(true)} className="btn-accent">
              <Upload className="h-4 w-4" strokeWidth={2.6} />{" "}{tt("Importer un modèle")}</Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>{tt("Type")}</th>
                <th>{tt("Modèle utilisé")}</th>
                <th className="text-center">{tt("PDF")}</th>
                <th>{tt("État")}</th>
                <th aria-label={tt("Actions")} />
              </tr>
            </thead>
            <tbody>
              {lignes.map((l) => {
                const b = brouillons[l.type_code] ?? { template_id: '', generer_pdf: true }
                const busy = busyKey === l.type_code
                const modifie =
                  b.template_id !== (l.template_id ?? '') || b.generer_pdf !== l.generer_pdf
                return (
                  <tr key={l.type_code}>
                    <td className="whitespace-nowrap font-semibold text-ink-900">
                      {l.type_label}
                    </td>
                    <td className="min-w-[240px]">
                      <select
                        value={b.template_id}
                        onChange={(e) => setB(l.type_code, { template_id: e.target.value })}
                        className="input-base"
                        aria-label={tt("Modèle pour {{type_label}}", { type_label: l.type_label })}
                      >
                        <option value="">{tt("— Aucun —")}</option>
                        {modeles.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.nom}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="text-center">
                      <input
                        type="checkbox"
                        checked={b.generer_pdf}
                        onChange={(e) => setB(l.type_code, { generer_pdf: e.target.checked })}
                        className="h-4 w-4 accent-accent-500"
                        aria-label={tt("Générer un PDF pour {{type_label}}", { type_label: l.type_label })}
                      />
                    </td>
                    <td className="whitespace-nowrap">
                      {l.configure ? (
                        <span className="tag-success">{tt("Configuré")}</span>
                      ) : (
                        <span className="tag">{tt("Email simple")}</span>
                      )}
                      {l.configure && modifie && (
                        <span className="ms-2 text-[11px] font-medium text-amber-600">{tt("Non enregistré")}</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-end">
                      <div className="inline-flex gap-2">
                        <Button
                          onClick={() => enregistrer(l)}
                          disabled={busy || !b.template_id || (l.configure && !modifie)}
                          className="btn-primary"
                          title={tt("Enregistrer")}
                          aria-label={tt("Enregistrer le modèle pour {{type_label}}", { type_label: l.type_label })}
                        >
                          {busy ? (
                            <Spinner className="h-4 w-4" />
                          ) : (
                            <Save className="h-4 w-4" strokeWidth={2.6} />
                          )}
                        </Button>
                        {l.configure && (
                          <Button
                            onClick={() => retirer(l)}
                            disabled={busy}
                            className="btn-ghost"
                            title={tt("Retirer")}
                            aria-label={tt("Retirer le modèle pour {{type_label}}", { type_label: l.type_label })}
                          >
                            <Trash2 className="h-4 w-4" strokeWidth={2.6} />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <ChampsDisponibles objet={objet} />

      {showImport && (
        <ImportModeleModal
          objet={objet}
          lignes={lignes}
          onClose={() => setShowImport(false)}
          onDone={async () => {
            setShowImport(false)
            await refresh()
          }}
        />
      )}
    </div>
  )
}

/* ─── Champs utilisables dans le Word (clic = copie {{clé}}) ─── */
function ChampsDisponibles({ objet }: { objet: ObjetDisciplinaire }) {
  const [open, setOpen] = useState(false)
  const [sources, setSources] = useState<SourceCatalogue[] | null>(null)

  useEffect(() => {
    if (!open || sources) return
    ;(async () => {
      try {
        setSources(await documentSources([objet as any]))
      } catch (e: any) {
        toast.error(e?.message ?? tt("Erreur chargement des champs"))
        setSources([])
      }
    })()
  }, [open, sources, objet])

  const groupes = useMemo(() => {
    const g: Record<string, SourceCatalogue[]> = {}
    ;(sources ?? []).forEach((s) => {
      const ns = s.key.split('.')[0]
      ;(g[ns] ||= []).push(s)
    })
    return g
  }, [sources])

  const copier = async (key: string) => {
    try {
      await navigator.clipboard.writeText(`{{${key}}}`)
      toast.success(tt("{{{{key}}}} copié", { key }))
    } catch {
      toast.error(tt("Copie impossible"))
    }
  }

  return (
    <section className="panel overflow-hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start transition-colors hover:bg-ink-50"
      >
        <span className="flex items-center gap-2 text-[13px] font-semibold text-ink-900">
          <Copy className="h-4 w-4 text-accent-600" />{tt("Champs utilisables dans le modèle Word")}</span>
        <ChevronDown
          className={[
            'h-4 w-4 text-ink-500 transition-transform duration-200',
            open ? 'rotate-180' : '',
          ].join(' ')}
        />
      </button>

      {open && (
        <div className="space-y-4 border-t border-ink-200 p-4">
          <p className="text-[12px] text-ink-500">{tt("Écris ces repères directement dans ton document Word. Clique sur un champ pour copier son repère.")}</p>
          {!sources ? (
            <Spinner />
          ) : (
            <div className="overflow-hidden rounded-md border border-ink-200">
              <table className="w-full text-[13px]">
                <tbody className="divide-y divide-ink-100">
                  {Object.entries(groupes).map(([ns, items]) => (
                    <tr key={ns}>
                      <th
                        scope="row"
                        className="w-[160px] bg-ink-50 px-3 py-2.5 text-start align-top font-mono text-[12px] font-semibold text-ink-700"
                      >
                        {ns}
                      </th>
                      <td className="px-3 py-2.5">
                        <div className="flex flex-wrap gap-1.5">
                          {items.map((s) => (
                            <button
                              key={s.key}
                              onClick={() => copier(s.key)}
                              title={`{{${s.key}}}`}
                              className="tag cursor-pointer transition-colors hover:bg-ink-100"
                            >
                              {s.label}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

/* ─── Import d'un modèle Word + association immédiate au type ─── */
function ImportModeleModal({
  objet,
  lignes,
  onClose,
  onDone,
}: {
  objet: ObjetDisciplinaire
  lignes: LigneConfigDocument[]
  onClose: () => void
  onDone: () => void | Promise<void>
}) {
  const [nom, setNom] = useState('')
  const [typeCode, setTypeCode] = useState(lignes[0]?.type_code ?? '')
  const [fichier, setFichier] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)

  const handleImport = async () => {
    if (!fichier) {
      toast.error(tt("Choisis un fichier"))
      return
    }
    if (!nom.trim()) {
      toast.error(tt("Donne un nom au modèle"))
      return
    }
    if (!typeCode) {
      toast.error(tt("Choisis un type"))
      return
    }
    const slug = typeCode
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
    const categorie = `${objet === 'sanction' ? 'SANCTION' : 'DEMANDE_RH'}_${slug}`

    setBusy(true)
    try {
      const modele = await documentTemplateUpload({
        fichier,
        nom: nom.trim(),
        categorie_document: categorie,
        objets_lies: [objet as any],
      })
      if (!modele?.id) throw new Error(tt("Réponse inattendue du serveur"))
      if (modele.statut !== 'ready') {
        throw new Error(modele.erreur_analyse || tt("L'analyse du modèle a échoué"))
      }
      await discConfigDocumentSet(objet, typeCode, {
        template_id: modele.id,
        generer_pdf: true,
        actif: true,
      })
      toast.success(tt("Modèle importé et associé"))
      await onDone()
    } catch (e: any) {
      toast.error(e?.message ?? tt("Import impossible"))
    } finally {
      setBusy(false)
    }
  }

  return (
    <ModalShell
      onClose={onClose}
      icon={Upload}
      eyebrow={tt("Modèle de document")}
      title={tt("Importer un modèle")}
      footer={
        <>
          <Button onClick={onClose} className="btn-ghost">{tt("Annuler")}</Button>
          <Button onClick={handleImport} disabled={busy} className="btn-primary">
            {busy ? (
              <Spinner className="h-4 w-4" />
            ) : (
              <Upload className="h-4 w-4" strokeWidth={2.6} />
            )}{" "}{tt("Importer et associer")}</Button>
        </>
      }
    >
      <div className="space-y-5">
        <Step n={1} title={tt("Fichier")}>
          <label
            className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-md border border-dashed px-4 py-6 text-center transition-colors hover:bg-ink-50"
            style={fichier ? ACTIVE_STYLE : { borderColor: '#D9D6C6' }}
          >
            <Upload className="h-5 w-5 text-ink-500" />
            {fichier ? (
              <span className="max-w-full truncate text-[13px] font-semibold text-ink-900">
                {fichier.name}
              </span>
            ) : (
              <span className="text-[13px] font-semibold text-ink-900">{tt("Choisir un document")}</span>
            )}
            <span className="text-[11px] text-ink-500">{tt("Word, ODT, RTF, PDF…")}</span>
            <input
              type="file"
              accept=".docx,.dotx,.doc,.odt,.rtf,.pdf"
              onChange={(e) => setFichier(e.target.files?.[0] ?? null)}
              className="sr-only"
            />
          </label>
        </Step>

        <Step n={2} title={tt("Nom et association")}>
          <Field label={tt("Nom du modèle *")}>
            <Input
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              placeholder={tt("Ex : Lettre de mise à pied")}
            />
          </Field>
          <Field label={tt("Type auquel l'associer *")}>
            <select
              value={typeCode}
              onChange={(e) => setTypeCode(e.target.value)}
              className="input-base"
            >
              {lignes.map((l) => (
                <option key={l.type_code} value={l.type_code}>
                  {l.type_label}
                </option>
              ))}
            </select>
          </Field>
        </Step>

        <p className="rounded-md bg-ink-50 px-3 py-2.5 text-[12px] leading-relaxed text-ink-600">{tt("L'analyse peut prendre quelques secondes. Tu peux écrire directement des repères comme")}{" "}<code className="font-mono text-ink-900">{'{{employe.nom}}'}</code> ou{' '}
          <code className="font-mono text-ink-900">{'{{sanction.motif}}'}</code>{" "}{tt("dans le Word (liste complète via « Champs utilisables »).")}</p>
      </div>
    </ModalShell>
  )
}