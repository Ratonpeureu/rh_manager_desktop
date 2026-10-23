import React, { useEffect, useMemo, useState } from 'react'
import {
  Boxes,
  Plus,
  RefreshCw,
  Save,
  ExternalLink,
  Check,
  ChevronLeft,
  Settings2,
  PencilLine,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Field'
import { LoadingBlock } from '@/components/ui/Spinner'
import { PageHeader, EmptyState } from '@/components/Helper'
import {
  creerOutil,
  listOutils,
  type OutilAccesResolu,
} from '@/lib/api/gouvernance_and_bank'
import { OutilLogo } from '@/components/gouvernance/OutilLogo'
import {
  CATALOGUE_OUTILS,
  CATEGORIES_OUTILS,
  COULEURS_OUTILS,
  PALIERS_COUT_FCFA,
  formatFcfa,
  libelleCategorie,
  type OutilCatalogue,
} from './catalogue_outils'

/* Backend seul : GET/POST /api/gouvernance/outils.
   Le formulaire n'envoie que des champs déjà acceptés par le modèle OutilAcces —
   le catalogue front sert UNIQUEMENT à préremplir pour éviter la saisie de
   slugs, de hex et d'URLs par un profil RH. Aucun champ backend n'est retiré :
   logo_url et logo_slug restent éditables dans « Réglages avancés ». */

const CATALOGUE_TRIE = [...CATALOGUE_OUTILS].sort((a, b) =>
  a.nom.localeCompare(b.nom, 'fr'),
)

interface FormOutil {
  nom: string
  categorie: string
  url_admin: string
  site_web: string
  a_api: boolean
  cout_palier: string
  cout_libre: string
  logo_slug: string
  logo_url: string
  couleur_primaire: string
}

const FORM_VIDE: FormOutil = {
  nom: '',
  categorie: 'autre',
  url_admin: '',
  site_web: '',
  a_api: false,
  cout_palier: '',
  cout_libre: '',
  logo_slug: '',
  logo_url: '',
  couleur_primaire: '#0F0E0A',
}

export function OutilsSection() {
  const [list, setList] = useState<OutilAccesResolu[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [etape, setEtape] = useState<'ferme' | 'choix' | 'details'>('ferme')
  const [avance, setAvance] = useState(false)
  const [filtre, setFiltre] = useState<string>('tous')
  const [form, setForm] = useState<FormOutil>(FORM_VIDE)

  const update = <K extends keyof FormOutil>(key: K, value: FormOutil[K]) =>
    setForm((current) => ({ ...current, [key]: value }))

  const load = async () => {
    setLoading(true)
    try {
      const data = await listOutils()
      setList(Array.isArray(data) ? data : [])
    } catch (e: any) {
      toast.error(e?.message || 'Erreur de chargement des outils')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const dejaAjoutes = useMemo(
    () => new Set(list.map((o) => o.nom.trim().toLowerCase())),
    [list],
  )

  const categoriesPresentes = useMemo(() => {
    const vues = new Set(list.map((o) => o.categorie))
    return CATEGORIES_OUTILS.filter((c) => vues.has(c.valeur))
  }, [list])

  const listeAffichee = useMemo(
    () => (filtre === 'tous' ? list : list.filter((o) => o.categorie === filtre)),
    [list, filtre],
  )

  const ouvrirChoix = () => {
    setForm(FORM_VIDE)
    setAvance(false)
    setEtape((e) => (e === 'ferme' ? 'choix' : 'ferme'))
  }

  const choisirCatalogue = (outil: OutilCatalogue) => {
    setForm({
      ...FORM_VIDE,
      nom: outil.nom,
      categorie: outil.categorie,
      site_web: outil.site_web ?? '',
      url_admin: outil.url_admin ?? '',
      a_api: outil.a_api ?? false,
      logo_slug: outil.logo_slug,
      couleur_primaire: outil.couleur_primaire,
    })
    setEtape('details')
  }

  const choisirAutre = () => {
    setForm(FORM_VIDE)
    setEtape('details')
  }

  const montantRetenu = (): number | null => {
    const brut =
      form.cout_palier === 'libre' ? form.cout_libre : form.cout_palier
    if (brut === '' || brut == null) return null
    const n = Number(brut)
    return Number.isFinite(n) ? n : null
  }

  const submit = async () => {
    if (!form.nom.trim()) {
      toast.error("Indiquez le nom de l'outil")
      return
    }
    setSaving(true)
    try {
      const payload: Record<string, any> = {
        nom: form.nom.trim(),
        categorie: form.categorie,
        a_api: form.a_api,
      }
      if (form.url_admin) payload.url_admin = form.url_admin
      if (form.site_web) payload.site_web = form.site_web
      if (form.logo_url) payload.logo_url = form.logo_url
      if (form.logo_slug) payload.logo_slug = form.logo_slug
      if (form.couleur_primaire) payload.couleur_primaire = form.couleur_primaire
      const montant = montantRetenu()
      if (montant != null) payload.cout_licence_mensuel_fcfa = montant

      await creerOutil(payload)
      toast.success(`${payload.nom} ajouté au catalogue`)
      setForm(FORM_VIDE)
      setEtape('ferme')
      await load()
    } catch (e: any) {
      toast.error(e?.message || "Erreur lors de la création de l'outil")
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <LoadingBlock label="Chargement du catalogue…" />

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Gouvernance IT · Catalogue"
        title={`${list.length} outil${list.length > 1 ? 's' : ''}`}
        highlight=""
        subtitle="Les logiciels et services utilisés dans l'entreprise. Choisissez un outil dans la liste, le reste se remplit tout seul."
        glow="rgba(245,197,24,0.4)"
        icon={Boxes}
        actions={
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="outline" size="md" onClick={load} disabled={loading}>
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
              />
              Rafraîchir
            </Button>
            <Button variant="accent" size="md" onClick={ouvrirChoix}>
              <Plus className="h-3.5 w-3.5" />
              Ajouter un outil
            </Button>
          </div>
        }
      />

      {/* ── Étape 1 : choix de l'outil (aucune saisie) ───────────────── */}
      {etape === 'choix' && (
        <section className="panel p-6 lg:p-7 animate-slide-up">
          <div className="section-rule mb-5 pb-3">
            <div className="label-micro mb-1">Étape 1 sur 2</div>
            <h2 className="section-title text-2xl">Quel outil ajoutez-vous ?</h2>
            <p className="mt-1 text-sm text-ink-600">
              Sélectionnez-le pour préremplir catégorie, logo, couleur et liens.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
            {CATALOGUE_TRIE.map((outil) => {
              const deja = dejaAjoutes.has(outil.nom.toLowerCase())
              return (
                <button
                  key={outil.nom}
                  type="button"
                  onClick={() => choisirCatalogue(outil)}
                  className="group flex items-center gap-3 rounded-xl border border-ink-200/70 bg-paper p-3 text-left shadow-flat transition-[transform,box-shadow,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-0.5 hover:border-accent-400 hover:shadow-raise focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400"
                >
                  <img
                    src={`https://cdn.simpleicons.org/${outil.logo_slug}/${outil.couleur_primaire.replace('#', '')}`}
                    alt=""
                    aria-hidden="true"
                    className="h-8 w-8 shrink-0 rounded-lg bg-ink-50 object-contain p-1.5"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink-900">
                      {outil.nom}
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-ink-500">
                      {deja ? 'Déjà au catalogue' : libelleCategorie(outil.categorie)}
                    </span>
                  </span>
                  {deja && (
                    <Check className="h-4 w-4 shrink-0 text-ink-400" strokeWidth={2.6} />
                  )}
                </button>
              )
            })}

            <button
              type="button"
              onClick={choisirAutre}
              className="flex items-center gap-3 rounded-xl border border-dashed border-ink-300 bg-ink-50/50 p-3 text-left transition-[transform,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-0.5 hover:border-accent-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-ink-700 shadow-flat">
                <PencilLine className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-ink-900">
                  Un autre outil
                </span>
                <span className="mt-0.5 block text-[11px] text-ink-500">
                  Saisie manuelle du nom
                </span>
              </span>
            </button>
          </div>

          <div className="mt-6 flex justify-end">
            <Button variant="outline" size="md" onClick={() => setEtape('ferme')}>
              Annuler
            </Button>
          </div>
        </section>
      )}

      {/* ── Étape 2 : détails, tout en sélection ─────────────────────── */}
      {etape === 'details' && (
        <section className="panel p-6 lg:p-7 animate-slide-up">
          <div className="mb-6 flex items-start gap-3">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg shadow-raise"
              style={{ backgroundColor: form.couleur_primaire }}
            >
              {form.logo_slug ? (
                <img
                  src={`https://cdn.simpleicons.org/${form.logo_slug}/ffffff`}
                  alt=""
                  aria-hidden="true"
                  className="h-5 w-5 object-contain"
                />
              ) : (
                <span className="text-[11px] font-bold text-white">
                  {(form.nom || '??').trim().slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
            <div className="section-rule mb-0 flex-1 pb-3">
              <div className="label-micro mb-1">Étape 2 sur 2</div>
              <h2 className="section-title text-2xl">
                {form.nom || 'Nouvel outil'}
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
            <Field label="Nom de l'outil">
              <Input
                value={form.nom}
                onChange={(event) => update('nom', event.target.value)}
                placeholder="Ex. GitHub"
              />
            </Field>

            <Field label="Catégorie">
              <Select
                value={form.categorie}
                onChange={(event) => update('categorie', event.target.value)}
              >
                {CATEGORIES_OUTILS.map((c) => (
                  <option key={c.valeur} value={c.valeur}>
                    {c.libelle}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Coût de la licence" hint="Par mois, en FCFA">
              <Select
                value={form.cout_palier}
                onChange={(event) => update('cout_palier', event.target.value)}
              >
                {PALIERS_COUT_FCFA.map((p) => (
                  <option key={p.libelle} value={p.valeur}>
                    {p.libelle}
                  </option>
                ))}
                <option value="libre">Autre montant…</option>
              </Select>
              {form.cout_palier === 'libre' && (
                <Input
                  className="mt-2"
                  type="number"
                  min={0}
                  step={500}
                  value={form.cout_libre}
                  onChange={(event) => update('cout_libre', event.target.value)}
                  placeholder="Montant en FCFA"
                />
              )}
            </Field>

            <Field label="Connecteur API disponible">
              <div
                role="radiogroup"
                aria-label="Connecteur API disponible"
                className="flex h-10 items-center gap-1 rounded-md border border-ink-200 bg-white p-1 shadow-flat"
              >
                {[
                  { v: true, l: 'Oui' },
                  { v: false, l: 'Non' },
                ].map((opt) => (
                  <button
                    key={opt.l}
                    type="button"
                    role="radio"
                    aria-checked={form.a_api === opt.v}
                    onClick={() => update('a_api', opt.v)}
                    className={`h-full flex-1 rounded text-sm font-semibold transition-colors duration-150 ease-out ${
                      form.a_api === opt.v
                        ? 'bg-ink-900 text-white'
                        : 'text-ink-600 hover:text-ink-900'
                    }`}
                  >
                    {opt.l}
                  </button>
                ))}
              </div>
            </Field>

            <Field label="Couleur de l'outil" hint="Utilisée pour le logo et la pastille">
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {COULEURS_OUTILS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    title={c.nom}
                    aria-label={c.nom}
                    aria-pressed={form.couleur_primaire.toLowerCase() === c.hex.toLowerCase()}
                    onClick={() => update('couleur_primaire', c.hex)}
                    className={`h-8 w-8 rounded-full border-2 transition-transform duration-150 ease-out hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400 ${
                      form.couleur_primaire.toLowerCase() === c.hex.toLowerCase()
                        ? 'border-ink-900'
                        : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </Field>

            <Field label="Console d'administration" hint="Facultatif">
              <Input
                value={form.url_admin}
                onChange={(event) => update('url_admin', event.target.value)}
                placeholder="https://admin.exemple.com"
              />
            </Field>

            <Field label="Site web" hint="Facultatif">
              <Input
                value={form.site_web}
                onChange={(event) => update('site_web', event.target.value)}
                placeholder="https://exemple.com"
              />
            </Field>
          </div>

          {/* Champs techniques : présents mais repliés. */}
          <div className="mt-6 border-t border-ink-150 pt-4">
            <button
              type="button"
              onClick={() => setAvance((v) => !v)}
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-600 hover:text-ink-900"
            >
              <Settings2 className="h-3.5 w-3.5" />
              Réglages avancés du logo
            </button>
            {avance && (
              <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
                <Field
                  label="Slug du logo"
                  hint="Identifiant de marque résolu (ex. github)"
                >
                  <Input
                    value={form.logo_slug}
                    onChange={(event) => update('logo_slug', event.target.value)}
                  />
                </Field>
                <Field
                  label="URL de logo"
                  hint="Prioritaire sur le slug"
                >
                  <Input
                    value={form.logo_url}
                    onChange={(event) => update('logo_url', event.target.value)}
                  />
                </Field>
              </div>
            )}
          </div>

          <div className="mt-6 flex items-center justify-between gap-2">
            <Button variant="outline" size="md" onClick={() => setEtape('choix')}>
              <ChevronLeft className="h-3.5 w-3.5" />
              Retour
            </Button>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="md" onClick={() => setEtape('ferme')}>
                Annuler
              </Button>
              <Button variant="accent" size="md" loading={saving} onClick={submit}>
                <Save className="h-3.5 w-3.5" />
                Ajouter au catalogue
              </Button>
            </div>
          </div>
        </section>
      )}

      {/* ── Catalogue ────────────────────────────────────────────────── */}
      {list.length === 0 ? (
        <EmptyState
          icon={Boxes}
          title="Aucun outil"
          text="Ajoutez votre premier outil pour commencer à suivre les accès et les licences."
        />
      ) : (
        <>
          {categoriesPresentes.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {[{ valeur: 'tous', libelle: 'Tous' }, ...categoriesPresentes].map(
                (c) => (
                  <button
                    key={c.valeur}
                    type="button"
                    aria-pressed={filtre === c.valeur}
                    onClick={() => setFiltre(c.valeur)}
                    className={`h-8 rounded-full px-3 text-[11px] font-semibold transition-colors duration-150 ease-out ${
                      filtre === c.valeur
                        ? 'bg-ink-900 text-white'
                        : 'bg-white text-ink-700 border border-ink-200 hover:text-ink-900'
                    }`}
                  >
                    {c.libelle}
                  </button>
                ),
              )}
            </div>
          )}

          <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {listeAffichee.map((outil) => (
              <article
                key={outil.id}
                className="panel flex animate-slide-up flex-col p-4"
              >
                <div className="flex items-start gap-3">
                  <OutilLogo outil={outil} size={44} />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-semibold text-ink-900">
                      {outil.nom}
                    </h3>
                    <p className="mt-0.5 text-[11px] text-ink-500">
                      {libelleCategorie(outil.categorie)}
                    </p>
                  </div>
                  {outil.a_api && <span className="tag-accent shrink-0">API</span>}
                </div>

                <p className="mt-3 text-sm text-ink-800">
                  {outil.cout_licence_mensuel_fcfa != null
                    ? `${formatFcfa(outil.cout_licence_mensuel_fcfa)} / mois`
                    : 'Coût non renseigné'}
                </p>

                <div className="mt-auto flex items-center gap-3 pt-3">
                  {outil.url_admin && (
                    <a
                      href={outil.url_admin}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-700 hover:text-ink-900"
                    >
                      Administration
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {outil.site_web && (
                    <a
                      href={outil.site_web}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-700 hover:text-ink-900"
                    >
                      Site web
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </section>
        </>
      )}
    </div>
  )
}