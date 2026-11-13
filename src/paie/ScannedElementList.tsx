import React, { useCallback, useEffect, useState } from 'react'
import {
  Stamp,
  PenLine,
  RefreshCw,
  ImageOff,
  Ruler,
  FileType2,
  HardDrive,
  User,
  StickyNote,
  Layers,
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  getScannedElements,
  type ScannedElementListItem,
} from '@/lib/scan_sign_api'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

type Filtre = '' | 'signature' | 'tampon'

const FILTRES: { value: Filtre; label: string; icon: any }[] = [
  { value: '', label: tt("Tous"), icon: Layers },
  { value: 'signature', label: tt("Signatures"), icon: PenLine },
  { value: 'tampon', label: tt("Tampons"), icon: Stamp },
]

export default function ScannedElementsTab() {
  const [items, setItems] = useState<ScannedElementListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filtre, setFiltre] = useState<Filtre>('')

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await getScannedElements(filtre || undefined)
      setItems(Array.isArray(res) ? res : [])
    } catch (e: any) {
      setError(e?.message ?? tt("Erreur lors du chargement des éléments scannés."))
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [filtre])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Barre : filtres + rafraîchir */}
      <section className="panel p-4 flex flex-wrap items-center gap-3 justify-between">
        <div className="label-micro flex items-center gap-1.5">
          <Layers className="h-3 w-3 text-accent-600" />{" "}{tt("Éléments scannés")}</div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1">
            {FILTRES.map((f) => {
              const active = filtre === f.value
              return (
                <button
                  key={f.value || 'all'}
                  onClick={() => setFiltre(f.value)}
                  className={[
                    'inline-flex items-center gap-1.5 h-9 px-3 rounded-md text-sm font-semibold border transition-colors',
                    active
                      ? 'bg-accent-50 border-accent-300 text-accent-700'
                      : 'bg-white border-ink-200 text-ink-600 hover:bg-ink-50',
                  ].join(' ')}
                >
                  <f.icon className="h-3.5 w-3.5" strokeWidth={2.4} />
                  {f.label}
                </button>
              )
            })}
          </div>

          <button
            onClick={load}
            disabled={loading}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-ink-200 bg-white text-ink-700 text-sm font-semibold hover:bg-ink-50 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
              strokeWidth={2.6}
            />{tt("Actualiser")}</button>
        </div>
      </section>

      {/* Contenu */}
      {loading ? (
        <div className="panel p-10 flex flex-col items-center justify-center gap-3 text-ink-500">
          <RefreshCw className="h-6 w-6 animate-spin text-accent-600" />
          <span className="text-sm">{tt("Chargement des éléments scannés…")}</span>
        </div>
      ) : error ? (
        <div className="panel p-10 flex flex-col items-center justify-center gap-2 text-center">
          <ImageOff className="h-8 w-8 text-ink-400" />
          <div className="font-semibold text-ink-900">{tt("Erreur")}</div>
          <div className="text-sm text-ink-500">{error}</div>
          <button
            onClick={load}
            className="mt-2 inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-ink-200 bg-white text-ink-700 text-sm font-semibold hover:bg-ink-50"
          >
            <RefreshCw className="h-4 w-4" />{" "}{tt("Réessayer")}</button>
        </div>
      ) : items.length === 0 ? (
        <div className="panel p-10 flex flex-col items-center justify-center gap-2 text-center">
          <ImageOff className="h-8 w-8 text-ink-400" />
          <div className="font-semibold text-ink-900">{tt("Aucun élément")}</div>
          <div className="text-sm text-ink-500">{tt("Aucune signature ou tampon scanné pour ce filtre.")}</div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((it) => (
            <ScannedCard key={it.id} item={it} />
          ))}
        </div>
      )}
    </div>
  )
}

/* ── Carte élément scanné ─────────────────────────────────────────────── */
function ScannedCard({ item }: { item: ScannedElementListItem }) {
  const isTampon = item.type_image === 'tampon'
  const TypeIcon = isTampon ? Stamp : PenLine

  const src = item.apercu_b64
    ? `data:image/${item.format || 'png'};base64,${item.apercu_b64}`
    : null

  return (
    <div className="panel overflow-hidden animate-slide-up">
      {/* Aperçu */}
      <div className="relative h-40 bg-ink-50 border-b border-ink-200 flex items-center justify-center overflow-hidden">
        {src ? (
          <img
            src={src}
            alt={`${item.type_image} — ${item.type_detecte}`}
            className="max-h-full max-w-full object-contain"
            loading="lazy"
          />
        ) : (
          <div className="flex flex-col items-center gap-1 text-ink-400">
            <ImageOff className="h-6 w-6" />
            <span className="text-[11px]">{tt("Pas d'aperçu")}</span>
          </div>
        )}

        <span className="absolute top-2 start-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-ink-900 text-accent-400 text-[10px] font-bold uppercase tracking-wider">
          <TypeIcon className="h-3 w-3" /> {item.type_image}
        </span>
      </div>

      {/* Métadonnées (tous les champs backend) */}
      <div className="p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="text-sm font-semibold text-ink-900 truncate">
            {item.type_detecte || '—'}
          </div>
          <span className="text-[10px] font-mono text-ink-400">
            #{String(item.id).slice(0, 8)}
          </span>
        </div>

        <MetaRow
          icon={Ruler}
          value={`${item.largeur_px} × ${item.hauteur_px} px`}
        />
        <MetaRow
          icon={FileType2}
          value={(item.format || '—').toUpperCase()}
        />
        <MetaRow icon={HardDrive} value={`${item.taille_ko} Ko`} />
        {item.employe_id && (
          <MetaRow icon={User} value={`Employé : ${item.employe_id}`} />
        )}
        {item.notes && <MetaRow icon={StickyNote} value={item.notes} />}

        <div className="pt-1 text-[11px] text-ink-500">{tt("Scanné le {{formatDate}}", { formatDate: formatDate(item.created_at) })}</div>
      </div>
    </div>
  )
}

function MetaRow({ icon: Icon, value }: { icon: any; value: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-sm text-ink-700 min-w-0">
      <Icon className="h-3.5 w-3.5 text-ink-400 shrink-0" />
      <span className="truncate">{value}</span>
    </div>
  )
}

function formatDate(v?: string) {
  if (!v) return '—'
  const d = new Date(v)
  return isNaN(d.getTime()) ? v : d.toLocaleString(appLocale())
}