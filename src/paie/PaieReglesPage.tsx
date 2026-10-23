import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import toast, { Toaster } from 'react-hot-toast'
import {
  Plus, Pencil, Trash2, ToggleLeft, ToggleRight, Sparkles, Search, Scale,
  X, ChevronDown, Save, Users, Info, Star, User, Clock,
  CheckCircle, CalendarCheck, Home, Briefcase, Building2,
  ClipboardCheck, Trophy, Calendar, Ban, Link2Off,
  ArrowLeft, UserPlus, UserMinus,
} from 'lucide-react'
import {
  listReglesPaie,
  createReglePaie,
  updateReglePaie,
  deleteReglePaie,
  toggleReglePaie,
  seedReglesSenegal,
  listRegimes,
  createRegime,
  updateRegime,
  deleteRegime,
  setRegimeDefaut,
  getConfigPaie,
  assignerRegimeEmploye,
  retirerRegimeEmploye,
  getRegimeEmploye,
  getSalaireRule,
  updateSalaireRule,
} from '../lib/api_routes/pai_api'
import {
  api
}from '@/lib/api'
import { getEmployes } from '@/lib/api_routes/emp_api'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Field } from '../components/ui/Field'
import { LoadingBlock, Spinner } from '../components/ui/Loading'
import { createPortal } from 'react-dom'

/* ═══════════════════════════════════════════════════════════════════════
   CONSTANTES & HELPERS
   ═══════════════════════════════════════════════════════════════════════ */
const CATEGORIES = [
  { v: 'prime_competence',     l: 'Prime — compétence' },
  { v: 'prime_resultat',       l: 'Prime — résultat' },
  { v: 'indemnite_transport',  l: 'Indemnité — transport' },
  { v: 'indemnite_repas',      l: 'Indemnité — repas' },
  { v: 'indemnite_logement',   l: 'Indemnité — logement' },
  { v: 'retenue',              l: 'Retenue' },
  { v: 'autre',                l: 'Autre' },
]

const MODES_CALCUL: Record<string, string> = {
  fixe:             'Montant fixe',
  pct_brut:         '% du brut',
  pct_base:         '% du salaire de base',
  pct_salaire_ref:  "% d'un salaire de référence",
  formule:          'Formule libre',
}

const MOIS = [
  { v: 1, l: 'Jan' }, { v: 2, l: 'Fév' }, { v: 3, l: 'Mar' },
  { v: 4, l: 'Avr' }, { v: 5, l: 'Mai' }, { v: 6, l: 'Juin' },
  { v: 7, l: 'Juil' }, { v: 8, l: 'Août' }, { v: 9, l: 'Sep' },
  { v: 10, l: 'Oct' }, { v: 11, l: 'Nov' }, { v: 12, l: 'Déc' },
]

const TYPES_CONTRAT = ['CDI', 'CDD', 'Stage', 'Intérim', 'Apprentissage']

function emptyRegle() {
  return {
    code: '', libelle: '', description: '',
    categorie: 'prime_competence',
    actif: true, ordre_calcul: 100,
    mode_calcul: 'fixe',
    montant_fixe: null, pourcentage: null, salaire_ref: null,
    plafond_montant: null, plancher_montant: null,
    imposable: true, est_deduction: false, prorata_presence: false,
    mi_prime_seuil_pct: null, zero_si_pct: null,
    regime_id: null, conditions: {},
  }
}

function emptyRegime() {
  return { code: '', libelle: '', description: '', actif: true, mode_salaire_override: null }
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

/** Helper appelant la route backend réelle PATCH /api/paie/employes/{id}/mode-salaire */
async function setEmployeModeSalaire(empId: string, body: Record<string, any>) {
  return api(`/api/paie/employes/${empId}/mode-salaire`, { method: 'PATCH', body })
}

const categorieLabel = (v: string) => CATEGORIES.find((c) => c.v === v)?.l ?? v
const modeLabel = (v: string) => MODES_CALCUL[v] ?? v

function formatMontant(r: any): string {
  if (r.mode_calcul === 'fixe' && r.montant_fixe != null)
    return new Intl.NumberFormat('fr-FR').format(r.montant_fixe) + ' F'
  if (
    (r.mode_calcul === 'pct_brut' || r.mode_calcul === 'pct_base' || r.mode_calcul === 'pct_salaire_ref') &&
    r.pourcentage != null
  )
    return r.pourcentage + ' %'
  return '—'
}

type Conditions = Record<string, any>

function countActiveConditions(c: Conditions): number {
  if (!c) return 0
  let n = 0
  const keys = [
    'anciennete_min_mois','anciennete_max_mois','presence_min_pct','jours_travailles_min',
    'presentiel_obligatoire','types_contrat','postes','departements','hors_periode_essai',
    'score_min','kpi_atteint','mois_application','invalide_si_sanction',
    'invalide_si_demission','invalide_si_absence_injustifiee_min','non_cumulable_avec',
  ]
  for (const k of keys) {
    const v = c[k]
    if (v === undefined || v === null || v === '' || v === false) continue
    if (Array.isArray(v) && v.length === 0) continue
    n++
  }
  return n
}

/* ═══════════════════════════════════════════════════════════════════════
   COMPOSANTS UTILITAIRES
   ═══════════════════════════════════════════════════════════════════════ */
function Counter({ label, value, tone }: { label: string; value: number; tone: 'ink' | 'emerald' | 'amber' | 'rose' }) {
  const tones = {
    ink:     { border: '#D9D6C6', dot: 'linear-gradient(135deg, #928E7C 0%, #494638 100%)', text: '#2F2D24' },
    emerald: { border: '#A7F3D0', dot: 'linear-gradient(135deg, #34D399 0%, #059669 100%)', text: '#065F46' },
    amber:   { border: '#FDE68A', dot: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)', text: '#92400E' },
    rose:    { border: '#FECACA', dot: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)', text: '#991B1B' },
  }[tone]
  return (
    <div className="panel panel-hover px-4 py-3" style={{ borderColor: tones.border }}>
      <div className="flex items-center gap-2 mb-1.5">
        <span className="inline-block w-[10px] h-[10px] rounded-[2px]" style={{ background: tones.dot }} />
        <span className="label-micro" style={{ color: tones.text, opacity: 0.75 }}>{label}</span>
      </div>
      <div className="font-mono text-2xl font-bold tabular-nums" style={{ color: tones.text }}>{value}</div>
    </div>
  )
}

function ToggleRow({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-start gap-3 p-2.5 rounded-md border border-ink-200 bg-white cursor-pointer hover:border-ink-300 transition-all">
      <button type="button" onClick={(e) => { e.preventDefault(); onChange(!checked) }}
        className="mt-0.5 shrink-0 relative w-9 h-5 rounded-full transition-colors"
        style={{ background: checked ? '#059669' : '#D9D6C6' }}>
        <span className="absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all" style={{ left: checked ? '18px' : '2px' }} />
      </button>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold text-ink-900">{label}</div>
        {hint && <div className="text-[11px] text-ink-500 mt-0.5">{hint}</div>}
      </div>
    </label>
  )
}

function ChipPicker({ options, values, onChange }: { options: string[]; values: string[]; onChange: (v: string[]) => void }) {
  const toggle = (o: string) => values.includes(o) ? onChange(values.filter((v) => v !== o)) : onChange([...values, o])
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const sel = values.includes(o)
        return (
          <button key={o} type="button" onClick={() => toggle(o)}
            className="px-3 h-8 rounded-md text-[12px] font-semibold transition-all"
            style={{
              background: sel ? '#FFF8D6' : '#FFFFFF',
              color: sel ? '#0F0E0A' : '#494638',
              border: sel ? '1px solid #FFE26B' : '1px solid #E5E2D2',
            }}>{o}</button>
        )
      })}
    </div>
  )
}

function TagInput({ label, hint, values, onChange, placeholder }: { label: string; hint?: string; values: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const [draft, setDraft] = useState('')
  const add = () => {
    const v = draft.trim()
    if (!v) return
    if (values.includes(v)) { setDraft(''); return }
    onChange([...values, v]); setDraft('')
  }
  return (
    <div>
      <div className="label-micro mb-1.5">{label}</div>
      <div className="flex flex-wrap gap-1.5 mb-2">
        {values.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 px-2 h-7 rounded-md text-[11px] font-semibold bg-ink-50 border border-ink-200 text-ink-800">
            {v}
            <button type="button" onClick={() => onChange(values.filter((x) => x !== v))} className="inline-flex items-center justify-center hover:text-rose-600" aria-label={`Retirer ${v}`}>
              <X size={12} />
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-1.5">
        <Input value={draft} onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }}
          placeholder={placeholder} />
        <button type="button" onClick={add} disabled={!draft.trim()}
          className="inline-flex items-center gap-1 px-3 h-10 rounded-md text-[12px] font-semibold border border-ink-200 bg-white shadow-flat hover:border-ink-300 disabled:opacity-40">
          <Plus size={14} />Ajouter
        </button>
      </div>
      {hint && <div className="mt-1 text-[11px] text-ink-500">{hint}</div>}
    </div>
  )
}

function Section({ icon, title, summary, active, children }: { icon: React.ReactNode; title: string; summary?: string; active: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(active)
  return (
    <div className="rounded-md border bg-white shadow-flat overflow-hidden transition-all"
      style={{
        borderColor: active ? '#FFE26B' : '#E5E2D2',
        background: active ? 'linear-gradient(180deg, #FFFDF2 0%, #FFFFFF 100%)' : '#FFFFFF',
      }}>
      <button type="button" onClick={() => setOpen((s) => !s)}
        className="w-full px-3 py-2.5 flex items-center gap-3 text-left hover:bg-ink-50/40 transition-colors">
        <span className="inline-flex items-center justify-center h-8 w-8 rounded-md shrink-0"
          style={{
            background: active ? '#FFF8D6' : '#F5F2E5',
            color: active ? '#7A5800' : '#494638',
            border: active ? '1px solid #FFE26B' : '1px solid #E5E2D2',
          }}>{icon}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-ink-900">{title}</span>
            {active && <CheckCircle size={14} style={{ color: '#D97706' }} />}
          </div>
          {summary && <div className="text-[11px] text-ink-600 truncate">{summary}</div>}
        </div>
        <ChevronDown size={18} style={{ color: '#928E7C', transform: open ? 'rotate(180deg)' : undefined, transition: 'transform 0.2s' }} />
      </button>
      {open && <div className="px-3 pb-3 pt-1 border-t border-ink-200/60">{children}</div>}
    </div>
  )
}

function Avatar({ emp, big = false }: { emp: any; big?: boolean }) {
  const initials = `${emp.nom?.[0] ?? ''}${emp.prenom?.[0] ?? ''}`.toUpperCase() || '?'
  const src = emp.avatar_url || (emp.photo_b64 ? `data:image/png;base64,${emp.photo_b64}` : undefined)
  const size = big ? 'h-14 w-14 text-xl' : 'h-10 w-10 text-sm'
  return (
    <div className={`relative flex ${size} shrink-0 items-center justify-center overflow-hidden rounded-md bg-ink-100 font-mono font-bold text-ink-700 border border-ink-200 shadow-flat`}>
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : initials}
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════════════
   SUMMARIZERS (conditions)
   ═══════════════════════════════════════════════════════════════════════ */
function summarizeAnciennete(c: Conditions) {
  const min = c.anciennete_min_mois, max = c.anciennete_max_mois
  if (min != null && max != null) return `Entre ${min} et ${max} mois`
  if (min != null) return `≥ ${min} mois`
  if (max != null) return `≤ ${max} mois`
  return undefined
}
function summarizePresence(c: Conditions) {
  const parts: string[] = []
  if (c.presence_min_pct != null) parts.push(`≥ ${c.presence_min_pct}%`)
  if (c.jours_travailles_min != null) parts.push(`≥ ${c.jours_travailles_min}j`)
  return parts.length ? parts.join(' · ') : undefined
}
function summarizePostesDepts(c: Conditions) {
  const parts: string[] = []
  if (Array.isArray(c.postes) && c.postes.length) parts.push(`${c.postes.length} poste(s)`)
  if (Array.isArray(c.departements) && c.departements.length) parts.push(`${c.departements.length} dépt(s)`)
  return parts.length ? parts.join(' · ') : undefined
}
function summarizePerf(c: Conditions) {
  const parts: string[] = []
  if (c.score_min != null) parts.push(`Score ≥ ${c.score_min}`)
  if (c.kpi_atteint) parts.push('KPI atteint')
  return parts.length ? parts.join(' · ') : undefined
}
function summarizeMois(c: Conditions) {
  if (!Array.isArray(c.mois_application) || c.mois_application.length === 0) return undefined
  if (c.mois_application.length === 12) return 'Tous les mois'
  return c.mois_application.map((m: number) => MOIS.find((x) => x.v === m)?.l).filter(Boolean).join(', ')
}
function summarizeAnnulation(c: Conditions) {
  const parts: string[] = []
  if (c.invalide_si_sanction) parts.push('Sanction')
  if (c.invalide_si_demission) parts.push('Démission')
  if (c.invalide_si_absence_injustifiee_min != null) parts.push(`Absences ≥ ${c.invalide_si_absence_injustifiee_min}j`)
  return parts.length ? parts.join(' · ') : undefined
}

/* ═══════════════════════════════════════════════════════════════════════
   CONDITIONS FORM
   ═══════════════════════════════════════════════════════════════════════ */
function ConditionsForm({ value, onChange, otherRuleCodes = [] }: { value: Conditions; onChange: (next: Conditions) => void; otherRuleCodes?: string[] }) {
  const set = (patch: Partial<Conditions>) => {
    const next = { ...value, ...patch }
    Object.keys(next).forEach((k) => {
      const v = next[k]
      if (v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0)) delete next[k]
    })
    onChange(next)
  }
  return (
    <div className="space-y-2">
      <Section icon={<Clock size={18} />} title="Ancienneté"
        summary={summarizeAnciennete(value)} active={value.anciennete_min_mois != null || value.anciennete_max_mois != null}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Ancienneté minimale (mois)">
            <Input type="number" min={0} value={value.anciennete_min_mois ?? ''}
              onChange={(e) => set({ anciennete_min_mois: e.target.value === '' ? null : Number(e.target.value) })}
              placeholder="Ex : 6" />
          </Field>
          <Field label="Ancienneté maximale (mois)">
            <Input type="number" min={0} value={value.anciennete_max_mois ?? ''}
              onChange={(e) => set({ anciennete_max_mois: e.target.value === '' ? null : Number(e.target.value) })}
              placeholder="Ex : 35" />
          </Field>
        </div>
      </Section>

      <Section icon={<CalendarCheck size={18} />} title="Présence"
        summary={summarizePresence(value)} active={value.presence_min_pct != null || value.jours_travailles_min != null}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Présence minimale (%)" hint="Pourcentage de présence requis sur le mois">
            <Input type="number" min={0} max={100} step="0.1" value={value.presence_min_pct ?? ''}
              onChange={(e) => set({ presence_min_pct: e.target.value === '' ? null : Number(e.target.value) })}
              placeholder="Ex : 80" />
          </Field>
          <Field label="Jours travaillés minimum">
            <Input type="number" min={0} value={value.jours_travailles_min ?? ''}
              onChange={(e) => set({ jours_travailles_min: e.target.value === '' ? null : Number(e.target.value) })}
              placeholder="Ex : 15" />
          </Field>
        </div>
      </Section>

      <Section icon={<Home size={18} />} title="Mode de travail"
        summary={value.presentiel_obligatoire ? 'Présentiel obligatoire' : undefined} active={!!value.presentiel_obligatoire}>
        <ToggleRow label="Présentiel obligatoire" hint="La règle ne s'applique pas aux télétravailleurs"
          checked={!!value.presentiel_obligatoire}
          onChange={(v) => set({ presentiel_obligatoire: v ? true : undefined })} />
      </Section>

      <Section icon={<Briefcase size={18} />} title="Types de contrat"
        summary={Array.isArray(value.types_contrat) && value.types_contrat.length > 0 ? value.types_contrat.join(', ') : undefined}
        active={Array.isArray(value.types_contrat) && value.types_contrat.length > 0}>
        <ChipPicker options={TYPES_CONTRAT} values={value.types_contrat ?? []} onChange={(v) => set({ types_contrat: v })} />
      </Section>

      <Section icon={<Building2 size={18} />} title="Postes & départements"
        summary={summarizePostesDepts(value)}
        active={(Array.isArray(value.postes) && value.postes.length > 0) || (Array.isArray(value.departements) && value.departements.length > 0)}>
        <div className="space-y-3">
          <TagInput label="Postes ciblés" hint="Tapez Entrée pour ajouter un poste"
            values={value.postes ?? []} onChange={(v) => set({ postes: v })}
            placeholder="Ex : Directeur, Chef de service…" />
          <TagInput label="Départements ciblés" hint="Tapez Entrée pour ajouter un département"
            values={value.departements ?? []} onChange={(v) => set({ departements: v })}
            placeholder="Ex : Commercial, Production…" />
        </div>
      </Section>

      <Section icon={<ClipboardCheck size={18} />} title="Période d'essai"
        summary={value.hors_periode_essai ? "Exclut la période d'essai" : undefined} active={!!value.hors_periode_essai}>
        <ToggleRow label="Hors période d'essai uniquement" hint="Ne s'applique pas pendant les premiers mois (selon contrat)"
          checked={!!value.hors_periode_essai}
          onChange={(v) => set({ hors_periode_essai: v ? true : undefined })} />
      </Section>

      <Section icon={<Trophy size={18} />} title="Performance & KPI"
        summary={summarizePerf(value)} active={value.score_min != null || !!value.kpi_atteint}>
        <div className="space-y-3">
          <Field label="Score minimal d'évaluation" hint="Sur 5">
            <Input type="number" min={0} max={5} step="0.1" value={value.score_min ?? ''}
              onChange={(e) => set({ score_min: e.target.value === '' ? null : Number(e.target.value) })}
              placeholder="Ex : 4.5" />
          </Field>
          <ToggleRow label="KPI atteint requis" hint="L'employé doit avoir atteint son objectif mensuel"
            checked={!!value.kpi_atteint} onChange={(v) => set({ kpi_atteint: v ? true : undefined })} />
        </div>
      </Section>

      <Section icon={<Calendar size={18} />} title="Mois d'application"
        summary={summarizeMois(value)} active={Array.isArray(value.mois_application) && value.mois_application.length > 0}>
        <div>
          <div className="text-[11px] text-ink-500 mb-2">Sélectionne les mois où la règle s'applique. Laisser vide = tous les mois.</div>
          <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
            {MOIS.map((m) => {
              const sel = (value.mois_application ?? []).includes(m.v)
              return (
                <button key={m.v} type="button"
                  onClick={() => {
                    const cur = value.mois_application ?? []
                    const next = sel ? cur.filter((x: number) => x !== m.v) : [...cur, m.v].sort((a: number, b: number) => a - b)
                    set({ mois_application: next })
                  }}
                  className="h-9 rounded-md text-[11px] font-semibold transition-all"
                  style={{
                    background: sel ? '#FFF8D6' : '#FFFFFF',
                    color: sel ? '#0F0E0A' : '#494638',
                    border: sel ? '1px solid #FFE26B' : '1px solid #E5E2D2',
                  }}>{m.l}</button>
              )
            })}
          </div>
        </div>
      </Section>

      <Section icon={<Ban size={18} />} title="Causes d'annulation"
        summary={summarizeAnnulation(value)}
        active={!!value.invalide_si_sanction || !!value.invalide_si_demission || value.invalide_si_absence_injustifiee_min != null}>
        <div className="space-y-3">
          <ToggleRow label="Annulée en cas de sanction disciplinaire" checked={!!value.invalide_si_sanction}
            onChange={(v) => set({ invalide_si_sanction: v ? true : undefined })} />
          <ToggleRow label="Annulée en cas de démission" checked={!!value.invalide_si_demission}
            onChange={(v) => set({ invalide_si_demission: v ? true : undefined })} />
          <Field label="Annulée si absences injustifiées ≥" hint="Nombre de jours d'absence injustifiée déclenchant l'annulation">
            <Input type="number" min={0} value={value.invalide_si_absence_injustifiee_min ?? ''}
              onChange={(e) => set({ invalide_si_absence_injustifiee_min: e.target.value === '' ? null : Number(e.target.value) })}
              placeholder="Ex : 2" />
          </Field>
        </div>
      </Section>

      <Section icon={<Link2Off size={18} />} title="Non-cumul"
        summary={Array.isArray(value.non_cumulable_avec) && value.non_cumulable_avec.length > 0 ? `${value.non_cumulable_avec.length} règle(s)` : undefined}
        active={Array.isArray(value.non_cumulable_avec) && value.non_cumulable_avec.length > 0}>
        <div className="space-y-2">
          <div className="text-[11px] text-ink-500">Cocher les règles qui ne peuvent pas se cumuler avec celle-ci.</div>
          {otherRuleCodes.length === 0 ? (
            <div className="text-[12px] text-ink-500 italic py-2">Aucune autre règle disponible.</div>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {otherRuleCodes.map((code) => {
                const sel = (value.non_cumulable_avec ?? []).includes(code)
                return (
                  <button key={code} type="button"
                    onClick={() => {
                      const cur = value.non_cumulable_avec ?? []
                      const next = sel ? cur.filter((x: string) => x !== code) : [...cur, code]
                      set({ non_cumulable_avec: next })
                    }}
                    className="px-2.5 h-8 rounded-md font-mono text-[11px] font-bold transition-all"
                    style={{
                      background: sel ? '#FEE2E2' : '#FFFFFF',
                      color: sel ? '#991B1B' : '#494638',
                      border: sel ? '1px solid #FCA5A5' : '1px solid #E5E2D2',
                    }}>{code}</button>
                )
              })}
            </div>
          )}
        </div>
      </Section>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════════════
   REGLE EDITOR (modal)
   ═══════════════════════════════════════════════════════════════════════ */
function RegleEditor({
  initial, regimes, allRules, onClose, onSaved,
}: {
  initial: any
  regimes: any[]
  allRules: any[]
  onClose: () => void
  onSaved: () => void | Promise<void>
}) {
  const [r, setR] = useState<any>(initial)
  const [saving, setSaving] = useState(false)
  const isEdit = Boolean(r.id)
  const set = (k: string, v: any) => setR((cur: any) => ({ ...cur, [k]: v }))

  const otherRuleCodes = useMemo(
    () => allRules.filter((x) => x.id !== r.id).map((x) => x.code).filter(Boolean),
    [allRules, r.id]
  )

  const isPct = ['pct_brut', 'pct_base', 'pct_salaire_ref'].includes(r.mode_calcul)

  const handleSave = async () => {
    if (!r.code?.trim()) { toast.error('Code obligatoire'); return }
    if (!r.libelle?.trim()) { toast.error('Libellé obligatoire'); return }
    setSaving(true)
    try {
      const payload: any = {
        libelle: r.libelle,
        description: r.description ?? '',
        categorie: r.categorie,
        actif: !!r.actif,
        ordre_calcul: r.ordre_calcul ?? 100,
        mode_calcul: r.mode_calcul,
        montant_fixe: r.mode_calcul === 'fixe' ? r.montant_fixe : null,
        pourcentage: isPct ? r.pourcentage : null,
        salaire_ref: r.mode_calcul === 'pct_salaire_ref' ? r.salaire_ref : null,
        plafond_montant: r.plafond_montant,
        plancher_montant: r.plancher_montant,
        imposable: !!r.imposable,
        est_deduction: !!r.est_deduction,
        prorata_presence: !!r.prorata_presence,
        mi_prime_seuil_pct: r.mi_prime_seuil_pct,
        zero_si_pct: r.zero_si_pct,
        regime_id: r.regime_id || null,
        conditions: r.conditions ?? {},
      }
      if (isEdit) {
        await updateReglePaie(r.id, payload)
        toast.success('Règle mise à jour')
      } else {
        await createReglePaie({ ...payload, code: r.code })
        toast.success('Règle créée')
      }
      await onSaved()
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur sauvegarde')
    } finally {
      setSaving(false)
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-10 pb-10 px-4 overflow-y-auto bg-ink-900/40 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-3xl panel overflow-hidden animate-slide-up shadow-lift">
        <div className="relative px-6 py-4 border-b border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent flex items-center gap-3">
          <div className="h-10 w-10 rounded-md flex items-center justify-center text-ink-900 shadow-raise shrink-0"
            style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }}>
            <Scale size={22} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="label-micro">{isEdit ? 'Modification' : 'Création'}</div>
            <div className="font-display text-2xl text-ink-900 leading-tight truncate">
              {isEdit ? (r.libelle || r.code) : 'Nouvelle règle'}
            </div>
          </div>
          <button onClick={onClose} className="h-8 w-8 rounded-md border border-ink-200 bg-white shadow-flat hover:bg-ink-50 inline-flex items-center justify-center shrink-0">
            <X size={18} />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5 max-h-[72vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Code *" hint={isEdit ? 'Non modifiable' : 'Identifiant unique'}>
              <Input value={r.code ?? ''} disabled={isEdit} className="font-mono"
                onChange={(e) => set('code', e.target.value.toUpperCase().replace(/\s+/g, '_'))}
                placeholder="PRIME_ANC" />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Libellé *">
                <Input value={r.libelle ?? ''} onChange={(e) => set('libelle', e.target.value)} placeholder="Prime d'ancienneté" />
              </Field>
            </div>
          </div>

          <Field label="Description">
            <Input value={r.description ?? ''} onChange={(e) => set('description', e.target.value)} placeholder="Brève description de la règle" />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Catégorie">
              <select className="input-base" value={r.categorie} onChange={(e) => set('categorie', e.target.value)}>
                {CATEGORIES.map((c) => <option key={c.v} value={c.v}>{c.l}</option>)}
              </select>
            </Field>
            <Field label="Régime ciblé" hint="Laisser « Toutes » pour appliquer globalement">
              <select className="input-base" value={r.regime_id ?? ''} onChange={(e) => set('regime_id', e.target.value || null)}>
                <option value="">Toutes (global)</option>
                {regimes.map((rg) => <option key={rg.id} value={rg.id}>{rg.libelle}</option>)}
              </select>
            </Field>
            <Field label="Ordre de calcul" hint="Plus petit = calculé en premier">
              <Input type="number" value={r.ordre_calcul ?? 100} onChange={(e) => set('ordre_calcul', Number(e.target.value) || 100)} />
            </Field>
          </div>

          <div>
            <div className="label-micro mb-2">Mode de calcul</div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {Object.entries(MODES_CALCUL).map(([k, l]) => {
                const sel = r.mode_calcul === k
                return (
                  <button key={k} type="button" onClick={() => set('mode_calcul', k)}
                    className="p-2.5 rounded-md border text-left transition-all"
                    style={{
                      borderColor: sel ? '#F5C518' : '#D9D6C6',
                      background: sel ? 'linear-gradient(180deg, #FFFDF2 0%, #FFF8D6 100%)' : '#FFFFFF',
                    }}>
                    <div className="text-[12px] font-semibold text-ink-900">{l}</div>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {r.mode_calcul === 'fixe' && (
              <Field label="Montant fixe (FCFA)">
                <Input type="number" value={r.montant_fixe ?? ''}
                  onChange={(e) => set('montant_fixe', e.target.value === '' ? null : Number(e.target.value))}
                  placeholder="Ex : 25000" />
              </Field>
            )}
            {isPct && (
              <Field label="Pourcentage (%)">
                <Input type="number" step="0.01" value={r.pourcentage ?? ''}
                  onChange={(e) => set('pourcentage', e.target.value === '' ? null : Number(e.target.value))}
                  placeholder="Ex : 5" />
              </Field>
            )}
            {r.mode_calcul === 'pct_salaire_ref' && (
              <Field label="Salaire de référence">
                <Input type="number" value={r.salaire_ref ?? ''}
                  onChange={(e) => set('salaire_ref', e.target.value === '' ? null : Number(e.target.value))}
                  placeholder="Base utilisée pour le %" />
              </Field>
            )}
            <Field label="Plancher (min)">
              <Input type="number" value={r.plancher_montant ?? ''}
                onChange={(e) => set('plancher_montant', e.target.value === '' ? null : Number(e.target.value))} />
            </Field>
            <Field label="Plafond (max)">
              <Input type="number" value={r.plafond_montant ?? ''}
                onChange={(e) => set('plafond_montant', e.target.value === '' ? null : Number(e.target.value))} />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <ToggleRow label="Imposable" hint="Soumis aux cotisations/impôts" checked={!!r.imposable} onChange={(v) => set('imposable', v)} />
            <ToggleRow label="Retenue (déduction)" hint="Soustrait du salaire au lieu d'ajouter" checked={!!r.est_deduction} onChange={(v) => set('est_deduction', v)} />
            <ToggleRow label="Prorata de présence" hint="Réduit proportionnellement selon présence" checked={!!r.prorata_presence} onChange={(v) => set('prorata_presence', v)} />
            <ToggleRow label="Règle active" checked={!!r.actif} onChange={(v) => set('actif', v)} />
          </div>

          <div>
            <div className="label-micro mb-2">Conditions d'application</div>
            <ConditionsForm value={r.conditions ?? {}} onChange={(c) => set('conditions', c)} otherRuleCodes={otherRuleCodes} />
          </div>
        </div>

        <div className="px-6 py-4 border-t border-ink-200 bg-gradient-to-t from-ink-50/40 to-transparent flex items-center justify-end gap-2">
          <Button onClick={onClose} className="btn-ghost">Annuler</Button>
          <Button onClick={handleSave} disabled={saving} className="btn-primary">
            {saving ? <Spinner className="h-4 w-4" /> : <Save size={16} />}
            {isEdit ? 'Enregistrer' : 'Créer la règle'}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  )
}

/* ═══════════════════════════════════════════════════════════════════════
   REGIME EDITOR (modal) — création / édition infos de base
   ═══════════════════════════════════════════════════════════════════════ */
/* ═══════════════════════════════════════════════════════════════════════
   REGIME EDITOR (modal) — création / édition infos de base
   ═══════════════════════════════════════════════════════════════════════ */
function RegimeEditor({ initial, onClose, onSaved }: { initial: any; onClose: () => void; onSaved: () => void | Promise<void> }) {
  const [r, setR] = useState<any>(initial)
  const [saving, setSaving] = useState(false)
  const isEdit = Boolean(r.id)
  const set = (k: string, v: any) => setR((cur: any) => ({ ...cur, [k]: v }))

  // Config du modèle de salaire (création) — persistée via la règle SALAIRE_BASE après createRegime
  const [salaireMode, setSalaireMode] = useState<'fixe' | 'horaire'>('fixe')
  const [montantFixe, setMontantFixe] = useState<string>('')
  const [tauxHoraire, setTauxHoraire] = useState<string>('')

  const handleSave = async () => {
    if (!r.code?.trim()) { toast.error('Code obligatoire'); return }
    if (!r.libelle?.trim()) { toast.error('Libellé obligatoire'); return }
    if (!isEdit) {
      if (salaireMode === 'fixe' && !montantFixe.trim()) { toast.error('Montant fixe requis'); return }
      if (salaireMode === 'horaire' && !tauxHoraire.trim()) { toast.error('Taux horaire requis'); return }
    }
    setSaving(true)
    try {
      if (isEdit) {
        await updateRegime(r.id, { libelle: r.libelle, description: r.description ?? '', actif: !!r.actif })
        toast.success('Régime mis à jour')
      } else {
        const created = await createRegime({
          code: r.code, libelle: r.libelle, description: r.description ?? '',
          actif: r.actif !== false,
          mode_salaire_override: salaireMode === 'horaire' ? 'horaire' : null,
        })
        const newId = created?.id
        if (newId) {
          const payload: Record<string, any> = { mode_calcul: salaireMode }
          if (salaireMode === 'fixe') payload.montant_fixe = Number(montantFixe)
          if (salaireMode === 'horaire') payload.taux_horaire = Number(tauxHoraire)
          await updateSalaireRule(newId, payload)
        }
        toast.success('Régime créé')
      }
      await onSaved()
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur sauvegarde')
    } finally {
      setSaving(false)
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-10 pb-10 px-4 overflow-y-auto bg-ink-900/40 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-2xl panel overflow-hidden animate-slide-up shadow-lift">
        <div className="relative px-6 py-4 border-b border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent flex items-center gap-3">
          <div className="h-10 w-10 rounded-md flex items-center justify-center text-ink-900 shadow-raise shrink-0"
            style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }}>
            <Users size={22} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="label-micro">{isEdit ? 'Modification' : 'Création'}</div>
            <div className="font-display text-2xl text-ink-900 leading-tight truncate">
              {isEdit ? (r.libelle || r.code) : 'Nouveau régime'}
            </div>
          </div>
          <button onClick={onClose} className="h-8 w-8 rounded-md border border-ink-200 bg-white shadow-flat hover:bg-ink-50 inline-flex items-center justify-center shrink-0">
            <X size={18} />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5 max-h-[70vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1">
              <Field label="Code *" hint={isEdit ? 'Non modifiable' : 'Identifiant unique'}>
                <Input value={r.code ?? ''} disabled={isEdit} className="font-mono"
                  onChange={(e) => set('code', e.target.value.toUpperCase().replace(/\s+/g, '_'))}
                  placeholder="CADRE_SUP" />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Libellé *">
                <Input value={r.libelle ?? ''} onChange={(e) => set('libelle', e.target.value)} placeholder="Régime Cadre Supérieur" />
              </Field>
            </div>
          </div>

          <Field label="Description" hint="Décrivez quand utiliser ce régime, à qui il s'applique">
            <Input value={r.description ?? ''} onChange={(e) => set('description', e.target.value)} placeholder="Ex: Transport + compétence senior + résultat" />
          </Field>

          {!isEdit && (
            <div>
              <div className="label-micro mb-2">Mode de calcul du salaire</div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { v: 'fixe' as const, l: 'Salaire fixe', h: 'Montant mensuel fixe pour ce régime' },
                  { v: 'horaire' as const, l: 'Salaire horaire', h: 'Calculé sur un taux horaire' },
                ].map((opt) => {
                  const sel = salaireMode === opt.v
                  return (
                    <button key={opt.v} type="button" onClick={() => setSalaireMode(opt.v)}
                      className="p-3 rounded-md border text-left transition-all"
                      style={{
                        borderColor: sel ? '#F5C518' : '#D9D6C6',
                        background: sel ? 'linear-gradient(180deg, #FFFDF2 0%, #FFF8D6 100%)' : '#FFFFFF',
                        boxShadow: sel ? '0 4px 12px -2px rgba(245,197,24,0.3)' : undefined,
                      }}>
                      <div className="text-sm font-semibold text-ink-900">{opt.l}</div>
                      <div className="text-[11px] text-ink-500 mt-0.5">{opt.h}</div>
                    </button>
                  )
                })}
              </div>

              {/* Config dépendante du mode sélectionné */}
              <div className="mt-3">
                {salaireMode === 'fixe' && (
                  <Field label="Montant fixe (FCFA) *">
                    <Input type="number" value={montantFixe} onChange={(e) => setMontantFixe(e.target.value)} placeholder="Ex : 250000" />
                  </Field>
                )}
                {salaireMode === 'horaire' && (
                  <Field label="Taux horaire (FCFA) *">
                    <Input type="number" value={tauxHoraire} onChange={(e) => setTauxHoraire(e.target.value)} placeholder="Ex : 3500" />
                  </Field>
                )}
              </div>
            </div>
          )}

          <label className="flex items-start gap-3 p-3 rounded-md border border-ink-200 bg-white shadow-flat hover:border-ink-300 transition-all cursor-pointer">
            <input type="checkbox" checked={!!r.actif} onChange={(e) => set('actif', e.target.checked)} className="mt-1 h-4 w-4 accent-accent-500" />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-ink-900">Régime actif</div>
              <div className="text-[11px] text-ink-500 mt-0.5">Décocher pour désactiver sans supprimer. Les employés rattachés gardent l'assignation.</div>
            </div>
          </label>
        </div>

        <div className="px-6 py-4 border-t border-ink-200 bg-gradient-to-t from-ink-50/40 to-transparent flex items-center justify-end gap-2">
          <Button onClick={onClose} className="btn-ghost">Annuler</Button>
          <Button onClick={handleSave} disabled={saving} className="btn-primary">
            {saving ? <Spinner className="h-4 w-4" /> : <Save size={16} />}
            {isEdit ? 'Enregistrer' : 'Créer le régime'}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  )
}

/* ═══════════════════════════════════════════════════════════════════════
   REGIME DETAIL (modal) — règles + employés + mode de salaire
   ═══════════════════════════════════════════════════════════════════════ */
function EmployeModeSalaireRow({ emp, onSaved }: { emp: any; onSaved: () => void | Promise<void> }) {
  const [mode, setMode] = useState<string>(emp.mode_salaire || 'fixe')
  const [taux, setTaux] = useState<string>(emp.taux_horaire != null ? String(emp.taux_horaire) : '')
  const [saving, setSaving] = useState(false)

  const save = async () => {
    if (mode === 'horaire' && !taux.trim()) { toast.error('Taux horaire requis pour le mode horaire'); return }
    setSaving(true)
    try {
      const body: Record<string, any> = { mode_salaire: mode }
      if (mode === 'horaire') body.taux_horaire = Number(taux)
      await setEmployeModeSalaire(emp.id, body)
      toast.success(`Mode de salaire mis à jour — ${emp.nom} ${emp.prenom}`)
      await onSaved()
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur mise à jour')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-md border border-ink-200 bg-white shadow-flat">
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <Avatar emp={emp} />
        <div className="min-w-0">
          <div className="text-sm font-semibold text-ink-900 truncate">{emp.nom} {emp.prenom}</div>
          <div className="text-[11px] text-ink-500 flex items-center gap-1.5 mt-0.5">
            <span className="font-mono font-semibold bg-ink-100 px-1.5 py-0.5 rounded">{emp.matricule}</span>
            {emp.poste && <span className="truncate">{emp.poste}</span>}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <select value={mode} onChange={(e) => setMode(e.target.value)} className="input-base h-9 pr-7 appearance-none cursor-pointer">
          <option value="fixe">Salaire fixe</option>
          <option value="horaire">Salaire horaire</option>
        </select>
        {mode === 'horaire' && (
          <Input type="number" value={taux} onChange={(e) => setTaux(e.target.value)} placeholder="Taux/h" className="h-9 w-28" />
        )}
        <Button onClick={save} disabled={saving} className="btn-primary h-9">
          {saving ? <Spinner className="h-4 w-4" /> : <Save size={14} />}
          Enregistrer
        </Button>
      </div>
    </div>
  )
}


/* ═══════════════════════════════════════════════════════════════════════
   MODÈLE DE SALAIRE DU RÉGIME — édition dédiée (route /salaire-rule)
   ═══════════════════════════════════════════════════════════════════════ */

function RegimeSalaireModel({ regime }: { regime: any }) {
  const [loading, setLoading] = useState(true)
  const [mode, setMode] = useState<string>('fixe')
  const [montantFixe, setMontantFixe] = useState<string>('')
  const [tauxHoraire, setTauxHoraire] = useState<string>('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const rule = await getSalaireRule(regime.id)
        if (cancelled) return
        setMode(rule.mode_calcul || 'fixe')
        setMontantFixe(rule.montant_fixe != null ? String(rule.montant_fixe) : '')
        setTauxHoraire(rule.taux_horaire != null ? String(rule.taux_horaire) : '')
      } catch (e: any) {
        if (!cancelled) toast.error(e?.message ?? 'Règle salariale introuvable')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [regime.id])

  const save = async () => {
    if (mode === 'fixe' && !montantFixe.trim()) { toast.error('Montant fixe requis'); return }
    if (mode === 'horaire' && !tauxHoraire.trim()) { toast.error('Taux horaire requis'); return }
    setSaving(true)
    try {
      const payload: Record<string, any> = { mode_calcul: mode }
      if (mode === 'fixe') payload.montant_fixe = Number(montantFixe)
      if (mode === 'horaire') payload.taux_horaire = Number(tauxHoraire)
      await updateSalaireRule(regime.id, payload)
      toast.success('Modèle de salaire mis à jour')
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur mise à jour')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="rounded-md border border-ink-200 bg-white shadow-flat p-4">
      <div className="label-micro mb-2">Modèle de salaire du régime (règle SALAIRE_BASE)</div>
      {loading ? (
        <div className="py-4 flex justify-center"><Spinner className="h-5 w-5" /></div>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-end gap-2">
          <div className="flex-1">
            <Field label="Mode de calcul">
              <select value={mode} onChange={(e) => setMode(e.target.value)} className="input-base h-10 pr-7 appearance-none cursor-pointer">
                <option value="fixe">Salaire fixe</option>
                <option value="horaire">Salaire horaire</option>
              </select>
            </Field>
          </div>
          {mode === 'fixe' && (
            <div className="flex-1">
              <Field label="Montant fixe (FCFA)">
                <Input type="number" value={montantFixe} onChange={(e) => setMontantFixe(e.target.value)} placeholder="Ex : 250000" />
              </Field>
            </div>
          )}
          {mode === 'horaire' && (
            <div className="flex-1">
              <Field label="Taux horaire (FCFA)">
                <Input type="number" value={tauxHoraire} onChange={(e) => setTauxHoraire(e.target.value)} placeholder="Ex : 3500" />
              </Field>
            </div>
          )}
          <Button onClick={save} disabled={saving} className="btn-accent h-10">
            {saving ? <Spinner className="h-4 w-4" /> : <Save size={16} />}
            Enregistrer
          </Button>
        </div>
      )}
    </div>
  )
}

function RegimeDetail({ regime, regles, employes, onClose, onSaved }: {
  regime: any
  regles: any[]
  employes: any[]
  onClose: () => void
  onSaved: () => void | Promise<void>
}) {
  const [bulkMode, setBulkMode] = useState<string>('fixe')
  const [bulkTaux, setBulkTaux] = useState<string>('')
  const [applying, setApplying] = useState(false)

  const reglesRattachees = useMemo(
    () => regles.filter((rg: any) => rg.regime_id === regime.id),
    [regles, regime.id]
  )

  const reglesParCategorie = useMemo(() => {
    const groups: Record<string, any[]> = {}
    reglesRattachees.forEach((rg) => {
      const cat = rg.categorie || 'autre'
      ;(groups[cat] = groups[cat] || []).push(rg)
    })
    return groups
  }, [reglesRattachees])

  const employesDuRegime = useMemo(
    () => employes.filter((e: any) => (e?.regime_id || e?.regime?.id) === regime.id),
    [employes, regime.id]
  )

  const applyBulk = async () => {
    if (employesDuRegime.length === 0) { toast.error('Aucun employé rattaché à ce régime'); return }
    if (bulkMode === 'horaire' && !bulkTaux.trim()) { toast.error('Taux horaire requis pour le mode horaire'); return }
    setApplying(true)
    try {
      const body: Record<string, any> = { mode_salaire: bulkMode }
      if (bulkMode === 'horaire') body.taux_horaire = Number(bulkTaux)
      for (const e of employesDuRegime) {
        await setEmployeModeSalaire(e.id, body)
      }
      toast.success(`Mode de salaire appliqué à ${employesDuRegime.length} employé(s)`)
      await onSaved()
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur application')
    } finally {
      setApplying(false)
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-10 pb-10 px-4 overflow-y-auto bg-ink-900/40 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-3xl panel overflow-hidden animate-slide-up shadow-lift">
        <div className="relative px-6 py-4 border-b border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent flex items-center gap-3">
          <div className="h-10 w-10 rounded-md flex items-center justify-center text-ink-900 shadow-raise shrink-0"
            style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }}>
            <Users size={22} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="label-micro">Détail du régime</div>
            <div className="font-display text-2xl text-ink-900 leading-tight truncate">{regime.libelle}</div>
          </div>
          <button onClick={onClose} className="h-8 w-8 rounded-md border border-ink-200 bg-white shadow-flat hover:bg-ink-50 inline-flex items-center justify-center shrink-0">
            <X size={18} />
          </button>
        </div>

        <div className="px-6 py-5 space-y-6 max-h-[72vh] overflow-y-auto">
          {regime.description && (
            <p className="text-[13px] text-ink-600 leading-relaxed">{regime.description}</p>
          )}

          {/* MODÈLE DE SALAIRE DU RÉGIME — édition dédiée */}
          <RegimeSalaireModel regime={regime} />

          {/* RÈGLES RATTACHÉES */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="label-micro">Règles rattachées</div>
              <span className="tag">{reglesRattachees.length} règle{reglesRattachees.length > 1 ? 's' : ''}</span>
            </div>
            {reglesRattachees.length === 0 ? (
              <div className="rounded-md border border-dashed border-ink-300 bg-ink-50/40 p-4 text-[12px] text-ink-500 text-center space-y-1">
                <div>Aucune règle ne référence ce régime.</div>
                <div className="text-[11px] text-ink-400">Les règles globales de l'entreprise seront appliquées par défaut.</div>
              </div>
            ) : (
              <div className="space-y-3">
                {Object.entries(reglesParCategorie).map(([cat, list]) => (
                  <div key={cat}>
                    <div className="text-[11px] font-semibold text-ink-500 mb-1.5 uppercase tracking-wide">{categorieLabel(cat)}</div>
                    <ul className="space-y-1.5">
                      {list.map((rg: any) => (
                        <li key={rg.id} className="flex items-center gap-2 p-2.5 rounded-md border border-ink-200 bg-white shadow-flat">
                          <Scale size={14} style={{ color: '#6E6A5A' }} />
                          <span className="font-mono text-[11px] font-bold text-ink-500">{rg.code}</span>
                          <span className="text-sm text-ink-900 font-medium truncate flex-1">{rg.libelle}</span>
                          {!rg.actif && <span className="tag">Désactivée</span>}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-2 flex items-start gap-2 p-2.5 rounded-md bg-ink-50/60 border border-ink-200">
              <Info size={14} style={{ color: '#6E6A5A', marginTop: 2 }} />
              <div className="text-[11px] text-ink-600 leading-relaxed">
                Le rattachement d'une règle à un régime se fait depuis l'onglet <strong>Règles</strong> en éditant la règle concernée.
              </div>
            </div>
          </div>

          {/* MODE DE SALAIRE — APPLICATION GROUPÉE */}
          <div className="rounded-md border border-ink-200 bg-white shadow-flat p-4">
            <div className="label-micro mb-2">Mode de calcul du salaire — appliquer à tous les employés du régime</div>
            <div className="flex flex-col sm:flex-row sm:items-end gap-2">
              <div className="flex-1">
                <Field label="Mode de salaire">
                  <select value={bulkMode} onChange={(e) => setBulkMode(e.target.value)} className="input-base h-10 pr-7 appearance-none cursor-pointer">
                    <option value="fixe">Salaire fixe</option>
                    <option value="horaire">Salaire horaire</option>
                  </select>
                </Field>
              </div>
              {bulkMode === 'horaire' && (
                <div className="flex-1">
                  <Field label="Taux horaire">
                    <Input type="number" value={bulkTaux} onChange={(e) => setBulkTaux(e.target.value)} placeholder="Ex : 3500" />
                  </Field>
                </div>
              )}
              <Button onClick={applyBulk} disabled={applying || employesDuRegime.length === 0} className="btn-accent h-10">
                {applying ? <Spinner className="h-4 w-4" /> : <CheckCircle size={16} />}
                Appliquer à {employesDuRegime.length} employé(s)
              </Button>
            </div>
          </div>

          {/* EMPLOYÉS DU RÉGIME — config individuelle */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="label-micro">Employés rattachés</div>
              <span className="tag"><User size={11} />{employesDuRegime.length}</span>
            </div>
            {employesDuRegime.length === 0 ? (
              <div className="rounded-md border border-dashed border-ink-300 bg-ink-50/40 p-4 text-[12px] text-ink-500 text-center">
                Aucun employé rattaché à ce régime. Utilisez la section d'assignation pour en ajouter.
              </div>
            ) : (
              <div className="space-y-2">
                {employesDuRegime.map((e: any) => (
                  <EmployeModeSalaireRow key={e.id} emp={e} onSaved={onSaved} />
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-ink-200 bg-gradient-to-t from-ink-50/40 to-transparent flex items-center justify-end gap-2">
          <Button onClick={onClose} className="btn-ghost">Fermer</Button>
        </div>
      </div>
    </div>,
    document.body
  )
}

/* ═══════════════════════════════════════════════════════════════════════
   REGIME CARD
   ═══════════════════════════════════════════════════════════════════════ */
function RegimeCard({
  regime, reglesList, employesList, isDefault,
  onOpen, onEdit, onDelete, onSetDefault, deleting, settingDefault,
}: {
  regime: any; reglesList: any[]; employesList: any[]; isDefault: boolean
  onOpen: () => void; onEdit: () => void; onDelete: () => void; onSetDefault: () => void
  deleting: boolean; settingDefault: boolean
}) {
  const reglesCount = reglesList.length
  const employesCount = employesList.length
  const [showEmployes, setShowEmployes] = useState(false)

  return (
    <div className="relative panel panel-hover overflow-hidden p-5"
      style={{
        opacity: regime.actif ? 1 : 0.6,
        borderColor: isDefault ? '#F5C518' : undefined,
        boxShadow: isDefault ? '0 4px 16px -4px rgba(245,197,24,0.4)' : undefined,
      }}>
      {isDefault && (
        <div className="absolute top-0 right-0 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-ink-900 flex items-center gap-1"
          style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)', borderBottomLeftRadius: '8px' }}>
          <Star size={12} fill="currentColor" />Défaut
        </div>
      )}

      <button type="button" onClick={onOpen} className="w-full text-left flex items-start gap-3">
        <div className="h-12 w-12 rounded-xl flex items-center justify-center shadow-raise shrink-0"
          style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }}>
          <Users size={24} style={{ color: '#0F0E0A' }} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-mono text-[10px] font-bold text-ink-500 tracking-wider truncate">{regime.code}</div>
          <div className="font-display text-xl font-bold text-ink-900 leading-tight">{regime.libelle}</div>
        </div>
      </button>

      <div className="absolute top-5 right-5 flex items-center gap-1">
        <button onClick={onEdit} title="Modifier"
          className="h-8 w-8 rounded-md border border-ink-200 bg-white shadow-flat hover:border-ink-300 hover:bg-ink-50 transition-all inline-flex items-center justify-center">
          <Pencil size={16} style={{ color: '#2F2D24' }} />
        </button>
        <button onClick={onDelete} disabled={deleting || employesCount > 0}
          title={employesCount > 0 ? `Impossible : ${employesCount} employé(s) rattaché(s)` : 'Supprimer'}
          className="h-8 w-8 rounded-md border border-ink-200 bg-white shadow-flat hover:border-red-300 hover:bg-red-50 transition-all inline-flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:border-ink-200">
          {deleting ? <Spinner className="h-3.5 w-3.5" /> : <Trash2 size={16} style={{ color: '#DC2626' }} />}
        </button>
      </div>

      {regime.description && (
        <p className="mt-3 text-[12px] text-ink-600 leading-relaxed line-clamp-2">{regime.description}</p>
      )}

      <div className="mt-4 flex items-center gap-2 flex-wrap">
        <span className="tag"><Scale size={11} />{reglesCount} règle{reglesCount > 1 ? 's' : ''}</span>
        <span className="tag"><User size={11} />{employesCount} employé{employesCount > 1 ? 's' : ''}</span>
        {regime.mode_salaire_override === 'horaire' && (
          <span className="tag-accent"><Clock size={11} />Horaire</span>
        )}
        {regime.actif ? <span className="tag-success">Actif</span> : <span className="tag">Désactivé</span>}
      </div>

      {/* LISTE DES RÈGLES RATTACHÉES */}
      <div className="mt-4">
        <div className="label-micro mb-1.5">Règles rattachées</div>
        {reglesList.length === 0 ? (
          <div className="text-[11px] text-ink-400 italic">Aucune règle rattachée — règles globales appliquées.</div>
        ) : (
          <ul className="space-y-1.5">
            {reglesList.map((rg: any) => (
              <li key={rg.id} className="flex items-center gap-2 p-2 rounded-md border border-ink-200 bg-white shadow-flat">
                <Scale size={12} style={{ color: '#6E6A5A' }} />
                <span className="font-mono text-[10px] font-bold text-ink-500">{rg.code}</span>
                <span className="text-[12px] text-ink-900 font-medium truncate flex-1">{rg.libelle}</span>
                {!rg.actif && <span className="tag">Désactivée</span>}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* DROPDOWN EMPLOYÉS RATTACHÉS */}
      <div className="mt-4">
        <button type="button" onClick={() => setShowEmployes((s) => !s)}
          className="w-full flex items-center gap-2 px-3 h-9 rounded-md border border-ink-200 bg-white shadow-flat hover:border-ink-300 hover:bg-ink-50 transition-all">
          <User size={14} style={{ color: '#494638' }} />
          <span className="text-[12px] font-semibold text-ink-700">Employés rattachés ({employesCount})</span>
          <ChevronDown size={16} className="ml-auto"
            style={{ color: '#928E7C', transform: showEmployes ? 'rotate(180deg)' : undefined, transition: 'transform 0.2s' }} />
        </button>
        {showEmployes && (
          <div className="mt-2 space-y-1.5">
            {employesList.length === 0 ? (
              <div className="rounded-md border border-dashed border-ink-300 bg-ink-50/40 p-3 text-[11px] text-ink-500 text-center">
                Aucun employé rattaché à ce régime.
              </div>
            ) : (
              employesList.map((e: any) => (
                <div key={e.id} className="flex items-center gap-2.5 p-2 rounded-md border border-ink-200 bg-white shadow-flat">
                  <Avatar emp={e} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[12px] font-semibold text-ink-900 truncate">{e.nom} {e.prenom}</div>
                    <div className="text-[10px] text-ink-500 flex items-center gap-1.5 mt-0.5">
                      <span className="font-mono font-semibold bg-ink-100 px-1.5 py-0.5 rounded">{e.matricule}</span>
                      {e.poste && <span className="truncate">{e.poste}</span>}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {!isDefault && regime.actif && (
        <button onClick={onSetDefault} disabled={settingDefault}
          className="mt-4 w-full inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold text-ink-600 hover:text-accent-700 py-2 rounded-md border border-dashed border-ink-200 hover:border-accent-400 hover:bg-accent-50/40 transition-all disabled:opacity-50">
          {settingDefault ? <Spinner className="h-3 w-3" /> : <Star size={14} />}
          Définir comme régime par défaut
        </button>
      )}
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════════════
   ASSIGNATION EMPLOYÉ ↔ RÉGIME
   ═══════════════════════════════════════════════════════════════════════ */
function AssignationEmployes({ regimes, employes, onChanged }: { regimes: any[]; employes: any[]; onChanged: () => void | Promise<void> }) {
  const [empSearch, setEmpSearch] = useState('')
  const [selectedEmp, setSelectedEmp] = useState<any | null>(null)
  const [empRegime, setEmpRegime] = useState<any | null>(null)
  const [assignBusy, setAssignBusy] = useState(false)

  useEffect(() => {
    if (!selectedEmp) { setEmpRegime(null); return }
    let cancelled = false
    ;(async () => {
      try {
        const res = await getRegimeEmploye(selectedEmp.id)
        if (!cancelled) setEmpRegime(res?.regime_actif ?? null)
      } catch {
        if (!cancelled) setEmpRegime(null)
      }
    })()
    return () => { cancelled = true }
  }, [selectedEmp])

  const empFiltered = useMemo(() => {
    if (!empSearch.trim()) return employes.slice(0, 30)
    const s = empSearch.toLowerCase()
    return employes.filter((e: any) =>
      (e.nom || '').toLowerCase().includes(s) ||
      (e.prenom || '').toLowerCase().includes(s) ||
      (e.matricule || '').toLowerCase().includes(s)
    ).slice(0, 30)
  }, [employes, empSearch])

  const handleAssign = async (regimeId: string) => {
    if (!selectedEmp) return
    setAssignBusy(true)
    try {
      await assignerRegimeEmploye(selectedEmp.id, regimeId, today(), null)
      toast.success('Régime assigné')
      const res = await getRegimeEmploye(selectedEmp.id)
      setEmpRegime(res?.regime_actif ?? null)
      await onChanged()
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur assignation')
    } finally {
      setAssignBusy(false)
    }
  }

  const handleUnassign = async () => {
    if (!selectedEmp) return
    if (!confirm(`Retirer le régime de ${selectedEmp.nom} ${selectedEmp.prenom} ?`)) return
    setAssignBusy(true)
    try {
      await retirerRegimeEmploye(selectedEmp.id)
      toast.success('Régime retiré')
      setEmpRegime(null)
      await onChanged()
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur retrait')
    } finally {
      setAssignBusy(false)
    }
  }

  return (
    <section className="animate-slide-up">
      <div className="flex items-center gap-3 mb-4">
        <div className="h-9 w-9 rounded-md flex items-center justify-center text-white font-display text-lg font-bold shadow-raise"
          style={{ background: 'linear-gradient(135deg, #34D399 0%, #059669 100%)' }}>2</div>
        <div>
          <div className="label-micro">Étape 2</div>
          <div className="font-display text-xl text-ink-900 leading-tight">Assigner un régime à un employé</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Sélection employé */}
        <div className="panel overflow-hidden">
          <div className="p-4 border-b-2 border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent">
            <div className="label-micro mb-2">a. Choisir un employé</div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <Input value={empSearch} onChange={(e) => setEmpSearch(e.target.value)} placeholder="Nom, prénom, matricule…" className="pl-9 h-11" />
              {empSearch && (
                <button onClick={() => setEmpSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
          <div className="p-3 max-h-[420px] overflow-y-auto space-y-1.5">
            {empFiltered.length === 0 ? (
              <div className="py-10 text-center text-sm text-ink-500">Aucun employé</div>
            ) : (
              empFiltered.map((e: any) => {
                const active = selectedEmp?.id === e.id
                return (
                  <button key={e.id} onClick={() => setSelectedEmp(e)}
                    className="w-full text-left p-2.5 rounded-md border transition-all flex items-center gap-3"
                    style={{
                      borderColor: active ? '#F5C518' : '#D9D6C6',
                      background: active ? 'linear-gradient(180deg, #FFFDF2 0%, #FFF8D6 100%)' : '#FFFFFF',
                      boxShadow: active ? '0 4px 12px -2px rgba(245,197,24,0.35)' : undefined,
                    }}>
                    <Avatar emp={e} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-ink-900">{e.nom} {e.prenom}</div>
                      <div className="text-[11px] text-ink-500 flex items-center gap-1.5 mt-0.5">
                        <span className="font-mono font-semibold bg-ink-100 px-1.5 py-0.5 rounded">{e.matricule}</span>
                        {e.poste && <span className="truncate">{e.poste}</span>}
                      </div>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* Régime actif + actions */}
        <div className="panel overflow-hidden">
          <div className="p-4 border-b-2 border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent">
            <div className="label-micro">b. Régime actuel & assignation</div>
          </div>
          {!selectedEmp ? (
            <div className="py-16 text-center px-6">
              <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white border border-ink-200 shadow-raise mb-3">
                <UserPlus className="h-6 w-6 text-ink-400" />
              </div>
              <div className="text-sm text-ink-600 font-medium">Sélectionne un employé pour voir et modifier son régime</div>
            </div>
          ) : (
            <div className="p-5 space-y-5">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-ink-50 border border-ink-200">
                <Avatar emp={selectedEmp} big />
                <div className="min-w-0 flex-1">
                  <div className="font-display text-xl font-bold text-ink-900 truncate">{selectedEmp.nom} {selectedEmp.prenom}</div>
                  <div className="text-[12px] text-ink-600 flex items-center gap-2 mt-0.5">
                    <span className="font-mono font-semibold bg-white px-1.5 py-0.5 rounded border border-ink-200 shadow-flat">{selectedEmp.matricule}</span>
                    {selectedEmp.poste && <span>{selectedEmp.poste}</span>}
                  </div>
                </div>
              </div>

              <div>
                <div className="label-micro mb-2">Régime actif</div>
                {empRegime ? (
                  <div className="relative panel overflow-hidden p-4"
                    style={{ background: 'linear-gradient(135deg, #FFFDF2 0%, #FFF8D6 100%)', borderColor: '#F5C518' }}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-mono text-[11px] font-bold text-accent-700">{empRegime.code}</div>
                        <div className="font-display text-lg font-bold text-ink-900">{empRegime.libelle}</div>
                        {empRegime.description && <div className="text-[12px] text-ink-600 mt-1">{empRegime.description}</div>}
                        <div className="flex items-center gap-2 mt-2 text-[11px] text-ink-600">
                          {empRegime.date_debut && (
                            <span className="inline-flex items-center gap-1"><Calendar className="h-3 w-3" />Depuis {empRegime.date_debut}</span>
                          )}
                          {empRegime.date_fin && (
                            <span className="inline-flex items-center gap-1"><Calendar className="h-3 w-3" />Jusqu'au {empRegime.date_fin}</span>
                          )}
                        </div>
                      </div>
                      <Button onClick={handleUnassign} disabled={assignBusy} className="btn-danger">
                        {assignBusy ? <Spinner className="h-4 w-4" /> : <UserMinus className="h-4 w-4" strokeWidth={2.6} />}
                        Retirer
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-md border border-dashed border-ink-300 bg-ink-50/40 p-4 text-sm text-ink-500 text-center">
                    Aucun régime spécifique — régime par défaut appliqué
                  </div>
                )}
              </div>

              <div>
                <div className="label-micro mb-2">Assigner / remplacer</div>
                {regimes.length === 0 ? (
                  <div className="text-sm text-ink-500">Crée d'abord un régime ci-dessus.</div>
                ) : (
                  <div className="space-y-2">
                    {regimes.filter(r => r.actif).map((r) => {
                      const isCurrent = empRegime?.id === r.id
                      return (
                        <button key={r.id} onClick={() => !isCurrent && handleAssign(r.id)} disabled={assignBusy || isCurrent}
                          className="w-full flex items-center gap-3 p-3 rounded-md border border-ink-200 bg-white shadow-flat hover:border-accent-400 hover:bg-accent-50/40 transition-all text-left disabled:opacity-50 disabled:cursor-not-allowed">
                          <div className="h-9 w-9 rounded-md flex items-center justify-center shrink-0 shadow-flat"
                            style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }}>
                            <Users className="h-4 w-4 text-ink-900" strokeWidth={2.6} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-mono text-[11px] font-bold text-ink-500">{r.code}</div>
                            <div className="text-sm font-semibold text-ink-900 truncate">{r.libelle}</div>
                          </div>
                          {isCurrent ? <span className="tag-accent">Actuel</span> : <UserPlus className="h-4 w-4 text-ink-500" strokeWidth={2.4} />}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

/* ═══════════════════════════════════════════════════════════════════════
   PAGE PRINCIPALE — Règles & Régimes (onglets)
   ═══════════════════════════════════════════════════════════════════════ */
type Tab = 'regles' | 'regimes'

export function PaieReglesRegimesPage() {
  const [tab, setTab] = useState<Tab>('regles')
  const [loading, setLoading] = useState(true)
  const [regles, setRegles] = useState<any[]>([])
  const [regimes, setRegimes] = useState<any[]>([])
  const [employes, setEmployes] = useState<any[]>([])
  const [regimeDefautId, setRegimeDefautId] = useState<string | null>(null)
  // Source de vérité backend : régime actif réel de chaque employé (route /api/paie/employes/{id}/regime)
  const [empRegimeMap, setEmpRegimeMap] = useState<Record<string, string | null>>({})

  // --- Règles state
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState<string>('')
  const [showInactive, setShowInactive] = useState(true)
  const [editingRegle, setEditingRegle] = useState<any | null>(null)
  const [seeding, setSeeding] = useState(false)
  const [deletingRegle, setDeletingRegle] = useState<string | null>(null)
  const [togglingRegle, setTogglingRegle] = useState<string | null>(null)

  // --- Régimes state
  const [searchRg, setSearchRg] = useState('')
  const [editingRegime, setEditingRegime] = useState<any | null>(null)
  const [openRegime, setOpenRegime] = useState<any | null>(null)
  const [deletingRegime, setDeletingRegime] = useState<string | null>(null)
  const [settingDefault, setSettingDefault] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const [rs, rgs, cfg, emps] = await Promise.all([
        listReglesPaie(false),
        listRegimes(false),
        getConfigPaie().catch(() => null),
        getEmployes(false).catch(() => []),
      ])
      const empsArr = Array.isArray(emps) ? emps : []
      setRegles(Array.isArray(rs) ? rs : [])
      setRegimes(Array.isArray(rgs) ? rgs : [])
      setEmployes(empsArr)
      setRegimeDefautId(cfg?.regime_defaut_id || cfg?.regime_id_defaut || null)

      // Résout le régime actif réel de chaque employé via le backend (source unique de vérité)
      const entries = await Promise.all(
        empsArr.map(async (e: any) => {
          try {
            const res = await getRegimeEmploye(e.id)
            return [e.id, res?.regime_actif?.id ?? null] as [string, string | null]
          } catch {
            return [e.id, null] as [string, string | null]
          }
        })
      )
      setEmpRegimeMap(Object.fromEntries(entries))
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur de chargement')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { refresh() }, [refresh])

  /* ──────── Règles handlers ──────── */
  const handleSeed = async () => {
    setSeeding(true)
    try { await seedReglesSenegal(); toast.success('Règles sénégalaises ajoutées'); await refresh() }
    catch (e: any) { toast.error(e?.message ?? 'Erreur seed') }
    finally { setSeeding(false) }
  }

  const handleToggleRegle = async (r: any) => {
    setTogglingRegle(r.id)
    try { await toggleReglePaie(r.id, !r.actif); await refresh() }
    catch (e: any) { toast.error(e?.message ?? 'Erreur toggle') }
    finally { setTogglingRegle(null) }
  }

  const handleDeleteRegle = async (r: any) => {
    if (!confirm(`Supprimer la règle "${r.libelle || r.code}" ?`)) return
    setDeletingRegle(r.id)
    try { await deleteReglePaie(r.id); toast.success('Règle supprimée'); await refresh() }
    catch (e: any) { toast.error(e?.message ?? 'Erreur suppression') }
    finally { setDeletingRegle(null) }
  }

  const filteredRegles = useMemo(() => {
    return regles
      .filter((r) => {
        if (!showInactive && !r.actif) return false
        if (catFilter && r.categorie !== catFilter) return false
        if (search.trim()) {
          const s = search.toLowerCase()
          if (
            !(r.code || '').toLowerCase().includes(s) &&
            !(r.libelle || '').toLowerCase().includes(s) &&
            !(r.description || '').toLowerCase().includes(s)
          ) return false
        }
        return true
      })
      .sort((a, b) => (a.ordre_calcul ?? 100) - (b.ordre_calcul ?? 100))
  }, [regles, search, catFilter, showInactive])

  const statsRegles = useMemo(() => ({
    total: regles.length,
    actives: regles.filter((r) => r.actif).length,
    inactives: regles.filter((r) => !r.actif).length,
    deductions: regles.filter((r) => r.est_deduction).length,
  }), [regles])

  /* ──────── Régimes handlers ──────── */
  const handleDeleteRegime = async (rg: any) => {
    if (!confirm(`Supprimer le régime "${rg.libelle || rg.code}" ?`)) return
    setDeletingRegime(rg.id)
    try { await deleteRegime(rg.id); toast.success('Régime supprimé'); await refresh() }
    catch (e: any) { toast.error(e?.message ?? 'Erreur suppression') }
    finally { setDeletingRegime(null) }
  }

  const handleSetDefault = async (rg: any) => {
    setSettingDefault(rg.id)
    try { await setRegimeDefaut(rg.id); toast.success(`Régime "${rg.libelle}" défini par défaut`); await refresh() }
    catch (e: any) { toast.error(e?.message ?? 'Erreur') }
    finally { setSettingDefault(null) }
  }

  // Employés rattachés par régime, basés sur la source backend (empRegimeMap)
  const employesParRegimeList = useMemo(() => {
    const m: Record<string, any[]> = {}
    employes.forEach((e: any) => {
      const id = empRegimeMap[e.id] ?? null
      if (id) (m[id] = m[id] || []).push(e)
    })
    return m
  }, [employes, empRegimeMap])

  const employesParRegime = useMemo(() => {
    const m: Record<string, number> = {}
    Object.entries(employesParRegimeList).forEach(([id, list]) => { m[id] = list.length })
    return m
  }, [employesParRegimeList])

  const reglesParRegimeList = useMemo(() => {
    const m: Record<string, any[]> = {}
    regles.forEach((r: any) => { if (r.regime_id) (m[r.regime_id] = m[r.regime_id] || []).push(r) })
    return m
  }, [regles])

  const reglesParRegime = useMemo(() => {
    const m: Record<string, number> = {}
    Object.entries(reglesParRegimeList).forEach(([id, list]) => { m[id] = list.length })
    return m
  }, [reglesParRegimeList])

  const filteredRegimes = useMemo(() => {
    const s = searchRg.trim().toLowerCase()
    return regimes
      .filter((rg) => {
        if (!s) return true
        return (rg.code || '').toLowerCase().includes(s)
          || (rg.libelle || '').toLowerCase().includes(s)
          || (rg.description || '').toLowerCase().includes(s)
      })
      .sort((a, b) => {
        if (a.id === regimeDefautId) return -1
        if (b.id === regimeDefautId) return 1
        return (a.libelle || '').localeCompare(b.libelle || '')
      })
  }, [regimes, searchRg, regimeDefautId])

  const statsRegimes = useMemo(() => ({
    total: regimes.length,
    actifs: regimes.filter((r) => r.actif).length,
    avecRegles: Object.keys(reglesParRegime).length,
    avecEmployes: Object.keys(employesParRegime).length,
  }), [regimes, reglesParRegime, employesParRegime])

  if (loading) return <LoadingBlock label="Chargement…" />

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 relative space-y-6 pb-16 animate-fade-in">
      <Toaster position="top-right" />

      {/* HEADER */}
      <header className="relative panel overflow-hidden animate-slide-up"
        style={{ background: 'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 55%, #FFFDF2 100%)' }}>
        <div className="absolute inset-0 pointer-events-none opacity-50"
          style={{ backgroundImage: 'radial-gradient(rgba(15,14,10,0.06) 1px, transparent 1px)', backgroundSize: '14px 14px' }} />
        <div className="absolute -top-24 -right-24 h-72 w-72 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(16, 185, 129, 0.45) 0%, transparent 70%)' }} />
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />
        <div className="relative flex items-end justify-between gap-6 flex-wrap px-6 lg:px-8 py-6">
          <div>
            <div className="label-micro mb-3 flex items-center gap-2">
              <Scale size={12} style={{ color: '#D97706' }} />
              Paie · Règles &amp; Régimes
            </div>
            <h1 className="font-display text-4xl md:text-5xl leading-[1.05] text-ink-900 tracking-tight">
              Catalogue de{' '}
              <em className="not-italic relative inline-block">
                <span className="relative z-10 text-gradient-y">paie</span>
                <span className="absolute left-0 right-0 bottom-1 h-3 -z-0 rounded-sm"
                  style={{ background: 'linear-gradient(90deg, rgba(245,197,24,0.4) 0%, rgba(245,197,24,0.15) 100%)' }} />
              </em>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-ink-600">
              Gérez les <strong>règles</strong> (primes, indemnités, retenues) et les <strong>régimes</strong> qui regroupent vos employés.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {tab === 'regles' && (
              <>
                <Button onClick={handleSeed} disabled={seeding} className="btn-outline">
                  {seeding ? <Spinner className="h-4 w-4" /> : <Sparkles size={16} />}
                  Seed Sénégal
                </Button>
                <Button onClick={() => setEditingRegle(emptyRegle())} className="btn-accent">
                  <Plus size={16} />Nouvelle règle
                </Button>
              </>
            )}
            {tab === 'regimes' && (
              <Button onClick={() => setEditingRegime(emptyRegime())} className="btn-accent">
                <Plus size={16} />Nouveau régime
              </Button>
            )}
          </div>
        </div>

        <div className="relative px-6 lg:px-8 pb-4 flex items-center gap-1">
          <TabButton active={tab === 'regles'} onClick={() => setTab('regles')}
            icon={<Scale size={16} />} label="Règles" count={regles.length} />
          <TabButton active={tab === 'regimes'} onClick={() => setTab('regimes')}
            icon={<Users size={16} />} label="Régimes" count={regimes.length} />
        </div>
      </header>

      {/* ─────────────────────── ONGLET RÈGLES ─────────────────────── */}
      {tab === 'regles' && (
        <>
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Counter label="Total règles" value={statsRegles.total} tone="ink" />
            <Counter label="Actives" value={statsRegles.actives} tone="emerald" />
            <Counter label="Désactivées" value={statsRegles.inactives} tone="amber" />
            <Counter label="Retenues" value={statsRegles.deductions} tone="rose" />
          </section>

          <section className="panel p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center animate-slide-up">
            <div className="relative flex-1 min-w-[240px]">
              <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher par code, libellé, description…" className="pl-9 h-11" />
              {search && (
                <button onClick={() => setSearch('')} aria-label="Effacer la recherche"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700">
                  <X size={16} />
                </button>
              )}
            </div>
            <div className="relative">
              <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)}
                className="input-base h-11 pr-8 appearance-none cursor-pointer">
                <option value="">Toutes catégories</option>
                {CATEGORIES.map((c) => <option key={c.v} value={c.v}>{c.l}</option>)}
              </select>
              <ChevronDown size={18} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-400" />
            </div>
            <label className="inline-flex items-center gap-2 cursor-pointer select-none px-3 h-11 rounded-md border border-ink-200 bg-white shadow-flat hover:border-ink-300 transition-all">
              <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} className="h-4 w-4 accent-accent-500" />
              <span className="text-sm font-semibold text-ink-700">Inclure désactivées</span>
            </label>
            <div className="text-xs text-ink-500 font-semibold lg:ml-auto">
              {filteredRegles.length} / {regles.length} affichées
            </div>
          </section>

          <section className="panel overflow-hidden animate-slide-up">
            {filteredRegles.length === 0 ? (
              <div className="py-20 text-center">
                <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white border border-ink-200 shadow-raise mb-3">
                  <Scale size={24} style={{ color: '#928E7C' }} />
                </div>
                <div className="text-sm text-ink-600 font-medium">
                  {regles.length === 0 ? "Aucune règle pour l'instant" : 'Aucun résultat avec ces filtres'}
                </div>
                {regles.length === 0 && (
                  <div className="mt-4 flex justify-center gap-2">
                    <Button onClick={handleSeed} disabled={seeding} className="btn-outline">
                      {seeding ? <Spinner className="h-4 w-4" /> : <Sparkles size={16} />}
                      Seed Sénégal
                    </Button>
                    <Button onClick={() => setEditingRegle(emptyRegle())} className="btn-accent">
                      <Plus size={16} />Créer ma première règle
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="table-base">
                  <thead>
                    <tr>
                      <th className="w-[60px]">Ordre</th>
                      <th>Code · Libellé</th>
                      <th>Catégorie</th>
                      <th>Mode</th>
                      <th>Montant / %</th>
                      <th>Nature</th>
                      <th>Régime</th>
                      <th>Conditions</th>
                      <th>État</th>
                      <th aria-label="Actions" />
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRegles.map((r) => {
                      const regimeLabel = regimes.find((rg: any) => rg.id === r.regime_id)?.libelle
                      const condCount = countActiveConditions(r.conditions ?? {})
                      return (
                        <tr key={r.id} className={!r.actif ? 'opacity-60' : ''}>
                          <td className="num font-mono font-semibold text-ink-600">{r.ordre_calcul ?? 100}</td>
                          <td>
                            <div className="font-mono text-[11px] font-bold text-ink-500">{r.code}</div>
                            <div className="font-semibold text-ink-900">{r.libelle || '—'}</div>
                            {r.description && <div className="text-[11px] text-ink-500 truncate max-w-[300px]">{r.description}</div>}
                          </td>
                          <td><span className="tag">{categorieLabel(r.categorie)}</span></td>
                          <td className="text-[12px] text-ink-600">{modeLabel(r.mode_calcul)}</td>
                          <td className="num font-mono font-semibold">{formatMontant(r)}</td>
                          <td>
                            {r.est_deduction ? <span className="tag-danger">Retenue</span>
                              : r.imposable ? <span className="tag-accent">Imposable</span>
                              : <span className="tag-success">Exonérée</span>}
                          </td>
                          <td className="text-[12px] text-ink-600">
                            {regimeLabel ? <span className="tag">{regimeLabel}</span> : <span className="text-ink-400">Toutes</span>}
                          </td>
                          <td>
                            {condCount > 0 ? (
                              <span title={`${condCount} condition(s) active(s)`}
                                className="inline-flex items-center justify-center min-w-[24px] h-6 px-1.5 rounded-md font-mono text-[11px] font-bold"
                                style={{ background: '#FFF8D6', color: '#7A5800', border: '1px solid #FFE26B' }}>
                                {condCount}
                              </span>
                            ) : <span className="text-ink-400 text-[11px]">—</span>}
                          </td>
                          <td>
                            <button onClick={() => handleToggleRegle(r)} disabled={togglingRegle === r.id}
                              className="inline-flex items-center gap-1.5 text-[12px] font-semibold transition-colors"
                              style={{ color: r.actif ? '#047857' : '#494638' }}>
                              {togglingRegle === r.id ? <Spinner className="h-4 w-4" />
                                : r.actif ? <ToggleRight size={20} />
                                : <ToggleLeft size={20} />}
                              {r.actif ? 'Active' : 'Désactivée'}
                            </button>
                          </td>
                          <td>
                            <div className="flex items-center justify-end gap-1">
                              <button onClick={() => setEditingRegle({ ...r })} title="Modifier"
                                className="h-8 w-8 rounded-md border border-ink-200 bg-white shadow-flat hover:border-ink-300 hover:bg-ink-50 transition-all inline-flex items-center justify-center">
                                <Pencil size={14} style={{ color: '#494638' }} />
                              </button>
                              <button onClick={() => handleDeleteRegle(r)} disabled={deletingRegle === r.id} title="Supprimer"
                                className="h-8 w-8 rounded-md border border-ink-200 bg-white shadow-flat hover:border-red-300 hover:bg-red-50 transition-all inline-flex items-center justify-center">
                                {deletingRegle === r.id ? <Spinner className="h-3.5 w-3.5" /> : <Trash2 size={14} style={{ color: '#DC2626' }} />}
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {/* ─────────────────────── ONGLET RÉGIMES ─────────────────────── */}
      {tab === 'regimes' && (
        <>
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Counter label="Total régimes" value={statsRegimes.total} tone="ink" />
            <Counter label="Actifs" value={statsRegimes.actifs} tone="emerald" />
            <Counter label="Avec règles" value={statsRegimes.avecRegles} tone="amber" />
            <Counter label="Avec employés" value={statsRegimes.avecEmployes} tone="rose" />
          </section>

          {/* ÉTAPE 1 — Catalogue */}
          <section className="animate-slide-up">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-9 w-9 rounded-md flex items-center justify-center text-white font-display text-lg font-bold shadow-raise"
                style={{ background: 'linear-gradient(135deg, #F5C518 0%, #B88800 100%)' }}>1</div>
              <div>
                <div className="label-micro">Étape 1</div>
                <div className="font-display text-xl text-ink-900 leading-tight">Catalogue des régimes</div>
              </div>
            </div>

            <div className="panel p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center mb-4">
              <div className="relative flex-1 min-w-[240px]">
                <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
                <Input value={searchRg} onChange={(e) => setSearchRg(e.target.value)}
                  placeholder="Rechercher un régime…" className="pl-9 h-11" />
                {searchRg && (
                  <button onClick={() => setSearchRg('')} aria-label="Effacer la recherche"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700">
                    <X size={16} />
                  </button>
                )}
              </div>
              <div className="text-xs text-ink-500 font-semibold lg:ml-auto">
                {filteredRegimes.length} / {regimes.length} affichés
              </div>
            </div>

            {filteredRegimes.length === 0 ? (
              <div className="panel py-20 text-center">
                <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white border border-ink-200 shadow-raise mb-3">
                  <Users size={24} style={{ color: '#928E7C' }} />
                </div>
                <div className="text-sm text-ink-600 font-medium">
                  {regimes.length === 0 ? "Aucun régime pour l'instant" : 'Aucun résultat'}
                </div>
                {regimes.length === 0 && (
                  <div className="mt-4 flex justify-center">
                    <Button onClick={() => setEditingRegime(emptyRegime())} className="btn-accent">
                      <Plus size={16} />Créer mon premier régime
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredRegimes.map((rg) => (
                  <RegimeCard key={rg.id} regime={rg}
                    reglesList={reglesParRegimeList[rg.id] || []}
                    employesList={employesParRegimeList[rg.id] || []}
                    isDefault={rg.id === regimeDefautId}
                    onOpen={() => setOpenRegime(rg)}
                    onEdit={() => setEditingRegime({ ...rg })}
                    onDelete={() => handleDeleteRegime(rg)}
                    onSetDefault={() => handleSetDefault(rg)}
                    deleting={deletingRegime === rg.id}
                    settingDefault={settingDefault === rg.id} />
                ))}
              </div>
            )}
          </section>

          {/* ÉTAPE 2 — Assignation employés */}
          <AssignationEmployes regimes={regimes} employes={employes} onChanged={refresh} />
        </>
      )}

      {/* MODALS */}
      {editingRegle && (
        <RegleEditor initial={editingRegle} regimes={regimes} allRules={regles}
          onClose={() => setEditingRegle(null)}
          onSaved={async () => { setEditingRegle(null); await refresh() }} />
      )}
      {editingRegime && (
        <RegimeEditor initial={editingRegime}
          onClose={() => setEditingRegime(null)}
          onSaved={async () => { setEditingRegime(null); await refresh() }} />
      )}
      {openRegime && (
        <RegimeDetail regime={openRegime} regles={regles}
          employes={(employesParRegimeList[openRegime.id] || [])}
          onClose={() => setOpenRegime(null)}
          onSaved={refresh} />
      )}
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════════════
   TAB BUTTON (header)
   ═══════════════════════════════════════════════════════════════════════ */
function TabButton({ active, onClick, icon, label, count }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string; count: number }) {
  return (
    <button onClick={onClick}
      className="inline-flex items-center gap-2 px-4 h-10 rounded-md text-sm font-semibold transition-all border"
      style={{
        background: active ? 'linear-gradient(180deg, #FFFDF2 0%, #FFF8D6 100%)' : '#FFFFFF',
        borderColor: active ? '#F5C518' : '#E5E2D2',
        color: active ? '#0F0E0A' : '#494638',
        boxShadow: active ? '0 4px 12px -2px rgba(245,197,24,0.3)' : undefined,
      }}>
      {icon}
      {label}
      <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-md font-mono text-[10px] font-bold"
        style={{
          background: active ? '#F5C518' : '#F5F2E5',
          color: active ? '#0F0E0A' : '#6E6A5A',
        }}>{count}</span>
    </button>
  )
}

export default PaieReglesRegimesPage