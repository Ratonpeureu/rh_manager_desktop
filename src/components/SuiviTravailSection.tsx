import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'

import {
  Activity,
  CalendarDays,
  CalendarClock,
  Clock,
  Timer,
  RefreshCw,
  Hourglass,
  LogIn,
  LogOut,
  UsersRound,
  Search,
  TrendingUp,
  BarChart3,
  AlertCircle,
  UserX,
  Trophy,Medal, Award, Loader2, Users,
  ChevronDown,
  Download,
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  suiviJour,
  suiviSemaineEmploye,
  type SuiviJourResult,
  type SuiviJourEmploye,
  type SuiviSemaineResult,
} from '@/lib/api_routes/planning_badge_api'
import {
  getAnalyseEnsemble,
  getAnalyseAgent,
  genererPlanAction,
  getListePlans,
  getPlanDetail,
  accepterPlan,
  refuserPlan,
  modifierEtape,
  executerEtape,
  traiterReponseEtape,
} from '@/lib/api_routes/analys_et_plan_action'
import { getEmployes } from '@/lib/api_routes/emp_api'
import {
  getEmployeeWorkTimeNow,
  type EmployeeWorkTimeNow,
} from '@/lib/api_routes/emp_api'

import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Field } from '@/components/ui/Field'
import { LoadingBlock, Spinner } from '@/components/ui/Spinner'
import {
  isoDate,
  shiftDay,
  PageHeader,
  EmptyState,
  StatusBadge,
  Avatar,
} from '@/components/Helper'
import { WeeklyGlobalChart } from '@/components/WeeklyGlobalChart'
import {
  getRapportJournee,
  getRapportPrevisionnel,
  exportJourneeExcel,
  getRapportAgent3DerniersJours,
  getRapportSemaine,
} from '@/lib/api_routes/temp_report'
/* ════════════════════════════════════════════════════════════════════════
   SUIVI TRAVAIL — temps de travail & heures supplémentaires (Jour / Semaine)
   Backend seul : suiviJour · suiviSemaineEmploye · getEmployeeWorkTimeNow · getEmployes
   (Réécriture UI/UX uniquement — logique inchangée, aucun champ inventé)

   RAPPEL MÉTIER :
   - Retard ≠ Absence. Un retard = pointage présent mais arrivée tardive.
   - Une absence = journée planifiée SANS aucun pointage → statut === 'absent'.
   Les deux sont affichés ET cumulés séparément (jour & semaine).
   ════════════════════════════════════════════════════════════════════════ */
/* Présentation pure : minutes → "Xh Ym" */
function fmtMinutes(m?: number | null) {
  if (m === null || m === undefined || Number.isNaN(Number(m))) return '—'
  const v = Math.max(0, Math.round(Number(m)))
  const h = Math.floor(v / 60)
  const min = v % 60
  if (h === 0) return `${min} min`
  return `${h}h${String(min).padStart(2, '0')}`
}
/* Présentation pure : heures décimales → "Xh Ym" */
function fmtHeures(h?: number | null) {
  if (h === null || h === undefined || Number.isNaN(Number(h))) return '—'
  return fmtMinutes(Math.round(Number(h) * 60))
}
/* "HH:MM" → minutes depuis minuit (présentation pure, aucun champ inventé) */
function hhmmToMinutes(s?: string | null): number | null {
  if (!s || typeof s !== 'string') return null
  const m = s.match(/^(\d{1,2}):(\d{2})/)
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2])
  if (Number.isNaN(h) || Number.isNaN(min)) return null
  return h * 60 + min
}
function workedMinutesFromTimes(
  arrivee?: string | null,
  depart?: string | null,
): number {
  const a = hhmmToMinutes(arrivee)
  const d = hhmmToMinutes(depart)
  if (a === null || d === null) return 0
  return Math.max(0, d - a)
}
type SuiviMode = 'jour' | 'semaine'
export function SuiviTravailSection() {
  const [mode, setMode] = useState<SuiviMode>('jour')
  const todayIso = isoDate(new Date())
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Suivi · Temps de travail"
        title="Temps de"
        highlight="travail"
        subtitle="Temps de travail en temps réel, heures supplémentaires, retards et absences des employés — par jour ou par semaine."
        glow="rgba(96,165,250,0.4)"
        icon={Activity}
        actions={
          <div className="inline-flex items-center gap-1 rounded-xl border border-ink-200/80 bg-white/90 p-1 shadow-flat backdrop-blur">
            {(['jour', 'semaine'] as SuiviMode[]).map((m) => {
              const active = mode === m
              return (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={[
                    'relative inline-flex h-9 items-center gap-2 rounded-lg px-4 text-[12px] font-semibold transition-all duration-200',
                    active
                      ? 'text-white'
                      : 'text-ink-600 hover:bg-ink-50 hover:text-ink-900',
                  ].join(' ')}
                  style={
                    active
                      ? {
                          background:
                            'linear-gradient(180deg, #2F2D24 0%, #0F0E0A 100%)',
                          boxShadow:
                            '0 1px 0 0 rgb(15 14 10 / 0.5), 0 6px 18px -8px rgb(15 14 10 / 0.6)',
                        }
                      : undefined
                  }
                >
                  {m === 'jour' ? (
                    <CalendarDays className="h-3.5 w-3.5" strokeWidth={2.4} />
                  ) : (
                    <CalendarClock className="h-3.5 w-3.5" strokeWidth={2.4} />
                  )}
                  {m === 'jour' ? 'Jour' : 'Semaine'}
                </button>
              )
            })}
          </div>
        }
      />

      {mode === 'jour' ? (
        <SuiviJourView todayIso={todayIso} />
      ) : (
        <SuiviSemaineView todayIso={todayIso} />
      )}
    </div>
  )
}
/* ─── Données de travail dérivées par employé (backend uniquement) ─── */
type WorkRow = {
  worked: number // minutes travaillées
  sup: number // heures supplémentaires (heures décimales, jour courant)
}
/* ─── VUE JOUR ─── */
function SuiviJourView({ todayIso }: { todayIso: string }) {
  const [dateStr, setDateStr] = useState<string>(todayIso)
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<SuiviJourResult | null>(null)
  const [selectedId, setSelectedId] = useState<string>('')
  const [reportResult, setReportResult] = useState<ReportingResult | null>(null)

  // Map temps de travail / heures sup par employé (toutes ressources confondues)
  const [workMap, setWorkMap] = useState<Record<string, WorkRow>>({})
  const [workLoading, setWorkLoading] = useState(false)
  const isToday = dateStr === todayIso
  const load = useCallback(async () => {
    setLoading(true)
    setSelectedId('')
    try {
      const r = await suiviJour(dateStr)
      setData(r)
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur de chargement')
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [dateStr])
  useEffect(() => {
    load()
  }, [load])
  const employes = data?.employes ?? []
  // Retards : employés présents mais en retard (retard_min > 0)
  const enRetard = useMemo(
    () => employes.filter((e) => (e.retard_min || 0) > 0).length,
    [employes],
  )
  // Absences : journée planifiée SANS pointage → statut === 'absent'
  const enAbsence = useMemo(
    () => employes.filter((e) => e.statut === 'absent').length,
    [employes],
  )
  const totalRetardMin = useMemo(
    () => employes.reduce((s, e) => s + (e.retard_min || 0), 0),
    [employes],
  )
  const selected = useMemo(
    () => employes.find((e) => e.employe_id === selectedId) || null,
    [employes, selectedId],
  )
  /* Temps de travail + heures sup de TOUS les employés ce jour. */
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      if (employes.length === 0) {
        setWorkMap({})
        return
      }
      setWorkLoading(true)
      try {
        if (isToday) {
          const entries = await Promise.all(
            employes.map(async (e) => {
              try {
                const w = await getEmployeeWorkTimeNow(e.employe_id)
                return [
                  e.employe_id,
                  {
                    worked: w?.minutes_travaillees ?? 0,
                    sup: w?.heures_sup_provisoires ?? 0,
                  },
                ] as const
              } catch {
                return [
                  e.employe_id,
                  {
                    worked: 0,
                    sup: 0,
                  },
                ] as const
              }
            }),
          )
          if (!cancelled) setWorkMap(Object.fromEntries(entries))
        } else {
          const entries = employes.map(
            (e) =>
              [
                e.employe_id,
                {
                  worked: workedMinutesFromTimes(
                    e.heure_arrivee,
                    e.heure_depart,
                  ),
                  sup: 0,
                },
              ] as const,
          )
          if (!cancelled) setWorkMap(Object.fromEntries(entries))
        }
      } finally {
        if (!cancelled) setWorkLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [employes, isToday])
  // Cumuls (temps de travail + heures sup)
  const cumulMin = useMemo(
    () =>
      employes.reduce((s, e) => s + (workMap[e.employe_id]?.worked || 0), 0),
    [employes, workMap],
  )
  const cumulSupH = useMemo(
    () => employes.reduce((s, e) => s + (workMap[e.employe_id]?.sup || 0), 0),
    [employes, workMap],
  )
  // Classement par temps de travail
  const rankedByWork = useMemo(
    () =>
      [...employes].sort(
        (a, b) =>
          (workMap[b.employe_id]?.worked || 0) -
          (workMap[a.employe_id]?.worked || 0),
      ),
    [employes, workMap],
  )
  // Sparkline = temps de travail (en minutes) par employé
  const workSpark = useMemo(
    () => rankedByWork.map((e) => workMap[e.employe_id]?.worked || 0),
    [rankedByWork, workMap],
  )
  const tauxPresence =
    data && data.total > 0 ? Math.round((data.presents / data.total) * 100) : 0
  return (
    <div className="space-y-8">
      {/* Barre de sélection de jour — pilule de navigation moderne */}
      <section className="panel animate-slide-up flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-end sm:justify-between">
        <Field label="Jour" className="sm:w-[220px]">
          <Input
            type="date"
            value={dateStr}
            max={todayIso}
            onChange={(e) => setDateStr(e.target.value)}
          />
        </Field>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center overflow-hidden rounded-lg border border-ink-200 bg-white shadow-flat">
            <button
              onClick={() =>
                setDateStr(isoDate(shiftDay(new Date(dateStr), -1)))
              }
              className="flex h-9 items-center gap-1 px-3 text-[12px] font-semibold text-ink-600 transition-colors hover:bg-ink-50 hover:text-ink-900"
            >
              ‹ Préc.
            </button>
            <button
              onClick={() => setDateStr(todayIso)}
              disabled={isToday}
              className={[
                'flex h-9 items-center gap-1.5 border-x border-ink-200 px-4 text-[12px] font-semibold transition-colors',
                isToday
                  ? 'bg-accent-50 text-accent-700'
                  : 'text-ink-700 hover:bg-ink-50',
              ].join(' ')}
            >
              <CalendarDays className="h-3.5 w-3.5" strokeWidth={2.6} />
              Aujourd'hui
            </button>
            <button
              onClick={() =>
                setDateStr(isoDate(shiftDay(new Date(dateStr), 1)))
              }
              disabled={isToday}
              className="flex h-9 items-center gap-1 px-3 text-[12px] font-semibold text-ink-600 transition-colors hover:bg-ink-50 hover:text-ink-900 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Suiv. ›
            </button>
          </div>
          <ReportingTempsReelDropdown
            employes={employes}
            selectedEmployeId={selectedId}
            onSelectEmploye={setSelectedId}
            dateRef={dateStr}
            onResult={setReportResult}
          />

          <Button onClick={load} disabled={loading} className="btn-outline">
            {loading ? (
              <Spinner className="h-4 w-4" />
            ) : (
              <RefreshCw className="h-4 w-4" strokeWidth={2.6} />
            )}
            Actualiser
          </Button>
        </div>
      </section>

      <ReportingResultPanel
        result={reportResult}
        onClose={() => setReportResult(null)}
      />

      {loading ? (
        <LoadingBlock label="Chargement du suivi…" />
      ) : !data ? (
        <EmptyState
          icon={Activity}
          title="Aucune donnée"
          text="Aucun suivi pour ce jour."
        />
      ) : (
        <>
          {/* ─── Rangée de cartes KPI : retards & absences distincts ─── */}
          <section className="grid animate-slide-up grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Temps de travail cumulé"
              value={workLoading ? '…' : fmtMinutes(cumulMin)}
              sub={isToday ? 'en direct · tous employés' : 'arrivée → départ'}
              spark={workSpark}
              tone="accent"
              icon={Hourglass}
            />
            <KpiCard
              label="Heures supplémentaires"
              value={workLoading ? '…' : isToday ? fmtHeures(cumulSupH) : '—'}
              sub={
                isToday ? 'cumul du jour · en direct' : 'indispo. (jour passé)'
              }
              spark={
                isToday
                  ? rankedByWork.map((e) =>
                      Math.round((workMap[e.employe_id]?.sup || 0) * 60),
                    )
                  : workSpark
              }
              tone="emerald"
              icon={TrendingUp}
            />
            <KpiCard
              label="En retard"
              value={String(enRetard)}
              sub={`${fmtMinutes(totalRetardMin)} cumulées`}
              spark={rankedByWork.map((e) => e.retard_min || 0)}
              tone="amber"
              icon={Clock}
            />
            <KpiCard
              label="Absences"
              value={String(enAbsence)}
              sub="journée planifiée sans pointage"
              spark={rankedByWork.map((e) => (e.statut === 'absent' ? 1 : 0))}
              tone="rose"
              icon={UserX}
            />
          </section>

          {/* ─── Graphes : Temps de travail global · Présence · Top ─── */}
          <div className="grid animate-slide-up gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <AreaCard
                title={`Temps de travail par employé · ${dateStr}`}
                points={rankedByWork.map((e) => ({
                  id: e.employe_id,
                  label: `${e.prenom} ${e.nom}`,
                  value: workMap[e.employe_id]?.worked || 0,
                  active: selectedId === e.employe_id,
                }))}
                onSelect={setSelectedId}
                unit="min"
              />
            </div>
            <div className="lg:col-span-1">
              {/* Présence du jour : à l'heure / en retard / absents (3 notions distinctes) */}
              <PresenceDonut
                presents={data.presents}
                retard={enRetard}
                absents={Math.max(0, data.total - data.presents)}
                total={data.total}
              />
            </div>
          </div>

          {/* ─── Classement « Top Temps de Travail » redessiné ─── */}
          <TopEmployeesBoard
            title="Top temps de travail"
            rows={rankedByWork.slice(0, 5).map((e) => ({
              emp: e,
              value: workMap[e.employe_id]?.worked || 0,
              sup: workMap[e.employe_id]?.sup || 0,
              retard: e.retard_min || 0,
              absent: e.statut === 'absent',
              active: selectedId === e.employe_id,
            }))}
            onSelect={setSelectedId}
          />

          {/* ─── Layout RH : Tableau des employés + Détails ─── */}
          <div className="grid animate-slide-up gap-6 lg:grid-cols-3">
            <section className="lg:col-span-2">
              <div className="panel overflow-hidden rounded-2xl">
                <div className="flex items-center justify-between border-b border-ink-200 bg-gradient-to-r from-ink-50 to-white px-5 py-4">
                  <div className="flex items-center gap-2 font-semibold text-ink-900">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-50 text-accent-700">
                      <UsersRound className="h-4 w-4" />
                    </span>
                    Liste des employés
                  </div>
                  <span className="rounded-full bg-ink-100 px-2.5 py-1 text-[11px] font-semibold text-ink-600">
                    {employes.length} employé(s)
                  </span>
                </div>
                <div className="max-h-[520px] overflow-x-auto overflow-y-auto">
                  <table className="table-base w-full">
                    <thead className="sticky top-0 z-10 bg-white shadow-sm">
                      <tr className="text-[10px] uppercase tracking-wide text-ink-500">
                        <th className="text-left">Employé</th>
                        <th className="text-left">Statut</th>
                        <th className="text-right">Travaillé</th>
                        <th className="text-right">H. Sup</th>
                        <th className="text-right">Retard</th>
                      </tr>
                    </thead>
                    <tbody>
                      {employes.length === 0 ? (
                        <tr>
                          <td
                            colSpan={5}
                            className="py-10 text-center text-ink-500"
                          >
                            Aucun employé prévu ce jour
                          </td>
                        </tr>
                      ) : (
                        rankedByWork.map((e, idx) => {
                          const active = selectedId === e.employe_id
                          const late = (e.retard_min || 0) > 0
                          const absent = e.statut === 'absent'
                          const row = workMap[e.employe_id]
                          return (
                            <tr
                              key={e.employe_id}
                              onClick={() => setSelectedId(e.employe_id)}
                              className="group cursor-pointer transition-colors hover:bg-ink-50/60"
                              style={{
                                background: active
                                  ? 'linear-gradient(90deg, #FFFDF2 0%, #FFFFFF 100%)'
                                  : undefined,
                                borderLeft: active
                                  ? '3px solid #F5C518'
                                  : '3px solid transparent',
                              }}
                            >
                              <td>
                                <div className="flex items-center gap-3">
                                  <span className="hidden w-5 text-right font-mono text-[11px] font-semibold text-ink-400 sm:inline">
                                    {idx + 1}
                                  </span>
                                  <Avatar emp={e} />
                                  <div className="min-w-0">
                                    <div className="truncate text-sm font-semibold text-ink-900">
                                      {e.prenom} {e.nom}
                                    </div>
                                    <div className="truncate text-[11px] text-ink-500">
                                      {e.poste || '—'}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td>
                                <StatusBadge s={e.statut} actif />
                              </td>
                              <td className="text-right font-mono text-sm font-semibold text-ink-900">
                                {absent ? (
                                  <span className="text-ink-300">—</span>
                                ) : (
                                  fmtMinutes(row?.worked || 0)
                                )}
                              </td>
                              <td className="text-right font-mono text-xs">
                                {row?.sup && row.sup > 0 ? (
                                  <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                                    +{row.sup}h
                                  </span>
                                ) : (
                                  <span className="text-ink-300">—</span>
                                )}
                              </td>
                              <td className="text-right font-mono text-xs">
                                {absent ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 font-semibold text-rose-700">
                                    <UserX className="h-3 w-3" /> absent
                                  </span>
                                ) : late ? (
                                  <span className="tag-danger">
                                    −{e.retard_min} min
                                  </span>
                                ) : (
                                  <span className="text-ink-400">0 min</span>
                                )}
                              </td>
                            </tr>
                          )
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            <aside className="lg:col-span-1">
              <div className="lg:sticky lg:top-6">
                {!selected ? (
                  <div className="panel rounded-2xl py-14 text-center">
                    <div className="mb-3 inline-flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-dashed border-ink-200 bg-white shadow-raise">
                      <Timer className="h-6 w-6 text-ink-400" />
                    </div>
                    <div className="font-display text-lg text-ink-900">
                      Sélectionnez un employé
                    </div>
                    <p className="mt-1 px-6 text-xs text-ink-500">
                      Cliquez sur une ligne du tableau pour voir le détail
                      {isToday
                        ? ' et le temps de travail en direct.'
                        : ' du jour.'}
                    </p>
                  </div>
                ) : isToday ? (
                  <WorkTimeNowCard
                    empId={selected.employe_id}
                    jour={selected}
                  />
                ) : (
                  <JourRecapCard jour={selected} />
                )}
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  )
}



type RapportAgentJour = {
  employe_id: string
  nom: string
  poste: string
  source_planning: string
  statut: string
  planning: {
    debut: string
    fin: string
    pause: string
  }
  heure_arrivee: string | null
  heure_depart: string | null
  minutes_travaillees: number
  retard_min: number
  performance: string
}

type RapportJournee = {
  date: string
  heure_calcul: string
  total_agents: number
  total_minutes_travaillees: number
  total_minutes_prevues_jour: number
  taux_avancement_pct: number
  dernier_depart_prevu: string | null
  dernier_depart_prevu_employe_id: string | null
  agents: RapportAgentJour[]
}

type RapportPrevisionnel = {
  date: string
  heure_calcul: string
  horizon_fin_journee: string | null
  total_minutes_travaillees_actuel: number
  total_minutes_projetees_fin_journee: number
  agents: Array<
    RapportAgentJour & {
      minutes_restantes_prevues: number
      minutes_projetees_fin_journee: number
    }
  >
}

type RapportAgentTroisJours = {
  employe_id: string
  nom: string
  poste: string
  reference: string
  nb_jours_trouves: number
  total_heures_travaillees: number
  total_heures_sup: number
  moyenne_heures_par_jour: number
  jours: Array<{
    date: string
    heure_arrivee: string | null
    heure_depart: string | null
    heures_travaillees: number
    heures_sup: number
    retard_min: number
    statut: string
  }>
}

type RapportSemaine = {
  semaine_du: string | null
  semaine_au: string | null
  total_agents: number
  total_minutes_travaillees: number
  total_heures_sup: number
  total_retard_min: number
  total_absences: number
  agents: Array<{
    employe_id: string
    nom: string
    poste: string
    minutes_travaillees: number
    heures_sup: number
    retard_min: number
    absences: number
  }>
}

type AnalyseAgentResult = {
  employe_id: string
  periode_analyse_debut: string
  periode_analyse_fin: string
  diagnostic: string
  score_risque: number
  signaux_detectes: Array<{
    code: string
    gravite: string
    detail: string
  }>
  actions_recommandees: Array<{
    type_action: string
    titre: string
    justification: string
    delai_jours: number
    condition_declenchement: string
  }>
}

type AnalyseEnsembleResult = {
  total_agents_a_risque: number
  agents: Array<{
    employe_id: string
    nom: string
    score_risque: number
    diagnostic: string
    nb_signaux: number
  }>
}

/*
  PlanActionRH et EtapePlanAction sont sérialisés par model_dump() côté backend.
  Les champs non explicitement contractuels dans le code partagé restent donc
  volontairement sous forme Record<string, unknown>.
*/
type PlanActionResult = Record<string, unknown>

type ReportingResult =
  | { type: 'journee'; data: RapportJournee }
  | { type: 'previsionnel'; data: RapportPrevisionnel }
  | { type: 'agent_3_jours'; data: RapportAgentTroisJours }
  | { type: 'semaine'; data: RapportSemaine }
  | { type: 'analyse_ensemble'; data: AnalyseEnsembleResult }
  | { type: 'analyse_agent'; data: AnalyseAgentResult }
  | { type: 'plan_genere'; data: PlanActionResult }
  | { type: 'plans'; data: PlanActionResult[] }

type ReportingTempsReelDropdownProps = {
  employes: SuiviJourEmploye[]
  selectedEmployeId: string
  onSelectEmploye: (employeId: string) => void
  dateRef: string
  onResult: (result: ReportingResult) => void
}

function ReportingTempsReelDropdown({
  employes,
  selectedEmployeId,
  onSelectEmploye,
  dateRef,
  onResult,
}: ReportingTempsReelDropdownProps) {
  const [open, setOpen] = useState(false)
  const [loadingAction, setLoadingAction] = useState<string | null>(null)
  

  const execute = async (
    action:
      | 'journee'
      | 'previsionnel'
      | 'agent_3_jours'
      | 'semaine'
      | 'analyse_ensemble'
      | 'analyse_agent'
      | 'generer_plan'
      | 'plans',
  ) => {
    setLoadingAction(action)

    try {
      if (action === 'journee') {
        const data: RapportJournee = await getRapportJournee()
        onResult({ type: 'journee', data })
      }

      if (action === 'previsionnel') {
        const data: RapportPrevisionnel = await getRapportPrevisionnel()
        onResult({ type: 'previsionnel', data })
      }

      if (action === 'agent_3_jours') {
        if (!selectedEmployeId) {
          toast.error('Sélectionnez un employé dans la liste avant de lancer ce rapport.')
          return
        }

        const data: RapportAgentTroisJours =
          await getRapportAgent3DerniersJours(selectedEmployeId)

        onResult({ type: 'agent_3_jours', data })
      }

      if (action === 'semaine') {
        const data: RapportSemaine = await getRapportSemaine(dateRef)
        onResult({ type: 'semaine', data })
      }
      if (action === 'analyse_ensemble') {
        const data: AnalyseEnsembleResult = await getAnalyseEnsemble()
        onResult({ type: 'analyse_ensemble', data })
      }

      if (action === 'analyse_agent') {
        if (!selectedEmployeId) {
          toast.error('Sélectionnez un employé dans la liste avant de lancer cette analyse.')
          return
        }

        const data: AnalyseAgentResult = await getAnalyseAgent(selectedEmployeId)
        onResult({ type: 'analyse_agent', data })
      }

      if (action === 'generer_plan') {
        if (!selectedEmployeId) {
          toast.error('Sélectionnez un employé dans la liste avant de générer un plan.')
          return
        }

        const data: PlanActionResult = await genererPlanAction(selectedEmployeId)
        onResult({ type: 'plan_genere', data })
      }

      if (action === 'plans') {
        const data: PlanActionResult[] = await getListePlans(selectedEmployeId || undefined)
        onResult({ type: 'plans', data })
      }

      setOpen(false)
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur de chargement du rapport')
    } finally {
      setLoadingAction(null)
    }
  }

  const exportExcel = async () => {
    setLoadingAction('excel')

    try {
      await exportJourneeExcel()
      toast.success('Export Excel demandé.')
      setOpen(false)
    } catch (e: any) {
      toast.error(e?.message ?? "Erreur lors de l'export Excel")
    } finally {
      setLoadingAction(null)
    }
  }

  const isLoading = loadingAction !== null

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={isLoading}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-ink-200 bg-white px-3 text-[12px] font-semibold text-ink-700 shadow-flat transition-colors hover:bg-ink-50 hover:text-ink-900 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isLoading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <BarChart3 className="h-3.5 w-3.5 text-accent-700" strokeWidth={2.5} />
        )}

        Rapports & actions RH
      </button>

      {open &&
        createPortal(
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 sm:p-6">
            <button
              type="button"
              aria-label="Fermer les rapports et actions RH"
              onClick={() => setOpen(false)}
              className="absolute inset-0 cursor-default bg-ink-900/35 backdrop-blur-[1px]"
            />

            <section
              role="dialog"
              aria-modal="true"
              aria-label="Rapports et actions RH"
              className="panel relative z-10 flex max-h-[calc(100vh-2rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl shadow-raise sm:max-h-[calc(100vh-3rem)]"
            >
              <header className="flex items-center justify-between border-b border-ink-200 bg-ink-50 px-5 py-4">
                <div>
                  <h2 className="text-sm font-semibold text-ink-900">
                    Rapports & actions RH
                  </h2>
                  <p className="mt-0.5 text-[11px] text-ink-500">
                    Choisissez l’employé concerné avant une action individuelle.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-md px-2 py-1 text-[12px] font-semibold text-ink-500 transition-colors hover:bg-white hover:text-ink-900"
                >
                  Fermer
                </button>
              </header>

              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
                <Field label="Employé concerné">
                  <select
                    value={selectedEmployeId}
                    onChange={(event) => onSelectEmploye(event.target.value)}
                    className="h-10 w-full rounded-lg border border-ink-200 bg-white px-3 text-sm font-medium text-ink-900 outline-none focus:border-accent-500"
                  >
                    <option value="">Sélectionner un employé</option>

                    {employes.map((employe) => (
                      <option
                        key={employe.employe_id}
                        value={employe.employe_id}
                      >
                        {employe.prenom} {employe.nom}
                        {employe.poste ? ` — ${employe.poste}` : ''}
                      </option>
                    ))}
                  </select>
                </Field>

                <p className="text-[11px] text-ink-500">
                  L’employé choisi sera utilisé pour son historique, son analyse IA,
                  la génération de son plan d’action et l’affichage de ses plans.
                </p>

                <section>
                  <div className="mb-2 text-[10px] font-bold uppercase tracking-wide text-ink-400">
                    Rapports
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    <Button
                      onClick={() => execute('journee')}
                      disabled={isLoading}
                      className="justify-start border border-ink-200 bg-white text-ink-800 shadow-flat hover:bg-ink-50"
                    >
                      <Activity className="h-4 w-4 text-accent-700" />
                      Rapport de la journée
                    </Button>

                    <Button
                      onClick={() => execute('previsionnel')}
                      disabled={isLoading}
                      className="justify-start border border-ink-200 bg-white text-ink-800 shadow-flat hover:bg-ink-50"
                    >
                      <Hourglass className="h-4 w-4 text-emerald-700" />
                      Projection fin de journée
                    </Button>

                    <Button
                      onClick={() => execute('agent_3_jours')}
                      disabled={isLoading}
                      className="justify-start border border-ink-200 bg-white text-ink-800 shadow-flat hover:bg-ink-50"
                    >
                      <UsersRound className="h-4 w-4 text-amber-700" />
                      Historique — 3 derniers jours
                    </Button>

                    <Button
                      onClick={() => execute('semaine')}
                      disabled={isLoading}
                      className="justify-start border border-ink-200 bg-white text-ink-800 shadow-flat hover:bg-ink-50"
                    >
                      <CalendarClock className="h-4 w-4 text-ink-700" />
                      Rapport global de la semaine
                    </Button>

                    <Button
                      onClick={exportExcel}
                      disabled={isLoading}
                      className="justify-start border border-ink-200 bg-white text-ink-800 shadow-flat hover:bg-ink-50"
                    >
                      <Download className="h-4 w-4 text-ink-700" />
                      Export Excel — journée
                    </Button>
                  </div>
                </section>

                <section className="border-t border-ink-100 pt-5">
                  <div className="mb-2 text-[10px] font-bold uppercase tracking-wide text-ink-400">
                    Analyse & plans RH
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    <Button
                      onClick={() => execute('analyse_ensemble')}
                      disabled={isLoading}
                      className="justify-start border border-ink-200 bg-white text-ink-800 shadow-flat hover:bg-ink-50"
                    >
                      <AlertCircle className="h-4 w-4 text-rose-700" />
                      Analyser l’ensemble
                    </Button>

                    <Button
                      onClick={() => execute('analyse_agent')}
                      disabled={isLoading}
                      className="justify-start border border-ink-200 bg-white text-ink-800 shadow-flat hover:bg-ink-50"
                    >
                      <UsersRound className="h-4 w-4 text-amber-700" />
                      Analyser l’employé choisi
                    </Button>

                    <Button
                      onClick={() => execute('generer_plan')}
                      disabled={isLoading}
                      className="justify-start border border-ink-200 bg-white text-ink-800 shadow-flat hover:bg-ink-50"
                    >
                      <CalendarClock className="h-4 w-4 text-accent-700" />
                      Générer un plan d’action
                    </Button>

                    <Button
                      onClick={() => execute('plans')}
                      disabled={isLoading}
                      className="justify-start border border-ink-200 bg-white text-ink-800 shadow-flat hover:bg-ink-50"
                    >
                      <CalendarDays className="h-4 w-4 text-ink-700" />
                      Consulter les plans d’action
                    </Button>
                  </div>
                </section>
              </div>
            </section>
          </div>,
          document.body,
        )}
    </div>
  )
}

function ReportingResultPanel({
  result,
  onClose,
}: {
  result: ReportingResult | null
  onClose: () => void
}) {
  if (!result) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">

      <button
        type="button"
        onClick={onClose}
        aria-label="Fermer le rapport"
        className="absolute inset-0 cursor-default bg-ink-900/35 backdrop-blur-[1px]"
      />

      <section
        role="dialog"
        aria-modal="true"
        aria-label="Résultat du rapport"
        className="panel relative z-10 flex max-h-[calc(100vh-2rem)] w-full max-w-6xl flex-col overflow-hidden rounded-2xl shadow-raise sm:max-h-[calc(100vh-3rem)]"
      >
      <div className="flex items-center justify-between border-b border-ink-200 bg-ink-50 px-5 py-4">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-50 text-accent-700">
            <BarChart3 className="h-4 w-4" />
          </span>

          <div>
            <div className="text-sm font-semibold text-ink-900">
              {result.type === 'journee' && 'Rapport journée en cours'}
              {result.type === 'previsionnel' && 'Projection de fin de journée'}
              {result.type === 'agent_3_jours' && 'Rapport individuel — 3 derniers jours'}
              {result.type === 'semaine' && 'Rapport global de la semaine'}
              {result.type === 'analyse_ensemble' && 'Analyse IA — ensemble des employés'}
              {result.type === 'analyse_agent' && 'Analyse IA — employé sélectionné'}
              {result.type === 'plan_genere' && 'Plan d’action RH généré'}
              {result.type === 'plans' && 'Plans d’action RH'}
            </div>
            <div className="text-[11px] text-ink-500">
              Données retournées directement.
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="rounded-md px-2 py-1 text-[12px] font-semibold text-ink-500 transition-colors hover:bg-white hover:text-ink-900"
        >
          Fermer
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">

      {result.type === 'journee' && (
        <div className="space-y-4 p-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <ReportingValue label="Date" value={result.data.date} />
            <ReportingValue label="Calculé à" value={result.data.heure_calcul} />
            <ReportingValue label="Employés" value={String(result.data.total_agents)} />
            <ReportingValue
              label="Avancement"
              value={`${result.data.taux_avancement_pct}%`}
            />
            <ReportingValue
              label="Minutes travaillées"
              value={String(result.data.total_minutes_travaillees)}
            />
            <ReportingValue
              label="Minutes prévues"
              value={String(result.data.total_minutes_prevues_jour)}
            />
            <ReportingValue
              label="Dernier départ"
              value={result.data.dernier_depart_prevu ?? '—'}
            />
            <ReportingValue
              label="Employé dernier départ"
              value={result.data.dernier_depart_prevu_employe_id ?? '—'}
            />
          </div>

          <ReportingAgentsTable agents={result.data.agents} />
        </div>
      )}

      {result.type === 'previsionnel' && (
        <div className="space-y-4 p-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <ReportingValue label="Date" value={result.data.date} />
            <ReportingValue label="Calculé à" value={result.data.heure_calcul} />
            <ReportingValue
              label="Horizon fin de journée"
              value={result.data.horizon_fin_journee ?? '—'}
            />
            <ReportingValue
              label="Minutes actuelles"
              value={String(result.data.total_minutes_travaillees_actuel)}
            />
            <ReportingValue
              label="Minutes projetées"
              value={String(result.data.total_minutes_projetees_fin_journee)}
            />
          </div>

          <div className="overflow-x-auto">
            <table className="table-base w-full">
              <thead>
                <tr className="text-[10px] uppercase tracking-wide text-ink-500">
                  <th className="text-left">Employé</th>
                  <th className="text-left">Statut</th>
                  <th className="text-center">Planning</th>
                  <th className="text-right">Travaillé</th>
                  <th className="text-right">Restant prévu</th>
                  <th className="text-right">Projeté</th>
                </tr>
              </thead>
              <tbody>
                {(result.data.agents ?? []).map((agent) => (
                  <tr key={agent.employe_id}>
                    <td>
                      <div className="font-semibold text-ink-900">{agent.nom}</div>
                      <div className="text-[11px] text-ink-500">{agent.poste || '—'}</div>
                    </td>
                    <td>
                      <StatusBadge s={agent.statut} actif />
                    </td>
                    <td className="text-center font-mono text-[12px]">
                      {agent.planning.debut} → {agent.planning.fin}
                    </td>
                    <td className="text-right font-mono text-[12px]">
                      {agent.minutes_travaillees}
                    </td>
                    <td className="text-right font-mono text-[12px]">
                      {agent.minutes_restantes_prevues}
                    </td>
                    <td className="text-right font-mono text-[12px] font-semibold text-ink-900">
                      {agent.minutes_projetees_fin_journee}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {result.type === 'agent_3_jours' && (
        <div className="space-y-4 p-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <ReportingValue label="Employé" value={result.data.nom} />
            <ReportingValue label="Poste" value={result.data.poste || '—'} />
            <ReportingValue label="Référence" value={result.data.reference} />
            <ReportingValue
              label="Jours trouvés"
              value={String(result.data.nb_jours_trouves)}
            />
            <ReportingValue
              label="Heures travaillées"
              value={String(result.data.total_heures_travaillees)}
            />
            <ReportingValue
              label="Heures supplémentaires"
              value={String(result.data.total_heures_sup)}
            />
            <ReportingValue
              label="Moyenne / jour"
              value={String(result.data.moyenne_heures_par_jour)}
            />
          </div>

          <div className="overflow-x-auto">
            <table className="table-base w-full">
              <thead>
                <tr className="text-[10px] uppercase tracking-wide text-ink-500">
                  <th className="text-left">Date</th>
                  <th className="text-left">Statut</th>
                  <th className="text-center">Arrivée</th>
                  <th className="text-center">Départ</th>
                  <th className="text-right">Heures travaillées</th>
                  <th className="text-right">Heures sup.</th>
                  <th className="text-right">Retard</th>
                </tr>
              </thead>
              <tbody>
                {result.data.jours.map((jour) => (
                  <tr key={jour.date}>
                    <td className="font-mono text-[12px]">{jour.date}</td>
                    <td>
                      <StatusBadge s={jour.statut} actif />
                    </td>
                    <td className="text-center font-mono text-[12px]">
                      {jour.heure_arrivee ?? '—'}
                    </td>
                    <td className="text-center font-mono text-[12px]">
                      {jour.heure_depart ?? '—'}
                    </td>
                    <td className="text-right font-mono text-[12px]">
                      {jour.heures_travaillees}
                    </td>
                    <td className="text-right font-mono text-[12px]">
                      {jour.heures_sup}
                    </td>
                    <td className="text-right font-mono text-[12px]">
                      {jour.retard_min}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {result.type === 'semaine' && (
        <div className="space-y-4 p-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <ReportingValue label="Du" value={result.data.semaine_du ?? '—'} />
            <ReportingValue label="Au" value={result.data.semaine_au ?? '—'} />
            <ReportingValue label="Employés" value={String(result.data.total_agents)} />
            <ReportingValue
              label="Minutes travaillées"
              value={String(result.data.total_minutes_travaillees)}
            />
            <ReportingValue
              label="Heures supplémentaires"
              value={String(result.data.total_heures_sup)}
            />
            <ReportingValue
              label="Retards"
              value={String(result.data.total_retard_min)}
            />
            <ReportingValue
              label="Absences"
              value={String(result.data.total_absences)}
            />
          </div>

          <div className="overflow-x-auto">
            <table className="table-base w-full">
              <thead>
                <tr className="text-[10px] uppercase tracking-wide text-ink-500">
                  <th className="text-left">Employé</th>
                  <th className="text-right">Minutes travaillées</th>
                  <th className="text-right">Heures sup.</th>
                  <th className="text-right">Retard</th>
                  <th className="text-right">Absences</th>
                </tr>
              </thead>
              <tbody>
                {(result.data.agents ?? []).map((agent) => (
                  <tr key={agent.employe_id}>
                    <td>
                      <div className="font-semibold text-ink-900">{agent.nom}</div>
                      <div className="text-[11px] text-ink-500">{agent.poste || '—'}</div>
                    </td>
                    <td className="text-right font-mono text-[12px]">
                      {agent.minutes_travaillees}
                    </td>
                    <td className="text-right font-mono text-[12px]">
                      {agent.heures_sup}
                    </td>
                    <td className="text-right font-mono text-[12px]">
                      {agent.retard_min}
                    </td>
                    <td className="text-right font-mono text-[12px]">
                      {agent.absences}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {result.type === 'analyse_ensemble' && (
        <div className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ReportingValue
              label="Agents à risque"
              value={String(result.data.total_agents_a_risque)}
            />
          </div>

          <div className="panel overflow-hidden rounded-xl">
            <div className="border-b border-ink-200 bg-ink-50 px-4 py-3 text-sm font-semibold text-ink-900">
              Employés détectés par l’analyse IA
            </div>

            <div className="overflow-x-auto">
              <table className="table-base w-full">
                <thead>
                  <tr className="text-[10px] uppercase tracking-wide text-ink-500">
                    <th className="text-left">Employé</th>
                    <th className="text-right">Score de risque</th>
                    <th className="text-right">Signaux</th>
                    <th className="text-left">Diagnostic</th>
                  </tr>
                </thead>

                <tbody>
                  {(result.data.agents ?? []).map((agent) => (
                    <tr key={agent.employe_id}>
                      <td className="font-semibold text-ink-900">{agent.nom}</td>

                      <td className="text-right font-mono text-[12px]">
                        {agent.score_risque}
                      </td>

                      <td className="text-right font-mono text-[12px]">
                        {agent.nb_signaux}
                      </td>

                      <td className="max-w-md text-[12px] text-ink-700">
                        {agent.diagnostic}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {result.type === 'analyse_agent' && (
        <div className="space-y-4 p-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <ReportingValue label="Employé" value={result.data.employe_id} />

            <ReportingValue
              label="Période du"
              value={result.data.periode_analyse_debut}
            />

            <ReportingValue
              label="Période au"
              value={result.data.periode_analyse_fin}
            />

            <ReportingValue
              label="Score de risque"
              value={String(result.data.score_risque)}
            />
          </div>

          <div className="rounded-xl border border-ink-200 bg-ink-50 px-4 py-4">
            <div className="label-micro mb-2">Diagnostic</div>
            <p className="whitespace-pre-wrap text-sm leading-6 text-ink-800">
              {result.data.diagnostic}
            </p>
          </div>

          <div className="panel overflow-hidden rounded-xl">
            <div className="border-b border-ink-200 bg-ink-50 px-4 py-3 text-sm font-semibold text-ink-900">
              Signaux détectés
            </div>

            <div className="overflow-x-auto">
              <table className="table-base w-full">
                <thead>
                  <tr className="text-[10px] uppercase tracking-wide text-ink-500">
                    <th className="text-left">Code</th>
                    <th className="text-left">Gravité</th>
                    <th className="text-left">Détail</th>
                  </tr>
                </thead>

                <tbody>
                  {(result.data.signaux_detectes ?? []).map((signal, index) => (
                    <tr key={`${signal.code}-${index}`}>
                      <td className="font-mono text-[12px] text-ink-800">
                        {signal.code}
                      </td>

                      <td className="text-[12px] font-semibold text-ink-700">
                        {signal.gravite}
                      </td>

                      <td className="text-[12px] text-ink-700">
                        {signal.detail}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="panel overflow-hidden rounded-xl">
            <div className="border-b border-ink-200 bg-ink-50 px-4 py-3 text-sm font-semibold text-ink-900">
              Actions recommandées
            </div>

            <div className="overflow-x-auto">
              <table className="table-base w-full">
                <thead>
                  <tr className="text-[10px] uppercase tracking-wide text-ink-500">
                    <th className="text-left">Action</th>
                    <th className="text-left">Titre</th>
                    <th className="text-right">Délai</th>
                    <th className="text-left">Condition</th>
                    <th className="text-left">Justification</th>
                  </tr>
                </thead>

                <tbody>
                  {(result.data.actions_recommandees ?? []).map((action, index) => (
                    <tr key={`${action.type_action}-${index}`}>
                      <td className="font-mono text-[12px] text-ink-800">
                        {action.type_action}
                      </td>

                      <td className="text-[12px] font-semibold text-ink-800">
                        {action.titre}
                      </td>

                      <td className="text-right font-mono text-[12px]">
                        {action.delai_jours}
                      </td>

                      <td className="font-mono text-[11px] text-ink-700">
                        {action.condition_declenchement}
                      </td>

                      <td className="max-w-md text-[12px] text-ink-700">
                        {action.justification}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {result.type === 'plan_genere' && (
        <PlanActionDetailPanel
          initialPlan={result.data}
        />
      )}

      {result.type === 'plans' && (
        <PlansActionPanel
          plans={result.data}
        />
      )}
      </div>
    </section>
  </div>
  )
}

function ReportingValue({
  label,
  value,
}: {
  label: string
  value: string
}) {
  return (
    <div className="rounded-xl border border-ink-200 bg-white px-3 py-2.5 shadow-flat">
      <div className="label-micro">{label}</div>
      <div className="mt-1 truncate font-mono text-sm font-bold text-ink-900">
        {value}
      </div>
    </div>
  )
}

function ReportingAgentsTable({
  agents,
}: {
  agents: RapportAgentJour[]
}) {
  return (
    <div className="overflow-x-auto">
      <table className="table-base w-full">
        <thead>
          <tr className="text-[10px] uppercase tracking-wide text-ink-500">
            <th className="text-left">Employé</th>
            <th className="text-left">Statut</th>
            <th className="text-center">Planning</th>
            <th className="text-center">Arrivée</th>
            <th className="text-center">Départ</th>
            <th className="text-right">Minutes travaillées</th>
            <th className="text-right">Retard</th>
            <th className="text-left">Performance</th>
          </tr>
        </thead>

        <tbody>
          {agents.map((agent) => (
            <tr key={agent.employe_id}>
              <td>
                <div className="font-semibold text-ink-900">{agent.nom}</div>
                <div className="text-[11px] text-ink-500">{agent.poste || '—'}</div>
              </td>

              <td>
                <StatusBadge s={agent.statut} actif />
              </td>

              <td className="text-center font-mono text-[12px]">
                {agent.planning.debut} → {agent.planning.fin}
              </td>

              <td className="text-center font-mono text-[12px]">
                {agent.heure_arrivee ?? '—'}
              </td>

              <td className="text-center font-mono text-[12px]">
                {agent.heure_depart ?? '—'}
              </td>

              <td className="text-right font-mono text-[12px]">
                {agent.minutes_travaillees}
              </td>

              <td className="text-right font-mono text-[12px]">
                {agent.retard_min}
              </td>

              <td className="text-[12px] font-semibold text-ink-700">
                {agent.performance}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}


function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function asArrayOfRecords(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) return []

  return value.filter(
    (item): item is Record<string, unknown> =>
      !!item && typeof item === 'object' && !Array.isArray(item),
  )
}

function PlansActionPanel({
  plans,
}: {
  plans: PlanActionResult[]
}) {
  const [selectedPlan, setSelectedPlan] = useState<PlanActionResult | null>(null)
  const [loadingPlanId, setLoadingPlanId] = useState<string | null>(null)

  const openPlan = async (plan: PlanActionResult) => {
    const planId = asString(plan.id)

    if (!planId) {
      toast.error('Aucun identifiant de plan retourné. Ressayez si cela persiste, contactez votre le support')
      return
    }

    setLoadingPlanId(planId)

    try {
      const detail: PlanActionResult = await getPlanDetail(planId)
      setSelectedPlan(detail)
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur de chargement du plan')
    } finally {
      setLoadingPlanId(null)
    }
  }

  if (selectedPlan) {
    return (
      <PlanActionDetailPanel
        initialPlan={selectedPlan}
        onBack={() => setSelectedPlan(null)}
      />
    )
  }

  return (
    <div className="space-y-4 p-5">
      {plans.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="Aucun plan d’action"
          text="Aucun plan pour ce périmète retourne aucun plan .Ressayez si cela persiste Contactez votre le support."
        />
      ) : (
        <div className="panel overflow-hidden rounded-xl">
          <div className="border-b border-ink-200 bg-ink-50 px-4 py-3 text-sm font-semibold text-ink-900">
            Plans retournés
          </div>

          <div className="divide-y divide-ink-100">
            {plans.map((plan, index) => {
              const planId = asString(plan.id)
              const statut = asString(plan.statut)
              const diagnostic = asString(plan.diagnostic)
              const scoreRisque = plan.score_risque

              return (
                <button
                  key={planId || index}
                  type="button"
                  onClick={() => openPlan(plan)}
                  disabled={loadingPlanId === planId}
                  className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left transition-colors hover:bg-ink-50 disabled:opacity-60"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-ink-900">
                      Plan {planId || 'sans identifiant'}
                    </div>

                    {diagnostic && (
                      <div className="mt-1 line-clamp-2 text-[12px] text-ink-600">
                        {diagnostic}
                      </div>
                    )}
                  </div>

                  <div className="shrink-0 text-right">
                    {statut && (
                      <div className="font-mono text-[11px] font-semibold text-ink-700">
                        {statut}
                      </div>
                    )}

                    {typeof scoreRisque === 'number' && (
                      <div className="mt-1 font-mono text-[11px] text-ink-500">
                        risque {scoreRisque}
                      </div>
                    )}

                    {loadingPlanId === planId && (
                      <Loader2 className="ml-auto mt-1 h-3.5 w-3.5 animate-spin text-accent-700" />
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

function PlanActionDetailPanel({
  initialPlan,
  onBack,
}: {
  initialPlan: PlanActionResult
  onBack?: () => void
}) {
  const [plan, setPlan] = useState<PlanActionResult>(initialPlan)
  const [loadingAction, setLoadingAction] = useState<string | null>(null)
  const [noteRefus, setNoteRefus] = useState('')
  const [noteRh, setNoteRh] = useState('')
  const [decision, setDecision] = useState('satisfaisante')
  const [updatesByEtape, setUpdatesByEtape] = useState<Record<string, string>>({})

  const planId = asString(plan.id)
  const etapes = asArrayOfRecords(plan.etapes)

  const reloadPlan = async () => {
    if (!planId) return

    const detail: PlanActionResult = await getPlanDetail(planId)
    setPlan(detail)
  }

  const executePlanAction = async (
    actionKey: string,
    request: () => Promise<unknown>,
    reload = true,
  ) => {
    setLoadingAction(actionKey)

    try {
      const result = await request()

      if (
        result &&
        typeof result === 'object' &&
        !Array.isArray(result) &&
        'etapes' in result
      ) {
        setPlan(result as PlanActionResult)
      } else if (reload) {
        await reloadPlan()
      }

      toast.success('Action réalisée.')
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur lors de l’action')
    } finally {
      setLoadingAction(null)
    }
  }

  const applyEtapeUpdates = async (etapeId: string) => {
    const raw = updatesByEtape[etapeId] || '{}'

    let updates: Record<string, unknown>

    try {
      const parsed: unknown = JSON.parse(raw)

      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        toast.error('Les modifications doivent être un objet JSON.')
        return
      }

      updates = parsed as Record<string, unknown>
    } catch {
      toast.error('JSON de modification invalide.')
      return
    }

    await executePlanAction(
      `modifier-${etapeId}`,
      () => modifierEtape(etapeId, updates),
    )
  }

  return (
    <div className="space-y-4 p-5">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="text-[12px] font-semibold text-accent-700 hover:text-accent-800"
        >
          ← Retour aux plans
        </button>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <ReportingValue label="Plan" value={planId || '—'} />

        <ReportingValue
          label="Statut"
          value={asString(plan.statut) || '—'}
        />

        <ReportingValue
          label="Score de risque"
          value={
            typeof plan.score_risque === 'number'
              ? String(plan.score_risque)
              : '—'
          }
        />

        <ReportingValue
          label="Déclencheur"
          value={asString(plan.declencheur) || '—'}
        />
      </div>

      {asString(plan.diagnostic) && (
        <div className="rounded-xl border border-ink-200 bg-ink-50 px-4 py-4">
          <div className="label-micro mb-2">Diagnostic</div>
          <p className="whitespace-pre-wrap text-sm leading-6 text-ink-800">
            {asString(plan.diagnostic)}
          </p>
        </div>
      )}

      {planId && (
        <div className="panel space-y-3 rounded-xl p-4">
          <div className="text-sm font-semibold text-ink-900">
            Décision sur le plan
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() =>
                executePlanAction(
                  'accepter-plan',
                  () => accepterPlan(planId),
                  false,
                )
              }
              disabled={loadingAction !== null}
            >
              {loadingAction === 'accepter-plan' && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              Accepter
            </Button>

            <Button
              onClick={() =>
                executePlanAction(
                  'refuser-plan',
                  () => refuserPlan(planId, noteRefus),
                )
              }
              disabled={loadingAction !== null}
              className="btn-outline"
            >
              {loadingAction === 'refuser-plan' && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              Refuser
            </Button>
          </div>

          <Input
            value={noteRefus}
            onChange={(event) => setNoteRefus(event.target.value)}
            placeholder="Note de refus"
          />
        </div>
      )}

      <div className="panel overflow-hidden rounded-xl">
        <div className="border-b border-ink-200 bg-ink-50 px-4 py-3 text-sm font-semibold text-ink-900">
          Étapes du plan
        </div>

        {etapes.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-ink-500">
            Aucune étape retournée.
          </div>
        ) : (
          <div className="divide-y divide-ink-100">
            {etapes.map((etape, index) => {
              const etapeId = asString(etape.id)
              const statut = asString(etape.statut)
              const titre = asString(etape.titre)
              const description = asString(etape.description)
              const typeAction = asString(etape.type_action)
              const refType = asString(etape.ref_type)

              return (
                <div
                  key={etapeId || index}
                  className="space-y-3 px-4 py-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-ink-900">
                        {titre || `Étape ${index + 1}`}
                      </div>

                      <div className="mt-1 font-mono text-[11px] text-ink-500">
                        {typeAction || '—'} · {statut || '—'}
                      </div>

                      {description && (
                        <p className="mt-2 whitespace-pre-wrap text-[12px] leading-5 text-ink-700">
                          {description}
                        </p>
                      )}
                    </div>

                    {etapeId && (
                      <Button
                        onClick={() =>
                          executePlanAction(
                            `executer-${etapeId}`,
                            () => executerEtape(etapeId),
                          )
                        }
                        disabled={loadingAction !== null}
                        className="btn-outline"
                      >
                        {loadingAction === `executer-${etapeId}` && (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        )}
                        Exécuter
                      </Button>
                    )}
                  </div>

                  {etapeId && (
                    <div className="space-y-2 rounded-lg border border-ink-200 bg-ink-50 p-3">
                      <div className="label-micro">
                        Modifier l’étape —
                      </div>

                      <textarea
                        value={updatesByEtape[etapeId] ?? '{}'}
                        onChange={(event) =>
                          setUpdatesByEtape((current) => ({
                            ...current,
                            [etapeId]: event.target.value,
                          }))
                        }
                        className="min-h-20 w-full rounded-lg border border-ink-200 bg-white px-3 py-2 font-mono text-[11px] text-ink-800 outline-none focus:border-accent-500"
                        aria-label={`Modifications JSON pour l’étape ${index + 1}`}
                      />

                      <Button
                        onClick={() => applyEtapeUpdates(etapeId)}
                        disabled={loadingAction !== null}
                        className="btn-outline"
                      >
                        {loadingAction === `modifier-${etapeId}` && (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        )}
                        Enregistrer la modification
                      </Button>
                    </div>
                  )}

                  {etapeId &&
                    statut === 'attente_reponse' &&
                    refType === 'demande_rh' && (
                      <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3">
                        <div className="label-micro">
                          Évaluer la réponse de l’employé
                        </div>

                        <select
                          value={decision}
                          onChange={(event) => setDecision(event.target.value)}
                          className="h-9 rounded-lg border border-ink-200 bg-white px-3 text-[12px] font-semibold text-ink-800 outline-none focus:border-accent-500"
                        >
                          <option value="satisfaisante">satisfaisante</option>
                          <option value="insatisfaisante">
                            insatisfaisante
                          </option>
                        </select>

                        <Input
                          value={noteRh}
                          onChange={(event) => setNoteRh(event.target.value)}
                          placeholder="Note RH"
                        />

                        <Button
                          onClick={() =>
                            executePlanAction(
                              `reponse-${etapeId}`,
                              () =>
                                traiterReponseEtape(
                                  etapeId,
                                  decision,
                                  noteRh,
                                ),
                            )
                          }
                          disabled={loadingAction !== null}
                          className="btn-outline"
                        >
                          {loadingAction === `reponse-${etapeId}` && (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          )}
                          Enregistrer la décision
                        </Button>
                      </div>
                    )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
/* ─── Carte « temps réel » : getEmployeeWorkTimeNow ─── */
function WorkTimeNowCard({
  empId,
  jour,
}: {
  empId: string
  jour: SuiviJourEmploye
}) {
  const [loading, setLoading] = useState(true)
  const [w, setW] = useState<EmployeeWorkTimeNow | null>(null)
  const load = useCallback(async () => {
    setLoading(true)
    try {
      const r = await getEmployeeWorkTimeNow(empId)
      setW(r)
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur temps de travail')
      setW(null)
    } finally {
      setLoading(false)
    }
  }, [empId])
  useEffect(() => {
    load()
  }, [load])
  const theo = w?.theorique_minutes ?? 0
  const worked = w?.minutes_travaillees ?? 0
  const supMin = w && worked > theo ? worked - theo : 0
  const depasse = supMin > 0
  const basePct =
    theo > 0 ? Math.min(100, Math.round((worked / theo) * 100)) : 0
  const supPct = theo > 0 ? Math.min(60, Math.round((supMin / theo) * 100)) : 0
  return (
    <div
      className="panel relative animate-slide-up overflow-hidden rounded-2xl"
      style={{
        background: 'linear-gradient(180deg, #FFFDF2 0%, #FFFFFF 80%)',
      }}
    >
      <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />
      <div className="relative p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="label-micro flex items-center gap-1.5">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent-500 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-accent-600" />
            </span>
            Temps de travail · en direct
          </div>
          <button
            onClick={load}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-ink-200 text-ink-500 shadow-flat transition-colors hover:bg-white hover:text-ink-900"
            aria-label="Rafraîchir"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
            />
          </button>
        </div>

        <div className="mb-1 font-display text-xl leading-tight text-ink-900">
          {jour.prenom}{' '}
          <em className="not-italic text-gradient-y">{jour.nom}</em>
        </div>
        <div className="mb-4 text-[12px] text-ink-600">{jour.poste || '—'}</div>

        {loading ? (
          <div className="flex justify-center py-10">
            <Spinner />
          </div>
        ) : !w ? (
          <div className="rounded-md border border-ink-200 bg-white px-3 py-4 text-center text-xs text-ink-500">
            Indisponible.
          </div>
        ) : (
          <>
            <div className="mb-4">
              <StatusBadge s={w.status} actif />
            </div>

            <div className="mb-2">
              <div className="mb-1.5 flex items-center justify-between text-[12px]">
                <span className="text-ink-600">Travaillé</span>
                <span className="font-mono font-semibold text-ink-900">
                  {fmtMinutes(worked)} / {fmtMinutes(theo)}
                </span>
              </div>
              <div className="relative h-3 overflow-hidden rounded-full border border-ink-200 bg-ink-100">
                <div
                  className="absolute inset-y-0 left-0 rounded-full transition-all"
                  style={{
                    width: `${basePct}%`,
                    background: depasse
                      ? 'linear-gradient(90deg, #F5C518 0%, #B88800 100%)'
                      : 'linear-gradient(90deg, #FFE26B 0%, #F5C518 100%)',
                  }}
                />
                {depasse && (
                  <div
                    className="absolute inset-y-0 transition-all"
                    style={{
                      left: '100%',
                      transform: 'translateX(-100%)',
                      width: `${supPct}%`,
                      background:
                        'repeating-linear-gradient(45deg, #059669 0, #059669 5px, #34D399 5px, #34D399 10px)',
                    }}
                  />
                )}
              </div>
            </div>

            <div
              className="mb-4 flex items-center gap-2 rounded-xl border px-3 py-2.5 transition-colors"
              style={{
                background: depasse ? '#ECFDF5' : '#FFFFFF',
                borderColor: depasse ? '#A7F3D0' : '#D9D6C6',
              }}
            >
              <Hourglass
                className={`h-3.5 w-3.5 ${depasse ? 'text-emerald-600' : 'text-ink-400'}`}
                strokeWidth={2.4}
              />
              <span
                className="label-micro flex-1"
                style={{
                  color: depasse ? '#065F46' : undefined,
                }}
              >
                Heures supplémentaires
              </span>
              <span
                className={`font-mono text-sm font-bold ${depasse ? 'text-emerald-700' : 'text-ink-400'}`}
              >
                {w.heures_sup_provisoires > 0
                  ? `+${w.heures_sup_provisoires} h`
                  : '0 h'}
              </span>
            </div>

            <div className="mb-4 grid grid-cols-2 gap-2">
              <MiniStat
                icon={LogIn}
                label="Arrivée"
                value={w.pointage?.heure_arrivee ?? '—'}
              />
              <MiniStat
                icon={LogOut}
                label="Départ"
                value={w.pointage?.heure_depart ?? '—'}
              />
              <MiniStat
                icon={Hourglass}
                label="Restant"
                value={fmtMinutes(w.minutes_theoriques_restantes)}
              />
              <MiniStat
                icon={Clock}
                label="Retard"
                value={
                  w.pointage?.retard_arrivee_min
                    ? `−${w.pointage.retard_arrivee_min} min`
                    : '0 min'
                }
                danger={!!w.pointage?.retard_arrivee_min}
              />
            </div>

            <div className="rounded-lg border border-ink-200/70 bg-ink-50/50 px-3 py-2 text-[11px] text-ink-500">
              Planning :{' '}
              <span className="font-mono text-ink-700">
                {w.planning.debut} → {w.planning.fin}
              </span>{' '}
              · pause {w.planning.pause} · source {w.planning.source}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
/* ─── Récap d'un jour passé ─── */
function JourRecapCard({ jour }: { jour: SuiviJourEmploye }) {
  const worked = workedMinutesFromTimes(jour.heure_arrivee, jour.heure_depart)
  const absent = jour.statut === 'absent'
  return (
    <div className="panel animate-slide-up rounded-2xl p-5">
      <div className="label-micro mb-3 flex items-center gap-1.5">
        <CalendarDays className="h-3 w-3 text-accent-600" /> Récapitulatif du
        jour
      </div>
      <div className="mb-1 font-display text-xl leading-tight text-ink-900">
        {jour.prenom} <em className="not-italic text-gradient-y">{jour.nom}</em>
      </div>
      <div className="mb-4 text-[12px] text-ink-600">{jour.poste || '—'}</div>
      <div className="mb-4">
        <StatusBadge s={jour.statut} actif />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <MiniStat
          icon={Hourglass}
          label="Travaillé"
          value={absent ? '—' : fmtMinutes(worked)}
        />
        <MiniStat
          icon={Clock}
          label="Prévu"
          value={
            jour.prevu_debut && jour.prevu_debut !== 'OFF'
              ? `${jour.prevu_debut}→${jour.prevu_fin}`
              : 'OFF'
          }
        />
        <MiniStat
          icon={LogIn}
          label="Arrivée"
          value={jour.heure_arrivee ?? '—'}
        />
        <MiniStat
          icon={LogOut}
          label="Départ"
          value={jour.heure_depart ?? '—'}
        />
        {absent ? (
          <MiniStat
            icon={UserX}
            label="Absence"
            value="Aucun pointage"
            danger
          />
        ) : (
          <MiniStat
            icon={Clock}
            label="Retard"
            value={jour.retard_min ? `−${jour.retard_min} min` : '0 min'}
            danger={!!jour.retard_min}
          />
        )}
      </div>
    </div>
  )
}
/* ─── VUE SEMAINE ─── */
function SuiviSemaineView({ todayIso }: { todayIso: string }) {
  const [employes, setEmployes] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [empId, setEmpId] = useState('')
  const [dateRef, setDateRef] = useState<string>(todayIso)
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<SuiviSemaineResult | null>(null)
  useEffect(() => {
    ;(async () => {
      try {
        const e = await getEmployes(true)
        setEmployes(Array.isArray(e) ? e : [])
      } catch (e: any) {
        toast.error(e?.message ?? 'Erreur chargement employés')
      }
    })()
  }, [])
  const filtered = useMemo(() => {
    const s = search.toLowerCase().trim()
    if (!s) return employes
    return employes.filter((e: any) =>
      `${e.nom ?? ''} ${e.prenom ?? ''} ${e.matricule ?? ''}`
        .toLowerCase()
        .includes(s),
    )
  }, [employes, search])
  const load = useCallback(async () => {
    if (!empId) return
    setLoading(true)
    try {
      const r = await suiviSemaineEmploye(empId, dateRef)
      setData(r)
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur de chargement')
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [empId, dateRef])
  useEffect(() => {
    load()
  }, [load])
  // Temps de travail cumulé de la semaine (champ réel heures_travaillees)
  const cumulSemaineMin = useMemo(() => {
    if (!data) return 0
    return (data.details || []).reduce(
      (s, d) =>
        s +
        (typeof d.heures_travaillees === 'number'
          ? d.heures_travaillees * 60
          : 0),
      0,
    )
  }, [data])
  // Heures supplémentaires cumulées de la semaine (champ réel heures_sup)
  const cumulSupSemaineH = useMemo(() => {
    if (!data) return 0
    return (data.details || []).reduce(
      (s, d) => s + (typeof d.heures_sup === 'number' ? d.heures_sup : 0),
      0,
    )
  }, [data])
  const totalRetardSemaine = useMemo(() => {
    if (!data) return 0
    return (data.details || []).reduce((s, d) => s + (d.retard_min || 0), 0)
  }, [data])
  // Jours en retard (présents mais retard_min > 0) — distinct des absences
  const joursEnRetard = useMemo(() => {
    if (!data) return 0
    return (data.details || []).filter(
      (d) => d.statut !== 'absent' && (d.retard_min || 0) > 0,
    ).length
  }, [data])
  const selectedEmp = useMemo(
    () => employes.find((e: any) => e.id === empId) || null,
    [employes, empId],
  )
  return (
    <div className="grid gap-6 lg:grid-cols-4">
      {/* Barre latérale RH pour la sélection de l'employé */}
      <aside className="flex animate-slide-up flex-col space-y-4 lg:col-span-1">
        <div className="panel flex max-h-[800px] flex-1 flex-col overflow-hidden rounded-2xl">
          <div className="border-b border-ink-200 bg-gradient-to-r from-ink-50 to-white p-4">
            <Field label="Semaine de référence" className="mb-4">
              <Input
                type="date"
                value={dateRef}
                max={todayIso}
                onChange={(e) => setDateRef(e.target.value)}
              />
            </Field>
            <Field label="Rechercher un employé">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Nom, matricule…"
                  className="pl-9"
                />
              </div>
            </Field>
          </div>

          <div className="flex items-center justify-between px-4 pt-3 pb-1">
            <span className="label-micro">Employés</span>
            <span className="rounded-full bg-ink-100 px-2 py-0.5 text-[10px] font-semibold text-ink-600">
              {filtered.length}
            </span>
          </div>

          <div className="flex-1 space-y-1 overflow-y-auto p-2">
            {filtered.length === 0 ? (
              <div className="py-8 text-center text-sm text-ink-500">
                Aucun employé trouvé
              </div>
            ) : (
              filtered.map((e: any) => {
                const active = empId === e.id
                return (
                  <button
                    key={e.id}
                    onClick={() => setEmpId(e.id)}
                    className="flex w-full items-center gap-3 rounded-lg border p-2.5 text-left transition-all hover:border-ink-200"
                    style={{
                      borderColor: active ? '#F5C518' : 'transparent',
                      background: active
                        ? 'linear-gradient(180deg, #FFFDF2 0%, #FFF8D6 100%)'
                        : 'transparent',
                    }}
                  >
                    <Avatar emp={e} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-ink-900">
                        {e.nom} {e.prenom}
                      </div>
                      <div className="font-mono text-[10px] text-ink-500">
                        {e.matricule || '—'}
                      </div>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>
      </aside>

      <section className="animate-slide-up lg:col-span-3">
        {!empId ? (
          <WeeklyGlobalChart dateRef={dateRef} />
        ) : loading ? (
          <LoadingBlock label="Chargement de la semaine…" />
        ) : !data ? (
          <EmptyState
            icon={Activity}
            title="Aucune donnée"
            text="Aucun suivi pour cette semaine."
          />
        ) : (
          <div className="space-y-6">
            {/* En-tête employé + période */}
            {selectedEmp && (
              <div className="panel flex items-center justify-between rounded-2xl px-5 py-4">
                <div className="flex items-center gap-3">
                  <Avatar emp={selectedEmp} />
                  <div>
                    <div className="font-display text-lg leading-tight text-ink-900">
                      {selectedEmp.nom} {selectedEmp.prenom}
                    </div>
                    <div className="font-mono text-[11px] text-ink-500">
                      {selectedEmp.matricule || '—'}
                    </div>
                  </div>
                </div>
                <div className="hidden text-right sm:block">
                  <div className="label-micro">Semaine</div>
                  <div className="font-mono text-[12px] font-semibold text-ink-800">
                    {data.semaine_du} → {data.semaine_au}
                  </div>
                </div>
              </div>
            )}

            {/* Cartes KPI semaine — travail · h.sup · retards · absences (4 notions) */}
            <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              <KpiCard
                label="Temps de travail cumulé"
                value={fmtMinutes(cumulSemaineMin)}
                sub="sur la semaine"
                spark={(data.details || []).map((d) =>
                  typeof d.heures_travaillees === 'number'
                    ? d.heures_travaillees
                    : 0,
                )}
                tone="accent"
                icon={Hourglass}
              />
              <KpiCard
                label="Heures supplémentaires"
                value={fmtHeures(cumulSupSemaineH)}
                sub="cumul de la semaine"
                spark={(data.details || []).map((d) =>
                  typeof d.heures_sup === 'number' ? d.heures_sup : 0,
                )}
                tone="emerald"
                icon={TrendingUp}
              />
              <KpiCard
                label="Retards cumulés"
                value={fmtMinutes(totalRetardSemaine)}
                sub={`${joursEnRetard} jour(s) en retard`}
                spark={(data.details || []).map((d) => d.retard_min || 0)}
                tone="amber"
                icon={Clock}
              />
              <KpiCard
                label="Absences"
                value={String(data.jours_absents)}
                sub={`${data.jours_presents} jour(s) présent(s)`}
                spark={(data.details || []).map((d) =>
                  d.statut === 'absent' ? 1 : 0,
                )}
                tone="rose"
                icon={UserX}
              />
            </section>

            {/* Graphe unique : tout le suivi de la semaine de l'employé */}
            <WeeklyDynamicChart
              title={`Suivi complet · semaine du ${data.semaine_du} au ${data.semaine_au}`}
              data={data.details || []}
            />

            <div className="panel overflow-hidden rounded-2xl">
              <div className="border-b border-ink-200 bg-gradient-to-r from-ink-50 to-white px-5 py-4 font-semibold text-ink-900">
                Détail quotidien
              </div>
              <div className="overflow-x-auto">
                <table className="table-base w-full">
                  <thead>
                    <tr className="text-[10px] uppercase tracking-wide text-ink-500">
                      <th className="text-left">Jour</th>
                      <th className="text-left">Statut</th>
                      <th className="text-center">Arrivée</th>
                      <th className="text-center">Départ</th>
                      <th className="text-right">Travaillé</th>
                      <th className="text-right">H. sup</th>
                      <th className="text-right">Retard / Absence</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data.details || []).length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="py-10 text-center text-ink-500"
                        >
                          Aucun détail pour cette semaine
                        </td>
                      </tr>
                    ) : (
                      (data.details || []).map((d) => {
                        const absent = d.statut === 'absent'
                        return (
                          <tr
                            key={d.date}
                            className="transition-colors hover:bg-ink-50/60"
                          >
                            <td className="font-medium capitalize">
                              {d.jour}{' '}
                              <span className="ml-1 font-mono text-[10px] text-ink-500">
                                {d.date}
                              </span>
                            </td>
                            <td>
                              <StatusBadge s={d.statut} actif />
                            </td>
                            <td className="text-center font-mono text-[12px]">
                              {d.heure_arrivee ?? '—'}
                            </td>
                            <td className="text-center font-mono text-[12px]">
                              {d.heure_depart ?? '—'}
                            </td>
                            <td className="text-right font-mono text-[12px] font-semibold text-ink-900">
                              {typeof d.heures_travaillees === 'number'
                                ? `${d.heures_travaillees} h`
                                : '—'}
                            </td>
                            <td className="text-right font-mono text-[12px]">
                              {typeof d.heures_sup === 'number' &&
                              d.heures_sup > 0 ? (
                                <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                                  +{d.heures_sup} h
                                </span>
                              ) : (
                                <span className="text-ink-300">—</span>
                              )}
                            </td>
                            <td className="text-right">
                              {absent ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                                  <UserX className="h-3 w-3" /> absent
                                </span>
                              ) : d.retard_min && d.retard_min > 0 ? (
                                <span className="tag-danger">
                                  −{d.retard_min} min
                                </span>
                              ) : (
                                <span className="text-[12px] text-ink-400">
                                  à l'heure
                                </span>
                              )}
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
/* ════════════════════════════════════════════════════════════════════════
   Composants visuels (SVG pur, ton style — aucune dépendance externe)
   ════════════════════════════════════════════════════════════════════════ */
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
    text: 'text-accent-700',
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
/* Sparkline lissée (toujours affichée) */
function buildSparkPath(values: number[], w: number, h: number, pad = 2) {
  const v = values.length ? values : [0, 0]
  let max = Math.max(...v)
  if (max <= 0) max = 1 // Évite la division par zéro, dessine une ligne plate en bas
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
    <div className="panel group relative overflow-hidden rounded-2xl transition-shadow hover:shadow-raise">
      <div className="flex items-start justify-between p-4 pb-2">
        <div className="min-w-0">
          <div className="label-micro mb-1 truncate">{label}</div>
          <div className="font-display text-2xl leading-none text-ink-900">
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
/* Grand graphe en aire (toujours affiché si points.length > 0) */
function AreaCard({
  title,
  points,
  onSelect,
  unit = 'min',
}: {
  title: string
  points: {
    id: string
    label: string
    value: number
    active?: boolean
  }[]
  onSelect?: (id: string) => void
  unit?: string
}) {
  const [hover, setHover] = useState<number | null>(null)
  const W = 720
  const H = 260
  const padL = 36
  const padB = 28
  const padT = 12
  let max = Math.max(...points.map((p) => p.value))
  if (max <= 0) max = 1 // Ligne plate si tout est à 0
  const n = points.length
  const innerW = W - padL - 12
  const innerH = H - padT - padB
  const stepX = n > 1 ? innerW / (n - 1) : 0
  const pt = (i: number) => {
    const x = padL + (n > 1 ? i * stepX : innerW / 2)
    const y = padT + innerH - (points[i].value / max) * innerH
    return [x, y] as const
  }
  let line = ''
  for (let i = 0; i < n; i++) {
    const [x, y] = pt(i)
    if (i === 0) line += `M ${x} ${y}`
    else {
      const [px, py] = pt(i - 1)
      const cx = (px + x) / 2
      line += ` C ${cx} ${py} ${cx} ${y} ${x} ${y}`
    }
  }
  const area =
    n > 0
      ? `${line} L ${pt(n - 1)[0]} ${padT + innerH} L ${pt(0)[0]} ${padT + innerH} Z`
      : ''
  const gridY = [0, 0.25, 0.5, 0.75, 1]
  return (
    <div className="panel rounded-2xl p-5">
      <div className="mb-4 flex items-center justify-between">
        <div className="label-micro flex items-center gap-1.5">
          <TrendingUp className="h-3 w-3 text-accent-600" /> {title}
        </div>
        <div className="flex items-center gap-3 text-[10px] text-ink-500">
          <span className="inline-flex items-center gap-1">
            <span
              className="h-2.5 w-3 rounded-sm"
              style={{
                background: '#F5C518',
              }}
            />{' '}
            {unit}
          </span>
        </div>
      </div>

      {n === 0 ? (
        <div className="py-12 text-center text-xs text-ink-500">
          Aucune donnée sur cette période.
        </div>
      ) : (
        <div className="relative">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full"
            style={{
              height: 260,
            }}
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(245,197,24,0.30)" />
                <stop offset="100%" stopColor="rgba(245,197,24,0)" />
              </linearGradient>
            </defs>
            {gridY.map((g, i) => {
              const y = padT + innerH - g * innerH
              const val = Math.round(g * max)
              return (
                <g key={i}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={W - 12}
                    y2={y}
                    stroke="#EAE7D8"
                    strokeWidth={1}
                  />
                  <text
                    x={padL - 6}
                    y={y + 3}
                    textAnchor="end"
                    fontSize="9"
                    fill="#9A9684"
                    fontFamily="monospace"
                  >
                    {val}
                  </text>
                </g>
              )
            })}
            <path d={area} fill="url(#areaFill)" />
            <path
              d={line}
              fill="none"
              stroke="#F5C518"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {points.map((p, i) => {
              const [x, y] = pt(i)
              const isH = hover === i || p.active
              return (
                <g key={p.id}>
                  {n <= 24 && (
                    <text
                      x={x}
                      y={H - 8}
                      textAnchor="middle"
                      fontSize="9"
                      fill="#9A9684"
                      className="capitalize"
                    >
                      {n > 12
                        ? p.label.split(' ')[0].slice(0, 6)
                        : p.label.split(' ')[0]}
                    </text>
                  )}
                  <circle
                    cx={x}
                    cy={y}
                    r={isH ? 5 : 3.5}
                    fill="#fff"
                    stroke="#F5C518"
                    strokeWidth={isH ? 3 : 2}
                    style={{
                      cursor: onSelect ? 'pointer' : 'default',
                      transition: 'r .12s',
                    }}
                    onMouseEnter={() => setHover(i)}
                    onMouseLeave={() => setHover(null)}
                    onClick={onSelect ? () => onSelect(p.id) : undefined}
                  />
                </g>
              )
            })}
          </svg>
          {hover !== null && points[hover] && (
            <div className="pointer-events-none absolute -top-1 left-1/2 -translate-x-1/2 rounded-md bg-ink-900 px-2.5 py-1 text-[11px] text-white shadow-raise">
              <span className="font-semibold capitalize">
                {points[hover].label}
              </span>
              <span className="ml-2 font-mono">
                {points[hover].value} {unit}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════════════
   TOP 3 — Podium de la semaine (style cartes sombres)
   Toutes les données proviennent strictement du backend :
     - getEmployes(true)          → liste des employés
     - suiviSemaineEmploye(id)    → suivi hebdo (heures, retards, absences)
   On classe par temps de travail cumulé sur la semaine.
   ════════════════════════════════════════════════════════════════════════ */

function fmtNum(n: number) {
  return new Intl.NumberFormat('fr-FR').format(Math.round(n))
}



type TopRow = {
  id: string
  prenom: string
  nom: string
  poste: string
  workMin: number // base du classement : temps de travail cumulé (minutes)
  joursPresents: number // jours pointés (statut !== 'absent')
  joursAHeure: number // jours présents sans retard (retard_min === 0)
  retardMin: number // retard cumulé (minutes)
  absents: number // jours planifiés sans pointage (statut === 'absent')
}

/* Accents par rang (réutilise la palette accent du site) */
const RANK = [
  { ring: '#F5C518', soft: '#FFFBEB', icon: Trophy, label: 'Or' },
  { ring: '#C7C2B0', soft: '#F6F5EF', icon: Medal, label: 'Argent' },
  { ring: '#D9A066', soft: '#FBF3EA', icon: Award, label: 'Bronze' },
]

function initials(prenom: string, nom: string) {
  return `${(prenom || '').charAt(0)}${(nom || '').charAt(0)}`.toUpperCase()
}

function TopStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-center">
      <div className="label-micro">{label}</div>
      <div className="mt-0.5 font-mono text-sm font-bold text-ink-900">
        {value}
      </div>
    </div>
  )
}

function TopCard({ row, rank }: { row: TopRow; rank: number }) {
  const r = RANK[rank]
  const Icon = r.icon
  return (
    <div
      className="panel relative overflow-hidden rounded-2xl p-4 transition-shadow hover:shadow-raise"
      style={{
        borderColor: rank === 0 ? r.ring : undefined,
        background:
          rank === 0
            ? 'linear-gradient(180deg, #FFFDF2 0%, #FFFFFF 80%)'
            : undefined,
      }}
    >
      {/* Halo de rang */}
      <div
        className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full blur-2xl"
        style={{ background: r.soft }}
      />

      <div className="relative flex items-center gap-3">
        {/* Avatar + médaille */}
        <div className="relative shrink-0">
          <span
            className="flex h-12 w-12 items-center justify-center rounded-full border-2 font-bold text-ink-900"
            style={{ borderColor: r.ring, background: r.soft }}
          >
            {initials(row.prenom, row.nom)}
          </span>
          <span
            className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full shadow-flat"
            style={{ background: r.ring, color: '#15140F' }}
          >
            <Icon className="h-3 w-3" strokeWidth={2.6} />
          </span>
        </div>

        <div className="min-w-0">
          <div className="truncate text-sm font-bold text-ink-900">
            {row.prenom} {row.nom}
          </div>
          <div className="truncate text-[11px] text-ink-500">
            {row.poste || '—'}
          </div>
        </div>
      </div>

      {/* Base du classement : temps de travail cumulé */}
      <div className="relative mt-4 rounded-xl border border-ink-200 bg-white px-3 py-2.5 shadow-flat">
        <div className="label-micro flex items-center gap-1">
          <Hourglass className="h-3 w-3 text-accent-600" strokeWidth={2.4} />
          Temps de travail
        </div>
        <div className="mt-0.5 font-display text-xl leading-none text-ink-900">
          {fmtMinutes(row.workMin)}
        </div>
      </div>

      {/* Détails dérivés du suivi hebdo */}
      <div className="relative mt-3 grid grid-cols-2 gap-2 border-t border-ink-200 pt-3">
        <TopStat label="Jours présents" value={String(row.joursPresents)} />
        <TopStat label="À l'heure" value={String(row.joursAHeure)} />
      </div>

      {/* Bas de carte : retards / absences */}
      <div className="relative mt-3 flex items-center justify-between">
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
          <Clock className="h-3 w-3" /> {fmtMinutes(row.retardMin)} retard
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
          <UserX className="h-3 w-3" /> {row.absents} abs.
        </span>
      </div>
    </div>
  )
}

export function TopEmployeesBoard({ dateRef }: { dateRef: string }) {
  const [loading, setLoading] = useState(true)
  const [rows, setRows] = useState<TopRow[]>([])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const emps = await getEmployes(true)
      const list = Array.isArray(emps) ? emps : []
      const results = await Promise.all(
        list.map(async (e: any) => {
          try {
            const s = await suiviSemaineEmploye(e.id, dateRef)
            if (!s) return null
            let workMin = 0
            let joursPresents = 0
            let joursAHeure = 0
            let retardMin = 0
            let absents = 0
            ;(s.details || []).forEach((d: any) => {
              if (typeof d.heures_travaillees === 'number')
                workMin += d.heures_travaillees * 60
              if (d.statut === 'absent') {
                absents += 1
              } else {
                joursPresents += 1
                const ret = d.retard_min || 0
                retardMin += ret
                if (ret === 0) joursAHeure += 1
              }
            })
            return {
              id: e.id,
              prenom: e.prenom ?? s.nom ?? '',
              nom: e.nom ?? '',
              poste: e.poste ?? '',
              workMin,
              joursPresents,
              joursAHeure,
              retardMin,
              absents,
            } as TopRow
          } catch {
            return null
          }
        }),
      )
      const valid = results.filter((r): r is TopRow => r !== null)
      valid.sort((a, b) => b.workMin - a.workMin)
      setRows(valid.slice(0, 3))
    } catch {
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [dateRef])

  useEffect(() => {
    load()
  }, [load])

  if (loading) {
    return (
      <div className="panel flex items-center justify-center gap-2 rounded-2xl py-16 text-sm text-ink-500">
        <Spinner className="h-4 w-4" />
        Chargement du Top 3…
      </div>
    )
  }

  if (rows.length === 0) {
    return (
      <EmptyState
        icon={Trophy}
        title="Aucune donnée"
        text="Aucun classement disponible pour cette semaine."
      />
    )
  }

  return (
    <section className="space-y-3 animate-slide-up">
      <div className="label-micro flex items-center gap-1.5">
        <Trophy className="h-3.5 w-3.5 text-accent-600" /> Top 3 de la semaine
        <span className="ml-1 font-normal normal-case text-ink-400">
          · par temps de travail cumulé
        </span>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((row, i) => (
          <TopCard key={row.id} row={row} rank={i} />
        ))}
      </div>
    </section>
  )
}

/* ─── GRAPHE UNIQUE SEMAINE ───────────────────────────────────────────────
   Un seul diagramme regroupant TOUT le suivi de l'employé sur la semaine :
   - Barres empilées : temps de travail (jaune) + heures sup (vert)
   - Ligne secondaire : retards (rose)
   - Zone + pastille : absences (journée planifiée sans pointage)
   Tout est dérivé des champs backend existants (heures_travaillees,
   heures_sup, retard_min, statut). Aucun champ inventé.
   ──────────────────────────────────────────────────────────────────────── */
function WeeklyDynamicChart({
  title,
  data,
}: {
  title: string
  data: SuiviSemaineResult['details']
}) {
  const W = 760
  const H = 300
  const padL = 44
  const padR = 44
  const padB = 36
  const padT = 24
  const n = data.length
  const points = data.map((d) => {
    const workMin =
      typeof d.heures_travaillees === 'number' ? d.heures_travaillees * 60 : 0
    const supMin = typeof d.heures_sup === 'number' ? d.heures_sup * 60 : 0
    const retardMin = d.retard_min || 0
    const isAbsent = d.statut === 'absent'
    return {
      label: d.jour.slice(0, 3),
      date: d.date,
      workMin,
      supMin,
      retardMin,
      isAbsent,
    }
  })
  let maxWork = Math.max(...points.map((p) => p.workMin + p.supMin))
  if (maxWork <= 0) maxWork = 1
  let maxRetard = Math.max(...points.map((p) => p.retardMin))
  if (maxRetard <= 0) maxRetard = 1
  const innerW = W - padL - padR
  const innerH = H - padT - padB
  const stepX = n > 0 ? innerW / n : 0
  const barW = Math.min(34, stepX * 0.5)
  // Ligne des retards (seulement sur les jours présents)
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
    if (p.isAbsent) {
      retardPath += ''
      return
    }
    retardPath +=
      (retardPath && !retardPath.endsWith(' ')
        ? ' L'
        : retardPath
          ? ' L'
          : 'M') + ` ${p.cx} ${p.cy}`
  })
  return (
    <div className="panel rounded-2xl p-5">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="label-micro flex items-center gap-1.5">
          <BarChart3 className="h-3 w-3 text-accent-600" /> {title}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[10px] font-semibold text-ink-600">
          <span className="flex items-center gap-1">
            <span className="h-3 w-3 rounded-sm bg-[#F5C518]" /> Travaillé
          </span>
          <span className="flex items-center gap-1">
            <span className="h-3 w-3 rounded-sm bg-[#059669]" /> H. Sup
          </span>
          <span className="flex items-center gap-1">
            <span className="h-0.5 w-3 bg-[#E11D48]" /> Retard
          </span>
          <span className="flex items-center gap-1">
            <UserX className="h-3 w-3 text-rose-500" /> Absent
          </span>
        </div>
      </div>

      {n === 0 ? (
        <div className="py-12 text-center text-xs text-ink-500">
          Aucune donnée pour cette semaine.
        </div>
      ) : (
        <div className="relative">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full"
            style={{
              height: 300,
            }}
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="wkWork" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFE26B" />
                <stop offset="100%" stopColor="#F5C518" />
              </linearGradient>
            </defs>

            {/* Grille Y gauche (heures travaillées) */}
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

            {/* Axe Y droit (retards en minutes) */}
            <text
              x={W - padR + 8}
              y={padT - 8}
              fontSize="9"
              fill="#E11D48"
              className="font-mono font-bold"
            >
              retard
            </text>

            {/* Barres + zones d'absence */}
            {points.map((p, i) => {
              const cx = padL + i * stepX + stepX / 2
              const x = cx - barW / 2
              const hWork = (p.workMin / maxWork) * innerH
              const yWork = padT + innerH - hWork
              const hSup = (p.supMin / maxWork) * innerH
              const ySup = yWork - hSup
              return (
                <g key={i}>
                  <text
                    x={cx}
                    y={H - 14}
                    textAnchor="middle"
                    fontSize="11"
                    fill="#3F3D33"
                    className="font-semibold capitalize"
                  >
                    {p.label}
                  </text>

                  {p.isAbsent ? (
                    <>
                      {/* Zone d'absence (journée planifiée sans pointage) */}
                      <rect
                        x={cx - stepX / 2 + 4}
                        y={padT}
                        width={stepX - 8}
                        height={innerH}
                        fill="rgba(225,29,72,0.07)"
                        rx={8}
                      />
                      <rect
                        x={cx - stepX / 2 + 4}
                        y={padT}
                        width={stepX - 8}
                        height={innerH}
                        fill="none"
                        stroke="rgba(225,29,72,0.25)"
                        strokeDasharray="4 4"
                        rx={8}
                      />
                      <g
                        transform={`translate(${cx - 6}, ${padT + innerH / 2 - 6})`}
                      >
                        <circle cx={6} cy={6} r={11} fill="#FFF1F2" />
                        <text
                          x={6}
                          y={9}
                          textAnchor="middle"
                          fontSize="11"
                          fill="#E11D48"
                          fontWeight="bold"
                        >
                          ✕
                        </text>
                      </g>
                    </>
                  ) : (
                    <>
                      {hWork > 0 && (
                        <rect
                          x={x}
                          y={yWork}
                          width={barW}
                          height={hWork}
                          fill="url(#wkWork)"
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
                    </>
                  )}
                </g>
              )
            })}

            {/* Ligne des retards */}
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

            {/* Points + valeurs des retards (jours présents) */}
            {retardPts.map((p, i) =>
              p.isAbsent ? null : (
                <g key={`retard-${i}`}>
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
                      {p.retardMin}m
                    </text>
                  )}
                </g>
              ),
            )}
          </svg>
        </div>
      )}
    </div>
  )
}
/* Donut de présence — à l'heure / en retard / absents (3 notions distinctes) */
function PresenceDonut({
  presents,
  retard,
  absents,
  total,
}: {
  presents: number
  retard: number
  absents: number
  total: number
}) {
  const aHeure = Math.max(0, presents - retard)
  const segs = [
    {
      label: "À l'heure",
      value: aHeure,
      color: '#059669',
    },
    {
      label: 'En retard',
      value: retard,
      color: '#F5C518',
    },
    {
      label: 'Absents',
      value: absents,
      color: '#E11D48',
    },
  ]
  const sum = segs.reduce((s, x) => s + x.value, 0) || 1
  const R = 52
  const C = 2 * Math.PI * R
  let offset = 0
  const tauxPresence = total > 0 ? Math.round((presents / total) * 100) : 0
  return (
    <div className="panel flex h-full flex-col rounded-2xl p-5">
      <div className="label-micro mb-4 flex items-center gap-1.5">
        <UsersRound className="h-3 w-3 text-accent-600" /> Présence du jour
      </div>
      <div className="flex flex-1 items-center justify-center">
        <div className="relative">
          <svg
            width="150"
            height="150"
            viewBox="0 0 150 150"
            className="-rotate-90"
          >
            <circle
              cx="75"
              cy="75"
              r={R}
              fill="none"
              stroke="#EAE7D8"
              strokeWidth="14"
            />
            {total > 0 &&
              segs.map((s, i) => {
                const len = (s.value / sum) * C
                const dash = `${len} ${C - len}`
                const el = (
                  <circle
                    key={i}
                    cx="75"
                    cy="75"
                    r={R}
                    fill="none"
                    stroke={s.color}
                    strokeWidth="14"
                    strokeDasharray={dash}
                    strokeDashoffset={-offset}
                    strokeLinecap="butt"
                  />
                )
                offset += len
                return el
              })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="font-display text-2xl leading-none text-ink-900">
              {tauxPresence}%
            </div>
            <div className="mt-0.5 text-[10px] text-ink-500">présence</div>
          </div>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {segs.map((s) => (
          <div key={s.label} className="text-center">
            <div className="mb-0.5 flex items-center justify-center gap-1">
              <span
                className="h-2 w-2 rounded-full"
                style={{
                  background: s.color,
                }}
              />
              <span className="text-[10px] text-ink-500">{s.label}</span>
            </div>
            <div className="font-display text-base text-ink-900">{s.value}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
/* ─── Mini-stat réutilisée dans les cartes ─── */
function MiniStat({
  icon: Icon,
  label,
  value,
  danger,
}: {
  icon: any
  label: string
  value: string
  danger?: boolean
}) {
  return (
    <div className="rounded-xl border border-ink-200 bg-white p-2.5 shadow-flat">
      <div className="label-micro mb-1 flex items-center gap-1">
        <Icon
          className={`h-3 w-3 ${danger ? 'text-rose-600' : 'text-accent-600'}`}
        />
        {label}
      </div>
      <div
        className={`font-mono text-sm font-bold ${danger ? 'text-rose-700' : 'text-ink-900'}`}
      >
        {value}
      </div>
    </div>
  )
}
