import React, { useEffect, useRef, useState } from 'react'
import {
  X,
  Pencil,
  Plus,
  Layers,
  Users,
  UserPlus,
  UserMinus,
  Building2,
  MapPin,
  Ruler,
  Tractor,
  CheckCircle2,
  Briefcase,
  CalendarClock,
  Sprout,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  Image as ImageIcon,
  Upload,
  Download,
  Trash2,
  FileText,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input, Select, Field, Label } from '@/components/ui/Field'
import { EmptyState } from '@/components/ui/Panel'
import { LoadingBlock } from '@/components/ui/Loading'
import { createPortal } from 'react-dom'

// ── Nouvelles API DAC ──────────────────────────────────────────────────────
import {
  dacGet,
  dacStructuresList,
  dacStructureCreate,
  dacAffecterAgent,
  dacRetirerAgent,
  type DacDetail,
  type DacAgent,
  type StructureDecRequest,
  type AffectationDacRequest,
} from '@/lib/api/dac_api'

// ── Annuaire des agents & temps de travail ─────────────────────────────────
import { annuaireAgents, type AnnuaireAgent } from '@/lib/api/affectation_api'
import { getEmployeeWorkTimeNow, type EmployeeWorkTimeNow } from '@/lib/api_routes/emp_api'

import { orgListTypesStructures } from '@/lib/api/org_api'
// ── Médias (router /api/entites, entité = dac) ──────────────────────────────
import {
  listMediasEntite,
  uploadMediaEntite,
  downloadMediaEntite,
  deleteMediaEntite,
  saveBlob,
  type EntiteMediaDTO,
} from '@/lib/api/media_api'
import { tt } from '@/i18n/translate';

/* ═══════════════════════════════════════════════════════════════════════
   Types locaux légers
═══════════════════════════════════════════════════════════════════════ */
interface Employe {
  id: string
  matricule: string
  prenom?: string
  nom?: string
  fonction?: string
}

/* ═══════════════════════════════════════════════════════════════════════
   Helpers
═══════════════════════════════════════════════════════════════════════ */
function toArray<T = any>(x: any): T[] {
  if (Array.isArray(x)) return x
  if (x && typeof x === 'object') {
    for (const k of [
      'data',
      'items',
      'results',
      'result',
      'structures',
      'agents',
      'sous_structures',
      'medias',
    ]) {
      if (Array.isArray(x[k])) return x[k]
    }
  }
  return []
}

const empLabel = (e: Employe) =>
  `${e.prenom ?? ''} ${e.nom ?? ''}`.trim() +
  (e.fonction ? ` — ${e.fonction}` : '')

/** Source d'image à partir d'un base64 (thumbnail ou contenu). */
const b64Src = (b64?: string | null, mime = 'image/jpeg') =>
  b64 ? `data:${mime};base64,${b64}` : null

/**
 * Identifiant agent/employé fiable, JAMAIS undefined/null/"undefined".
 * Backend : matricule == str(emp.id). On prend employe_id / matricule / id.
 */
const resolveAgentId = (agent: any): string | null => {
  const raw = agent?.employe_id ?? agent?.matricule ?? agent?.id
  if (raw == null) return null
  const s = String(raw).trim()
  return s && s !== 'undefined' && s !== 'null' ? s : null
}

const ENTITE_TYPE = 'dac'

type TabKey = 'infos' | 'structures' | 'affectations' | 'presence' | 'medias'

/* ═══════════════════════════════════════════════════════════════════════
   PANNEAU DÉTAIL — slide à droite (520px)
   Tabs : Informations · Structures · Affectations · Présence · Médias
═══════════════════════════════════════════════════════════════════════ */
export default function DetailDac({
  dacId,
  employes,
  onClose,
  onEdit,
  onChanged,
}: {
  dacId: string | null
  employes: Employe[]
  onClose: () => void
  onEdit: (d: DacDetail) => void
  onChanged: () => void
}) {
  const [dac, setDac] = useState<DacDetail | null>(null)
  const [structures, setStructures] = useState<Record<string, any>[]>([])
  const [agents, setAgents] = useState<DacAgent[]>([])
  const [medias, setMedias] = useState<EntiteMediaDTO[]>([])
  const [loading, setLoading] = useState(false)
  const [tab, setTab] = useState<TabKey>('infos')

  const loadMedias = async (id: string) => {
    const list = await listMediasEntite(ENTITE_TYPE, id).catch(() => [])
    setMedias(toArray<EntiteMediaDTO>(list))
  }

  const load = async (id: string) => {
    setLoading(true)
    try {
      const [detail, structs] = await Promise.all([
        dacGet(id).catch(() => null),
        dacStructuresList(id).catch(() => []),
        loadMedias(id),
      ])
      setDac(detail)
      setStructures(
        toArray<Record<string, any>>(
          (structs && structs.length ? structs : detail?.sous_structures) ?? [],
        ),
      )
      setAgents(toArray<DacAgent>(detail?.agents))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (dacId) {
      setTab('infos')
      load(dacId)
    } else {
      setDac(null)
      setStructures([])
      setAgents([])
      setMedias([])
    }
    // eslint-disable-next-line
  }, [dacId])

  const open = !!dacId

  // Photo de couverture : premier média image avec thumbnail
  const cover = b64Src(
    medias.find((m) => m.thumbnail_b64)?.thumbnail_b64,
    'image/jpeg',
  )

  const tabs: Array<[TabKey, string, any]> = [
    ['infos', 'Infos', Building2],
    ['structures', `Structures (${structures.length})`, Layers],
    ['affectations', `Agents (${agents.length})`, Users],
    ['presence', 'Présence', CalendarClock],
    ['medias', `Médias (${medias.length})`, ImageIcon],
  ]

  return (
    <>
      {/* Backdrop léger */}
      <div
        className={`fixed inset-0 bg-ink-900/10 transition-opacity duration-300 z-30 ${open ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />
      <aside
        className={`fixed top-0 end-0 h-full bg-paper border-s border-ink-200 shadow-raise-lg z-40 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] flex flex-col ${open ? 'translate-x-0' : 'translate-x-full'}`}
        style={{ width: 'min(520px, 92vw)' }}
        aria-hidden={!open}
      >
        {/* ── HEADER — bandeau hero (cover floutée si média dispo) ── */}
        <div className="relative overflow-hidden border-b border-ink-200">
          {cover && (
            <>
              <div
                className="pointer-events-none absolute inset-0 bg-cover bg-center scale-110 blur-[10px] opacity-40"
                style={{ backgroundImage: `url(${cover})` }}
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-paper/70 via-paper/85 to-paper" />
            </>
          )}
          <div className="relative flex items-start justify-between gap-3 px-5 py-4">
            <div className="min-w-0">
              <div className="text-[11px] uppercase tracking-[.16em] text-ink-500 font-semibold mb-1">{tt("Détail du DAC")}</div>
              <div className="flex items-center gap-2 min-w-0">
                <Sprout size={18} className="text-accent-600 shrink-0" />
                <div className="font-display text-xl text-ink-900 truncate">
                  {dac?.intitule ?? (loading ? tt("Chargement…") : '—')}
                </div>
              </div>
              {dac && (
                <div className="mt-0.5 text-xs text-ink-500 truncate">
                  {dac.code || '—'}
                </div>
              )}
            </div>
            <button
              onClick={onClose}
              className="shrink-0 h-8 w-8 inline-flex items-center justify-center rounded-md border border-ink-200 bg-paper hover:bg-ink-50 text-ink-600"
              aria-label={tt("Fermer")}
            >
              <X size={16} />
            </button>
          </div>
          {dac && (
            <div className="relative flex flex-wrap items-center gap-2 px-5 pb-3">
              <span
                className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${dac.actif ? 'bg-accent-50 border-accent-300 text-accent-700' : 'bg-ink-100 border-ink-300 text-ink-500'}`}
              >
                {dac.actif ? tt("Actif") : tt("Inactif")}
              </span>
              {dac.type_centre && (
                <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded border bg-ink-50 border-ink-200 text-ink-600">
                  {dac.type_centre}
                </span>
              )}
              {dac.region && (
                <span className="inline-flex items-center gap-1 text-xs text-ink-500">
                  <MapPin size={12} />
                  {dac.region}
                </span>
              )}
            </div>
          )}
        </div>

        {/* ── KPI rapides ── */}
        {dac && (
          <div className="grid grid-cols-4 gap-px bg-ink-200 border-b border-ink-200">
            <MiniStat icon={Layers} label={tt("Structures")} value={structures.length} />
            <MiniStat
              icon={Users}
              label={tt("Agents")}
              value={dac.nb_agents ?? agents.length}
              accent
            />
            <MiniStat
              icon={Ruler}
              label={tt("Surface")}
              value={dac.superficie_ha != null ? `${dac.superficie_ha}` : '—'}
              suffix="ha"
            />
            <MiniStat
              icon={Tractor}
              label={tt("GEA")}
              value={dac.nb_gea != null ? dac.nb_gea : '—'}
            />
          </div>
        )}

        {/* ── Tabs ── */}
        <div className="flex items-center gap-1 px-3 pt-2 border-b border-ink-200 overflow-x-auto mp-scroll">
          {tabs.map(([key, label, Icon]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-2 text-sm font-semibold border-b-2 -mb-px transition-colors ${tab === key ? 'border-accent-500 text-ink-900' : 'border-transparent text-ink-500 hover:text-ink-800'}`}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </div>

        {/* ── Body ── */}
        <div className="flex-1 overflow-y-auto mp-scroll p-5">
          {loading ? (
            <LoadingBlock label={tt("Chargement du détail…")} />
          ) : !dac ? (
            <EmptyState
              icon={Building2}
              title={tt("Indisponible")}
              description={tt("Détail introuvable.")}
            />
          ) : tab === 'infos' ? (
            <DetailInfos dac={dac} medias={medias} onEdit={() => onEdit(dac)} />
          ) : tab === 'affectations' ? (
            <DetailAffectations
              dacId={dac.id}
              employes={employes}
              agents={agents}
              onReload={() => {
                if (dacId) load(dacId)
                onChanged()
              }}
            />
          ) : tab === 'presence' ? (
            <DetailPresence dacId={dac.id} agents={agents} />
          ) : (
            <DetailMedias
              dacId={dac.id}
              medias={medias}
              onReload={() => dacId && loadMedias(dacId)}
            />
          )}
        </div>
      </aside>
    </>
  )
}

/* ── Mini stat ─────────────────────────────────────────────────────────── */
function MiniStat({
  icon: Icon,
  label,
  value,
  suffix,
  accent,
}: {
  icon: any
  label: string
  value: React.ReactNode
  suffix?: string
  accent?: boolean
}) {
  return (
    <div className="bg-paper px-3 py-3">
      <div
        className={`inline-flex h-7 w-7 items-center justify-center rounded-md mb-1.5 ${accent ? 'bg-accent-100 text-accent-700' : 'bg-ink-100 text-ink-600'}`}
      >
        <Icon size={14} />
      </div>
      <div className="font-display text-lg text-ink-900 leading-none">
        {value}
        {suffix && (
          <span className="text-[11px] text-ink-400 font-sans ms-0.5">
            {suffix}
          </span>
        )}
      </div>
      <div className="text-[10px] uppercase tracking-wider text-ink-500 font-semibold mt-1">
        {label}
      </div>
    </div>
  )
}

/* ── Onglet Informations ─────────────────────────────────────────────────── */
function DetailInfos({
  dac,
  medias,
  onEdit,
}: {
  dac: DacDetail
  medias: EntiteMediaDTO[]
  onEdit: () => void
}) {
  const items: Array<[string, React.ReactNode]> = [
    ['Code', dac.code],
    ['Intitulé', dac.intitule || '—'],
    ['Type de centre', dac.type_centre || '—'],
    ['Région', dac.region || '—'],
    ['Chef de centre', dac.chef_centre_id || '—'],
    ['Chef adjoint', dac.chef_adjoint_id || '—'],
    ['Structure parente', dac.structure_parent_id || '—'],
    ['Statut', dac.actif ? 'Actif' : 'Inactif'],
  ]

  const strip = medias.filter((m) => m.thumbnail_b64).slice(0, 6)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="label-micro">{tt("Fiche du centre")}</div>
        <Button variant="outline" size="sm" onClick={onEdit}>
          <Pencil size={14} />{" "}{tt("Modifier")}</Button>
      </div>

      {/* Aperçu médias (strip horizontal) */}
      {strip.length > 0 && (
        <div className="flex gap-2 overflow-x-auto mp-scroll pb-1">
          {strip.map((m) => (
            <img
              key={m.id}
              src={b64Src(m.thumbnail_b64) || undefined}
              alt={m.nom || dac.intitule}
              className="h-20 w-28 shrink-0 rounded-lg object-cover border border-ink-200 shadow-raise"
            />
          ))}
        </div>
      )}

      <div className="panel divide-y divide-ink-100">
        {items.map(([k, v]) => (
          <div
            key={k}
            className="flex items-start justify-between gap-4 px-4 py-2.5"
          >
            <span className="text-[13px] text-ink-600">{k}</span>
            <span className="text-[13px] font-semibold text-ink-900 text-end">
              {v}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}


/* ── Onglet Structures (dacStructuresList/Create) ─────────────────────────── */
function DetailStructures({
  dacId,
  structures,
  employes,
  onReload,
}: {
  dacId: string
  structures: Record<string, any>[]
  employes: Employe[]
  onReload: () => void
}) {
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)

  // ═══════════ AJOUT — types de structures (référentiel) ═══════════
  const [types, setTypes] = useState<Record<string, any>[]>([])
  const [loadingTypes, setLoadingTypes] = useState(false)
  // ═════════════════════════════════════════════════════════════════

  const [form, setForm] = useState<StructureDecRequest>({
    code: '',
    intitule: '',
    type_structure_id: '',
    parent_id: undefined,
    responsable_id: undefined,
    ordre: undefined,
    attributs: undefined,
  })

  // ═══════════ AJOUT — chargement des types au montage ═══════════
  useEffect(() => {
    let alive = true
    setLoadingTypes(true)
    orgListTypesStructures(true)
      .then((res) => {
        if (alive) setTypes(Array.isArray(res) ? res : [])
      })
      .catch(() => {
        if (alive) setTypes([])
      })
      .finally(() => {
        if (alive) setLoadingTypes(false)
      })
    return () => {
      alive = false
    }
  }, [])
  // ═════════════════════════════════════════════════════════════════

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await dacStructureCreate(dacId, {
        code: form.code,
        intitule: form.intitule,
        type_structure_id: form.type_structure_id,
        parent_id: form.parent_id || undefined,
        responsable_id: form.responsable_id || undefined,
        ordre: form.ordre,
        attributs: form.attributs,
      })
      setForm({
        code: '',
        intitule: '',
        type_structure_id: '',
        parent_id: undefined,
        responsable_id: undefined,
        ordre: undefined,
        attributs: undefined,
      })
      setOpen(false)
      onReload()
    } catch (err: any) {
      window.alert(err?.message || tt("Création de structure impossible."))
    } finally {
      setSaving(false)
    }
  }

  // Hauteur visuelle cohérente avec les autres Select (optionnel)
  const defaultTypeId =
    form.type_structure_id ||
    types.find((t) => t.code === 'BUREAU')?.id ||
    ''

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="label-micro">{tt("{{length}} structure(s)", { length: structures.length })}</div>
        <Button variant="accent" size="sm" onClick={() => setOpen((o) => !o)}>
          <Plus size={14} />{" "}{tt("Ajouter")}</Button>
      </div>

      {open && (
        <form onSubmit={submit} className="panel p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label={tt("Code")} required>
              <Input
                value={form.code}
                required
                onChange={(e) => setForm({ ...form, code: e.target.value })}
              />
            </Field>
            <Field label={tt("Ordre")} hint={tt("Position d'affichage")}>
              <Input
                type="number"
                value={form.ordre ?? ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    ordre: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
              />
            </Field>
          </div>

          <Field label={tt("Intitulé")} required>
            <Input
              value={form.intitule}
              required
              onChange={(e) => setForm({ ...form, intitule: e.target.value })}
            />
          </Field>

          {/* ═══════════ Type de structure — SELECT ═══════════ */}
          <Field
            label={tt("Type de structure")}
            required
            hint={loadingTypes ? tt("Chargement…") : tt("Référentiel de l’organigramme")}
          >
            <Select
              value={defaultTypeId}
              required
              disabled={loadingTypes || types.length === 0}
              onChange={(e) =>
                setForm({ ...form, type_structure_id: e.target.value })
              }
            >
              <option value="">
                {loadingTypes
                  ? tt("— Chargement —")
                  : types.length === 0
                    ? tt("— Aucun type disponible —")
                    : tt("— Choisir un type —")}
              </option>
              {types.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.libelle || t.code}
                  {t.code && t.libelle ? ` (${t.code})` : ''}
                </option>
              ))}
            </Select>
          </Field>

          {/* ═══════════ Structure parente — déjà OK ═══════════ */}
          <Field label={tt("Structure parente")}>
            <Select
              value={form.parent_id ?? ''}
              onChange={(e) =>
                setForm({ ...form, parent_id: e.target.value || undefined })
              }
            >
              <option value="">{tt("Aucune (racine du DAC)")}</option>
              {structures.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.intitule} ({s.code})
                </option>
              ))}
            </Select>
          </Field>

          {/* ═══════════ Responsable — SELECT employés ═══════════ */}
          <Field label={tt("Responsable")} hint={tt("Employés actifs")}>
            <Select
              value={form.responsable_id ?? ''}
              onChange={(e) =>
                setForm({ ...form, responsable_id: e.target.value || undefined })
              }
            >
              <option value="">{tt("— Aucun —")}</option>
              {employes.map((emp) => (
                <option key={String(emp.id)} value={String(emp.id)}>
                  {empLabel(emp)} (#{emp.matricule})
                </option>
              ))}
            </Select>
          </Field>

          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setOpen(false)}
            >{tt("Annuler")}</Button>
            <Button type="submit" variant="accent" size="sm" loading={saving}>{tt("Créer")}</Button>
          </div>
        </form>
      )}

      {/* ...le reste (liste des structures) reste IDENTIQUE... */}
      {structures.length === 0 ? (
        <EmptyState
          icon={Layers}
          title={tt("Aucune structure")}
          description={tt("Ajoutez la première structure de ce DAC.")}
        />
      ) : (
        <div className="space-y-2">
          {structures.map((s) => {
            const isOpen = expanded === s.id
            return (
              <div key={s.id} className="panel overflow-hidden">
                <button
                  onClick={() => setExpanded(isOpen ? null : s.id)}
                  className="w-full flex items-center gap-3 p-3 text-start hover:bg-ink-50/60 transition-colors"
                >
                  <div className="h-8 w-8 rounded-md bg-accent-100 border border-accent-300 flex items-center justify-center shrink-0">
                    <Layers size={14} className="text-accent-700" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-sm text-ink-900 truncate">
                      {s.intitule || s.code}
                    </div>
                    <div className="text-xs text-ink-500 truncate">{s.code}</div>
                  </div>
                  {isOpen ? (
                    <ChevronDown size={16} className="text-ink-400 shrink-0" />
                  ) : (
                    <ChevronRight size={16} className="text-ink-400 shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div className="border-t border-ink-100 px-3 py-3 bg-ink-50/40 space-y-1.5 text-[13px]">
                    <div className="flex items-center gap-1.5 label-micro mb-1">
                      <Briefcase size={12} />{" "}{tt("Détails")}</div>
                    {Object.entries(s)
                      .filter(
                        ([k]) =>
                          !['id', 'entreprise_id', 'created_at'].includes(k),
                      )
                      .map(([k, v]) => (
                        <div
                          key={k}
                          className="flex items-start justify-between gap-3"
                        >
                          <span className="text-ink-500">{k}</span>
                          <span className="font-medium text-ink-900 text-end truncate max-w-[60%]">
                            {v == null || v === '' ? '—' : String(v)}
                          </span>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}



/* ── Onglet Affectations (dacAffecterAgent/Retirer) ───────────────────────── */
function DetailAffectations({
  dacId,
  employes,
  agents,
  onReload,
}: {
  dacId: string
  employes: Employe[]
  agents: DacAgent[]
  onReload: () => void
}) {
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<AffectationDacRequest>({
    employe_id: '',
    role: 'agent',
    date_debut: '',
    date_fin: undefined,
    reference_acte: undefined,
  })

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.employe_id) return
    setSaving(true)
    try {
      await dacAffecterAgent(dacId, {
        employe_id: form.employe_id,
        role: form.role,
        date_debut: form.date_debut || undefined,
        date_fin: form.date_fin || undefined,
        reference_acte: form.reference_acte || undefined,
      })
      setForm({
        employe_id: '',
        role: 'agent',
        date_debut: '',
        date_fin: undefined,
        reference_acte: undefined,
      })
      setOpen(false)
      onReload()
    } catch (err: any) {
      window.alert(err?.message || tt("Affectation impossible."))
    } finally {
      setSaving(false)
    }
  }

  const retirer = async (agentId: string) => {
    if (!window.confirm(tt("Retirer cet agent du DAC ?"))) return
    try {
      await dacRetirerAgent(dacId, agentId)
      onReload()
    } catch (err: any) {
      window.alert(err?.message || tt("Retrait impossible."))
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="label-micro">{tt("{{length}} agent(s) affecté(s)", { length: agents.length })}</div>
        <Button variant="accent" size="sm" onClick={() => setOpen((o) => !o)}>
          <UserPlus size={14} />{" "}{tt("Affecter")}</Button>
      </div>

      {open && (
        <form onSubmit={submit} className="panel p-4 space-y-3">
          <Field label={tt("Agent")} required hint={tt("Employés actifs")}>
            <Select
              value={form.employe_id}
              required
              onChange={(e) => setForm({ ...form, employe_id: e.target.value })}
            >
              <option value="">{tt("— Choisir un employé —")}</option>
              {employes.map((e) => (
                <option key={String(e.id)} value={String(e.id)}>
                  {empLabel(e)} (#{e.matricule})
                </option>
              ))}
            </Select>
          </Field>
          <Field label={tt("Rôle")} required>
            <Select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            >
              <option value="agent">{tt("Agent")}</option>
              <option value="chef">{tt("Chef de centre")}</option>
              <option value="adjoint">{tt("Chef adjoint")}</option>
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={tt("Date de début")} required>
              <Input
                type="date"
                required
                value={form.date_debut ?? ''}
                onChange={(e) =>
                  setForm({ ...form, date_debut: e.target.value })
                }
              />
            </Field>
            <Field label={tt("Date de fin")} required>
              <Input
                type="date"
                required
                value={form.date_fin ?? ''}
                onChange={(e) =>
                  setForm({ ...form, date_fin: e.target.value || undefined })
                }
              />
            </Field>
          </div>
          <Field label={tt("Référence d'acte")}>
            <Input
              value={form.reference_acte ?? ''}
              onChange={(e) =>
                setForm({ ...form, reference_acte: e.target.value })
              }
            />
          </Field>
          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setOpen(false)}
            >{tt("Annuler")}</Button>
            <Button type="submit" variant="accent" size="sm" loading={saving}>{tt("Affecter")}</Button>
          </div>
        </form>
      )}

      {agents.length === 0 ? (
        <EmptyState
          icon={Users}
          title={tt("Aucune affectation")}
          description={tt("Affectez un agent à ce DAC.")}
        />
      ) : (
        <div className="space-y-2">
          {agents.map((a) => {
            const agentId = resolveAgentId(a)
            return (
              <div
                key={agentId ?? `${a.nom}-${a.matricule}`}
                className="panel p-3 flex items-center gap-3"
              >
                <div className="h-9 w-9 rounded-md bg-ink-900 text-white flex items-center justify-center text-xs font-bold shrink-0">
                  {String(a.nom || a.matricule).slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-sm text-ink-900 truncate flex items-center gap-1.5">
                    {a.nom || a.matricule}
                    {(a.est_chef || a.est_adjoint) && (
                      <CheckCircle2 size={13} className="text-success shrink-0" />
                    )}
                  </div>
                  <div className="text-xs text-ink-500 truncate">
                    {a.est_chef
                      ? tt("Chef de centre")
                      : a.est_adjoint
                        ? tt("Chef adjoint")
                        : a.fonction || tt("Agent")}{' '}
                    · #{a.matricule}
                  </div>
                </div>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => agentId && retirer(agentId)}
                  disabled={!agentId}
                >
                  <UserMinus size={14} />
                </Button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

/* ── Onglet Présence (annuaireAgents + getEmployeeWorkTimeNow) ────────────── */
function DetailPresence({
  dacId,
  agents,
}: {
  dacId: string
  agents: DacAgent[]
}) {
  const [rows, setRows] = useState<
    Array<{ agent: AnnuaireAgent; wt: EmployeeWorkTimeNow | null }>
  >([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const ann = await annuaireAgents({ dec_id: dacId }).catch(() => null)
      const list: AnnuaireAgent[] = ann?.agents ?? []
      const source: AnnuaireAgent[] = list.length
        ? list
        : agents.map(
            (a) =>
              ({
                matricule: a.matricule,
                nom: a.nom,
                prenom: '',
                fonction: a.fonction,
              }) as AnnuaireAgent,
          )
      const settled = await Promise.all(
        source.map(async (agent) => {
          // ✅ matricule d'abord (== emp.id côté backend), jamais undefined
          const empId = resolveAgentId(agent)
          const wt = empId
            ? await getEmployeeWorkTimeNow(empId).catch(() => null)
            : null
          return { agent, wt }
        }),
      )
      setRows(settled)
    } catch {
      setRows([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line
  }, [dacId])

  const total = rows.length
  const presents = rows.filter((r) =>
    ['en service', 'en pause'].includes(r.wt?.status ?? ''),
  ).length
  const absents = rows.filter((r) => r.wt?.status === 'absent').length
  const taux = total ? Math.round((presents / total) * 100) : 0

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="label-micro">{tt("Présence du jour (temps réel)")}</div>
        <Button variant="outline" size="sm" onClick={load}>
          <RefreshCw size={14} />
        </Button>
      </div>

      {loading ? (
        <LoadingBlock label={tt("Chargement de la présence…")} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title={tt("Indisponible")}
          description={tt("Aucun agent à suivre pour ce DAC.")}
        />
      ) : (
        <>
          <div className="grid grid-cols-4 gap-2">
            <PresenceTile label={tt("Total")} value={total} />
            <PresenceTile label={tt("Présents")} value={presents} accent />
            <PresenceTile label={tt("Absents")} value={absents} />
            <PresenceTile label={tt("Taux")} value={`${taux}%`} />
          </div>

          <div className="space-y-1.5">
            {rows.map(({ agent, wt }) => {
              const empId = resolveAgentId(agent)
              const nom =
                [agent.prenom, agent.nom].filter(Boolean).join(' ') ||
                agent.nom ||
                empId ||
                '—'
              const statut = wt?.status || '—'
              const isPresent = ['en service', 'en pause'].includes(statut)
              return (
                <div
                  key={empId ?? `${agent.nom}-${agent.matricule}`}
                  className="panel p-2.5 flex items-center gap-2.5"
                >
                  <div className="h-7 w-7 rounded-md bg-ink-100 text-ink-600 flex items-center justify-center text-[10px] font-bold shrink-0">
                    {String(nom).slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-semibold text-ink-900 truncate">
                      {nom}
                    </div>
                    <div className="text-[11px] text-ink-500 truncate">
                      {wt
                        ? `${wt.planning?.debut ?? '—'}–${wt.planning?.fin ?? '—'} · ${wt.minutes_travaillees ?? 0} min`
                        : agent.fonction || '—'}
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${isPresent ? 'bg-accent-50 border-accent-300 text-accent-700' : 'bg-ink-50 border-ink-200 text-ink-600'}`}
                  >
                    {statut}
                  </span>
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}

function PresenceTile({
  label,
  value,
  accent,
}: {
  label: string
  value: React.ReactNode
  accent?: boolean
}) {
  return (
    <div
      className={`rounded-lg border px-2 py-2.5 text-center ${accent ? 'bg-accent-50 border-accent-200' : 'bg-paper border-ink-200'}`}
    >
      <div className="font-display text-lg text-ink-900 leading-none">
        {value}
      </div>
      <div className="text-[10px] uppercase tracking-wider text-ink-500 font-semibold mt-1">
        {label}
      </div>
    </div>
  )
}

/* ── Onglet Médias (media_api : list/upload/download/delete) ───────────────── */
function DetailMedias({
  dacId,
  medias,
  onReload,
}: {
  dacId: string
  medias: EntiteMediaDTO[]
  onReload: () => void
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)

  const onPickFile = () => fileRef.current?.click()

  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const isImage = file.type.startsWith('image/')
      await uploadMediaEntite(ENTITE_TYPE, dacId, {
        file,
        media_type: isImage ? 'photo' : 'document',
        nom: file.name,
      })
      onReload()
    } catch (err: any) {
      window.alert(err?.message || tt("Upload impossible."))
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const onDownload = async (m: EntiteMediaDTO) => {
    setBusyId(m.id)
    try {
      const payload = await downloadMediaEntite(ENTITE_TYPE, dacId, m.id)
      saveBlob(payload)
    } catch (err: any) {
      window.alert(err?.message || tt("Téléchargement impossible."))
    } finally {
      setBusyId(null)
    }
  }

  const onDelete = async (m: EntiteMediaDTO) => {
    if (!window.confirm(`Supprimer « ${m.nom || 'ce média'} » ?`)) return
    setBusyId(m.id)
    try {
      await deleteMediaEntite(ENTITE_TYPE, dacId, m.id)
      onReload()
    } catch (err: any) {
      window.alert(err?.message || tt("Suppression impossible."))
    } finally {
      setBusyId(null)
    }
  }

  const isImageMedia = (m: EntiteMediaDTO) =>
    m.media_type === 'photo' ||
    (m.mime_type || '').startsWith('image/') ||
    !!m.thumbnail_b64

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="label-micro">{tt("{{length}} média(s)", { length: medias.length })}</div>
        <Button
          variant="accent"
          size="sm"
          onClick={onPickFile}
          loading={uploading}
        >
          <Upload size={14} />{" "}{tt("Ajouter")}</Button>
        <input
          ref={fileRef}
          type="file"
          className="hidden"
          onChange={onFileChange}
        />
      </div>

      {medias.length === 0 ? (
        <EmptyState
          icon={ImageIcon}
          title={tt("Aucun média")}
          description={tt("Ce DAC n'a aucun média. Ajoutez une photo ou un document.")}
        />
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {medias.map((m) => {
            const src = b64Src(m.thumbnail_b64)
            const image = isImageMedia(m)
            return (
              <div key={m.id} className="panel overflow-hidden">
                {image && src ? (
                  <img
                    src={src}
                    alt={m.nom || tt("média")}
                    className="h-32 w-full object-cover"
                  />
                ) : (
                  <div className="h-32 w-full flex items-center justify-center bg-ink-50 text-ink-400">
                    <FileText size={32} />
                  </div>
                )}
                <div className="p-2.5">
                  <div className="text-[13px] font-semibold text-ink-900 truncate">
                    {m.nom || tt("Sans nom")}
                  </div>
                  {m.description && (
                    <div className="text-[11px] text-ink-500 line-clamp-2">
                      {m.description}
                    </div>
                  )}
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    {m.media_type && (
                      <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded border bg-ink-50 border-ink-200 text-ink-500">
                        {m.media_type}
                      </span>
                    )}
                    {(m.tags || []).map((t: string) => (
                      <span
                        key={t}
                        className="text-[10px] px-1.5 py-0.5 rounded border bg-accent-50 border-accent-200 text-accent-700"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onDownload(m)}
                      loading={busyId === m.id}
                    >
                      <Download size={13} />{" "}{tt("Télécharger")}</Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => onDelete(m)}
                      disabled={busyId === m.id}
                    >
                      <Trash2 size={13} />
                    </Button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}