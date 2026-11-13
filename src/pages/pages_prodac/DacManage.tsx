import React, { useEffect, useMemo, useState } from 'react'
import {
  MapPin,
  Plus,
  Search,
  X,
  Pencil,
  Trash2,
  Building2,
  Layers,
  RefreshCw,
  Sprout,
  Maximize2,
  ChevronRight,
  Ruler,
  Tractor,
} from 'lucide-react'
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  LayersControl,
  LayerGroup,
  Rectangle,
  Tooltip,
  useMap,
} from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Button } from '@/components/components_prodac/ui/Button'
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/components_prodac/ui/Card'
import { Input, Select, Field } from '@/components/components_prodac/ui/Field'
import { EmptyState } from '@/components/components_prodac/ui/Panel'
import { LoadingBlock } from '@/components/components_prodac/ui/Loading'
import { SlidePanelLayout } from '@/components/components_prodac/ui/SlidePanelLayout'
import ModuleCreateDac from '@/components/components_prodac/dac/CreateDac.tsx'

import DetailDac from '@/components/components_prodac/dac/DetailDacFull'
import { dacList, dacDelete } from '@/lib/api/dac_api'
import { listMediasEntite, downloadMediaEntite } from '@/lib/api/media_api'
import { getEmployes } from '@/lib/api_routes/emp_api'
import { DecAgricole, Employe } from '@/lib/type'
import { tt } from '@/i18n/translate';

/* ═══════════════════════════════════════════════════════════════════════
   Marqueur Leaflet (icône SVG accent, sans dépendance image externe)
═══════════════════════════════════════════════════════════════════════ */
const dacIcon = L.divIcon({
  className: '',
  html: `<div style="width:30px;height:30px;border-radius:50% 50% 50% 0;background:#A4BD01;border:2px solid #728401;transform:rotate(-45deg);box-shadow:0 4px 10px -2px rgba(33,37,41,.4);display:flex;align-items:center;justify-content:center"><div style="width:9px;height:9px;border-radius:50%;background:#212529;transform:rotate(45deg)"></div></div>`,
  iconSize: [30, 30],
  iconAnchor: [15, 30],
  popupAnchor: [0, -28],
})

/* ═══════════════════════════════════════════════════════════════════════
   KPI Card — IDENTIQUE au Dashboard
═══════════════════════════════════════════════════════════════════════ */
function KpiCard({
  label,
  value,
  sub,
  Icon,
  gradient,
  solid,
  delay = 0,
}: {
  label: string
  value: number | string
  sub?: string
  Icon: any
  gradient: string
  solid: string
  delay?: number
}) {
  return (
    <div
      className="group relative overflow-hidden rounded-2xl bg-paper border border-ink-200/70 p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-raise-lg animate-slide-up"
      style={{
        animationDelay: `${delay}ms`,
        animationFillMode: 'both',
        boxShadow:
          '0 1px 0 rgba(255,255,255,.6) inset, 0 8px 18px -10px rgba(40,30,5,.18)',
      }}
    >
      <div
        className="pointer-events-none absolute -top-12 -end-12 w-44 h-44 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-2xl"
        style={{
          background: `radial-gradient(circle, ${solid}55 0%, transparent 70%)`,
        }}
      />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-[.14em] text-ink-500 font-semibold">
            {label}
          </p>
          <p className="mt-2 text-4xl font-black tracking-tight text-ink-900 leading-none tabular-nums">
            {value}
          </p>
          {sub && <p className="mt-1.5 text-xs text-ink-500">{sub}</p>}
        </div>
        <div
          className="shrink-0 w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-raise group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300"
          style={{
            background: gradient,
            boxShadow: `0 8px 20px -6px ${solid}80`,
          }}
        >
          <Icon className="w-6 h-6" strokeWidth={2.4} />
        </div>
      </div>
      <div
        className="absolute start-0 end-0 bottom-0 h-1 opacity-70 group-hover:opacity-100 transition-opacity"
        style={{
          background: gradient,
        }}
      />
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════════════
   Section harmonisée (même bandeau que le Dashboard)
═══════════════════════════════════════════════════════════════════════ */
function DacSection({
  icon: Icon,
  title,
  subtitle,
  gradient = 'linear-gradient(135deg, #F5C518 0%, #D9A60D 100%)',
  solid = '#F5C518',
  action,
  children,
}: {
  icon: any
  title: string
  subtitle?: string
  gradient?: string
  solid?: string
  action?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-ink-200/70 bg-paper shadow-raise">
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background: `radial-gradient(1200px 200px at 8% 0%, ${solid}1f 0%, transparent 60%)`,
        }}
      />
      <div className="relative flex items-center justify-between gap-3 px-5 sm:px-6 pt-5 pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="shrink-0 w-11 h-11 rounded-xl flex items-center justify-center text-white shadow-raise"
            style={{
              background: gradient,
              boxShadow: `0 8px 20px -6px ${solid}80`,
            }}
          >
            <Icon className="w-5 h-5" strokeWidth={2.4} />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-xl text-ink-900 leading-tight truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-[11px] uppercase tracking-[.14em] text-ink-500 font-semibold truncate">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className="relative px-5 sm:px-6 pb-6">{children}</div>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════════════
   Helpers d'extraction (lecture des données backend uniquement)
═══════════════════════════════════════════════════════════════════════ */
function toArray<T = any>(x: any): T[] {
  if (Array.isArray(x)) return x
  if (x && typeof x === 'object') {
    if (Array.isArray(x.data)) return x.data
    if (Array.isArray(x.items)) return x.items
    if (Array.isArray(x.results)) return x.results
    if (Array.isArray(x.result)) return x.result
    if (Array.isArray(x.dac)) return x.dac
    if (Array.isArray(x.structures)) return x.structures
    if (Array.isArray(x.affectations)) return x.affectations
    if (Array.isArray(x.employes)) return x.employes
    if (Array.isArray(x.medias)) return x.medias
  }
  return []
}

/** Extrait [lat, lng] depuis coordonnees_gps si présent (sinon null). */
function gpsOf(d: DecAgricole): [number, number] | null {
  const g: any = d?.coordonnees_gps
  if (!g) return null
  const lat = g.lat ?? g.latitude ?? (Array.isArray(g) ? g[0] : undefined)
  const lng =
    g.lng ?? g.lon ?? g.longitude ?? (Array.isArray(g) ? g[1] : undefined)
  if (typeof lat === 'number' && typeof lng === 'number') return [lat, lng]
  return null
}



type Bounds2 = [[number, number], [number, number]]

/** Superficie (ha) — tolère number / string / attributs. */
function superficieOf(d: DecAgricole): number | null {
  const raw: any = (d as any)?.superficie_ha ?? (d as any)?.attributs?.superficie_ha
  const n = typeof raw === 'string' ? parseFloat(raw.replace(',', '.')) : raw
  return typeof n === 'number' && isFinite(n) && n > 0 ? n : null
}

/** Carré de même surface que `ha`, centré sur `center`. */
function boundsFromSurface(center: [number, number], ha: number): Bounds2 {
  const half = Math.sqrt(ha * 10_000) / 2 // mètres
  const dLat = half / 111_320
  const dLng = half / (111_320 * Math.cos((center[0] * Math.PI) / 180))
  return [
    [center[0] - dLat, center[1] - dLng],
    [center[0] + dLat, center[1] + dLng],
  ]
}

/** Recadre la carte sur le DAC sélectionné (surface si dispo, sinon point). */
function FlyToSelected({ pos, bounds }: { pos: [number, number] | null; bounds: Bounds2 | null }) {
  const map = useMap()
  useEffect(() => {
    if (bounds) map.flyToBounds(bounds, { padding: [40, 40], maxZoom: 15, duration: 0.6 })
    else if (pos) map.flyTo(pos, 12, { duration: 0.6 })
  }, [pos, bounds, map])
  return null
}
/* ═══════════════════════════════════════════════════════════════════════
   PAGE
═══════════════════════════════════════════════════════════════════════ */
export default function GestionDacPage() {
  // — Liste + filtres (filtres = paramètres backend dacList) —
  const [dacs, setDacs] = useState<DecAgricole[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [fRegion, setFRegion] = useState('')
  const [fType, setFType] = useState('')
  const [fActif, setFActif] = useState(true)
  const [q, setQ] = useState('')

  // — Panneau détail (slide décalé droite) —
  const [selectedId, setSelectedId] = useState<string | null>(null)

  // — Formulaire création/édition (délégué au module importé) —
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<DecAgricole | null>(null)

  // — Employés (sélectables, source backend) —
  const [employes, setEmployes] = useState<Employe[]>([])

  const loadDacs = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await dacList({
        region: fRegion || undefined,
        type_centre: fType || undefined,
        actif_only: fActif,
      })
      setDacs(toArray<DecAgricole>(res))
    } catch (e: any) {
      setError(e?.message || tt("Erreur lors du chargement des DR."))
      setDacs([])
    } finally {
      setLoading(false)
    }
  }

  const loadEmployes = async () => {
    try {
      const res = await getEmployes(true)
      setEmployes(toArray<Employe>(res))
    } catch {
      setEmployes([])
    }
  }

  useEffect(() => {
    loadDacs() /* eslint-disable-next-line */
  }, [fRegion, fType, fActif])

  useEffect(() => {
    loadEmployes()
  }, [])

  // Options de filtres dérivées exclusivement des DAC renvoyés 
  const regionOptions = useMemo(
    () => Array.from(new Set(dacs.map((d) => d.region).filter(Boolean))).sort(),
    [dacs],
  )

  const typeOptions = useMemo(
    () =>
      Array.from(
        new Set(dacs.map((d) => d.type_centre).filter(Boolean)),
      ).sort(),
    [dacs],
  )

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase()
    if (!t) return dacs
    return dacs.filter((d) =>
      [d.intitule, d.sigle, d.code, d.region, d.departement, d.commune]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(t)),
    )
  }, [dacs, q])

  const withGps = useMemo(() => filtered.filter((d) => gpsOf(d)), [filtered])
  const surfaces = useMemo(
    () =>
      withGps
        .map((d) => {
          const pos = gpsOf(d) as [number, number]
          const ha = superficieOf(d)
          return ha ? { dac: d, ha, bounds: boundsFromSurface(pos, ha) } : null
        })
        .filter(Boolean) as { dac: DecAgricole; ha: number; bounds: Bounds2 }[],
    [withGps],
  )

  const selectedDac = filtered.find((d) => d.id === selectedId) ?? null
  const selectedPos = selectedDac ? gpsOf(selectedDac) : null
  const selectedBounds = surfaces.find((s) => s.dac.id === selectedId)?.bounds ?? null

  const mapCenter: [number, number] = withGps.length
    ? (gpsOf(withGps[0]) as [number, number])
    : [14.4974, -14.4524] // Sénégal par défaut

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const openEdit = (d: DecAgricole) => {
    setEditing(d)
    setFormOpen(true)
  }

  const handleDelete = async (d: DecAgricole) => {
    if (!window.confirm(tt("Supprimer le DR « {{intitule}} » ?", { intitule: d.intitule }))) return
    try {
      await dacDelete(d.id)
      if (selectedId === d.id) setSelectedId(null)
      await loadDacs()
    } catch (e: any) {
      window.alert(e?.message || tt("Suppression impossible."))
    }
  }

  const PANEL_WIDTH = 'min(520px, 92vw)'

  return (
    <div className="min-h-screen bg-ink-50">
      <SlidePanelLayout.Content shift={!!selectedId} width={PANEL_WIDTH}>
        <div className="max-w-7xl mx-auto p-4 sm:p-8 space-y-6">
          {/* HERO */}
          <div className="relative overflow-hidden rounded-2xl border border-ink-200/70 bg-paper shadow-raise">
            <div className="pointer-events-none absolute inset-0 bg-dotted bg-dot-12 opacity-40" />
            <div className="relative px-6 sm:px-8 py-6 sm:py-7 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-ink-900 text-white text-[10px] font-bold uppercase tracking-[.16em] shadow-raise mb-3">
                  <span className="w-1.5 h-1.5 rounded-full bg-accent-400 animate-pulse" />{tt("Services & Directions")}</div>
                <h1 className="font-display text-3xl sm:text-4xl text-ink-900 leading-tight">{tt("Gestion des Directions & Services")}</h1>
                <p className="mt-2 text-sm text-ink-500">{tt("Direction,Administration, — création, structures, affectations &.")}</p>
              </div>
              <Button variant="accent" size="lg" onClick={openCreate}>
                <Plus size={16} />{" "}{tt("Nouveau Service")}</Button>
            </div>
          </div>

          {/* KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label={tt("Services affichés")}
              value={filtered.length}
              sub="selon les filtres"
              Icon={Building2}
              gradient="linear-gradient(135deg, #F5C518 0%, #D9A60D 100%)"
              solid="#F5C518"
              delay={0}
            />
            <KpiCard
              label={tt("Régions")}
              value={regionOptions.length}
              sub="couvertes"
              Icon={MapPin}
              gradient="linear-gradient(135deg, #34D399 0%, #059669 100%)"
              solid="#10B981"
              delay={80}
            />
            <KpiCard
              label={tt("Géolocalisés")}
              value={withGps.length}
              sub="sur la carte"
              Icon={Maximize2}
              gradient="linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)"
              solid="#3B82F6"
              delay={160}
            />
            <KpiCard
              label={tt("Superficie cumulée")}
              value={`${Math.round(filtered.reduce((s, d) => s + (superficieOf(d) ?? 0), 0) * 100) / 100} ha`}
              sub="surface totale"
              Icon={Ruler}
              gradient="linear-gradient(135deg, #FBBF24 0%, #D97706 100%)"
              solid="#F59E0B"
              delay={240}
            />
          </div>

          {/* CARTE OSM + COUCHES */}
          <DacSection
            icon={MapPin}
            title={tt("Cartographie des Directions")}
            subtitle={tt("OpenStreetMap · marqueurs issus de coordonnees_gps de localisation du Diretion")}
            gradient="linear-gradient(135deg, #34D399 0%, #059669 100%)"
            solid="#10B981"
            action={
              <Button variant="outline" size="sm" onClick={loadDacs}>
                <RefreshCw size={14} />{" "}{tt("Rafraîchir")}</Button>
            }
          >
            <div
              className="rounded-xl overflow-hidden border border-ink-200"
              style={{
                height: 380,
              }}
            >
              <MapContainer
                key={`${mapCenter[0]}-${mapCenter[1]}-${withGps.length}`}
                center={mapCenter}
                zoom={withGps.length ? 7 : 6}
                style={{
                  height: '100%',
                  width: '100%',
                }}
                scrollWheelZoom
              >
                <LayersControl position="topright">
                  <LayersControl.BaseLayer checked name="Plan (OSM)">
                    <TileLayer
                      attribution="&copy; OpenStreetMap"
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                  </LayersControl.BaseLayer>
                  <LayersControl.BaseLayer name="Satellite">
                    <TileLayer
                      attribution="&copy; Esri"
                      url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                    />
                  </LayersControl.BaseLayer>


                  <LayersControl.Overlay checked name={`Superficies (${surfaces.length})`}>
                    <LayerGroup>
                      {surfaces.map(({ dac: d, ha, bounds }) => {
                        const active = d.id === selectedId
                        return (
                          <Rectangle
                            key={`surf-${d.id}`}
                            bounds={bounds}
                            pathOptions={{
                              color: active ? '#F5C518' : '#728401',
                              weight: active ? 3 : 1.5,
                              dashArray: active ? undefined : '4 4',
                              fillColor: '#A4BD01',
                              fillOpacity: active ? 0.35 : 0.18,
                            }}
                            eventHandlers={{ click: () => setSelectedId(d.id) }}
                          >
                            <Tooltip sticky direction="top">
                              <span className="font-sans text-xs">
                                <strong>{d.intitule}</strong>{" "}{tt("· {{ha}} ha", { ha })}</span>
                            </Tooltip>
                          </Rectangle>
                        )
                      })}
                    </LayerGroup>
                  </LayersControl.Overlay>

                  <LayersControl.Overlay
                    checked
                    name={`Centres DR (${withGps.length})`}
                  >
                    <LayerGroup>
                      {withGps.map((d) => {
                        const pos = gpsOf(d) as [number, number]
                        return (
                          <Marker key={d.id} position={pos} icon={dacIcon}>
                            <Popup>
                              <div className="font-sans">
                                <div className="font-display text-base text-ink-900">
                                  {d.intitule}
                                </div>
                                <div className="text-xs text-ink-500">
                                  {d.sigle} · {d.code}
                                </div>
                                <div className="mt-1 text-xs text-ink-600">
                                  {[d.commune, d.departement, d.region]
                                    .filter(Boolean)
                                    .join(', ')}
                                </div>
                                <button
                                  className="mt-2 text-xs font-semibold text-accent-700 hover:text-accent-600 inline-flex items-center gap-1"
                                  onClick={() => setSelectedId(d.id)}
                                >{tt("Ouvrir le détail")}{" "}<ChevronRight size={12} />
                                </button>
                              </div>
                            </Popup>
                          </Marker>
                        )
                      })}
                    </LayerGroup>
                  </LayersControl.Overlay>
                </LayersControl>
              </MapContainer>
            </div>
            {withGps.length > 0 && surfaces.length < withGps.length && (
              <p className="mt-3 text-xs text-ink-500">{tt("{{v}} DR/SV géolocalisé(s) sans superficie — seul le marqueur est affiché.", { v: withGps.length - surfaces.length })}</p>
            )}
          </DacSection>

          {/* FILTRES + LISTE */}
          <DacSection
            icon={Layers}
            title={tt("Liste des Directions")}
            subtitle={tt("{{length}} centre(s)", { length: filtered.length })}
            gradient="linear-gradient(135deg, #F5C518 0%, #D9A60D 100%)"
            solid="#F5C518"
            action={
              <div className="relative">
                <Search
                  size={14}
                  className="absolute start-3 top-1/2 -translate-y-1/2 text-ink-400"
                />
                <Input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={tt("Rechercher…")}
                  className="ps-9 h-9 w-48"
                />
              </div>
            }
          >
            {/* Filtres = paramètres backend (region, type_centre, actif_only) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
              <Field label={tt("Région")}>
                <Select
                  value={fRegion}
                  onChange={(e) => setFRegion(e.target.value)}
                >
                  <option value="">{tt("Toutes les régions")}</option>
                  {regionOptions.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={tt("Type de centre")}>
                <Select
                  value={fType}
                  onChange={(e) => setFType(e.target.value)}
                >
                  <option value="">{tt("Tous les types")}</option>
                  {typeOptions.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={tt("Statut")}>
                <Select
                  value={fActif ? '1' : '0'}
                  onChange={(e) => setFActif(e.target.value === '1')}
                >
                  <option value="1">{tt("Actifs uniquement")}</option>
                  <option value="0">{tt("Tous")}</option>
                </Select>
              </Field>
            </div>

            {/* Conteneur scrollable */}
            <div className="p-1 max-h-[640px] overflow-y-auto">
              {loading ? (
                <LoadingBlock label={tt("Chargement des DR/SV…")} />
              ) : error ? (
                <EmptyState
                  icon={X}
                  title={tt("Erreur")}
                  description={error}
                  action={
                    <Button variant="outline" onClick={loadDacs}>
                      <RefreshCw size={14} />{" "}{tt("Réessayer")}</Button>
                  }
                />
              ) : filtered.length === 0 ? (
                <EmptyState
                  icon={Building2}
                  title={tt("Aucun Direction")}
                  description={tt("Aucun centre ne correspond aux filtres.")}
                  action={
                    <Button variant="accent" onClick={openCreate}>
                      <Plus size={16} />{" "}{tt("Créer une Structure")}</Button>
                  }
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filtered.map((d) => (
                    <DacCard
                      key={d.id}
                      dac={d}
                      selected={selectedId === d.id}
                      onOpen={() => setSelectedId(d.id)}
                      onEdit={() => openEdit(d)}
                      onDelete={() => handleDelete(d)}
                    />
                  ))}
                </div>
              )}
            </div>
          </DacSection>
        </div>
      </SlidePanelLayout.Content>

      {/* PANNEAU DÉTAIL */}
      <SlidePanelLayout
        open={!!selectedId}
        onClose={() => setSelectedId(null)}
        width={PANEL_WIDTH}
      >
        <DetailDac
          dacId={selectedId}
          employes={employes}
          onClose={() => setSelectedId(null)}
          onEdit={(d: DecAgricole) => openEdit(d)}
          onChanged={loadDacs}
        />
      </SlidePanelLayout>

      {/* MODULE CRÉATION / ÉDITION */}
      {formOpen && (
        <ModuleCreateDac
          editing={editing}
          employes={employes}
          onClose={() => setFormOpen(false)}
          onSaved={async () => {
            setFormOpen(false)
            await loadDacs()
          }}
        />
      )}
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════════════
   Carte DAC (liste) — fond flou tiré de la 1re photo du DAC
   (listMediasEntite / downloadMediaEntite — source backend uniquement).
═══════════════════════════════════════════════════════════════════════ */
function DacCard({
  dac,
  selected,
  onOpen,
  onEdit,
  onDelete,
}: {
  dac: DecAgricole
  selected: boolean
  onOpen: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  const [bgUrl, setBgUrl] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    let objectUrl: string | null = null
    ;(async () => {
      try {
        const medias = await listMediasEntite('dac', dac.id, {
          media_type: 'photo',
        })
        const first = toArray<any>(medias)[0]
        if (alive && first?.id) {
          const { blob } = await downloadMediaEntite('dac', dac.id, first.id)
          objectUrl = URL.createObjectURL(blob)
          if (alive) setBgUrl(objectUrl)
          else URL.revokeObjectURL(objectUrl)
        }
      } catch {
        if (alive) setBgUrl(null)
      }
    })()
    return () => {
      alive = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [dac.id])

  return (
    <Card
      className={`group relative overflow-hidden rounded-2xl border border-ink-200/70 bg-paper transition-all duration-300 hover:-translate-y-1.5 ${selected ? 'ring-2 ring-accent-500 ring-offset-1' : ''}`}
      style={{
        boxShadow:
          '0 1px 0 rgba(255,255,255,.7) inset, 0 14px 28px -14px rgba(40,30,5,.30), 0 4px 10px -6px rgba(40,30,5,.18)',
      }}
    >
      {/* Fond photo flou (1re photo du DAC, backend) */}
      {bgUrl && (
        <>
          <div
            className="pointer-events-none absolute inset-0 bg-cover bg-center scale-110 blur-[6px] opacity-30 transition-opacity duration-300 group-hover:opacity-45"
            style={{
              backgroundImage: `url(${bgUrl})`,
            }}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-paper/85 via-paper/92 to-paper" />
        </>
      )}

      {/* Liseré supérieur accent pour le relief */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-1 opacity-70"
        style={{
          background: 'linear-gradient(135deg, #F5C518 0%, #D9A60D 100%)',
        }}
      />

      <div className="relative">
        <CardHeader>
          <div className="min-w-0">
            <CardTitle className="truncate">
              <Sprout size={16} className="text-accent-600 shrink-0" />
              {dac.intitule}
            </CardTitle>
            <CardDescription className="truncate">
              {dac.sigle ? `${dac.sigle} · ` : ''}
              {dac.code}
            </CardDescription>
          </div>
          <span
            className={`shrink-0 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${dac.actif ? 'bg-accent-50 border-accent-300 text-accent-700' : 'bg-ink-100 border-ink-300 text-ink-500'}`}
          >
            {dac.actif ? tt("Actif") : tt("Inactif")}
          </span>
        </CardHeader>

        <CardContent className="space-y-2.5">
          <Row
            icon={MapPin}
            value={
              [dac.commune, dac.departement, dac.region]
                .filter(Boolean)
                .join(', ') || '—'
            }
          />
          <Row icon={Building2} value={dac.type_centre || '—'} />
          <div className="flex items-center gap-4">
            <Row
              icon={Ruler}
              value={
                dac.superficie_ha != null ? `${dac.superficie_ha} ha` : '—'
              }
            />
            <Row
              icon={Tractor}
              value={dac.nb_gea != null ? `${dac.nb_gea} GEA` : '—'}
            />
          </div>
          {!!dac.filieres?.length && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {dac.filieres.map((f) => (
                <span
                  key={f}
                  className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded border bg-ink-50 border-ink-200 text-ink-600"
                >
                  {f}
                </span>
              ))}
            </div>
          )}
        </CardContent>

        <CardFooter className="gap-2">
          <Button variant="outline" size="sm" onClick={onOpen}>
            <Layers size={14} />{" "}{tt("Détail")}</Button>
          <Button variant="ghost" size="sm" onClick={onEdit}>
            <Pencil size={14} />{" "}{tt("Modifier")}</Button>
          <Button
            variant="danger"
            size="sm"
            className="ms-auto"
            onClick={onDelete}
          >
            <Trash2 size={14} />
          </Button>
        </CardFooter>
      </div>
    </Card>
  )
}

function Row({ icon: Icon, value }: { icon: any; value: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-sm text-ink-700 min-w-0">
      <Icon size={14} className="text-ink-400 shrink-0" />
      <span className="truncate">{value}</span>
    </div>
  )
}