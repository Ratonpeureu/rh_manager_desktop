import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  Network,
  RefreshCw,
  Search,
  ZoomIn,
  ZoomOut,
  Crosshair,
  Users,
  AppWindow,
  Boxes,
  KeyRound,
  Link2,
  Laptop,
  Circle,
  Radar,
  ShieldOff,
  Plug,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Field'
import { PageHeader, EmptyState } from '@/components/Helper'
import { ApiError } from '@/lib/api'
import {
  getGrapheComplet,
  getNoeudsOrphelinsGraphe,
  getRayonExplosion,
  listerConnecteurs,
  type GrapheComplet,
  type GrapheNoeud,
  type NoeudAtteignable,
  type NoeudOrphelin,
  type EtatConnecteurs, 
} from '@/lib/api/gouvernance_and_bank'
import { NoeudDetail } from './NoeudDetail'
import { tt } from '@/i18n/translate';

/* ═══════════════════════════════════════════════════════════════════
   Backend seul :
     GET /api/gouvernance/graphe                          → noeuds + aretes
     GET /api/gouvernance/orphelins                       → identités orphelines
     GET /api/gouvernance/identite/{id}/rayon-explosion   → propagation
   Aucun score, aucune distance, aucun chemin n'est calculé côté front :
   la disposition visuelle est la seule chose produite ici.

   /graphe est protégée par require_it_admin côté backend : un 403 est donc
   un refus d'autorisation, PAS un graphe vide — il est rendu comme tel, et
   il ne doit pas empêcher le chargement des orphelins (d'où allSettled).
   ═══════════════════════════════════════════════════════════════════ */

type TypeMeta = {
  label: string
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
  solid: string
  bg: string
  text: string
}

export const TYPE_META: Record<string, TypeMeta> = {
  identite: {
    label: tt("Identité"),
    Icon: Users,
    solid: '#F5C518',
    bg: '#FEF7DA',
    text: '#7A5C00',
  },
  application: {
    label: tt("Application"),
    Icon: AppWindow,
    solid: '#3B82F6',
    bg: '#DBEAFE',
    text: '#1E40AF',
  },
  groupe: {
    label: tt("Groupe"),
    Icon: Boxes,
    solid: '#8B5CF6',
    bg: '#EDE9FE',
    text: '#5B21B6',
  },
  permission: {
    label: tt("Permission"),
    Icon: KeyRound,
    solid: '#EF4444',
    bg: '#FEE2E2',
    text: '#991B1B',
  },
  oauth_grant: {
    label: tt("OAuth grant"),
    Icon: Link2,
    solid: '#06B6D4',
    bg: '#CFFAFE',
    text: '#0E7490',
  },
  appareil: {
    label: tt("Appareil"),
    Icon: Laptop,
    solid: '#10B981',
    bg: '#D1FAE5',
    text: '#065F46',
  },
  autre: {
    label: tt("Autre"),
    Icon: Circle,
    solid: '#78716C',
    bg: '#E7E5E4',
    text: '#44403C',
  },
}

export const metaOfType = (t?: string): TypeMeta =>
  (t && TYPE_META[t]) || TYPE_META.autre

const GRAPH_STYLES = `
@keyframes gr-flow { to { stroke-dashoffset: -28; } }
@keyframes gr-halo { 0% { opacity:.55; transform:scale(.6);} 100% { opacity:0; transform:scale(1.9);} }
@keyframes gr-pop  { from { opacity:0; } to { opacity:1; } }
.gr-node { animation: gr-pop 240ms cubic-bezier(0.23,1,0.32,1) both; transform-box: fill-box; transform-origin: center; }
.gr-halo { transform-box: fill-box; transform-origin: center; animation: gr-halo 1800ms ease-out infinite; }
.gr-edge { transition: stroke 200ms cubic-bezier(0.23,1,0.32,1), stroke-opacity 200ms cubic-bezier(0.23,1,0.32,1), stroke-width 200ms cubic-bezier(0.23,1,0.32,1); }
.gr-edge-active { stroke-dasharray: 6 8; animation: gr-flow 900ms linear infinite; }
.gr-dot { transition: r 180ms cubic-bezier(0.23,1,0.32,1), fill-opacity 180ms cubic-bezier(0.23,1,0.32,1); cursor: pointer; }
@media (prefers-reduced-motion: reduce) {
  .gr-node, .gr-halo, .gr-edge-active { animation: none !important; }
}
`

const W = 860
const H = 620
const CX = W / 2
const CY = H / 2
const MAX_RENDU = 160 // garde-fou d'affichage, n'altère aucune donnée

type Pos = { x: number; y: number }

export function GrapheSection({
  embedded = false,
  onOuvrirConnecteurs,
}: {
  embedded?: boolean
  onOuvrirConnecteurs?: () => void
} = {}) {
  const [graphe, setGraphe] = useState<GrapheComplet>({ noeuds: [], aretes: [] })
  const [orphelins, setOrphelins] = useState<NoeudOrphelin[]>([])
  const [etatConnecteurs, setEtatConnecteurs] = useState<EtatConnecteurs | null>(null)
  const [loading, setLoading] = useState(true)
  /* Statut du chargement du graphe tel que renvoyé . */
  const [erreurGraphe, setErreurGraphe] = useState<{
    status: number | null
    message: string
  } | null>(null)

  const [typeFiltre, setTypeFiltre] = useState('')
  const [recherche, setRecherche] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [hoverId, setHoverId] = useState('')
  const [profondeur, setProfondeur] = useState('3')
  const [rayon, setRayon] = useState<NoeudAtteignable[]>([])
  const [loadingRayon, setLoadingRayon] = useState(false)

  const [view, setView] = useState({ tx: 0, ty: 0, scale: 1 })
  const [drag, setDrag] = useState(false)
  const dragRef = useRef<{ x: number; y: number; tx: number; ty: number } | null>(
    null,
  )


  /* ── Chargement ─────────────────────────────────────────────── */
  const load = async () => {
    setLoading(true)
    setErreurGraphe(null)

    const [g, o, c] = await Promise.allSettled([
      getGrapheComplet(),
      getNoeudsOrphelinsGraphe(),
      listerConnecteurs(),
    ])

    if (g.status === 'fulfilled') {
      setGraphe({
        noeuds: Array.isArray(g.value?.noeuds) ? g.value.noeuds : [],
        aretes: Array.isArray(g.value?.aretes) ? g.value.aretes : [],
      })
    } else {
      const err: any = g.reason
      const status = err instanceof ApiError ? err.status : null
      const message = err?.message || 'Erreur de chargement du graphe'
      setGraphe({ noeuds: [], aretes: [] })
      setSelectedId('')
      setErreurGraphe({ status, message })
      if (status !== 403) toast.error(message)
    }

    if (o.status === 'fulfilled') {
      setOrphelins(Array.isArray(o.value) ? o.value : [])
    } else {
      const err: any = o.reason
      setOrphelins([])
      const status = err instanceof ApiError ? err.status : null
      if (status !== 403) {
        toast.error(err?.message || tt("Erreur de chargement des orphelins"))
      }
    }

    // Sert uniquement à distinguer « aucun outil connecté » de « synchro en cours ».
    setEtatConnecteurs(c.status === 'fulfilled' ? c.value : null)

    setLoading(false)
  }

  const dejaCharge = useRef(false)
  useEffect(() => {
    if (dejaCharge.current) return
    dejaCharge.current = true
    load()
  }, [])

  /* ── Rayon d'explosion du nœud sélectionné (backend) ────────── */
  useEffect(() => {
    let annule = false
    if (!selectedId) {
      setRayon([])
      return
    }
    ;(async () => {
      setLoadingRayon(true)
      try {
        const res = await getRayonExplosion(selectedId, Number(profondeur))
        if (annule) return
        setRayon(
          Array.isArray(res?.noeuds_atteignables) ? res.noeuds_atteignables : [],
        )
      } catch (e: any) {
        if (annule) return
        setRayon([])
        const status = e instanceof ApiError ? e.status : null
        if (status !== 403) {
          toast.error(e?.message || tt("Erreur de calcul du rayon d'explosion"))
        }
      } finally {
        if (!annule) setLoadingRayon(false)
      }
    })()
    return () => {
      annule = true
    }
  }, [selectedId, profondeur])

  /* ── Dérivés d'affichage ────────────────────────────────────── */
  const noeudsParId = useMemo(() => {
    const m = new Map<string, GrapheNoeud>()
    graphe.noeuds.forEach((n) => m.set(n.id, n))
    return m
  }, [graphe.noeuds])

  const compteursType = useMemo(() => {
    const m = new Map<string, number>()
    graphe.noeuds.forEach((n) => m.set(n.type, (m.get(n.type) || 0) + 1))
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1])
  }, [graphe.noeuds])

  const noeudsFiltres = useMemo(() => {
    const q = recherche.trim().toLowerCase()
    return graphe.noeuds.filter(
      (n) =>
        (!typeFiltre || n.type === typeFiltre) &&
        (!q ||
          n.label?.toLowerCase().includes(q) ||
          n.id.toLowerCase().includes(q)),
    )
  }, [graphe.noeuds, typeFiltre, recherche])

  const noeudsRendus = useMemo(
    () => noeudsFiltres.slice(0, MAX_RENDU),
    [noeudsFiltres],
  )

  /* ── Disposition radiale par type (déterministe, présentation) ─ */
  const positions = useMemo(() => {
    const map = new Map<string, Pos>()
    const parType = new Map<string, GrapheNoeud[]>()
    noeudsRendus.forEach((n) => {
      const arr = parType.get(n.type) ?? []
      arr.push(n)
      parType.set(n.type, arr)
    })
    const types = Array.from(parType.keys())
    const secteur = (Math.PI * 2) / Math.max(types.length, 1)
    types.forEach((t, ti) => {
      const liste = parType.get(t) ?? []
      const debut = ti * secteur - Math.PI / 2
      liste.forEach((n, i) => {
        const anneau = i % 3
        const r = 128 + anneau * 74
        const angle =
          debut + ((i + 0.5) / liste.length) * (secteur * 0.86) + secteur * 0.07
        map.set(n.id, {
          x: CX + Math.cos(angle) * r,
          y: CY + Math.sin(angle) * r * 0.82,
        })
      })
    })
    return map
  }, [noeudsRendus])

  const aretesRendues = useMemo(
    () =>
      graphe.aretes.filter(
        (a) => positions.has(a.source) && positions.has(a.cible),
      ),
    [graphe.aretes, positions],
  )

  const rayonParId = useMemo(() => {
    const m = new Map<string, number>()
    rayon.forEach((n) => m.set(n.node_id, n.distance))
    return m
  }, [rayon])

  const orphelinIds = useMemo(
    () => new Set(orphelins.map((o) => o.node_id)),
    [orphelins],
  )

  const focusId = hoverId || selectedId // '' quand rien n'est ciblé

  const voisins = useMemo(() => {
    const s = new Set<string>()
    if (!focusId) return s
    graphe.aretes.forEach((a) => {
      if (a.source === focusId) s.add(a.cible)
      if (a.cible === focusId) s.add(a.source)
    })
    return s
  }, [graphe.aretes, focusId])

  const selected = selectedId ? noeudsParId.get(selectedId) : undefined
  const interdit = erreurGraphe?.status === 403

  /* ── Pan / zoom ─────────────────────────────────────────────── */
  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if ((e.target as Element).closest('.gr-dot')) return
    ;(e.currentTarget as SVGSVGElement).setPointerCapture?.(e.pointerId)
    dragRef.current = { x: e.clientX, y: e.clientY, tx: view.tx, ty: view.ty }
    setDrag(true)
  }

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current) return
    const dx = e.clientX - dragRef.current.x
    const dy = e.clientY - dragRef.current.y
    setView((v) => ({
      ...v,
      tx: dragRef.current!.tx + dx,
      ty: dragRef.current!.ty + dy,
    }))
  }

  const onPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    dragRef.current = null
    setDrag(false)
    ;(e.currentTarget as SVGSVGElement).releasePointerCapture?.(e.pointerId)
  }

  const onWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    if (!e.ctrlKey && !e.metaKey) return // scroll de page normal
    setView((v) => ({
      ...v,
      scale: Math.min(2.5, Math.max(0.35, v.scale * (e.deltaY < 0 ? 1.12 : 0.89))),
    }))
  }

  const zoom = (facteur: number) =>
    setView((v) => ({
      ...v,
      scale: Math.min(2.5, Math.max(0.35, v.scale * facteur)),
    }))

  const resetView = () => setView({ tx: 0, ty: 0, scale: 1 })

  const focusSelection = () => {
    if (!selectedId) return
    const p = positions.get(selectedId)
    if (!p) return
    const scale = 1.4
    setView({ tx: (CX - p.x) * scale, ty: (CY - p.y) * scale, scale })
  }


  /* ── Rendu ──────────────────────────────────────────────────── */
  const content = (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
      {/* ── Constellation ─────────────────────────────────── */}
      <section className="xl:col-span-2 relative overflow-hidden rounded-2xl border border-ink-200/70 bg-paper shadow-raise">
        <style>{GRAPH_STYLES}</style>

        {/* Barre d'outils */}
        <div className="relative flex flex-wrap items-center gap-2 px-4 py-3 border-b border-ink-200/60 bg-ink-50/50">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="absolute start-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400" />
            <Input
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              placeholder={tt("Rechercher un nœud…")}
              className="ps-8"
              disabled={interdit}
            />
          </div>
          <Select
            value={typeFiltre}
            onChange={(e) => setTypeFiltre(e.target.value)}
            disabled={interdit || compteursType.length === 0}
          >
            <option value="">{tt("Tous les types")}</option>
            {compteursType.map(([t, n]) => (
              <option key={t} value={t}>
                {metaOfType(t).label} ({n})
              </option>
            ))}
          </Select>
          <IconBtn label={tt("Zoom avant")} onClick={() => zoom(1.2)}>
            <ZoomIn className="w-4 h-4" />
          </IconBtn>
          <IconBtn label={tt("Zoom arrière")} onClick={() => zoom(0.83)}>
            <ZoomOut className="w-4 h-4" />
          </IconBtn>
          <IconBtn label={tt("Recentrer")} onClick={resetView}>
            <Crosshair className="w-4 h-4" />
          </IconBtn>
          {selectedId && (
            <IconBtn label={tt("Centrer sur la sélection")} onClick={focusSelection}>
              <Radar className="w-4 h-4" />
            </IconBtn>
          )}
          <IconBtn label={tt("Rafraîchir")} onClick={load}>
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </IconBtn>
        </div>

        {/* Carte SVG */}
        <div className="relative" style={{ height: H }}>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            width="100%"
            height="100%"
            role="img"
            aria-label={tt("Constellation du graphe d'accès")}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onWheel={onWheel}
            style={{ cursor: drag ? 'grabbing' : 'grab', touchAction: 'none' }}
          >
            <g
              transform={`translate(${view.tx} ${view.ty}) translate(${CX} ${CY}) scale(${view.scale}) translate(${-CX} ${-CY})`}
            >
              {/* Arêtes */}
              <g>
                {aretesRendues.map((a, i) => {
                  const p1 = positions.get(a.source)!
                  const p2 = positions.get(a.cible)!
                  const actif =
                    !!focusId && (a.source === focusId || a.cible === focusId)
                  const inRayon =
                    rayonParId.size > 0 &&
                    rayonParId.has(a.source) &&
                    rayonParId.has(a.cible)
                  return (
                    <line
                      key={`${a.source}-${a.cible}-${i}`}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      className={`gr-edge ${actif ? 'gr-edge-active' : ''}`}
                      stroke={inRayon ? '#F5C518' : '#CBD5E1'}
                      strokeOpacity={actif ? 0.95 : inRayon ? 0.7 : 0.35}
                      strokeWidth={actif ? 2 : inRayon ? 1.6 : 1}
                    />
                  )
                })}
              </g>

              {/* Nœuds */}
              <g>
                {noeudsRendus.map((n) => {
                  const p = positions.get(n.id)
                  if (!p) return null
                  const meta = metaOfType(n.type)
                  const estSelectionne = n.id === selectedId
                  const estVoisin = voisins.has(n.id)
                  const inRayon = rayonParId.has(n.id)
                  const estOrphelin = orphelinIds.has(n.id)
                  const dim =
                    !!focusId && !estSelectionne && !estVoisin && !inRayon
                  const r = estSelectionne ? 13 : inRayon ? 10 : 8
                  return (
                    <g
                      key={n.id}
                      className="gr-node"
                      onMouseEnter={() => setHoverId(n.id)}
                      onMouseLeave={() => setHoverId('')}
                      onClick={() => setSelectedId(n.id)}
                    >
                      {estSelectionne && (
                        <circle
                          className="gr-halo"
                          cx={p.x}
                          cy={p.y}
                          r={r + 6}
                          fill={meta.solid}
                          opacity={0.4}
                        />
                      )}
                      {(estSelectionne || inRayon) && (
                        <circle
                          cx={p.x}
                          cy={p.y}
                          r={r + 4}
                          fill="none"
                          stroke={meta.solid}
                          strokeOpacity={0.4}
                          strokeWidth={1.5}
                        />
                      )}
                      {estOrphelin && (
                        <circle
                          cx={p.x}
                          cy={p.y}
                          r={r + 6}
                          fill="none"
                          stroke="#EF4444"
                          strokeDasharray="3 3"
                          strokeWidth={1.2}
                          opacity={0.7}
                        />
                      )}
                      <circle
                        className="gr-dot"
                        cx={p.x}
                        cy={p.y}
                        r={r}
                        fill={meta.solid}
                        fillOpacity={dim ? 0.25 : 1}
                        stroke="#fff"
                        strokeWidth={1.5}
                      />
                      {(estSelectionne || estVoisin || hoverId === n.id) && (
                        <text
                          x={p.x}
                          y={p.y + r + 12}
                          textAnchor="middle"
                          fontSize={10}
                          fill="#334155"
                          style={{ pointerEvents: 'none' }}
                        >
                          {n.label || n.id}
                        </text>
                      )}
                    </g>
                  )
                })}
              </g>
            </g>
          </svg>

          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-paper/60 backdrop-blur-sm">
              <RefreshCw className="w-6 h-6 text-ink-400 animate-spin" />
            </div>
          )}


          {!loading && interdit && (
            <div className="absolute inset-0 flex items-center justify-center px-6">
              <EmptyState
                icon={ShieldOff}
                title={tt("Accès non autorisé")}
                text={tt("Le graphe d'accès est réservé aux administrateurs IT.")}
              />
            </div>
          )}

          {!loading && erreurGraphe && !interdit && (
            <div className="absolute inset-0 flex items-center justify-center px-6">
              <EmptyState
                icon={Network}
                title={tt("Graphe indisponible")}
                text={erreurGraphe.message}
              />
            </div>
          )}

          

          {!loading && !erreurGraphe && graphe.noeuds.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center px-6">
              {etatConnecteurs && etatConnecteurs.connecteurs.length === 0 ? (
                <div className="max-w-sm text-center">
                  <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-ink-900 text-white">
                    <Plug className="h-6 w-6" strokeWidth={2.2} />
                  </span>
                  <p className="mt-4 text-base font-bold text-ink-900">{tt("Aucun outil connecté")}</p>
                  <p className="mt-1 text-sm text-ink-500">{tt("Connectez Microsoft 365, Slack ou GitHub pour construire automatiquement le graphe d'accès.")}</p>
                  {onOuvrirConnecteurs && (
                    <Button className="mt-4" onClick={onOuvrirConnecteurs}>{tt("Connecter un outil")}</Button>
                  )}
                </div>
              ) : (
                <EmptyState
                  icon={Network}
                  title={tt("Synchronisation en cours")}
                  text={tt("Les outils connectés n'ont pas encore renvoyé de données.")}
                />
              )}
            </div>
          )}

          
        </div>

        {/* Pied de carte */}
        <div className="relative flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-t border-ink-200/60 bg-ink-50/50">
          <p className="text-[11px] text-ink-500">{tt("{{length}} nœud(s) affiché(s)", { length: noeudsRendus.length })}{noeudsFiltres.length > noeudsRendus.length &&
              tt("sur {{length}} — affinez la recherche pour voir les autres", { length: noeudsFiltres.length })}{" "}{tt("· {{length}} relation(s)", { length: aretesRendues.length })}</p>
          {selectedId && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-accent-700">
              <Radar
                className={`w-3.5 h-3.5 ${loadingRayon ? 'animate-spin' : ''}`}
              />
              {loadingRayon
                ? tt("Propagation en cours…")
                : tt("{{length}} nœud(s) atteignable(s)", { length: rayon.length })}
            </span>
          )}
        </div>
      </section>

      {/* ── Détail du nœud ────────────────────────────────── */}
      <div className="xl:col-span-1">
        {selected ? (
          <NoeudDetail
            noeud={selected}
            aretes={graphe.aretes}
            noeudsParId={noeudsParId}
            onSelectNoeud={setSelectedId}
            rayon={rayon}
            loadingRayon={loadingRayon}
            profondeur={profondeur}
            onProfondeurChange={setProfondeur}
            estOrphelin={orphelinIds.has(selected.id)}
          />
        ) : (
          <section className="rounded-2xl border border-ink-200/70 bg-paper p-8 text-center shadow-raise">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-ink-900 text-white">
              <Network className="h-7 w-7" strokeWidth={2.2} />
            </div>
            <p className="mt-4 text-lg font-bold text-ink-900">{tt("Sélectionnez un nœud")}</p>
            <p className="mx-auto mt-1 max-w-xs text-sm text-ink-500">{tt("Cliquez un point de la constellation pour afficher ses relations, son rayon d'explosion et ses chemins d'attribution.")}</p>
          </section>
        )}
      </div>
    </div>
  )

  if (embedded) return content

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={tt("Gouvernance IT · Graphe")}
        title={tt("Graphe d'identité")}
        highlight=""
        subtitle={tt("Constellation des identités, applications, groupes et permissions.")}
        glow="rgba(245,197,24,0.4)"
        icon={Network}
        actions={
          <Button variant="outline" size="md" onClick={load} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />{tt("Rafraîchir")}</Button>
        }
      />
      {content}
    </div>
  )
}

/* ─── Bouton icône de la barre d'outils ───────────────────────────── */
function IconBtn({
  children,
  label,
  onClick,
}: {
  children: React.ReactNode
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-ink-200/70 bg-paper text-ink-600 transition-colors hover:border-ink-300 hover:bg-ink-50 hover:text-ink-900"
    >
      {children}
    </button>
  )
}
