import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  Gauge,
  RefreshCw,
  ShieldAlert,
  Coins,
  Clock,
  ReceiptText,
  Network,
  ClipboardList,
  UserX,
  TrendingDown,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/Helper'
import {
  getDashboardGouvernance,
  type DashboardGouvernance,
  type AccesOrphelinItem,
  type LicenceInactiveItem,
} from '@/lib/api/gouvernance_and_bank'
import { GrapheSection } from './GrapheSection'
import { RegistreAccesSection } from './RegistreAccesSection'
import { LicencesSection } from './LicencesSection'
import type { GouvernanceTab } from '@/pages/GouvernancePage' 
/* Backend seul : GET /api/gouvernance/dashboard
   Les compteurs, l'économie totale et le détail des licences sont calculés et
   renvoyés par le serveur. Aucun total, aucun pourcentage, aucun tri métier
   n'est recalculé ici : les largeurs de barres ne sont qu'un rendu visuel des
   valeurs brutes (flex-grow), jamais une donnée affichée.
   Les sections Graphe / Registre / Licences sont montées directement dans la
   page (plus d'onglets) et appellent chacune leurs propres routes. */

const ANCRES = [
  { id: 'gouv-orphelins', label: 'Accès orphelins', Icon: ShieldAlert },
  { id: 'gouv-licences-detail', label: 'Licences', Icon: ReceiptText },
  { id: 'gouv-graphe', label: "Graphe d'accès", Icon: Network },
  { id: 'gouv-registre', label: 'Registre', Icon: ClipboardList },
] as const

export function DashboardGouvernanceSection({
  onChangerOnglet,
}: { onChangerOnglet?: (onglet: GouvernanceTab) => void } = {}) {
  const [data, setData] = useState<DashboardGouvernance | null>(null)
  const [loading, setLoading] = useState(true)
  const [ancreActive, setAncreActive] = useState<string>('gouv-orphelins')

  const load = async () => {
    setLoading(true)
    try {
      setData(await getDashboardGouvernance())
    } catch (e: any) {
      toast.error(e?.message || 'Erreur de chargement du tableau de bord')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  /* Ancres : simple surbrillance de repère, aucun montage/démontage. */
  useEffect(() => {
    const cibles = ANCRES.map((a) => document.getElementById(a.id)).filter(
      Boolean,
    ) as HTMLElement[]
    if (cibles.length === 0) return
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
        if (visible) setAncreActive(visible.target.id)
      },
      { rootMargin: '-96px 0px -60% 0px', threshold: 0 },
    )
    cibles.forEach((c) => obs.observe(c))
    return () => obs.disconnect()
  }, [data])

  const allerA = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const today = useMemo(
    () =>
      new Date().toLocaleDateString('fr-FR', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      }),
    [],
  )

  return (
    <div className="space-y-8">
      {/* ═══ HERO HEADER ═══════════════════════════════════════════ */}
      <header className="relative overflow-hidden rounded-2xl border border-ink-200/70 bg-paper shadow-raise">
        <div className="pointer-events-none absolute inset-0 bg-dotted opacity-40" />
        <div className="relative px-6 sm:px-8 py-6 sm:py-7 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-ink-900 text-white text-[10px] font-bold uppercase tracking-[.16em] shadow-raise mb-3">
              <span className="w-1.5 h-1.5 rounded-full bg-accent-400" />
              Gouvernance IT · Direction
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-ink-900 tracking-tight leading-tight">
              Accès &amp; risques,
              <span className="relative inline-block ml-2">
                <span className="relative z-10 capitalize">{today}</span>
                <span className="absolute left-0 right-0 bottom-1 h-2 rounded-sm bg-accent-400/60" />
              </span>
            </h1>
            <p className="mt-2 text-sm text-ink-500 max-w-xl">
              Accès orphelins, économies de licences, retards d'offboarding et
              graphe d'accès — tous calculés .
            </p>
          </div>
          <Button variant="outline" onClick={load} disabled={loading}>
            <RefreshCw
              className={`w-4 h-4 mr-1.5 ${loading ? 'animate-spin' : ''}`}
            />
            Rafraîchir
          </Button>
        </div>
      </header>

      {/* ═══ KPI GRID ══════════════════════════════════════════════ */}
      {loading && !data ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <Skel key={i} h="h-32" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            label="Accès orphelins"
            value={data?.nb_acces_orphelins ?? 0}
            sub="comptes encore actifs"
            Icon={ShieldAlert}
            solid="#EF4444"
            onClick={() => allerA('gouv-orphelins')}
          />
          <KpiCard
            label="Économie licences / mois"
            value={data?.economie_licences_potentielle_mensuelle_fcfa ?? 0}
            sub="FCFA récupérables"
            Icon={Coins}
            solid="#10B981"
            onClick={() => allerA('gouv-licences-detail')}
          />
          <KpiCard
            label="Offboarding en retard"
            value={data?.nb_taches_offboarding_en_retard ?? 0}
            sub="tâches non complétées"
            Icon={Clock}
            solid="#F59E0B"
            onClick={() => allerA('gouv-registre')}
          />
          <KpiCard
            label="Outils suivis"
            value={data?.detail_licences.length ?? 0}
            sub="lignes de licences"
            Icon={ReceiptText}
            solid="#1F2937"
            onClick={() => allerA('gouv-licences-detail')}
          />
        </div>
      )}

      {/* ═══ REPÈRES (navigation interne, pas des onglets) ═════════ */}
      <nav
        className="sticky top-2 z-20 flex flex-wrap items-center gap-1.5 rounded-2xl border border-ink-200/70 bg-paper/90 backdrop-blur p-1.5 shadow-raise"
        aria-label="Repères de la page gouvernance"
      >
        {ANCRES.map(({ id, label, Icon }) => {
          const actif = id === ancreActive
          return (
            <button
              key={id}
              type="button"
              onClick={() => allerA(id)}
              className={`inline-flex items-center gap-2 px-3.5 h-9 rounded-xl text-xs font-semibold transition-colors duration-150 ${
                actif
                  ? 'bg-ink-900 text-white shadow-raise'
                  : 'text-ink-600 hover:bg-ink-100 hover:text-ink-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" strokeWidth={2.4} />
              {label}
            </button>
          )
        })}
      </nav>

      {!data && !loading && (
        <EmptyState
          icon={Gauge}
          title="Aucune donnée"
          text="Aucun tableau de bord."
        />
      )}

      {/* ═══ ACCÈS ORPHELINS — deck de cartes ══════════════════════ */}
      <section id="gouv-orphelins" className="scroll-mt-24">
        <SectionTitle
          Icon={ShieldAlert}
          titre="Accès orphelins"
          compte={data?.acces_orphelins.length}
          texte="Comptes encore actifs sur un outil alors que l'employé est marqué parti."
        />
        {loading && !data ? (
          <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skel key={i} h="h-28" />
            ))}
          </div>
        ) : !data || data.acces_orphelins.length === 0 ? (
          <div className="rounded-2xl border border-ink-200/70 bg-paper px-6 py-8 text-center shadow-raise">
            <p className="text-sm font-semibold text-ink-900">
              Aucun accès orphelin renvoyé.
            </p>
            <p className="mt-1 text-xs text-ink-500">
              Rien à révoquer.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
            {data.acces_orphelins.map((row) => (
              <OrphelinCard key={row.acces_id} row={row} />
            ))}
          </div>
        )}
      </section>

      {/* ═══ DÉTAIL DES LICENCES — cartes + barre segmentée ════════ */}
      <section id="gouv-licences-detail" className="scroll-mt-24">
        <SectionTitle
          Icon={ReceiptText}
          titre="Détail des licences"
          compte={data?.detail_licences.length}
          texte="Licences payées, réellement utilisées et inactives, par outil."
        />
        {loading && !data ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {[0, 1].map((i) => (
              <Skel key={i} h="h-40" />
            ))}
          </div>
        ) : !data || data.detail_licences.length === 0 ? (
          <div className="rounded-2xl border border-ink-200/70 bg-paper px-6 py-8 text-center shadow-raise">
            <p className="text-sm font-semibold text-ink-900">
              Aucune licence renvoyée.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {data.detail_licences.map((lic) => (
              <LicenceCard key={lic.outil_nom} lic={lic} />
            ))}
          </div>
        )}
      </section>

      {/* ═══ GRAPHE D'ACCÈS (monté directement) ════════════════════ */}
      <section id="gouv-graphe" className="scroll-mt-24">
        <SectionTitle
          Icon={Network}
          titre="Graphe d'accès"
          texte="Constellation des identités, applications, groupes et permissions."
        />
        <GrapheSection
          embedded
          onOuvrirConnecteurs={
            onChangerOnglet ? () => onChangerOnglet('connecteurs') : undefined
          }
        />
      </section>

      {/* ═══ REGISTRE (monté directement) ══════════════════════════ */}
      <section id="gouv-registre" className="scroll-mt-24">
        <SectionTitle
          Icon={ClipboardList}
          titre="Registre des accès"
          texte="Octrois, révocations et checklists d'offboarding par employé."
        />
        <RegistreAccesSection embedded />
      </section>

      {/* ═══ LICENCES (vue complète, montée directement) ═══════════ */}
      <section className="scroll-mt-24">
        <LicencesSection embedded />
      </section>
    </div>
  )
}

/* ─── Sous-composants de présentation ──────────────────────────── */

function SectionTitle({
  Icon,
  titre,
  texte,
  compte,
}: {
  Icon: any
  titre: string
  texte?: string
  compte?: number
}) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink-900 text-white shadow-raise">
        <Icon className="h-4 w-4" strokeWidth={2.4} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-xl text-ink-900">{titre}</h2>
          {typeof compte === 'number' && <span className="tag">{compte}</span>}
        </div>
        {texte && <p className="mt-0.5 text-xs text-ink-500">{texte}</p>}
      </div>
    </div>
  )
}

function OrphelinCard({ row }: { row: AccesOrphelinItem }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-ink-200/70 bg-paper p-5 shadow-raise transition-transform transition-shadow duration-200 hover:-translate-y-0.5 hover:shadow-raise-lg">
      <span className="absolute left-0 top-0 bottom-0 w-1 bg-red-500" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-base font-bold text-ink-900">
            {row.employe_nom}
          </p>
          <p className="mt-0.5 truncate text-xs text-ink-600">{row.outil_nom}</p>
        </div>
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
          <UserX className="h-4 w-4" strokeWidth={2.4} />
        </span>
      </div>
      <div className="mt-auto flex items-center justify-between gap-2 pt-4">
        <span className="label-micro text-ink-500">
          Octroyé le{' '}
          <span className="font-mono text-ink-700">{row.date_octroi}</span>
        </span>
        <span className="tag-danger shrink-0">orphelin</span>
      </div>
    </article>
  )
}

function LicenceCard({ lic }: { lic: LicenceInactiveItem }) {
  /* flex-grow = rendu visuel direct des valeurs backend, aucune valeur dérivée
     n'est calculée ni affichée. */
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-ink-200/70 bg-paper shadow-raise">
      <div className="flex items-start justify-between gap-4 px-5 pt-5">
        <div className="min-w-0">
          <h3 className="truncate text-base font-bold text-ink-900">
            {lic.outil_nom}
          </h3>
          <p className="mt-0.5 text-[11px] uppercase tracking-[.14em] text-ink-500 font-semibold">
            Licences
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
            <TrendingDown className="h-3 w-3" strokeWidth={2.6} />
            Économie / mois
          </p>
          <p className="mt-0.5 font-mono text-xl font-black tabular-nums text-ink-900">
            {lic.economie_potentielle_mensuelle_fcfa}
          </p>
          <p className="text-[10px] text-ink-500">FCFA</p>
        </div>
      </div>

      <div className="px-5 pt-4">
        <div className="flex h-2.5 overflow-hidden rounded-full bg-ink-150">
          <span
            className="bg-emerald-500"
            style={{ flexGrow: lic.nb_utilisees, flexBasis: 0 }}
          />
          <span
            className="bg-red-500"
            style={{ flexGrow: lic.nb_inactives, flexBasis: 0 }}
          />
        </div>
      </div>

      <dl className="mt-auto grid grid-cols-3 divide-x divide-ink-150 border-t border-ink-150 mt-4">
        <Stat label="Payées" value={lic.nb_payees} />
        <Stat label="Utilisées" value={lic.nb_utilisees} tone="text-emerald-700" />
        <Stat label="Inactives" value={lic.nb_inactives} tone="text-red-600" />
      </dl>
    </article>
  )
}

function Stat({
  label,
  value,
  tone = 'text-ink-900',
}: {
  label: string
  value: number
  tone?: string
}) {
  return (
    <div className="px-4 py-3">
      <dt className="label-micro text-ink-500">{label}</dt>
      <dd className={`mt-1 font-mono text-lg font-bold tabular-nums ${tone}`}>
        {value}
      </dd>
    </div>
  )
}

function KpiCard({
  label,
  value,
  sub,
  Icon,
  solid,
  onClick,
}: {
  label: string
  value: number | string
  sub?: string
  Icon: any
  solid: string
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative w-full overflow-hidden rounded-2xl border border-ink-200/70 bg-paper p-5 text-left shadow-raise transition-transform transition-shadow duration-200 hover:-translate-y-0.5 hover:shadow-raise-lg"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[.14em] text-ink-500">
            {label}
          </p>
          <p className="mt-2 text-4xl font-black leading-none tracking-tight tabular-nums text-ink-900">
            {value}
          </p>
          {sub && <p className="mt-1.5 text-xs text-ink-500">{sub}</p>}
        </div>
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white"
          style={{ background: solid }}
        >
          <Icon className="h-5 w-5" strokeWidth={2.4} />
        </span>
      </div>
      <span
        className="absolute bottom-0 left-0 right-0 h-1"
        style={{ background: solid }}
      />
    </button>
  )
}

function Skel({ h = 'h-10', cls = '' }: { h?: string; cls?: string }) {
  return <div className={`${h} ${cls} rounded-2xl bg-ink-100/70 animate-shimmer`} />
}