import React, { useEffect, useMemo, useState } from 'react'
import {
  ClipboardList,
  RefreshCw,
  Laptop,
  UserX,
  CheckCircle2,
  ListChecks,
  Search,
  ShieldCheck,
  ShieldOff,
  Boxes,
  Wand2,
  Plus,
  KeyRound,
  Trash2,
  UserMinus,
  FileCheck2,
  Circle,
  Check,
  Coins,
  Plug,
  ArrowRight,
  RotateCcw,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Field'
import { LoadingBlock, Spinner } from '@/components/ui/Spinner'
import { PageHeader, EmptyState } from '@/components/Helper'
import { EmployeSelect } from './EmployeSelect'
import { OutilLogo } from '@/components/gouvernance/OutilLogo'
import { MaterielCard, ICONES_TYPE } from '@/components/gouvernance/MaterielSection'
import {
  getRegistreAccesEmploye,
  listMaterielEmploye,
  getAccesOrphelins,
  genererChecklistOffboarding,
  completerTacheOffboarding,
  appliquerTemplateAEmploye,
  creerTemplateRole,
  attribuerMateriel,
  listOutils,
  listerConnecteurs,
  type RegistreAccesEmployeItem,
  type AccesOrphelinItem,
  type OutilAccesResolu,
  type ConnecteurInstalle,
} from '@/lib/api/gouvernance_and_bank'
import {
  CATALOGUE_MATERIEL,
  CATEGORIES_OUTILS,
  CLES_TEMPLATE,
  NIVEAUX_ACCES,
  PREUVES_OFFBOARDING,
  ROLES_PREREGLES,
  TYPES_MATERIEL,
  formatFcfa,
  libelleCategorie,
  libelleNiveau,
  logoMarqueSrc,
  nomOctroiParDefaut,
  tonStatutAcces,
  type RolePreregle,
  type TypeMateriel,
} from './catalogue_outils'

/* Backend seul — aucun endpoint ni champ inventé :
   - GET  /api/gouvernance/employes/{id}/acces                      → registre
   - GET  /api/gouvernance/employes/{id}/materiel                   → inventaire
   - GET  /api/gouvernance/outils                                   → catalogue + logos + coût licence
   - GET  /api/gouvernance/connecteurs                              → outils synchronisés
   - POST /api/gouvernance/templates-role                           → modèle (renvoie son id)
   - POST /api/gouvernance/employes/{id}/appliquer-template/{tid}   → CRÉE les accès
   - POST /api/gouvernance/materiel                                 → attribue un équipement
   - POST /api/gouvernance/employes/{id}/offboarding                → checklist
   - POST /api/gouvernance/offboarding/{tache_id}/complete?preuve=  → complétion
   - GET  /api/gouvernance/acces-orphelins                          → registre RH

   ⚠️ L'API n'expose PAS d'octroi unitaire : la sélection du composeur est
   envoyée comme un modèle ad-hoc (POST /templates-role) immédiatement
   appliqué à l'employé. C'est le seul chemin d'écriture disponible. */

function libelleTache(t: Record<string, any>): string {
  return String(
    t.libelle ?? t.titre ?? t.description ?? t.action ?? t.nom ?? t.id ?? '—',
  )
}

function IconeTache({ libelle }: { libelle: string }) {
  const l = libelle.toLowerCase()
  const Icone = /mat[ée]riel|laptop|ordinateur|badge|restitu/.test(l)
    ? Laptop
    : /supprim|effac|purge|donn[ée]es/.test(l)
      ? Trash2
      : /compte|identit[ée]|utilisateur|d[ée]sactiv/.test(l)
        ? UserMinus
        : /acc[èe]s|licence|droit|r[ée]voq|mot de passe|cl[ée]/.test(l)
          ? KeyRound
          : FileCheck2
  return <Icone className="h-4 w-4" />
}

function dateLisible(valeur: unknown): string {
  if (!valeur) return '—'
  const d = new Date(String(valeur))
  if (Number.isNaN(d.getTime())) return String(valeur)
  return d.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function classeTon(ton: 'success' | 'danger' | 'neutre'): string {
  return ton === 'success' ? 'tag-success' : ton === 'danger' ? 'tag-danger' : 'tag'
}

function tacheTerminee(statut: string): boolean {
  return /complet|termin|fait|done|resolu|résolu/i.test(statut)
}

function aujourdHui(): string {
  return new Date().toISOString().slice(0, 10)
}

export function AccesSection() {
  /* ── Données employé ─────────────────────────────────────────── */
  const [employeId, setEmployeId] = useState('')
  const [acces, setAcces] = useState<RegistreAccesEmployeItem[]>([])
  const [materiel, setMateriel] = useState<Record<string, any>[]>([])
  const [taches, setTaches] = useState<Record<string, any>[]>([])

  /* ── Données globales ────────────────────────────────────────── */
  const [orphelins, setOrphelins] = useState<AccesOrphelinItem[]>([])
  const [outils, setOutils] = useState<OutilAccesResolu[]>([])
  const [connecteurs, setConnecteurs] = useState<ConnecteurInstalle[]>([])

  const [loadingEmploye, setLoadingEmploye] = useState(false)
  const [loadingOrphelins, setLoadingOrphelins] = useState(true)
  const [busyTache, setBusyTache] = useState('')
  const [octroiEnCours, setOctroiEnCours] = useState(false)
  const [preuve, setPreuve] = useState<Record<string, string>>({})

  /* ── Filtres du registre ─────────────────────────────────────── */
  const [statutFiltre, setStatutFiltre] = useState('')
  const [recherche, setRecherche] = useState('')

  /* ── Composeur d'octroi ──────────────────────────────────────── */
  const [composeurOuvert, setComposeurOuvert] = useState(false)
  const [nomOctroi, setNomOctroi] = useState('')
  const [selection, setSelection] = useState<Record<string, string>>({})
  const [materielChoisi, setMaterielChoisi] = useState<string[]>([])
  const [categorieFiltre, setCategorieFiltre] = useState('')
  const [rechercheOutil, setRechercheOutil] = useState('')
  const [typeMaterielActif, setTypeMaterielActif] = useState<TypeMateriel>('laptop')

  /* ── Chargements ─────────────────────────────────────────────── */

  const loadOrphelins = async () => {
    setLoadingOrphelins(true)
    try {
      const data = await getAccesOrphelins()
      setOrphelins(Array.isArray(data) ? data : [])
    } catch (e: any) {
      toast.error(e?.message || 'Erreur de chargement des accès orphelins')
    } finally {
      setLoadingOrphelins(false)
    }
  }

  const loadCatalogue = async () => {
    try {
      const [o, c] = await Promise.all([listOutils(), listerConnecteurs()])
      setOutils(Array.isArray(o) ? o : [])
      setConnecteurs(c?.connecteurs ?? [])
    } catch (e: any) {
      toast.error(e?.message || 'Erreur de chargement du catalogue d\u2019outils')
    }
  }

  const loadEmploye = async (id: string) => {
    if (!id) {
      setAcces([])
      setMateriel([])
      setTaches([])
      return
    }
    setLoadingEmploye(true)
    try {
      const [a, m] = await Promise.all([
        getRegistreAccesEmploye(id),
        listMaterielEmploye(id),
      ])
      setAcces(Array.isArray(a) ? a : [])
      setMateriel(Array.isArray(m) ? m : [])
    } catch (e: any) {
      toast.error(e?.message || 'Erreur de chargement du registre')
    } finally {
      setLoadingEmploye(false)
    }
  }

  useEffect(() => {
    loadOrphelins()
    loadCatalogue()
  }, [])

  useEffect(() => {
    loadEmploye(employeId)
    setStatutFiltre('')
    setRecherche('')
    setTaches([])
    reinitialiserComposeur()
  }, [employeId])

  /* ── Dérivés ─────────────────────────────────────────────────── */

  const outilParNom = useMemo(() => {
    const map = new Map<string, OutilAccesResolu>()
    for (const o of outils) map.set(o.nom.trim().toLowerCase(), o)
    return map
  }, [outils])

  const connecteurParOutil = useMemo(() => {
    const map = new Map<string, ConnecteurInstalle>()
    for (const c of connecteurs) map.set(c.nom_affichage.trim().toLowerCase(), c)
    return map
  }, [connecteurs])

  /** Outils déjà détenus (accès non révoqué) — évite un doublon d'octroi. */
  const dejaDetenus = useMemo(() => {
    const map = new Map<string, RegistreAccesEmployeItem>()
    for (const a of acces) {
      if (!a.date_revocation) map.set(a.outil_nom.trim().toLowerCase(), a)
    }
    return map
  }, [acces])

  /** Modèles de matériel déjà attribués — même logique côté inventaire. */
  const materielDetenu = useMemo(
    () =>
      new Set(
        materiel
          .filter((m) => String(m.statut ?? '') !== 'restitue')
          .map((m) => String(m.modele ?? '').trim().toLowerCase()),
      ),
    [materiel],
  )

  const statuts = useMemo(
    () => Array.from(new Set(acces.map((a) => a.statut))).filter(Boolean),
    [acces],
  )

  const accesAffiches = useMemo(() => {
    const q = recherche.trim().toLowerCase()
    return acces.filter((a) => {
      if (statutFiltre && a.statut !== statutFiltre) return false
      if (!q) return true
      return (
        a.outil_nom.toLowerCase().includes(q) ||
        a.outil_categorie.toLowerCase().includes(q) ||
        a.niveau_acces.toLowerCase().includes(q)
      )
    })
  }, [acces, statutFiltre, recherche])

  const compteurs = useMemo(
    () => ({
      acces: acces.length,
      actifs: acces.filter((a) => !a.date_revocation).length,
      revoques: acces.filter((a) => Boolean(a.date_revocation)).length,
      materiel: materiel.length,
      coutMensuel: acces
        .filter((a) => !a.date_revocation)
        .reduce(
          (total, a) =>
            total +
            (outilParNom.get(a.outil_nom.trim().toLowerCase())
              ?.cout_licence_mensuel_fcfa ?? 0),
          0,
        ),
    }),
    [acces, materiel, outilParNom],
  )

  const outilsAffiches = useMemo(() => {
    const q = rechercheOutil.trim().toLowerCase()
    return outils.filter((o) => {
      if (categorieFiltre && o.categorie !== categorieFiltre) return false
      if (!q) return true
      return (
        o.nom.toLowerCase().includes(q) ||
        libelleCategorie(o.categorie).toLowerCase().includes(q)
      )
    })
  }, [outils, categorieFiltre, rechercheOutil])

  const categoriesPresentes = useMemo(
    () => Array.from(new Set(outils.map((o) => o.categorie))).filter(Boolean),
    [outils],
  )

  const materielDuType = useMemo(
    () => CATALOGUE_MATERIEL.filter((m) => m.type_materiel === typeMaterielActif),
    [typeMaterielActif],
  )

  const coutSelection = useMemo(
    () =>
      Object.keys(selection).reduce((total, id) => {
        const o = outils.find((x) => x.id === id)
        return total + (o?.cout_licence_mensuel_fcfa ?? 0)
      }, 0),
    [selection, outils],
  )

  const nbSelection = Object.keys(selection).length
  const rienASoumettre = nbSelection === 0 && materielChoisi.length === 0

  const tachesRestantes = useMemo(
    () => taches.filter((t) => !tacheTerminee(String(t.statut ?? ''))).length,
    [taches],
  )

  /* ── Actions du composeur ────────────────────────────────────── */

  function reinitialiserComposeur() {
    setSelection({})
    setMaterielChoisi([])
    setNomOctroi('')
    setCategorieFiltre('')
    setRechercheOutil('')
  }

  const basculerOutil = (outilId: string) =>
    setSelection((current) => {
      const copie = { ...current }
      if (copie[outilId]) delete copie[outilId]
      else copie[outilId] = 'standard'
      return copie
    })

  const basculerMateriel = (modele: string) =>
    setMaterielChoisi((current) =>
      current.includes(modele)
        ? current.filter((m) => m !== modele)
        : [...current, modele],
    )

  /** Un rôle préréglé ne fait que PRÉ-REMPLIR la sélection — rien n'est envoyé. */
  const prechargerRole = (role: RolePreregle) => {
    const nouvelle: Record<string, string> = {}
    const introuvables: string[] = []
    for (const cible of role.outils) {
      const outil = outilParNom.get(cible.nom.toLowerCase())
      if (outil) nouvelle[outil.id] = cible.niveau
      else introuvables.push(cible.nom)
    }
    setSelection(nouvelle)
    setMaterielChoisi([...role.materiel])
    setNomOctroi(role.nom)
    setComposeurOuvert(true)
    if (introuvables.length) {
      toast(
        `Non présents dans votre catalogue : ${introuvables.join(', ')}. Ajoutez-les depuis « Outils ».`,
      )
    }
  }

  /**
   * Octroi : la sélection devient un modèle (POST /templates-role) appliqué
   * dans la foulée, puis chaque équipement part en POST /materiel.
   */
  const octroyer = async () => {
    if (!employeId) {
      toast.error('Sélectionnez un employé')
      return
    }
    if (rienASoumettre) {
      toast.error('Sélectionnez au moins un outil ou un équipement')
      return
    }

    setOctroiEnCours(true)
    try {
      if (nbSelection > 0) {
        const listeAcces = Object.entries(selection).map(
          ([outil_id, niveau_acces]) => ({ outil_id, niveau_acces }),
        )

        const template = await creerTemplateRole({
          [CLES_TEMPLATE.nom]: nomOctroi.trim() || nomOctroiParDefaut(),
          [CLES_TEMPLATE.description]: `Octroi depuis le registre des accès`,
          [CLES_TEMPLATE.acces]: listeAcces,
          [CLES_TEMPLATE.materiel]: materielChoisi.map((modele) => {
            const ref = CATALOGUE_MATERIEL.find((m) => m.modele === modele)
            return { type_materiel: ref?.type_materiel ?? 'autre', modele }
          }),
        })

        const templateId = String(template?.id ?? '')
        if (!templateId) {
          toast.error("Aucun modèle")
          return
        }

        const res = await appliquerTemplateAEmploye(employeId, templateId)
        const nb = res?.acces_crees?.length ?? 0
        toast.success(`${nb} accès créé${nb > 1 ? 's' : ''}`)
      }

      if (materielChoisi.length) {
        const date_attribution = aujourdHui()
        const resultats = await Promise.allSettled(
          materielChoisi.map((modele) => {
            const ref = CATALOGUE_MATERIEL.find((m) => m.modele === modele)
            return attribuerMateriel({
              employe_id: employeId,
              type_materiel: ref?.type_materiel ?? 'autre',
              modele,
              statut: 'attribue',
              date_attribution,
              ...(ref?.garantie_mois
                ? {
                    date_fin_garantie: (() => {
                      const d = new Date(date_attribution)
                      d.setMonth(d.getMonth() + ref.garantie_mois)
                      return d.toISOString().slice(0, 10)
                    })(),
                  }
                : {}),
            })
          }),
        )
        const ok = resultats.filter((r) => r.status === 'fulfilled').length
        const ko = resultats.length - ok
        if (ok) toast.success(`${ok} équipement${ok > 1 ? 's' : ''} attribué${ok > 1 ? 's' : ''}`)
        if (ko) toast.error(`${ko} attribution${ko > 1 ? 's' : ''} en échec`)
      }

      reinitialiserComposeur()
      setComposeurOuvert(false)
      await loadEmploye(employeId)
    } catch (e: any) {
      toast.error(e?.message || "Erreur lors de l'octroi")
    } finally {
      setOctroiEnCours(false)
    }
  }

  /* ── Offboarding ─────────────────────────────────────────────── */

  const genererChecklist = async () => {
    if (!employeId) return
    setLoadingEmploye(true)
    try {
      const data = await genererChecklistOffboarding(employeId)
      setTaches(Array.isArray(data) ? data : [])
      toast.success('Checklist générée')
    } catch (e: any) {
      toast.error(e?.message || 'Erreur de génération de la checklist')
    } finally {
      setLoadingEmploye(false)
    }
  }

  const completer = async (tacheId: string) => {
    setBusyTache(tacheId)
    try {
      const res = await completerTacheOffboarding(tacheId, preuve[tacheId])
      setTaches((prev) =>
        prev.map((t) =>
          String(t.id) === tacheId ? { ...t, statut: res.statut } : t,
        ),
      )
      toast.success('Tâche complétée')
      await loadEmploye(employeId)
    } catch (e: any) {
      toast.error(e?.message || 'Erreur de complétion de la tâche')
    } finally {
      setBusyTache('')
    }
  }

  /* ── Rendu ───────────────────────────────────────────────────── */

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Gouvernance IT · Registre"
        title="Registre des accès"
        highlight=""
        subtitle="Ce qu'un employé détient — outils, licences, matériel — et l'octroi de nouveaux accès depuis le catalogue."
        glow="rgba(245,197,24,0.4)"
        icon={ClipboardList}
        actions={
          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="outline"
              size="md"
              onClick={() => {
                loadOrphelins()
                loadCatalogue()
                loadEmploye(employeId)
              }}
              disabled={loadingEmploye || loadingOrphelins}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  loadingEmploye || loadingOrphelins ? 'animate-spin' : ''
                }`}
              />
              Rafraîchir
            </Button>
            <Button
              variant="accent"
              size="md"
              onClick={() => setComposeurOuvert((v) => !v)}
              disabled={!employeId}
            >
              {composeurOuvert ? (
                <X className="h-3.5 w-3.5" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              {composeurOuvert ? 'Fermer' : 'Ajouter des accès'}
            </Button>
          </div>
        }
      />

      {/* ── Employé + compteurs ──────────────────────────────────── */}
      <section className="panel animate-slide-up p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <Field label="Employé">
            <EmployeSelect value={employeId} onChange={setEmployeId} />
          </Field>
          <Button
            variant="outline"
            size="md"
            onClick={genererChecklist}
            disabled={!employeId || loadingEmploye}
          >
            <ListChecks className="h-3.5 w-3.5" />
            Générer la checklist d'offboarding
          </Button>
        </div>

        {employeId && !loadingEmploye && (
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-ink-150 pt-4 sm:grid-cols-5">
            <Compteur libelle="Accès actifs" valeur={String(compteurs.actifs)} fort />
            <Compteur libelle="Révoqués" valeur={String(compteurs.revoques)} alerte={compteurs.revoques > 0} />
            <Compteur libelle="Total registre" valeur={String(compteurs.acces)} />
            <Compteur libelle="Équipements" valeur={String(compteurs.materiel)} />
            <Compteur
              libelle="Licences / mois"
              valeur={compteurs.coutMensuel ? formatFcfa(compteurs.coutMensuel) : '—'}
            />
          </div>
        )}
      </section>

      {/* ── Composeur d'octroi ───────────────────────────────────── */}
      {composeurOuvert && employeId && (
        <section className="panel animate-slide-up p-6 lg:p-7">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent-400 text-ink-900 shadow-raise">
              <KeyRound className="h-4 w-4" strokeWidth={2.4} />
            </div>
            <div className="section-rule mb-0 flex-1 pb-3">
              <div className="label-micro mb-1">Octroi</div>
              <h2 className="section-title text-2xl">Ajouter des accès</h2>
            </div>
          </div>

          <p className="-mt-2 mb-5 text-sm text-ink-600">
            Sélectionnez les outils et leur niveau d'accès, puis le matériel à
            remettre. Tout est envoyé en une fois et apparaît aussitôt dans le
            registre ci-dessous.
          </p>

          {/* Pré-remplissage par rôle */}
          <div className="mb-6">
            <div className="mb-2 flex items-center gap-2">
              <Wand2 className="h-4 w-4 text-ink-700" />
              <span className="label-micro">
                Pré-remplir depuis un rôle type ({ROLES_PREREGLES.length})
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {ROLES_PREREGLES.map((role) => (
                <button
                  key={role.nom}
                  type="button"
                  onClick={() => prechargerRole(role)}
                  title={role.description}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-ink-200 bg-white px-3.5 text-[12px] font-semibold text-ink-700 transition-colors duration-150 ease-out hover:border-accent-400 hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400"
                >
                  {role.nom}
                  <ArrowRight className="h-3 w-3 text-ink-400" />
                </button>
              ))}
            </div>
          </div>

          {/* Outils */}
          <div className="border-t border-ink-150 pt-5">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Boxes className="h-4 w-4 text-ink-700" />
              <span className="label-micro">
                Outils & licences ({nbSelection} sélectionné
                {nbSelection > 1 ? 's' : ''})
              </span>
              <div className="relative ml-auto">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
                <Input
                  value={rechercheOutil}
                  onChange={(event) => setRechercheOutil(event.target.value)}
                  placeholder="Rechercher un outil…"
                  className="w-full pl-8 sm:w-56"
                />
              </div>
            </div>

            {categoriesPresentes.length > 1 && (
              <div
                role="tablist"
                aria-label="Catégorie d'outil"
                className="mb-3 flex flex-wrap items-center gap-1.5"
              >
                <Pille
                  actif={categorieFiltre === ''}
                  onClick={() => setCategorieFiltre('')}
                  libelle="Toutes"
                  compte={outils.length}
                />
                {CATEGORIES_OUTILS.filter((c) =>
                  categoriesPresentes.includes(c.valeur),
                ).map((c) => (
                  <Pille
                    key={c.valeur}
                    actif={categorieFiltre === c.valeur}
                    onClick={() => setCategorieFiltre(c.valeur)}
                    libelle={c.libelle}
                    compte={outils.filter((o) => o.categorie === c.valeur).length}
                  />
                ))}
              </div>
            )}

            {outils.length === 0 ? (
              <EmptyState
                icon={Boxes}
                title="Catalogue d'outils vide"
                text="Ajoutez vos outils depuis la page « Outils » pour pouvoir octroyer des accès."
              />
            ) : outilsAffiches.length === 0 ? (
              <EmptyState
                icon={Search}
                title="Aucun résultat"
                text="Aucun outil ne correspond à cette recherche."
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {outilsAffiches.map((outil) => {
                  const cle = outil.nom.trim().toLowerCase()
                  const selectionne = Boolean(selection[outil.id])
                  const detenu = dejaDetenus.get(cle)
                  const connecteur = connecteurParOutil.get(cle)
                  return (
                    <div
                      key={outil.id}
                      className={`rounded-2xl border bg-paper p-4 shadow-flat transition-[border-color,box-shadow] duration-200 ease-out ${
                        selectionne
                          ? 'border-accent-400 shadow-raise'
                          : 'border-ink-200/70'
                      }`}
                    >
                      <button
                        type="button"
                        aria-pressed={selectionne}
                        onClick={() => basculerOutil(outil.id)}
                        className="flex w-full items-start gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400"
                      >
                        <OutilLogo outil={outil} size={40} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-bold text-ink-900">
                            {outil.nom}
                          </span>
                          <span className="mt-0.5 block text-[11px] text-ink-500">
                            {libelleCategorie(outil.categorie)}
                            {outil.cout_licence_mensuel_fcfa != null
                              ? ` · ${formatFcfa(outil.cout_licence_mensuel_fcfa)}/mois`
                              : ''}
                          </span>
                        </span>
                        <span
                          aria-hidden="true"
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors duration-150 ease-out ${
                            selectionne
                              ? 'border-ink-900 bg-ink-900 text-white'
                              : 'border-ink-300 bg-white'
                          }`}
                        >
                          {selectionne && <Check className="h-3 w-3" strokeWidth={3} />}
                        </span>
                      </button>

                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {detenu && (
                          <span className="tag-success inline-flex items-center gap-1">
                            <ShieldCheck className="h-3 w-3" />
                            Déjà {libelleNiveau(detenu.niveau_acces).toLowerCase()}
                          </span>
                        )}
                        {connecteur && (
                          <span className="tag inline-flex items-center gap-1">
                            <img
                              src={`https://cdn.simpleicons.org/${connecteur.logo_slug}`}
                              alt=""
                              aria-hidden="true"
                              className="h-3 w-3 object-contain"
                            />
                            Synchronisé
                          </span>
                        )}
                        {outil.a_api && !connecteur && (
                          <span className="tag inline-flex items-center gap-1">
                            <Plug className="h-3 w-3" />
                            Connectable
                          </span>
                        )}
                      </div>

                      {selectionne && (
                        <div className="mt-3 border-t border-ink-150 pt-3">
                          <label className="label-micro" htmlFor={`niveau-${outil.id}`}>
                            Niveau d'accès
                          </label>
                          <Select
                            id={`niveau-${outil.id}`}
                            className="mt-1.5"
                            value={selection[outil.id]}
                            onChange={(event) =>
                              setSelection((current) => ({
                                ...current,
                                [outil.id]: event.target.value,
                              }))
                            }
                          >
                            {NIVEAUX_ACCES.map((n) => (
                              <option key={n.valeur} value={n.valeur}>
                                {n.libelle}
                              </option>
                            ))}
                          </Select>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Matériel */}
          <div className="mt-7 border-t border-ink-150 pt-5">
            <div className="mb-3 flex items-center gap-2">
              <Laptop className="h-4 w-4 text-ink-700" />
              <span className="label-micro">
                Matériel à remettre ({materielChoisi.length})
              </span>
            </div>

            <div
              role="tablist"
              aria-label="Type de matériel"
              className="flex flex-wrap items-center gap-1.5"
            >
              {TYPES_MATERIEL.map((t) => {
                const Icone = ICONES_TYPE[t.valeur]
                const actif = typeMaterielActif === t.valeur
                return (
                  <button
                    key={t.valeur}
                    type="button"
                    role="tab"
                    aria-selected={actif}
                    onClick={() => setTypeMaterielActif(t.valeur)}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12px] font-semibold transition-colors duration-150 ease-out ${
                      actif
                        ? 'bg-ink-900 text-white'
                        : 'border border-ink-200 bg-white text-ink-700 hover:text-ink-900'
                    }`}
                  >
                    <Icone className="h-3.5 w-3.5" />
                    {t.libelle}
                  </button>
                )
              })}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {materielDuType.map((m) => {
                const choisi = materielChoisi.includes(m.modele)
                const deja = materielDetenu.has(m.modele.trim().toLowerCase())
                const Icone = ICONES_TYPE[m.type_materiel]
                return (
                  <button
                    key={m.modele}
                    type="button"
                    aria-pressed={choisi}
                    onClick={() => basculerMateriel(m.modele)}
                    className={`flex items-start gap-3 rounded-xl border bg-paper p-3 text-left shadow-flat transition-[transform,box-shadow,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-0.5 hover:shadow-raise focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400 ${
                      choisi ? 'border-accent-400 shadow-raise' : 'border-ink-200/70'
                    }`}
                  >
                    {m.marque_slug ? (
                      <img
                        src={logoMarqueSrc(m.marque_slug, m.couleur)}
                        alt=""
                        aria-hidden="true"
                        className="h-8 w-8 shrink-0 rounded-lg bg-ink-50 object-contain p-1.5"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink-100 text-ink-700"
                      >
                        <Icone className="h-4 w-4" />
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-semibold leading-snug text-ink-900">
                        {m.modele}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-ink-500">
                        {deja
                          ? 'Déjà attribué'
                          : choisi
                            ? 'Sera attribué'
                            : m.garantie_mois
                              ? `Garantie ${m.garantie_mois} mois`
                              : 'Sans garantie'}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Récapitulatif */}
          <div className="mt-7 border-t border-ink-150 pt-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
              <Field
                label="Intitulé de l'octroi"
                hint="Sert de nom au modèle créé"
              >
                <Input
                  value={nomOctroi}
                  onChange={(event) => setNomOctroi(event.target.value)}
                  placeholder={nomOctroiParDefaut()}
                />
              </Field>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={reinitialiserComposeur}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-500 hover:text-ink-900"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Réinitialiser
                </button>
                <Button
                  variant="accent"
                  size="md"
                  loading={octroiEnCours}
                  disabled={rienASoumettre || octroiEnCours}
                  onClick={octroyer}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Octroyer
                </Button>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="tag">
                {nbSelection} accès
              </span>
              <span className="tag">
                {materielChoisi.length} équipement
                {materielChoisi.length > 1 ? 's' : ''}
              </span>
              {coutSelection > 0 && (
                <span className="tag inline-flex items-center gap-1">
                  <Coins className="h-3 w-3" />
                  +{formatFcfa(coutSelection)}/mois
                </span>
              )}
            </div>
          </div>
        </section>
      )}

      {!employeId ? (
        <EmptyState
          icon={ClipboardList}
          title="Aucun employé sélectionné"
          text="Choisissez un employé pour consulter ses accès, son matériel, et lui en octroyer de nouveaux."
        />
      ) : loadingEmploye ? (
        <LoadingBlock label="Chargement du registre…" />
      ) : (
        <>
          {/* ── Accès ────────────────────────────────────────────── */}
          <section className="animate-slide-up">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Boxes className="h-4 w-4 text-ink-700" />
              <span className="label-micro">
                Accès ({accesAffiches.length}
                {accesAffiches.length !== acces.length ? ` / ${acces.length}` : ''})
              </span>
              <div className="relative ml-auto">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
                <Input
                  value={recherche}
                  onChange={(event) => setRecherche(event.target.value)}
                  placeholder="Filtrer le registre…"
                  className="w-full pl-8 sm:w-56"
                />
              </div>
            </div>

            {statuts.length > 0 && (
              <div
                role="tablist"
                aria-label="Statut de l'accès"
                className="mb-3 flex flex-wrap items-center gap-1.5"
              >
                <Pille
                  actif={statutFiltre === ''}
                  onClick={() => setStatutFiltre('')}
                  libelle="Tous"
                  compte={acces.length}
                />
                {statuts.map((s) => (
                  <Pille
                    key={s}
                    actif={statutFiltre === s}
                    onClick={() => setStatutFiltre(s)}
                    libelle={s}
                    compte={acces.filter((a) => a.statut === s).length}
                  />
                ))}
              </div>
            )}

            {acces.length === 0 ? (
              <EmptyState
                icon={Boxes}
                title="Aucun accès"
                text="Aucun accès pour cet employé. Utilisez « Ajouter des accès » pour lui en octroyer."
              />
            ) : accesAffiches.length === 0 ? (
              <EmptyState
                icon={Search}
                title="Aucun résultat"
                text="Aucun accès ne correspond à ce filtre."
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {accesAffiches.map((a) => (
                  <AccesCard
                    key={a.acces_id}
                    acces={a}
                    outil={outilParNom.get(a.outil_nom.trim().toLowerCase())}
                  />
                ))}
              </div>
            )}
          </section>

          {/* ── Matériel ─────────────────────────────────────────── */}
          <section className="animate-slide-up">
            <div className="mb-3 flex items-center gap-2">
              <Laptop className="h-4 w-4 text-ink-700" />
              <span className="label-micro">Matériel ({materiel.length})</span>
            </div>
            {materiel.length === 0 ? (
              <EmptyState
                icon={Laptop}
                title="Aucun équipement"
                text="Aucun matériel attribué renvoyé pour cet employé."
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {materiel.map((item, i) => (
                  <MaterielCard key={String(item.id ?? i)} item={item} />
                ))}
              </div>
            )}
          </section>

          {/* ── Offboarding ──────────────────────────────────────── */}
          {taches.length > 0 && (
            <section className="animate-slide-up">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <ListChecks className="h-4 w-4 text-ink-700" />
                <span className="label-micro">
                  Checklist d'offboarding ({taches.length})
                </span>
                <span
                  className={tachesRestantes === 0 ? 'tag-success ml-auto' : 'tag ml-auto'}
                >
                  {tachesRestantes === 0
                    ? 'Tout est traité'
                    : `${tachesRestantes} restante${tachesRestantes > 1 ? 's' : ''}`}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                {taches.map((t, i) => {
                  const id = String(t.id ?? '')
                  const statut = String(t.statut ?? '')
                  const terminee = tacheTerminee(statut)
                  const libelle = libelleTache(t)
                  return (
                    <article key={id || i} className="panel flex flex-col p-4">
                      <div className="flex items-start gap-3">
                        <span
                          aria-hidden="true"
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                            terminee ? 'bg-ink-900 text-white' : 'bg-ink-100 text-ink-700'
                          }`}
                        >
                          {terminee ? (
                            <CheckCircle2 className="h-4 w-4" />
                          ) : (
                            <IconeTache libelle={libelle} />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <h3
                            className={`text-sm font-semibold ${
                              terminee ? 'text-ink-500 line-through' : 'text-ink-900'
                            }`}
                          >
                            {libelle}
                          </h3>
                          {statut && (
                            <span
                              className={`mt-1 inline-block ${
                                terminee ? 'tag-success' : 'tag'
                              }`}
                            >
                              {statut}
                            </span>
                          )}
                        </div>
                      </div>

                      {id && !terminee && (
                        <div className="mt-4 border-t border-ink-150 pt-3">
                          <span className="label-micro">Preuve (facultatif)</span>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            {PREUVES_OFFBOARDING.map((p) => (
                              <button
                                key={p}
                                type="button"
                                aria-pressed={preuve[id] === p}
                                onClick={() =>
                                  setPreuve((current) => ({
                                    ...current,
                                    [id]: current[id] === p ? '' : p,
                                  }))
                                }
                                className={`inline-flex h-7 items-center rounded-full px-2.5 text-[11px] font-semibold transition-colors duration-150 ease-out ${
                                  preuve[id] === p
                                    ? 'bg-ink-900 text-white'
                                    : 'border border-ink-200 bg-white text-ink-600 hover:text-ink-900'
                                }`}
                              >
                                {p}
                              </button>
                            ))}
                          </div>
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <Input
                              value={preuve[id] || ''}
                              onChange={(event) =>
                                setPreuve((current) => ({
                                  ...current,
                                  [id]: event.target.value,
                                }))
                              }
                              placeholder="Ou saisissez une preuve"
                              className="min-w-0 flex-1"
                            />
                            <Button
                              variant="accent"
                              size="md"
                              onClick={() => completer(id)}
                              disabled={busyTache === id}
                            >
                              {busyTache === id ? (
                                <Spinner />
                              ) : (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              )}
                              Compléter
                            </Button>
                          </div>
                        </div>
                      )}
                    </article>
                  )
                })}
              </div>
            </section>
          )}
        </>
      )}

      {/* ── Accès orphelins (registre RH, global) ────────────────── */}
      <section className="animate-slide-up">
        <div className="mb-3 flex items-center gap-2">
          <UserX className="h-4 w-4 text-ink-700" />
          <span className="label-micro">
            Accès orphelins · registre RH ({orphelins.length})
          </span>
        </div>

        {loadingOrphelins ? (
          <div className="panel flex items-center justify-center py-10">
            <Spinner />
          </div>
        ) : orphelins.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title="Aucun accès orphelin"
            text="Aucun accès actif rattaché à un employé parti."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {orphelins.map((o) => {
              const outil = outilParNom.get(o.outil_nom.trim().toLowerCase())
              return (
                <article
                  key={o.acces_id}
                  className="panel flex flex-col p-4 transition-[transform,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-0.5 hover:shadow-raise"
                >
                  <div className="flex items-start gap-3">
                    {outil ? (
                      <OutilLogo outil={outil} size={40} />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-ink-100 text-ink-700"
                      >
                        <ShieldOff className="h-4 w-4" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-bold text-ink-900">
                        {o.employe_nom}
                      </h3>
                      <p className="mt-0.5 truncate text-[12px] text-ink-600">
                        {o.outil_nom}
                      </p>
                    </div>
                    <span className="tag-danger shrink-0">Orphelin</span>
                  </div>

                  <dl className="mt-4 text-[12px]">
                    <div className="flex items-baseline justify-between gap-3">
                      <dt className="text-ink-500">Octroyé le</dt>
                      <dd className="font-semibold text-ink-800">
                        {dateLisible(o.date_octroi)}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-auto pt-4">
                    <Button
                      variant="outline"
                      size="md"
                      className="w-full"
                      onClick={() => {
                        setEmployeId(o.employe_id)
                        setComposeurOuvert(false)
                        if (typeof window !== 'undefined')
                          window.scrollTo({ top: 0, behavior: 'smooth' })
                      }}
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                      Ouvrir le registre
                    </Button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

/* ─── Sous-composants ──────────────────────────────────────────────── */

function Compteur({
  libelle,
  valeur,
  fort,
  alerte,
}: {
  libelle: string
  valeur: string
  fort?: boolean
  alerte?: boolean
}) {
  return (
    <div>
      <div className="label-micro text-ink-500">{libelle}</div>
      <div
        className={`mt-1 font-mono font-bold tabular-nums ${
          fort ? 'text-2xl' : 'text-xl'
        } ${alerte ? 'text-red-600' : 'text-ink-900'}`}
      >
        {valeur}
      </div>
    </div>
  )
}

function Pille({
  actif,
  onClick,
  libelle,
  compte,
}: {
  actif: boolean
  onClick: () => void
  libelle: string
  compte: number
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={actif}
      onClick={onClick}
      className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12px] font-semibold transition-colors duration-150 ease-out ${
        actif
          ? 'bg-ink-900 text-white'
          : 'border border-ink-200 bg-white text-ink-700 hover:text-ink-900'
      }`}
    >
      {libelle}
      <span className={`font-mono tabular-nums ${actif ? 'text-white/70' : 'text-ink-400'}`}>
        {compte}
      </span>
    </button>
  )
}

function AccesCard({
  acces,
  outil,
}: {
  acces: RegistreAccesEmployeItem
  outil?: OutilAccesResolu
}) {
  const ton = tonStatutAcces(acces.statut)
  const revoque = Boolean(acces.date_revocation)

  return (
    <article className="panel flex flex-col p-4 transition-[transform,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-0.5 hover:shadow-raise">
      <div className="flex items-start gap-3">
        {outil ? (
          <OutilLogo outil={outil} size={40} />
        ) : (
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-ink-100 text-[11px] font-bold text-ink-600"
          >
            {acces.outil_nom.slice(0, 2).toUpperCase()}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-bold text-ink-900">{acces.outil_nom}</h3>
          <p className="mt-0.5 truncate text-[11px] text-ink-500">
            {libelleCategorie(acces.outil_categorie)}
            {outil?.cout_licence_mensuel_fcfa != null
              ? ` · ${formatFcfa(outil.cout_licence_mensuel_fcfa)}/mois`
              : ''}
          </p>
        </div>
        <span className={`${classeTon(ton)} shrink-0`}>{acces.statut}</span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="tag inline-flex items-center gap-1">
          <KeyRound className="h-3 w-3" />
          {libelleNiveau(acces.niveau_acces)}
        </span>
        {revoque ? (
          <span className="tag inline-flex items-center gap-1">
            <ShieldOff className="h-3 w-3" />
            Révoqué
          </span>
        ) : (
          <span className="tag-success inline-flex items-center gap-1">
            <Circle className="h-2 w-2 fill-current" />
            En cours
          </span>
        )}
      </div>

      <dl className="mt-4 space-y-1.5 text-[12px]">
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-ink-500">Octroyé le</dt>
          <dd className="font-semibold text-ink-800">{dateLisible(acces.date_octroi)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-ink-500">Révoqué le</dt>
          <dd className={`font-semibold ${revoque ? 'text-ink-800' : 'text-ink-400'}`}>
            {revoque ? dateLisible(acces.date_revocation) : '—'}
          </dd>
        </div>
      </dl>
    </article>
  )
}