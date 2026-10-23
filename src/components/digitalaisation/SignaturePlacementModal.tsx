import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import toast from 'react-hot-toast'
import { Loader2, Plus, Sparkles, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import type { PositionPlacee, RapportSignatures, SignaturesParRole } from '@/lib/document_temp_api'
import { libelleRole, messageHumain } from './docxRender'
import { SelectionSignatures, nbElementsChoisis, type SignataireOption } from './SignaturesOptionsEditor'
import {
  apposerSurDocument,
  pagesDuDocument,
  proportionsParDefaut,
  suggererSignatures,
  type RenduPages,
  type ScannedElementDTO,
} from './signaturesApi'
import { deplacer, redimensionner, resumeRapport, tailleNaturelle } from './signaturesVm'

interface Item {
  uid: string
  role: string
  pos: PositionPlacee
}

type Proportions = { cible_signature: number; cible_tampon: number }
// utilisé uniquement si GET /api/apposition/reglages échoue
const PROPORTIONS_SECOURS: Proportions = { cible_signature: 0.22, cible_tampon: 0.17 }

const nouvelUid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2)

// ═════════════ Une page + ses éléments déplaçables ═════════════
function PageCanvas({
  numero,
  imageB64,
  items,
  elements,
  selectedUid,
  onSelect,
  onChange,
  onRemove,
}: {
  numero: number
  imageB64: string
  items: Item[]
  elements: Map<string, ScannedElementDTO>
  selectedUid: string | null
  onSelect: (uid: string | null) => void
  onChange: (uid: string, pos: PositionPlacee) => void
  onRemove: (uid: string) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const drag = useRef<{
    uid: string
    mode: 'move' | 'resize'
    x: number
    y: number
    start: PositionPlacee
    W: number
    H: number
    aspect: number
  } | null>(null)

  const dims = () => {
    const r = ref.current?.getBoundingClientRect()
    return r ? { W: r.width, H: r.height } : null
  }

  const debut = (e: React.PointerEvent, it: Item, mode: 'move' | 'resize') => {
    const d = dims()
    if (!d) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    onSelect(it.uid)
    drag.current = {
      uid: it.uid,
      mode,
      x: e.clientX,
      y: e.clientY,
      start: it.pos,
      ...d,
      // ratio réel de la boîte au départ : le redimensionnement le conserve exactement
      aspect: (it.pos.largeur_pct * d.W) / (it.pos.hauteur_pct * d.H),
    }
  }

  const bouger = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    const page = { largeurPx: d.W, hauteurPx: d.H }
    onChange(
      d.uid,
      d.mode === 'move'
        ? deplacer(d.start, dx, dy, page)
        : redimensionner(d.start, d.start.largeur_pct + (dx / d.W) * 100, d.aspect, page),
    )
  }

  const fin = () => {
    drag.current = null
  }

  const touche = (e: React.KeyboardEvent, it: Item) => {
    const d = dims()
    if (!d) return
    const pas = e.shiftKey ? 10 : 2
    const fleches: Record<string, [number, number]> = {
      ArrowLeft: [-pas, 0],
      ArrowRight: [pas, 0],
      ArrowUp: [0, -pas],
      ArrowDown: [0, pas],
    }
    if (fleches[e.key]) {
      e.preventDefault()
      onChange(it.uid, deplacer(it.pos, fleches[e.key][0], fleches[e.key][1], { largeurPx: d.W, hauteurPx: d.H }))
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault()
      onRemove(it.uid)
    }
  }

  return (
    <div
      ref={ref}
      className="relative mx-auto mb-4 w-full max-w-[52rem] rounded-md border border-ink-200 bg-white shadow-flat"
      onPointerDown={() => onSelect(null)}
    >
      <img
        src={`data:image/png;base64,${imageB64}`}
        alt={`Page ${numero}`}
        draggable={false}
        className="pointer-events-none block w-full select-none"
      />
      <span className="absolute left-2 top-2 rounded bg-ink-900/60 px-1.5 py-0.5 text-[10px] text-white">Page {numero}</span>

      {items.map((it) => {
        const actif = it.uid === selectedUid
        const el = elements.get(it.pos.scan_id)
        return (
          <div
            key={it.uid}
            role="button"
            tabIndex={0}
            aria-label={`${libelleRole(it.role)} — déplacer (flèches), retirer (Suppr)`}
            className={`absolute cursor-move touch-none ${actif ? 'ring-2 ring-accent-500' : 'ring-1 ring-ink-300'}`}
            style={{
              left: `${it.pos.x_pct}%`,
              top: `${it.pos.y_pct}%`,
              width: `${it.pos.largeur_pct}%`,
              height: `${it.pos.hauteur_pct}%`,
              zIndex: it.pos.ordre_z,
            }}
            onPointerDown={(e) => debut(e, it, 'move')}
            onPointerMove={bouger}
            onPointerUp={fin}
            onPointerCancel={fin}
            onKeyDown={(e) => touche(e, it)}
            onFocus={() => onSelect(it.uid)}
          >
            {el?.image_b64 && (
              <img
                src={`data:image/png;base64,${el.image_b64}`}
                alt=""
                draggable={false}
                className="pointer-events-none h-full w-full select-none"
              />
            )}
            {actif && (
              <>
                <span className="absolute -top-5 left-0 whitespace-nowrap rounded bg-accent-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  {libelleRole(it.role)}
                </span>
                <button
                  type="button"
                  aria-label="Retirer"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => onRemove(it.uid)}
                  className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-white"
                >
                  <X className="h-3 w-3" />
                </button>
                <span
                  aria-hidden
                  onPointerDown={(e) => debut(e, it, 'resize')}
                  onPointerMove={bouger}
                  onPointerUp={fin}
                  onPointerCancel={fin}
                  className="absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 cursor-nwse-resize rounded-sm border border-white bg-accent-600"
                />
              </>
            )}
          </div>
        )
      })}
    </div>
  )
}

// ═════════════ Modal ═════════════
export function SignaturePlacementModal({
  documentId,
  signataires,
  roles,
  onClose,
  onApplied,
}: {
  documentId: string
  signataires: SignataireOption[]
  roles?: string[]
  onClose: () => void
  onApplied: () => void
}) {
  const [etape, setEtape] = useState<'choix' | 'placement'>('choix')
  const [selection, setSelection] = useState<SignaturesParRole>({})
  const [elements, setElements] = useState<Map<string, ScannedElementDTO>>(new Map())
  const [pages, setPages] = useState<RenduPages | null>(null)
  const [items, setItems] = useState<Item[]>([])
  const [rapport, setRapport] = useState<RapportSignatures | null>(null)
  const [proportions, setProportions] = useState<Proportions>(PROPORTIONS_SECOURS)
  const [occupe, setOccupe] = useState<null | 'suggestion' | 'manuel' | 'application'>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [selectedUid, setSelectedUid] = useState<string | null>(null)
  const [pageCible, setPageCible] = useState(1)

  useEffect(() => {
    proportionsParDefaut()
      .then(setProportions)
      .catch(() => undefined)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const enregistrer = useCallback((liste: ScannedElementDTO[]) => {
    setElements((prev) => {
      const m = new Map(prev)
      liste.forEach((e) => m.set(e.id, e))
      return m
    })
  }, [])

  const roleDe = useMemo(() => {
    const m = new Map<string, string>()
    for (const [role, ids] of Object.entries(selection)) ids.forEach((id) => !m.has(id) && m.set(id, role))
    return m
  }, [selection])

  const selectionNonVide = useMemo(
    () => Object.fromEntries(Object.entries(selection).filter(([, ids]) => ids.length > 0)),
    [selection],
  )
  const nbChoisis = nbElementsChoisis(selection)

  const chargerPages = async () => {
    const p = await pagesDuDocument(documentId, 110)
    setPages(p)
    setPageCible(p.nb_pages)
    return p
  }

  const proposer = async () => {
    setOccupe('suggestion')
    setErreur(null)
    try {
      const [, r] = await Promise.all([chargerPages(), suggererSignatures(documentId, selectionNonVide)])
      setRapport(r)
      setItems(r.positions.map((pos) => ({ uid: nouvelUid(), role: roleDe.get(pos.scan_id) ?? '', pos })))
      setSelectedUid(null)
      setEtape('placement')
    } catch (e: unknown) {
      setErreur(messageHumain(e))
    } finally {
      setOccupe(null)
    }
  }

  const placerAMain = async () => {
    setOccupe('manuel')
    setErreur(null)
    try {
      await chargerPages()
      setRapport(null)
      setItems([])
      setSelectedUid(null)
      setEtape('placement')
    } catch (e: unknown) {
      setErreur(messageHumain(e))
    } finally {
      setOccupe(null)
    }
  }

  const ajouter = (elementId: string) => {
    const el = elements.get(elementId)
    if (!el || !pages) return
    const pos = tailleNaturelle(el, { largeurPx: pages.largeur_px, hauteurPx: pages.hauteur_px }, proportions, {
      scan_id: elementId,
      page: pageCible,
      x_pct: 35,
      y_pct: 70,
    })
    const it: Item = { uid: nouvelUid(), role: roleDe.get(elementId) ?? '', pos }
    setItems((prev) => [...prev, it])
    setSelectedUid(it.uid)
  }

  const modifier = (uid: string, pos: PositionPlacee) =>
    setItems((prev) => prev.map((i) => (i.uid === uid ? { ...i, pos } : i)))

  const retirer = (uid: string) => {
    setItems((prev) => prev.filter((i) => i.uid !== uid))
    setSelectedUid((s) => (s === uid ? null : s))
  }

  const appliquer = async () => {
    if (items.length === 0) return
    setOccupe('application')
    setErreur(null)
    try {
      await apposerSurDocument(documentId, items.map((i) => i.pos))
      toast.success('Signatures apposées sur le PDF')
      onApplied()
      onClose()
    } catch (e: unknown) {
      setErreur(messageHumain(e))
    } finally {
      setOccupe(null)
    }
  }

  const resume = rapport ? resumeRapport(rapport) : null

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 animate-fade-in">
      <div className="absolute inset-0 bg-ink-900/50 backdrop-blur-sm" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="placement-titre"
        className="relative flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-xl bg-white shadow-raise-lg animate-slide-up"
      >
        <div className="flex items-start justify-between gap-3 border-b border-ink-200 px-6 py-4">
          <div>
            <div className="label-micro mb-1">Document</div>
            <h2 id="placement-titre" className="font-serif text-xl text-ink-900">
              Placer les signatures sur le PDF
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex h-8 w-8 items-center justify-center rounded-md text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Étape 1 — choix (reste monté pour conserver sélection et images au « Retour ») */}
        <div className={etape === 'choix' ? 'space-y-5 overflow-y-auto p-6' : 'hidden'}>
          <p className="text-sm text-ink-600">
            Choisissez les signatures à apposer. L&apos;IA propose l&apos;emplacement de chacune ; vous pourrez ensuite les
            déplacer ou les redimensionner. Les signatures déjà présentes sur le PDF ne sont pas retirées.
          </p>
          {signataires.length === 0 && <p className="text-sm text-amber-700">Aucun signataire disponible.</p>}
          <SelectionSignatures
            value={selection}
            onChange={setSelection}
            signataires={signataires}
            roles={roles}
            onCharges={enregistrer}
          />
          {erreur && etape === 'choix' && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{erreur}</div>
          )}
          <div className="flex flex-wrap justify-end gap-2 border-t border-ink-200 pt-4">
            <Button variant="ghost" onClick={onClose}>
              Annuler
            </Button>
            <Button
              variant="outline"
              onClick={() => void placerAMain()}
              loading={occupe === 'manuel'}
              disabled={nbChoisis === 0 || occupe !== null}
            >
              Placer à la main
            </Button>
            <Button
              variant="accent"
              onClick={() => void proposer()}
              loading={occupe === 'suggestion'}
              disabled={nbChoisis === 0 || occupe !== null}
            >
              <Sparkles className="h-4 w-4" /> Proposer les emplacements
            </Button>
          </div>
        </div>

        {/* Étape 2 — placement */}
        <div
          className={
            etape === 'placement'
              ? 'grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_20rem] lg:overflow-hidden'
              : 'hidden'
          }
        >
          <section className="min-h-0 bg-ink-50 p-4 lg:overflow-y-auto" aria-label="Pages du document">
            {!pages ? (
              <div className="flex h-[60vh] items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-ink-400" />
              </div>
            ) : (
              pages.pages.map((p) => (
                <PageCanvas
                  key={p.page}
                  numero={p.page}
                  imageB64={p.image_b64}
                  items={items.filter((i) => i.pos.page === p.page)}
                  elements={elements}
                  selectedUid={selectedUid}
                  onSelect={setSelectedUid}
                  onChange={modifier}
                  onRemove={retirer}
                />
              ))
            )}
          </section>

          <aside className="space-y-5 border-t border-ink-200 p-5 lg:overflow-y-auto lg:border-l lg:border-t-0">
            {resume && (
              <div className="space-y-2 text-xs">
                {resume.placees.length > 0 && (
                  <ul className="space-y-1 text-accent-700">
                    {resume.placees.map((l) => (
                      <li key={l}>✔ {l}</li>
                    ))}
                  </ul>
                )}
                {resume.nonPlacees.length > 0 && (
                  <ul className="space-y-1 text-red-700">
                    {resume.nonPlacees.map((l) => (
                      <li key={l}>✖ {l}</li>
                    ))}
                  </ul>
                )}
                {resume.avertissements.map((l) => (
                  <p key={l} className="text-ink-500">
                    {l}
                  </p>
                ))}
                {resume.aVerifier && (
                  <p className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1.5 text-amber-800">
                    Vérifiez l&apos;emplacement avant de valider.
                  </p>
                )}
                {resume.nonPlacees.length > 0 && <p className="text-ink-500">Ajoutez les éléments manquants avec « Ajouter » ci-dessous.</p>}
              </div>
            )}

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-ink-900">Ajouter un élément</h3>
              {pages && pages.nb_pages > 1 && (
                <label className="flex items-center justify-between gap-2 text-xs text-ink-600">
                  Sur la page
                  <select
                    className="rounded border border-ink-200 bg-white px-2 py-1 text-sm"
                    value={pageCible}
                    onChange={(e) => setPageCible(Number(e.target.value))}
                  >
                    {Array.from({ length: pages.nb_pages }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <div className="space-y-1.5">
                {[...roleDe.entries()].map(([id, role]) => {
                  const el = elements.get(id)
                  if (!el) return null
                  const type = el.type_image === 'tampon' ? 'Tampon' : 'Signature'
                  return (
                    <div key={id} className="flex items-center justify-between gap-2 rounded-md border border-ink-200 px-2 py-1.5">
                      <div className="flex min-w-0 items-center gap-2">
                        {el.apercu_b64 && (
                          <img src={`data:image/jpeg;base64,${el.apercu_b64}`} alt="" className="h-8 w-12 rounded bg-white object-contain" />
                        )}
                        <span className="truncate text-xs text-ink-700">
                          {libelleRole(role)} · {type}
                        </span>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => ajouter(id)} aria-label={`Ajouter ${type} ${libelleRole(role)}`}>
                        <Plus className="h-4 w-4" /> Ajouter
                      </Button>
                    </div>
                  )
                })}
              </div>
              <p className="text-[11px] text-ink-500">
                Glissez un élément pour le déplacer ; la poignée en bas à droite le redimensionne en gardant ses proportions.
                Au clavier : flèches (Maj = pas plus grand), Suppr pour retirer.
              </p>
            </div>

            {erreur && etape === 'placement' && (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{erreur}</div>
            )}

            <div className="flex flex-wrap justify-end gap-2 border-t border-ink-200 pt-4">
              <Button variant="ghost" size="sm" onClick={() => setEtape('choix')} disabled={occupe !== null}>
                Retour
              </Button>
              <Button
                variant="accent"
                size="sm"
                onClick={() => void appliquer()}
                loading={occupe === 'application'}
                disabled={items.length === 0 || occupe !== null}
              >
                Appliquer au PDF
              </Button>
            </div>
          </aside>
        </div>
      </div>
    </div>,
    window.document.body,
  )
}