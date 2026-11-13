import React, { useEffect, useMemo, useState } from 'react'
import {
  Layers,
  Plus,
  Save,
  Check,
  UserPlus,
  Laptop,
  Boxes,
  Wand2,
  RefreshCw,
  Coins,
  Plug,
  ChevronRight,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Field'
import { LoadingBlock, Spinner } from '@/components/ui/Spinner'
import { PageHeader, EmptyState } from '@/components/Helper'
import {
  creerTemplateRole,
  appliquerTemplateAEmploye,
  listOutils,
  listerConnecteurs,
  getLicencesInactives,
  attribuerMateriel,
  type OutilAccesResolu,
  type ConnecteurInstalle,
  type LicenceInactiveItem,
} from '@/lib/api/gouvernance_and_bank'
import { EmployeSelect } from '@/components/gouvernance/EmployeSelect'
import { OutilLogo } from '@/components/gouvernance/OutilLogo'
import {
  CATALOGUE_MATERIEL,
  NIVEAUX_ACCES,
  ROLES_PREREGLES,
  TYPES_MATERIEL,
  formatFcfa,
  libelleCategorie,
  libelleNiveau,
  logoMarqueSrc,
  CLES_TEMPLATE,
  type RolePreregle,
  type TypeMateriel,
} from './catalogue_outils'
import { ICONES_TYPE } from '@/components/gouvernance/MaterielSection'
import { tt } from '@/i18n/translate';

/* Backend seul :
   - POST /api/gouvernance/templates-role                                  (création)
   - POST /api/gouvernance/employes/{id}/appliquer-template/{template_id}  (application)
   - POST /api/gouvernance/materiel                                        (attribution)
   - GET  /api/gouvernance/outils | /connecteurs | /licences/inactives     (contexte)

   ⚠️ Le backend n'expose AUCUN GET /templates-role : les modèles listés ici
   sont ceux créés depuis cette page (la réponse de POST contient leur id).

   ⚠️ Le body de POST /templates-role est passé tel quel au modèle
   TemplateRoleAcces. Les noms de clés sont centralisés ci-dessous : si le
   modèle utilise d'autres noms, il n'y a que cet objet à ajuster. */

interface TemplateCree {
  id: string
  nom: string
  description: string
  acces: { outil_id: string; outil_nom: string; niveau_acces: string }[]
  materiel: string[]
}

export function TemplatesRoleSection() {
  const [outils, setOutils] = useState<OutilAccesResolu[]>([])
  const [connecteurs, setConnecteurs] = useState<ConnecteurInstalle[]>([])
  const [licences, setLicences] = useState<LicenceInactiveItem[]>([])
  const [loading, setLoading] = useState(true)

  const [templates, setTemplates] = useState<TemplateCree[]>([])
  const [creation, setCreation] = useState(false)
  const [saving, setSaving] = useState(false)

  const [nom, setNom] = useState('')
  const [description, setDescription] = useState('')
  const [acces, setAcces] = useState<Record<string, string>>({})
  const [materiel, setMateriel] = useState<string[]>([])
  const [typeMaterielActif, setTypeMaterielActif] =
    useState<TypeMateriel>('laptop')

  const [employeId, setEmployeId] = useState('')
  const [templateActif, setTemplateActif] = useState<string>('')
  const [avecMateriel, setAvecMateriel] = useState(true)
  const [applying, setApplying] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const [o, c, l] = await Promise.all([
        listOutils(),
        listerConnecteurs(),
        getLicencesInactives(),
      ])
      setOutils(Array.isArray(o) ? o : [])
      setConnecteurs(c?.connecteurs ?? [])
      setLicences(Array.isArray(l) ? l : [])
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur de chargement du contexte"))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const outilsParId = useMemo(
    () => new Map(outils.map((o) => [o.id, o])),
    [outils],
  )

  /** Économie mensuelle signalée , par nom d'outil. */
  const economieParOutil = useMemo(
    () =>
      new Map(
        licences.map((l) => [
          l.outil_nom.toLowerCase(),
          l.economie_potentielle_mensuelle_fcfa,
        ]),
      ),
    [licences],
  )

  /** Connecteur SaaS branché sur cet outil (rapprochement par nom). */
  const connecteurParOutil = useMemo(() => {
    const map = new Map<string, ConnecteurInstalle>()
    for (const c of connecteurs) {
      map.set(c.nom_affichage.trim().toLowerCase(), c)
    }
    return map
  }, [connecteurs])

  const basculerOutil = (outilId: string) =>
    setAcces((current) => {
      const copie = { ...current }
      if (copie[outilId]) delete copie[outilId]
      else copie[outilId] = 'standard'
      return copie
    })

  const basculerMateriel = (modele: string) =>
    setMateriel((current) =>
      current.includes(modele)
        ? current.filter((m) => m !== modele)
        : [...current, modele],
    )

  const appliquerPreset = (role: RolePreregle) => {
    setNom(role.nom)
    setDescription(role.description)
    const nouveauxAcces: Record<string, string> = {}
    const introuvables: string[] = []
    for (const cible of role.outils) {
      const outil = outils.find(
        (o) => o.nom.trim().toLowerCase() === cible.nom.toLowerCase(),
      )
      if (outil) nouveauxAcces[outil.id] = cible.niveau
      else introuvables.push(cible.nom)
    }
    setAcces(nouveauxAcces)
    setMateriel(role.materiel)
    setCreation(true)
    if (introuvables.length) {
      toast(
        tt("Non présents dans votre catalogue : {{join}}. Ajoutez-les depuis « Outils ».", { join: introuvables.join(', ') }),
      )
    }
  }

  const reinitialiser = () => {
    setNom('')
    setDescription('')
    setAcces({})
    setMateriel([])
  }

  const enregistrer = async () => {
    if (!nom.trim()) {
      toast.error(tt("Donnez un nom au modèle de poste"))
      return
    }
    if (Object.keys(acces).length === 0) {
      toast.error(tt("Sélectionnez au moins un outil"))
      return
    }
    setSaving(true)
    try {
      const listeAcces = Object.entries(acces).map(([outil_id, niveau]) => ({
        outil_id,
        niveau_acces: niveau,
      }))
      const payload: Record<string, any> = {
        [CLES_TEMPLATE.nom]: nom.trim(),
        [CLES_TEMPLATE.description]: description.trim(),
        [CLES_TEMPLATE.acces]: listeAcces,
        [CLES_TEMPLATE.materiel]: materiel.map((modele) => {
          const ref = CATALOGUE_MATERIEL.find((m) => m.modele === modele)
          return { type_materiel: ref?.type_materiel ?? 'autre', modele }
        }),
      }

      const res = await creerTemplateRole(payload)
      const id = String(res?.id ?? '')
      if (!id) {
        toast.error(tt("LAucun identifiant de modèle"))
        return
      }
      const cree: TemplateCree = {
        id,
        nom: nom.trim(),
        description: description.trim(),
        acces: listeAcces.map((a) => ({
          ...a,
          outil_nom: outilsParId.get(a.outil_id)?.nom ?? a.outil_id,
        })),
        materiel: [...materiel],
      }
      setTemplates((current) => [cree, ...current])
      setTemplateActif(id)
      toast.success(tt("Modèle « {{nom}} » enregistré", { nom: cree.nom }))
      reinitialiser()
      setCreation(false)
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur de création du modèle"))
    } finally {
      setSaving(false)
    }
  }

  const appliquer = async () => {
    const template = templates.find((t) => t.id === templateActif)
    if (!employeId || !template) return
    setApplying(true)
    try {
      const res = await appliquerTemplateAEmploye(employeId, template.id)
      const nb = res?.acces_crees?.length ?? 0
      toast.success(
        tt("{{count}} accès créé(s) pour ce modèle de poste", { count: nb }),
      )

      if (avecMateriel && template.materiel.length) {
        const dateAttribution = new Date().toISOString().slice(0, 10)
        const resultats = await Promise.allSettled(
          template.materiel.map((modele) => {
            const ref = CATALOGUE_MATERIEL.find((m) => m.modele === modele)
            return attribuerMateriel({
              employe_id: employeId,
              type_materiel: ref?.type_materiel ?? 'autre',
              modele,
              statut: 'attribue',
              date_attribution: dateAttribution,
            })
          }),
        )
        const ok = resultats.filter((r) => r.status === 'fulfilled').length
        const ko = resultats.length - ok
        if (ok) toast.success(tt("{{count}} équipement(s) attribué(s)", { count: ok }))
        if (ko) toast.error(tt("{{count}} attribution(s) en échec", { count: ko }))
      }
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur lors de l'application du modèle"))
    } finally {
      setApplying(false)
    }
  }

  if (loading) return <LoadingBlock label={tt("Chargement du contexte…")} />

  const materielDuType = CATALOGUE_MATERIEL.filter(
    (m) => m.type_materiel === typeMaterielActif,
  )
  const templateSelectionne = templates.find((t) => t.id === templateActif)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={tt("Gouvernance IT · Modèles de poste")}
        title={tt("Kit d'arrivée par rôle")}
        highlight=""
        subtitle={tt("Un modèle regroupe les outils, les niveaux d'accès et le matériel d'un poste. À l'arrivée d'un employé, tout est attribué en un clic.")}
        glow="rgba(245,197,24,0.4)"
        icon={Layers}
        actions={
          <div className="flex shrink-0 items-center gap-2">
            <Button variant="outline" size="md" onClick={load}>
              <RefreshCw className="h-3.5 w-3.5" />{tt("Rafraîchir")}</Button>
            <Button
              variant="accent"
              size="md"
              onClick={() => setCreation((v) => !v)}
            >
              <Plus className="h-3.5 w-3.5" />{tt("Nouveau modèle")}</Button>
          </div>
        }
      />

      {/* ── Rôles préréglés ─────────────────────────────────────────── */}
      <section className="animate-slide-up">
        <div className="mb-3 flex items-center gap-2">
          <Wand2 className="h-4 w-4 text-ink-700" />
          <span className="label-micro">{tt("Partir d'un rôle type ({{length}})", { length: ROLES_PREREGLES.length })}</span>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {ROLES_PREREGLES.map((role) => (
            <button
              key={role.nom}
              type="button"
              onClick={() => appliquerPreset(role)}
              className="flex h-full flex-col rounded-2xl border border-ink-200/70 bg-paper p-4 text-start shadow-raise transition-[transform,box-shadow,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-0.5 hover:border-accent-400 hover:shadow-raise-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400"
            >
              <span className="flex items-center gap-2">
                <span className="text-sm font-bold text-ink-900">
                  {role.nom}
                </span>
                <ChevronRight className="ms-auto h-4 w-4 text-ink-400" />
              </span>
              <span className="mt-1 block text-xs text-ink-600">
                {role.description}
              </span>

              <span className="mt-3 flex flex-wrap items-center gap-1">
                {role.outils.slice(0, 5).map((o) => {
                  const ref = outils.find(
                    (x) => x.nom.trim().toLowerCase() === o.nom.toLowerCase(),
                  )
                  return ref ? (
                    <OutilLogo key={o.nom} outil={ref} size={22} />
                  ) : (
                    <span
                      key={o.nom}
                      className="flex h-[22px] w-[22px] items-center justify-center rounded bg-ink-100 text-[9px] font-bold text-ink-600"
                    >
                      {o.nom.slice(0, 2).toUpperCase()}
                    </span>
                  )
                })}
              </span>

              <span className="mt-auto flex flex-wrap items-center gap-1.5 pt-3">
                <span className="tag">{tt("{{count}} outil(s)", { count: role.outils.length })}</span>
                <span className="tag">{tt("{{count}} équipement(s)", { count: role.materiel.length })}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* ── Construction du modèle ──────────────────────────────────── */}
      {creation && (
        <section className="panel animate-slide-up p-6 lg:p-7">
          <div className="section-rule mb-5 pb-3">
            <div className="label-micro mb-1">{tt("Modèle de poste")}</div>
            <h2 className="section-title text-2xl">
              {nom || tt("Composer un modèle")}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
            <Field label={tt("Nom du poste")}>
              <Input
                value={nom}
                onChange={(event) => setNom(event.target.value)}
                placeholder={tt("Ex. Développeur back-end")}
              />
            </Field>
            <Field label={tt("À quoi sert ce modèle")} hint={tt("Facultatif")}>
              <Input
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder={tt("Accès et matériel remis à l'arrivée")}
              />
            </Field>
          </div>

          {/* Outils + niveau d'accès */}
          <div className="mt-7">
            <div className="mb-3 flex items-center gap-2">
              <Boxes className="h-4 w-4 text-ink-700" />
              <span className="label-micro">{tt("Outils du poste ({{count}} sélectionné(s))", { count: Object.keys(acces).length })}</span>
            </div>

            {outils.length === 0 ? (
              <EmptyState
                icon={Boxes}
                title={tt("Catalogue d'outils vide")}
                text={tt("Ajoutez d'abord vos outils depuis la page « Outils » pour composer un modèle.")}
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {outils.map((outil) => {
                  const selectionne = Boolean(acces[outil.id])
                  const connecteur = connecteurParOutil.get(
                    outil.nom.trim().toLowerCase(),
                  )
                  const economie = economieParOutil.get(
                    outil.nom.trim().toLowerCase(),
                  )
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
                        className="flex w-full items-start gap-3 text-start focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400"
                      >
                        <OutilLogo outil={outil} size={40} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-bold text-ink-900">
                            {outil.nom}
                          </span>
                          <span className="mt-0.5 block text-[11px] text-ink-500">
                            {libelleCategorie(outil.categorie)}
                            {outil.cout_licence_mensuel_fcfa != null
                              ? tt("· {{formatFcfa}}/mois", { formatFcfa: formatFcfa(outil.cout_licence_mensuel_fcfa) })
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
                          {selectionne && (
                            <Check className="h-3 w-3" strokeWidth={3} />
                          )}
                        </span>
                      </button>

                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {connecteur && (
                          <span className="tag inline-flex items-center gap-1">
                            <img
                              src={`https://cdn.simpleicons.org/${connecteur.logo_slug}`}
                              alt=""
                              aria-hidden="true"
                              className="h-3 w-3 object-contain"
                            />{tt("Synchronisé")}</span>
                        )}
                        {outil.a_api && !connecteur && (
                          <span className="tag inline-flex items-center gap-1">
                            <Plug className="h-3 w-3" />{tt("Connectable")}</span>
                        )}
                        {economie != null && economie > 0 && (
                          <span className="tag-danger inline-flex items-center gap-1">
                            <Coins className="h-3 w-3" />
                            {formatFcfa(economie)} dormants
                          </span>
                        )}
                      </div>

                      {selectionne && (
                        <div className="mt-3 border-t border-ink-150 pt-3">
                          <label
                            className="label-micro"
                            htmlFor={`niveau-${outil.id}`}
                          >{tt("Niveau d'accès")}</label>
                          <Select
                            id={`niveau-${outil.id}`}
                            className="mt-1.5"
                            value={acces[outil.id]}
                            onChange={(event) =>
                              setAcces((current) => ({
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

          {/* Matériel intégré au modèle */}
          <div className="mt-7 border-t border-ink-150 pt-6">
            <div className="mb-3 flex items-center gap-2">
              <Laptop className="h-4 w-4 text-ink-700" />
              <span className="label-micro">{tt("Matériel remis à l'arrivée ({{length}})", { length: materiel.length })}</span>
            </div>

            <div
              role="tablist"
              aria-label={tt("Type de matériel")}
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
                const choisi = materiel.includes(m.modele)
                const Icone = ICONES_TYPE[m.type_materiel]
                return (
                  <button
                    key={m.modele}
                    type="button"
                    aria-pressed={choisi}
                    onClick={() => basculerMateriel(m.modele)}
                    className={`flex items-start gap-3 rounded-xl border bg-paper p-3 text-start shadow-flat transition-[transform,box-shadow,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-0.5 hover:shadow-raise focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400 ${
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
                        {choisi ? tt("Inclus dans le modèle") : tt("Ajouter")}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mt-7 flex items-center justify-between gap-2 border-t border-ink-150 pt-5">
            <span className="text-[11px] text-ink-500">{tt("{{length}} accès · {{count}} équipement(s)", { count: materiel.length, length: Object.keys(acces).length })}</span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="md"
                onClick={() => setCreation(false)}
              >{tt("Annuler")}</Button>
              <Button
                variant="accent"
                size="md"
                loading={saving}
                onClick={enregistrer}
                disabled={!nom.trim() || Object.keys(acces).length === 0}
              >
                <Save className="h-3.5 w-3.5" />{tt("Enregistrer le modèle")}</Button>
            </div>
          </div>
        </section>
      )}

      {/* ── Application à un employé ────────────────────────────────── */}
      <section className="panel animate-slide-up p-6 lg:p-7">
        <div className="section-rule mb-5 pb-3">
          <div className="label-micro mb-1">{tt("Arrivée d'un employé")}</div>
          <h2 className="section-title text-2xl">{tt("Appliquer un modèle")}</h2>
          <p className="mt-1 text-sm text-ink-600">{tt("Les accès sont créés côté outils, et le matériel du modèle est attribué dans l'inventaire.")}</p>
        </div>

        {templates.length === 0 ? (
          <EmptyState
            icon={Layers}
            title={tt("Aucun modèle disponible")}
            text={tt("Créez un modèle ci-dessus pour pouvoir l'appliquer. Les modèles enregistrés lors de sessions précédentes ne sont pas listés .")}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {templates.map((t) => {
                const actif = templateActif === t.id
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={actif}
                    onClick={() => setTemplateActif(t.id)}
                    className={`flex h-full flex-col rounded-2xl border bg-paper p-4 text-start shadow-flat transition-[transform,box-shadow,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-0.5 hover:shadow-raise focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400 ${
                      actif ? 'border-accent-400 shadow-raise' : 'border-ink-200/70'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className="text-sm font-bold text-ink-900">
                        {t.nom}
                      </span>
                      {actif && (
                        <Check
                          className="ms-auto h-4 w-4 text-ink-900"
                          strokeWidth={3}
                        />
                      )}
                    </span>
                    {t.description && (
                      <span className="mt-1 block text-xs text-ink-600">
                        {t.description}
                      </span>
                    )}
                    <span className="mt-3 flex flex-wrap items-center gap-1">
                      {t.acces.slice(0, 6).map((a) => {
                        const outil = outilsParId.get(a.outil_id)
                        return outil ? (
                          <OutilLogo key={a.outil_id} outil={outil} size={22} />
                        ) : null
                      })}
                    </span>
                    <span className="mt-auto flex flex-wrap items-center gap-1.5 pt-3">
                      <span className="tag">{tt("{{length}} accès", { length: t.acces.length })}</span>
                      <span className="tag">{tt("{{count}} équipement(s)", { count: t.materiel.length })}</span>
                    </span>
                  </button>
                )
              })}
            </div>

            {templateSelectionne && (
              <div className="mt-5 rounded-2xl border border-ink-200/70 bg-white p-4">
                <div className="label-micro mb-2">{tt("Contenu de « {{nom}} »", { nom: templateSelectionne.nom })}</div>
                <ul className="space-y-1.5">
                  {templateSelectionne.acces.map((a) => (
                    <li
                      key={a.outil_id}
                      className="flex items-center gap-2 text-[12px] text-ink-800"
                    >
                      <span className="font-semibold">{a.outil_nom}</span>
                      <span className="tag">{libelleNiveau(a.niveau_acces)}</span>
                    </li>
                  ))}
                  {templateSelectionne.materiel.map((m) => (
                    <li
                      key={m}
                      className="flex items-center gap-2 text-[12px] text-ink-800"
                    >
                      <Laptop className="h-3.5 w-3.5 text-ink-500" />
                      {m}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-5 grid grid-cols-1 gap-3 border-t border-ink-150 pt-5 sm:grid-cols-[1fr_auto] sm:items-end">
              <Field label={tt("Employé concerné")}>
                <EmployeSelect value={employeId} onChange={setEmployeId} />
              </Field>
              <Button
                variant="accent"
                size="md"
                onClick={appliquer}
                disabled={!employeId || !templateActif || applying}
              >
                {applying ? <Spinner /> : <UserPlus className="h-3.5 w-3.5" />}{tt("Appliquer le modèle")}</Button>
            </div>

            <label className="mt-3 inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={avecMateriel}
                onChange={(event) => setAvecMateriel(event.target.checked)}
                className="h-4 w-4 accent-accent-500"
              />
              <span className="text-[12px] text-ink-700">{tt("Attribuer aussi le matériel du modèle (daté d'aujourd'hui)")}</span>
            </label>
          </>
        )}
      </section>
    </div>
  )
}