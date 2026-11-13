import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  X, Building2, MapPin, Ruler, Crown, Crosshair,
  Paperclip, Plus, Trash2, ArrowUp, ArrowDown, FileText,
} from 'lucide-react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Button } from '@/components/components_prodac/ui/Button'
import { Input, Textarea, Select, Field } from '@/components/components_prodac/ui/Field'
import {
  dacCreate,
  dacUpdate,
  DacDTO,
  DacCreateRequest,
  DacUpdateRequest,
} from '@/lib/api/dac_api'
import { uploadMediaEntite } from '@/lib/api/media_api'
import { Employe } from '@/lib/type'
import { createPortal } from 'react-dom'
import { tt } from '@/i18n/translate';

/* ═══════════════════════════════════════════════════════════════════
   RÉFÉRENTIEL GÉOGRAPHIQUE — SÉNÉGAL (régions → départements → communes)
═══════════════════════════════════════════════════════════════════ */

type Commune = { nom: string; lat: number; lng: number }
type Departement = { nom: string; lat: number; lng: number; communes: Commune[] }
type Region = { region: string; lat: number; lng: number; departements: Departement[] }

const SENEGAL_GEO: Region[] = [
  {
    region: 'Dakar', lat: 14.7167, lng: -17.4677,
    departements: [
      { nom: 'Dakar', lat: 14.6928, lng: -17.4467, communes: [
        { nom: 'Dakar', lat: 14.6928, lng: -17.4467 },
        { nom: 'Gorée', lat: 14.6670, lng: -17.3990 },
      ]},
      { nom: 'Guédiawaye', lat: 14.7686, lng: -17.4103, communes: [
        { nom: 'Guédiawaye', lat: 14.7686, lng: -17.4103 },
        { nom: 'Golf Sud', lat: 14.7720, lng: -17.3920 },
      ]},
      { nom: 'Pikine', lat: 14.7549, lng: -17.3960, communes: [
        { nom: 'Pikine', lat: 14.7549, lng: -17.3960 },
        { nom: 'Keur Massar', lat: 14.7800, lng: -17.3150 },
      ]},
      { nom: 'Rufisque', lat: 14.7167, lng: -17.2667, communes: [
        { nom: 'Rufisque', lat: 14.7167, lng: -17.2667 },
        { nom: 'Bargny', lat: 14.6950, lng: -17.2270 },
        { nom: 'Diamniadio', lat: 14.7280, lng: -17.1840 },
        { nom: 'Sangalkam', lat: 14.7820, lng: -17.2230 },
      ]},
    ],
  },
  {
    region: 'Thiès', lat: 14.7886, lng: -16.9246,
    departements: [
      { nom: 'Thiès', lat: 14.7886, lng: -16.9246, communes: [
        { nom: 'Thiès', lat: 14.7886, lng: -16.9246 },
        { nom: 'Khombole', lat: 14.7670, lng: -16.7000 },
        { nom: 'Pout', lat: 14.7720, lng: -17.0600 },
      ]},
      { nom: 'Mbour', lat: 14.4198, lng: -16.9648, communes: [
        { nom: 'Mbour', lat: 14.4198, lng: -16.9648 },
        { nom: 'Saly', lat: 14.4470, lng: -17.0070 },
        { nom: 'Joal-Fadiouth', lat: 14.1670, lng: -16.8330 },
        { nom: 'Thiadiaye', lat: 14.3500, lng: -16.7000 },
      ]},
      { nom: 'Tivaouane', lat: 14.9500, lng: -16.8167, communes: [
        { nom: 'Tivaouane', lat: 14.9500, lng: -16.8167 },
        { nom: 'Mékhé', lat: 15.1100, lng: -16.6300 },
      ]},
    ],
  },
  {
    region: 'Diourbel', lat: 14.6561, lng: -16.2314,
    departements: [
      { nom: 'Diourbel', lat: 14.6561, lng: -16.2314, communes: [
        { nom: 'Diourbel', lat: 14.6561, lng: -16.2314 },
        { nom: 'Ndoulo', lat: 14.6420, lng: -16.1000 },
      ]},
      { nom: 'Bambey', lat: 14.7000, lng: -16.4500, communes: [
        { nom: 'Bambey', lat: 14.7000, lng: -16.4500 },
      ]},
      { nom: 'Mbacké', lat: 14.7906, lng: -15.9089, communes: [
        { nom: 'Mbacké', lat: 14.7906, lng: -15.9089 },
        { nom: 'Touba', lat: 14.8500, lng: -15.8833 },
      ]},
    ],
  },
  {
    region: 'Fatick', lat: 14.3390, lng: -16.4110,
    departements: [
      { nom: 'Fatick', lat: 14.3390, lng: -16.4110, communes: [
        { nom: 'Fatick', lat: 14.3390, lng: -16.4110 },
      ]},
      { nom: 'Foundiougne', lat: 14.1330, lng: -16.4670, communes: [
        { nom: 'Foundiougne', lat: 14.1330, lng: -16.4670 },
        { nom: 'Sokone', lat: 13.8830, lng: -16.3670 },
      ]},
      { nom: 'Gossas', lat: 14.4900, lng: -16.0660, communes: [
        { nom: 'Gossas', lat: 14.4900, lng: -16.0660 },
      ]},
    ],
  },
  {
    region: 'Kaolack', lat: 14.1592, lng: -16.0728,
    departements: [
      { nom: 'Kaolack', lat: 14.1592, lng: -16.0728, communes: [
        { nom: 'Kaolack', lat: 14.1592, lng: -16.0728 },
        { nom: 'Kahone', lat: 14.1670, lng: -16.0500 },
      ]},
      { nom: 'Guinguinéo', lat: 14.2670, lng: -15.9500, communes: [
        { nom: 'Guinguinéo', lat: 14.2670, lng: -15.9500 },
      ]},
      { nom: 'Nioro du Rip', lat: 13.7500, lng: -15.8000, communes: [
        { nom: 'Nioro du Rip', lat: 13.7500, lng: -15.8000 },
      ]},
    ],
  },
  {
    region: 'Kaffrine', lat: 14.1059, lng: -15.5508,
    departements: [
      { nom: 'Kaffrine', lat: 14.1059, lng: -15.5508, communes: [
        { nom: 'Kaffrine', lat: 14.1059, lng: -15.5508 },
      ]},
      { nom: 'Birkelane', lat: 14.1330, lng: -15.7330, communes: [
        { nom: 'Birkelane', lat: 14.1330, lng: -15.7330 },
      ]},
      { nom: 'Koungheul', lat: 13.9830, lng: -14.8000, communes: [
        { nom: 'Koungheul', lat: 13.9830, lng: -14.8000 },
      ]},
      { nom: 'Malem Hodar', lat: 14.0830, lng: -15.3000, communes: [
        { nom: 'Malem Hodar', lat: 14.0830, lng: -15.3000 },
      ]},
    ],
  },
  {
    region: 'Louga', lat: 15.6144, lng: -16.2244,
    departements: [
      { nom: 'Louga', lat: 15.6144, lng: -16.2244, communes: [
        { nom: 'Louga', lat: 15.6144, lng: -16.2244 },
      ]},
      { nom: 'Kébémer', lat: 15.3670, lng: -16.4500, communes: [
        { nom: 'Kébémer', lat: 15.3670, lng: -16.4500 },
      ]},
      { nom: 'Linguère', lat: 15.3833, lng: -15.1167, communes: [
        { nom: 'Linguère', lat: 15.3833, lng: -15.1167 },
        { nom: 'Dahra', lat: 15.3450, lng: -15.4770 },
      ]},
    ],
  },
  {
    region: 'Saint-Louis', lat: 16.0179, lng: -16.4896,
    departements: [
      { nom: 'Saint-Louis', lat: 16.0179, lng: -16.4896, communes: [
        { nom: 'Saint-Louis', lat: 16.0179, lng: -16.4896 },
      ]},
      { nom: 'Dagana', lat: 16.5167, lng: -15.5000, communes: [
        { nom: 'Dagana', lat: 16.5167, lng: -15.5000 },
        { nom: 'Richard-Toll', lat: 16.4670, lng: -15.7000 },
      ]},
      { nom: 'Podor', lat: 16.6500, lng: -14.9667, communes: [
        { nom: 'Podor', lat: 16.6500, lng: -14.9667 },
        { nom: 'Ndioum', lat: 16.5170, lng: -14.6470 },
      ]},
    ],
  },
  {
    region: 'Matam', lat: 15.6559, lng: -13.2554,
    departements: [
      { nom: 'Matam', lat: 15.6559, lng: -13.2554, communes: [
        { nom: 'Matam', lat: 15.6559, lng: -13.2554 },
        { nom: 'Ourossogui', lat: 15.6060, lng: -13.3170 },
      ]},
      { nom: 'Kanel', lat: 15.4920, lng: -13.1810, communes: [
        { nom: 'Kanel', lat: 15.4920, lng: -13.1810 },
      ]},
      { nom: 'Ranérou', lat: 15.3000, lng: -13.9670, communes: [
        { nom: 'Ranérou', lat: 15.3000, lng: -13.9670 },
      ]},
    ],
  },
  {
    region: 'Tambacounda', lat: 13.7708, lng: -13.6673,
    departements: [
      { nom: 'Tambacounda', lat: 13.7708, lng: -13.6673, communes: [
        { nom: 'Tambacounda', lat: 13.7708, lng: -13.6673 },
      ]},
      { nom: 'Bakel', lat: 14.9000, lng: -12.4670, communes: [
        { nom: 'Bakel', lat: 14.9000, lng: -12.4670 },
      ]},
      { nom: 'Goudiry', lat: 14.1830, lng: -12.7170, communes: [
        { nom: 'Goudiry', lat: 14.1830, lng: -12.7170 },
      ]},
      { nom: 'Koumpentoum', lat: 13.9880, lng: -14.5500, communes: [
        { nom: 'Koumpentoum', lat: 13.9880, lng: -14.5500 },
      ]},
    ],
  },
  {
    region: 'Kédougou', lat: 12.5556, lng: -12.1740,
    departements: [
      { nom: 'Kédougou', lat: 12.5556, lng: -12.1740, communes: [
        { nom: 'Kédougou', lat: 12.5556, lng: -12.1740 },
      ]},
      { nom: 'Salémata', lat: 12.6330, lng: -12.8330, communes: [
        { nom: 'Salémata', lat: 12.6330, lng: -12.8330 },
      ]},
      { nom: 'Saraya', lat: 12.8330, lng: -11.7670, communes: [
        { nom: 'Saraya', lat: 12.8330, lng: -11.7670 },
      ]},
    ],
  },
  {
    region: 'Kolda', lat: 12.8939, lng: -14.9408,
    departements: [
      { nom: 'Kolda', lat: 12.8939, lng: -14.9408, communes: [
        { nom: 'Kolda', lat: 12.8939, lng: -14.9408 },
      ]},
      { nom: 'Vélingara', lat: 13.1500, lng: -14.1170, communes: [
        { nom: 'Vélingara', lat: 13.1500, lng: -14.1170 },
      ]},
      { nom: 'Médina Yoro Foulah', lat: 13.1170, lng: -14.6500, communes: [
        { nom: 'Médina Yoro Foulah', lat: 13.1170, lng: -14.6500 },
      ]},
    ],
  },
  {
    region: 'Sédhiou', lat: 12.7081, lng: -15.5569,
    departements: [
      { nom: 'Sédhiou', lat: 12.7081, lng: -15.5569, communes: [
        { nom: 'Sédhiou', lat: 12.7081, lng: -15.5569 },
      ]},
      { nom: 'Bounkiling', lat: 13.0500, lng: -15.7000, communes: [
        { nom: 'Bounkiling', lat: 13.0500, lng: -15.7000 },
      ]},
      { nom: 'Goudomp', lat: 12.5500, lng: -15.8830, communes: [
        { nom: 'Goudomp', lat: 12.5500, lng: -15.8830 },
      ]},
    ],
  },
  {
    region: 'Ziguinchor', lat: 12.5681, lng: -16.2719,
    departements: [
      { nom: 'Ziguinchor', lat: 12.5681, lng: -16.2719, communes: [
        { nom: 'Ziguinchor', lat: 12.5681, lng: -16.2719 },
      ]},
      { nom: 'Bignona', lat: 12.8103, lng: -16.2264, communes: [
        { nom: 'Bignona', lat: 12.8103, lng: -16.2264 },
        { nom: 'Thionck-Essyl', lat: 12.7830, lng: -16.5170 },
      ]},
      { nom: 'Oussouye', lat: 12.4850, lng: -16.5470, communes: [
        { nom: 'Oussouye', lat: 12.4850, lng: -16.5470 },
      ]},
    ],
  },
]

const SENEGAL_CENTER: [number, number] = [14.5, -14.5]

/* ───────── Helpers (lecture seule) ───────── */

const empLabel = (e: Employe) =>
  `${e.prenom ?? ''} ${e.nom ?? ''}`.trim() +
  (e.fonction ? ` — ${e.fonction}` : '')

function gpsOf(d?: DacDTO | null): [number, number] | null {
  const g: any = d?.coordonnees_gps
  if (!g) return null
  const lat = g.lat ?? g.latitude ?? (Array.isArray(g) ? g[0] : undefined)
  const lng = g.lng ?? g.lon ?? g.longitude ?? (Array.isArray(g) ? g[1] : undefined)
  if (typeof lat === 'number' && typeof lng === 'number') return [lat, lng]
  return null
}

// Commune connue la plus proche d'un point (distance euclidienne simple)
function nearestPlace(lat: number, lng: number) {
  let best: { region: string; departement: string; commune: string; d: number } | null = null
  for (const r of SENEGAL_GEO) {
    for (const d of r.departements) {
      for (const c of d.communes) {
        const dist = (c.lat - lat) ** 2 + (c.lng - lng) ** 2
        if (!best || dist < best.d) {
          best = { region: r.region, departement: d.nom, commune: c.nom, d: dist }
        }
      }
    }
  }
  return best
}

// Récupère l'id du DAC créé depuis la réponse backend
const extractId = (res: any): string | undefined =>
  res?.id ?? res?.dac?.id ?? res?.data?.id ?? res?.code

/* Icône Leaflet par défaut */
const MARKER_ICON = L.divIcon({
  className: 'dac-marker', // pas de classe Tailwind ici, cf. style plus bas
  html: `
    <svg xmlns="http://www.w3.org/2000/svg" width="28" height="40" viewBox="0 0 28 40">
      <path d="M14 0C6.27 0 0 6.27 0 14c0 10.5 14 26 14 26s14-15.5 14-26C28 6.27 21.73 0 14 0z"
            fill="#e11d48" stroke="#7f1d1d" stroke-width="1.5"/>
      <circle cx="14" cy="14" r="5" fill="#ffffff"/>
    </svg>
  `,
  iconSize: [28, 40],
  iconAnchor: [14, 40],
  popupAnchor: [0, -36],
})
/* ───────── Buffer média ───────── */
type MediaDraft = {
  file: File
  media_type: string
  nom: string
  description: string
  tags: string
  preview?: string
}

/* ═══════════════════════════════════════════════════════════════════
   MODULE CRÉATION / ÉDITION DAC — slide décalé à droite
   (dacCreate / dacUpdate + uploadMediaEntite)
═══════════════════════════════════════════════════════════════════ */

export default function ModuleCreateDac({
  editing,
  employes,
  onClose,
  onSaved,
}: {
  editing: DacDTO | null
  employes: Employe[]
  onClose: () => void
  onSaved: () => void
}) {
  const isEdit = !!editing
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const [f, setF] = useState({
    code: editing?.code ?? '',
    intitule: editing?.intitule ?? '',
    sigle: editing?.sigle ?? '',
    type_centre: editing?.type_centre ?? '',
    region: editing?.region ?? '',
    departement: editing?.departement ?? '',
    commune: editing?.commune ?? '',
    adresse: editing?.adresse ?? '',
    superficie_ha: editing?.superficie_ha != null ? String(editing.superficie_ha) : '',
    nb_gea: editing?.nb_gea != null ? String(editing.nb_gea) : '',
    lat: gpsOf(editing)?.[0] != null ? String(gpsOf(editing)![0]) : '',
    lng: gpsOf(editing)?.[1] != null ? String(gpsOf(editing)![1]) : '',
    chef_centre_id: editing?.chef_centre_id ?? '',
    chef_adjoint_id: editing?.chef_adjoint_id ?? '',
    actif: editing?.actif ?? true,
  })
  const set = (k: keyof typeof f, v: any) => setF((p) => ({ ...p, [k]: v }))

  /* ── Médias liés au DAC (dynamiques) ── */
  const [medias, setMedias] = useState<MediaDraft[]>([])
  const mediaRef = useRef<HTMLInputElement>(null)

  const addMedias = (files?: FileList | null) => {
    if (!files) return
    const arr: MediaDraft[] = Array.from(files).map((file) => ({
      file,
      media_type: file.type.startsWith('image/') ? 'photo' : 'document',
      nom: file.name,
      description: '',
      tags: '',
      preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined,
    }))
    setMedias((p) => [...p, ...arr])
  }
  const updMedia = (i: number, k: keyof MediaDraft, v: string) =>
    setMedias((p) => p.map((m, idx) => (idx === i ? { ...m, [k]: v } : m)))
  const rmMedia = (i: number) => setMedias((p) => p.filter((_, idx) => idx !== i))
  const moveMedia = (i: number, dir: -1 | 1) =>
    setMedias((p) => {
      const next = [...p]
      const j = i + dir
      if (j < 0 || j >= next.length) return p
      ;[next[i], next[j]] = [next[j], next[i]]
      return next
    })

  /* ── Cascade géo ── */
  const regionObj = useMemo(
    () => SENEGAL_GEO.find((r) => r.region === f.region) ?? null,
    [f.region],
  )
  const departementObj = useMemo(
    () => regionObj?.departements.find((d) => d.nom === f.departement) ?? null,
    [regionObj, f.departement],
  )
  const regionUnknown = !!f.region && !regionObj
  const departementUnknown = !!f.departement && !!regionObj && !departementObj
  const communeUnknown =
    !!f.commune && !!departementObj && !departementObj.communes.some((c) => c.nom === f.commune)

  /* ── Carte Leaflet ── */
  const mapEl = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.Marker | null>(null)
  const syncingFromMap = useRef(false)

  const placeMarker = (lat: number, lng: number) => {
    const map = mapRef.current
    if (!map) return
    if (markerRef.current) {
      markerRef.current.setLatLng([lat, lng])
    } else {
      const m = L.marker([lat, lng], { draggable: true, icon: MARKER_ICON }).addTo(map)
      m.on('dragend', () => {
        const ll = m.getLatLng()
        onMapPick(ll.lat, ll.lng)
      })
      markerRef.current = m
    }
  }

  const onMapPick = (lat: number, lng: number) => {
    syncingFromMap.current = true
    const near = nearestPlace(lat, lng)
    setF((p) => ({
      ...p,
      lat: String(Number(lat.toFixed(6))),
      lng: String(Number(lng.toFixed(6))),
      ...(near
        ? { region: near.region, departement: near.departement, commune: near.commune }
        : {}),
    }))
    placeMarker(lat, lng)
    queueMicrotask(() => (syncingFromMap.current = false))
  }

  useEffect(() => {
    if (!mapEl.current || mapRef.current) return
    const init = gpsOf(editing)
    const map = L.map(mapEl.current, {
      center: init ?? SENEGAL_CENTER,
      zoom: init ? 12 : 7,
      scrollWheelZoom: true,
    })
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map)
    map.on('click', (e: L.LeafletMouseEvent) => onMapPick(e.latlng.lat, e.latlng.lng))
    mapRef.current = map
    if (init) placeMarker(init[0], init[1])
    setTimeout(() => map.invalidateSize(), 60)
    return () => {
      map.remove()
      mapRef.current = null
      markerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const flyTo = (lat: number, lng: number, zoom: number) => {
    const map = mapRef.current
    if (!map) return
    map.setView([lat, lng], zoom)
    placeMarker(lat, lng)
  }

  const pickRegion = (name: string) => {
    const r = SENEGAL_GEO.find((x) => x.region === name)
    setF((p) => ({ ...p, region: name, departement: '', commune: '' }))
    if (r) {
      setF((p) => ({ ...p, lat: String(r.lat), lng: String(r.lng) }))
      flyTo(r.lat, r.lng, 9)
    }
  }
  const pickDepartement = (name: string) => {
    const d = regionObj?.departements.find((x) => x.nom === name)
    setF((p) => ({ ...p, departement: name, commune: '' }))
    if (d) {
      setF((p) => ({ ...p, lat: String(d.lat), lng: String(d.lng) }))
      flyTo(d.lat, d.lng, 10)
    }
  }
  const pickCommune = (name: string) => {
    const c = departementObj?.communes.find((x) => x.nom === name)
    setF((p) => ({ ...p, commune: name }))
    if (c) {
      setF((p) => ({ ...p, lat: String(c.lat), lng: String(c.lng) }))
      flyTo(c.lat, c.lng, 12)
    }
  }

  const onLatLngInput = (key: 'lat' | 'lng', value: string) => {
    set(key, value)
    if (syncingFromMap.current) return
    const lat = parseFloat(key === 'lat' ? value : f.lat)
    const lng = parseFloat(key === 'lng' ? value : f.lng)
    if (!isNaN(lat) && !isNaN(lng)) {
      const map = mapRef.current
      if (map) {
        placeMarker(lat, lng)
        map.panTo([lat, lng])
      }
    }
  }

  const gpsPayload = () => {
    const lat = parseFloat(f.lat)
    const lng = parseFloat(f.lng)
    return !isNaN(lat) && !isNaN(lng) ? { lat, lng } : undefined
  }

  // Upload des médias dans l'ordre affiché, vers l'entité 'dac'
  const uploadMedias = async (dacId: string) => {
    for (let i = 0; i < medias.length; i++) {
      const m = medias[i]
      await uploadMediaEntite('dac', String(dacId), {
        file: m.file,
        media_type: m.media_type,
        nom: m.nom,
        description: m.description,
        tags: m.tags
          ? m.tags.split(',').map((t) => t.trim()).filter(Boolean)
          : [],
        ordre: i,
      }).catch(() => {})
    }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setErr(null)
    try {
      if (isEdit && editing) {
        const body: DacUpdateRequest = {
          intitule: f.intitule || undefined,
          sigle: f.sigle || undefined,
          region: f.region || undefined,
          departement: f.departement || undefined,
          commune: f.commune || undefined,
          adresse: f.adresse || undefined,
          coordonnees_gps: gpsPayload(),
          chef_centre_id: f.chef_centre_id || undefined,
          chef_adjoint_id: f.chef_adjoint_id || undefined,
          superficie_ha: f.superficie_ha ? Number(f.superficie_ha) : undefined,
          nb_gea: f.nb_gea ? Number(f.nb_gea) : undefined,
          actif: f.actif,
        }
        await dacUpdate(editing.id, body)
        if (medias.length) await uploadMedias(editing.id)
      } else {
        const body: DacCreateRequest = {
          code: f.code,
          intitule: f.intitule,
          sigle: f.sigle || undefined,
          type_centre: f.type_centre || undefined,
          region: f.region || undefined,
          departement: f.departement || undefined,
          commune: f.commune || undefined,
          adresse: f.adresse || undefined,
          coordonnees_gps: gpsPayload(),
          superficie_ha: f.superficie_ha ? Number(f.superficie_ha) : undefined,
          nb_gea: f.nb_gea ? Number(f.nb_gea) : undefined,
        }
        const res = await dacCreate(body)
        const dacId = extractId(res)
        if (dacId && medias.length) await uploadMedias(String(dacId))
      }
      onSaved()
    } catch (e: any) {
      setErr(e?.message || 'Enregistrement impossible.')
    } finally {
      setSaving(false)
    }
  }

  return createPortal(
    <>
      <div
        className="fixed inset-0 bg-ink-900/10 z-40 animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className="fixed top-0 end-0 h-full bg-paper border-s border-ink-200 shadow-raise-lg z-[9999] flex flex-col animate-slide-in-l"
        style={{ width: 'min(560px, 94vw)' }}
        role="dialog"
        aria-modal="true"
        aria-label={isEdit ? tt("Modifier le DR/SV") : tt("Nouveau DR/SV")}
      >
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent">
          <div className="flex items-start gap-3 min-w-0">
            <div className="h-10 w-10 rounded-md bg-accent-100 border border-accent-300 flex items-center justify-center shadow-flat shrink-0">
              <Building2 className="h-5 w-5 text-accent-700" />
            </div>
            <div className="min-w-0">
              <div className="label-micro mb-1">
                {isEdit ? tt("Édition DR/SV") : tt("Création DR/SV")}
              </div>
              <div className="font-display text-xl text-ink-900 leading-tight truncate">
                {isEdit ? editing?.intitule || tt("Modifier le DR/SV") : tt("Nouveau DR/SV")}
              </div>
            </div>
          </div>
          <button onClick={onClose} className="btn-outline h-8 w-8 p-0" aria-label={tt("Fermer")}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={submit} className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto mp-scroll p-5 space-y-6">
            {err && (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-danger">
                {err}
              </div>
            )}

            {/* ── Identification ── */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Building2 size={14} className="text-accent-600" />
                <span className="label-micro">{tt("Identification")}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label={tt("Code")} required>
                  <Input
                    value={f.code}
                    required
                    disabled={isEdit}
                    onChange={(e) => set('code', e.target.value)}
                  />
                </Field>
                <Field label={tt("Sigle")}>
                  <Input value={f.sigle} onChange={(e) => set('sigle', e.target.value)} />
                </Field>
              </div>
              <Field label={tt("Intitulé")} required>
                <Input
                  value={f.intitule}
                  required
                  onChange={(e) => set('intitule', e.target.value)}
                />
              </Field>
              {!isEdit && (
                <Field label={tt("Type de centre")}>
                  <Input
                    value={f.type_centre}
                    onChange={(e) => set('type_centre', e.target.value)}
                  />
                </Field>
              )}
            </section>

            {/* ── Localisation ── */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <MapPin size={14} className="text-accent-600" />
                <span className="label-micro">{tt("Localisation")}</span>
              </div>
              <div className="space-y-1.5">
                <div
                  ref={mapEl}
                  className="h-[260px] w-full rounded-md border border-ink-200 overflow-hidden shadow-flat z-0"
                />
                <div className="flex items-center gap-1.5 text-[11px] text-ink-500">
                  <Crosshair size={12} className="text-accent-600" />{tt("Cliquez ou déplacez le marqueur pour poser les coordonnées — la commune la plus proche se renseigne automatiquement.")}</div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label={tt("Région")}>
                  <Select value={f.region} onChange={(e) => pickRegion(e.target.value)}>
                    <option value="">{tt("— Sélectionner —")}</option>
                    {regionUnknown && <option value={f.region}>{f.region}</option>}
                    {SENEGAL_GEO.map((r) => (
                      <option key={r.region} value={r.region}>
                        {r.region}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label={tt("Département")}>
                  <Select
                    value={f.departement}
                    onChange={(e) => pickDepartement(e.target.value)}
                    disabled={!regionObj && !regionUnknown}
                  >
                    <option value="">{tt("— Sélectionner —")}</option>
                    {departementUnknown && (
                      <option value={f.departement}>{f.departement}</option>
                    )}
                    {regionObj?.departements.map((d) => (
                      <option key={d.nom} value={d.nom}>
                        {d.nom}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label={tt("Commune")}>
                  <Select
                    value={f.commune}
                    onChange={(e) => pickCommune(e.target.value)}
                    disabled={!departementObj && !departementUnknown}
                  >
                    <option value="">{tt("— Sélectionner —")}</option>
                    {communeUnknown && <option value={f.commune}>{f.commune}</option>}
                    {departementObj?.communes.map((c) => (
                      <option key={c.nom} value={c.nom}>
                        {c.nom}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
              <Field label={tt("Adresse")}>
                <Textarea value={f.adresse} onChange={(e) => set('adresse', e.target.value)} />
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label={tt("Latitude")} hint="coordonnees_gps.lat">
                  <Input
                    type="number"
                    step="any"
                    value={f.lat}
                    onChange={(e) => onLatLngInput('lat', e.target.value)}
                  />
                </Field>
                <Field label={tt("Longitude")} hint="coordonnees_gps.lng">
                  <Input
                    type="number"
                    step="any"
                    value={f.lng}
                    onChange={(e) => onLatLngInput('lng', e.target.value)}
                  />
                </Field>
              </div>
            </section>

            {/* ── Caractéristiques ── */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Ruler size={14} className="text-accent-600" />
                <span className="label-micro">{tt("Caractéristiques")}</span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Field label={tt("Superficie (ha)")}>
                  <Input
                    type="number"
                    step="any"
                    value={f.superficie_ha}
                    onChange={(e) => set('superficie_ha', e.target.value)}
                  />
                </Field>
                <Field label={tt("Nb GEA")}>
                  <Input
                    type="number"
                    value={f.nb_gea}
                    onChange={(e) => set('nb_gea', e.target.value)}
                  />
                </Field>
              </div>
            </section>

            {/* ── Médias liés au DAC (dynamiques) ── */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Paperclip size={14} className="text-accent-600" />
                  <span className="label-micro">{tt("Médias du DR/SV")}</span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => mediaRef.current?.click()}
                >
                  <Plus className="h-3.5 w-3.5" />{" "}{tt("Ajouter des médias")}</Button>
              </div>
              <input
                ref={mediaRef}
                type="file"
                multiple
                className="hidden"
                onChange={(e) => {
                  addMedias(e.target.files)
                  e.currentTarget.value = ''
                }}
              />
              <div className="space-y-3">
                {medias.length === 0 && (
                  <div className="rounded-md border border-dashed border-ink-300 bg-ink-50/40 p-3 text-[12px] text-ink-500 text-center">{tt("Aucun média. Les fichiers seront chargés après enregistrement du DR/SV.")}</div>
                )}
                {medias.map((m, i) => (
                  <div
                    key={i}
                    className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-md border border-ink-200 p-3 bg-paper hover:shadow-raise transition-shadow"
                  >
                    <div className="h-14 w-14 rounded-md border border-ink-200 bg-ink-50 overflow-hidden flex items-center justify-center shrink-0 shadow-flat">
                      {m.preview ? (
                        <img src={m.preview} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <FileText className="h-6 w-6 text-ink-300" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-3 gap-x-4 gap-y-3">
                      <Field label={tt("Nom")}>
                        <Input value={m.nom} onChange={(e) => updMedia(i, 'nom', e.target.value)} />
                      </Field>
                      <Field label={tt("Type")}>
                        <Input
                          value={m.media_type}
                          onChange={(e) => updMedia(i, 'media_type', e.target.value)}
                          placeholder={tt("photo / document")}
                        />
                      </Field>
                      <Field label={tt("Tags")}>
                        <Input
                          value={m.tags}
                          onChange={(e) => updMedia(i, 'tags', e.target.value)}
                          placeholder={tt("séparés par des virgules")}
                        />
                      </Field>
                      <Field label={tt("Description")} className="sm:col-span-3">
                        <Input
                          value={m.description}
                          onChange={(e) => updMedia(i, 'description', e.target.value)}
                          placeholder={tt("Description")}
                        />
                      </Field>
                    </div>
                    <div className="flex sm:flex-col gap-1 shrink-0 self-end sm:self-center">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => moveMedia(i, -1)}
                        title={tt("Monter")}
                        disabled={i === 0}
                      >
                        <ArrowUp className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => moveMedia(i, 1)}
                        title={tt("Descendre")}
                        disabled={i === medias.length - 1}
                      >
                        <ArrowDown className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => rmMedia(i)}
                        className="text-danger"
                        title={tt("Supprimer")}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
                <p className="text-[11px] text-ink-500">{tt("Les médias seront sauvegarder")}{" "}<code>uploadMediaEntite('dac', id, …)</code>{" "}{tt("dans l'ordre affiché, après l'enregistrement du DR/SV.")}</p>
              </div>
            </section>

            {/* ── Encadrement + Statut : uniquement en édition ── */}
            {isEdit && (
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <Crown size={14} className="text-accent-600" />
                  <span className="label-micro">{tt("Encadrement & statut")}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label={tt("Chef de centre")} hint={tt("Employé sélectionnable")}>
                    <Select
                      value={f.chef_centre_id}
                      onChange={(e) => set('chef_centre_id', e.target.value)}
                    >
                      <option value="">{tt("— Aucun —")}</option>
                      {employes.map((e) => (
                        <option key={e.id} value={String(e.id)}>
                          {empLabel(e)} (#{e.id})
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label={tt("Chef adjoint")} hint={tt("Employé sélectionnable")}>
                    <Select
                      value={f.chef_adjoint_id}
                      onChange={(e) => set('chef_adjoint_id', e.target.value)}
                    >
                      <option value="">{tt("— Aucun —")}</option>
                      {employes.map((e) => (
                        <option key={e.id} value={String(e.id)}>
                          {empLabel(e)} (#{e.id})
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>
                <Field label={tt("Statut")}>
                  <Select
                    value={f.actif ? '1' : '0'}
                    onChange={(e) => set('actif', e.target.value === '1')}
                  >
                    <option value="1">{tt("Actif")}</option>
                    <option value="0">{tt("Inactif")}</option>
                  </Select>
                </Field>
              </section>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-ink-200 bg-ink-50/60">
            <Button type="button" variant="ghost" onClick={onClose}>{tt("Annuler")}</Button>
            <Button type="submit" variant="accent" loading={saving}>
              {isEdit ? tt("Enregistrer") : tt("Créer le DR/SV")}
            </Button>
          </div>
        </form>
      </aside>
    </>,
    document.body
  )
}