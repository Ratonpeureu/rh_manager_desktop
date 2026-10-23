import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  Plus,
  X,
  Search,
  RefreshCw,
  BookUser,
  Mail,
  Phone,
  MapPin,
  ChevronRight,
  Building2,
  IdCard,
  ExternalLink,
  Users,
  UserCheck,
  UserX,
  UsersRound,
  Download,
  Upload,
  CalendarClock,
  LogIn,
  LogOut,
  Briefcase,
  Wallet,
  Clock,
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  getEmployes,
  getEmployeComplet,

  repertoireExportExcel,


} from '@/lib/api_routes/emp_api'
import { 
  getPointageToday,

} from '@/lib/api_routes/pointage_api'
import {
  triggerBlobDownload
} from '@/lib/api'
import {
  listRegimes,
  getRegimeEmploye,
} from '@/lib/api_routes/pai_api'
import { 
  suiviSemaineEmploye,
  type SuiviSemaineResult,
  type SuiviJourDetail,
} from '@/lib/api_routes/planning_badge_api'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { LoadingBlock, Spinner } from '@/components/ui/Spinner'
import {
  isoDate,
  shiftDay,
  PageHeader,
  EmptyState,
  // ⚠️ Source unique : composants partagés exportés depuis Helper.tsx
  StatPill,
  StatusBadge,
  Avatar,
} from '@/components/Helper'
import { Link, useSearchParams } from 'react-router-dom' 
/* ════════════════════════════════════════════════════════════════════════
   EMPLOYÉS — Annuaire / Effectif (SECTION)
   Backend seul : getEmployes (liste sélectable) · getEmployeComplet ·
   getRegimeEmploye · listRegimes · suiviSemaineEmploye · getPointageToday ·
   repertoireExportExcel. Aucune saisie manuelle, dates calculées.
   ════════════════════════════════════════════════════════════════════════ */

type Emp = {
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

type FilterKey = 'Tous' | 'Actifs' | 'Inactifs'

export function EmployesSection() {
  const [list, setList] = useState<Emp[]>([])
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<FilterKey>('Tous')
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)
  const [selected, setSelected] = useState<Emp | null>(null)
  const [searchParams, setSearchParams] = useSearchParams()
  const employeFromUrl = searchParams.get('employe')     // string | null
  const rowRefs = useRef<Record<string, HTMLButtonElement | null>>({})

  const load = async () => {
    setLoading(true)
    try {
      const data = await getEmployes(false)
      setList(Array.isArray(data) ? data : [])
    } catch (e: any) {
      toast.error(e.message || 'Erreur de chargement')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  /* ═══════════════════════════════════════════════════════════════════════
   Deep-link dashboard → /app/employes?employe=<id>
   1) trouve l'employé dans la liste chargée
   2) le sélectionne (fiche de droite)
   3) scrolle la liste jusqu'à sa ligne
   4) nettoie l'URL pour ne pas rejouer au refresh
   ═══════════════════════════════════════════════════════════════════════ */
  useEffect(() => {
    if (!employeFromUrl) return
    if (list.length === 0) return   // attend le chargement

    const emp = list.find((e) => String(e.id) === String(employeFromUrl))

    if (!emp) {
      toast.error(`Employé #${employeFromUrl} introuvable`)
      const next = new URLSearchParams(searchParams)
      next.delete('employe')
      setSearchParams(next, { replace: true })
      return
    }

    // 1) Reset des filtres pour être sûr que l'employé reste visible
    setFilter('Tous')
    setQ('')

    // 2) Sélection (fiche de droite)
    setSelected(emp)

    // 3) Scroll vers sa ligne (après le prochain paint)
    requestAnimationFrame(() => {
      const el = rowRefs.current[String(emp.id)]
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    })

    // 4) Nettoyage URL
    const next = new URLSearchParams(searchParams)
    next.delete('employe')
    setSearchParams(next, { replace: true })
  }, [employeFromUrl, list, searchParams, setSearchParams])

  const counts = useMemo(
    () => ({
      Tous: list.length,
      Actifs: list.filter((e) => e.actif).length,
      Inactifs: list.filter((e) => !e.actif).length,
    }),
    [list],
  )

  /* Buckets de statut — champs (actif, statut_jour) renvoyés  */
  const inService = useMemo(
    () => list.filter((e) => e.actif && e.statut_jour === 'travail').length,
    [list],
  )

  const filtered = useMemo(() => {
    const ql = q.toLowerCase().trim()
    return list.filter((e) => {
      if (filter === 'Actifs' && !e.actif) return false
      if (filter === 'Inactifs' && e.actif) return false
      if (!ql) return true
      return [
        'nom',
        'prenom',
        'poste',
        'departement',
        'email',
        'telephone',
        'id',
      ].some((k) => ((e as any)[k] || '').toString().toLowerCase().includes(ql))
    })
  }, [list, q, filter])

  const groups = useMemo(() => {
    const g: Record<string, Emp[]> = {}
    for (const e of filtered) {
      const k = e.departement || 'Sans département'
      g[k] = g[k] || []
      g[k].push(e)
    }
    return Object.entries(g).sort(([a], [b]) => a.localeCompare(b))
  }, [filtered])

  async function handleExportExcel() {
    setExporting(true)
    try {
      const { blob, filename } = await repertoireExportExcel()
      triggerBlobDownload(blob, filename)
      toast.success('Liste des employés exportée')
    } catch (e: any) {
      toast.error(e?.message || "Échec de l'export Excel")
    } finally {
      setExporting(false)
    }
  }

  if (loading) {
    return <LoadingBlock label="Chargement de l'effectif…" />
  }

  const total = filtered.length

  return (
    <div className="space-y-6">
      {/* ═══════ HEADER (composant partagé) ═══════ */}
      <PageHeader
        eyebrow="Gestion · Effectif"
        title={`${total} employé${total > 1 ? 's' : ''}`}
        highlight=""
        subtitle={
          q
            ? `Résultats pour « ${q} »`
            : `Recherche, filtrage et accès rapide aux fiches individuelles · ${groups.length} département${groups.length > 1 ? 's' : ''}`
        }
        glow="rgba(245,197,24,0.4)"
        icon={UsersRound}
        actions={
          <div className="flex items-center gap-2 shrink-0">
            
            <Button variant="outline" size="md" onClick={load} disabled={loading}>
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
              />
              Rafraîchir
            </Button>
            <Button asChild variant="outline" size="md">
              <Link to="/app/import">
                <Upload className="h-3.5 w-3.5" />
                Importer employés
              </Link>
            </Button>
            <Button asChild variant="outline" size="md">
              <Link to="/app/employes/nouveau">
                <Plus className="h-3.5 w-3.5" />
                Nouvel employé
              </Link>
            </Button>
            <Button
              variant="accent"
              size="md"
              onClick={handleExportExcel}
              loading={exporting}
            >
              <Download className="h-3.5 w-3.5" />
              Exporter Excel
            </Button>
          </div>
        }
      />

      {/* ═══════ STATS RAPIDES (StatPill partagé) ═══════ */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatPill icon={UsersRound} label="Effectif" value={counts.Tous} tone="ink" />
        <StatPill icon={UserCheck} label="Actifs" value={counts.Actifs} tone="emerald" />
        <StatPill icon={Users} label="En service" value={inService} tone="amber" />
        <StatPill icon={UserX} label="Inactifs" value={counts.Inactifs} tone="rose" />
      </section>

      {/* ═══════ TOOLBAR ═══════ */}
      <section className="panel p-4 animate-slide-up">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Nom, prénom, poste, département, email, ID…"
              className="pl-9 pr-9 h-11 text-sm"
            />
            {q && (
              <button
                onClick={() => setQ('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-900 transition-colors"
                aria-label="Effacer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Segmented control — sélection, pas de saisie */}
          <div className="inline-flex items-center bg-white border-2 border-ink-200 rounded-lg p-1 shadow-flat">
            {(['Actifs', 'Tous', 'Inactifs'] as FilterKey[]).map((f) => {
              const isActive = filter === f
              const activeBg =
                f === 'Actifs'
                  ? 'linear-gradient(135deg, #34D399 0%, #059669 100%)'
                  : f === 'Inactifs'
                    ? 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)'
                    : 'linear-gradient(180deg, #2F2D24 0%, #0F0E0A 100%)'
              const activeShadow =
                f === 'Actifs'
                  ? '0 4px 12px -2px rgba(16, 185, 129, 0.45)'
                  : f === 'Inactifs'
                    ? '0 4px 12px -2px rgba(239, 68, 68, 0.45)'
                    : '0 1px 0 0 rgb(15 14 10 / 0.5)'
              return (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={[
                    'inline-flex items-center gap-2 px-3 h-9 text-[12px] font-semibold rounded-md transition-all',
                    isActive
                      ? 'text-white scale-[1.02]'
                      : 'text-ink-700 hover:text-ink-900 hover:bg-ink-50',
                  ].join(' ')}
                  style={
                    isActive
                      ? { background: activeBg, boxShadow: activeShadow }
                      : undefined
                  }
                >
                  {f}
                  <span
                    className={[
                      'tabular-nums font-mono text-[11px] px-1.5 py-0.5 rounded',
                      isActive
                        ? 'bg-white/95 text-ink-900'
                        : 'bg-ink-100 text-ink-600',
                    ].join(' ')}
                  >
                    {counts[f]}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* ═══════ CONTENU : ANNUAIRE + FICHE ═══════ */}
      <div className="grid lg:grid-cols-5 gap-6">
        {/* ─── ANNUAIRE PAR DÉPARTEMENT (employés sélectables) ─── */}
        <section className="lg:col-span-3 space-y-4 animate-slide-up">
          {filtered.length === 0 ? (
            <EmptyState
              icon={BookUser}
              title="Aucun contact"
              text={
                q
                  ? 'Aucun contact ne correspond à votre recherche.'
                  : 'Aucun employé dans cette catégorie.'
              }
            />
          ) : (
            <div className="panel overflow-hidden">
              <div className="max-h-[720px] overflow-y-auto">
                {groups.map(([dept, emps], gi) => (
                  <div
                    key={dept}
                    className="animate-fade-in"
                    style={{ animationDelay: `${gi * 40}ms` }}
                  >
                    {/* Header de département — sticky */}
                    <div className="sticky top-0 z-10 flex items-center gap-3 px-4 py-2.5 bg-ink-100/90 backdrop-blur-sm border-y-2 border-ink-200">
                      <div
                        className="h-7 w-7 rounded-md flex items-center justify-center text-ink-900 shadow-flat shrink-0"
                        style={{
                          background:
                            'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
                          boxShadow:
                            'inset 0 1px 0 0 rgb(255 255 255 / 0.6), 0 1px 0 0 rgb(184 136 0 / 0.4)',
                        }}
                      >
                        <Building2 className="h-3.5 w-3.5" strokeWidth={2.4} />
                      </div>
                      <h2 className="font-display text-base text-ink-900 leading-none flex-1 truncate">
                        {dept}
                      </h2>
                      <span className="tag-accent">{emps.length}</span>
                    </div>

                    {/* Items — clic = sélection de l'employé */}
                    <ul>
                      {emps.map((e) => {
                        const isSel = selected?.id === e.id
                        return (
                          <li key={e.id} data-ctx="employe" data-id={e.id}>
                            <button
                              ref={(el) => { rowRefs.current[String(e.id)] = el }}
                              onClick={() => setSelected(e)}
                              className={[
                                'relative w-full flex items-center gap-3 px-4 py-3 text-left transition-all',
                                'border-b border-ink-150 last:border-b-0 group',
                                isSel ? 'bg-accent-50' : 'hover:bg-accent-50/60',
                              ].join(' ')}
                            >
                              <span
                                className={[
                                  'absolute left-0 top-2 bottom-2 w-[3px] rounded-r transition-opacity',
                                  isSel
                                    ? 'opacity-100'
                                    : 'opacity-0 group-hover:opacity-100',
                                ].join(' ')}
                                style={{
                                  background:
                                    'linear-gradient(180deg, #F5C518 0%, #B88800 100%)',
                                }}
                                aria-hidden
                              />
                              <Avatar emp={e} />
                              <div className="min-w-0 flex-1">
                                <div className="text-sm font-semibold text-ink-900 truncate">
                                  {e.prenom} {e.nom}
                                </div>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  <span className="text-[11px] text-ink-600 truncate">
                                    {e.poste || '—'}
                                  </span>
                                  {e.email && (
                                    <>
                                      <span className="text-ink-300">·</span>
                                      <span className="text-[10px] font-mono text-ink-500 truncate">
                                        {e.email}
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                              <StatusBadge s={e.statut_jour} actif={!!e.actif} />
                              <div
                                className={[
                                  'h-7 w-7 rounded-md flex items-center justify-center shrink-0 transition-all',
                                  isSel
                                    ? 'bg-accent-400 border border-accent-600 shadow-raise'
                                    : 'bg-white border border-ink-200 group-hover:bg-accent-100 group-hover:border-accent-400',
                                ].join(' ')}
                              >
                                <ChevronRight
                                  className={[
                                    'h-3.5 w-3.5 transition-transform',
                                    isSel
                                      ? 'text-ink-900 translate-x-0.5'
                                      : 'text-ink-500 group-hover:translate-x-0.5',
                                  ].join(' ')}
                                  strokeWidth={2.4}
                                />
                              </div>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                ))}
              </div>

              {/* Footer */}
              <div className="px-4 py-2.5 border-t-2 border-ink-200 bg-ink-100/70 flex items-center justify-between">
                <span className="label-micro flex items-center gap-1.5">
                  <Users className="h-3 w-3" />
                  <span className="font-mono text-ink-900 normal-case tracking-normal">
                    {total}
                  </span>{' '}
                  affiché{total > 1 ? 's' : ''} ·{' '}
                  <span className="font-mono text-ink-700 normal-case tracking-normal">
                    {list.length}
                  </span>{' '}
                  au total
                </span>
                {(q || filter !== 'Tous') && (
                  <button
                    onClick={() => {
                      setQ('')
                      setFilter('Tous')
                    }}
                    className="text-[11px] font-semibold text-ink-700 hover:text-ink-900
                               underline-offset-4 decoration-accent-500 decoration-2 hover:underline transition-colors"
                  >
                    Réinitialiser
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {/* ─── FICHE DÉTAIL ENRICHIE ─── */}
        <aside className="lg:col-span-2">
          <div className="lg:sticky lg:top-6">
            <div className="flex items-center gap-3 mb-4">
              <div
                className="h-9 w-9 rounded-md flex items-center justify-center text-ink-900 shadow-raise"
                style={{
                  background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
                  boxShadow:
                    '0 1px 0 0 rgb(184 136 0 / 0.5), inset 0 1px 0 0 rgb(255 255 255 / 0.7)',
                }}
              >
                <IdCard className="h-4 w-4" strokeWidth={2.4} />
              </div>
              <div>
                <div className="label-micro">Détail</div>
                <div className="font-display text-xl text-ink-900 leading-tight">
                  Fiche employé
                </div>
              </div>
            </div>

            {!selected ? (
              <div className="panel py-14 text-center">
                <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white border-2 border-ink-200 shadow-raise mb-3">
                  <BookUser className="h-6 w-6 text-ink-400" />
                </div>
                <div className="font-display text-lg text-ink-900">
                  Sélectionnez un employé
                </div>
                <p className="mt-1 text-xs text-ink-500 px-4">
                  Cliquez sur un employé pour voir sa fiche, son emploi du temps
                  et son pointage.
                </p>
              </div>
            ) : (
              <EmployeDetail emp={selected} onClose={() => setSelected(null)} />
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}

/* ════════ FICHE DÉTAIL — backend : getEmployeComplet + getRegimeEmploye +
   listRegimes + suiviSemaineEmploye + getPointageToday ════════ */

function EmployeDetail({ emp, onClose }: { emp: Emp; onClose: () => void }) {
  const [complet, setComplet] = useState<any | null>(null)
  const [regime, setRegime] = useState<any | null>(null)
  const [jours, setJours] = useState<SuiviJourDetail[]>([])
  const [pointageToday, setPointageToday] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setComplet(null)
    setRegime(null)
    setJours([])
    setPointageToday(null)
    ;(async () => {
      try {
        const today = new Date()
        const yDate = isoDate(shiftDay(today, -1))
        const tDate = isoDate(today)
        const nDate = isoDate(shiftDay(today, +1))
        const wanted = [yDate, tDate, nDate]

        const detailP = getEmployeComplet(emp.id).catch(() => null)
        const assignP = getRegimeEmploye(emp.id).catch(() => null) // affectation backend
        const regimesP = listRegimes(true).catch(() => [] as any[]) // référentiel régimes
        const semCurrP = suiviSemaineEmploye(emp.id, tDate).catch(
          () => null as SuiviSemaineResult | null,
        )
        const semNextP = suiviSemaineEmploye(emp.id, nDate).catch(
          () => null as SuiviSemaineResult | null,
        )
        const ptgP = getPointageToday(emp.id).catch(() => null)

        const [detail, assign, regimes, semCurr, semNext, ptg] = await Promise.all([
          detailP,
          assignP,
          regimesP,
          semCurrP,
          semNextP,
          ptgP,
        ])

        if (cancelled) return

        // ── Résolution du régime (100 % backend) ──
        const regimeId =
          (assign as any)?.regime_id ??
          (assign as any)?.regime?.id ??
          (assign as any)?.id ??
          (detail as any)?.regime?.id ??
          (detail as any)?.regime_id ??
          null

        const refRegimes = Array.isArray(regimes) ? regimes : []
        const resolved =
          (regimeId && refRegimes.find((r: any) => r.id === regimeId)) ||
          (assign && ((assign as any).libelle || (assign as any).code)
            ? assign
            : null) ||
          (detail as any)?.regime ||
          null

        // Fusion des jours J-1 / J / J+1
        const byDate = new Map<string, SuiviJourDetail>()
        for (const d of semCurr?.details || []) byDate.set(d.date, d)
        for (const d of semNext?.details || [])
          if (!byDate.has(d.date)) byDate.set(d.date, d)
        const picked = wanted
          .map((dt) => byDate.get(dt))
          .filter((d): d is SuiviJourDetail => Boolean(d))

        setComplet(detail)
        setRegime(resolved)
        setJours(picked)
        setPointageToday(ptg)
      } catch (e: any) {
        if (!cancelled) toast.error(e?.message || 'Erreur de chargement de la fiche')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [emp.id])

  const c: any = complet || emp
  const email = c.email ?? emp.email
  const telephone = c.telephone ?? emp.telephone
  const adresse = c.adresse ?? emp.adresse
  const poste = c.poste ?? emp.poste
  const departement = c.departement ?? emp.departement
  const typeContrat = c.type_contrat ?? emp.type_contrat

  // Moyen de paiement réellement renvoyé par getEmployeComplet
  const mp = c.moyen_paiement || null
  const mpMode: string = mp?.mode_principal || ''
  const mpLabel =
    mpMode === 'virement_bancaire'
      ? 'Virement bancaire'
      : mpMode === 'mobile_money'
        ? 'Mobile Money'
        : mpMode === 'especes'
          ? 'Espèces'
          : ''

  const todayIso = isoDate(new Date())

  return (
    <div
      className="relative panel overflow-hidden animate-slide-up"
      style={{ background: 'linear-gradient(180deg, #FFFDF2 0%, #FFFFFF 80%)' }}
    >
      <div
        className="absolute -top-16 -right-16 h-40 w-40 rounded-full pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, rgba(245,197,24,0.35) 0%, transparent 70%)',
        }}
      />
      <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />

      <button
        onClick={onClose}
        className="absolute top-3 right-3 h-7 w-7 flex items-center justify-center text-ink-500
                   hover:text-ink-900 hover:bg-white rounded-md border border-ink-200 shadow-flat
                   transition-colors z-10"
        aria-label="Fermer"
      >
        <X className="h-3.5 w-3.5" />
      </button>

      <div className="relative p-5">
        {/* Avatar + identité */}
        <div className="flex items-center gap-4 mb-5">
          <BigAvatar emp={emp} />
          <div className="min-w-0">
            <div className="font-display text-2xl text-ink-900 leading-tight">
              {emp.prenom}{' '}
              <em className="not-italic text-gradient-y">{emp.nom}</em>
            </div>
            {poste && (
              <div className="mt-1.5 text-sm font-semibold text-ink-700">{poste}</div>
            )}
            <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
              {departement && <span className="tag-accent">{departement}</span>}
              <ContractTag value={typeContrat} />
              <StatusBadge s={emp.statut_jour} actif={!!emp.actif} />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="py-10 flex items-center justify-center">
            <Spinner />
          </div>
        ) : (
          <>
            {/* Coordonnées */}
            <div className="space-y-2 mb-5">
              <ContactRow
                icon={Mail}
                label="Email"
                value={email}
                href={email ? `mailto:${email}` : undefined}
                tone="blue"
              />
              <ContactRow
                icon={Phone}
                label="Téléphone"
                value={telephone}
                href={telephone ? `tel:${telephone}` : undefined}
                tone="emerald"
              />
              <ContactRow icon={MapPin} label="Adresse" value={adresse} tone="amber" />
            </div>

            {/* Régime de paie — dès qu'une affectation existe */}
            {regime && (
              <div
                className="relative panel overflow-hidden p-4 mb-5"
                style={{
                  background: 'linear-gradient(135deg, #FFFDF2 0%, #FFF8D6 100%)',
                  borderColor: '#F5C518',
                }}
              >
                <div className="flex items-start gap-3">
                  <div
                    className="h-10 w-10 rounded-md flex items-center justify-center shrink-0 shadow-flat"
                    style={{
                      background:
                        'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
                    }}
                  >
                    <Briefcase className="h-4 w-4 text-ink-900" strokeWidth={2.6} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="label-micro mb-0.5">Régime de paie</div>
                    {regime.code && (
                      <div className="font-mono text-[10px] font-bold text-accent-700 tracking-wider">
                        {regime.code}
                      </div>
                    )}
                    <div className="font-display text-base font-bold text-ink-900 leading-tight">
                      {regime.libelle || regime.nom || '—'}
                    </div>
                    {regime.description && (
                      <p className="text-[12px] text-ink-600 mt-1">
                        {regime.description}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Moyen de paiement (si renvoyé ) */}
            {mpLabel && (
              <div className="mb-5">
                <InfoRow icon={Wallet} label="Moyen de paiement" value={mpLabel} />
              </div>
            )}

            {/* Emploi du temps J-1 / J / J+1 */}
            <div className="mb-5">
              <div className="label-micro mb-2 flex items-center gap-1.5">
                <CalendarClock className="h-3 w-3 text-accent-600" />
                Emploi du temps · J-1 / J / J+1
              </div>
              {jours.length === 0 ? (
                <div className="rounded-md border border-ink-200 bg-white px-3 py-4 text-center text-xs text-ink-500">
                  Aucun emploi du temps disponible sur cette période.
                </div>
              ) : (
                <div className="space-y-2">
                  {jours.map((j) => (
                    <ScheduleRow key={j.date} day={j} isToday={j.date === todayIso} />
                  ))}
                </div>
              )}
            </div>

            {/* Pointage du jour */}
            {pointageToday && (
              <div className="mb-5 rounded-md border border-ink-200 bg-white p-3">
                <div className="label-micro mb-2 flex items-center gap-1.5">
                  <Clock className="h-3 w-3 text-accent-600" />
                  Pointage du jour
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <span className="inline-flex items-center gap-1.5 text-ink-900">
                    <LogIn className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="font-mono">
                      {pointageToday.arrivee ?? pointageToday.heure_arrivee ?? '—'}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-ink-900">
                    <LogOut className="h-3.5 w-3.5 text-rose-600" />
                    <span className="font-mono">
                      {pointageToday.depart ?? pointageToday.heure_depart ?? '—'}
                    </span>
                  </span>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <Button asChild variant="outline" size="sm">
                <Link to={`/app/employes/${emp.id}`}>
                  <ExternalLink className="h-3.5 w-3.5" />
                    Fiche complète
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link to={`/app/employes/${emp.id}/modifier`}>
                  <Briefcase className="h-3.5 w-3.5" />
                    Modifier la fiche
                </Link>
              </Button>

              <Button asChild variant="accent" size="sm">
                <Link to={`/app/badge?emp=${emp.id}`}>
                  <IdCard className="h-3.5 w-3.5" />
                    Badge
                </Link>
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

/* ════════ SUB-COMPONENTS spécifiques à la fiche (non présents dans Helper) ════════ */

function ScheduleRow({ day, isToday }: { day: SuiviJourDetail; isToday: boolean }) {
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
          {isToday && <span className="tag-accent">Aujourd'hui</span>}
        </div>
        <StatusBadge s={day.statut} actif />
      </div>
      <div className="mt-1.5 flex items-center gap-4 text-[12px]">
        <span className="text-ink-600">
          Prévu : <span className="font-mono text-ink-900">{prevu}</span>
        </span>
        <span className="inline-flex items-center gap-1 text-ink-600">
          <LogIn className="h-3 w-3 text-emerald-600" />
          <span className="font-mono text-ink-900">{day.heure_arrivee ?? '—'}</span>
        </span>
        <span className="inline-flex items-center gap-1 text-ink-600">
          <LogOut className="h-3 w-3 text-rose-600" />
          <span className="font-mono text-ink-900">{day.heure_depart ?? '—'}</span>
        </span>
        {typeof day.retard_min === 'number' && day.retard_min > 0 && (
          <span className="tag-danger">+{day.retard_min} min</span>
        )}
      </div>
    </div>
  )
}

function InfoRow({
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
        style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }}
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

function ContactRow({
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
        style={{ background: tones.bg, boxShadow: `0 2px 6px -1px ${tones.glow}` }}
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

function BigAvatar({ emp }: { emp: Emp }) {
  if (emp.photo_b64) {
    return (
      <img
        src={`data:image/png;base64,${emp.photo_b64}`}
        className="h-20 w-20 object-cover rounded-lg shadow-raise shrink-0"
        style={{ border: '3px solid #F5C518' }}
        alt=""
      />
    )
  }
  const init = `${(emp.prenom || ' ')[0]}${(emp.nom || ' ')[0]}`.toUpperCase()
  return (
    <div
      className="h-20 w-20 shrink-0 bg-white rounded-lg flex items-center justify-center font-display text-2xl font-bold text-ink-900 shadow-raise"
      style={{ border: '3px solid #F5C518' }}
    >
      {init || '?'}
    </div>
  )
}

function ContractTag({ value }: { value?: string }) {
  if (!value) return <span className="text-ink-400 text-[12px]">—</span>
  const meta =
    value === 'CDI'
      ? { cls: 'tag-accent', label: 'CDI' }
      : { cls: 'tag', label: value }
  return <span className={meta.cls}>{meta.label}</span>
}