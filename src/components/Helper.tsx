
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  X,
} from 'lucide-react'
import { createPortal } from 'react-dom'
import {   type SuiviJourDetail } from '@/lib/api_routes/planning_badge_api'
import {
  ExternalLink,
  LogIn,
  LogOut,
} from 'lucide-react'
import logoRhManager from "../assets/logo.webp";
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';


/* ════════════════════════════════════════════════════════════════════════
   HELPERS
   ════════════════════════════════════════════════════════════════════════ */
export function currentPeriode() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}
export function formatFcfa(n: any) {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return '—'
  return new Intl.NumberFormat(appLocale()).format(Math.round(Number(n))) + ' F'
}
export function formatNum(n: any) {
  if (n === null || n === undefined) return '—'
  return new Intl.NumberFormat(appLocale()).format(Number(n))
}
export function shortDate(s?: string | null) {
  if (!s) return '—'
  return String(s).slice(0, 10)
}
/* ── Date helpers : présentation pure (J-1 / J / J+1) ── */
export function isoDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export function shiftDay(base: Date, delta: number): Date {
  const d = new Date(base)
  d.setDate(d.getDate() + delta)
  return d
}
export const TYPES_DEMANDE = [
  {
    v: 'justification_absence',
    l: tt("Justification d'absence"),
  },
  {
    v: 'justification_retard',
    l: tt("Justification de retard"),
  },
  {
    v: 'demande_explication',
    l: tt("Demande d'explication"),
  },
  {
    v: 'avertissement',
    l: tt("Avertissement"),
  },
  {
    v: 'mise_en_demeure',
    l: tt("Mise en demeure"),
  },
  {
    v: 'autre',
    l: tt("Autre"),
  },
]
export type FilterKey = 'Tous' | 'Actifs' | 'Inactifs'
export type Tab = 'employes' | 'demandes' | 'sanctions' |'suivi'
export const TYPES_SANCTION = [
  {
    v: 'avertissement_ecrit',
    l: tt("Avertissement écrit"),
  },
  {
    v: 'blâme',
    l: tt("Blâme"),
  },
  {
    v: 'mise_a_pied',
    l: tt("Mise à pied"),
  },
  {
    v: 'retenue_salaire',
    l: tt("Retenue sur salaire"),
  },
  {
    v: 'licenciement',
    l: tt("Licenciement"),
  },
  {
    v: 'autre',
    l: tt("Autre"),
  },
]
export const MODES_RETENUE = [
  {
    v: '',
    l: tt("— Aucune retenue —"),
  },
  {
    v: 'fixe',
    l: tt("Fixe (FCFA)"),
  },
  {
    v: 'pourcentage',
    l: tt("Pourcentage du brut"),
  },
  {
    v: 'prorata_jours',
    l: tt("Prorata jours (mise à pied)"),
  },
  {
    v: 'horaire',
    l: tt("Horaire"),
  },
]
export const STATUTS_DEMANDE = [
  '',
  'en_attente',
  'repondu',
  'ignore',
  'action_rh',
  'cloture',
]
export const STATUTS_SANCTION = [
  '',
  'notifiee',
  'en_attente_paie',
  'appliquee',
  'annulee',
]
export function demandeTypeLabel(v?: string) {
  return TYPES_DEMANDE.find((t) => t.v === v)?.l ?? v ?? '—'
}
export function sanctionTypeLabel(v?: string) {
  return TYPES_SANCTION.find((t) => t.v === v)?.l ?? v ?? '—'
}
/* ── Types Employés ── */
export type Emp = {
  id: string
  nom?: string
  prenom?: string
  poste?: string
  departement?: string
  email?: string
  telephone?: string
  adresse?: string
  photo_b64?: string
  actif?: boolean
  statut_jour?: string
  type_contrat?: string
}

/* ════════════════════════════════════════════════════════════════════════
   COMMUNS (PageHeader, SectionNum, Counter, ModalShell, BackLink, etc.)
   ════════════════════════════════════════════════════════════════════════ */
export function PageHeader({
  eyebrow,
  title,
  highlight,
  subtitle,
  glow,
  icon: Icon,
  actions,
}: {
  eyebrow: string
  title: string
  highlight: string
  subtitle: string
  glow: string
  icon: any
  actions?: React.ReactNode
}) {
  return (
    <header
      className="relative panel overflow-hidden animate-slide-up"
      style={{
        background:
          'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 55%, #FFFDF2 100%)',
      }}
    >
      <div
        className="absolute inset-0 pointer-events-none opacity-50"
        style={{
          backgroundImage:
            'radial-gradient(rgba(15,14,10,0.06) 1px, transparent 1px)',
          backgroundSize: '14px 14px',
        }}
      />
      <div
        className="absolute -top-24 -end-24 h-72 w-72 rounded-full pointer-events-none"
        style={{
          background: `radial-gradient(circle, ${glow} 0%, transparent 70%)`,
        }}
      />
      <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />
      <div className="relative flex items-end justify-between gap-6 flex-wrap px-6 lg:px-8 py-6">
        <div>
          <div className="label-micro mb-3 flex items-center gap-2">
            <Icon className="h-3 w-3 text-accent-600" />
            {eyebrow}
          </div>
          <h1 className="font-display text-4xl md:text-5xl leading-[1.05] text-ink-900 tracking-tight">
            {title}{' '}
            <em className="not-italic relative inline-block">
              <span className="relative z-10 text-gradient-y">{highlight}</span>
              <span
                className="absolute start-0 end-0 bottom-1 h-3 -z-0 rounded-sm"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(245,197,24,0.4) 0%, rgba(245,197,24,0.15) 100%)',
                }}
              />
            </em>
          </h1>
          <p className="mt-2 max-w-xl text-sm text-ink-600">{subtitle}</p>
        </div>
        {actions && (
          <div className="flex flex-wrap items-end gap-2">{actions}</div>
        )}
      </div>
    </header>
  )
}
export function SectionNum({
  number,
  title,
  tone,
  icon: Icon,
  children,
}: {
  number: string
  title: string
  tone: 'ink' | 'emerald' | 'amber' | 'rose' | 'indigo' | 'cyan'
  icon?: any
  children: React.ReactNode
}) {
  const grad = {
    ink: 'linear-gradient(135deg, #494638 0%, #2F2D24 100%)',
    emerald: 'linear-gradient(135deg, #34D399 0%, #059669 100%)',
    amber: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)',
    rose: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)',
    indigo: 'linear-gradient(135deg, #A78BFA 0%, #6D28D9 100%)',
    cyan: 'linear-gradient(135deg, #60A5FA 0%, #0891B2 100%)',
  }[tone]
  return (
    <section className="animate-slide-up">
      <div className="flex items-center gap-3 mb-4">
        <div
          className="h-9 w-9 rounded-md flex items-center justify-center text-white font-display text-lg font-bold shadow-raise"
          style={{
            background: grad,
          }}
        >
          {Icon ? <Icon className="h-4 w-4" strokeWidth={2.6} /> : number}
        </div>
        <div>
          <div className="label-micro">{tt("Bloc {{number}}", { number })}</div>
          <div className="font-display text-xl text-ink-900 leading-tight">
            {title}
          </div>
        </div>
      </div>
      {children}
    </section>
  )
}
export function Counter({
  label,
  value,
  tone,
}: {
  label: string
  value: string | number
  tone: 'ink' | 'emerald' | 'amber' | 'rose'
}) {
  const tones = {
    ink: {
      border: '#D9D6C6',
      dot: 'linear-gradient(135deg, #928E7C 0%, #494638 100%)',
      text: '#2F2D24',
    },
    emerald: {
      border: '#A7F3D0',
      dot: 'linear-gradient(135deg, #34D399 0%, #059669 100%)',
      text: '#065F46',
    },
    amber: {
      border: '#FDE68A',
      dot: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)',
      text: '#92400E',
    },
    rose: {
      border: '#FECACA',
      dot: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)',
      text: '#991B1B',
    },
  }[tone]
  return (
    <div
      className="panel panel-hover px-4 py-3"
      style={{
        borderColor: tones.border,
      }}
    >
      <div className="flex items-center gap-2 mb-1.5">
        <span
          className="inline-block w-[10px] h-[10px] rounded-[2px]"
          style={{
            background: tones.dot,
          }}
        />
        <span
          className="label-micro"
          style={{
            color: tones.text,
            opacity: 0.75,
          }}
        >
          {label}
        </span>
      </div>
      <div
        className="font-mono text-lg font-bold tabular-nums"
        style={{
          color: tones.text,
        }}
      >
        {value}
      </div>
    </div>
  )
}
export function DetailBlock({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="rounded-md border border-ink-200 bg-white p-3.5 shadow-flat">
      <div className="label-micro mb-1.5">{label}</div>
      <div className="text-sm text-ink-800 leading-relaxed whitespace-pre-wrap break-words">
        {children}
      </div>
    </div>
  )
}
export function EmptyState({
  icon: Icon,
  title,
  text,
}: {
  icon: any
  title: string
  text: string
}) {
  return (
    <div className="panel py-16 text-center animate-fade-in">
      <div
        className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-white border-2 border-accent-300 shadow-raise mb-4"
        style={{
          background: 'linear-gradient(135deg, #FFF8D6 0%, #FFFFFF 100%)',
        }}
      >
        <Icon className="h-7 w-7 text-accent-600" />
      </div>
      <h3 className="font-display text-2xl text-ink-900 mb-2">{title}</h3>
      <p className="text-sm text-ink-600 max-w-md mx-auto">{text}</p>
    </div>
  )
}
export function ModalShell({
  onClose,
  icon: Icon,
  eyebrow,
  title,
  children,
  footer,
}: {
  onClose: () => void
  icon: any
  eyebrow: string
  title: string
  children: React.ReactNode
  footer: React.ReactNode
}) {
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-10 pb-10 px-4 overflow-y-auto bg-ink-900/40 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-lg panel overflow-hidden animate-slide-up">
        <div className="px-6 py-4 border-b border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent flex items-center gap-3">
          <div
            className="h-10 w-10 rounded-md flex items-center justify-center text-white shadow-raise"
            style={{
              background: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)',
            }}
          >
            <Icon className="h-5 w-5" strokeWidth={2.6} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="label-micro truncate">{eyebrow}</div>
            <div className="font-display text-xl text-ink-900 leading-tight truncate">
              {title}
            </div>
          </div>
          <button
            onClick={onClose}
            className="h-8 w-8 rounded-md border border-ink-200 bg-white shadow-flat hover:bg-ink-50 inline-flex items-center justify-center"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="px-6 py-5 space-y-4 max-h-[70vh] overflow-y-auto">
          {children}
        </div>
        <div className="px-6 py-4 border-t border-ink-200 flex justify-end gap-2">
          {footer}
        </div>
      </div>
    </div>,
    document.body,
  )
}
export function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-2 text-sm font-semibold text-ink-600 hover:text-ink-900 group"
    >
      <span className="h-8 w-8 rounded-md bg-white border border-ink-200 shadow-flat flex items-center justify-center transition-all group-hover:border-ink-300 group-hover:-translate-x-0.5">
        <ArrowLeft className="h-4 w-4" strokeWidth={2.4} />
      </span>
      {label}
    </Link>
  )
}

/* ════════ SUB-COMPONENTS EMPLOYÉS ════════ */
export function ScheduleRow({
  day,
  isToday,
}: {
  day: SuiviJourDetail
  isToday: boolean
}) {
  const prevu =
    day.prevu_debut && day.prevu_fin && day.prevu_debut !== 'OFF'
      ? `${day.prevu_debut} → ${day.prevu_fin}`
      : 'OFF'
  return (
    <div
      className={[
        'rounded-md border bg-white px-3 py-2.5 transition-all',
        isToday ? 'border-accent-400 shadow-flat' : 'border-ink-200',
      ].join(' ')}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm font-semibold text-ink-900 capitalize truncate">
            {day.jour}
          </span>
          <span className="text-[10px] font-mono text-ink-500">{day.date}</span>
          {isToday && <span className="tag-accent">{tt("Aujourd'hui")}</span>}
        </div>
        <StatusBadge s={day.statut} actif />
      </div>
      <div className="mt-1.5 flex items-center gap-4 text-[12px]">
        <span className="text-ink-600">{tt("Prévu :")}{" "}<span className="font-mono text-ink-900">{prevu}</span>
        </span>
        <span className="inline-flex items-center gap-1 text-ink-600">
          <LogIn className="h-3 w-3 text-emerald-600" />
          <span className="font-mono text-ink-900">
            {day.heure_arrivee ?? '—'}
          </span>
        </span>
        <span className="inline-flex items-center gap-1 text-ink-600">
          <LogOut className="h-3 w-3 text-rose-600" />
          <span className="font-mono text-ink-900">
            {day.heure_depart ?? '—'}
          </span>
        </span>
        {typeof day.retard_min === 'number' && day.retard_min > 0 && (
          <span className="tag-danger">{tt("+{{retard_min}} min", { retard_min: day.retard_min })}</span>
        )}
      </div>
    </div>
  )
}
export function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: any
  label: string
  value: string
}) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-md bg-white border border-ink-200 shadow-flat">
      <div
        className="h-9 w-9 shrink-0 rounded-md flex items-center justify-center shadow-flat"
        style={{
          background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
        }}
      >
        <Icon className="h-4 w-4 text-ink-900" strokeWidth={2.5} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="label-micro mb-0.5">{label}</div>
        <div className="text-sm font-semibold text-ink-900 break-all leading-snug">
          {value || '—'}
        </div>
      </div>
    </div>
  )
}
export function CountCell({
  label,
  value,
  className,
}: {
  label: string
  value: number
  className?: string
}) {
  return (
    <div className="text-sm">
      <span className="md:hidden label-micro block mb-0.5">{label}</span>
      <span
        className={`text-base font-bold tabular-nums ${className || 'text-ink-900'}`}
      >
        {value}
      </span>
    </div>
  )
}
export function StatPill({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: any
  label: string
  value: number
  tone: 'ink' | 'emerald' | 'amber' | 'rose'
}) {
  const tones = {
    ink: {
      border: '#D9D6C6',
      text: '#2F2D24',
      accent: 'linear-gradient(135deg, #928E7C 0%, #494638 100%)',
      glow: 'rgba(74, 70, 56, 0.2)',
    },
    emerald: {
      border: '#A7F3D0',
      text: '#065F46',
      accent: 'linear-gradient(135deg, #34D399 0%, #059669 100%)',
      glow: 'rgba(16, 185, 129, 0.3)',
    },
    amber: {
      border: '#FDE68A',
      text: '#92400E',
      accent: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)',
      glow: 'rgba(245, 158, 11, 0.3)',
    },
    rose: {
      border: '#FECACA',
      text: '#991B1B',
      accent: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)',
      glow: 'rgba(239, 68, 68, 0.3)',
    },
  }[tone]
  return (
    <div
      className="flex items-center gap-3 rounded-lg px-4 py-3 bg-white transition-all hover:-translate-y-0.5"
      style={{
        border: `1.5px solid ${tones.border}`,
        boxShadow: `0 1px 0 0 rgb(15 14 10 / 0.04), 0 2px 6px -1px ${tones.glow}`,
      }}
    >
      <div
        className="h-10 w-10 rounded-md flex items-center justify-center shadow-raise"
        style={{
          background: tones.accent,
        }}
      >
        <Icon className="h-5 w-5 text-white" strokeWidth={2.4} />
      </div>
      <div className="min-w-0">
        <div
          className="label-micro"
          style={{
            color: tones.text,
            opacity: 0.7,
          }}
        >
          {label}
        </div>
        <div
          className="font-mono text-2xl font-bold tabular-nums"
          style={{
            color: tones.text,
          }}
        >
          {value}
        </div>
      </div>
    </div>
  )
}
export function ContactRow({
  icon: Icon,
  label,
  value,
  href,
  tone,
}: {
  icon: any
  label: string
  value?: string
  href?: string
  tone: 'blue' | 'emerald' | 'amber'
}) {
  const tones = {
    blue: {
      bg: 'linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)',
      glow: 'rgba(59, 130, 246, 0.3)',
      hover: 'hover:border-blue-300',
    },
    emerald: {
      bg: 'linear-gradient(135deg, #34D399 0%, #059669 100%)',
      glow: 'rgba(16, 185, 129, 0.3)',
      hover: 'hover:border-emerald-300',
    },
    amber: {
      bg: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)',
      glow: 'rgba(245, 158, 11, 0.3)',
      hover: 'hover:border-amber-300',
    },
  }[tone]
  const inner = (
    <>
      <div
        className="h-9 w-9 shrink-0 rounded-md flex items-center justify-center shadow-flat"
        style={{
          background: tones.bg,
          boxShadow: `0 2px 6px -1px ${tones.glow}`,
        }}
      >
        <Icon className="h-4 w-4 text-white" strokeWidth={2.5} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="label-micro mb-0.5">{label}</div>
        <div className="text-sm font-semibold text-ink-900 break-all leading-snug">
          {value || <span className="text-ink-400 font-normal">—</span>}
        </div>
      </div>
      {href && value && (
        <ExternalLink className="h-3.5 w-3.5 text-ink-400 shrink-0" />
      )}
    </>
  )
  const baseCls = `flex items-center gap-3 p-3 rounded-md bg-white border border-ink-200 shadow-flat transition-all`
  if (href && value) {
    return (
      <a
        href={href}
        className={`${baseCls} ${tones.hover} hover:-translate-y-0.5 hover:shadow-raise group`}
      >
        {inner}
      </a>
    )
  }
  return <div className={baseCls}>{inner}</div>
}
export function Avatar({ emp }: { emp: Emp }) {
  if (emp.photo_b64) {
    return (
      <img
        src={`data:image/png;base64,${emp.photo_b64}`}
        className="h-10 w-10 object-cover rounded-md shrink-0 shadow-flat"
        style={{
          border: '2px solid #F5C518',
        }}
        alt=""
      />
    )
  }
  const init = `${(emp.prenom || ' ')[0]}${(emp.nom || ' ')[0]}`.toUpperCase()
  return (
    <div
      className="h-10 w-10 shrink-0 bg-white rounded-md flex items-center justify-center font-mono text-xs font-bold text-ink-900 shadow-flat"
      style={{
        border: '2px solid #F5C518',
      }}
    >
      {init || '?'}
    </div>
  )
}
export function BigAvatar({ emp }: { emp: Emp }) {
  if (emp.photo_b64) {
    return (
      <img
        src={`data:image/png;base64,${emp.photo_b64}`}
        className="h-20 w-20 object-cover rounded-lg shadow-raise shrink-0"
        style={{
          border: '3px solid #F5C518',
        }}
        alt=""
      />
    )
  }
  const init = `${(emp.prenom || ' ')[0]}${(emp.nom || ' ')[0]}`.toUpperCase()
  return (
    <div
      className="h-20 w-20 shrink-0 bg-white rounded-lg flex items-center justify-center font-display text-2xl font-bold text-ink-900 shadow-raise"
      style={{
        border: '3px solid #F5C518',
      }}
    >
      {init || '?'}
    </div>
  )
}
export function ContractTag({ value }: { value?: string }) {
  if (!value) return <span className="text-ink-400 text-[12px]">—</span>
  const meta =
    value === 'CDI'
      ? {
          cls: 'tag-accent',
          label: tt("CDI"),
        }
      : value === 'CDD'
        ? {
            cls: 'tag',
            label: tt("CDD"),
          }
        : value === 'Stage'
          ? {
              cls: 'tag',
              label: tt("Stage"),
            }
          : value === 'Freelance'
            ? {
                cls: 'tag',
                label: tt("Freelance"),
              }
            : value === 'Intérim'
              ? {
                  cls: 'tag',
                  label: tt("Intérim"),
                }
              : {
                  cls: 'tag',
                  label: value,
                }
  return <span className={meta.cls}>{meta.label}</span>
}
export function StatusBadge({ s, actif }: { s?: string; actif: boolean }) {
  if (!actif) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-semibold rounded border border-ink-200 bg-ink-100 text-ink-600">
        <span className="h-1.5 w-1.5 rounded-full bg-ink-400" />{tt("Inactif")}</span>
    )
  }
  if (s === 'travail') {
    return (
      <span className="tag-success">
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-success" />
        </span>{tt("En service")}</span>
    )
  }
  if (s === 'pause') {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-semibold rounded border"
        style={{
          background: '#FFFBEB',
          borderColor: '#FDE68A',
          color: '#92400E',
        }}
      >
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{
            background: '#F59E0B',
          }}
        />{tt("En pause")}</span>
    )
  }
  if (s === 'off_planning' || s === 'futur') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-semibold rounded border border-ink-200 bg-ink-100 text-ink-600">
        <span className="h-1.5 w-1.5 rounded-full bg-ink-400" />
        {s === 'futur' ? tt("À venir") : tt("Off planning")}
      </span>
    )
  }
  return (
    <span className="tag-danger">
      <span className="h-1.5 w-1.5 rounded-full bg-danger" />{tt("Absent")}</span>
  )
}
