import React, { useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, FileText, MousePointerClick, Plus, Save, Search, Settings2, Trash2, X } from 'lucide-react'
import { Modal } from '@/components/components_prodac/ui/Modal'
import { EmptyState } from '@/components/components_prodac/ui/Panel'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Field'
import {
  type Modele,
  type SourceCatalogue,
  type TypeChamp,
  type VariableModele,
  documentVariableAjouter,
  documentVariableModifier,
  documentVariableSupprimer,
} from '@/lib/document_temp_api'
import {
  FORMATS_DATE,
  LIBELLE_TYPE,
  ORDRE_GROUPES,
  fragmentSelectionne,
  libelleGroupe,
  libelleSource,
  lignesApercu,
  messageHumain,
} from './docxRender'
import { tt } from '@/i18n/translate';

/* ──────────────────────────────────────────────────────────────────
 *  ChampsModele — « Champs du modèle »
 *  - Aperçu du modèle : texte + pastilles de champs (aucun {{...}} affiché).
 *  - Sélectionner un passage → en faire un champ (documentVariableAjouter).
 *  - Cliquer un champ → le modifier ou le retirer.
 * ──────────────────────────────────────────────────────────────── */

const TYPES = Object.keys(LIBELLE_TYPE) as TypeChamp[]

export function ChampsModele({
  modele,
  catalogue,
  onModeleChange,
}: {
  modele: Modele
  catalogue: SourceCatalogue[]
  onModeleChange: (m: Modele) => void | Promise<void>
}) {
  const racineRef = useRef<HTMLDivElement>(null)
  const [fragment, setFragment] = useState<string | null>(null)
  const [selectionInvalide, setSelectionInvalide] = useState(false)
  const [creation, setCreation] = useState(false)
  const [edition, setEdition] = useState<string | null>(null)
  const [recherche, setRecherche] = useState('')

  const { lignes, vars } = useMemo(() => lignesApercu(modele), [modele])
  const variables = modele.variables ?? []

  const groupes = useMemo(() => {
    const t = recherche.trim().toLowerCase()
    const liste = t ? variables.filter((v) => v.label.toLowerCase().includes(t)) : variables
    const m = new Map<string, VariableModele[]>()
    for (const v of [...liste].sort((a, b) => a.ordre - b.ordre)) {
      const g = v.groupe || 'autre'
      m.set(g, [...(m.get(g) ?? []), v])
    }
    return [...m.entries()].sort(([a], [b]) => {
      const ia = ORDRE_GROUPES.indexOf(a)
      const ib = ORDRE_GROUPES.indexOf(b)
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)
    })
  }, [variables, recherche])

  const lireSelection = () => {
    const racine = racineRef.current
    if (!racine) return
    const f = fragmentSelectionne(racine)
    const sel = window.getSelection()
    const touche = !!sel && !sel.isCollapsed && !!sel.anchorNode && racine.contains(sel.anchorNode)
    setFragment(f)
    setSelectionInvalide(touche && !f)
  }

  const effacerSelection = () => {
    window.getSelection()?.removeAllRanges()
    setFragment(null)
    setSelectionInvalide(false)
  }

  const champEdite = edition ? vars.get(edition) ?? null : null
  const texteVide = !(modele.texte_avec_placeholders ?? '').trim()

  return (
    <div className="grid grid-cols-1 gap-5 px-5 py-5 lg:grid-cols-[minmax(0,1fr)_17rem]">
      {/* Aperçu du modèle */}
      <section className="panel min-w-0 overflow-hidden bg-paper" aria-label={tt("Aperçu du modèle")}>
        <div className="sticky top-0 z-10 flex min-h-[48px] items-center gap-3 border-b border-ink-200 bg-paper px-4 py-2">
          {fragment ? (
            <>
              <span className="min-w-0 truncate text-sm text-ink-700">
                « <strong className="font-semibold text-ink-900">{fragment}</strong> »
              </span>
              <Button variant="accent" size="sm" className="ms-auto shrink-0" onClick={() => setCreation(true)}>
                <Plus size={14} />{" "}{tt("En faire un champ")}</Button>
              <Button variant="ghost" size="sm" onClick={effacerSelection} aria-label={tt("Annuler la sélection")}>
                <X size={14} />
              </Button>
            </>
          ) : (
            <span className={`flex items-center gap-2 text-xs ${selectionInvalide ? 'text-red-700' : 'text-ink-500'}`}>
              <MousePointerClick size={14} className="shrink-0" />
              {selectionInvalide
                ? tt("Sélectionnez un passage sur une seule ligne, sans inclure un champ existant.")
                : tt("Sélectionnez un passage du texte pour en faire un champ à remplir. Cliquez sur un champ pour le modifier.")}
            </span>
          )}
        </div>

        {texteVide ? (
          <div className="p-6">
            <EmptyState icon={FileText} title={tt("Aperçu indisponible")} description={tt("Le texte de ce modèle n'est pas disponible.")} />
          </div>
        ) : (
          <div
            ref={racineRef}
            onMouseUp={lireSelection}
            onKeyUp={lireSelection}
            className="px-8 py-10 text-[14px] leading-[1.9] text-ink-900"
            style={{ fontFamily: 'Georgia, serif' }}
          >
            {lignes.map((segments, i) => (
              <div key={i} data-ligne="" className="min-h-[1.9em] whitespace-pre-wrap break-words">
                {segments.map((s, j) =>
                  s.kind === 'texte' ? (
                    <React.Fragment key={j}>{s.texte}</React.Fragment>
                  ) : (
                    <button
                      key={j}
                      type="button"
                      data-champ={s.key}
                      onClick={() => setEdition(s.key)}
                      title={s.exemple ? tt("Exemple : {{exemple}}", { exemple: s.exemple }) : s.label}
                      className="mx-0.5 inline select-none rounded border border-accent-300 bg-accent-50 px-1.5 font-sans text-[12px] font-semibold text-accent-700 transition-colors duration-150 hover:border-accent-500 hover:bg-accent-100"
                    >
                      {s.label}
                    </button>
                  ),
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Liste des champs */}
      <aside className="space-y-3 lg:sticky lg:top-0 lg:self-start" aria-label={tt("Liste des champs")}>
        <div className="flex items-baseline justify-between">
          <h3 className="text-sm font-semibold text-ink-900">{tt("Champs")}</h3>
          <span className="font-mono text-[11px] text-ink-500">{variables.length}</span>
        </div>
        <div className="relative">
          <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <Input value={recherche} onChange={(e) => setRecherche(e.target.value)} placeholder={tt("Rechercher…")} className="ps-9" />
        </div>
        {groupes.length === 0 ? (
          <p className="py-6 text-center text-xs text-ink-500">
            {recherche ? tt("Aucun résultat.") : tt("Aucun champ. Sélectionnez un passage dans le document pour en créer un.")}
          </p>
        ) : (
          <div className="space-y-4">
            {groupes.map(([groupe, liste]) => (
              <div key={groupe}>
                <div className="label-micro mb-1.5">{libelleGroupe(groupe)}</div>
                <ul className="divide-y divide-ink-100 rounded-md border border-ink-200 bg-white">
                  {liste.map((v) => (
                    <li key={v.key}>
                      <button
                        type="button"
                        onClick={() => setEdition(v.key)}
                        className="w-full px-3 py-2 text-start transition-colors hover:bg-ink-50"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="min-w-0 flex-1 truncate text-sm text-ink-900">{v.label}</span>
                          {v.obligatoire && <span className="text-[11px] font-bold text-red-600" aria-label="obligatoire">*</span>}
                        </div>
                        <div className="truncate text-[11px] text-ink-500">{libelleSource(v.source, catalogue)}</div>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </aside>

      {creation && fragment && (
        <NouveauChampModal
          templateId={modele.id}
          fragment={fragment}
          catalogue={catalogue}
          onClose={() => setCreation(false)}
          onCree={async (m) => {
            setCreation(false)
            effacerSelection()
            await onModeleChange(m)
          }}
        />
      )}

      {champEdite && (
        <ChampEditModal
          templateId={modele.id}
          variable={champEdite}
          catalogue={catalogue}
          onClose={() => setEdition(null)}
          onModifie={async (m) => {
            setEdition(null)
            await onModeleChange(m)
          }}
        />
      )}
    </div>
  )
}

/* ── Sélecteur « Rempli par » ───────────────────────────────────── */

function SelectSource({
  value,
  catalogue,
  onChange,
}: {
  value: string
  catalogue: SourceCatalogue[]
  onChange: (source: string, type?: TypeChamp) => void
}) {
  const inconnue = value !== 'manuel' && !catalogue.some((c) => c.key === value)
  return (
    <Select
      value={value}
      onChange={(e) => {
        const c = catalogue.find((x) => x.key === e.target.value)
        onChange(e.target.value, c?.type)
      }}
    >
      <option value="manuel">{tt("À saisir à chaque document")}</option>
      {catalogue.length > 0 && (
        <optgroup label={tt("Rempli automatiquement avec…")}>
          {catalogue.map((c) => (
            <option key={c.key} value={c.key}>
              {c.label}
            </option>
          ))}
        </optgroup>
      )}
      {inconnue && <option value={value}>{tt("Automatique")}</option>}
    </Select>
  )
}

/* ── Création d'un champ à partir d'un passage sélectionné ─────── */

function NouveauChampModal({
  templateId,
  fragment,
  catalogue,
  onClose,
  onCree,
}: {
  templateId: string
  fragment: string
  catalogue: SourceCatalogue[]
  onClose: () => void
  onCree: (m: Modele) => void | Promise<void>
}) {
  const [label, setLabel] = useState('')
  const [source, setSource] = useState('manuel')
  const [type, setType] = useState<TypeChamp>('text')
  const [obligatoire, setObligatoire] = useState(true)
  const [concept, setConcept] = useState('')
  const [avance, setAvance] = useState(false)
  const [busy, setBusy] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  const creer = async () => {
    if (!label.trim()) return setErreur('Donnez un nom à ce champ.')
    setBusy(true)
    setErreur(null)
    try {
      const m = await documentVariableAjouter(templateId, {
        fragment,
        label: label.trim(),
        source,
        concept: concept.trim() || undefined,
        type,
        obligatoire,
      })
      await onCree(m)
    } catch (e: unknown) {
      const status = (e as { status?: number })?.status
      setErreur(
        status === 422
          ? `${messageHumain(e)} — Resélectionnez le passage dans l'aperçu, sans espace au début ni à la fin.`
          : messageHumain(e),
      )
    } finally {
      setBusy(false)
    }
  }

  return createPortal(
    <Modal
      open
      onClose={onClose}
      title={tt("Nouveau champ")}
      subtitle={tt("Ce passage sera remplacé par l'information saisie ou automatique")}
      icon={Plus}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>{tt("Annuler")}</Button>
          <Button variant="accent" onClick={creer} loading={busy}>
            <Save size={14} />{" "}{tt("Créer le champ")}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="rounded-md border border-ink-200 bg-ink-50/60 px-3 py-2 text-sm text-ink-700" style={{ fontFamily: 'Georgia, serif' }}>
          « {fragment} »
        </div>
        <Field label={tt("Nom du champ")} required hint={tt("Ex : Date d'embauche, Poste occupé")}>
          <Input value={label} onChange={(e) => setLabel(e.target.value)} autoFocus />
        </Field>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label={tt("Rempli par")}>
            <SelectSource
              value={source}
              catalogue={catalogue}
              onChange={(s, t) => {
                setSource(s)
                if (t) setType(t)
              }}
            />
          </Field>
          <Field label={tt("Type d'information")}>
            <Select value={type} onChange={(e) => setType(e.target.value as TypeChamp)}>
              {TYPES.map((t) => (
                <option key={t} value={t}>
                  {LIBELLE_TYPE[t]}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm text-ink-700">
          <input type="checkbox" className="accent-accent-500" checked={obligatoire} onChange={(e) => setObligatoire(e.target.checked)} />{tt("Obligatoire pour créer le document")}</label>
        <Avance ouvert={avance} onToggle={() => setAvance((v) => !v)}>
          <Field label={tt("Concept")} hint={tt("Permet de retrouver les valeurs déjà utilisées pour la même information")}>
            <Input value={concept} onChange={(e) => setConcept(e.target.value)} />
          </Field>
        </Avance>
        {erreur && <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{erreur}</div>}
      </div>
    </Modal>,
    document.body,
  )
}

/* ── Modification / retrait d'un champ ──────────────────────────── */

type PatchChamp = Partial<Omit<VariableModele, 'key' | 'placeholder' | 'exemple'>>
const CLES_MODIFIABLES: (keyof PatchChamp)[] = [
  'label',
  'source',
  'concept',
  'type',
  'options',
  'groupe',
  'obligatoire',
  'sensible',
  'format',
  'valeur_defaut',
  'ordre',
]

function ChampEditModal({
  templateId,
  variable,
  catalogue,
  onClose,
  onModifie,
}: {
  templateId: string
  variable: VariableModele
  catalogue: SourceCatalogue[]
  onClose: () => void
  onModifie: (m: Modele) => void | Promise<void>
}) {
  const [v, setV] = useState<VariableModele>(variable)
  const [optionsTexte, setOptionsTexte] = useState((variable.options ?? []).join(', '))
  const [avance, setAvance] = useState(false)
  const [busy, setBusy] = useState<null | 'save' | 'delete'>(null)
  const [erreur, setErreur] = useState<string | null>(null)

  const set = (patch: Partial<VariableModele>) => setV((prev) => ({ ...prev, ...patch }))
  const groupes = ORDRE_GROUPES.includes(v.groupe) || !v.groupe ? ORDRE_GROUPES : [...ORDRE_GROUPES, v.groupe]
  const formatConnu = !v.format || FORMATS_DATE.some((f) => f.valeur === v.format)

  const enregistrer = async () => {
    if (!v.label.trim()) return setErreur('Le nom du champ est requis.')
    const finale: VariableModele = {
      ...v,
      label: v.label.trim(),
      options: optionsTexte
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    }
    const patch: Record<string, unknown> = {}
    for (const k of CLES_MODIFIABLES) {
      if (JSON.stringify(finale[k]) !== JSON.stringify(variable[k])) patch[k] = finale[k]
    }
    if (Object.keys(patch).length === 0) return onClose()
    setBusy('save')
    setErreur(null)
    try {
      await onModifie(await documentVariableModifier(templateId, variable.key, patch as PatchChamp))
    } catch (e: unknown) {
      setErreur(messageHumain(e))
    } finally {
      setBusy(null)
    }
  }

  const retirer = async () => {
    if (!window.confirm(tt("Retirer le champ « {{label}} » ? Le texte d'origine sera remis dans le modèle.", { label: variable.label }))) return
    setBusy('delete')
    setErreur(null)
    try {
      await onModifie(await documentVariableSupprimer(templateId, variable.key))
    } catch (e: unknown) {
      setErreur(messageHumain(e))
    } finally {
      setBusy(null)
    }
  }

  return createPortal(
    <Modal
      open
      onClose={onClose}
      title={variable.label}
      subtitle={variable.exemple ? tt("Exemple : {{exemple}}", { exemple: variable.exemple }) : tt("Champ du modèle")}
      icon={Settings2}
      footer={
        <>
          <Button variant="danger" onClick={retirer} loading={busy === 'delete'} disabled={busy !== null} className="me-auto">
            <Trash2 size={14} />{" "}{tt("Retirer le champ")}</Button>
          <Button variant="outline" onClick={onClose} disabled={busy !== null}>{tt("Annuler")}</Button>
          <Button variant="accent" onClick={enregistrer} loading={busy === 'save'} disabled={busy !== null}>
            <Save size={14} />{" "}{tt("Enregistrer")}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label={tt("Nom du champ")} required>
          <Input value={v.label} onChange={(e) => set({ label: e.target.value })} />
        </Field>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label={tt("Rubrique")}>
            <Select value={v.groupe || 'autre'} onChange={(e) => set({ groupe: e.target.value })}>
              {groupes.map((g) => (
                <option key={g} value={g}>
                  {libelleGroupe(g)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={tt("Rempli par")}>
            <SelectSource
              value={v.source}
              catalogue={catalogue}
              onChange={(source, type) => set(type ? { source, type } : { source })}
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label={tt("Type d'information")}>
            <Select value={v.type} onChange={(e) => set({ type: e.target.value as TypeChamp })}>
              {TYPES.map((t) => (
                <option key={t} value={t}>
                  {LIBELLE_TYPE[t]}
                </option>
              ))}
            </Select>
          </Field>
          {v.type === 'date' && (
            <Field label={tt("Présentation de la date")}>
              <Select value={v.format ?? ''} onChange={(e) => set({ format: e.target.value || null })}>
                <option value="">{tt("Par défaut")}</option>
                {FORMATS_DATE.map((f) => (
                  <option key={f.valeur} value={f.valeur}>
                    {f.exemple}
                  </option>
                ))}
                {!formatConnu && v.format && <option value={v.format}>{v.format}</option>}
              </Select>
            </Field>
          )}
        </div>

        {v.type === 'select' && (
          <Field label={tt("Choix proposés")} hint={tt("Séparés par des virgules")}>
            <Input value={optionsTexte} onChange={(e) => setOptionsTexte(e.target.value)} placeholder={tt("Ex : Temps plein, Temps partiel")} />
          </Field>
        )}

        <Field label={tt("Valeur par défaut")} hint={tt("Utilisée si aucune autre valeur n'est trouvée")}>
          <Input value={v.valeur_defaut ?? ''} onChange={(e) => set({ valeur_defaut: e.target.value })} />
        </Field>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <label className="flex items-center gap-2 text-sm text-ink-700">
            <input type="checkbox" className="accent-accent-500" checked={v.obligatoire} onChange={(e) => set({ obligatoire: e.target.checked })} />{tt("Obligatoire")}</label>
          <label className="flex items-center gap-2 text-sm text-ink-700">
            <input type="checkbox" className="accent-accent-500" checked={v.sensible} onChange={(e) => set({ sensible: e.target.checked })} />{tt("Confidentiel (jamais mémorisé)")}</label>
        </div>

        <Avance ouvert={avance} onToggle={() => setAvance((x) => !x)}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label={tt("Concept")} hint={tt("Regroupe les valeurs déjà utilisées pour la même information")}>
              <Input value={v.concept ?? ''} onChange={(e) => set({ concept: e.target.value })} />
            </Field>
            <Field label={tt("Position dans le formulaire")}>
              <Input
                type="number"
                value={Number.isFinite(v.ordre) ? v.ordre : ''}
                onChange={(e) => set({ ordre: Number(e.target.value) })}
              />
            </Field>
          </div>
        </Avance>

        {erreur && <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{erreur}</div>}
      </div>
    </Modal>,
    document.body,
  )
}

function Avance({ ouvert, onToggle, children }: { ouvert: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <div className="rounded-md border border-ink-200">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={ouvert}
        className="flex w-full items-center justify-between px-3 py-2 text-xs font-semibold text-ink-600 transition-colors hover:text-ink-900"
      >{tt("Réglages avancés")}<ChevronDown size={14} className={`transition-transform duration-200 ${ouvert ? 'rotate-180' : ''}`} />
      </button>
      {ouvert && <div className="border-t border-ink-200 p-3">{children}</div>}
    </div>
  )
}
