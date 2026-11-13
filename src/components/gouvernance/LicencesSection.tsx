import React, { useEffect, useMemo, useState } from 'react'
import {
  Coins,
  RefreshCw,
  Search,
  Layers,
  Package,
  Plus,
  RotateCcw,
  CalendarDays,
  Plug,
  ImageOff,
  ArrowRight,
  Check,
  Boxes,
  ChevronRight,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Field'
import { LoadingBlock, Spinner } from '@/components/ui/Spinner'
import { PageHeader, EmptyState } from '@/components/Helper'
import { API_BASE } from '@/lib/api'
import {
  listerArbreCategories,
  listerLogicielsCategorie,
  listerPlansLogiciel,
  getChampsSaisieLogiciel,
  creerLicence,
  listerLicences,
  getEtatCacheLogo,
  rafraichirLogo,
  type CategorieLogicielleNoeud,
  type LogicielCatalogueItem,
  type PlanLicenceItem,
  type ChampsSaisieLogiciel,
  type CreerLicenceBody,
  type LicenceEntrepriseItem,
} from '@/lib/api/gouvernance_and_bank'
import { formatFcfa } from './catalogue_outils'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

/* Backend seul — aucun endpoint ni champ inventé :
   - GET  /api/gouvernance/arbre                                  → catégories (arbre)
   - GET  /api/gouvernance/categories/{id}/logiciels              → catalogue + logos
   - GET  /api/gouvernance/logiciels/{id}/plans                   → plans du logiciel
   - GET  /api/gouvernance/logiciels/{id}/champs-saisie           → champs à saisir
   - POST /api/gouvernance/licences                               → création
   - GET  /api/gouvernance/licences                               → inventaire + coût calculé
   - GET  /api/gouvernance/logo-cache/etat                        → état du cache logos
   - POST /api/gouvernance/logo-cache/{slug}/rafraichir           → purge d'un logo

   ⚠️ `champs_requis` est la SEULE source de vérité sur les champs à
   afficher : le front n'en déduit ni n'en ajoute aucun. Le coût mensuel
   n'est jamais recalculé ici — il est lu depuis le backend. */

/** Libellés d'affichage des clés renvoyées par `champs_requis`. */
const LIBELLE_CHAMP: Record<string, { label: string; hint?: string; texte?: boolean }> = {
  nb_licences_payees: { label: tt("Nombre de licences payées"), hint: tt("Sièges facturés") },
  cout_unitaire_mensuel_fcfa: { label: tt("Coût par siège / mois (FCFA)") },
  quota_usage_mensuel: { label: tt("Quota d’usage mensuel") },
  cout_par_unite_fcfa: { label: tt("Coût par unité (FCFA)") },
  usage_reel_mois_courant: { label: tt("Usage réel du mois en cours") },
  cout_forfait_mensuel_fcfa: { label: tt("Forfait mensuel (FCFA)") },
  reference_contrat: { label: tt("Référence du contrat"), texte: true },
}

const DUREES_CONTRAT = [
  { valeur: 1, libelle: '1 mois' },
  { valeur: 3, libelle: '3 mois' },
  { valeur: 6, libelle: '6 mois' },
  { valeur: 12, libelle: '1 an' },
  { valeur: 24, libelle: '2 ans' },
  { valeur: 36, libelle: '3 ans' },
]

function aujourdHui(): string {
  return new Date().toISOString().slice(0, 10)
}

function ajouterMois(isoDate: string, mois: number): string {
  const d = new Date(isoDate)
  if (Number.isNaN(d.getTime())) return ''
  d.setMonth(d.getMonth() + mois)
  return d.toISOString().slice(0, 10)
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

/** `logo_url` peut être absolue (CDN) ou relative (StaticFiles) — même règle que outilLogoSrc. */
export function licenceLogoSrc(u?: string | null): string | null {
  if (!u) return null
  if (/^(https?:)?\/\//i.test(u) || u.startsWith('data:')) return u
  return `${API_BASE}${u.startsWith('/') ? '' : '/'}${u}`
}

export function LogoLogiciel({
  url,
  disponible,
  nom,
  size = 40,
}: {
  url?: string | null
  disponible?: boolean
  nom: string
  size?: number
}) {
  const src = disponible ? licenceLogoSrc(url) : null
  const initiales = nom.trim().slice(0, 2).toUpperCase()
  if (!src) {
    return (
      <span
        aria-hidden="true"
        style={{ height: size, width: size }}
        className="flex shrink-0 items-center justify-center rounded-lg bg-ink-100 text-[11px] font-bold text-ink-600"
      >
        {initiales}
      </span>
    )
  }
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      style={{ height: size, width: size }}
      className="shrink-0 rounded-lg bg-ink-50 object-contain p-1.5"
    />
  )
}

/** Aplatit l'arbre pour la barre de catégories (racines + enfants du parent actif). */
function racinesEtEnfants(
  arbre: CategorieLogicielleNoeud[],
  parentActif: string,
): { racines: CategorieLogicielleNoeud[]; enfants: CategorieLogicielleNoeud[] } {
  const racines = arbre
  const noeud = arbre.find((c) => c.id === parentActif)
  return { racines, enfants: noeud?.enfants ?? [] }
}

export function LicencesSection() {
  /* ── Catalogue ───────────────────────────────────────────────── */
  const [arbre, setArbre] = useState<CategorieLogicielleNoeud[]>([])
  const [loadingArbre, setLoadingArbre] = useState(true)
  const [categorieRacine, setCategorieRacine] = useState('')
  const [categorieActive, setCategorieActive] = useState('')
  const [logiciels, setLogiciels] = useState<LogicielCatalogueItem[]>([])
  const [loadingLogiciels, setLoadingLogiciels] = useState(false)
  const [rechercheLogiciel, setRechercheLogiciel] = useState('')

  /* ── Logiciel choisi ─────────────────────────────────────────── */
  const [logicielChoisi, setLogicielChoisi] = useState<LogicielCatalogueItem | null>(null)
  const [plans, setPlans] = useState<PlanLicenceItem[]>([])
  const [planId, setPlanId] = useState('')
  const [schema, setSchema] = useState<ChampsSaisieLogiciel | null>(null)
  const [loadingSchema, setLoadingSchema] = useState(false)

  /* ── Saisie ──────────────────────────────────────────────────── */
  const [valeurs, setValeurs] = useState<Record<string, string>>({})
  const [dateDebut, setDateDebut] = useState(aujourdHui())
  const [dateRenouvellement, setDateRenouvellement] = useState('')
  const [saving, setSaving] = useState(false)

  /* ── Inventaire ──────────────────────────────────────────────── */
  const [licences, setLicences] = useState<LicenceEntrepriseItem[]>([])
  const [loadingLicences, setLoadingLicences] = useState(true)

  /* ── Cache logos ─────────────────────────────────────────────── */
  const [cacheOuvert, setCacheOuvert] = useState(false)
  const [etatCache, setEtatCache] = useState<any>(null)
  const [loadingCache, setLoadingCache] = useState(false)
  const [busySlug, setBusySlug] = useState('')

  /* ── Chargements ─────────────────────────────────────────────── */
  const loadArbre = async () => {
    setLoadingArbre(true)
    try {
      const data = await listerArbreCategories()
      const liste = Array.isArray(data) ? data : []
      setArbre(liste)
      if (liste.length && !categorieRacine) {
        setCategorieRacine(liste[0].id)
        setCategorieActive(liste[0].id)
      }
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur de chargement des catégories"))
    } finally {
      setLoadingArbre(false)
    }
  }

  const loadLicences = async () => {
    setLoadingLicences(true)
    try {
      const data = await listerLicences()
      setLicences(Array.isArray(data) ? data : [])
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur de chargement des licences"))
    } finally {
      setLoadingLicences(false)
    }
  }

  const loadLogiciels = async (categorieId: string) => {
    if (!categorieId) {
      setLogiciels([])
      return
    }
    setLoadingLogiciels(true)
    try {
      const data = await listerLogicielsCategorie(categorieId)
      setLogiciels(Array.isArray(data) ? data : [])
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur de chargement des logiciels"))
    } finally {
      setLoadingLogiciels(false)
    }
  }

  const loadCache = async () => {
    setLoadingCache(true)
    try {
      setEtatCache(await getEtatCacheLogo())
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur de chargement du cache de logos"))
    } finally {
      setLoadingCache(false)
    }
  }

  useEffect(() => {
    loadArbre()
    loadLicences()
  }, [])

  useEffect(() => {
    loadLogiciels(categorieActive)
    setRechercheLogiciel('')
  }, [categorieActive])

  /* ── Sélection d'un logiciel : plans + champs de saisie ──────── */
  const choisirLogiciel = async (logiciel: LogicielCatalogueItem) => {
    setLogicielChoisi(logiciel)
    setPlanId('')
    setPlans([])
    setSchema(null)
    setValeurs({})
    setLoadingSchema(true)
    try {
      const [p, s] = await Promise.all([
        listerPlansLogiciel(logiciel.id),
        getChampsSaisieLogiciel(logiciel.id),
      ])
      setPlans(Array.isArray(p) ? p : [])
      setSchema(s)
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur de chargement du plan tarifaire"))
    } finally {
      setLoadingSchema(false)
    }
  }

  const reinitialiser = () => {
    setLogicielChoisi(null)
    setPlans([])
    setPlanId('')
    setSchema(null)
    setValeurs({})
    setDateDebut(aujourdHui())
    setDateRenouvellement('')
  }

  /* ── Dérivés ─────────────────────────────────────────────────── */
  const { racines, enfants } = useMemo(
    () => racinesEtEnfants(arbre, categorieRacine),
    [arbre, categorieRacine],
  )

  const logicielsAffiches = useMemo(() => {
    const q = rechercheLogiciel.trim().toLowerCase()
    if (!q) return logiciels
    return logiciels.filter(
      (l) =>
        l.nom.toLowerCase().includes(q) || l.editeur.toLowerCase().includes(q),
    )
  }, [logiciels, rechercheLogiciel])

  const dejaSousLicence = useMemo(
    () => new Set(licences.map((l) => l.logiciel_nom.trim().toLowerCase())),
    [licences],
  )

  const coutTotalInventaire = useMemo(
    () => licences.reduce((t, l) => t + (l.cout_mensuel_calcule_fcfa ?? 0), 0),
    [licences],
  )

  const entreesCache: { slug: string; info: any }[] = useMemo(() => {
    if (!etatCache) return []
    if (Array.isArray(etatCache)) {
      return etatCache.map((e: any) => ({
        slug: String(e?.slug ?? e?.nom ?? e?.id ?? ''),
        info: e,
      }))
    }
    if (typeof etatCache === 'object') {
      return Object.entries(etatCache).map(([slug, info]) => ({ slug, info }))
    }
    return []
  }, [etatCache])

  /* ── Création ────────────────────────────────────────────────── */
  const soumettre = async () => {
    if (!logicielChoisi) {
      toast.error(tt("Sélectionnez un logiciel"))
      return
    }
    setSaving(true)
    try {
      const body: CreerLicenceBody = { logiciel_id: logicielChoisi.id }
      if (planId) body.plan_id = planId
      for (const cle of schema?.champs_requis ?? []) {
        const brut = (valeurs[cle] ?? '').trim()
        if (!brut) continue
        if (LIBELLE_CHAMP[cle]?.texte) {
          ;(body as Record<string, any>)[cle] = brut
        } else {
          const n = Number(brut)
          if (!Number.isNaN(n)) (body as Record<string, any>)[cle] = n
        }
      }
      if (dateDebut) body.date_debut_contrat = dateDebut
      if (dateRenouvellement) body.date_renouvellement = dateRenouvellement

      await creerLicence(body)
      toast.success(tt("Licence {{nom}} enregistrée", { nom: logicielChoisi.nom }))
      reinitialiser()
      await loadLicences()
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur lors de la création de la licence"))
    } finally {
      setSaving(false)
    }
  }

  /* ── Rendu ───────────────────────────────────────────────────── */
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={tt("Gouvernance IT · Licences")}
        title={tt("Licences logicielles")}
        highlight=""
        subtitle={tt("Choisissez un logiciel dans le catalogue .")}
        glow="rgba(245,197,24,0.4)"
        icon={Coins}
        actions={
          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="outline"
              size="md"
              onClick={() => {
                loadArbre()
                loadLicences()
                loadLogiciels(categorieActive)
              }}
              disabled={loadingArbre || loadingLicences}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  loadingArbre || loadingLicences ? 'animate-spin' : ''
                }`}
              />{tt("Rafraîchir")}</Button>
          </div>
        }
      />

      {/* ── Compteurs inventaire ─────────────────────────────────── */}
      <section className="panel animate-slide-up p-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Compteur libelle="Licences suivies" valeur={String(licences.length)} fort />
          <Compteur
            libelle="Coût mensuel"
            valeur={coutTotalInventaire ? formatFcfa(coutTotalInventaire) : '—'}
          />
          <Compteur libelle="Catégories" valeur={String(arbre.length)} />
          <Compteur
            libelle="Catalogue affiché"
            valeur={String(logiciels.length)}
          />
        </div>
      </section>

      {/* ── Étape 1 · Catégorie ──────────────────────────────────── */}
      <section className="panel animate-slide-up p-6 lg:p-7">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent-400 text-ink-900 shadow-raise">
            <Layers className="h-4 w-4" strokeWidth={2.4} />
          </div>
          <div className="section-rule mb-0 flex-1 pb-3">
            <div className="label-micro mb-1">{tt("Étape 1")}</div>
            <h2 className="section-title text-2xl">{tt("Choisir une catégorie")}</h2>
          </div>
        </div>

        {loadingArbre ? (
          <div className="flex items-center justify-center py-8">
            <Spinner />
          </div>
        ) : arbre.length === 0 ? (
          <EmptyState
            icon={Layers}
            title={tt("Catalogue indisponible")}
            text={tt("Aucune catégorie de logiciels.")}
          />
        ) : (
          <>
            <div
              role="tablist"
              aria-label={tt("Catégorie de logiciel")}
              className="flex flex-wrap items-center gap-1.5"
            >
              {racines.map((c) => (
                <Pille
                  key={c.id}
                  actif={categorieRacine === c.id}
                  onClick={() => {
                    setCategorieRacine(c.id)
                    setCategorieActive(c.id)
                  }}
                  libelle={c.libelle}
                  compte={c.enfants.length}
                />
              ))}
            </div>

            {enfants.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-ink-150 pt-3">
                <ChevronRight className="h-3.5 w-3.5 text-ink-400" />
                <button
                  type="button"
                  role="tab"
                  aria-selected={categorieActive === categorieRacine}
                  onClick={() => setCategorieActive(categorieRacine)}
                  className={`inline-flex h-9 items-center rounded-full px-3.5 text-[12px] font-semibold transition-colors duration-150 ease-out ${
                    categorieActive === categorieRacine
                      ? 'bg-ink-900 text-white'
                      : 'border border-ink-200 bg-white text-ink-700 hover:text-ink-900'
                  }`}
                >{tt("Toutes")}</button>
                {enfants.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    role="tab"
                    aria-selected={categorieActive === c.id}
                    onClick={() => setCategorieActive(c.id)}
                    className={`inline-flex h-9 items-center rounded-full px-3.5 text-[12px] font-semibold transition-colors duration-150 ease-out ${
                      categorieActive === c.id
                        ? 'bg-ink-900 text-white'
                        : 'border border-ink-200 bg-white text-ink-700 hover:text-ink-900'
                    }`}
                  >
                    {c.libelle}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </section>

      {/* ── Étape 2 · Logiciel ───────────────────────────────────── */}
      <section className="panel animate-slide-up p-6 lg:p-7">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent-400 text-ink-900 shadow-raise">
            <Boxes className="h-4 w-4" strokeWidth={2.4} />
          </div>
          <div className="section-rule mb-0 flex-1 pb-3">
            <div className="label-micro mb-1">{tt("Étape 2")}</div>
            <h2 className="section-title text-2xl">{tt("Choisir le logiciel")}</h2>
          </div>
          <div className="relative hidden sm:block">
            <Search className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
            <Input
              value={rechercheLogiciel}
              onChange={(event) => setRechercheLogiciel(event.target.value)}
              placeholder={tt("Rechercher…")}
              className="w-56 ps-8"
            />
          </div>
        </div>

        {loadingLogiciels ? (
          <div className="flex items-center justify-center py-10">
            <Spinner />
          </div>
        ) : logiciels.length === 0 ? (
          <EmptyState
            icon={Package}
            title={tt("Aucun logiciel")}
            text={tt("Aucun logiciel actif pour cette catégorie.")}
          />
        ) : logicielsAffiches.length === 0 ? (
          <EmptyState
            icon={Search}
            title={tt("Aucun résultat")}
            text={tt("Aucun logiciel ne correspond à cette recherche.")}
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {logicielsAffiches.map((l) => {
              const actif = logicielChoisi?.id === l.id
              const possede = dejaSousLicence.has(l.nom.trim().toLowerCase())
              return (
                <button
                  key={l.id}
                  type="button"
                  aria-pressed={actif}
                  onClick={() => choisirLogiciel(l)}
                  className={`flex flex-col rounded-2xl border bg-paper p-4 text-start shadow-flat transition-[transform,box-shadow,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-0.5 hover:shadow-raise focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400 ${
                    actif ? 'border-accent-400 shadow-raise' : 'border-ink-200/70'
                  }`}
                >
                  <span className="flex w-full items-start gap-3">
                    <LogoLogiciel
                      url={l.logo_url}
                      disponible={l.logo_disponible}
                      nom={l.nom}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-ink-900">
                        {l.nom}
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] text-ink-500">
                        {l.editeur}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors duration-150 ease-out ${
                        actif
                          ? 'border-ink-900 bg-ink-900 text-white'
                          : 'border-ink-300 bg-white'
                      }`}
                    >
                      {actif && <Check className="h-3 w-3" strokeWidth={3} />}
                    </span>
                  </span>

                  <span className="mt-3 flex flex-wrap items-center gap-1.5">
                    {l.libelle_tarification && (
                      <span className="tag">{l.libelle_tarification}</span>
                    )}
                    {l.unite_mesure_usage && (
                      <span className="tag">{l.unite_mesure_usage}</span>
                    )}
                    {l.a_connecteur_disponible && (
                      <span className="tag inline-flex items-center gap-1">
                        <Plug className="h-3 w-3" />
                        {l.code_connecteur || tt("Connectable")}
                      </span>
                    )}
                    {possede && (
                      <span className="tag-success">{tt("Déjà sous licence")}</span>
                    )}
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </section>

      {/* ── Étape 3 · Contrat ────────────────────────────────────── */}
      {logicielChoisi && (
        <section className="panel animate-slide-up p-6 lg:p-7">
          <div className="mb-5 flex items-center gap-3">
            <LogoLogiciel
              url={logicielChoisi.logo_url}
              disponible={logicielChoisi.logo_disponible}
              nom={logicielChoisi.nom}
            />
            <div className="section-rule mb-0 flex-1 pb-3">
              <div className="label-micro mb-1">{tt("Étape 3 · {{editeur}}", { editeur: logicielChoisi.editeur })}</div>
              <h2 className="section-title text-2xl">{logicielChoisi.nom}</h2>
            </div>
          </div>

          {loadingSchema ? (
            <LoadingBlock label={tt("Chargement du modèle tarifaire…")} />
          ) : (
            <>
              <p className="-mt-2 mb-5 text-sm text-ink-600">
                {schema?.libelle ??
                  tt("Modèle de tarification non défini dans le configurateur.")}
                {schema?.unite_mesure_usage
                  ? tt("· Unité : {{unite_mesure_usage}}", { unite_mesure_usage: schema.unite_mesure_usage })
                  : ''}
              </p>

              {plans.length > 0 && (
                <div className="mb-6">
                  <div className="mb-2 flex items-center gap-2">
                    <span className="label-micro">{tt("Plan ({{length}})", { length: plans.length })}</span>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {plans.map((p) => {
                      const actif = planId === p.id
                      return (
                        <button
                          key={p.id}
                          type="button"
                          aria-pressed={actif}
                          onClick={() => setPlanId(actif ? '' : p.id)}
                          className={`flex items-start gap-3 rounded-xl border bg-paper p-3 text-start shadow-flat transition-[transform,box-shadow,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-0.5 hover:shadow-raise focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400 ${
                            actif
                              ? 'border-accent-400 shadow-raise'
                              : 'border-ink-200/70'
                          }`}
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block text-[13px] font-semibold text-ink-900">
                              {p.nom_plan}
                            </span>
                            <span className="mt-0.5 block text-[11px] leading-snug text-ink-500">
                              {Array.isArray(p.caracteristiques_cles)
                                ? p.caracteristiques_cles.join(' · ')
                                : typeof p.caracteristiques_cles === 'string'
                                  ? p.caracteristiques_cles
                                  : p.caracteristiques_cles
                                    ? Object.values(p.caracteristiques_cles).join(' · ')
                                    : '—'}
                            </span>
                          </span>
                          <span
                            aria-hidden="true"
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                              actif
                                ? 'border-ink-900 bg-ink-900 text-white'
                                : 'border-ink-300 bg-white'
                            }`}
                          >
                            {actif && <Check className="h-3 w-3" strokeWidth={3} />}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Champs imposés  */}
              <div className="grid grid-cols-1 gap-x-6 gap-y-5 border-t border-ink-150 pt-5 sm:grid-cols-3">
                {(schema?.champs_requis ?? []).map((cle) => {
                  const meta = LIBELLE_CHAMP[cle]
                  return (
                    <Field
                      key={cle}
                      label={meta?.label ?? cle}
                      hint={meta?.hint}
                    >
                      <Input
                        type={meta?.texte ? 'text' : 'number'}
                        inputMode={meta?.texte ? undefined : 'decimal'}
                        value={valeurs[cle] ?? ''}
                        onChange={(event) =>
                          setValeurs((current) => ({
                            ...current,
                            [cle]: event.target.value,
                          }))
                        }
                        placeholder={meta?.texte ? tt("Facultatif") : '0'}
                      />
                    </Field>
                  )
                })}

                <Field label={tt("Début du contrat")}>
                  <Input
                    type="date"
                    value={dateDebut}
                    onChange={(event) => setDateDebut(event.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setDateDebut(aujourdHui())}
                    className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-ink-600 hover:text-ink-900"
                  >
                    <CalendarDays className="h-3 w-3" />{tt("Aujourd'hui")}</button>
                </Field>

                <Field
                  label={tt("Renouvellement")}
                  hint={tt("Détermine le statut affiché")}
                >
                  <Select
                    value=""
                    onChange={(event) => {
                      const mois = Number(event.target.value)
                      if (!mois) return
                      setDateRenouvellement(
                        ajouterMois(dateDebut || aujourdHui(), mois),
                      )
                    }}
                  >
                    <option value="">{tt("Calculer depuis le début…")}</option>
                    {DUREES_CONTRAT.map((d) => (
                      <option key={d.valeur} value={d.valeur}>
                        {d.libelle}
                      </option>
                    ))}
                  </Select>
                  <Input
                    className="mt-2"
                    type="date"
                    value={dateRenouvellement}
                    onChange={(event) => setDateRenouvellement(event.target.value)}
                  />
                </Field>
              </div>

              <div className="mt-6 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={reinitialiser}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-500 hover:text-ink-900"
                >
                  <RotateCcw className="h-3.5 w-3.5" />{tt("Réinitialiser")}</button>
                <Button
                  variant="accent"
                  size="md"
                  loading={saving}
                  disabled={saving}
                  onClick={soumettre}
                >
                  <Plus className="h-3.5 w-3.5" />{tt("Enregistrer la licence")}</Button>
              </div>
            </>
          )}
        </section>
      )}

      {/* ── Inventaire des licences ──────────────────────────────── */}
      <section className="animate-slide-up">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Coins className="h-4 w-4 text-ink-700" />
          <span className="label-micro">{tt("Licences de l'entreprise ({{length}})", { length: licences.length })}</span>
          {coutTotalInventaire > 0 && (
            <span className="tag ms-auto inline-flex items-center gap-1">
              <Coins className="h-3 w-3" />
              {formatFcfa(coutTotalInventaire)}/mois
            </span>
          )}
        </div>

        {loadingLicences ? (
          <div className="panel flex items-center justify-center py-10">
            <Spinner />
          </div>
        ) : licences.length === 0 ? (
          <EmptyState
            icon={Coins}
            title={tt("Aucune licence")}
            text={tt("Aucune licence enregistrée pour cette entreprise.")}
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {licences.map((l) => (
              <article
                key={l.id}
                className="panel flex flex-col p-4 transition-[transform,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-0.5 hover:shadow-raise"
              >
                <div className="flex items-start gap-3">
                  <LogoLogiciel
                    url={l.logo_url}
                    disponible={l.logo_disponible}
                    nom={l.logiciel_nom}
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-bold text-ink-900">
                      {l.logiciel_nom}
                    </h3>
                    <p className="mt-0.5 truncate text-[11px] text-ink-500">
                      {l.editeur}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="tag">{l.type_modele_tarification}</span>
                  {l.nb_licences_payees != null && (
                    <span className="tag">{tt("{{nb_licences_payees}} sièges", { nb_licences_payees: l.nb_licences_payees })}</span>
                  )}
                </div>

                <dl className="mt-4 space-y-1.5 text-[12px]">
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-ink-500">{tt("Coût mensuel")}</dt>
                    <dd className="font-mono font-bold tabular-nums text-ink-900">
                      {formatFcfa(l.cout_mensuel_calcule_fcfa)}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-ink-500">{tt("Renouvellement")}</dt>
                    <dd className="font-semibold text-ink-800">
                      {dateLisible(l.date_renouvellement)}
                    </dd>
                  </div>
                </dl>
              </article>
            ))}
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
      <span
        className={`font-mono tabular-nums ${
          actif ? 'text-white/70' : 'text-ink-400'
        }`}
      >
        {compte}
      </span>
    </button>
  )
}