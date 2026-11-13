/* ─────────────────────────────────────────────────────────────────────
   VERSION À COPIER-COLLER — src/components/gouvernance/CoffreFortSection.tsx
   Aucune donnée de démonstration, aucun endpoint inventé.
   Seul à adapter : les 5 chemins d'images dans IMAGES ci-dessous.
   ───────────────────────────────────────────────────────────────────── */

import React, { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import {
  Lock,
  Unlock,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  KeyRound,
  AlertTriangle,
  Copy,
  Pencil,
  Eye,
  EyeOff,
  X,
  ArrowLeft,
  ArrowRight,
  UserRound,
  FileText,
  StickyNote,
  Code2,
  Box,
  Clock,
  CalendarDays,
  ShieldCheck,
  Filter,
  Check,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { LoadingBlock } from '@/components/ui/Spinner'
import { PageHeader } from '@/components/Helper'
import { EmployeSelect } from '@/components/gouvernance/EmployeSelect'
import {
  creerCoffre,
  listerCoffres,
  listerItemsCoffre,
  ajouterItemCoffre,
  modifierItemCoffre,
  supprimerItemCoffre,
  supprimerCoffre,
  type CoffreListItem,
  type CoffreCreeResult,
  type CoffreItemDechiffre,
} from '@/lib/api/gouvernance_and_bank'

import porteFermee from '@/assets/porte-fermee.jpg'
import porteOuverte from '@/assets/porte-ouverte.jpg'
import boite from '@/assets/boite.jpg'
import cadran from '@/assets/cadran.jpg'
import chambreVide from '@/assets/chambre-vide.jpg'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

/* Backend seul — coffre-fort zero-knowledge :
   le code secret n'est ni stocké ni mémorisé. Il est saisi, envoyé en header
   X-Coffre-Secret à chaque requête, et gardé en state uniquement le temps de
   la session d'ouverture. Le déchiffrement est fait par le serveur.
   Routes utilisées, sans exception :
     POST   /api/coffre-fort/creer                        → creerCoffre
     GET    /api/coffre-fort                              → listerCoffres
     GET    /api/coffre-fort/{id}/items?employe_id=       → listerItemsCoffre
     POST   /api/coffre-fort/{id}/items                   → ajouterItemCoffre
     PUT    /api/coffre-fort/{id}/items/{item_id}         → modifierItemCoffre
     DELETE /api/coffre-fort/{id}/items/{item_id}         → supprimerItemCoffre
     DELETE /api/coffre-fort/{id}                         → supprimerCoffre */

const IMAGES = {
  porteFermee,
  porteOuverte,
  boite,
  cadran,
  chambreVide,
}

/* Valeurs de type_item issues de la description du modèle CoffreFortItem. */
const TYPES_ITEM: { valeur: string; libelle: string; icone: typeof KeyRound }[] = [
  { valeur: 'mot_de_passe', libelle: 'Mot de passe', icone: KeyRound },
  { valeur: 'acces_compte', libelle: 'Accès à un compte', icone: UserRound },
  { valeur: 'cle_api', libelle: 'Clé API', icone: Code2 },
  { valeur: 'document', libelle: 'Document', icone: FileText },
  { valeur: 'note', libelle: 'Note', icone: StickyNote },
  { valeur: 'autre', libelle: 'Autre', icone: Box },
]

const EASE = [0.23, 1, 0.32, 1] as const

type Pair = { key: string; value: string }

function libelleType(valeur: string): string {
  return TYPES_ITEM.find((t) => t.valeur === valeur)?.libelle ?? valeur
}

function iconeType(valeur: string) {
  return TYPES_ITEM.find((t) => t.valeur === valeur)?.icone ?? Box
}


export function EmptyState({
  icon: Icon,
  image,
  title,
  text,
  action,
}: {
  icon?: React.ComponentType<{ className?: string }>
  image?: string
  title: string
  text: string
  action?: React.ReactNode
}) {
  return (
    <div className="panel flex flex-col items-center justify-center px-6 py-12 text-center">
      {image ? (
        <img
          src={image}
          alt=""
          aria-hidden="true"
          className="mb-4 h-28 w-28 rounded-xl object-cover shadow-lift"
        />
      ) : Icon ? (
        <span className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-ink-100 text-ink-700">
          <Icon className="h-5 w-5" />
        </span>
      ) : null}
      <h3 className="font-display text-lg font-bold text-ink-900">{title}</h3>
      <p className="mt-1 max-w-md text-[13px] leading-relaxed text-ink-500">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

function estSensible(cle: string): boolean {
  return /mot_de_passe|password|secret|cle|clé|key|token|pass|pin|code/i.test(cle)
}

function dateLisible(valeur: unknown): string {
  if (!valeur) return '—'
  const d = new Date(String(valeur))
  if (Number.isNaN(d.getTime())) return String(valeur)
  return d.toLocaleDateString(appLocale(), {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function dateHeureLisible(valeur: unknown): string {
  if (!valeur) return '—'
  const d = new Date(String(valeur))
  if (Number.isNaN(d.getTime())) return String(valeur)
  return d.toLocaleString(appLocale(), {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function contenuEnPaires(contenu: Record<string, any>): Pair[] {
  return Object.entries(contenu || {}).map(([key, value]) => ({
    key,
    value: typeof value === 'string' ? value : JSON.stringify(value),
  }))
}

function pairesEnContenu(paires: Pair[]): Record<string, string> {
  const out: Record<string, string> = {}
  for (const p of paires) {
    const k = p.key.trim()
    if (k) out[k] = p.value
  }
  return out
}

async function copier(valeur: string, libelle: string) {
  try {
    await navigator.clipboard.writeText(valeur)
    toast.success(tt("{{libelle}} copié", { libelle }))
  } catch {
    toast.error(tt("Copie impossible — sélectionnez la valeur manuellement"))
  }
}

export function CoffreFortSection() {
  const [coffres, setCoffres] = useState<CoffreListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const [openCreate, setOpenCreate] = useState(false)
  const [creating, setCreating] = useState(false)
  const [created, setCreated] = useState<CoffreCreeResult | null>(null)
  const [nom, setNom] = useState('')
  const [description, setDescription] = useState('')
  const [employeAssocie, setEmployeAssocie] = useState('')

  const [selected, setSelected] = useState<CoffreListItem | null>(null)
  const [secret, setSecret] = useState('')
  const [unlocked, setUnlocked] = useState(false)
  const [porteOuverte, setPorteOuverte] = useState(false)
  const [opening, setOpening] = useState(false)
  const [items, setItems] = useState<CoffreItemDechiffre[]>([])
  const [rechargement, setRechargement] = useState(false)
  const [filtreEmploye, setFiltreEmploye] = useState('')
  const [ajoutOuvert, setAjoutOuvert] = useState(false)
  const [suppressionCoffre, setSuppressionCoffre] = useState('')

  const load = async (silencieux = false) => {
    if (silencieux) setRefreshing(true)
    else setLoading(true)
    try {
      const data = await listerCoffres()
      setCoffres(Array.isArray(data) ? data : [])
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur de chargement des coffres"))
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const totalItems = useMemo(
    () => coffres.reduce((total, c) => total + (c.nb_items ?? 0), 0),
    [coffres],
  )

  const createCoffre = async () => {
    if (!nom.trim()) {
      toast.error(tt("Le nom du coffre est obligatoire"))
      return
    }
    setCreating(true)
    try {
      const result = await creerCoffre({
        nom: nom.trim(),
        description: description.trim() || null,
        employe_id_associe: employeAssocie || null,
      })
      setCreated(result)
      setNom('')
      setDescription('')
      setEmployeAssocie('')
      setOpenCreate(false)
      await load(true)
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur lors de la création du coffre"))
    } finally {
      setCreating(false)
    }
  }

  const selectCoffre = (coffre: CoffreListItem) => {
    setSelected(coffre)
    setSecret('')
    setUnlocked(false)
    setPorteOuverte(false)
    setItems([])
    setFiltreEmploye('')
    setAjoutOuvert(false)
  }

  const retourSalle = () => {
    setPorteOuverte(false)
    setSelected(null)
    setSecret('')
    setUnlocked(false)
    setItems([])
  }

  const openCoffre = async () => {
    if (!selected || !secret) return
    setOpening(true)
    try {
      const data = await listerItemsCoffre(selected.id, secret)
      setItems(Array.isArray(data) ? data : [])
      setUnlocked(true)
      setPorteOuverte(true)
      toast.success(tt("Coffre ouvert"))
      await load(true)
    } catch (e: any) {
      setUnlocked(false)
      setPorteOuverte(false)
      toast.error(e?.message || tt("Ouverture refusée"))
    } finally {
      setOpening(false)
    }
  }

  const reloadItems = async (employeId = filtreEmploye) => {
    if (!selected) return
    setRechargement(true)
    try {
      const data = await listerItemsCoffre(selected.id, secret, {
        employe_id: employeId || undefined,
      })
      setItems(Array.isArray(data) ? data : [])
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur de rechargement des items"))
    } finally {
      setRechargement(false)
    }
  }

  const changerFiltre = (employeId: string) => {
    setFiltreEmploye(employeId)
    reloadItems(employeId)
  }

  const lock = () => {
    setPorteOuverte(false)
    setSecret('')
    setItems([])
    setAjoutOuvert(false)
    setFiltreEmploye('')
    window.setTimeout(() => setUnlocked(false), 380)
  }

  const removeItem = async (itemId: string) => {
    if (!selected) return
    if (!window.confirm(tt("Supprimer définitivement cet item ?"))) return
    try {
      await supprimerItemCoffre(selected.id, itemId)
      toast.success(tt("Item supprimé"))
      if (unlocked) await reloadItems()
      await load(true)
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur lors de la suppression"))
    }
  }

  const removeCoffre = async (coffreId: string) => {
    if (
      !window.confirm(
        tt("Suppression définitive et irréversible de ce coffre et de tous ses items. Continuer ?"),
      )
    )
      return
    setSuppressionCoffre(coffreId)
    try {
      await supprimerCoffre(coffreId)
      toast.success(tt("Coffre supprimé définitivement"))
      if (selected?.id === coffreId) retourSalle()
      await load(true)
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur lors de la suppression du coffre"))
    } finally {
      setSuppressionCoffre('')
    }
  }

  if (loading) return <LoadingBlock label={tt("Chargement des coffres…")} />

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={tt("Sécurité · Zero-knowledge")}
        title={tt("{{count}} coffre(s)", { count: coffres.length })}
        highlight={totalItems ? tt("· {{totalItems}} secrets scellés", { totalItems }) : ''}
        subtitle={tt("Le code secret n'est connu que du RH créateur : le serveur ne peut rien déchiffrer sans lui, et il n'est jamais conservé par l'interface.")}
        glow="rgba(245,197,24,0.4)"
        icon={Lock}
        actions={
          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="outline"
              size="md"
              onClick={() => load(true)}
              disabled={refreshing}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />{tt("Rafraîchir")}</Button>
            <Button
              variant="accent"
              size="md"
              onClick={() => setOpenCreate((value) => !value)}
            >
              {openCreate ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              {openCreate ? tt("Fermer") : tt("Nouveau coffre")}
            </Button>
          </div>
        }
      />

      {/* ── Code secret : affiché une seule fois ─────────────────── */}
      <AnimatePresence>
        {created && (
          <motion.section
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: EASE }}
            className="panel overflow-hidden p-5"
            style={{ backgroundColor: '#FFFDF2', borderColor: '#F5C518' }}
          >
            <div className="flex flex-wrap items-start gap-4">
              <img
                src={IMAGES.boite}
                alt=""
                aria-hidden="true"
                className="hidden h-24 w-24 shrink-0 rounded-xl object-cover shadow-raise sm:block"
              />
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-accent-600" strokeWidth={2.6} />
                  <span className="label-micro">{tt("Code secret — affiché une seule fois")}</span>
                </div>
                <div className="font-display text-xl font-bold text-ink-900">
                  {created.nom}
                </div>
                <div className="mt-3 select-all break-all rounded-md border-2 border-accent-500 bg-paper px-3 py-2.5 font-mono text-sm font-bold text-ink-900">
                  {created.code_secret}
                </div>
                <p className="mt-3 text-[12px] leading-relaxed text-ink-700">
                  {created.avertissement}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copier(created.code_secret, 'Code secret')}
                  >
                    <Copy className="h-3.5 w-3.5" />{tt("Copier le code")}</Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => {
                      if (
                        window.confirm(
                          tt("Confirmer que le code secret a bien été noté ? Il ne sera plus jamais affiché."),
                        )
                      )
                        setCreated(null)
                    }}
                  >
                    <Check className="h-3.5 w-3.5" />{tt("J'ai noté le code")}</Button>
                </div>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* ── Création ─────────────────────────────────────────────── */}
      <AnimatePresence initial={false}>
        {openCreate && (
          <motion.section
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: EASE }}
            className="panel p-6 lg:p-7"
          >
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent-400 text-ink-900 shadow-raise">
                <Lock className="h-4 w-4" strokeWidth={2.4} />
              </div>
              <div className="section-rule mb-0 flex-1 pb-3">
                <div className="label-micro mb-1">{tt("Coffre-fort")}</div>
                <h2 className="section-title text-2xl">{tt("Créer un coffre")}</h2>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
              <Field label={tt("Nom")} hint={tt("Non chiffré — sert seulement à lister")} required>
                <Input
                  value={nom}
                  onChange={(event) => setNom(event.target.value)}
                  placeholder={tt("Coffre RH — Direction")}
                />
              </Field>
              <Field label={tt("Employé associé")} hint={tt("Optionnel")}>
                <EmployeSelect value={employeAssocie} onChange={setEmployeAssocie} />
              </Field>
              <Field label={tt("Description")} className="sm:col-span-2">
                <Textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder={tt("À quoi sert ce coffre, qui détient le code…")}
                />
              </Field>
            </div>
            <div className="mt-6 flex items-center justify-end gap-2">
              <Button variant="outline" size="md" onClick={() => setOpenCreate(false)}>{tt("Annuler")}</Button>
              <Button
                variant="accent"
                size="md"
                loading={creating}
                onClick={createCoffre}
                disabled={!nom.trim()}
              >
                <Save className="h-3.5 w-3.5" />{tt("Créer le coffre")}</Button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* ── Salle des coffres / coffre sélectionné ───────────────── */}
      {!selected ? (
        coffres.length === 0 ? (
          <EmptyState
            image={IMAGES.chambreVide}
            title={tt("Aucun coffre")}
            text={tt("Aucun coffre actif. Créez-en un : son code secret ne sera affiché qu'une seule fois.")}
            action={
              <Button variant="accent" size="md" onClick={() => setOpenCreate(true)}>
                <Plus className="h-3.5 w-3.5" />{tt("Nouveau coffre")}</Button>
            }
          />
        ) : (
          <section className="animate-slide-up">
            <div className="mb-3 flex items-center gap-2">
              <Lock className="h-4 w-4 text-ink-700" />
              <span className="label-micro">{tt("Salle des coffres ({{length}})", { length: coffres.length })}</span>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {coffres.map((coffre) => (
                <CoffreCard
                  key={coffre.id}
                  coffre={coffre}
                  suppression={suppressionCoffre === coffre.id}
                  onOpen={() => selectCoffre(coffre)}
                  onDelete={() => removeCoffre(coffre.id)}
                />
              ))}
            </div>
          </section>
        )
      ) : (
        <div className="grid gap-6 lg:grid-cols-5">
          {/* Porte ─────────────────────────────────────────────── */}
          <section className="animate-slide-up lg:col-span-2">
            <div className="panel overflow-hidden">
              <div className="flex items-center gap-2 border-b-2 border-ink-200 bg-ink-100/70 px-4 py-3">
                <button
                  type="button"
                  onClick={retourSalle}
                  className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink-600 transition-colors duration-150 ease-out hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />{tt("Salle des coffres")}</button>
                <span className={`ms-auto ${unlocked ? 'tag-success' : 'tag'}`}>
                  {unlocked ? tt("Ouvert") : tt("Verrouillé")}
                </span>
              </div>

              <div className="p-5">
                <PorteCoffre ouverte={porteOuverte} enCours={opening} />

                <div className="mt-5">
                  <div className="label-micro mb-1">{tt("Coffre")}</div>
                  <h2 className="section-title text-2xl">{selected.nom}</h2>
                  {selected.description && (
                    <p className="mt-1 text-[12px] leading-relaxed text-ink-600">
                      {selected.description}
                    </p>
                  )}
                </div>

                <dl className="mt-4 space-y-1.5 border-t border-ink-150 pt-4 text-[12px]">
                  <LigneMeta
                    icone={Box}
                    libelle="Items scellés"
                    valeur={String(selected.nb_items)}
                  />
                  <LigneMeta
                    icone={UserRound}
                    libelle="Employé associé"
                    valeur={selected.employe_id_associe || '—'}
                    mono={Boolean(selected.employe_id_associe)}
                  />
                  <LigneMeta
                    icone={Clock}
                    libelle="Dernière ouverture"
                    valeur={dateHeureLisible(selected.derniere_ouverture)}
                  />
                  <LigneMeta
                    icone={CalendarDays}
                    libelle="Créé le"
                    valeur={dateLisible(selected.created_at)}
                  />
                </dl>

                {!unlocked ? (
                  <div className="mt-5 border-t border-ink-150 pt-5">
                    <Field
                      label={tt("Code secret")}
                      hint={tt("Envoyé en header, jamais stocké")}
                      required
                    >
                      <Input
                        type="password"
                        value={secret}
                        onChange={(event) => setSecret(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') openCoffre()
                        }}
                        autoComplete="off"
                        placeholder="••••••••••••"
                      />
                    </Field>
                    <Button
                      variant="accent"
                      size="md"
                      className="mt-4 w-full"
                      loading={opening}
                      onClick={openCoffre}
                      disabled={!secret}
                    >
                      <Unlock className="h-3.5 w-3.5" />{tt("Ouvrir le coffre")}</Button>
                  </div>
                ) : (
                  <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-ink-150 pt-5">
                    <span className="tag-success inline-flex items-center gap-1">
                      <ShieldCheck className="h-3 w-3" />{tt("Session déchiffrée")}</span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => reloadItems()}
                      disabled={rechargement}
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${rechargement ? 'animate-spin' : ''}`}
                      />{tt("Recharger")}</Button>
                    <Button variant="danger" size="sm" onClick={lock}>
                      <Lock className="h-3.5 w-3.5" />{tt("Verrouiller")}</Button>
                  </div>
                )}

                <div className="mt-4 border-t border-ink-150 pt-4">
                  <button
                    type="button"
                    onClick={() => removeCoffre(selected.id)}
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-danger transition-colors duration-150 ease-out hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />{tt("Supprimer définitivement ce coffre")}</button>
                </div>
              </div>
            </div>
          </section>

          {/* Contenu ───────────────────────────────────────────── */}
          <section className="lg:col-span-3">
            {!unlocked ? (
              <div className="panel flex h-full flex-col items-center justify-center px-6 py-14 text-center">
                <img
                  src={IMAGES.cadran}
                  alt=""
                  aria-hidden="true"
                  className="mb-4 h-28 w-28 rounded-full object-cover shadow-lift"
                />
                <div className="font-display text-lg font-bold text-ink-900">{tt("Contenu scellé")}</div>
                <p className="mt-1 max-w-sm text-[12px] leading-relaxed text-ink-500">{tt("Le serveur ne déchiffre le contenu que le temps de la requête, après saisie du code secret. Aucune donnée n'est visible avant l'ouverture.")}</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="panel flex flex-wrap items-end gap-3 p-4">
                  <div className="min-w-[200px] flex-1">
                    <div className="mb-1.5 flex items-center gap-1.5">
                      <Filter className="h-3.5 w-3.5 text-ink-500" />
                      <span className="label-micro text-ink-700">{tt("Filtrer par employé")}</span>
                    </div>
                    <EmployeSelect
                      value={filtreEmploye}
                      onChange={changerFiltre}
                      placeholder={tt("Tous les items")}
                    />
                  </div>
                  <Button
                    variant="accent"
                    size="md"
                    onClick={() => setAjoutOuvert((value) => !value)}
                  >
                    {ajoutOuvert ? (
                      <X className="h-3.5 w-3.5" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" />
                    )}
                    {ajoutOuvert ? tt("Fermer") : tt("Ajouter un item")}
                  </Button>
                </div>

                <AnimatePresence initial={false}>
                  {ajoutOuvert && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22, ease: EASE }}
                    >
                      <AjouterItemForm
                        coffreId={selected.id}
                        secret={secret}
                        onDone={async () => {
                          setAjoutOuvert(false)
                          await reloadItems()
                          await load(true)
                        }}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>

                {rechargement ? (
                  <LoadingBlock label={tt("Déchiffrement en cours…")} />
                ) : items.length === 0 ? (
                  <EmptyState
                    icon={Box}
                    title={filtreEmploye ? tt("Aucun item pour cet employé") : tt("Coffre vide")}
                    text={
                      filtreEmploye
                        ? tt("Aucun item rattaché à cet employé dans ce coffre.")
                        : tt("Ce coffre ne contient aucun item. Ajoutez-en un : il sera chiffré avant d'être stocké.")
                    }
                  />
                ) : (
                  <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                    {items.map((item) => (
                      <ItemCard
                        key={item.id}
                        coffreId={selected.id}
                        secret={secret}
                        item={item}
                        onDone={reloadItems}
                        onDelete={() => removeItem(item.id)}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}

/* ─── Porte animée ────────────────────────────────────────────────── */

function PorteCoffre({ ouverte, enCours }: { ouverte: boolean; enCours: boolean }) {
  const reduit = useReducedMotion()
  return (
    <div
      className="relative mx-auto aspect-square w-full max-w-[320px] overflow-hidden rounded-2xl border border-ink-200 bg-ink-900"
      style={{ perspective: 1200 }}
    >
      <img
        src={IMAGES.porteOuverte}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <motion.img
        src={IMAGES.porteFermee}
        alt={ouverte ? tt("Porte du coffre ouverte") : tt("Porte du coffre fermée")}
        animate={
          reduit
            ? { opacity: ouverte ? 0 : 1 }
            : { rotateY: ouverte ? -112 : 0, x: ouverte ? '-8%' : '0%' }
        }
        transition={{ duration: reduit ? 0.15 : 0.55, ease: EASE }}
        style={{ transformOrigin: 'left center', backfaceVisibility: 'hidden' }}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <AnimatePresence>
        {enCours && (
          <motion.img
            key="cadran"
            src={IMAGES.cadran}
            alt=""
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1, rotate: 360 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{
              opacity: { duration: 0.2, ease: EASE },
              scale: { duration: 0.2, ease: EASE },
              rotate: { duration: 1.4, ease: 'linear', repeat: Infinity },
            }}
            className="absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full object-cover shadow-lift"
          />
        )}
      </AnimatePresence>
    </div>
  )
}

/* ─── Carte coffre (objet) ────────────────────────────────────────── */

function CoffreCard({
  coffre,
  onOpen,
  onDelete,
  suppression,
}: {
  coffre: CoffreListItem
  onOpen: () => void
  onDelete: () => void
  suppression: boolean
}) {
  const reduit = useReducedMotion()
  return (
    <motion.article
      whileHover={reduit ? undefined : { y: -4 }}
      transition={{ duration: 0.2, ease: EASE }}
      className="panel group flex flex-col overflow-hidden"
    >
      <button
        type="button"
        onClick={onOpen}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400"
      >
        <img
          src={coffre.nb_items > 0 ? IMAGES.porteFermee : IMAGES.boite}
          alt=""
          aria-hidden="true"
          className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-[1.03]"
        />
        <span className="absolute start-3 top-3 tag-accent shadow-raise">{tt("{{count}} item(s)", { count: coffre.nb_items })}</span>
        <span className="absolute bottom-3 end-3 inline-flex items-center gap-1 rounded-full bg-ink-900/85 px-2.5 py-1 text-[11px] font-semibold text-accent-400">
          <Lock className="h-3 w-3" />{tt("Verrouillé")}</span>
      </button>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="truncate font-display text-lg font-bold text-ink-900">
          {coffre.nom}
        </h3>
        <p className="mt-0.5 line-clamp-2 min-h-[32px] text-[12px] leading-relaxed text-ink-600">
          {coffre.description || tt("Aucune description")}
        </p>

        <dl className="mt-3 space-y-1.5 border-t border-ink-150 pt-3 text-[12px]">
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-ink-500">{tt("Employé associé")}</dt>
            <dd
              className={`truncate font-semibold ${
                coffre.employe_id_associe ? 'font-mono text-ink-800' : 'text-ink-400'
              }`}
            >
              {coffre.employe_id_associe || '—'}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-ink-500">{tt("Dernière ouverture")}</dt>
            <dd
              className={`font-semibold ${
                coffre.derniere_ouverture ? 'text-ink-800' : 'text-ink-400'
              }`}
            >
              {coffre.derniere_ouverture
                ? dateHeureLisible(coffre.derniere_ouverture)
                : tt("Jamais")}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-ink-500">{tt("Créé le")}</dt>
            <dd className="font-semibold text-ink-800">{dateLisible(coffre.created_at)}</dd>
          </div>
        </dl>

        <div className="mt-auto flex items-center gap-2 pt-4">
          <Button variant="accent" size="md" className="flex-1" onClick={onOpen}>
            <KeyRound className="h-3.5 w-3.5" />{tt("Ouvrir")}<ArrowRight className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="danger"
            size="md"
            onClick={onDelete}
            loading={suppression}
            aria-label={tt("Supprimer le coffre {{nom}}", { nom: coffre.nom })}
          >
            {!suppression && <Trash2 className="h-3.5 w-3.5" />}
          </Button>
        </div>
      </div>
    </motion.article>
  )
}

/* ─── Ligne de métadonnée ─────────────────────────────────────────── */

function LigneMeta({
  icone: Icone,
  libelle,
  valeur,
  mono,
}: {
  icone: typeof Box
  libelle: string
  valeur: string
  mono?: boolean
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="inline-flex items-center gap-1.5 text-ink-500">
        <Icone className="h-3.5 w-3.5" />
        {libelle}
      </dt>
      <dd
        className={`truncate font-semibold text-ink-800 ${mono ? 'font-mono text-[11px]' : ''}`}
      >
        {valeur}
      </dd>
    </div>
  )
}

/* ─── Éditeur de paires clé / valeur ──────────────────────────────── */

function EditeurPaires({
  paires,
  onChange,
}: {
  paires: Pair[]
  onChange: (paires: Pair[]) => void
}) {
  const maj = (index: number, champ: keyof Pair, valeur: string) =>
    onChange(paires.map((p, i) => (i === index ? { ...p, [champ]: valeur } : p)))

  return (
    <div className="space-y-2">
      {paires.map((pair, index) => (
        <div key={index} className="flex items-center gap-2">
          <Input
            value={pair.key}
            onChange={(event) => maj(index, 'key', event.target.value)}
            placeholder={tt("Clé (ex. identifiant)")}
            className="w-2/5"
            aria-label={tt("Clé {{v}}", { v: index + 1 })}
          />
          <Input
            value={pair.value}
            onChange={(event) => maj(index, 'value', event.target.value)}
            placeholder={tt("Valeur")}
            className="min-w-0 flex-1"
            aria-label={tt("Valeur {{v}}", { v: index + 1 })}
          />
          <button
            type="button"
            onClick={() => onChange(paires.filter((_, i) => i !== index))}
            disabled={paires.length === 1}
            aria-label={tt("Retirer ce champ")}
            className="shrink-0 rounded-md p-2 text-ink-400 transition-colors duration-150 ease-out hover:text-danger disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...paires, { key: '', value: '' }])}
        className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-600 transition-colors duration-150 ease-out hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400"
      >
        <Plus className="h-3.5 w-3.5" />{tt("Ajouter un champ")}</button>
    </div>
  )
}

/* ─── Ajout d'un item : contenu = dict libre ──────────────────────── */

function AjouterItemForm({
  coffreId,
  secret,
  onDone,
}: {
  coffreId: string
  secret: string
  onDone: () => void | Promise<void>
}) {
  const [typeItem, setTypeItem] = useState('mot_de_passe')
  const [employeId, setEmployeId] = useState('')
  const [paires, setPaires] = useState<Pair[]>([
    { key: 'service', value: '' },
    { key: 'identifiant', value: '' },
    { key: 'mot_de_passe', value: '' },
  ])
  const [saving, setSaving] = useState(false)

  const contenu = pairesEnContenu(paires)
  const valide = Object.keys(contenu).length > 0

  const submit = async () => {
    if (!valide) {
      toast.error(tt("Renseignez au moins un champ"))
      return
    }
    setSaving(true)
    try {
      await ajouterItemCoffre(coffreId, secret, {
        type_item: typeItem,
        contenu,
        employe_id: employeId || null,
      })
      toast.success(tt("Item chiffré et ajouté"))
      setPaires([{ key: '', value: '' }])
      setEmployeId('')
      await onDone()
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur lors de l'ajout de l'item"))
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="panel p-5">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-accent-400 text-ink-900 shadow-raise">
          <Plus className="h-4 w-4" strokeWidth={2.4} />
        </div>
        <div className="section-rule mb-0 flex-1 pb-2.5">
          <div className="label-micro mb-0.5">{tt("Nouvel item")}</div>
          <h3 className="section-title text-lg">{tt("Sceller un secret")}</h3>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
        <Field label={tt("Type d'item")}>
          <Select value={typeItem} onChange={(event) => setTypeItem(event.target.value)}>
            {TYPES_ITEM.map((t) => (
              <option key={t.valeur} value={t.valeur}>
                {t.libelle}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={tt("Employé concerné")} hint={tt("Optionnel")}>
          <EmployeSelect value={employeId} onChange={setEmployeId} />
        </Field>
      </div>

      <div className="mt-4">
        <div className="label-micro mb-2 text-ink-700">{tt("Contenu chiffré")}</div>
        <EditeurPaires paires={paires} onChange={setPaires} />
      </div>

      <div className="mt-5 flex justify-end">
        <Button
          variant="accent"
          size="md"
          loading={saving}
          onClick={submit}
          disabled={!valide}
        >
          <Save className="h-3.5 w-3.5" />{tt("Chiffrer et ajouter")}</Button>
      </div>
    </section>
  )
}

/* ─── Carte item ──────────────────────────────────────────────────── */

function ItemCard({
  coffreId,
  secret,
  item,
  onDone,
  onDelete,
}: {
  coffreId: string
  secret: string
  item: CoffreItemDechiffre
  onDone: () => void | Promise<void>
  onDelete: () => void
}) {
  const [edition, setEdition] = useState(false)
  const [paires, setPaires] = useState<Pair[]>(contenuEnPaires(item.contenu))
  const [saving, setSaving] = useState(false)
  const [reveles, setReveles] = useState<Record<string, boolean>>({})
  const Icone = iconeType(item.type_item)

  useEffect(() => {
    setPaires(contenuEnPaires(item.contenu))
  }, [item])

  const enregistrer = async () => {
    setSaving(true)
    try {
      await modifierItemCoffre(coffreId, item.id, secret, pairesEnContenu(paires))
      toast.success(tt("Item mis à jour"))
      setEdition(false)
      await onDone()
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur lors de la mise à jour"))
    } finally {
      setSaving(false)
    }
  }

  const champs = contenuEnPaires(item.contenu)

  return (
    <article className="panel flex flex-col p-4">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ink-900 text-accent-400"
        >
          <Icone className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-bold text-ink-900">
            {libelleType(item.type_item)}
          </h3>
          <p className="mt-0.5 truncate font-mono text-[11px] text-ink-500">
            {item.employe_id ? item.employe_id : tt("Aucun employé rattaché")}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setEdition((value) => !value)}
            aria-label={edition ? tt("Annuler l'édition") : tt("Modifier l'item")}
            className="rounded-md p-2 text-ink-500 transition-colors duration-150 ease-out hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400"
          >
            {edition ? <X className="h-4 w-4" /> : <Pencil className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={tt("Supprimer l'item")}
            className="rounded-md p-2 text-ink-500 transition-colors duration-150 ease-out hover:text-danger focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {edition ? (
        <div className="mt-4 border-t border-ink-150 pt-4">
          <EditeurPaires paires={paires} onChange={setPaires} />
          <div className="mt-4 flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setPaires(contenuEnPaires(item.contenu))
                setEdition(false)
              }}
            >{tt("Annuler")}</Button>
            <Button variant="accent" size="sm" loading={saving} onClick={enregistrer}>
              <Save className="h-3.5 w-3.5" />{tt("Enregistrer")}</Button>
          </div>
        </div>
      ) : (
        <dl className="mt-4 space-y-2 border-t border-ink-150 pt-4">
          {champs.length === 0 ? (
            <p className="text-[12px] text-ink-500">{tt("Contenu vide.")}</p>
          ) : (
            champs.map((champ) => {
              const sensible = estSensible(champ.key)
              const revele = reveles[champ.key]
              return (
                <div key={champ.key} className="min-w-0">
                  <dt className="label-micro text-ink-500">{champ.key}</dt>
                  <dd className="mt-0.5 flex items-center gap-1.5">
                    <span
                      className={`min-w-0 flex-1 truncate text-[13px] ${
                        sensible && !revele
                          ? 'font-mono tracking-widest text-ink-400'
                          : 'font-medium text-ink-900'
                      }`}
                    >
                      {sensible && !revele ? '••••••••••' : champ.value || '—'}
                    </span>
                    {sensible && (
                      <button
                        type="button"
                        onClick={() =>
                          setReveles((current) => ({
                            ...current,
                            [champ.key]: !current[champ.key],
                          }))
                        }
                        aria-label={revele ? tt("Masquer la valeur") : tt("Révéler la valeur")}
                        className="shrink-0 rounded-md p-1.5 text-ink-400 transition-colors duration-150 ease-out hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400"
                      >
                        {revele ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => copier(champ.value, champ.key)}
                      aria-label={tt("Copier {{key}}", { key: champ.key })}
                      className="shrink-0 rounded-md p-1.5 text-ink-400 transition-colors duration-150 ease-out hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </dd>
                </div>
              )
            })
          )}
        </dl>
      )}

      <div className="mt-auto flex items-center justify-between gap-3 pt-4 text-[11px] text-ink-500">
        <span>{tt("Créé {{dateLisible}}", { dateLisible: dateLisible(item.created_at) })}</span>
        <span>{tt("Modifié {{dateLisible}}", { dateLisible: dateLisible(item.updated_at) })}</span>
      </div>
    </article>
  )
}
