import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CalendarDays,
  RefreshCw,
  Search,
  ArrowLeftRight,
  Pencil,
  X,
  Check,
  Save,
  Clock3,
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  getPlanningTousEmployes,
  updatePlanningEmploye,
  switchPlanningJour,
  type PlanningTousResult,
  type PlanningTousEmploye,
  type PlanningJour,
} from '@/lib/api_routes/planning_badge_api'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Field } from '@/components/ui/Field'
import { LoadingBlock, Spinner } from '@/components/ui/Spinner'
import { PageHeader, EmptyState, Avatar } from '@/components/Helper'
import { Upload, FileUp, FileSpreadsheet, CheckCircle2, AlertTriangle } from 'lucide-react'
import { paramsScheduleInfo, paramsLoadSchedule } from '@/lib/api_routes/planning_badge_api'
/* ════════════════════════════════════════════════════════════════════════
   PLANNING — grille des horaires de tous les employés
   Backend seul : getPlanningTousEmployes · updatePlanningEmploye · switchPlanningJour
   ════════════════════════════════════════════════════════════════════════ */

const JOURS = [
  'lundi',
  'mardi',
  'mercredi',
  'jeudi',
  'vendredi',
  'samedi',
  'dimanche',
] as const
type Jour = (typeof JOURS)[number]

const JOUR_COURT: Record<Jour, string> = {
  lundi: 'Lun',
  mardi: 'Mar',
  mercredi: 'Mer',
  jeudi: 'Jeu',
  vendredi: 'Ven',
  samedi: 'Sam',
  dimanche: 'Dim',
}

const MOIS_LABELS = [
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre',
]

const SOURCE_LABEL: Record<string, string> = {
  mensuel: 'Mensuel',
  hebdomadaire: 'Hebdo',
  aucun: 'Aucun',
}

/* Présentation pure d'un jour planning (aucun champ inventé) */
function isOff(j?: PlanningJour | null) {
  if (!j) return true
  return (
    !j.debut ||
    j.debut === 'OFF' ||
    !j.fin ||
    j.fin === 'OFF'
  )
}


const TIME_OPTIONS = Array.from({ length: 96 }, (_, index) => {
  const heures = String(Math.floor(index / 4)).padStart(2, '0')
  const minutes = String((index % 4) * 15).padStart(2, '0')

  return `${heures}:${minutes}`
})

const PAUSE_OPTIONS = [
  '',
  '0min',
  '15min',
  '30min',
  '45min',
  '60min',
  '75min',
  '90min',
  '120min',
  '150min',
  '180min',
  'OFF',
]

function uniqueOptions(options: string[], currentValue: string) {
  return Array.from(new Set([currentValue, ...options]))
}

function timeToMinutes(value?: string | null) {
  if (!value || value === 'OFF') return 0

  const match = value.match(/^(\d{1,2}):(\d{2})$/)

  if (!match) return 0

  return Number(match[1]) * 60 + Number(match[2])
}

function pauseToMinutes(value?: string | null) {
  if (!value || value === 'OFF') return 0

  const minutesMatch = value.match(/^(\d+)\s*min$/i)

  if (minutesMatch) return Number(minutesMatch[1])

  const hoursMatch = value.match(/^(\d+)\s*h(?:\s*(\d+))?$/i)

  if (hoursMatch) {
    return Number(hoursMatch[1]) * 60 + Number(hoursMatch[2] ?? 0)
  }

  return timeToMinutes(value)
}

/**
 * Affichage uniquement : total des heures prévues sur la semaine,
 * dérivé des horaires déjà fournis .
 */
function totalHeuresPrevues(emp: PlanningTousEmploye) {
  const totalMinutes = JOURS.reduce((total, jour) => {
    const planningJour = emp.jours?.[jour]

    if (isOff(planningJour)) return total

    const debut = timeToMinutes(planningJour?.debut)
    const fin = timeToMinutes(planningJour?.fin)
    const pause = pauseToMinutes(planningJour?.pause)

    return total + Math.max(0, fin - debut - pause)
  }, 0)

  const heures = Math.floor(totalMinutes / 60)
  const minutes = String(totalMinutes % 60).padStart(2, '0')

  return `${heures}h${minutes}`
}
type EditTarget = {
  emp: PlanningTousEmploye
  jour: Jour
  jourData: PlanningJour
}

type SwitchSelection = { employe_id: string; jour: Jour } | null

export function PlanningSection() {
  const now = new Date()
  const [annee, setAnnee] = useState<number>(now.getFullYear())
  const [mois, setMois] = useState<number>(now.getMonth() + 1)
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<PlanningTousResult | null>(null)
  const [search, setSearch] = useState('')

  // Mode Switch (échange d'un jour entre deux employés)
  const [switchMode, setSwitchMode] = useState(false)
  const [sel1, setSel1] = useState<SwitchSelection>(null)
  const [sel2, setSel2] = useState<SwitchSelection>(null)
  const [switching, setSwitching] = useState(false)
  const [showImport, setShowImport] = useState(false)


  // Édition d'une cellule (popup)
  const [editTarget, setEditTarget] = useState<EditTarget | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const r = await getPlanningTousEmployes(annee, mois)
      setData(r)
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur de chargement du planning')
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [annee, mois])

  useEffect(() => {
    load()
  }, [load])

  // Réinitialise la sélection switch quand on change la période / le mode
  useEffect(() => {
    setSel1(null)
    setSel2(null)
  }, [annee, mois, switchMode])

  const employes = data?.employes ?? []

  const filtered = useMemo(() => {
    const s = search.toLowerCase().trim()
    if (!s) return employes
    return employes.filter((e) =>
      `${e.nom ?? ''} ${e.prenom ?? ''} ${e.matricule ?? ''} ${e.poste ?? ''}`
        .toLowerCase()
        .includes(s),
    )
  }, [employes, search])

  const annees = useMemo(() => {
    const y = now.getFullYear()
    return [y - 2, y - 1, y, y + 1]
  }, [])

  /* ─── Clic sur une cellule ─── */
  const onCellClick = (emp: PlanningTousEmploye, jour: Jour) => {
    const jourData = emp.jours?.[jour]
    if (switchMode) {
      // Sélection pour échange : même jour, deux employés différents
      if (!sel1) {
        setSel1({ employe_id: emp.employe_id, jour })
        return
      }
      if (sel1.employe_id === emp.employe_id && sel1.jour === jour) {
        setSel1(null)
        setSel2(null)
        return
      }
      if (sel1.jour !== jour) {
        toast.error('Sélectionnez le même jour pour les deux employés')
        return
      }
      if (sel2 && sel2.employe_id === emp.employe_id) {
        setSel2(null)
        return
      }
      setSel2({ employe_id: emp.employe_id, jour })
      return
    }
    // Mode édition normal : ouvre le popup
    setEditTarget({
      emp,
      jour,
      jourData: jourData ?? { debut: '', fin: '', pause: '' },
    })
  }

  /* ─── Échange (switchPlanningJour) ─── */
  const doSwitch = async () => {
    if (!sel1 || !sel2) return
    setSwitching(true)
    try {
      const empA = employes.find((e) => e.employe_id === sel1.employe_id)
      const tp =
        empA && (empA.source === 'mensuel' || empA.source === 'hebdomadaire')
          ? empA.source
          : undefined
      await switchPlanningJour({
        emp_1: sel1.employe_id,
        emp_2: sel2.employe_id,
        jour: sel1.jour,
        type_planning: tp,
        annee,
        mois,
      })
      toast.success('Jour échangé')
      setSel1(null)
      setSel2(null)
      await load()
    } catch (e: any) {
      toast.error(e?.message ?? "Erreur lors de l'échange")
    } finally {
      setSwitching(false)
    }
  }

  const isSelected = (employe_id: string, jour: Jour) =>
    (sel1 && sel1.employe_id === employe_id && sel1.jour === jour) ||
    (sel2 && sel2.employe_id === employe_id && sel2.jour === jour)

  const isSwitchableColumn = (jour: Jour) =>
    switchMode && sel1 && sel1.jour === jour

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Planning · Horaires"
        title="Planning des"
        highlight="horaires"
        subtitle="Horaires de tous les employés par mois. Éditez une cellule ou échangez un jour entre deux employés."
        glow="rgba(96,165,250,0.4)"
        icon={CalendarDays}
        actions={
          <div className="flex items-center gap-2">
            <Button onClick={() => setShowImport(true)} className="btn-accent">
              <Upload className="h-4 w-4" strokeWidth={2.6} />
              Importer planning
            </Button>

            <div className="inline-flex items-center bg-white border-2 border-ink-200 rounded-lg p-1 shadow-flat">
              <button
                onClick={() => setSwitchMode(false)}
                className={[
                  'inline-flex items-center gap-2 px-4 h-9 text-[12px] font-semibold rounded-md transition-all',
                  !switchMode ? 'text-white scale-[1.02]' : 'text-ink-700 hover:bg-ink-50',
                ].join(' ')}
                style={
                  !switchMode
                    ? {
                        background: 'linear-gradient(180deg, #2F2D24 0%, #0F0E0A 100%)',
                        boxShadow: '0 1px 0 0 rgb(15 14 10 / 0.5)',
                      }
                    : undefined
                }
              >
                <Pencil className="h-3.5 w-3.5" strokeWidth={2.4} />
                Édition
              </button>

              <button
                onClick={() => setSwitchMode(true)}
                className={[
                  'inline-flex items-center gap-2 px-4 h-9 text-[12px] font-semibold rounded-md transition-all',
                  switchMode ? 'text-white scale-[1.02]' : 'text-ink-700 hover:bg-ink-50',
                ].join(' ')}
                style={
                  switchMode
                    ? {
                        background: 'linear-gradient(180deg, #2F2D24 0%, #0F0E0A 100%)',
                        boxShadow: '0 1px 0 0 rgb(15 14 10 / 0.5)',
                      }
                    : undefined
                }
              >
                <ArrowLeftRight className="h-3.5 w-3.5" strokeWidth={2.4} />
                Switch
              </button>
            </div>
          </div>
        }
      ></PageHeader>
      {/* ─── Barre de filtres (période + recherche) ─── */}
      <section className="panel p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-end animate-slide-up">
        <Field label="Année" className="lg:w-[160px]">
          <select
            value={annee}
            onChange={(e) => setAnnee(Number(e.target.value))}
            className="w-full h-10 rounded-md border-2 border-ink-200 bg-white px-3 text-sm font-semibold text-ink-900 shadow-flat focus:outline-none focus:border-accent-400"
          >
            {annees.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Mois" className="lg:w-[180px]">
          <select
            value={mois}
            onChange={(e) => setMois(Number(e.target.value))}
            className="w-full h-10 rounded-md border-2 border-ink-200 bg-white px-3 text-sm font-semibold text-ink-900 shadow-flat focus:outline-none focus:border-accent-400"
          >
            {MOIS_LABELS.map((label, i) => (
              <option key={i} value={i + 1}>
                {label}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Rechercher" className="flex-1">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Nom, prénom, matricule, poste…"
              className="pl-9"
            />
          </div>
        </Field>

        <div className="flex items-end">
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

      {/* ─── Bandeau switch ─── */}
      {switchMode && (
        <section
          className="panel p-4 flex flex-col sm:flex-row sm:items-center gap-3 animate-slide-up"
          style={{
            background: 'linear-gradient(180deg, #FFFDF2 0%, #FFFFFF 80%)',
          }}
        >
          <div className="flex items-center gap-2 flex-1">
            <span className="inline-flex items-center justify-center h-8 w-8 rounded-md bg-white border border-ink-200 shadow-flat">
              <ArrowLeftRight className="h-4 w-4 text-accent-600" />
            </span>
            <div className="text-[12px] text-ink-700">
              Cliquez une cellule (employé&nbsp;1), puis la cellule{' '}
              <strong>du même jour</strong> d'un autre employé (employé&nbsp;2)
              pour échanger leurs horaires.
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] text-ink-500">
              {sel1
                ? `1: ${emName(employes, sel1.employe_id)} · ${JOUR_COURT[sel1.jour]}`
                : '1: —'}
            </span>
            <span className="font-mono text-[11px] text-ink-500">
              {sel2 ? `2: ${emName(employes, sel2.employe_id)}` : '2: —'}
            </span>
            {(sel1 || sel2) && (
              <Button
                onClick={() => {
                  setSel1(null)
                  setSel2(null)
                }}
                className="btn-outline"
              >
                <X className="h-4 w-4" /> Annuler
              </Button>
            )}
            <Button
              onClick={doSwitch}
              disabled={!sel1 || !sel2 || switching}
              className="btn-accent"
            >
              {switching ? (
                <Spinner className="h-4 w-4" />
              ) : (
                <ArrowLeftRight className="h-4 w-4" strokeWidth={2.6} />
              )}
              Échanger ce jour
            </Button>
          </div>
        </section>
      )}

      {/* ─── Grille ─── */}
      {loading ? (
        <LoadingBlock label="Chargement du planning…" />
      ) : !data || employes.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="Aucun planning"
          text="Aucun employé pour cette période."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="Aucun résultat"
          text="Aucun employé ne correspond à votre recherche."
        />
      ) : (
        <div className="panel overflow-hidden animate-slide-up">
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th className="text-left">Employé</th>
                  <th>Source</th>

                  {JOURS.map((j) => (
                    <th
                      key={j}
                      className="text-center capitalize"
                      style={{
                        background: isSwitchableColumn(j) ? '#FFF0AE' : '#F8F6EA',
                        color: isSwitchableColumn(j) ? '#7C5100' : '#494638',
                      }}
                    >
                      {JOUR_COURT[j]}
                    </th>
                  ))}

                  <th
                    className="min-w-[112px] text-center"
                    style={{ background: '#EEF6FF', color: '#1D4ED8' }}
                  >
                    <span className="inline-flex items-center justify-center gap-1">
                      <Clock3 className="h-3.5 w-3.5" strokeWidth={2.5} />
                      Total prévu
                    </span>
                    <span className="mt-0.5 block font-mono text-[9px] font-medium opacity-70">
                      / semaine
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((emp) => (
                  <tr key={emp.employe_id} data-ctx="employe" data-id={emp.employe_id}>
                    <td>
                      <div className="flex items-center gap-2.5 min-w-[180px]">
                        <Avatar emp={emp} />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-ink-900">
                            {emp.nom} {emp.prenom}
                          </div>
                          <div className="text-[11px] text-ink-500 truncate">
                            {emp.poste || '—'}{' '}
                            <span className="font-mono text-ink-400">
                              {emp.matricule}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="text-center">
                      <span className="text-[11px] font-semibold text-ink-600">
                        {SOURCE_LABEL[emp.source] ?? emp.source}
                      </span>
                    </td>
                    {JOURS.map((j) => {
                      const jd = emp.jours?.[j]
                      const off = isOff(jd)
                      const selected = isSelected(emp.employe_id, j)

                      return (
                        <td key={j} className="p-1.5 align-middle">
                          <button
                            type="button"
                            onClick={() => onCellClick(emp, j)}
                            className="relative w-full min-w-[96px] overflow-hidden rounded-md border px-2 py-2 text-center shadow-flat transition-all hover:-translate-y-px hover:shadow-raise focus:outline-none focus:ring-2 focus:ring-accent-400"
                            style={{
                              borderColor: selected
                                ? '#D99D00'
                                : off
                                  ? '#DDD8C5'
                                  : '#AFC8EC',
                              background: selected
                                ? 'linear-gradient(180deg, #FFF4B8 0%, #FFE58A 100%)'
                                : off
                                  ? '#F6F4EA'
                                  : 'linear-gradient(180deg, #F5FAFF 0%, #FFFFFF 100%)',
                            }}
                            title={
                              switchMode
                                ? 'Sélectionner pour échange'
                                : 'Modifier cet horaire'
                            }
                          >
                            {selected && (
                              <span className="absolute left-0 top-0 h-full w-1 bg-accent-500" />
                            )}

                            {off ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold tracking-wide text-ink-500">
                                <span className="h-1.5 w-1.5 rounded-full bg-ink-400" />
                                OFF
                              </span>
                            ) : (
                              <>
                                <div className="font-mono text-[12px] font-bold leading-tight text-ink-900">
                                  {jd!.debut} → {jd!.fin}
                                </div>

                                <div className="mt-0.5 text-[10px] font-medium leading-tight text-accent-700">
                                  Pause · {jd!.pause || '0min'}
                                </div>
                              </>
                            )}
                          </button>
                        </td>
                      )
                    })}

                    <td className="px-3 py-2 text-center align-middle">
                      <span className="inline-flex min-w-[72px] items-center justify-center rounded-md border border-blue-200 bg-blue-50 px-2 py-1.5 font-mono text-[12px] font-bold text-blue-800 shadow-flat">
                        {totalHeuresPrevues(emp)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── Popup d'édition d'une cellule ─── */}
      {editTarget && (
        <EditCellModal
          target={editTarget}
          annee={annee}
          mois={mois}
          onClose={() => setEditTarget(null)}
          onSaved={async () => {
            setEditTarget(null)
            await load()
          }}
        />
      )}

      {showImport && (
        <ImportPlanningModal
          onClose={() => setShowImport(false)}
          onImported={async () => {
            setShowImport(false)
            await load()
          }}
        />
      )}
    </div>
  )
}

/* ─── Popup : import d'un fichier planning (paramsLoadSchedule) ─── */
function ImportPlanningModal({
  onClose,
  onImported,
}: {
  onClose: () => void
  onImported: () => void | Promise<void>
}) {
  const fileRef = React.useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [info, setInfo] = useState<{
    file_name?: string | null
    uploaded_at?: string | null
    employees_loaded?: number
    recognized?: number
    unknown?: number
  } | null>(null)
  const [loadingInfo, setLoadingInfo] = useState(true)

  useEffect(() => {
    ;(async () => {
      try {
        const i = await paramsScheduleInfo()
        setInfo(i || null)
      } catch {
        setInfo(null)
      } finally {
        setLoadingInfo(false)
      }
    })()
  }, [])

  const onUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    setUploading(true)
    try {
      const res = await paramsLoadSchedule(f)
      toast.success('Planning chargé')
      setInfo({
        file_name: f.name,
        uploaded_at: new Date().toISOString(),
        employees_loaded: res?.employees_loaded ?? res?.total ?? 0,
        recognized: res?.recognized ?? 0,
        unknown: res?.unknown ?? 0,
      })
      await onImported()
    } catch (err: any) {
      toast.error(err?.message || 'Échec du chargement')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const total = info?.employees_loaded ?? 0
  const reconnus = info?.recognized ?? 0
  const inconnus = info?.unknown ?? 0

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(15,14,10,0.45)' }}
      onClick={onClose}
    >
      <div
        className="panel w-full max-w-lg p-0 overflow-hidden animate-slide-up relative"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />
        <div className="p-5">
          <div className="flex items-start justify-between mb-5">
            <div>
              <div className="label-micro mb-1 flex items-center gap-1.5">
                <FileUp className="h-3 w-3 text-accent-600" /> Importer un planning
              </div>
              <div className="font-display text-lg text-ink-900 leading-tight">
                Source de <em className="not-italic text-gradient-y">données</em>
              </div>
            </div>
            <button
              onClick={onClose}
              className="h-8 w-8 flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-white rounded-md border border-ink-200 shadow-flat transition-colors"
              aria-label="Fermer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {loadingInfo ? (
            <div className="flex justify-center py-6">
              <Spinner className="h-5 w-5" />
            </div>
          ) : info?.file_name ? (
            <div className="bg-white rounded-md border border-ink-200 p-3 shadow-flat mb-4">
              <div className="flex items-center gap-2 mb-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0" strokeWidth={2.6} />
                <span className="label-micro text-success normal-case tracking-normal">Chargé</span>
              </div>
              <div className="text-sm font-semibold text-ink-900 truncate">{info.file_name}</div>
              {info.uploaded_at && (
                <div className="text-[11px] font-mono tabular-nums text-ink-500 mt-1">
                  {new Date(info.uploaded_at).toLocaleString('fr-FR')}
                </div>
              )}
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-md bg-ink-50 border border-ink-200 py-2">
                  <div className="font-display text-xl text-ink-900">{total}</div>
                  <div className="label-micro">Total</div>
                </div>
                <div className="rounded-md bg-emerald-50 border border-emerald-200 py-2">
                  <div className="font-display text-xl text-emerald-700">{reconnus}</div>
                  <div className="label-micro text-emerald-700">Reconnus</div>
                </div>
                <div className="rounded-md bg-rose-50 border border-rose-200 py-2">
                  <div className="font-display text-xl text-rose-700">{inconnus}</div>
                  <div className="label-micro text-rose-700">Inconnus</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-md border-2 border-dashed border-ink-300 p-6 text-center mb-4">
              <FileSpreadsheet className="h-7 w-7 text-ink-400 mx-auto mb-2" strokeWidth={1.5} />
              <div className="text-sm font-semibold text-ink-700">Aucun fichier chargé</div>
              <div className="text-[11px] text-ink-500 mt-0.5">
                Téléversez un planning pour commencer
              </div>
            </div>
          )}

          {inconnus > 0 && (
            <div className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 mb-4">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" strokeWidth={2.4} />
              <div className="text-[12px] text-amber-800">
                {inconnus} matricule{inconnus > 1 ? 's' : ''} non reconnu{inconnus > 1 ? 's' : ''}.
                Vérifiez la cohérence du fichier avec votre base employés.
              </div>
            </div>
          )}

          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={onUpload}
            className="hidden"
          />

          <Button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="btn-accent w-full"
          >
            {uploading ? (
              <Spinner className="h-4 w-4" />
            ) : (
              <Upload className="h-4 w-4" strokeWidth={2.6} />
            )}
            {info?.file_name ? 'Remplacer le fichier' : 'Charger un fichier'}
          </Button>

          <div className="mt-3 flex items-center justify-center gap-1.5">
            <span className="tag font-mono">.xlsx</span>
            <span className="tag font-mono">.xls</span>
            <span className="tag font-mono">.csv</span>
          </div>
        </div>
      </div>
    </div>
  )
}



/* Présentation pure : nom court pour le bandeau switch */
function emName(employes: PlanningTousEmploye[], id: string) {
  const e = employes.find((x) => x.employe_id === id)
  return e ? `${e.nom} ${e.prenom}`.trim() : '—'
}
function EditCellModal({
  target,
  annee,
  mois,
  onClose,
  onSaved,
}: {
  target: EditTarget
  annee: number
  mois: number
  onClose: () => void
  onSaved: () => void | Promise<void>
}) {
  const { emp, jour, jourData } = target

  const [debut, setDebut] = useState(jourData.debut ?? '')
  const [fin, setFin] = useState(jourData.fin ?? '')
  const [pause, setPause] = useState(jourData.pause ?? '')
  const [saving, setSaving] = useState(false)

  const setOff = () => {
    setDebut('OFF')
    setFin('OFF')
    setPause('OFF')
  }

  const save = async () => {
    setSaving(true)

    try {
      // Les sept jours sont renvoyés comme avant.
      // Seul le jour actuellement édité est remplacé.
      const jours: Record<string, { debut: string; fin: string; pause: string }> =
        {}

      JOURS.forEach((jourPlanning) => {
        const source = emp.jours?.[jourPlanning]

        jours[jourPlanning] = {
          debut: source?.debut ?? '',
          fin: source?.fin ?? '',
          pause: source?.pause ?? '',
        }
      })

      jours[jour] = { debut, fin, pause }

      const typePlanning =
        emp.source === 'mensuel' || emp.source === 'hebdomadaire'
          ? emp.source
          : undefined

      await updatePlanningEmploye(emp.employe_id, {
        type_planning: typePlanning,
        jours,
        annee,
        mois,
      })

      toast.success('Horaire mis à jour')
      await onSaved()
    } catch (error: any) {
      toast.error(error?.message ?? 'Erreur lors de la mise à jour')
    } finally {
      setSaving(false)
    }
  }

  const tempsDebut = uniqueOptions(TIME_OPTIONS, debut)
  const tempsFin = uniqueOptions(TIME_OPTIONS, fin)
  const pauses = uniqueOptions(PAUSE_OPTIONS, pause)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(15,14,10,0.52)' }}
      onClick={onClose}
    >
      <div
        className="panel relative w-full max-w-lg overflow-hidden p-0 animate-slide-up"
        onClick={(event) => event.stopPropagation()}
      >
        <div
          className="absolute inset-x-0 top-0 h-1"
          style={{
            background:
              'linear-gradient(90deg, #60A5FA 0%, #2563EB 45%, #F5C518 100%)',
          }}
        />

        <div className="p-5">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-white shadow-raise"
                style={{
                  background:
                    'linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)',
                }}
              >
                <Pencil className="h-5 w-5" strokeWidth={2.5} />
              </span>

              <div className="min-w-0">
                <div className="label-micro mb-1">
                  Modifier l'horaire · {JOUR_COURT[jour]}
                </div>

                <div className="truncate font-display text-xl leading-tight text-ink-900">
                  {emp.nom}{' '}
                  <em className="not-italic text-gradient-y">{emp.prenom}</em>
                </div>

                <div className="mt-1 inline-flex items-center rounded-md border border-blue-200 bg-blue-50 px-2 py-1 font-mono text-[11px] font-semibold text-blue-800">
                  {emp.matricule || '—'} · {emp.poste || 'Sans poste'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-ink-200 bg-white text-ink-500 shadow-flat transition-colors hover:bg-ink-50 hover:text-ink-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mb-5 rounded-md border border-accent-200 bg-accent-50 px-3 py-2.5 text-[12px] text-ink-700">
            Choisissez les horaires dans les listes. Sélectionnez{' '}
            <strong>OFF</strong> pour marquer toute la journée comme non
            travaillée.
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Heure de début">
              <select
                value={debut}
                onChange={(event) => setDebut(event.target.value)}
                className="input-base font-mono font-semibold text-ink-900"
                style={{
                  borderColor: debut === 'OFF' ? '#D9D6C6' : '#93C5FD',
                  background: debut === 'OFF' ? '#F6F4EA' : '#F5FAFF',
                }}
              >
                <option value="">— Choisir —</option>
                <option value="OFF">OFF · Jour non travaillé</option>

                {tempsDebut
                  .filter((value) => value && value !== 'OFF')
                  .map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
              </select>
            </Field>

            <Field label="Heure de fin">
              <select
                value={fin}
                onChange={(event) => setFin(event.target.value)}
                className="input-base font-mono font-semibold text-ink-900"
                style={{
                  borderColor: fin === 'OFF' ? '#D9D6C6' : '#93C5FD',
                  background: fin === 'OFF' ? '#F6F4EA' : '#F5FAFF',
                }}
              >
                <option value="">— Choisir —</option>
                <option value="OFF">OFF · Jour non travaillé</option>

                {tempsFin
                  .filter((value) => value && value !== 'OFF')
                  .map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
              </select>
            </Field>
          </div>

          <Field label="Durée de la pause" className="mt-4">
            <select
              value={pause}
              onChange={(event) => setPause(event.target.value)}
              className="input-base font-mono font-semibold text-ink-900"
              style={{
                borderColor: pause === 'OFF' ? '#D9D6C6' : '#FCD34D',
                background: pause === 'OFF' ? '#F6F4EA' : '#FFFBEB',
              }}
            >
              <option value="">Aucune pause indiquée</option>

              {pauses
                .filter((value) => value !== '')
                .map((value) => (
                  <option key={value} value={value}>
                    {value === 'OFF' ? 'OFF · Jour non travaillé' : value}
                  </option>
                ))}
            </select>
          </Field>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-ink-200 pt-4">
            <Button onClick={setOff} disabled={saving} className="btn-outline">
              <X className="h-4 w-4" strokeWidth={2.6} />
              Marquer OFF
            </Button>

            <div className="flex items-center gap-2">
              <Button onClick={onClose} disabled={saving} className="btn-outline">
                Annuler
              </Button>

              <Button onClick={save} disabled={saving} className="btn-accent">
                {saving ? (
                  <Spinner className="h-4 w-4" />
                ) : (
                  <Save className="h-4 w-4" strokeWidth={2.6} />
                )}
                Enregistrer
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}