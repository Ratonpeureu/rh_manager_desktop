import React, { useEffect, useMemo, useState } from 'react'
import { Video, Search, Calendar as CalendarIcon, Clock, PlayCircle, Crown, VideoOff } from 'lucide-react'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

type Filter = 'all' | 'mine' | 'today'
type Tone = 'success' | 'danger' | 'neutral'

/* ═══════════════ PRIMITIVES (inline) ═══════════════ */
function Badge({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  const map: Record<Tone, string> = {
    success: 'bg-emerald-100 text-emerald-800',
    danger: 'bg-red-100 text-red-700',
    neutral: 'bg-stone-100 text-stone-600',
  }
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${map[tone]}`}>
      {label}
    </span>
  )
}

function Skeleton({ height }: { height: string }) {
  return <div className={`w-full animate-pulse rounded-xl bg-stone-100 ${height}`} />
}

function EmptyState({ title, description, icon }: { title: string; description: string; icon: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-stone-100 text-stone-400">{icon}</div>
      <h3 className="font-semibold text-stone-800">{title}</h3>
      <p className="mt-1 max-w-xs text-sm text-stone-500">{description}</p>
    </div>
  )
}

/* ═══════════════ DONNÉES DÉMO ═══════════════ */
const now = new Date()
const todayAt = (h: number, m = 0) => {
  const d = new Date(now)
  d.setHours(h, m, 0, 0)
  return d.toISOString()
}
const inDays = (days: number, h = 10) => {
  const d = new Date(now)
  d.setDate(d.getDate() + days)
  d.setHours(h, 0, 0, 0)
  return d.toISOString()
}

const DEMO_MEETS: any[] = [
  {
    id: 'm1', titre: 'Point hebdomadaire équipe Produit', status: 'planned',
    scheduled_at: todayAt(14, 30), duration_min: 45, is_moderator: true,
    participants: ['Alice Martin', 'Bruno Petit', 'Chloé Roux', 'David Nguyen', 'Emma Leroy', 'Farid Benali'],
  },
  {
    id: 'm2', titre: 'Revue de sprint', status: 'active',
    scheduled_at: todayAt(11, 0), duration_min: 60, is_moderator: false,
    participants: ['Alice Martin', 'Bruno Petit', 'Chloé Roux'],
  },
  {
    id: 'm3', titre: 'Entretien annuel — Service RH', status: 'planned',
    scheduled_at: inDays(2, 9), duration_min: 30, is_moderator: true,
    participants: ['Sophie Durand'],
  },
  {
    id: 'm4', titre: 'Rétrospective trimestrielle', status: 'ended',
    scheduled_at: inDays(-3, 16), duration_min: 90, is_moderator: false,
    participants: ['Alice Martin', 'Bruno Petit'],
  },
]

/* ═══════════════ PAGE ═══════════════ */
export function Reunions() {
  const [meets, setMeets] = useState<any[] | null>(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')

  useEffect(() => {
    const t = setTimeout(() => setMeets(DEMO_MEETS), 500)
    return () => clearTimeout(t)
  }, [])

  const stats = useMemo(() => {
    if (!meets) return { total: 0, planned: 0, today: 0, moderating: 0 }
    const todayStr = new Date().toDateString()
    return {
      total: meets.length,
      planned: meets.filter((m) => m.status === 'planned').length,
      today: meets.filter((m) => m.scheduled_at && new Date(m.scheduled_at).toDateString() === todayStr).length,
      moderating: meets.filter((m) => m.is_moderator).length,
    }
  }, [meets])

  const filtered = useMemo(() => {
    if (!meets) return []
    const q = search.trim().toLowerCase()
    const todayStr = new Date().toDateString()
    return meets.filter((m) => {
      if (filter === 'mine' && !m.is_moderator) return false
      if (filter === 'today' && (!m.scheduled_at || new Date(m.scheduled_at).toDateString() !== todayStr)) return false
      if (q && !(m.titre || '').toLowerCase().includes(q)) return false
      return true
    })
  }, [meets, filter, search])

  const handleJoin = (m: any) => {
    // démo : remplacez par votre logique d'appel
    console.log('Rejoindre la réunion', m.id)
  }

  return (
    <div className="min-h-screen w-full bg-stone-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">{tt("Réunions")}</h1>
          <p className="mt-1 text-sm text-stone-500">
            {meets ? tt("{{count}} planifiée(s)", { count: stats.planned }) : ''}
          </p>
        </header>

        {/* Stats */}
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatPill label={tt("Total")} value={stats.total} gradient="linear-gradient(135deg, #1F2937 0%, #0B0B0B 100%)" solid="#1F2937" loading={!meets} />
          <StatPill label={tt("Planifiées")} value={stats.planned} gradient="linear-gradient(135deg, #34D399 0%, #059669 100%)" solid="#10B981" loading={!meets} />
          <StatPill label={tt("Aujourd'hui")} value={stats.today} gradient="linear-gradient(135deg, #FBBF24 0%, #D97706 100%)" solid="#F59E0B" loading={!meets} />
          <StatPill label={tt("Vous modérez")} value={stats.moderating} gradient="linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)" solid="#F5C518" loading={!meets} accent />
        </div>

        {/* Filter + Search */}
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] max-w-md flex-1">
            <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tt("Rechercher une réunion…")}
              className="block w-full rounded-lg border border-stone-300 bg-white py-2 ps-9 pe-3 text-sm text-stone-900 outline-none transition-colors focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
            />
          </div>
          <div className="inline-flex rounded-lg border border-stone-200 bg-white p-1 shadow-sm">
            {(['all', 'mine', 'today'] as Filter[]).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`h-8 rounded-md px-3 text-xs font-semibold transition-colors ${filter === f ? 'text-stone-900' : 'text-stone-500 hover:text-stone-700'}`}
                style={
                  filter === f
                    ? { background: 'linear-gradient(180deg, #FFE26B 0%, #F5C518 100%)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.6)' }
                    : undefined
                }
              >
                {f === 'all' ? tt("Toutes") : f === 'mine' ? tt("Mes réunions") : tt("Aujourd'hui")}
              </button>
            ))}
          </div>
        </div>

        {/* List */}
        {meets === null ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} height="h-40" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <Panel>
            <EmptyState
              title={search ? tt("Aucun résultat") : tt("Aucune réunion")}
              description={search ? tt("Affinez votre recherche.") : tt("Vous serez prévenu dès qu'une réunion est planifiée.")}
              icon={<VideoOff className="h-7 w-7" />}
            />
          </Panel>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filtered.map((m, i) => (
              <MeetCard key={m.id} meet={m} onJoin={() => handleJoin(m)} delay={i * 60} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function StatPill({
  label, value, gradient, solid, loading, accent,
}: { label: string; value: number; gradient: string; solid: string; loading: boolean; accent?: boolean }) {
  return (
    <div className="group relative overflow-hidden rounded-xl border border-stone-200 bg-white p-4 transition-all hover:-translate-y-0.5 hover:shadow-lg">
      <div
        className="pointer-events-none absolute -end-10 -top-10 h-32 w-32 rounded-full opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100"
        style={{ background: `radial-gradient(circle, ${solid}55 0%, transparent 70%)` }}
      />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">{label}</p>
          <p className={`mt-2 font-bold leading-none tabular-nums ${value === 0 ? 'text-2xl text-stone-400' : 'text-3xl text-stone-900'}`}>
            {loading ? '—' : value === 0 ? tt("Aucun") : value}
          </p>
        </div>
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white shadow"
          style={{ background: gradient, boxShadow: `0 6px 16px -4px ${solid}80` }}
        >
          {accent ? <Crown className="h-5 w-5" strokeWidth={2.4} /> : <Video className="h-5 w-5" strokeWidth={2.4} />}
        </div>
      </div>
      <div className="absolute bottom-0 start-0 end-0 h-0.5 opacity-70" style={{ background: gradient }} />
    </div>
  )
}

function MeetCard({ meet, onJoin, delay }: { meet: any; onJoin: () => void; delay: number }) {
  const statusTone: Tone = meet.status === 'planned' ? 'success' : meet.status === 'active' ? 'danger' : 'neutral'
  const statusLabel =
    meet.status === 'planned' ? 'Planifiée' : meet.status === 'active' ? 'En direct' : meet.status === 'ended' ? 'Terminée' : meet.status
  const canJoin = meet.status === 'planned' || meet.status === 'active'
  const participants: string[] = meet.participants || []

  return (
    <article
      className="flex animate-slide-up flex-col rounded-xl border border-stone-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'both' }}
    >
      <header className="mb-3 flex items-start gap-3">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-stone-900 shadow"
          style={{
            background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.6), 0 2px 8px -2px rgba(245,197,24,0.4)',
          }}
        >
          <Video className="h-5 w-5" strokeWidth={2.4} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <Badge label={statusLabel} tone={statusTone} />
            {meet.is_moderator && (
              <span
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-stone-900"
                style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }}
              >
                <Crown className="h-2.5 w-2.5" strokeWidth={3} />{" "}{tt("Modérateur")}</span>
            )}
          </div>
          <h3 className="truncate text-xl font-bold leading-tight text-stone-900">{meet.titre}</h3>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-stone-500">
            <span className="inline-flex items-center gap-1">
              <CalendarIcon className="h-3 w-3" />
              {meet.scheduled_at ? fmtDate(meet.scheduled_at) : tt("Non planifiée")}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {meet.duration_min} min
            </span>
          </div>
        </div>
      </header>

      {participants.length > 0 && (
        <div className="mb-4 flex items-center gap-2">
          <div className="flex -space-x-2 rtl:space-x-reverse">
            {participants.slice(0, 5).map((pid, idx) => (
              <div
                key={idx}
                title={pid}
                className="flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold text-stone-900 shadow ring-2 ring-white"
                style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }}
              >
                {pid.slice(0, 2).toUpperCase()}
              </div>
            ))}
            {participants.length > 5 && (
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-stone-100 text-[10px] font-bold text-stone-700 ring-2 ring-white">
                +{participants.length - 5}
              </div>
            )}
          </div>
          <span className="ms-1 text-[11px] text-stone-500">{tt("{{count}} invité(s)", { count: participants.length })}</span>
        </div>
      )}

      <button
        onClick={onJoin}
        disabled={!canJoin}
        className={
          canJoin
            ? 'mt-auto inline-flex w-full items-center justify-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-stone-900 transition-colors hover:bg-amber-500'
            : 'mt-auto inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-700 opacity-60'
        }
      >
        {canJoin ? <PlayCircle className="h-4 w-4" strokeWidth={2.4} /> : null}
        {canJoin ? tt("Rejoindre") : tt("Terminée")}
      </button>
    </article>
  )
}

function Panel({ children }: { children: React.ReactNode }) {
  return <div className="rounded-xl border border-stone-200 bg-white shadow-sm">{children}</div>
}

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleString(appLocale(), {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}