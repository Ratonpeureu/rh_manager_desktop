import React, { useEffect, useMemo, useState } from 'react'
import {
  Radar,
  GitBranch,
  ArrowRight,
  ShieldAlert,
  UserX,
  Copy,
  Route,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { Select } from '@/components/ui/Field'
import {
  getCheminsVersPermission,
  type GrapheNoeud,
  type GrapheArete,
  type NoeudAtteignable,
  type CheminVersPermission,
} from '@/lib/api/gouvernance_and_bank'
import { metaOfType } from './GrapheSection'
import { tt } from '@/i18n/translate';

/* ═══════════════════════════════════════════════════════════════════
   Backend seul :
     rayon d'explosion  → fourni par le parent (GET /rayon-explosion)
     chemins            → GET /api/gouvernance/permission/{id}/chemins
   Les métadonnées affichées sont exactement les clés renvoyées par le
   backend (metadonnees aplaties) : aucune clé n'est attendue ni inventée.
   ═══════════════════════════════════════════════════════════════════ */

const DETAIL_STYLES = `
@keyframes nd-grow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes nd-in   { from { opacity:0; transform: translateY(6px);} to { opacity:1; transform:none; } }
.nd-bar  { transform-origin: left center; animation: nd-grow 420ms cubic-bezier(0.23,1,0.32,1) both; }
.nd-item { animation: nd-in 260ms cubic-bezier(0.23,1,0.32,1) both; }
`

const CLES_STRUCTURELLES = ['id', 'type', 'label', 'employe_id']

function formatValeur(v: any): string {
  if (v === null || v === undefined) return '—'
  if (typeof v === 'boolean') return v ? 'oui' : 'non'
  if (Array.isArray(v)) return v.length ? v.join(', ') : '—'
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

export function NoeudDetail({
  noeud,
  aretes,
  noeudsParId,
  onSelectNoeud,
  rayon,
  loadingRayon,
  profondeur,
  onProfondeurChange,
  estOrphelin = false,
}: {
  noeud: GrapheNoeud
  aretes: GrapheArete[]
  noeudsParId: Map<string, GrapheNoeud>
  onSelectNoeud: (id: string) => void
  rayon: NoeudAtteignable[]
  loadingRayon: boolean
  profondeur: string
  onProfondeurChange: (v: string) => void
  estOrphelin?: boolean
}) {
  const [chemins, setChemins] = useState<CheminVersPermission[]>([])
  const [loadingChemins, setLoadingChemins] = useState(false)
  const meta = metaOfType(noeud.type)

  /* ── Relations issues des arêtes backend ─────────────────────── */
  const relations = useMemo(() => {
    const out = aretes
      .filter((a) => a.source === noeud.id)
      .map((a) => ({ sens: 'sortante' as const, type: a.type, autre: a.cible }))
    const inc = aretes
      .filter((a) => a.cible === noeud.id)
      .map((a) => ({ sens: 'entrante' as const, type: a.type, autre: a.source }))
    return [...out, ...inc]
  }, [aretes, noeud.id])

  const metadonnees = useMemo(
    () => Object.entries(noeud).filter(([k]) => !CLES_STRUCTURELLES.includes(k)),
    [noeud],
  )

  /* ── Chemins (permissions uniquement) ────────────────────────── */
  useEffect(() => {
    let annule = false
    if (noeud.type !== 'permission') {
      setChemins([])
      return
    }
    ;(async () => {
      setLoadingChemins(true)
      try {
        const res = await getCheminsVersPermission(noeud.id)
        if (!annule) setChemins(Array.isArray(res) ? res : [])
      } catch (e: any) {
        if (!annule) toast.error(e?.message || tt("Erreur de chargement des chemins"))
      } finally {
        if (!annule) setLoadingChemins(false)
      }
    })()
    return () => {
      annule = true
    }
  }, [noeud.id, noeud.type])

  /* ── Regroupement par distance (valeurs backend) ─────────────── */
  const parDistance = useMemo(() => {
    const m = new Map<number, NoeudAtteignable[]>()
    rayon.forEach((n) => {
      const arr = m.get(n.distance) ?? []
      arr.push(n)
      m.set(n.distance, arr)
    })
    return Array.from(m.entries()).sort((a, b) => a[0] - b[0])
  }, [rayon])

  const maxParDistance = useMemo(
    () => parDistance.reduce((mx, [, l]) => Math.max(mx, l.length), 0),
    [parDistance],
  )

  const copierId = async () => {
    try {
      await navigator.clipboard.writeText(noeud.id)
      toast.success(tt("Identifiant copié"))
    } catch {
      toast.error(tt("Copie impossible"))
    }
  }

  return (
    <div className="space-y-4">
      <style>{DETAIL_STYLES}</style>

      {/* ═══ CARTE D'IDENTITÉ ═══════════════════════════════════ */}
      <section className="relative overflow-hidden rounded-2xl border border-ink-200/70 bg-paper shadow-raise animate-slide-up">
        <div
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            background: `radial-gradient(900px 180px at 0% 0%, ${meta.solid}2a 0%, transparent 60%)`,
          }}
        />
        <div className="relative p-5">
          <div className="flex items-start gap-4">
            <div
              className="shrink-0 w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-raise"
              style={{ background: meta.gradient, boxShadow: `0 12px 24px -10px ${meta.solid}90` }}
            >
              <meta.Icon className="w-7 h-7" strokeWidth={2.2} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider"
                  style={{ background: meta.bg, color: meta.text }}
                >
                  {meta.label}
                </span>
                {estOrphelin && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-100 text-[10px] font-black uppercase tracking-wider text-red-700">
                    <UserX className="w-3 h-3" /> orphelin
                  </span>
                )}
                {noeud.employe_id && (
                  <span className="text-[11px] text-ink-500 font-mono truncate">{tt("emp · {{employe_id}}", { employe_id: noeud.employe_id })}</span>
                )}
              </div>
              <h2 className="mt-1.5 text-xl font-black text-ink-900 tracking-tight truncate">
                {noeud.label}
              </h2>
              <button
                type="button"
                onClick={copierId}
                className="mt-1 inline-flex items-center gap-1.5 font-mono text-[11px] text-ink-500 hover:text-ink-900 transition-colors duration-150"
              >
                <Copy className="w-3 h-3" />
                <span className="truncate max-w-[220px]">{noeud.id}</span>
              </button>
            </div>
          </div>

          {/* Compteurs */}
          <div className="mt-4 grid grid-cols-3 gap-2">
            <MiniStat label={tt("Relations")} value={relations.length} solid="#64748B" />
            <MiniStat label={tt("Atteignables")} value={rayon.length} solid={meta.solid} />
            <MiniStat
              label={tt("Sauts max")}
              value={parDistance.length ? parDistance[parDistance.length - 1][0] : 0}
              solid="#F59E0B"
            />
          </div>

          {/* Métadonnées backend */}
          {metadonnees.length > 0 && (
            <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2 border-t border-ink-200/60 pt-4">
              {metadonnees.map(([k, v], i) => (
                <div
                  key={k}
                  className="nd-item flex items-baseline justify-between gap-3"
                  style={{ animationDelay: `${i * 25}ms` }}
                >
                  <dt className="text-[10px] uppercase tracking-[.14em] text-ink-500 font-semibold truncate">
                    {k}
                  </dt>
                  <dd className="text-xs font-mono font-semibold text-ink-900 text-end break-all">
                    {formatValeur(v)}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>

      {/* ═══ RAYON D'EXPLOSION ══════════════════════════════════ */}
      <section className="relative overflow-hidden rounded-2xl border border-ink-200/70 bg-paper shadow-raise animate-slide-up">
        <div className="flex flex-wrap items-center gap-2 px-4 py-3 border-b border-ink-200/60 bg-ink-50/60">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
            style={{ background: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)' }}
          >
            <Radar className={`w-4 h-4 ${loadingRayon ? 'animate-spin' : ''}`} strokeWidth={2.4} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[10px] uppercase tracking-[.14em] text-ink-500 font-semibold">{tt("Rayon d'explosion")}</p>
            <p className="text-sm font-bold text-ink-900">
              {loadingRayon ? tt("Calcul…") : tt("{{length}} nœud(s) atteignable(s)", { length: rayon.length })}
            </p>
          </div>
          <Select
            value={profondeur}
            onChange={(event) => onProfondeurChange(event.target.value)}
            className="w-auto"
            aria-label={tt("Profondeur")}
          >
            {['1', '2', '3', '4', '5'].map((p) => (
              <option key={p} value={p}>{tt("Profondeur {{p}}", { p })}</option>
            ))}
          </Select>
        </div>

        {parDistance.length === 0 ? (
          <p className="px-4 py-6 text-sm text-ink-500">
            {loadingRayon
              ? tt("Propagation en cours…")
              : tt("Aucun nœud atteignable depuis ce nœud.")}
          </p>
        ) : (
          <div className="divide-y divide-ink-150 max-h-[320px] overflow-y-auto">
            {parDistance.map(([distance, noeuds], di) => (
              <div key={distance} className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-ink-900 text-white text-[11px] font-black tabular-nums">
                    {distance}
                  </span>
                  <span className="text-[10px] uppercase tracking-[.14em] text-ink-500 font-semibold">{tt("saut(s)", { count: distance })}</span>
                  <span className="ms-auto text-xs font-black text-ink-900 tabular-nums">
                    {noeuds.length}
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-ink-100 overflow-hidden">
                  <span
                    className="nd-bar block h-full rounded-full"
                    style={{
                      width: `${maxParDistance ? (noeuds.length / maxParDistance) * 100 : 0}%`,
                      background: 'linear-gradient(90deg, #F5C518 0%, #D9A60D 100%)',
                      animationDelay: `${di * 70}ms`,
                    }}
                  />
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {noeuds.map((n, i) => {
                    const m = metaOfType(n.type)
                    return (
                      <button
                        key={n.node_id}
                        type="button"
                        onClick={() => onSelectNoeud(n.node_id)}
                        title={`${m.label} · ${n.node_id}`}
                        className="nd-item inline-flex items-center gap-1.5 rounded-full border border-ink-200 bg-paper px-2.5 py-1 text-[11px] font-semibold text-ink-800 max-w-[220px] hover:border-ink-300 hover:shadow-raise transition-shadow duration-150"
                        style={{ animationDelay: `${Math.min(i * 18, 300)}ms` }}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ background: m.solid }}
                        />
                        <span className="truncate">{n.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ═══ RELATIONS ══════════════════════════════════════════ */}
      <section className="relative overflow-hidden rounded-2xl border border-ink-200/70 bg-paper shadow-raise animate-slide-up">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-ink-200/60 bg-ink-50/60">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
            style={{ background: 'linear-gradient(135deg, #94A3B8 0%, #475569 100%)' }}
          >
            <GitBranch className="w-4 h-4" strokeWidth={2.4} />
          </div>
          <div className="flex-1">
            <p className="text-[10px] uppercase tracking-[.14em] text-ink-500 font-semibold">{tt("Relations directes")}</p>
            <p className="text-sm font-bold text-ink-900">{tt("{{length}} lien(s)", { length: relations.length })}</p>
          </div>
        </div>

        {relations.length === 0 ? (
          <p className="px-4 py-6 text-sm text-ink-500">{tt("Aucune relation renvoyée pour ce nœud.")}</p>
        ) : (
          <ul className="max-h-[300px] overflow-y-auto divide-y divide-ink-150">
            {relations.map((r, i) => {
              const autre = noeudsParId.get(r.autre)
              const m = metaOfType(autre?.type)
              return (
                <li key={`${r.type}-${r.autre}-${i}`}>
                  <button
                    type="button"
                    onClick={() => onSelectNoeud(r.autre)}
                    className="nd-item w-full px-4 py-2.5 flex items-center gap-3 text-start hover:bg-ink-50 transition-colors duration-150"
                    style={{ animationDelay: `${Math.min(i * 20, 320)}ms` }}
                  >
                    <span
                      className="shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-white"
                      style={{ background: m.gradient }}
                    >
                      <m.Icon className="w-3.5 h-3.5" strokeWidth={2.4} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-ink-900 truncate">
                        {autre?.label || r.autre}
                      </span>
                      <span className="mt-0.5 flex items-center gap-1 text-[10px] uppercase tracking-[.12em] text-ink-500 font-semibold">
                        <ArrowRight
                          className={`w-3 h-3 ${r.sens === 'entrante' ? 'rotate-180' : ''}`}
                        />
                        {r.type}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {/* ═══ CHEMINS (permissions) ══════════════════════════════ */}
      {noeud.type === 'permission' && (
        <section className="relative overflow-hidden rounded-2xl border border-ink-200/70 bg-paper shadow-raise animate-slide-up">
          <div className="flex items-center gap-2 px-4 py-3 border-b border-ink-200/60 bg-ink-50/60">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
              style={{ background: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)' }}
            >
              <ShieldAlert className="w-4 h-4" strokeWidth={2.4} />
            </div>
            <div className="flex-1">
              <p className="text-[10px] uppercase tracking-[.14em] text-ink-500 font-semibold">{tt("Comment ce droit est obtenu")}</p>
              <p className="text-sm font-bold text-ink-900">
                {loadingChemins ? tt("Chargement…") : tt("{{length}} chemin(s)", { length: chemins.length })}
              </p>
            </div>
          </div>

          {chemins.length === 0 ? (
            <p className="px-4 py-6 text-sm text-ink-500">
              {loadingChemins
                ? tt("Analyse des chemins…")
                : tt("Aucun chemin renvoyé pour cette permission.")}
            </p>
          ) : (
            <ul className="max-h-[360px] overflow-y-auto divide-y divide-ink-150">
              {chemins.map((c, ci) => (
                <li
                  key={`${c.identite_id}-${ci}`}
                  className="nd-item px-4 py-3"
                  style={{ animationDelay: `${ci * 40}ms` }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectNoeud(c.identite_id)}
                      className="text-sm font-bold text-ink-900 hover:text-accent-700 transition-colors duration-150 truncate"
                    >
                      {c.identite_label}
                    </button>
                    <span className="inline-flex items-center gap-1 shrink-0 rounded-full bg-ink-100 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-ink-600">
                      <Route className="w-3 h-3" />{tt("{{count}} saut(s)", { count: c.longueur })}</span>
                  </div>
                  <ol className="mt-2.5 relative ps-3">
                    <span className="absolute start-[5px] top-2 bottom-2 w-px bg-ink-200" />
                    {c.chemin.map((etape, i) => {
                      const m = metaOfType(etape.type)
                      return (
                        <li
                          key={`${etape.node_id}-${i}`}
                          className="nd-item relative flex items-center gap-2 py-1"
                          style={{ animationDelay: `${ci * 40 + i * 50}ms` }}
                        >
                          <span
                            className="absolute -start-3 w-2.5 h-2.5 rounded-full ring-2 ring-paper"
                            style={{ background: m.solid }}
                          />
                          <button
                            type="button"
                            onClick={() => onSelectNoeud(etape.node_id)}
                            className="ms-1 min-w-0 flex items-center gap-2 text-start"
                          >
                            <span className="text-xs font-semibold text-ink-900 truncate max-w-[180px]">
                              {etape.label}
                            </span>
                            <span
                              className="shrink-0 px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider"
                              style={{ background: m.bg, color: m.text }}
                            >
                              {m.label}
                            </span>
                          </button>
                        </li>
                      )
                    })}
                  </ol>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  )
}

/* ─── Mini compteur ───────────────────────────────────────────────── */
function MiniStat({
  label,
  value,
  solid,
}: {
  label: string
  value: number
  solid: string
}) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-ink-200/60 bg-paper px-3 py-2">
      <p className="text-[9px] uppercase tracking-[.14em] text-ink-500 font-semibold truncate">
        {label}
      </p>
      <p className="mt-0.5 text-xl font-black text-ink-900 leading-none tabular-nums">
        {value}
      </p>
      <span
        className="absolute start-0 end-0 bottom-0 h-0.5"
        style={{ background: solid, opacity: 0.8 }}
      />
    </div>
  )
}