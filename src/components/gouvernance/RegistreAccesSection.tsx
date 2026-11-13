import React, { useEffect, useState } from 'react'
import {
  ClipboardList,
  RefreshCw,
  Laptop,
  UserX,
  CheckCircle2,
  ListChecks,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Field'
import { LoadingBlock, Spinner } from '@/components/ui/Spinner'
import { PageHeader, EmptyState } from '@/components/Helper'
import { EmployeSelect } from './EmployeSelect'
import {
  getRegistreAccesEmploye,
  listMaterielEmploye,
  getAccesOrphelins,
  genererChecklistOffboarding,
  completerTacheOffboarding,
  type RegistreAccesEmployeItem,
  type AccesOrphelinItem,
} from '@/lib/api/gouvernance_and_bank'
import { tt } from '@/i18n/translate';

/* Backend seul :
   - GET  /api/gouvernance/employes/{id}/acces      → registre d'accès
   - GET  /api/gouvernance/employes/{id}/materiel   → matériel attribué
   - POST /api/gouvernance/employes/{id}/offboarding
   - POST /api/gouvernance/offboarding/{tache_id}/complete?preuve=...
   - GET  /api/gouvernance/acces-orphelins          → registre RH
   Les filtres (statut, niveau, catégorie) sont alimentés par les valeurs
   réellement présentes dans la réponse — pas de liste codée en dur.
   Les tâches d'offboarding sont rendues génériquement : le backend renvoie
   des objets libres, on n'impose aucun schéma côté front. */

function libelleTache(t: Record<string, any>): string {
  return String(t.libelle ?? t.titre ?? t.description ?? t.action ?? t.nom ?? t.id ?? '—')
}

export function RegistreAccesSection({ embedded = false }: { embedded?: boolean } = {}) {
  const [employeId, setEmployeId] = useState('')
  const [acces, setAcces] = useState<RegistreAccesEmployeItem[]>([])
  const [materiel, setMateriel] = useState<Record<string, any>[]>([])
  const [taches, setTaches] = useState<Record<string, any>[]>([])
  const [orphelins, setOrphelins] = useState<AccesOrphelinItem[]>([])
  const [loadingEmploye, setLoadingEmploye] = useState(false)
  const [loadingOrphelins, setLoadingOrphelins] = useState(true)
  const [busyTache, setBusyTache] = useState('')
  const [preuve, setPreuve] = useState<Record<string, string>>({})
  const [statutFiltre, setStatutFiltre] = useState('')

  const loadOrphelins = async () => {
    setLoadingOrphelins(true)
    try {
      const data = await getAccesOrphelins()
      setOrphelins(Array.isArray(data) ? data : [])
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur de chargement des accès orphelins"))
    } finally {
      setLoadingOrphelins(false)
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
      setTaches([])
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur de chargement du registre"))
    } finally {
      setLoadingEmploye(false)
    }
  }

  useEffect(() => {
    loadOrphelins()
  }, [])

  useEffect(() => {
    loadEmploye(employeId)
    setStatutFiltre('')
  }, [employeId])

  const genererChecklist = async () => {
    if (!employeId) return
    setLoadingEmploye(true)
    try {
      const data = await genererChecklistOffboarding(employeId)
      setTaches(Array.isArray(data) ? data : [])
      toast.success(tt("Checklist générée"))
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur de génération de la checklist"))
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
      toast.success(tt("Tâche complétée"))
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur de complétion de la tâche"))
    } finally {
      setBusyTache('')
    }
  }

  const statuts = Array.from(new Set(acces.map((a) => a.statut))).filter(Boolean)
  const accesAffiches = statutFiltre
    ? acces.filter((a) => a.statut === statutFiltre)
    : acces

  return (
    <div className="space-y-6">
      {!embedded && (
        <PageHeader
          eyebrow={tt("Gouvernance IT · Registre")}
          title={tt("Registre des accès")}
          highlight=""
          subtitle={tt("Accès, matériel et offboarding d'un employé, tels qu'enregistrés .")}
          glow="rgba(245,197,24,0.4)"
          icon={ClipboardList}
          actions={
            <Button
              variant="outline"
              size="md"
              onClick={() => {
                loadOrphelins()
                loadEmploye(employeId)
              }}
              disabled={loadingEmploye || loadingOrphelins}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  loadingEmploye || loadingOrphelins ? 'animate-spin' : ''
                }`}
              />{tt("Rafraîchir")}</Button>
          }
        />
      )}

      {/* ── Sélection ─────────────────────────────────────────────── */}
      <section className="panel p-4 animate-slide-up">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-end">
          <div className="space-y-1.5">
            <span className="label-micro">{tt("Employé")}</span>
            <EmployeSelect value={employeId} onChange={setEmployeId} />
          </div>
          <div className="space-y-1.5">
            <span className="label-micro">{tt("Statut de l'accès")}</span>
            <Select
              value={statutFiltre}
              onChange={(event) => setStatutFiltre(event.target.value)}
              disabled={!acces.length}
            >
              <option value="">{tt("— Tous les statuts —")}</option>
              {statuts.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </div>
          <Button
            variant="outline"
            size="md"
            onClick={genererChecklist}
            disabled={!employeId || loadingEmploye}
          >
            <ListChecks className="h-3.5 w-3.5" />{tt("Générer la checklist d'offboarding")}</Button>
        </div>
      </section>

      {!employeId ? (
        <EmptyState
          icon={ClipboardList}
          title={tt("Aucun employé sélectionné")}
          text={tt("Choisissez un employé pour afficher son registre d'accès et son matériel.")}
        />
      ) : loadingEmploye ? (
        <LoadingBlock label={tt("Chargement du registre…")} />
      ) : (
        <>
          {/* ── Accès ─────────────────────────────────────────────── */}
          <section className="panel overflow-hidden animate-slide-up">
            <div className="px-4 py-3 border-b border-ink-150">
              <span className="label-micro">{tt("Accès ({{length}})", { length: accesAffiches.length })}</span>
            </div>
            {accesAffiches.length === 0 ? (
              <p className="px-4 py-6 text-sm text-ink-700">{tt("Aucun accès renvoyé pour cet employé.")}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-ink-50/60 border-b-2 border-ink-200">
                      <th className="text-start px-4 py-2.5 label-micro">{tt("Outil")}</th>
                      <th className="text-start px-4 py-2.5 label-micro">{tt("Catégorie")}</th>
                      <th className="text-start px-4 py-2.5 label-micro">{tt("Niveau")}</th>
                      <th className="text-start px-4 py-2.5 label-micro">{tt("Statut")}</th>
                      <th className="text-start px-4 py-2.5 label-micro">{tt("Octroi")}</th>
                      <th className="text-start px-4 py-2.5 label-micro">{tt("Révocation")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {accesAffiches.map((a) => (
                      <tr
                        key={a.acces_id}
                        className="border-b border-ink-150 last:border-b-0"
                      >
                        <td className="px-4 py-2.5 font-semibold text-ink-900">
                          {a.outil_nom}
                        </td>
                        <td className="px-4 py-2.5 text-ink-800">
                          {a.outil_categorie}
                        </td>
                        <td className="px-4 py-2.5">
                          <span className="tag">{a.niveau_acces}</span>
                        </td>
                        <td className="px-4 py-2.5">
                          <span
                            className={
                              a.date_revocation ? 'tag' : 'tag-danger'
                            }
                          >
                            {a.statut}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 font-mono text-ink-800">
                          {a.date_octroi}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-ink-800">
                          {a.date_revocation || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* ── Matériel ──────────────────────────────────────────── */}
          <section className="panel overflow-hidden animate-slide-up">
            <div className="px-4 py-3 border-b border-ink-150 flex items-center gap-2">
              <Laptop className="h-4 w-4 text-ink-700" />
              <span className="label-micro">{tt("Matériel ({{length}})", { length: materiel.length })}</span>
            </div>
            {materiel.length === 0 ? (
              <p className="px-4 py-6 text-sm text-ink-700">{tt("Aucun matériel attribué renvoyé .")}</p>
            ) : (
              <ul className="divide-y divide-ink-150">
                {materiel.map((m, i) => (
                  <li key={String(m.id ?? i)} className="px-4 py-3">
                    <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-1.5">
                      {Object.entries(m).map(([k, v]) => (
                        <div
                          key={k}
                          className="flex items-baseline justify-between gap-3"
                        >
                          <dt className="label-micro">{k}</dt>
                          <dd className="text-sm text-ink-900 font-mono text-end break-all">
                            {v === null || v === undefined
                              ? '—'
                              : typeof v === 'boolean'
                                ? v
                                  ? 'oui'
                                  : 'non'
                                : typeof v === 'object'
                                  ? JSON.stringify(v)
                                  : String(v)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* ── Offboarding ───────────────────────────────────────── */}
          {taches.length > 0 && (
            <section className="panel overflow-hidden animate-slide-up">
              <div className="px-4 py-3 border-b border-ink-150 flex items-center gap-2">
                <ListChecks className="h-4 w-4 text-ink-700" />
                <span className="label-micro">{tt("Checklist d'offboarding ({{length}})", { length: taches.length })}</span>
              </div>
              <ul className="divide-y divide-ink-150">
                {taches.map((t, i) => {
                  const id = String(t.id ?? '')
                  const statut = String(t.statut ?? '')
                  return (
                    <li
                      key={id || i}
                      className="px-4 py-3 flex flex-wrap items-center gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-ink-900 truncate">
                          {libelleTache(t)}
                        </p>
                        {statut && (
                          <span className="tag mt-1 inline-block">{statut}</span>
                        )}
                      </div>
                      {id && (
                        <>
                          <Input
                            value={preuve[id] || ''}
                            onChange={(event) =>
                              setPreuve((p) => ({ ...p, [id]: event.target.value }))
                            }
                            placeholder={tt("Preuve (optionnel)")}
                            className="w-full sm:w-56"
                          />
                          <Button
                            variant="outline"
                            size="md"
                            onClick={() => completer(id)}
                            disabled={busyTache === id}
                          >
                            {busyTache === id ? (
                              <Spinner />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            )}{tt("Compléter")}</Button>
                        </>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
        </>
      )}

      {/* ── Accès orphelins (registre RH, global) ─────────────────── */}
      <section className="panel overflow-hidden animate-slide-up">
        <div className="px-4 py-3 border-b border-ink-150 flex items-center gap-2">
          <UserX className="h-4 w-4 text-ink-700" />
          <span className="label-micro">{tt("Accès orphelins · registre RH ({{length}})", { length: orphelins.length })}</span>
        </div>
        {loadingOrphelins ? (
          <div className="px-4 py-6">
            <Spinner />
          </div>
        ) : orphelins.length === 0 ? (
          <p className="px-4 py-6 text-sm text-ink-700">{tt("Aucun accès orphelin renvoyé .")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-ink-50/60 border-b-2 border-ink-200">
                  <th className="text-start px-4 py-2.5 label-micro">{tt("Employé")}</th>
                  <th className="text-start px-4 py-2.5 label-micro">{tt("Outil")}</th>
                  <th className="text-start px-4 py-2.5 label-micro">{tt("Octroi")}</th>
                  <th className="text-start px-4 py-2.5 label-micro"> </th>
                </tr>
              </thead>
              <tbody>
                {orphelins.map((o) => (
                  <tr
                    key={o.acces_id}
                    className="border-b border-ink-150 last:border-b-0"
                  >
                    <td className="px-4 py-2.5 font-semibold text-ink-900">
                      {o.employe_nom}
                    </td>
                    <td className="px-4 py-2.5 text-ink-800">{o.outil_nom}</td>
                    <td className="px-4 py-2.5 font-mono text-ink-800">
                      {o.date_octroi}
                    </td>
                    <td className="px-4 py-2.5 text-end">
                      <Button
                        variant="outline"
                        size="md"
                        onClick={() => setEmployeId(o.employe_id)}
                      >{tt("Ouvrir le registre")}</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}