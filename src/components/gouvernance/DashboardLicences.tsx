import React, { useEffect, useMemo, useState } from 'react'
import {
  Gauge,
  RefreshCw,
  AlertTriangle,
  CalendarClock,
  Coins,
  PieChart,
  History,
  RotateCw,
  Search,
  CheckCircle2,
  Clock,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Field'
import { LoadingBlock, Spinner } from '@/components/ui/Spinner'
import { PageHeader, EmptyState } from '@/components/Helper'
import {
  getDashboardLicences,
  renouvelerLicence,
  getHistoriqueRenouvellements,
  type DashboardLicences as DashboardLicencesData,
  type LicenceDashboardDetail,
  type RenouvellementHistoriqueItem,
} from '@/lib/api/gouvernance_and_bank'
import { formatFcfa } from './catalogue_outils'
import { API_BASE } from '@/lib/api'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';


/* Backend seul — aucun statut recalculé côté front :
   - GET  /licences/dashboard                              → tout l'écran
   - POST /licences/{id}/renouveler                        → nouveau badge
   - GET  /licences/{id}/historique-renouvellements        → journal

   Le backend recalcule statuts, badges, alertes et échéances à CHAQUE
   appel (aucun cache) : on réaffiche `badge_label`, `badge_couleur`,
   `jours_restants` tels quels et on relit le dashboard après action. */

const DUREES_RENOUVELLEMENT = [
  { valeur: 1, libelle: '+ 1 mois' },
  { valeur: 3, libelle: '+ 3 mois' },
  { valeur: 6, libelle: '+ 6 mois' },
  { valeur: 12, libelle: '+ 1 an' },
  { valeur: 24, libelle: '+ 2 ans' },
  { valeur: 36, libelle: '+ 3 ans' },
]

const FILTRES_STATUT: { valeur: string; libelle: string }[] = [
  { valeur: '', libelle: 'Toutes' },
  { valeur: 'expiree', libelle: 'Expirées' },
  { valeur: 'expire_bientot', libelle: 'Expirent bientôt' },
  { valeur: 'actif', libelle: 'À jour' },
  { valeur: 'sans_echeance', libelle: 'Sans échéance' },
]

function aujourdHui(): string {
  return new Date().toISOString().slice(0, 10)
}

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

/** Mappe `badge_couleur` (backend) sur les tons de la charte. */
function classeBadge(couleur: string): string {
  return couleur === 'vert'
    ? 'tag-success'
    : couleur === 'rouge'
      ? 'tag-danger'
      : couleur === 'orange'
        ? 'tag text-amber-700'
        : 'tag'
}

function classeSeverite(severite: string | null): string {
  return severite === 'critique'
    ? 'tag-danger'
    : severite === 'haute'
      ? 'tag text-amber-700'
      : 'tag'
}

export function DashboardLicencesSection() {
  const [data, setData] = useState<DashboardLicencesData | null>(null)
  const [loading, setLoading] = useState(true)
  const [statutFiltre, setStatutFiltre] = useState('')
  const [recherche, setRecherche] = useState('')

  /* Renouvellement inline */
  const [renouvelleId, setRenouvelleId] = useState('')
  const [nouvelleDate, setNouvelleDate] = useState('')
  const [busyRenouvellement, setBusyRenouvellement] = useState('')

  /* Historique inline */
  const [historiqueId, setHistoriqueId] = useState('')
  const [historique, setHistorique] = useState<RenouvellementHistoriqueItem[]>([])
  const [loadingHistorique, setLoadingHistorique] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      setData(await getDashboardLicences())
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur de chargement du tableau de bord"))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const licences = data?.licences ?? []

  const licencesAffichees = useMemo(() => {
    const q = recherche.trim().toLowerCase()
    return licences.filter((l) => {
      if (statutFiltre && l.statut !== statutFiltre) return false
      if (!q) return true
      return (
        l.logiciel_nom.toLowerCase().includes(q) ||
        l.editeur.toLowerCase().includes(q) ||
        l.categorie.toLowerCase().includes(q)
      )
    })
  }, [licences, statutFiltre, recherche])

  const compteParStatut = (statut: string) =>
    statut ? licences.filter((l) => l.statut === statut).length : licences.length

  const maxCategorie = useMemo(
    () =>
      Math.max(
        1,
        ...(data?.repartition_cout_par_categorie ?? []).map(
          (r) => r.cout_mensuel_fcfa,
        ),
      ),
    [data],
  )

  const maxType = useMemo(
    () =>
      Math.max(
        1,
        ...(data?.repartition_cout_par_type_tarification ?? []).map(
          (r) => r.cout_mensuel_fcfa,
        ),
      ),
    [data],
  )

  const ouvrirRenouvellement = (l: LicenceDashboardDetail) => {
    if (renouvelleId === l.id) {
      setRenouvelleId('')
      return
    }
    setRenouvelleId(l.id)
    setNouvelleDate(
      ajouterMois(l.date_renouvellement || aujourdHui(), 12) || aujourdHui(),
    )
  }

  const confirmerRenouvellement = async (licenceId: string) => {
    if (!nouvelleDate) {
      toast.error(tt("Choisissez une nouvelle date de renouvellement"))
      return
    }
    setBusyRenouvellement(licenceId)
    try {
      const badge = await renouvelerLicence(licenceId, nouvelleDate)
      toast.success(badge.badge_label)
      setRenouvelleId('')
      await load()
      if (historiqueId === licenceId) await ouvrirHistorique(licenceId, true)
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur lors du renouvellement"))
    } finally {
      setBusyRenouvellement('')
    }
  }

  const ouvrirHistorique = async (licenceId: string, forcer = false) => {
    if (historiqueId === licenceId && !forcer) {
      setHistoriqueId('')
      setHistorique([])
      return
    }
    setHistoriqueId(licenceId)
    setLoadingHistorique(true)
    try {
      const data = await getHistoriqueRenouvellements(licenceId)
      setHistorique(Array.isArray(data) ? data : [])
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur de chargement de l'historique"))
    } finally {
      setLoadingHistorique(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={tt("Gouvernance IT · Pilotage")}
        title={tt("Tableau de bord des licences")}
        highlight=""
        subtitle={tt("Coût, échéances et alertes recalculés à chaque ouverture — le statut bascule le jour même de l'expiration.")}
        glow="rgba(245,197,24,0.4)"
        icon={Gauge}
        actions={
          <Button variant="outline" size="md" onClick={load} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />{tt("Rafraîchir")}</Button>
        }
      />

      {loading ? (
        <LoadingBlock label={tt("Chargement du tableau de bord…")} />
      ) : !data ? (
        <EmptyState
          icon={Gauge}
          title={tt("Tableau de bord indisponible")}
          text={tt("Aucune donnée disponible.")}
        />
      ) : (
        <>
          {/* ── Résumé ───────────────────────────────────────────── */}
          <section className="panel animate-slide-up p-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
              <Compteur
                libelle="Coût / mois"
                valeur={formatFcfa(data.resume.cout_total_mensuel_fcfa)}
                fort
              />
              <Compteur
                libelle="Coût / an"
                valeur={formatFcfa(data.resume.cout_total_annuel_fcfa)}
              />
              <Compteur
                libelle="Licences"
                valeur={String(data.resume.nb_licences_total)}
              />
              <Compteur
                libelle="Alertes"
                valeur={String(data.resume.nb_alertes)}
                alerte={data.resume.nb_alertes > 0}
              />
              <Compteur
                libelle="Expirées"
                valeur={String(data.resume.nb_expirees)}
                alerte={data.resume.nb_expirees > 0}
              />
              <Compteur
                libelle="Expirent bientôt"
                valeur={String(data.resume.nb_expire_bientot)}
                alerte={data.resume.nb_expire_bientot > 0}
              />
              <Compteur libelle="À jour" valeur={String(data.resume.nb_actives)} />
              <Compteur
                libelle="Sans échéance"
                valeur={String(data.resume.nb_sans_echeance)}
              />
            </div>
          </section>

          {/* ── Alertes ──────────────────────────────────────────── */}
          <section className="animate-slide-up">
            <div className="mb-3 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-ink-700" />
              <span className="label-micro">{tt("Alertes ({{length}})", { length: data.alertes.length })}</span>
            </div>
            {data.alertes.length === 0 ? (
              <EmptyState
                icon={CheckCircle2}
                title={tt("Aucune alerte")}
                text={tt("Aucune licence expirée ou proche de l'échéance.")}
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {data.alertes.map((a) => (
                  <article
                    key={a.licence_id}
                    className="panel flex flex-col p-4 transition-[transform,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-0.5 hover:shadow-raise"
                  >
                    <div className="flex items-start gap-3">
                      <span
                        aria-hidden="true"
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                          a.severite === 'critique'
                            ? 'bg-red-600 text-white'
                            : 'bg-ink-100 text-ink-700'
                        }`}
                      >
                        <AlertTriangle className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-sm font-bold text-ink-900">
                          {a.logiciel_nom}
                        </h3>
                        <p className="mt-0.5 truncate text-[12px] text-ink-600">
                          {a.message}
                        </p>
                      </div>
                      <span className={`${classeSeverite(a.severite)} shrink-0`}>
                        {a.severite ?? '—'}
                      </span>
                    </div>
                    <dl className="mt-4 text-[12px]">
                      <div className="flex items-baseline justify-between gap-3">
                        <dt className="text-ink-500">{tt("Renouvellement")}</dt>
                        <dd className="font-semibold text-ink-800">
                          {dateLisible(a.date_renouvellement)}
                        </dd>
                      </div>
                    </dl>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* ── Échéances 90 jours ───────────────────────────────── */}
          <section className="animate-slide-up">
            <div className="mb-3 flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-ink-700" />
              <span className="label-micro">{tt("Échéances des 90 prochains jours ({{length}})", { length: data.echeances_prochains_90_jours.length })}</span>
            </div>
            {data.echeances_prochains_90_jours.length === 0 ? (
              <EmptyState
                icon={CalendarClock}
                title={tt("Aucune échéance")}
                text={tt("Aucune licence n'arrive à échéance dans les 90 prochains jours.")}
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
                {data.echeances_prochains_90_jours.map((e) => (
                  <article key={e.licence_id} className="panel flex flex-col p-4">
                    <div className="flex items-start gap-3">
                      <span
                        aria-hidden="true"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ink-100 text-ink-700"
                      >
                        <Clock className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-sm font-semibold text-ink-900">
                          {e.logiciel_nom}
                        </h3>
                        <p className="mt-0.5 text-[11px] text-ink-500">
                          {dateLisible(e.date_renouvellement)}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 font-mono text-[13px] font-bold tabular-nums text-ink-900">
                      {formatFcfa(e.cout_mensuel_fcfa)}
                      <span className="ms-1 font-sans text-[11px] font-semibold text-ink-500">
                        /mois
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* ── Répartitions ─────────────────────────────────────── */}
          <section className="grid animate-slide-up grid-cols-1 gap-3 lg:grid-cols-2">
            <Repartition
              titre="Coût par catégorie"
              lignes={data.repartition_cout_par_categorie.map((r) => ({
                libelle: r.categorie,
                valeur: r.cout_mensuel_fcfa,
              }))}
              max={maxCategorie}
            />
            <Repartition
              titre="Coût par type de tarification"
              lignes={data.repartition_cout_par_type_tarification.map((r) => ({
                libelle: r.libelle ?? r.type,
                valeur: r.cout_mensuel_fcfa,
              }))}
              max={maxType}
            />
          </section>

          {/* ── Licences ─────────────────────────────────────────── */}
          <section className="animate-slide-up">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Coins className="h-4 w-4 text-ink-700" />
              <span className="label-micro">{tt("Licences ({{length}}", { length: licencesAffichees.length })}{licencesAffichees.length !== licences.length
                  ? ` / ${licences.length}`
                  : ''}
                )
              </span>
              <div className="relative ms-auto">
                <Search className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
                <Input
                  value={recherche}
                  onChange={(event) => setRecherche(event.target.value)}
                  placeholder={tt("Filtrer les licences…")}
                  className="w-full ps-8 sm:w-56"
                />
              </div>
            </div>

            <div
              role="tablist"
              aria-label={tt("Statut de la licence")}
              className="mb-3 flex flex-wrap items-center gap-1.5"
            >
              {FILTRES_STATUT.map((f) => (
                <button
                  key={f.valeur || 'tous'}
                  type="button"
                  role="tab"
                  aria-selected={statutFiltre === f.valeur}
                  onClick={() => setStatutFiltre(f.valeur)}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12px] font-semibold transition-colors duration-150 ease-out ${
                    statutFiltre === f.valeur
                      ? 'bg-ink-900 text-white'
                      : 'border border-ink-200 bg-white text-ink-700 hover:text-ink-900'
                  }`}
                >
                  {f.libelle}
                  <span
                    className={`font-mono tabular-nums ${
                      statutFiltre === f.valeur ? 'text-white/70' : 'text-ink-400'
                    }`}
                  >
                    {compteParStatut(f.valeur)}
                  </span>
                </button>
              ))}
            </div>

            {licences.length === 0 ? (
              <EmptyState
                icon={Coins}
                title={tt("Aucune licence")}
                text={tt("Aucune licence pour cette entreprise.")}
              />
            ) : licencesAffichees.length === 0 ? (
              <EmptyState
                icon={Search}
                title={tt("Aucun résultat")}
                text={tt("Aucune licence ne correspond à ce filtre.")}
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {licencesAffichees.map((l) => {
                  const enRenouvellement = renouvelleId === l.id
                  const enHistorique = historiqueId === l.id
                  return (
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
                            {l.editeur} · {l.categorie}
                          </p>
                        </div>
                        <span className={`${classeBadge(l.badge_couleur)} shrink-0`}>
                          {l.badge_label}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        {l.libelle_tarification && (
                          <span className="tag">{l.libelle_tarification}</span>
                        )}
                        {l.nb_licences_payees != null && (
                          <span className="tag">{tt("{{nb_licences_payees}} sièges", { nb_licences_payees: l.nb_licences_payees })}</span>
                        )}
                        {l.jours_restants != null && (
                          <span className="tag font-mono tabular-nums">
                            {l.jours_restants} j
                          </span>
                        )}
                      </div>

                      <dl className="mt-4 space-y-1.5 text-[12px]">
                        <div className="flex items-baseline justify-between gap-3">
                          <dt className="text-ink-500">{tt("Coût mensuel")}</dt>
                          <dd className="font-mono font-bold tabular-nums text-ink-900">
                            {formatFcfa(l.cout_mensuel_fcfa)}
                          </dd>
                        </div>
                        <div className="flex items-baseline justify-between gap-3">
                          <dt className="text-ink-500">{tt("Début du contrat")}</dt>
                          <dd className="font-semibold text-ink-800">
                            {dateLisible(l.date_debut_contrat)}
                          </dd>
                        </div>
                        <div className="flex items-baseline justify-between gap-3">
                          <dt className="text-ink-500">{tt("Renouvellement")}</dt>
                          <dd className="font-semibold text-ink-800">
                            {dateLisible(l.date_renouvellement)}
                          </dd>
                        </div>
                      </dl>

                      {/* Renouvellement */}
                      {enRenouvellement && (
                        <div className="mt-4 border-t border-ink-150 pt-3">
                          <Field label={tt("Nouvelle date de renouvellement")}>
                            <Select
                              value=""
                              onChange={(event) => {
                                const mois = Number(event.target.value)
                                if (!mois) return
                                setNouvelleDate(
                                  ajouterMois(
                                    l.date_renouvellement || aujourdHui(),
                                    mois,
                                  ),
                                )
                              }}
                            >
                              <option value="">{tt("Prolonger de…")}</option>
                              {DUREES_RENOUVELLEMENT.map((d) => (
                                <option key={d.valeur} value={d.valeur}>
                                  {d.libelle}
                                </option>
                              ))}
                            </Select>
                            <Input
                              className="mt-2"
                              type="date"
                              value={nouvelleDate}
                              onChange={(event) =>
                                setNouvelleDate(event.target.value)
                              }
                            />
                          </Field>
                          <div className="mt-3 flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setRenouvelleId('')}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-500 hover:text-ink-900"
                            >
                              <X className="h-3.5 w-3.5" />{tt("Annuler")}</button>
                            <Button
                              variant="accent"
                              size="md"
                              loading={busyRenouvellement === l.id}
                              disabled={busyRenouvellement === l.id}
                              onClick={() => confirmerRenouvellement(l.id)}
                            >
                              <RotateCw className="h-3.5 w-3.5" />{tt("Confirmer")}</Button>
                          </div>
                        </div>
                      )}

                      {/* Historique */}
                      {enHistorique && (
                        <div className="mt-4 border-t border-ink-150 pt-3">
                          <span className="label-micro">{tt("Historique des renouvellements")}</span>
                          {loadingHistorique ? (
                            <div className="flex items-center justify-center py-4">
                              <Spinner />
                            </div>
                          ) : historique.length === 0 ? (
                            <p className="mt-2 text-[12px] text-ink-500">{tt("Aucun renouvellement enregistré.")}</p>
                          ) : (
                            <ul className="mt-2 space-y-2">
                              {historique.map((h, i) => (
                                <li
                                  key={`${h.date}-${i}`}
                                  className="rounded-lg border border-ink-200/70 bg-paper p-2.5 text-[12px]"
                                >
                                  <div className="flex items-baseline justify-between gap-2">
                                    <span className="font-semibold text-ink-900">
                                      {dateLisible(h.ancienne_date)} →{' '}
                                      {dateLisible(h.nouvelle_date)}
                                    </span>
                                    <span className="font-mono tabular-nums text-ink-700">
                                      {h.cout_mensuel_fcfa != null
                                        ? formatFcfa(h.cout_mensuel_fcfa)
                                        : '—'}
                                    </span>
                                  </div>
                                  <div className="mt-0.5 text-[11px] text-ink-500">
                                    {h.renouvele_par} · {dateLisible(h.date)}
                                  </div>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}

                      <div className="mt-auto flex items-center gap-2 pt-4">
                        <Button
                          variant="accent"
                          size="md"
                          className="flex-1"
                          onClick={() => ouvrirRenouvellement(l)}
                        >
                          <RotateCw className="h-3.5 w-3.5" />
                          {enRenouvellement ? tt("Fermer") : tt("Renouveler")}
                        </Button>
                        <Button
                          variant="outline"
                          size="md"
                          onClick={() => ouvrirHistorique(l.id)}
                        >
                          <History className="h-3.5 w-3.5" />{tt("Historique")}</Button>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </section>
        </>
      )}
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

function Repartition({
  titre,
  lignes,
  max,
}: {
  titre: string
  lignes: { libelle: string; valeur: number }[]
  max: number
}) {
  return (
    <div className="panel p-4">
      <div className="mb-3 flex items-center gap-2">
        <PieChart className="h-4 w-4 text-ink-700" />
        <span className="label-micro">{titre}</span>
      </div>
      {lignes.length === 0 ? (
        <p className="text-[12px] text-ink-500">{tt("Aucune donnée renvoyée.")}</p>
      ) : (
        <ul className="space-y-2.5">
          {lignes.map((l) => (
            <li key={l.libelle}>
              <div className="flex items-baseline justify-between gap-3 text-[12px]">
                <span className="truncate font-semibold text-ink-800">
                  {l.libelle}
                </span>
                <span className="shrink-0 font-mono tabular-nums text-ink-900">
                  {formatFcfa(l.valeur)}
                </span>
              </div>
              <div
                aria-hidden="true"
                className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-ink-100"
              >
                <div
                  className="h-full rounded-full bg-ink-900"
                  style={{ width: `${Math.max(2, (l.valeur / max) * 100)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}