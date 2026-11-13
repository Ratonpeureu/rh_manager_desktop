import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  BarChart3,
  Clock,
  Hourglass,
  TrendingUp,
  UserX,
} from 'lucide-react'
import { suiviSemaineEmploye } from '@/lib/api_routes/planning_badge_api'
import { getEmployes } from '@/lib/api_routes/emp_api'
import { tt } from '@/i18n/translate';

/* ════════════════════════════════════════════════════════════════════════
   Graphe GLOBAL de la semaine (cumul de TOUS les employés)
   Toutes les données proviennent strictement du backend via lib/api.
   On agrège par jour les champs heures_travaillees, heures_sup, retard_min
   et statut renvoyés .
   ════════════════════════════════════════════════════════════════════════ */
/* ─── Helpers de présentation ─── */
function fmtMinutes(m?: number | null) {
  if (m === null || m === undefined || Number.isNaN(Number(m))) return '—'
  const v = Math.max(0, Math.round(Number(m)))
  const h = Math.floor(v / 60)
  const min = v % 60
  if (h === 0) return `${min} min`
  return `${h}h${String(min).padStart(2, '0')}`
}
/* ─── Palette des KPI ─── */
const TONES: Record<
  string,
  {
    stroke: string
    fill: string
    text: string
    soft: string
  }
> = {
  accent: {
    stroke: '#F5C518',
    fill: 'rgba(245,197,24,0.18)',
    text: 'text-amber-700',
    soft: '#FFFBEB',
  },
  emerald: {
    stroke: '#059669',
    fill: 'rgba(5,150,105,0.16)',
    text: 'text-emerald-700',
    soft: '#ECFDF5',
  },
  amber: {
    stroke: '#D97706',
    fill: 'rgba(217,119,6,0.16)',
    text: 'text-amber-700',
    soft: '#FFFBEB',
  },
  rose: {
    stroke: '#E11D48',
    fill: 'rgba(225,29,72,0.16)',
    text: 'text-rose-700',
    soft: '#FFF1F2',
  },
}
function buildSparkPath(values: number[], w: number, h: number, pad = 2) {
  const v = values.length ? values : [0, 0]
  let max = Math.max(...v)
  if (max <= 0) max = 1
  const n = v.length
  const stepX = n > 1 ? (w - pad * 2) / (n - 1) : 0
  const pt = (i: number) => {
    const x = pad + i * stepX
    const y = h - pad - (v[i] / max) * (h - pad * 2)
    return [x, y] as const
  }
  let d = ''
  for (let i = 0; i < n; i++) {
    const [x, y] = pt(i)
    if (i === 0) d += `M ${x} ${y}`
    else {
      const [px, py] = pt(i - 1)
      const cx = (px + x) / 2
      d += ` C ${cx} ${py} ${cx} ${y} ${x} ${y}`
    }
  }
  return d
}
function KpiCard({
  label,
  value,
  sub,
  spark,
  tone = 'accent',
  icon: Icon,
}: {
  label: string
  value: string
  sub?: string
  spark: number[]
  tone?: keyof typeof TONES
  icon?: any
}) {
  const t = TONES[tone]
  const W = 240
  const H = 56
  const path = buildSparkPath(spark, W, H)
  const id = useMemo(() => `sk-${Math.random().toString(36).slice(2, 8)}`, [])
  return (
    <div className="rounded-2xl border border-amber-100 bg-white shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between p-4 pb-2">
        <div className="min-w-0">
          <div className="mb-1 truncate text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            {label}
          </div>
          <div className="text-2xl font-semibold leading-none text-slate-900">
            {value}
          </div>
          {sub && (
            <div className={`mt-1 text-[11px] font-semibold ${t.text}`}>
              {sub}
            </div>
          )}
        </div>
        {Icon && (
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
            style={{
              background: t.soft,
              color: t.stroke,
            }}
          >
            <Icon className="h-4 w-4" strokeWidth={2.4} />
          </span>
        )}
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="block h-12 w-full"
      >
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={t.fill} />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </linearGradient>
        </defs>
        <path d={`${path} L ${W - 2} ${H} L 2 ${H} Z`} fill={`url(#${id})`} />
        <path
          d={path}
          fill="none"
          stroke={t.stroke}
          strokeWidth={2}
          strokeLinecap="round"
        />
      </svg>
    </div>
  )
}
/* ─── États simples ─── */
function LoadingBlock({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16">
      <span className="h-6 w-6 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
      <span className="text-sm text-slate-500">{label ?? tt("Chargement…")}</span>
    </div>
  )
}
function EmptyState({
  icon: Icon,
  title,
  text,
}: {
  icon: any
  title: string
  text: string
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-white py-16 text-center">
      <span className="mb-3 inline-flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-white">
        <Icon className="h-6 w-6 text-slate-400" />
      </span>
      <div className="text-lg font-semibold text-slate-900">{title}</div>
      <p className="mt-1 px-6 text-xs text-slate-500">{text}</p>
    </div>
  )
}
/* ─── Composant principal ─── */
export function WeeklyGlobalChart({
  dateRef,
  todayIso: _todayIso,
}: {
  dateRef: string
  todayIso: string
}) {
  const [loading, setLoading] = useState(true)
  const [periode, setPeriode] = useState<{
    du: string
    au: string
  } | null>(null)
  const [byDate, setByDate] = useState<
    Record<
      string,
      {
        jour: string
        date: string
        workMin: number
        supMin: number
        retardMin: number
        absents: number
        order: number
      }
    >
  >({})
  const load = useCallback(async () => {
    setLoading(true)
    try {
      const emps = await getEmployes(true)
      const list = Array.isArray(emps) ? emps : []
      if (list.length === 0) {
        setByDate({})
        setPeriode(null)
        return
      }
      const results = await Promise.all(
        list.map(async (e: any) => {
          try {
            return await suiviSemaineEmploye(e.id, dateRef)
          } catch {
            return null
          }
        }),
      )
      const acc: Record<
        string,
        {
          jour: string
          date: string
          workMin: number
          supMin: number
          retardMin: number
          absents: number
          order: number
        }
      > = {}
      let du: string | null = null
      let au: string | null = null
      results.forEach((r) => {
        if (!r) return
        if (!du && r.semaine_du) du = r.semaine_du
        if (!au && r.semaine_au) au = r.semaine_au
        ;(r.details || []).forEach((d, idx) => {
          const key = d.date
          if (!acc[key]) {
            acc[key] = {
              jour: d.jour,
              date: d.date,
              workMin: 0,
              supMin: 0,
              retardMin: 0,
              absents: 0,
              order: idx,
            }
          }
          if (typeof d.heures_travaillees === 'number')
            acc[key].workMin += d.heures_travaillees * 60
          if (typeof d.heures_sup === 'number')
            acc[key].supMin += d.heures_sup * 60
          acc[key].retardMin += d.retard_min || 0
          if (d.statut === 'absent') acc[key].absents += 1
        })
      })
      setByDate(acc)
      setPeriode(
        du && au
          ? {
              du,
              au,
            }
          : null,
      )
    } catch {
      setByDate({})
      setPeriode(null)
    } finally {
      setLoading(false)
    }
  }, [dateRef])
  useEffect(() => {
    load()
  }, [load])
  const points = useMemo(
    () =>
      Object.values(byDate).sort(
        (a, b) => a.order - b.order || a.date.localeCompare(b.date),
      ),
    [byDate],
  )
  const totalWork = useMemo(
    () => points.reduce((s, p) => s + p.workMin, 0),
    [points],
  )
  const totalSup = useMemo(
    () => points.reduce((s, p) => s + p.supMin, 0),
    [points],
  )
  const totalRetard = useMemo(
    () => points.reduce((s, p) => s + p.retardMin, 0),
    [points],
  )
  const totalAbsents = useMemo(
    () => points.reduce((s, p) => s + p.absents, 0),
    [points],
  )
  if (loading) {
    return <LoadingBlock label={tt("Chargement du suivi global de la semaine…")} />
  }
  if (points.length === 0) {
    return (
      <EmptyState
        icon={Activity}
        title={tt("Aucune donnée")}
        text={tt("Aucun suivi global pour cette semaine.")}
      />
    )
  }
  const W = 760
  const H = 320
  const padL = 48
  const padR = 48
  const padB = 40
  const padT = 28
  const n = points.length
  let maxWork = Math.max(...points.map((p) => p.workMin + p.supMin))
  if (maxWork <= 0) maxWork = 1
  let maxRetard = Math.max(...points.map((p) => p.retardMin))
  if (maxRetard <= 0) maxRetard = 1
  const innerW = W - padL - padR
  const innerH = H - padT - padB
  const stepX = n > 0 ? innerW / n : 0
  const barW = Math.min(38, stepX * 0.5)
  const retardPts = points.map((p, i) => {
    const cx = padL + i * stepX + stepX / 2
    const cy = padT + innerH - (p.retardMin / maxRetard) * innerH
    return {
      cx,
      cy,
      ...p,
    }
  })
  let retardPath = ''
  retardPts.forEach((p, i) => {
    retardPath += (i === 0 ? 'M' : ' L') + ` ${p.cx} ${p.cy}`
  })
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <BarChart3 className="h-5 w-5" strokeWidth={2.2} />
          </span>
          <div>
            <div className="text-lg font-semibold leading-tight text-slate-900">{tt("Vue globale de la semaine")}</div>
            <div className="text-[12px] text-slate-500">{tt("Cumul de tous les employés — sélectionnez un employé pour son détail.")}</div>
          </div>
        </div>
        {periode && (
          <div className="hidden text-end sm:block">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{tt("Semaine")}</div>
            <div className="font-mono text-[12px] font-semibold text-slate-700">
              {periode.du} → {periode.au}
            </div>
          </div>
        )}
      </div>

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <KpiCard
          label={tt("Temps de travail cumulé")}
          value={fmtMinutes(totalWork)}
          sub="tous employés · semaine"
          spark={points.map((p) => p.workMin)}
          tone="accent"
          icon={Hourglass}
        />
        <KpiCard
          label={tt("Heures supplémentaires")}
          value={fmtMinutes(totalSup)}
          sub="cumul tous employés"
          spark={points.map((p) => p.supMin)}
          tone="emerald"
          icon={TrendingUp}
        />
        <KpiCard
          label={tt("Retards cumulés")}
          value={fmtMinutes(totalRetard)}
          sub="tous employés · semaine"
          spark={points.map((p) => p.retardMin)}
          tone="amber"
          icon={Clock}
        />
        <KpiCard
          label={tt("Absences cumulées")}
          value={String(totalAbsents)}
          sub="journées sans pointage"
          spark={points.map((p) => p.absents)}
          tone="rose"
          icon={UserX}
        />
      </section>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            <BarChart3 className="h-3 w-3 text-amber-600" />{" "}{tt("Suivi global")}{periode ? ` · ${periode.du} → ${periode.au}` : ''}
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[10px] font-semibold text-slate-600">
            <span className="flex items-center gap-1">
              <span className="h-3 w-3 rounded-sm bg-[#F5C518]" />{" "}{tt("Travaillé")}</span>
            <span className="flex items-center gap-1">
              <span className="h-3 w-3 rounded-sm bg-[#059669]" />{" "}{tt("H. Sup")}</span>
            <span className="flex items-center gap-1">
              <span className="h-0.5 w-3 bg-[#E11D48]" />{" "}{tt("Retard")}</span>
            <span className="flex items-center gap-1">
              <UserX className="h-3 w-3 text-rose-500" />{" "}{tt("Absences")}</span>
          </div>
        </div>

        <div className="relative">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full"
            style={{
              height: 320,
            }}
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="wkGlobalWork" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFE26B" />
                <stop offset="100%" stopColor="#F5C518" />
              </linearGradient>
            </defs>
            {[0, 0.5, 1].map((g, i) => {
              const y = padT + innerH - g * innerH
              const val = Math.round((g * maxWork) / 60)
              return (
                <g key={i}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={W - padR}
                    y2={y}
                    stroke="#EAE7D8"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={padL - 8}
                    y={y + 3}
                    textAnchor="end"
                    fontSize="10"
                    fill="#9A9684"
                    className="font-mono"
                  >
                    {val}h
                  </text>
                </g>
              )
            })}
            <text
              x={W - padR + 8}
              y={padT - 10}
              fontSize="9"
              fill="#E11D48"
              className="font-mono font-bold"
            >
              retard
            </text>
            {points.map((p, i) => {
              const cx = padL + i * stepX + stepX / 2
              const x = cx - barW / 2
              const hWork = (p.workMin / maxWork) * innerH
              const yWork = padT + innerH - hWork
              const hSup = (p.supMin / maxWork) * innerH
              const ySup = yWork - hSup
              return (
                <g key={p.date}>
                  <text
                    x={cx}
                    y={H - 16}
                    textAnchor="middle"
                    fontSize="11"
                    fill="#3F3D33"
                    className="font-semibold capitalize"
                  >
                    {p.jour.slice(0, 3)}
                  </text>
                  {hWork > 0 && (
                    <rect
                      x={x}
                      y={yWork}
                      width={barW}
                      height={hWork}
                      fill="url(#wkGlobalWork)"
                      rx={4}
                    />
                  )}
                  {hSup > 0 && (
                    <rect
                      x={x}
                      y={ySup}
                      width={barW}
                      height={hSup}
                      fill="#059669"
                      rx={4}
                    />
                  )}
                  {p.absents > 0 && (
                    <g transform={`translate(${cx}, ${padT + 4})`}>
                      <circle r={9} fill="#FFF1F2" />
                      <text
                        y={3.5}
                        textAnchor="middle"
                        fontSize="9"
                        fill="#E11D48"
                        className="font-mono font-bold"
                      >
                        {p.absents}
                      </text>
                    </g>
                  )}
                </g>
              )
            })}
            {retardPath && (
              <path
                d={retardPath}
                fill="none"
                stroke="#E11D48"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {retardPts.map((p) => (
              <g key={`r-${p.date}`}>
                <circle
                  cx={p.cx}
                  cy={p.cy}
                  r={4}
                  fill="#fff"
                  stroke="#E11D48"
                  strokeWidth={2}
                />
                {p.retardMin > 0 && (
                  <text
                    x={p.cx}
                    y={p.cy - 10}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#E11D48"
                    className="font-mono font-bold"
                  >
                    {Math.round(p.retardMin)}m
                  </text>
                )}
              </g>
            ))}
          </svg>
        </div>
      </div>
    </div>
  )
}
