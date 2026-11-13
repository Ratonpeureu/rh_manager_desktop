import React, { useCallback, useMemo, useRef, useState } from 'react'
import toast, { Toaster } from 'react-hot-toast'
import {
  PenTool, Stamp, UploadCloud, Sparkles, Save, X, Trash2, RotateCcw,
  Image as ImageIcon, SlidersHorizontal, ChevronDown, CheckCircle,
} from 'lucide-react'
import { api } from '../lib/api'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Field } from '../components/ui/Field'
import { Spinner } from '../components/ui/Loading'
import { List } from 'lucide-react'
import ScannedElementsTab from './ScannedElementList'
import { tt } from '@/i18n/translate';
/* ═══════════════════════════════════════════════════════════════════════
   CLIENTS API — 100% backend (polling task via api())
   /api/scanned-elements/traiter  · /api/scanned-elements/save
   ═══════════════════════════════════════════════════════════════════════ */
function scanTraiter(payload: {
  image_b64: string
  type_image: string
  couleur_tampon?: string
  options?: Record<string, any> | null
}) {
  return api('/api/scanned-elements/traiter', {
    method: 'POST',
    body: {
      image_b64: payload.image_b64,
      type_image: payload.type_image,
      couleur_tampon: payload.couleur_tampon ?? 'auto',
      options: payload.options ?? null,
    },
  })
}

function scanSave(payload: {
  employe_id: string
  image_b64: string
  type_image: string
  couleur_tampon?: string
  options?: Record<string, any> | null
  notes?: string | null
}) {
  return api('/api/scanned-elements/save', {
    method: 'POST',
    body: {
      employe_id: payload.employe_id,
      image_b64: payload.image_b64,
      type_image: payload.type_image,
      couleur_tampon: payload.couleur_tampon ?? 'auto',
      options: payload.options ?? null,
      notes: payload.notes ?? null,
    },
  })
}

/* ═══════════════════════════════════════════════════════════════════════
   HELPERS (présentation / conversion fichier → base64 brut)
   ═══════════════════════════════════════════════════════════════════════ */
type TypeImage = 'signature' | 'tampon'
type CouleurTampon = 'auto' | 'bleu' | 'rouge' | 'noir'

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const res = String(reader.result || '')
      const comma = res.indexOf(',')
      resolve(comma >= 0 ? res.slice(comma + 1) : res)
    }
    reader.onerror = () => reject(new Error(tt("Lecture du fichier impossible")))
    reader.readAsDataURL(file)
  })
}

const COULEURS: { v: CouleurTampon; l: string }[] = [
  { v: 'auto', l: tt("Auto") },
  { v: 'bleu', l: tt("Bleu") },
  { v: 'rouge', l: tt("Rouge") },
  { v: 'noir', l: tt("Noir") },
]

/* ═══════════════════════════════════════════════════════════════════════
   COMPOSANT PRINCIPAL — TAB SCAN SIGNATURE / TAMPON
   ═══════════════════════════════════════════════════════════════════════ */
export function ScanTab() {
  const [typeImage, setTypeImage] = useState<TypeImage>('signature')
  const [couleurTampon, setCouleurTampon] = useState<CouleurTampon>('auto')

  // Fichier source
  const [sourceB64, setSourceB64] = useState<string>('')
  const [sourcePreview, setSourcePreview] = useState<string>('') // data URL pour affichage
  const [fileName, setFileName] = useState<string>('')

  // Options backend
  const [showOptions, setShowOptions] = useState(false)
  const [seuilBlanc, setSeuilBlanc] = useState<string>('')     // signature
  const [contraste, setContraste] = useState<string>('')       // signature
  const [toleranceFond, setToleranceFond] = useState<string>('') // tampon

  // Résultat traitement
  const [processing, setProcessing] = useState(false)
  const [resultat, setResultat] = useState<any | null>(null)

  // Enregistrement
  const [employeId, setEmployeId] = useState('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  const [dragOver, setDragOver] = useState(false)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const buildOptions = useCallback((): Record<string, any> | null => {
    const opts: Record<string, any> = {}
    if (typeImage === 'signature') {
      if (seuilBlanc.trim() !== '' && !isNaN(Number(seuilBlanc))) opts.seuil_blanc = Number(seuilBlanc)
      if (contraste.trim() !== '' && !isNaN(Number(contraste))) opts.contraste = Number(contraste)
    } else {
      if (toleranceFond.trim() !== '' && !isNaN(Number(toleranceFond))) opts.tolerance_fond = Number(toleranceFond)
    }
    return Object.keys(opts).length ? opts : null
  }, [typeImage, seuilBlanc, contraste, toleranceFond])

  const loadFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) { toast.error(tt("Sélectionnez un fichier image")); return }
    try {
      const b64 = await fileToBase64(file)
      setSourceB64(b64)
      setSourcePreview(URL.createObjectURL(file))
      setFileName(file.name)
      setResultat(null)
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur lecture fichier"))
    }
  }, [])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) loadFile(file)
  }, [loadFile])

  const handleTraiter = async () => {
    if (!sourceB64) { toast.error(tt("Chargez une image")); return }
    setProcessing(true)
    setResultat(null)
    try {
      const res = await scanTraiter({
        image_b64: sourceB64,
        type_image: typeImage,
        couleur_tampon: typeImage === 'tampon' ? couleurTampon : 'auto',
        options: buildOptions(),
      })
      setResultat(res)
      toast.success(tt("Image traitée"))
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur traitement"))
    } finally {
      setProcessing(false)
    }
  }

  const handleSave = async () => {
    if (!sourceB64) { toast.error(tt("Chargez une image")); return }
    if (!employeId.trim()) { toast.error(tt("ID de l'employé requis")); return }
    setSaving(true)
    try {
      const res = await scanSave({
        employe_id: employeId.trim(),
        image_b64: sourceB64,
        type_image: typeImage,
        couleur_tampon: typeImage === 'tampon' ? couleurTampon : 'auto',
        options: buildOptions(),
        notes: notes.trim() || null,
      })
      toast.success(tt("Élément enregistré"))
      // Le backend renvoie l'objet ScannedElement complet → on l'affiche comme résultat
      if (res) {
        setResultat({
          image_traitee_b64: res.image_data_b64 ?? resultat?.image_traitee_b64,
          apercu_b64: res.apercu_b64 ?? resultat?.apercu_b64,
          type_detecte: res.type_detecte ?? resultat?.type_detecte,
          taille_px: [res.largeur_px, res.hauteur_px],
          taille_ko: res.taille_ko,
          format: res.format,
          _saved_id: res.id,
        })
      }
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur enregistrement"))
    } finally {
      setSaving(false)
    }
  }

  const reset = () => {
    setSourceB64('')
    setSourcePreview('')
    setFileName('')
    setResultat(null)
    setNotes('')
    if (inputRef.current) inputRef.current.value = ''
  }

  const traiteeDataUrl = useMemo(
    () => (resultat?.image_traitee_b64 ? `data:image/png;base64,${resultat.image_traitee_b64}` : ''),
    [resultat],
  )
  const apercuDataUrl = useMemo(
    () => (resultat?.apercu_b64 ? `data:image/jpeg;base64,${resultat.apercu_b64}` : ''),
    [resultat],
  )

  return (
    <div className="relative space-y-6 pb-16 animate-fade-in">
      <Toaster position="top-right" />

      {/* HEADER */}
      <header className="relative panel overflow-hidden animate-slide-up"
        style={{ background: 'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 55%, #FFFDF2 100%)' }}>
        <div className="absolute inset-0 pointer-events-none opacity-50"
          style={{ backgroundImage: 'radial-gradient(rgba(15,14,10,0.06) 1px, transparent 1px)', backgroundSize: '14px 14px' }} />
        <div className="absolute -top-24 -end-24 h-72 w-72 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(245,197,24,0.4) 0%, transparent 70%)' }} />
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />
        <div className="relative px-6 lg:px-8 py-6">
          <div className="label-micro mb-3 flex items-center gap-2">
            <PenTool size={12} style={{ color: '#D97706' }} />{tt("Éléments numérisés")}</div>
          <h1 className="font-display text-4xl md:text-5xl leading-[1.05] text-ink-900 tracking-tight">{tt("Scan de")}{" "}<em className="not-italic relative inline-block">
              <span className="relative z-10 text-gradient-y">signature</span>
              <span className="absolute start-0 end-0 bottom-1 h-3 -z-0 rounded-sm"
                style={{ background: 'linear-gradient(90deg, rgba(245,197,24,0.4) 0%, rgba(245,197,24,0.15) 100%)' }} />
            </em>{" "}{tt("& tampon")}</h1>
          <p className="mt-2 max-w-xl text-sm text-ink-600">{tt("Nettoyez une signature ou un tampon numérisé (fond transparent) puis enregistrez-le pour un employé.")}</p>
        </div>
      </header>

      {/* CHOIX DU TYPE */}
      <section className="panel p-2 flex flex-wrap gap-1 animate-slide-up">
        <TypeBtn active={typeImage === 'signature'} onClick={() => { setTypeImage('signature'); setResultat(null) }}
          icon={PenTool} label={tt("Signature")} />
        <TypeBtn active={typeImage === 'tampon'} onClick={() => { setTypeImage('tampon'); setResultat(null) }}
          icon={Stamp} label={tt("Tampon")} />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* ─────────── COLONNE GAUCHE : SOURCE + OPTIONS ─────────── */}
        <div className="space-y-4">
          {/* Zone d'upload */}
          <div className="panel overflow-hidden">
            <div className="p-4 border-b-2 border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent">
              <div className="label-micro">{tt("1. Image source")}</div>
            </div>
            <div className="p-4">
              <div
                onClick={() => inputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
                onDragLeave={() => setDragOver(false)}
                onDrop={onDrop}
                className="rounded-md border-2 border-dashed p-6 text-center cursor-pointer transition-all"
                style={{
                  borderColor: dragOver ? '#F5C518' : '#D9D6C6',
                  background: dragOver ? 'linear-gradient(180deg, #FFFDF2 0%, #FFF8D6 100%)' : '#FFFFFF',
                }}>
                {sourcePreview ? (
                  <div className="space-y-3">
                    <img src={sourcePreview} alt={tt("Aperçu source")} className="max-h-48 mx-auto rounded-md border border-ink-200 shadow-flat" />
                    <div className="text-[12px] text-ink-600 truncate">{fileName}</div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="inline-flex items-center justify-center h-12 w-12 rounded-full bg-white border border-ink-200 shadow-raise">
                      <UploadCloud className="h-5 w-5 text-ink-400" />
                    </div>
                    <div className="text-sm font-semibold text-ink-700">{tt("Glissez une image ou cliquez")}</div>
                    <div className="text-[11px] text-ink-500">{tt("PNG, JPEG… —")}{" "}{typeImage === 'signature' ? 'signature' : tt("tampon / cachet")}</div>
                  </div>
                )}
              </div>
              <input ref={inputRef} type="file" accept="image/*" className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) loadFile(f) }} />
              {sourcePreview && (
                <div className="mt-3 flex justify-end">
                  <button onClick={reset} className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink-600 hover:text-rose-600 transition-colors">
                    <Trash2 size={14} />{tt("Retirer l'image")}</button>
                </div>
              )}
            </div>
          </div>

          {/* Couleur du tampon (tampon uniquement) */}
          {typeImage === 'tampon' && (
            <div className="panel p-4">
              <div className="label-micro mb-2">{tt("Couleur de l'encre")}</div>
              <div className="grid grid-cols-4 gap-2">
                {COULEURS.map((c) => {
                  const sel = couleurTampon === c.v
                  return (
                    <button key={c.v} type="button" onClick={() => setCouleurTampon(c.v)}
                      className="p-2.5 rounded-md border text-center transition-all text-[12px] font-semibold"
                      style={{
                        borderColor: sel ? '#F5C518' : '#D9D6C6',
                        background: sel ? 'linear-gradient(180deg, #FFFDF2 0%, #FFF8D6 100%)' : '#FFFFFF',
                        color: sel ? '#0F0E0A' : '#494638',
                      }}>{c.l}</button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Options avancées backend */}
          <div className="panel overflow-hidden">
            <button type="button" onClick={() => setShowOptions((s) => !s)}
              className="w-full px-4 py-3 flex items-center gap-3 text-start hover:bg-ink-50/40 transition-colors">
              <span className="inline-flex items-center justify-center h-8 w-8 rounded-md shrink-0 bg-ink-50 border border-ink-200">
                <SlidersHorizontal size={16} style={{ color: '#494638' }} />
              </span>
              <span className="flex-1 text-sm font-semibold text-ink-900">{tt("Options de traitement")}</span>
              <ChevronDown size={18} style={{ color: '#928E7C', transform: showOptions ? 'rotate(180deg)' : undefined, transition: 'transform 0.2s' }} />
            </button>
            {showOptions && (
              <div className="px-4 pb-4 pt-1 border-t border-ink-200/60 space-y-3">
                {typeImage === 'signature' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Field label={tt("Seuil blanc")} hint={tt("Défaut backend : 200")}>
                      <Input type="number" value={seuilBlanc} onChange={(e) => setSeuilBlanc(e.target.value)} placeholder="200" className="font-mono" />
                    </Field>
                    <Field label={tt("Contraste")} hint={tt("Défaut backend : 2.2")}>
                      <Input type="number" step="0.1" value={contraste} onChange={(e) => setContraste(e.target.value)} placeholder="2.2" className="font-mono" />
                    </Field>
                  </div>
                ) : (
                  <Field label={tt("Tolérance fond")} hint={tt("Défaut backend : 30")}>
                    <Input type="number" value={toleranceFond} onChange={(e) => setToleranceFond(e.target.value)} placeholder="30" className="font-mono" />
                  </Field>
                )}
                <div className="text-[11px] text-ink-500">{tt("Laissez vide pour utiliser les valeurs par défaut.")}</div>
              </div>
            )}
          </div>

          {/* Bouton traiter */}
          <Button onClick={handleTraiter} disabled={processing || !sourceB64} className="btn-accent w-full h-11">
            {processing ? <Spinner className="h-4 w-4" /> : <Sparkles size={16} />}{tt("Traiter l'image")}</Button>
        </div>

        {/* ─────────── COLONNE DROITE : RÉSULTAT + ENREGISTREMENT ─────────── */}
        <div className="space-y-4">
          <div className="panel overflow-hidden">
            <div className="p-4 border-b-2 border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent flex items-center justify-between">
              <div className="label-micro">{tt("2. Résultat traité")}</div>
              {resultat?.type_detecte && <span className="tag-accent">{resultat.type_detecte}</span>}
            </div>
            <div className="p-4">
              {!resultat ? (
                <div className="py-14 text-center">
                  <div className="inline-flex items-center justify-center h-12 w-12 rounded-full bg-white border border-ink-200 shadow-raise mb-3">
                    <ImageIcon className="h-5 w-5 text-ink-400" />
                  </div>
                  <div className="text-sm text-ink-600 font-medium">{tt("Lancez le traitement pour voir le résultat")}</div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Image traitée (fond damier pour montrer la transparence) */}
                  {traiteeDataUrl && (
                    <div className="rounded-md border border-ink-200 shadow-flat overflow-hidden">
                      <div className="flex items-center justify-center p-6"
                        style={{
                          backgroundImage:
                            'linear-gradient(45deg, #EDEAE0 25%, transparent 25%), linear-gradient(-45deg, #EDEAE0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #EDEAE0 75%), linear-gradient(-45deg, transparent 75%, #EDEAE0 75%)',
                          backgroundSize: '16px 16px',
                          backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0',
                        }}>
                        <img src={traiteeDataUrl} alt={tt("Image traitée")} className="max-h-56 max-w-full" />
                      </div>
                    </div>
                  )}

                  {/* Métadonnées renvoyées  */}
                  <div className="grid grid-cols-3 gap-2">
                    <MetaBox label={tt("Dimensions")} value={Array.isArray(resultat.taille_px) ? `${resultat.taille_px[0]}×${resultat.taille_px[1]} px` : '—'} />
                    <MetaBox label={tt("Taille")} value={resultat.taille_ko != null ? `${resultat.taille_ko} Ko` : '—'} />
                    <MetaBox label={tt("Format")} value={resultat.format || '—'} />
                  </div>

                  {/* Aperçu miniature (JPEG fond blanc) */}
                  {apercuDataUrl && (
                    <div>
                      <div className="label-micro mb-1.5">{tt("Aperçu")}</div>
                      <img src={apercuDataUrl} alt={tt("Aperçu")} className="h-24 rounded-md border border-ink-200 shadow-flat" />
                    </div>
                  )}

                  {resultat._saved_id && (
                    <div className="flex items-center gap-2 p-2.5 rounded-md border border-emerald-200 bg-emerald-50 text-[12px] text-emerald-800">
                      <CheckCircle size={14} />{tt("Enregistré — ID")}{" "}<span className="font-mono font-semibold">{resultat._saved_id}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Enregistrement */}
          <div className="panel overflow-hidden">
            <div className="p-4 border-b-2 border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent">
              <div className="label-micro">{tt("3. Enregistrer pour un employé")}</div>
            </div>
            <div className="p-4 space-y-3">
              <Field label={tt("ID de l'employé *")} hint={tt("Identifiant de l'employé concerné")}>
                <Input value={employeId} onChange={(e) => setEmployeId(e.target.value)} placeholder="emp_..." className="font-mono" />
              </Field>
              <Field label={tt("Notes")} hint={tt("Optionnel")}>
                <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={tt("Note éventuelle…")} />
              </Field>
              <div className="flex items-center gap-2">
                <Button onClick={handleSave} disabled={saving || !sourceB64 || !employeId.trim()} className="btn-primary flex-1 h-11">
                  {saving ? <Spinner className="h-4 w-4" /> : <Save size={16} />}{tt("Traiter & enregistrer")}</Button>
                <Button onClick={reset} className="btn-ghost h-11">
                  <RotateCcw size={16} />{tt("Réinitialiser")}</Button>
              </div>
              <div className="text-[11px] text-ink-500 leading-relaxed">{tt("« Traiter & enregistrer » envoie l'image brute qui la nettoie puis la sauvegarde en base pour l'employé.")}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}


export default function ScanSignatureTab() {
  const [tab, setTab] = useState<'scan' | 'liste'>('scan')

  return (
    <div className="space-y-6">
      {/* Navigation onglets */}
      <section className="panel p-2 flex flex-wrap gap-1">
        <TabBtn
          active={tab === 'scan'}
          onClick={() => setTab('scan')}
          icon={PenTool}
          label={tt("Scanner")}
        />
        <TabBtn
          active={tab === 'liste'}
          onClick={() => setTab('liste')}
          icon={List}
          label={tt("Éléments scannés")}
        />
      </section>

      {/* Contenu de l'onglet actif */}
      {tab === 'scan' ? <ScanTab /> : <ScannedElementsTab />}
    </div>
  )
}

function TabBtn({
  active, onClick, icon: Icon, label,
}: { active: boolean; onClick: () => void; icon: any; label: string }) {
  return (
    <button onClick={onClick}
      className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 h-11 rounded-md text-sm font-semibold transition-all"
      style={{
        background: active ? 'linear-gradient(135deg, #FFFDF2 0%, #FFF8D6 100%)' : 'transparent',
        border: active ? '1px solid #F5C518' : '1px solid transparent',
        color: active ? '#0F0E0A' : '#494638',
        boxShadow: active ? '0 2px 8px -2px rgba(245,197,24,0.35)' : undefined,
      }}>
      <Icon className="h-4 w-4" strokeWidth={2.4} />
      {label}
    </button>
  )
}
/* ═══════════════════════════════════════════════════════════════════════
   PETITS COMPOSANTS UI
   ═══════════════════════════════════════════════════════════════════════ */
function TypeBtn({
  active, onClick, icon: Icon, label,
}: { active: boolean; onClick: () => void; icon: any; label: string }) {
  return (
    <button onClick={onClick}
      className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 h-11 rounded-md text-sm font-semibold transition-all"
      style={{
        background: active ? 'linear-gradient(135deg, #FFFDF2 0%, #FFF8D6 100%)' : 'transparent',
        border: active ? '1px solid #F5C518' : '1px solid transparent',
        color: active ? '#0F0E0A' : '#494638',
        boxShadow: active ? '0 2px 8px -2px rgba(245,197,24,0.35)' : undefined,
      }}>
      <Icon className="h-4 w-4" strokeWidth={2.4} />
      {label}
    </button>
  )
}

function MetaBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="panel px-3 py-2.5">
      <div className="label-micro">{label}</div>
      <div className="text-[13px] font-semibold text-ink-900 mt-0.5 truncate">{value}</div>
    </div>
  )
}