import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import toast from 'react-hot-toast'
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Download,
  FileCode,
  Layers,
  Loader2,
  MoreHorizontal,
  Printer,
  Receipt,
  RefreshCw,
  RotateCcw,
  Search,
  Settings2,
  Trash2,
  UserRound,
  Wand2,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Field'
import { LoadingBlock } from '@/components/ui/Loading'
import { EmptyState } from '@/components/components_prodac/ui/Panel'
import { Modal } from '@/components/components_prodac/ui/Modal'
import {
  type ChampFormulaire,
  type Formulaire,
  type Limites,
  type Modele,
  type NamespaceObjet,
  type ObjetLie,
  type ReglageBlanc,
  type ResultatGeneration,
  type ResultatLot,
  type SourceCatalogue,
  type StyleBlanc,
  type TypeChamp,
  b64VersBlob,
  documentFormulaire,
  documentGenerer,
  documentGenererBatch,
  documentLimites,
  documentObjetsLister,
  documentSources,
  documentTemplateDelete,
  documentTemplateDownloadModele,
  documentTemplateDownloadVierge,
  documentTemplateGet,
  documentTemplateReanalyser,
  saveBlob,
} from '@/lib/document_temp_api'

import { StatutBadge, TagBulletinPaie } from './DocSection'
import { PlaceholdersBulletin } from './PlaceholdersBulletin'
import { ChampsModele } from './RichEditorText'
import {
  type ChoixPortee,
  type Saisies,
  LIBELLE_OBJET,
  ORDRE_GROUPES,
  compterManquants,
  construireOverrides,
  construirePortees,
  estManquant,
  isoVersTexte,
  libelleGroupe,
  libelleSource,
  messageHumain,
  repartirChamps,
  texteVersIso,
  valeurCourante,
  estBulletinPaie,
  libelleCategorie,
} from './docxRender'

import {
  SignaturesOptionsEditor,
  OPTIONS_SIGNATURES_VIDES,
  versOptionsGeneration,
  annoncerRapportSignatures,
  type OptionsSignatures,
  type SignataireOption,
} from './SignaturesOptionsEditor'
import { tt } from '@/i18n/translate';



export type Employe = {
  id: string
  matricule?: string
  prenom?: string
  nom?: string
}

export function employeLabel(e: Employe): string {
  const nomComplet = [e.prenom, e.nom].filter(Boolean).join(' ').trim()
  return e.matricule ? `${nomComplet || e.id} · ${e.matricule}` : nomComplet || e.id
}

type Onglet = 'remplir' | 'champs' | 'lot'
type Externes = Partial<Record<NamespaceObjet, string>>

const LIBELLE_BLANC: Record<StyleBlanc, string> = {
  underscore: 'Soulignés',
  pointilles: 'Pointillés',
  tirets: 'Tirets',
  personnalise: 'Personnalisé',
}

function externesRemplis(e: Externes): Externes {
  const out: Externes = {}
  ;(Object.keys(e) as NamespaceObjet[]).forEach((k) => {
    if (e[k]) out[k] = e[k]
  })
  return out
}

function reglageEnvoye(r: ReglageBlanc, limites: Limites | null): ReglageBlanc {
  return {
    blanc_style: r.blanc_style ?? limites?.blanc_defaut,
    blanc_longueur: r.blanc_longueur,
    blanc_personnalise: r.blanc_style === 'personnalise' ? r.blanc_personnalise : undefined,
  }
}

/* ═══════════════════════════ PANNEAU ═══════════════════════════ */

export function TemplateEditorPanel({
  templateId,
  employes,
  signataires = [],
  onClose,
  onChanged,
  onDocumentGenerated,
}: {
  templateId: string
  employes: Employe[]
  signataires?: SignataireOption[]
  onClose: () => void
  onChanged: () => void
  onDocumentGenerated: (documentId: string) => void
}) {
  const [modele, setModele] = useState<Modele | null>(null)
  const [loading, setLoading] = useState(true)
  const [erreur, setErreur] = useState<string | null>(null)
  const [onglet, setOnglet] = useState<Onglet>('remplir')
  const [catalogue, setCatalogue] = useState<SourceCatalogue[]>([])
  const [limites, setLimites] = useState<Limites | null>(null)
  const [busy, setBusy] = useState<null | 'analyse' | 'suppression' | 'technique' | 'actualiser'>(null)
  const [menuOuvert, setMenuOuvert] = useState(false)
  const [viergeOuvert, setViergeOuvert] = useState(false)

  const charger = useCallback(async () => {
    setLoading(true)
    setErreur(null)
    try {
      setModele(await documentTemplateGet(templateId))
    } catch (e: unknown) {
      setErreur(messageHumain(e))
    } finally {
      setLoading(false)
    }
  }, [templateId])

  const rechargerSilencieux = useCallback(async () => {
    try {
      setModele(await documentTemplateGet(templateId))
    } catch (e: unknown) {
      toast.error(messageHumain(e))
    }
  }, [templateId])

  useEffect(() => {
    setOnglet('remplir')
    void charger()
  }, [charger])

  useEffect(() => {
    documentLimites()
      .then(setLimites)
      .catch(() => setLimites(null))
  }, [])

  const objetsKey = (modele?.objets_lies ?? []).join(',')
  useEffect(() => {
    if (!modele) return
    documentSources(modele.objets_lies ?? [])
      .then(setCatalogue)
      .catch(() => setCatalogue([]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modele?.id, objetsKey])

  const appliquerModele = useCallback(
    async (m: Modele) => {
      if (m && Array.isArray(m.variables) && typeof m.texte_avec_placeholders === 'string') setModele(m)
      else await rechargerSilencieux()
      onChanged()
    },
    [onChanged, rechargerSilencieux],
  )

  const reanalyser = async () => {
    setMenuOuvert(false)
    setBusy('analyse')
    const t = toast.loading(tt("Nouvelle analyse du document…"))
    try {
      await documentTemplateReanalyser(templateId)
      toast.success(tt("Analyse terminée"), { id: t })
      await rechargerSilencieux()
      onChanged()
    } catch (e: unknown) {
      toast.error(messageHumain(e), { id: t })
    } finally {
      setBusy(null)
    }
  }

  const actualiser = async () => {
    setBusy('actualiser')
    await rechargerSilencieux()
    onChanged()
    setBusy(null)
  }

  const telechargerTechnique = async () => {
    setMenuOuvert(false)
    setBusy('technique')
    try {
      saveBlob(await documentTemplateDownloadModele(templateId))
    } catch (e: unknown) {
      toast.error(messageHumain(e))
    } finally {
      setBusy(null)
    }
  }

  const supprimer = async () => {
    setMenuOuvert(false)
    if (!window.confirm(`Supprimer le modèle « ${modele?.nom ?? ''} » ?`)) return
    setBusy('suppression')
    const t = toast.loading(tt("Suppression…"))
    try {
      await documentTemplateDelete(templateId)
      toast.success(tt("Modèle supprimé"), { id: t })
      onChanged()
      onClose()
    } catch (e: unknown) {
      toast.error(messageHumain(e), { id: t })
    } finally {
      setBusy(null)
    }
  }

  const surGeneration = (res: ResultatGeneration) => {
    onChanged()
    if (res.document_id) {
      toast.success(tt("Document créé"))
      onDocumentGenerated(res.document_id)
    } else {
      toast.success(tt("Document téléchargé (non enregistré)"))
    }
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center bg-paper">
        <LoadingBlock label={tt("Ouverture du modèle…")} />
      </div>
    )
  }

  if (!modele) {
    return (
      <div className="flex h-full flex-col bg-paper">
        <div className="flex justify-end px-5 py-4">
          <Button variant="ghost" size="sm" onClick={onClose} aria-label={tt("Fermer")}>
            <X size={16} />
          </Button>
        </div>
        <div className="px-5">
          <EmptyState
            icon={AlertTriangle}
            title={tt("Impossible d'ouvrir le modèle")}
            description={erreur ?? undefined}
            action={
              <Button variant="outline" onClick={() => void charger()}>
                <RefreshCw size={14} />{" "}{tt("Réessayer")}</Button>
            }
          />
        </div>
      </div>
    )
  }

  const variables = modele.variables ?? []
  const objets = modele.objets_lies ?? []
  const bulletin = estBulletinPaie(modele)
  return (
    <div className="flex h-full flex-col bg-paper">
      {/* En-tête */}
      <header className="border-b border-ink-200 px-5 pb-0 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="label-micro mb-1 truncate">{libelleCategorie(modele.categorie_document)}</div>
            <h2 className="truncate font-display text-2xl leading-tight text-ink-900">{modele.nom}</h2>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-ink-500">
              <StatutBadge statut={modele.statut} />
              {bulletin && <TagBulletinPaie />}
              <span>{tt("{{length}} champ(s)", { length: variables.length })}</span>
              {objets.map((o) => (
                <span key={o} className="tag">
                  {LIBELLE_OBJET[o] ?? o}
                </span>
              ))}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Button variant="outline" size="sm" onClick={() => setViergeOuvert(true)}>
              <Printer size={14} />{" "}{tt("Version à imprimer")}</Button>
            <div className="relative">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setMenuOuvert((v) => !v)}
                aria-label={tt("Plus d'actions")}
                aria-expanded={menuOuvert}
                loading={busy === 'analyse' || busy === 'technique' || busy === 'suppression'}
              >
                <MoreHorizontal size={16} />
              </Button>
              {menuOuvert && (
                <>
                  <button
                    type="button"
                    aria-label={tt("Fermer le menu")}
                    className="fixed inset-0 z-20 cursor-default"
                    onClick={() => setMenuOuvert(false)}
                  />
                  <div className="panel absolute end-0 top-full z-30 mt-1 w-72 bg-white p-1 shadow-lift animate-fade-in" role="menu">
                    <MenuItem icon={<RefreshCw size={14} />} onClick={reanalyser}>{tt("Relancer l'analyse du document")}</MenuItem>
                    <MenuItem icon={<FileCode size={14} />} onClick={telechargerTechnique}>{tt("Télécharger le fichier technique (avancé)")}</MenuItem>
                    <div className="my-1 h-px bg-ink-100" />
                    <MenuItem icon={<Trash2 size={14} />} onClick={supprimer} danger>{tt("Supprimer le modèle")}</MenuItem>
                  </div>
                </>
              )}
            </div>
            <Button variant="ghost" size="sm" onClick={onClose} aria-label={tt("Fermer")}>
              <X size={16} />
            </Button>
          </div>
        </div>

        <nav className="mt-4 flex items-center gap-1" aria-label={tt("Sections du modèle")}>
          <OngletBouton actif={onglet === 'remplir'} onClick={() => setOnglet('remplir')} icon={<Wand2 size={15} />}>{tt("Créer un document")}</OngletBouton>
          {!bulletin && (
            <OngletBouton actif={onglet === 'lot'} onClick={() => setOnglet('lot')} icon={<Layers size={15} />}>{tt("Plusieurs employés")}</OngletBouton>
          )}
          <OngletBouton actif={onglet === 'champs'} onClick={() => setOnglet('champs')} icon={<Settings2 size={15} />}>{tt("Champs du modèle")}</OngletBouton>
        </nav>
      </header>

      {/* État de l'analyse */}
      {modele.statut === 'analysing' && (
        <div className="flex items-center gap-3 border-b border-blue-200 bg-blue-50 px-5 py-3 text-sm text-blue-800">
          <Loader2 size={16} className="shrink-0 animate-spin" />
          <span className="flex-1">{tt("Le document est en cours de lecture. Actualisez dans quelques instants.")}</span>
          <Button variant="outline" size="sm" onClick={actualiser} loading={busy === 'actualiser'}>
            <RefreshCw size={14} />{" "}{tt("Actualiser")}</Button>
        </div>
      )}
      {modele.statut === 'error' && (
        <div className="flex items-start gap-3 border-b border-red-200 bg-red-50 px-5 py-3 text-sm text-red-800">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <div className="flex-1">
            <div className="font-semibold">{tt("L'analyse a échoué")}</div>
            {modele.erreur_analyse && <div className="text-xs">{modele.erreur_analyse}</div>}
          </div>
          <Button variant="outline" size="sm" onClick={reanalyser} loading={busy === 'analyse'}>
            <RefreshCw size={14} />{" "}{tt("Relancer")}</Button>
        </div>
      )}

      {bulletin && modele.statut === 'ready' && (
        <div className="flex items-start gap-3 border-b border-accent-200 bg-accent-50 px-5 py-3 text-sm text-accent-700">
          <Receipt size={16} className="mt-0.5 shrink-0" />
          <span>{tt("Ce modèle est proposé dans la Paie (Modèles de bulletin) : vous pouvez l'y choisir comme modèle par défaut ou pour un régime.")}</span>
        </div>
      )}

      {/* Contenu */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className={onglet === 'remplir' ? '' : 'hidden'}>
          <FormulaireGeneration
            modele={modele}
            catalogue={catalogue}
            limites={limites}
            employes={employes}
            signataires={signataires}
            onGenerated={surGeneration}
          />
        </div>
        {!bulletin && (
          <div className={onglet === 'lot' ? '' : 'hidden'}>
            <GenerationLot
              modele={modele}
              limites={limites}
              employes={employes}
              onTermine={onChanged}
              onOuvrirDocument={onDocumentGenerated}
            />
          </div>
        )}
        {onglet === 'champs' && (
          <ChampsModele modele={modele} catalogue={catalogue} onModeleChange={appliquerModele} />
        )}
      </div>

      {viergeOuvert && <VersionViergeModal templateId={templateId} limites={limites} onClose={() => setViergeOuvert(false)} />}
    </div>
  )
}

function OngletBouton({
  actif,
  onClick,
  icon,
  children,
}: {
  actif: boolean
  onClick: () => void
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={actif ? 'page' : undefined}
      className={`-mb-px inline-flex h-10 items-center gap-2 whitespace-nowrap border-b-2 px-3 text-sm font-semibold transition-colors ${
        actif ? 'border-accent-500 text-ink-900' : 'border-transparent text-ink-500 hover:text-ink-800'
      }`}
    >
      {icon}
      {children}
    </button>
  )
}

function MenuItem({
  icon,
  onClick,
  danger,
  children,
}: {
  icon: React.ReactNode
  onClick: () => void
  danger?: boolean
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={`flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-start text-sm transition-colors ${
        danger ? 'text-red-700 hover:bg-red-50' : 'text-ink-700 hover:bg-ink-50'
      }`}
    >
      {icon}
      {children}
    </button>
  )
}

/* ═══════════════════════════ SAISIES ═══════════════════════════ */

function SaisieValeur({
  id,
  type,
  format,
  options,
  value,
  onChange,
  invalide,
  placeholder,
}: {
  id: string
  type: TypeChamp
  format: string | null
  options: string[]
  value: string
  onChange: (v: string) => void
  invalide?: boolean
  placeholder?: string
}) {
  const cls = invalide ? 'border-red-300' : ''
  if (type === 'select') {
    return (
      <Select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={cls}>
        <option value="">{tt("— Choisir —")}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
        {value && !options.includes(value) && <option value={value}>{value}</option>}
      </Select>
    )
  }
  if (type === 'date') {
    const iso = value.trim() ? texteVersIso(value, format) : ''
    if (iso !== null) {
      return (
        <Input
          id={id}
          type="date"
          value={iso}
          onChange={(e) => onChange(e.target.value ? isoVersTexte(e.target.value, format) : '')}
          className={cls}
        />
      )
    }
  }
  return (
    <Input
      id={id}
      type="text"
      inputMode={type === 'number' ? 'decimal' : undefined}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className={cls}
    />
  )
}

function ReglageBlancFields({
  limites,
  value,
  onChange,
}: {
  limites: Limites | null
  value: ReglageBlanc
  onChange: (v: ReglageBlanc) => void
}) {
  if (!limites) return null
  const style = value.blanc_style ?? limites.blanc_defaut
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <Field label={tt("Apparence des espaces vides")}>
        <Select value={style} onChange={(e) => onChange({ ...value, blanc_style: e.target.value as StyleBlanc })}>
          {limites.blancs.map((b) => (
            <option key={b.id} value={b.id}>
              {LIBELLE_BLANC[b.id] ?? b.id} {b.exemple ? `— ${b.exemple}` : ''}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={tt("Longueur")} hint={tt("Jusqu'à {{blanc_longueur_max}} caractères", { blanc_longueur_max: limites.blanc_longueur_max })}>
        <Input
          type="number"
          min={1}
          max={limites.blanc_longueur_max}
          value={value.blanc_longueur ?? ''}
          onChange={(e) => onChange({ ...value, blanc_longueur: e.target.value ? Number(e.target.value) : undefined })}
        />
      </Field>
      {style === 'personnalise' && (
        <Field label={tt("Motif personnalisé")}>
          <Input value={value.blanc_personnalise ?? ''} onChange={(e) => onChange({ ...value, blanc_personnalise: e.target.value })} />
        </Field>
      )}
    </div>
  )
}

/* ═══════════════════════ CRÉER UN DOCUMENT ═══════════════════════ */

function FormulaireGeneration({
  modele,
  catalogue,
  limites,
  employes,
  signataires,
  onGenerated,
}: {
  modele: Modele
  catalogue: SourceCatalogue[]
  limites: Limites | null
  employes: Employe[]
  signataires: SignataireOption[]
  onGenerated: (r: ResultatGeneration) => void
}) {
  const objets = modele.objets_lies ?? []
  const objetsKey = objets.join(',')
  const [optSignatures, setOptSignatures] = useState<OptionsSignatures>(OPTIONS_SIGNATURES_VIDES)

  const [employeId, setEmployeId] = useState('')
  const [objetsDispo, setObjetsDispo] = useState<Partial<Record<NamespaceObjet, ObjetLie[]>>>({})
  const [objetsLoading, setObjetsLoading] = useState(false)
  const [objetsErreur, setObjetsErreur] = useState<string | null>(null)
  const [externes, setExternes] = useState<Externes>({})
  const [formulaire, setFormulaire] = useState<Formulaire | null>(null)
  const [formLoading, setFormLoading] = useState(false)
  const [formErreur, setFormErreur] = useState<string | null>(null)
  const [saisies, setSaisies] = useState<Saisies>({})
  const [choix, setChoix] = useState<ChoixPortee>({})
  const [autoOuvert, setAutoOuvert] = useState(false)
  const [nomDocument, setNomDocument] = useState('')
  const [genererPdf, setGenererPdf] = useState(true)
  const [sauvegarder, setSauvegarder] = useState(true)
  const [autoriserBlancs, setAutoriserBlancs] = useState(false)
  const [blanc, setBlanc] = useState<ReglageBlanc>({})
  const [busy, setBusy] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const [dernier, setDernier] = useState<ResultatGeneration | null>(null)

  // Changement d'employé : on repart de zéro et on charge ses éléments liés
  useEffect(() => {
    setOptSignatures((o) => ({ ...o, roles: { ...o.roles, employe: [] } }))
    setSaisies({})
    setChoix({})
    setExternes({})
    setFormulaire(null)
    setDernier(null)
    setErreur(null)
    setObjetsErreur(null)
    if (!employeId || objets.length === 0) {
      setObjetsDispo({})
      return
    }
    let vivant = true
    setObjetsLoading(true)
    Promise.all(objets.map(async (ns) => [ns, await documentObjetsLister(ns, employeId)] as const))
      .then((entries) => {
        if (vivant) setObjetsDispo(Object.fromEntries(entries))
      })
      .catch((e: unknown) => {
        if (vivant) setObjetsErreur(messageHumain(e))
      })
      .finally(() => {
        if (vivant) setObjetsLoading(false)
      })
    return () => {
      vivant = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [employeId, objetsKey])

  const externesKey = JSON.stringify(externes)
  const chargerFormulaire = useCallback(async () => {
    if (!employeId) return
    setFormLoading(true)
    setFormErreur(null)
    try {
      setFormulaire(await documentFormulaire(modele.id, employeId, { externes: externesRemplis(externes) }))
    } catch (e: unknown) {
      setFormulaire(null)
      setFormErreur(messageHumain(e))
    } finally {
      setFormLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modele.id, modele.variables, employeId, externesKey])

  useEffect(() => {
    void chargerFormulaire()
  }, [chargerFormulaire])

  const champs = formulaire?.champs ?? []
  const manquants = compterManquants(champs, saisies)
  const { aCompleter, remplisAuto } = useMemo(() => repartirChamps(champs, saisies), [champs, saisies])
  const nbAuto = remplisAuto.reduce((n, g) => n + g.champs.length, 0)

  const saisir = (key: string, v: string) => setSaisies((s) => ({ ...s, [key]: v }))
  const reinitialiser = (key: string) => {
    setSaisies((s) => {
      const { [key]: _retire, ...reste } = s
      return reste
    })
    setChoix((c) => {
      const { [key]: _retire, ...reste } = c
      return reste
    })
  }
  const choisirPortee = (key: string, v: '' | 'employe' | 'entreprise') =>
    setChoix((c) => {
      const { [key]: _retire, ...reste } = c
      return v ? { ...reste, [key]: v } : reste
    })

  const telechargerResultat = (res: ResultatGeneration) => {
    const base = res.nom_fichier || `document.${res.format}`
    saveBlob(b64VersBlob(res.fichier_b64, res.format, base))
    if (res.pdf_b64) saveBlob(b64VersBlob(res.pdf_b64, 'pdf', base.replace(/\.[^.]+$/, '') + '.pdf'))
  }

  const generer = async () => {
    if (!employeId) return
    setBusy(true)
    setErreur(null)
    try {
      const overrides = construireOverrides(champs, saisies)
      const portees = construirePortees(champs, overrides, choix)
      const res = await documentGenerer(modele.id, employeId, {
        overrides,
        portees,
        externes: externesRemplis(externes),
        nom_document: nomDocument.trim() || null,
        generer_pdf: genererPdf,
        sauvegarder,
        autoriser_blancs: autoriserBlancs,
        ...(autoriserBlancs ? reglageEnvoye(blanc, limites) : {}),
        ...versOptionsGeneration(optSignatures),
      })
      setDernier(res)
      annoncerRapportSignatures(res.signatures)
      if (!res.document_id) telechargerResultat(res)
      onGenerated(res)
    } catch (e: unknown) {
      setErreur(messageHumain(e))
    } finally {
      setBusy(false)
    }
  }

  const bloque = !employeId || !formulaire || formLoading || (manquants > 0 && !autoriserBlancs)

  const blocChamps = (groupes: typeof aCompleter) =>
    groupes.map((g) => (
      <div key={g.groupe} className="space-y-3">
        <div className="label-micro">{g.libelle}</div>
        <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
          {g.champs.map((c) => (
            <ChampSaisie
              key={c.key}
              champ={c}
              saisies={saisies}
              choix={choix}
              catalogue={catalogue}
              onSaisir={(v) => saisir(c.key, v)}
              onReinitialiser={() => reinitialiser(c.key)}
              onPortee={(v) => choisirPortee(c.key, v)}
            />
          ))}
        </div>
      </div>
    ))

  return (
    <div className="space-y-5 px-5 pt-5">
      {/* 1. Employé */}
      <section className="panel space-y-3 bg-paper p-4">
        <h3 className="text-sm font-semibold text-ink-900">{tt("Pour quel employé ?")}</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label={tt("Employé")} required>
            <Select value={employeId} onChange={(e) => setEmployeId(e.target.value)}>
              <option value="">{tt("— Choisir un employé —")}</option>
              {employes.map((e) => (
                <option key={e.id} value={e.id}>
                  {employeLabel(e)}
                </option>
              ))}
            </Select>
          </Field>
          {employeId &&
            objets.map((ns) => {
              const liste = objetsDispo[ns] ?? []
              return (
                <Field key={ns} label={LIBELLE_OBJET[ns] ?? ns} hint={tt("Élément de l'employé repris dans le document")}>
                  <Select
                    value={externes[ns] ?? ''}
                    disabled={objetsLoading}
                    onChange={(e) => setExternes((x) => ({ ...x, [ns]: e.target.value }))}
                  >
                    <option value="">{objetsLoading ? tt("Chargement…") : liste.length ? tt("— Choisir —") : tt("Aucun élément")}</option>
                    {liste.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.libelle}
                      </option>
                    ))}
                  </Select>
                </Field>
              )
            })}
        </div>
        {objetsErreur && <p className="text-xs text-red-700">{objetsErreur}</p>}
      </section>

      {/* 2. Informations */}
      {!employeId ? (
        <EmptyState
          icon={UserRound}
          title={tt("Choisissez un employé")}
          description={tt("Ses informations seront reprises automatiquement dans le document.")}
        />
      ) : formLoading && !formulaire ? (
        <LoadingBlock label={tt("Préparation des informations…")} />
      ) : formErreur ? (
        <EmptyState
          icon={AlertTriangle}
          title={tt("Impossible de préparer le document")}
          description={formErreur}
          action={
            <Button variant="outline" onClick={() => void chargerFormulaire()}>
              <RefreshCw size={14} />{" "}{tt("Réessayer")}</Button>
          }
        />
      ) : formulaire ? (
        <>
          <section className="space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-xl text-ink-900">{tt("Informations du document")}</h3>
              <span className={`text-xs font-semibold ${manquants ? 'text-red-700' : 'text-accent-700'}`}>
                {manquants ? tt("{{manquants}} information(s) obligatoire(s) à compléter", { manquants }) : tt("Tout est complet")}
              </span>
            </div>

            {aCompleter.length === 0 ? (
              <p className="text-sm text-ink-600">{tt("Toutes les informations ont été remplies automatiquement. Vous pouvez les vérifier ci-dessous.")}</p>
            ) : (
              blocChamps(aCompleter)
            )}

            {nbAuto > 0 && (
              <div className="panel overflow-hidden bg-paper">
                <button
                  type="button"
                  onClick={() => setAutoOuvert((v) => !v)}
                  aria-expanded={autoOuvert}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start transition-colors hover:bg-ink-50"
                >
                  <span className="flex items-center gap-2 text-sm text-ink-800">
                    <CheckCircle2 size={16} className="text-accent-600" />{tt("{{nbAuto}} information(s) remplie(s) automatiquement", { nbAuto })}</span>
                  <ChevronDown size={16} className={`text-ink-500 transition-transform duration-200 ${autoOuvert ? 'rotate-180' : ''}`} />
                </button>
                {autoOuvert && <div className="space-y-5 border-t border-ink-200 p-4">{blocChamps(remplisAuto)}</div>}
              </div>
            )}
          </section>

          {/* 3. Options */}
          <section className="panel space-y-3 bg-paper p-4">
            <h3 className="text-sm font-semibold text-ink-900">{tt("Options")}</h3>
            <Field label={tt("Nom du document")} hint={tt("Facultatif")}>
              <Input value={nomDocument} onChange={(e) => setNomDocument(e.target.value)} placeholder={modele.nom} />
            </Field>
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm text-ink-700">
                <input type="checkbox" className="accent-accent-500" checked={genererPdf} onChange={(e) => setGenererPdf(e.target.checked)} />{tt("Créer aussi une version PDF")}</label>
              <label className="flex items-center gap-2 text-sm text-ink-700">
                <input type="checkbox" className="accent-accent-500" checked={sauvegarder} onChange={(e) => setSauvegarder(e.target.checked)} />{tt("Enregistrer le document (sinon il est seulement téléchargé)")}</label>
              <label className="flex items-center gap-2 text-sm text-ink-700">
                <input
                  type="checkbox"
                  className="accent-accent-500"
                  checked={autoriserBlancs}
                  onChange={(e) => setAutoriserBlancs(e.target.checked)}
                />{tt("Laisser en blanc les informations manquantes (à compléter à la main)")}</label>
            </div>
            <SignaturesOptionsEditor
              value={optSignatures}
              onChange={setOptSignatures}
              signataires={signataires}
              disabled={!genererPdf}
              messageDesactive="Cochez « Créer aussi une version PDF » pour pouvoir apposer des signatures."
            />

            {autoriserBlancs && <ReglageBlancFields limites={limites} value={blanc} onChange={setBlanc} />}
          </section>

          {dernier && !dernier.document_id && (
            <div className="flex flex-wrap items-center gap-3 rounded-md border border-accent-300 bg-accent-50 px-4 py-3 text-sm text-ink-800">
              <CheckCircle2 size={16} className="text-accent-700" />
              <span className="flex-1">{tt("Document téléchargé.")}{dernier.nb_champs_vides > 0 && tt("{{nb_champs_vides}} information(s) laissée(s) en blanc.", { nb_champs_vides: dernier.nb_champs_vides })}
              </span>
              <Button variant="outline" size="sm" onClick={() => telechargerResultat(dernier)}>
                <Download size={14} />{" "}{tt("Télécharger à nouveau")}</Button>
            </div>
          )}
        </>
      ) : null}

      {erreur && <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{erreur}</div>}

      {/* Barre d'action */}
      <div className="sticky bottom-0 -mx-5 flex items-center gap-3 border-t border-ink-200 bg-paper px-5 py-3">
        <span className="min-w-0 flex-1 truncate text-xs text-ink-500">
          {!employeId
            ? tt("Choisissez un employé pour commencer.")
            : manquants > 0 && !autoriserBlancs
              ? tt("Complétez {{manquants}} information(s) obligatoire(s) ou laissez-les en blanc.", { manquants })
              : tt("Prêt à créer le document.")}
        </span>
        <Button variant="accent" onClick={generer} loading={busy} disabled={bloque}>
          <Wand2 size={15} /> {sauvegarder ? tt("Créer le document") : tt("Créer et télécharger")}
        </Button>
      </div>
    </div>
  )
}

function ChampSaisie({
  champ,
  saisies,
  choix,
  catalogue,
  onSaisir,
  onReinitialiser,
  onPortee,
}: {
  champ: ChampFormulaire
  saisies: Saisies
  choix: ChoixPortee
  catalogue: SourceCatalogue[]
  onSaisir: (v: string) => void
  onReinitialiser: () => void
  onPortee: (v: '' | 'employe' | 'entreprise') => void
}) {
  const valeur = valeurCourante(champ, saisies)
  const manquant = estManquant(champ, saisies)
  const brut = saisies[champ.key]
  const modifie = brut !== undefined && brut.trim() !== champ.valeur_auto
  const id = `champ-${champ.key}`
  const hint =
    champ.source !== 'manuel'
      ? libelleSource(champ.source, catalogue)
      : champ.exemple
        ? `Exemple : ${champ.exemple}`
        : undefined
  const suggestions = (champ.suggestions ?? []).filter((s) => s.valeur !== valeur)

  return (
    <div className="space-y-1.5">
      <Field label={champ.label} required={champ.obligatoire} hint={hint}>
        <SaisieValeur
          id={id}
          type={champ.type}
          format={champ.format}
          options={champ.options ?? []}
          value={valeur}
          onChange={onSaisir}
          invalide={manquant}
          placeholder={champ.exemple || undefined}
        />
      </Field>

      {suggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1">
          <span className="text-[11px] text-ink-500">{tt("Déjà utilisé :")}</span>
          {suggestions.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onSaisir(s.valeur)}
              title={tt("Utilisé {{nb_utilisations}} fois", { nb_utilisations: s.nb_utilisations })}
              className="max-w-full truncate rounded border border-ink-200 bg-white px-1.5 py-0.5 text-[11px] text-ink-700 transition-colors hover:border-accent-300 hover:bg-accent-50"
            >
              {s.valeur}
              {s.specifique_employe && <span className="text-ink-400">{" "}{tt("· cet employé")}</span>}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {champ.sensible && <span className="text-[11px] text-ink-500">{tt("Confidentiel — jamais mémorisé")}</span>}
        {modifie && champ.valeur_auto && (
          <button
            type="button"
            onClick={onReinitialiser}
            className="inline-flex items-center gap-1 text-[11px] text-ink-500 underline-offset-2 transition-colors hover:text-ink-900 hover:underline"
          >
            <RotateCcw size={11} />{" "}{tt("Revenir à « {{valeur_auto}} »", { valeur_auto: champ.valeur_auto })}</button>
        )}
        {modifie && !champ.sensible && (
          <label className="inline-flex items-center gap-1.5 text-[11px] text-ink-600">{tt("Retenir cette valeur")}<select
              value={choix[champ.key] ?? ''}
              onChange={(e) => onPortee(e.target.value as '' | 'employe' | 'entreprise')}
              className="rounded border border-ink-200 bg-white px-1 py-0.5 text-[11px] text-ink-800"
            >
              <option value="">{tt("Non")}</option>
              <option value="employe">{tt("Pour cet employé")}</option>
              <option value="entreprise">{tt("Pour toute l'entreprise")}</option>
            </select>
          </label>
        )}
      </div>
    </div>
  )
}

/* ═══════════════════════ PLUSIEURS EMPLOYÉS ═══════════════════════ */

function GenerationLot({
  modele,
  limites,
  employes,
  onTermine,
  onOuvrirDocument,
}: {
  modele: Modele
  limites: Limites | null
  employes: Employe[]
  onTermine: () => void
  onOuvrirDocument: (documentId: string) => void
}) {
  const objets = modele.objets_lies ?? []
  const indisponible = objets.length > 0
  const [recherche, setRecherche] = useState('')
  const [ids, setIds] = useState<string[]>([])
  const [valeurs, setValeurs] = useState<Record<string, string>>({})
  const [valeursOuvert, setValeursOuvert] = useState(false)
  const [blanc, setBlanc] = useState<ReglageBlanc>({})
  const [busy, setBusy] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const [resultat, setResultat] = useState<ResultatLot | null>(null)

  const filtres = useMemo(() => {
    const t = recherche.trim().toLowerCase()
    return t ? employes.filter((e) => employeLabel(e).toLowerCase().includes(t)) : employes
  }, [employes, recherche])

  const groupes = useMemo(() => {
    const m = new Map<string, NonNullable<Modele['variables']>>()
    for (const v of [...(modele.variables ?? [])].sort((a, b) => a.ordre - b.ordre)) {
      const g = v.groupe || 'autre'
      m.set(g, [...(m.get(g) ?? []), v])
    }
    return [...m.entries()].sort(([a], [b]) => {
      const ia = ORDRE_GROUPES.indexOf(a)
      const ib = ORDRE_GROUPES.indexOf(b)
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)
    })
  }, [modele.variables])

  const nomDe = (id: string) => {
    const e = employes.find((x) => x.id === id)
    return e ? employeLabel(e) : id
  }

  const lancer = async () => {
    setBusy(true)
    setErreur(null)
    setResultat(null)
    try {
      const overrides: Record<string, string> = {}
      Object.entries(valeurs).forEach(([k, v]) => {
        if (v.trim()) overrides[k] = v.trim()
      })
      const res = await documentGenererBatch(modele.id, ids, { overrides, ...reglageEnvoye(blanc, limites) })
      setResultat(res)
      const ok = res.filter((r) => !r.erreur).length
      toast.success(tt("{{ok}} document(s) créé(s)", { ok }))
      onTermine()
    } catch (e: unknown) {
      setErreur(messageHumain(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5 px-5 pt-5">
      {indisponible && (
        <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />{tt("Ce modèle reprend un élément propre à chaque employé (")}{objets.map((o) => LIBELLE_OBJET[o] ?? o).join(', ')}{tt(") : la création groupée n'est pas possible. Utilisez « Créer un document ».")}</div>
      )}

      <section className="panel space-y-3 bg-paper p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-ink-900">{tt("Employés · {{length}} sélectionné(s)", { length: ids.length })}</h3>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={() => setIds(Array.from(new Set([...ids, ...filtres.map((e) => e.id)])))}>{tt("Tout sélectionner")}</Button>
            <Button variant="ghost" size="sm" onClick={() => setIds([])}>{tt("Aucun")}</Button>
          </div>
        </div>
        <div className="relative">
          <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <Input value={recherche} onChange={(e) => setRecherche(e.target.value)} placeholder={tt("Rechercher un employé…")} className="ps-9" />
        </div>
        <div className="grid max-h-72 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
          {filtres.map((e) => {
            const coche = ids.includes(e.id)
            return (
              <label
                key={e.id}
                className={`flex cursor-pointer items-center gap-2 rounded-md border p-2 text-sm transition-colors ${
                  coche ? 'border-accent-300 bg-accent-50 text-ink-900' : 'border-ink-200 bg-white text-ink-700 hover:bg-ink-50'
                }`}
              >
                <input
                  type="checkbox"
                  className="accent-accent-500"
                  checked={coche}
                  onChange={(ev) => setIds((prev) => (ev.target.checked ? [...prev, e.id] : prev.filter((x) => x !== e.id)))}
                />
                <span className="truncate">{employeLabel(e)}</span>
              </label>
            )
          })}
          {filtres.length === 0 && <p className="col-span-full py-4 text-center text-xs text-ink-500">{tt("Aucun employé.")}</p>}
        </div>
      </section>

      {groupes.length > 0 && (
        <section className="panel overflow-hidden bg-paper">
          <button
            type="button"
            onClick={() => setValeursOuvert((v) => !v)}
            aria-expanded={valeursOuvert}
            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start transition-colors hover:bg-ink-50"
          >
            <span>
              <span className="block text-sm font-semibold text-ink-900">{tt("Valeurs identiques pour tous")}</span>
              <span className="block text-[11px] text-ink-500">{tt("Facultatif — laissez vide pour reprendre les informations de chaque employé.")}</span>
            </span>
            <ChevronDown size={16} className={`shrink-0 text-ink-500 transition-transform duration-200 ${valeursOuvert ? 'rotate-180' : ''}`} />
          </button>
          {valeursOuvert && (
            <div className="space-y-5 border-t border-ink-200 p-4">
              {groupes.map(([g, liste]) => (
                <div key={g} className="space-y-3">
                  <div className="label-micro">{libelleGroupe(g)}</div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {liste.map((v) => (
                      <Field key={v.key} label={v.label}>
                        <SaisieValeur
                          id={`lot-${v.key}`}
                          type={v.type}
                          format={v.format}
                          options={v.options ?? []}
                          value={valeurs[v.key] ?? ''}
                          onChange={(val) => setValeurs((x) => ({ ...x, [v.key]: val }))}
                          placeholder={v.exemple || undefined}
                        />
                      </Field>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {limites && (
        <section className="panel space-y-3 bg-paper p-4">
          <div>
            <h3 className="text-sm font-semibold text-ink-900">{tt("Informations manquantes")}</h3>
            <p className="text-[11px] text-ink-500">{tt("Apparence des espaces laissés en blanc dans les documents.")}</p>
          </div>
          <ReglageBlancFields limites={limites} value={blanc} onChange={setBlanc} />
        </section>
      )}

      {erreur && <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{erreur}</div>}

      {resultat && (
        <section className="panel overflow-hidden bg-paper">
          <div className="border-b border-ink-200 px-4 py-3 text-sm font-semibold text-ink-900">{tt("Résultat ·")}{" "}{resultat.filter((r) => !r.erreur).length}{" "}{tt("créé(s),")}{" "}{resultat.filter((r) => r.erreur).length}{" "}{tt("en échec")}</div>
          <ul className="divide-y divide-ink-100">
            {resultat.map((r) => (
              <li key={r.employe_id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                {r.erreur ? (
                  <AlertTriangle size={15} className="shrink-0 text-red-600" />
                ) : (
                  <CheckCircle2 size={15} className="shrink-0 text-accent-600" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-ink-900">{nomDe(r.employe_id)}</div>
                  {r.erreur ? (
                    <div className="text-[11px] text-red-700">{r.erreur}</div>
                  ) : (
                    !!r.nb_champs_vides && <div className="text-[11px] text-ink-500">{tt("{{nb_champs_vides}} information(s) en blanc", { nb_champs_vides: r.nb_champs_vides })}</div>
                  )}
                </div>
                {r.document_id && (
                  <Button variant="ghost" size="sm" onClick={() => onOuvrirDocument(r.document_id as string)}>{tt("Ouvrir")}</Button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="sticky bottom-0 -mx-5 flex items-center gap-3 border-t border-ink-200 bg-paper px-5 py-3">
        <span className="min-w-0 flex-1 truncate text-xs text-ink-500">
          {ids.length ? tt("{{length}} document(s) seront créés et enregistrés.", { length: ids.length }) : tt("Sélectionnez au moins un employé.")}
        </span>
        <Button variant="accent" onClick={lancer} loading={busy} disabled={!ids.length || indisponible}>
          <Layers size={15} />{" "}{tt("Créer")}{" "}{ids.length || ''}{" "}{tt("document(s)")}</Button>
      </div>
    </div>
  )
}

/* ═══════════════════════ VERSION À IMPRIMER ═══════════════════════ */

function VersionViergeModal({
  templateId,
  limites,
  onClose,
}: {
  templateId: string
  limites: Limites | null
  onClose: () => void
}) {
  const [reglage, setReglage] = useState<ReglageBlanc>({})
  const [busy, setBusy] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  const telecharger = async () => {
    setBusy(true)
    setErreur(null)
    try {
      saveBlob(await documentTemplateDownloadVierge(templateId, reglageEnvoye(reglage, limites)))
      onClose()
    } catch (e: unknown) {
      setErreur(messageHumain(e))
    } finally {
      setBusy(false)
    }
  }

  return createPortal(
    <Modal
      open
      onClose={onClose}
      title={tt("Version à imprimer")}
      subtitle={tt("Le modèle avec des espaces vides, à remplir à la main")}
      icon={Printer}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>{tt("Annuler")}</Button>
          <Button variant="accent" onClick={telecharger} loading={busy}>
            <Download size={14} />{" "}{tt("Télécharger")}</Button>
        </>
      }
    >
      <div className="space-y-4">
        {limites ? (
          <ReglageBlancFields limites={limites} value={reglage} onChange={setReglage} />
        ) : (
          <p className="text-sm text-ink-600">{tt("La version avec les réglages par défaut sera téléchargée.")}</p>
        )}
        {erreur && <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{erreur}</div>}
      </div>
    </Modal>,
    document.body,
  )
}
