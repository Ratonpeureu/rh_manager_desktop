import React, { useMemo, useState } from 'react'
import {
  Laptop,
  Smartphone,
  IdCard,
  Package,
  Save,
  Search,
  ShieldCheck,
  ShieldAlert,
  CalendarDays,
  RotateCcw,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Field'
import { Spinner } from '@/components/ui/Spinner'
import { PageHeader, EmptyState } from '@/components/Helper'
import {
  attribuerMateriel,
  listMaterielEmploye,
} from '@/lib/api/gouvernance_and_bank'
import { EmployeSelect } from '@/components/gouvernance/EmployeSelect'
import {
  CATALOGUE_MATERIEL,
  STATUTS_MATERIEL,
  TYPES_MATERIEL,
  libelleStatutMateriel,
  libelleTypeMateriel,
  logoMarqueSrc,
  marqueDepuisModele,
  type ModeleMateriel,
  type TypeMateriel,
} from './catalogue_outils'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

/* Backend seul :
   POST /api/gouvernance/materiel
   GET  /api/gouvernance/employes/{employe_id}/materiel
   `type_materiel` et `statut` conservent les valeurs du modèle
   MaterielAttribue ; le catalogue front ne sert qu'à éviter la saisie
   libre du modèle, de la marque et des dates de garantie. */

export const ICONES_TYPE: Record<TypeMateriel, React.ElementType> = {
  laptop: Laptop,
  telephone: Smartphone,
  badge: IdCard,
  autre: Package,
}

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

function garantieExpiree(valeur: unknown): boolean {
  if (!valeur) return false
  const d = new Date(String(valeur))
  return !Number.isNaN(d.getTime()) && d.getTime() < Date.now()
}

interface FormMateriel {
  type_materiel: TypeMateriel
  modele: string
  numero_serie: string
  date_attribution: string
  date_restitution: string
  date_fin_garantie: string
  statut: string
}

const FORM_VIDE: FormMateriel = {
  type_materiel: 'laptop',
  modele: '',
  numero_serie: '',
  date_attribution: aujourdHui(),
  date_restitution: '',
  date_fin_garantie: '',
  statut: 'attribue',
}

export function MaterielSection() {
  const [employeId, setEmployeId] = useState('')
  const [list, setList] = useState<Record<string, any>[] | null>(null)
  const [loadingList, setLoadingList] = useState(false)
  const [saving, setSaving] = useState(false)
  const [typeActif, setTypeActif] = useState<TypeMateriel>('laptop')
  const [form, setForm] = useState<FormMateriel>(FORM_VIDE)

  const update = <K extends keyof FormMateriel>(key: K, value: FormMateriel[K]) =>
    setForm((current) => ({ ...current, [key]: value }))

  const load = async (id = employeId) => {
    if (!id) return
    setLoadingList(true)
    try {
      const data = await listMaterielEmploye(id)
      setList(Array.isArray(data) ? data : [])
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur de chargement du matériel"))
    } finally {
      setLoadingList(false)
    }
  }

  const choisirModele = (m: ModeleMateriel) => {
    const attribution = form.date_attribution || aujourdHui()
    setForm((current) => ({
      ...current,
      type_materiel: m.type_materiel,
      modele: m.modele,
      date_attribution: attribution,
      date_fin_garantie: m.garantie_mois
        ? ajouterMois(attribution, m.garantie_mois)
        : '',
    }))
  }

  const modelesDuType = useMemo(
    () => CATALOGUE_MATERIEL.filter((m) => m.type_materiel === typeActif),
    [typeActif],
  )

  const compteurs = useMemo(() => {
    const items = list ?? []
    return {
      total: items.length,
      attribues: items.filter((i) => i.statut === 'attribue').length,
      restitues: items.filter((i) => i.statut === 'restitue').length,
      garantiesExpirees: items.filter((i) => garantieExpiree(i.date_fin_garantie))
        .length,
    }
  }, [list])

  const submit = async () => {
    if (!employeId) {
      toast.error(tt("Sélectionnez un employé"))
      return
    }
    if (!form.modele.trim()) {
      toast.error(tt("Choisissez un modèle"))
      return
    }
    setSaving(true)
    try {
      const payload: Record<string, any> = {
        employe_id: employeId,
        type_materiel: form.type_materiel,
        statut: form.statut,
        date_attribution: form.date_attribution,
        modele: form.modele.trim(),
      }
      if (form.numero_serie) payload.numero_serie = form.numero_serie
      if (form.date_restitution) payload.date_restitution = form.date_restitution
      if (form.date_fin_garantie)
        payload.date_fin_garantie = form.date_fin_garantie

      await attribuerMateriel(payload)
      toast.success(tt("{{modele}} attribué", { modele: form.modele }))
      setForm({ ...FORM_VIDE, type_materiel: typeActif })
      await load()
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur lors de l'attribution"))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={tt("Gouvernance IT · Inventaire")}
        title={tt("Matériel attribué")}
        highlight=""
        subtitle={tt("Choisissez un employé, puis le matériel dans le catalogue : modèle, marque et garantie sont préremplis.")}
        glow="rgba(245,197,24,0.4)"
        icon={Laptop}
      />

      {/* ── Employé ──────────────────────────────────────────────────── */}
      <section className="panel animate-slide-up p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <Field label={tt("Employé")}>
            <EmployeSelect
              value={employeId}
              onChange={(id) => {
                setEmployeId(id)
                setList(null)
              }}
            />
          </Field>
          <Button
            variant="accent"
            size="md"
            onClick={() => load()}
            loading={loadingList}
            disabled={!employeId}
          >
            <Search className="h-3.5 w-3.5" />{tt("Voir son matériel")}</Button>
        </div>

        {list && list.length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-ink-150 pt-4 sm:grid-cols-4">
            <Compteur libelle="Équipements" valeur={compteurs.total} fort />
            <Compteur libelle="En cours" valeur={compteurs.attribues} />
            <Compteur libelle="Restitués" valeur={compteurs.restitues} />
            <Compteur
              libelle="Garanties expirées"
              valeur={compteurs.garantiesExpirees}
              alerte={compteurs.garantiesExpirees > 0}
            />
          </div>
        )}
      </section>

      {/* ── Attribution ──────────────────────────────────────────────── */}
      <section className="panel animate-slide-up p-6 lg:p-7">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent-400 text-ink-900 shadow-raise">
            <Laptop className="h-4 w-4" strokeWidth={2.4} />
          </div>
          <div className="section-rule mb-0 flex-1 pb-3">
            <div className="label-micro mb-1">{tt("Inventaire")}</div>
            <h2 className="section-title text-2xl">{tt("Attribuer du matériel")}</h2>
          </div>
        </div>

        {/* Type */}
        <div
          role="tablist"
          aria-label={tt("Type de matériel")}
          className="flex flex-wrap items-center gap-1.5"
        >
          {TYPES_MATERIEL.map((t) => {
            const Icone = ICONES_TYPE[t.valeur]
            const actif = typeActif === t.valeur
            return (
              <button
                key={t.valeur}
                type="button"
                role="tab"
                aria-selected={actif}
                onClick={() => {
                  setTypeActif(t.valeur)
                  update('type_materiel', t.valeur)
                }}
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

        {/* Modèles sélectionnables */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {modelesDuType.map((m) => {
            const actif = form.modele === m.modele
            const Icone = ICONES_TYPE[m.type_materiel]
            return (
              <button
                key={m.modele}
                type="button"
                aria-pressed={actif}
                onClick={() => choisirModele(m)}
                className={`flex items-start gap-3 rounded-xl border bg-paper p-3 text-start shadow-flat transition-[transform,box-shadow,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-0.5 hover:shadow-raise focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400 ${
                  actif ? 'border-accent-400 shadow-raise' : 'border-ink-200/70'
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
                    {m.garantie_mois
                      ? tt("Garantie {{garantie_mois}} mois", { garantie_mois: m.garantie_mois })
                      : tt("Sans garantie")}
                  </span>
                </span>
              </button>
            )
          })}
        </div>

        {/* Détails */}
        <div className="mt-6 grid grid-cols-1 gap-x-6 gap-y-5 border-t border-ink-150 pt-5 sm:grid-cols-3">
          <Field label={tt("Modèle")} hint={tt("Modifiable si absent du catalogue")}>
            <Input
              value={form.modele}
              onChange={(event) => update('modele', event.target.value)}
              placeholder={tt("Sélectionnez un modèle ci-dessus")}
            />
          </Field>

          <Field label={tt("Numéro de série")} hint={tt("Inscrit sous l'appareil")}>
            <Input
              value={form.numero_serie}
              onChange={(event) => update('numero_serie', event.target.value)}
              placeholder={tt("Facultatif")}
            />
          </Field>

          <Field label={tt("Statut")}>
            <div
              role="radiogroup"
              aria-label={tt("Statut du matériel")}
              className="flex h-10 items-center gap-1 rounded-md border border-ink-200 bg-white p-1 shadow-flat"
            >
              {STATUTS_MATERIEL.map((s) => (
                <button
                  key={s.valeur}
                  type="button"
                  role="radio"
                  aria-checked={form.statut === s.valeur}
                  onClick={() => update('statut', s.valeur)}
                  className={`h-full flex-1 rounded px-1 text-[11px] font-semibold transition-colors duration-150 ease-out ${
                    form.statut === s.valeur
                      ? 'bg-ink-900 text-white'
                      : 'text-ink-600 hover:text-ink-900'
                  }`}
                >
                  {s.libelle}
                </button>
              ))}
            </div>
          </Field>

          <Field label={tt("Date d'attribution")}>
            <Input
              type="date"
              value={form.date_attribution}
              onChange={(event) => update('date_attribution', event.target.value)}
            />
            <button
              type="button"
              onClick={() => update('date_attribution', aujourdHui())}
              className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-ink-600 hover:text-ink-900"
            >
              <CalendarDays className="h-3 w-3" />{tt("Aujourd'hui")}</button>
          </Field>

          <Field label={tt("Fin de garantie")}>
            <Select
              value=""
              onChange={(event) => {
                const mois = Number(event.target.value)
                if (!mois) return
                update(
                  'date_fin_garantie',
                  ajouterMois(form.date_attribution || aujourdHui(), mois),
                )
              }}
            >
              <option value="">{tt("Calculer depuis l'attribution…")}</option>
              <option value="12">{tt("1 an")}</option>
              <option value="24">{tt("2 ans")}</option>
              <option value="36">{tt("3 ans")}</option>
            </Select>
            <Input
              className="mt-2"
              type="date"
              value={form.date_fin_garantie}
              onChange={(event) =>
                update('date_fin_garantie', event.target.value)
              }
            />
          </Field>

          <Field
            label={tt("Date de restitution")}
            hint={tt("À renseigner au départ de l'employé")}
          >
            <Input
              type="date"
              value={form.date_restitution}
              onChange={(event) => update('date_restitution', event.target.value)}
            />
          </Field>
        </div>

        <div className="mt-6 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setForm({ ...FORM_VIDE, type_materiel: typeActif })}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-500 hover:text-ink-900"
          >
            <RotateCcw className="h-3.5 w-3.5" />{tt("Réinitialiser")}</button>
          <Button
            variant="accent"
            size="md"
            loading={saving}
            onClick={submit}
            disabled={!employeId || !form.modele}
          >
            <Save className="h-3.5 w-3.5" />{tt("Attribuer")}</Button>
        </div>
      </section>

      {/* ── Inventaire ───────────────────────────────────────────────── */}
      {loadingList ? (
        <div className="panel flex items-center justify-center py-10">
          <Spinner />
        </div>
      ) : list === null ? (
        <EmptyState
          icon={Laptop}
          title={tt("Aucun matériel affiché")}
          text={tt("Sélectionnez un employé puis cliquez sur « Voir son matériel ».")}
        />
      ) : list.length === 0 ? (
        <EmptyState
          icon={Laptop}
          title={tt("Aucun matériel")}
          text={tt("Cet employé n'a encore aucun équipement attribué.")}
        />
      ) : (
        <section className="grid animate-slide-up grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {list.map((item) => (
            <MaterielCard key={String(item.id)} item={item} />
          ))}
        </section>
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
  valeur: number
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

export function MaterielCard({ item }: { item: Record<string, any> }) {
  const type = (String(item.type_materiel || 'autre') as TypeMateriel) || 'autre'
  const Icone = ICONES_TYPE[type] ?? Package
  const marque = marqueDepuisModele(item.modele)
  const statut = String(item.statut || '')
  const tonStatut =
    STATUTS_MATERIEL.find((s) => s.valeur === statut)?.ton ?? 'neutre'
  const expiree = garantieExpiree(item.date_fin_garantie)

  return (
    <article className="panel flex flex-col p-4">
      <div className="flex items-start gap-3">
        {marque ? (
          <img
            src={logoMarqueSrc(marque.slug, marque.couleur)}
            alt=""
            aria-hidden="true"
            className="h-10 w-10 shrink-0 rounded-lg bg-ink-50 object-contain p-2"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-ink-100 text-ink-700"
          >
            <Icone className="h-4 w-4" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold text-ink-900">
            {String(item.modele || libelleTypeMateriel(type))}
          </h3>
          <p className="mt-0.5 truncate font-mono text-[11px] text-ink-500">
            {String(item.numero_serie || 'Sans numéro de série')}
          </p>
        </div>
        <span
          className={
            tonStatut === 'success'
              ? 'tag-success shrink-0'
              : tonStatut === 'danger'
                ? 'tag-danger shrink-0'
                : 'tag shrink-0'
          }
        >
          {libelleStatutMateriel(statut)}
        </span>
      </div>

      <dl className="mt-4 space-y-1.5 text-[12px]">
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-ink-500">{tt("Type")}</dt>
          <dd className="font-semibold text-ink-800">
            {libelleTypeMateriel(type)}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-ink-500">{tt("Attribué le")}</dt>
          <dd className="font-semibold text-ink-800">
            {dateLisible(item.date_attribution)}
          </dd>
        </div>
        {item.date_restitution && (
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-ink-500">{tt("Restitué le")}</dt>
            <dd className="font-semibold text-ink-800">
              {dateLisible(item.date_restitution)}
            </dd>
          </div>
        )}
      </dl>

      <div className="mt-auto pt-4">
        {item.date_fin_garantie ? (
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${
              expiree ? 'text-red-600' : 'text-ink-700'
            }`}
          >
            {expiree ? (
              <ShieldAlert className="h-3.5 w-3.5" />
            ) : (
              <ShieldCheck className="h-3.5 w-3.5" />
            )}
            {expiree
              ? tt("Garantie expirée le {{dateLisible}}", { dateLisible: dateLisible(item.date_fin_garantie) })
              : tt("Sous garantie jusqu'au {{dateLisible}}", { dateLisible: dateLisible(item.date_fin_garantie) })}
          </span>
        ) : (
          <span className="text-[11px] text-ink-500">{tt("Garantie non suivie")}</span>
        )}
      </div>
    </article>
  )
}