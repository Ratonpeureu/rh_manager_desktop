import React, { useEffect, useMemo, useState } from 'react'
import {
  MapPin,
  Users,
  Maximize,
  Target,
  Loader2,
  Building2,
  Clock,
  UserCheck,
  UserX,
  CalendarOff,
  X,
  Briefcase,
  Layers,
  Activity,
} from 'lucide-react'
import {
  dacGet,
  dacStructuresList,
  DacDetail as DacDetailType,
} from '@/lib/api/dac_api'
import { annuaireAgents } from '@/lib/api/affectation_api'
import { Button } from '../ui/Button'
import { createPortal } from 'react-dom'
import { tt } from '@/i18n/translate';

const toArray = (x: any): any[] => {
  if (Array.isArray(x)) return x
  if (x && typeof x === 'object') {
    if (Array.isArray(x.data)) return x.data
    if (Array.isArray(x.items)) return x.items
    if (Array.isArray(x.results)) return x.results
    if (Array.isArray(x.result)) return x.result
    if (Array.isArray(x.agents)) return x.agents
    if (Array.isArray(x.structures)) return x.structures
    if (Array.isArray(x.employes)) return x.employes
  }
  return []
}

function StatPresence({ stats }: { stats: any }) {
  if (!stats || typeof stats !== 'object') return null
  const items = [
    {
      key: 'presents',
      label: tt("Présents"),
      icon: UserCheck,
      val: stats.presents,
      gradient: 'linear-gradient(135deg, #34D399 0%, #059669 100%)',
      glow: 'rgba(16,185,129,.45)',
    },
    {
      key: 'absents',
      label: tt("Absents"),
      icon: UserX,
      val: stats.absents,
      gradient: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)',
      glow: 'rgba(239,68,68,.45)',
    },
    {
      key: 'off_planning',
      label: tt("Hors planning"),
      icon: CalendarOff,
      val: stats.off_planning,
      gradient: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)',
      glow: 'rgba(245,158,11,.45)',
    },
    {
      key: 'total',
      label: tt("Effectif"),
      icon: Users,
      val: stats.total,
      gradient: 'linear-gradient(135deg, #928E7C 0%, #494638 100%)',
      glow: 'rgba(73,70,56,.35)',
    },
  ].filter((i) => typeof i.val === 'number')

  const taux =
    typeof stats.taux_presence === 'number'
      ? stats.taux_presence
      : typeof stats.taux_presence_pct === 'number'
        ? stats.taux_presence_pct
        : null

  if (!items.length && taux == null) return null

  return (
    <div className="space-y-2.5">
      {items.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          {items.map((i) => (
            <div
              key={i.key}
              className="group flex items-center gap-2.5 rounded-lg border border-ink-200 bg-white px-3 py-2.5 shadow-flat transition-all hover:-translate-y-0.5 hover:shadow-raise"
            >
              <div
                className="h-9 w-9 shrink-0 rounded-md flex items-center justify-center text-white shadow-flat"
                style={{
                  background: i.gradient,
                  boxShadow: `0 4px 12px -3px ${i.glow}`,
                }}
              >
                <i.icon className="h-4 w-4" strokeWidth={2.4} />
              </div>
              <div className="min-w-0">
                <div className="label-micro truncate">{i.label}</div>
                <div className="font-mono text-xl font-bold leading-none tabular-nums text-ink-900">
                  {i.val}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {taux != null && (
        <div className="rounded-lg border border-accent-300 bg-accent-50 px-3 py-2.5">
          <div className="flex items-center justify-between">
            <span className="label-micro text-accent-700">{tt("Taux de présence")}</span>
            <span className="font-mono text-base font-bold tabular-nums text-accent-700">
              {taux}%
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/70 border border-accent-200">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${Math.max(0, Math.min(100, taux))}%`,
                background: 'linear-gradient(90deg, #F5C518 0%, #B88800 100%)',
              }}
            />
          </div>
        </div>
      )}
    </div>
  )
}

function AgentRow({ a }: { a: any }) {
  const statut = String(a.statut_jour || '').toLowerCase()
  const dot = statut.includes('present')
    ? 'bg-emerald-500'
    : statut.includes('absent')
      ? 'bg-red-500'
      : statut
        ? 'bg-amber-500'
        : 'bg-ink-300'

  const prenom = a.prenom ?? ''
  const nom = a.nom ?? ''
  const initials = `${prenom[0] || ''}${nom[0] || ''}`.toUpperCase() || '?'

  return (
    <div className="group flex items-center gap-3 rounded-lg border border-ink-200 bg-white px-3 py-2 shadow-flat transition-colors hover:bg-ink-50">
      {a.photo_b64 ? (
        <img
          src={a.photo_b64}
          alt=""
          className="h-9 w-9 rounded-full object-cover shrink-0 border border-ink-200"
        />
      ) : (
        <div className="h-9 w-9 rounded-full bg-ink-100 flex items-center justify-center text-[11px] font-bold text-ink-600 shrink-0 border border-ink-200">
          {initials}
        </div>
      )}
      <div className="min-w-0 flex-1 leading-tight">
        <div className="flex items-center gap-1.5">
          <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
          <span className="truncate text-sm font-semibold text-ink-900">
            {prenom} {nom}
          </span>
        </div>
        <div className="truncate text-[11px] text-ink-500">
          {a.fonction || a.poste_occupe || '—'}
        </div>
      </div>
      <div className="shrink-0 text-end">
        {a.statut_jour && (
          <div className="text-[11px] font-medium text-ink-700">{a.statut_jour}</div>
        )}
        {(a.heure_arrivee || a.heure_depart) && (
          <div className="flex items-center justify-end gap-1 text-[10px] font-mono text-ink-400">
            <Clock className="h-2.5 w-2.5" />
            {a.heure_arrivee || '--:--'} → {a.heure_depart || '--:--'}
          </div>
        )}
      </div>
    </div>
  )
}

function DacDetailInner({
  dacId,
  initial,
  onClose,
}: {
  dacId: string
  initial?: DacDetailType | null
  onClose: () => void
}) {
  const [dac, setDac] = useState<DacDetailType | null>(initial ?? null)
  const [structures, setStructures] = useState<any[]>([])
  const [agents, setAgents] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    setLoading(true)
    setStructures([])
    setAgents([])

    Promise.allSettled([
      dacGet(dacId),
      dacStructuresList(dacId),
      annuaireAgents({ dec_id: dacId }),
    ])
      .then((res) => {
        if (!alive) return
        if (res[0].status === 'fulfilled' && res[0].value)
          setDac(res[0].value as DacDetailType)
        if (res[1].status === 'fulfilled') setStructures(toArray(res[1].value))
        if (res[2].status === 'fulfilled') setAgents(toArray(res[2].value))
      })
      .finally(() => {
        if (alive) setLoading(false)
      })

    return () => {
      alive = false
    }
  }, [dacId])

  const groupes = useMemo(() => {
    const m = new Map<string, any[]>()
    agents.forEach((a) => {
      const k = (a.fonction || a.poste_occupe || '').trim() || 'Sans fonction'
      m.set(k, [...(m.get(k) || []), a])
    })
    return Array.from(m.entries()).sort((a, b) => b[1].length - a[1].length)
  }, [agents])

  if (!dac) {
    return (
      <div className="panel h-full w-full flex items-center justify-center">
        {loading ? (
          <div className="flex items-center gap-2 text-sm text-ink-400">
            <Loader2 className="h-4 w-4 animate-spin" />{" "}{tt("Chargement…")}</div>
        ) : (
          <div className="text-center px-6 py-10">
            <div className="inline-flex items-center justify-center h-12 w-12 rounded-full bg-ink-100 border border-ink-200 text-ink-400 mb-3">
              <Building2 className="h-5 w-5" />
            </div>
            <p className="font-display text-base text-ink-900">{tt("Domaine introuvable")}</p>
            <p className="text-[11px] text-ink-400 mt-1">{tt("Aucune information renvoyée.")}</p>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="panel h-full w-full flex flex-col overflow-hidden animate-fade-in">
      <div className="relative flex items-center gap-3 px-5 h-16 border-b border-ink-200 shrink-0">
        <div className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />
        <div
          className="h-9 w-9 rounded-md flex items-center justify-center text-white shadow-raise shrink-0"
          style={{ background: 'linear-gradient(135deg, #25f509 0%, #1db807 100%)' }}
        >
          <Building2 className="h-4 w-4" strokeWidth={2.4} />
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="label-micro truncate">
            {dac.type_centre || tt("DAC")} · {dac.code}
          </div>
          <div className="font-display text-lg text-ink-900 leading-none truncate">
            {dac.intitule}
          </div>
        </div>
        <button
          onClick={onClose}
          className="h-9 w-9 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100 transition-colors"
          aria-label={tt("Fermer le détail")}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        <div className="flex items-start gap-2.5 text-sm text-ink-700">
          <MapPin className="h-4 w-4 text-accent-600 mt-0.5 shrink-0" />
          <div className="min-w-0">
            <div className="font-medium text-ink-900">
              {[dac.region, dac.departement, dac.commune].filter(Boolean).join(' · ') || '—'}
            </div>
            {dac.adresse && <div className="text-[11px] text-ink-400">{dac.adresse}</div>}
          </div>
        </div>

        {(typeof dac.superficie_ha === 'number' || typeof dac.nb_gea === 'number') && (
          <div className="grid grid-cols-2 gap-2">
            {typeof dac.superficie_ha === 'number' && (
              <div className="rounded-lg border border-ink-200 bg-white px-3 py-2.5 shadow-flat">
                <div className="label-micro flex items-center gap-1.5">
                  <Maximize className="h-3 w-3" />{" "}{tt("Superficie")}</div>
                <div className="mt-1 font-mono text-base font-bold text-ink-900 tabular-nums">
                  {dac.superficie_ha.toLocaleString()} ha
                </div>
              </div>
            )}
            {typeof dac.nb_gea === 'number' && (
              <div className="rounded-lg border border-ink-200 bg-white px-3 py-2.5 shadow-flat">
                <div className="label-micro flex items-center gap-1.5">
                  <Users className="h-3 w-3" />{" "}{tt("GEA")}</div>
                <div className="mt-1 font-mono text-base font-bold text-ink-900 tabular-nums">
                  {dac.nb_gea}
                </div>
              </div>
            )}
          </div>
        )}

        {Array.isArray(dac.filieres) && dac.filieres.length > 0 && (
          <div>
            <div className="mb-2.5 flex items-center gap-1.5 label-micro text-ink-900">
              <Target className="h-3.5 w-3.5" />{" "}{tt("Filières")}</div>
            <div className="flex flex-wrap gap-1.5">
              {dac.filieres.map((f: string) => (
                <span
                  key={f}
                  className="rounded-md bg-accent-50 border border-accent-300 px-2.5 py-1 text-[11px] font-medium text-accent-700"
                >
                  {f}
                </span>
              ))}
            </div>
          </div>
        )}

        <div>
          <div className="mb-2.5 flex items-center justify-between">
            <span className="flex items-center gap-1.5 label-micro text-ink-900">
              <Layers className="h-3.5 w-3.5" />{" "}{tt("Structures")}</span>
            {!loading && (
              <span className="text-[11px] text-ink-400 font-semibold">
                {structures.length}
              </span>
            )}
          </div>
          {loading ? (
            <div className="flex items-center gap-2 text-xs text-ink-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />{" "}{tt("Chargement…")}</div>
          ) : structures.length === 0 ? (
            <p className="text-xs text-ink-400">{tt("Aucune structure rattachée.")}</p>
          ) : (
            <div className="space-y-1.5">
              {structures.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center gap-2 rounded-lg border border-ink-200 bg-white px-3 py-2 shadow-flat"
                >
                  <div className="h-7 w-7 rounded-md bg-ink-100 flex items-center justify-center text-ink-500 shrink-0">
                    <Layers className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1 leading-tight">
                    <div className="truncate text-sm font-semibold text-ink-900">
                      {s.intitule || s.sigle || s.code || '—'}
                    </div>
                    {s.code && (
                      <div className="truncate text-[11px] text-ink-500">{s.code}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="mb-2.5 flex items-center justify-between">
            <span className="flex items-center gap-1.5 label-micro text-ink-900">
              <Briefcase className="h-3.5 w-3.5" />{" "}{tt("Agents")}</span>
            {!loading && (
              <span className="text-[11px] text-ink-400 font-semibold">{tt("{{count}} agent(s)", { count: agents.length })}</span>
            )}
          </div>
          {loading ? (
            <div className="flex items-center gap-2 text-xs text-ink-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />{" "}{tt("Chargement…")}</div>
          ) : agents.length === 0 ? (
            <p className="text-xs text-ink-400">{tt("Aucun agent rattaché.")}</p>
          ) : (
            <div className="space-y-4">
              {groupes.map(([fonction, list]) => (
                <div key={fonction}>
                  <div className="mb-1.5 flex items-center gap-2 text-[11px] font-semibold text-ink-600">
                    {fonction}
                    <span className="rounded-full bg-ink-100 px-1.5 text-[10px] font-bold text-ink-500">
                      {list.length}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {list.map((a, i) => (
                      <AgentRow key={a.id ?? a.agent_id ?? a.id ?? i} a={a} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="px-5 py-3 border-t border-ink-200 shrink-0">
        <Button variant="outline" className="w-full" onClick={onClose}>{tt("Fermer")}</Button>
      </div>
    </div>
  )
}

export function DacDetail({
  dacId,
  initial,
  onClose,
  asModal = false,
}: {
  dacId: string
  initial?: DacDetailType | null
  onClose: () => void
  asModal?: boolean
}) {
  useEffect(() => {
    if (!asModal) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    const prev = window.document.body.style.overflow
    window.document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      window.document.body.style.overflow = prev
    }
  }, [asModal, onClose])

  if (!asModal) {
    return <DacDetailInner dacId={dacId} initial={initial} onClose={onClose} />
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="absolute inset-0 bg-ink-900/45 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative w-full sm:max-w-md h-[88vh] sm:h-[80vh] animate-slide-up">
        <DacDetailInner dacId={dacId} initial={initial} onClose={onClose} />
      </div>
    </div>,
    window.document.body,
  )
}