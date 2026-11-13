import React, { useEffect, useMemo, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MapPin, Loader2, Building2, ChevronRight } from 'lucide-react'
import { dacList, DacDTO } from '@/lib/api/dac_api'
import { Panel, EmptyState } from '../ui/Panel'
import { DacDetail } from './DetailDacSimple'

import { createPortal } from 'react-dom'
import { tt } from '@/i18n/translate';

const MARKER_ICON = L.divIcon({
  className: '',
  html: `<div style="width:30px;height:30px;border-radius:50% 50% 50% 0;background:#A4BD01;border:2px solid #728401;transform:rotate(-45deg);box-shadow:0 4px 10px -2px rgba(33,37,41,.4);display:flex;align-items:center;justify-content:center"><div style="width:9px;height:9px;border-radius:50%;background:#212529;transform:rotate(45deg)"></div></div>`,
  iconSize: [30, 30],
  iconAnchor: [15, 30],
  popupAnchor: [0, -28],
})

const DEFAULT_CENTER: [number, number] = [14.4974, -14.4524]
const FALLBACK_PHOTO =
  'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=400&q=60'

function readGps(gps: any): [number, number] | null {
  if (!gps) return null
  const lat = typeof gps.lat === 'number' ? gps.lat : undefined
  const lon =
    typeof gps.lon === 'number'
      ? gps.lon
      : typeof gps.lng === 'number'
        ? gps.lng
        : undefined
  if (lat == null || lon == null) return null
  return [lat, lon]
}

function readPhoto(dac: DacDTO): string {
  const url = dac?.attributs?.photo_url
  return typeof url === 'string' && url ? url : FALLBACK_PHOTO
}

function FlyTo({ pos }: { pos: [number, number] | null }) {
  const map = useMap()
  useEffect(() => {
    if (pos) map.flyTo(pos, 11, { duration: 0.6 })
  }, [pos, map])
  return null
}

export function DacMapPanel() {
  const [dacs, setDacs] = useState<DacDTO[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<DacDTO | null>(null)

  useEffect(() => {
    let alive = true
    setLoading(true)
    dacList({ actif_only: true })
      .then((d) => {
        if (alive) setDacs(Array.isArray(d) ? d : [])
      })
      .catch(() => {
        if (alive) setDacs([])
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [])

  const markers = useMemo(
    () =>
      dacs
        .map((d) => ({
          dac: d,
          pos: readGps(d.coordonnees_gps),
        }))
        .filter((m) => m.pos),
    [dacs],
  )

  const selectedPos = selected ? readGps(selected.coordonnees_gps) : null

  return createPortal(
    <Panel
      title={tt("Vue terrain · Domaines (DAC)")}
      subtitle={loading ? '…' : tt("{{length}} domaine(s)", { length: dacs.length })}
      icon={<MapPin className="w-4 h-4" />}
    >
      <div
        className={
          'grid gap-4 ' + (selected ? 'grid-cols-[1fr_420px]' : 'grid-cols-1')
        }
      >
        <div className="flex flex-col gap-4 min-w-0">
          <div className="h-96 w-full overflow-hidden rounded-2xl border border-ink-200 shadow-raise">
            <MapContainer
              center={selectedPos || DEFAULT_CENTER}
              zoom={selectedPos ? 11 : 6}
              scrollWheelZoom
              className="w-full h-full z-0"
            >
              <TileLayer
                attribution="&copy; OpenStreetMap"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <FlyTo pos={selectedPos} />
              {markers.map(({ dac, pos }) => (
                <Marker
                  key={dac.id}
                  position={pos!}
                  icon={MARKER_ICON}
                  eventHandlers={{ click: () => setSelected(dac) }}
                  data-ctx="dac" data-id={dac.id} data-label={dac.intitule}
                >
                  <Popup>
                    <div className="font-sans">
                      <strong className="text-ink-900">{dac.intitule}</strong>
                      <div className="text-xs text-ink-500">
                        {[dac.region, dac.commune].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>

          <div className="rounded-2xl border border-ink-200 bg-white shadow-raise p-3">
            {loading ? (
              <div className="flex items-center justify-center gap-2 p-8 text-sm text-ink-400">
                <Loader2 className="h-4 w-4 animate-spin" />{" "}{tt("Chargement des domaines…")}</div>
            ) : dacs.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title={tt("Aucun DR/SV enregistré")}
                  description={tt("Les Directions(DR) et Services(SV) DR/SV apparaîtront ici une fois créés.")}
                />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {dacs.map((dac) => {
                  const active = selected?.id === dac.id
                  return (
                    <button
                      key={dac.id}
                      onClick={() => setSelected(dac)}
                      className={
                        'group relative flex flex-col overflow-hidden rounded-xl border text-start transition-all ' +
                        (active
                          ? 'border-accent-400 ring-2 ring-accent-200 shadow-raise'
                          : 'border-ink-200 hover:border-ink-300 hover:shadow-raise')
                      }
                    >
                      <div className="relative h-28 w-full overflow-hidden bg-ink-100">
                        <img
                          src={readPhoto(dac)}
                          alt={dac.intitule}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        {dac.type_centre && (
                          <span className="absolute start-2 top-2 rounded-md bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-ink-700 backdrop-blur">
                            {dac.type_centre}
                          </span>
                        )}
                      </div>
                      <div className="flex items-start gap-2 p-3">
                        <div
                          className={
                            'mt-0.5 h-7 w-7 shrink-0 rounded-md flex items-center justify-center ' +
                            (active ? 'bg-accent-400 text-ink-900' : 'bg-ink-100 text-ink-500')
                          }
                        >
                          <Building2 className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1 leading-tight">
                          <div className="truncate text-sm font-semibold text-ink-900">
                            {dac.intitule}
                          </div>
                          <div className="truncate text-[11px] text-ink-500">
                            {[dac.region, dac.commune].filter(Boolean).join(' · ') || '—'}
                          </div>
                        </div>
                        <ChevronRight
                          className={
                            'mt-0.5 h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 ' +
                            (active ? 'text-accent-500' : 'text-ink-300')
                          }
                        />
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {selected && (
          <div className="animate-[slideIn_0.3s_ease-out] min-w-0">
            <DacDetail
              dacId={selected.id}
              initial={selected as any}
              onClose={() => setSelected(null)}
            />
          </div>
        )}
      </div>

      <style>{`
        @keyframes slideIn {
          from { opacity: 0; transform: translateX(24px); }
          to { opacity: 1; transform: translateX(0); }
        }
      `}</style>
    </Panel>,
    document.body
  )
}