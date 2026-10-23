import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  FileWarning,
  Plus,
  RefreshCw,
  Clock,
  Send,
  Search,
  Scale,
  CheckCircle2,
  XCircle,
  Gavel,
} from 'lucide-react'
import toast from 'react-hot-toast'

import {
  discDemandesList,
  discDemandeCreer,
  discDemandeDetail,
  discDemandeDecider,
  discDemandesMarquerIgnorees,
  type DemandeRH,
  type CreerDemandeRHPayload,
  type DeciderSuitePayload,
  type SanctionData,
} from '@/lib/api_routes/displinaire_api'
import { getEmployes } from '@/lib/api_routes/emp_api'

import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Field } from '@/components/ui/Field'
import { LoadingBlock, Spinner } from '@/components/ui/Spinner'

import {
  shortDate,
  currentPeriode,
  demandeTypeLabel,
  TYPES_DEMANDE,
  STATUTS_DEMANDE,
  PageHeader,
  DetailBlock,
  EmptyState,
  ModalShell,
} from '@/components/Helper'

/* ⚠️ Source unique : exportez SanctionFields et normalizeSanction depuis SanctionsPage.tsx
   (ajoutez le mot-clé `export` devant leurs déclarations là-bas). */
import { SanctionFields, normalizeSanction } from '@/components/Sanction'

/* ════════════════════════════════════════════════════════════════════════
   2) DEMANDES RH
   ════════════════════════════════════════════════════════════════════════ */

export function DemandesSection() {
  const [loading, setLoading] = useState(true)
  const [rows, setRows] = useState<DemandeRH[]>([])
  const [statut, setStatut] = useState('')
  const [typeDemande, setTypeDemande] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [detail, setDetail] = useState<DemandeRH | null>(null)
  const [decideTarget, setDecideTarget] = useState<DemandeRH | null>(null)
  const [marking, setMarking] = useState(false)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const r = await discDemandesList({
        statut: statut || undefined,
        type_demande: typeDemande || undefined,
      })
      setRows(Array.isArray(r) ? r : [])
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur de chargement')
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [statut, typeDemande])

  useEffect(() => {
    refresh()
  }, [refresh])

  const handleMarkIgnored = async () => {
    setMarking(true)
    try {
      const res = await discDemandesMarquerIgnorees()
      toast.success(`${res.demandes_marquees_ignorees} demande(s) marquée(s) ignorée(s)`)
      await refresh()
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur')
    } finally {
      setMarking(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Disciplinaire · Demandes RH"
        title="Demandes"
        highlight="formelles"
        subtitle="Justifications, explications, avertissements et mises en demeure adressés aux employés."
        glow="rgba(245,158,11,0.45)"
        icon={FileWarning}
        actions={
          <>
            <Button onClick={handleMarkIgnored} disabled={marking} className="btn-outline">
              {marking ? (
                <Spinner className="h-4 w-4" />
              ) : (
                <Clock className="h-4 w-4" strokeWidth={2.6} />
              )}
              Marquer ignorées
            </Button>
            <Button onClick={() => setShowCreate(true)} className="btn-accent">
              <Plus className="h-4 w-4" strokeWidth={2.6} /> Nouvelle demande
            </Button>
          </>
        }
      />

      <section className="panel p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end animate-slide-up">
        <Field label="Statut" className="sm:w-[200px]">
          <select
            value={statut}
            onChange={(e) => setStatut(e.target.value)}
            className="input-base"
          >
            {STATUTS_DEMANDE.map((v) => (
              <option key={v} value={v}>
                {v === '' ? '— Tous —' : v}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Type" className="sm:w-[240px]">
          <select
            value={typeDemande}
            onChange={(e) => setTypeDemande(e.target.value)}
            className="input-base"
          >
            <option value="">— Tous —</option>
            {TYPES_DEMANDE.map((t) => (
              <option key={t.v} value={t.v}>
                {t.l}
              </option>
            ))}
          </select>
        </Field>

        <Button onClick={refresh} disabled={loading} className="btn-outline">
          {loading ? (
            <Spinner className="h-4 w-4" />
          ) : (
            <RefreshCw className="h-4 w-4" strokeWidth={2.6} />
          )}
          Actualiser
        </Button>
      </section>

      {loading ? (
        <LoadingBlock label="Chargement des demandes…" />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={FileWarning}
          title="Aucune demande"
          text="Aucune demande ne correspond aux filtres."
        />
      ) : (
        <div className="panel overflow-hidden animate-slide-up">
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Objet</th>
                  <th>Statut</th>
                  <th>Échéance</th>
                  <th>Créée le</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} data-ctx="demande" data-id={r.id} data-label={r.objet ?? ''}>
                    <td>
                      <span className="tag">{demandeTypeLabel(r.type_demande)}</span>
                    </td>
                    <td className="font-medium max-w-[280px] truncate">{r.objet || '—'}</td>
                    <td>
                      <DemandeStatutBadge statut={r.statut} />
                    </td>
                    <td className="text-[12px] text-ink-500">
                      {shortDate(r.date_limite_reponse)}
                    </td>
                    <td className="text-[12px] text-ink-500">{shortDate(r.created_at)}</td>
                    <td className="text-right whitespace-nowrap">
                      <button
                        onClick={() => setDetail(r)}
                        className="text-[11px] font-semibold text-ink-700 hover:text-ink-900 underline-offset-4 decoration-accent-500 decoration-2 hover:underline mr-3"
                      >
                        Détail
                      </button>
                      {(r.statut === 'en_attente' ||
                        r.statut === 'repondu' ||
                        r.statut === 'ignore') && (
                        <button
                          onClick={() => setDecideTarget(r)}
                          className="text-[11px] font-semibold text-accent-700 hover:text-accent-800 underline-offset-4 decoration-accent-500 decoration-2 hover:underline"
                        >
                          Décider
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showCreate && (
        <CreerDemandeModal
          onClose={() => setShowCreate(false)}
          onSaved={async () => {
            setShowCreate(false)
            await refresh()
          }}
        />
      )}

      {detail && <DemandeDetailModal demande={detail} onClose={() => setDetail(null)} />}

      {decideTarget && (
        <DeciderDemandeModal
          demande={decideTarget}
          onClose={() => setDecideTarget(null)}
          onSaved={async () => {
            setDecideTarget(null)
            await refresh()
          }}
        />
      )}
    </div>
  )
}

function DemandeStatutBadge({ statut }: { statut: string }) {
  if (statut === 'cloture') return <span className="tag-success">Clôturé</span>
  if (statut === 'repondu') return <span className="tag-accent">Répondu</span>
  if (statut === 'en_attente') return <span className="tag">En attente</span>
  if (statut === 'action_rh') return <span className="tag-accent">Action RH</span>
  if (statut === 'ignore') return <span className="tag-danger">Ignoré</span>
  return <span className="tag">{statut}</span>
}

function CreerDemandeModal({
  onClose,
  onSaved,
}: {
  onClose: () => void
  onSaved: () => void | Promise<void>
}) {
  const [employes, setEmployes] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [busy, setBusy] = useState(false)
  const [data, setData] = useState<CreerDemandeRHPayload>({
    employe_id: '',
    type_demande: 'justification_absence',
    objet: '',
    message: '',
    delai_reponse_jours: 3,
    notifie_email: true,
  })

  const set = (k: keyof CreerDemandeRHPayload, v: any) =>
    setData((d) => ({
      ...d,
      [k]: v,
    }))

  useEffect(() => {
    ;(async () => {
      try {
        const e = await getEmployes(true)
        setEmployes(Array.isArray(e) ? e : [])
      } catch (e: any) {
        toast.error(e?.message ?? 'Erreur chargement employés')
      }
    })()
  }, [])

  const filtered = useMemo(() => {
    const s = search.toLowerCase().trim()
    const base = employes
    if (!s) return base.slice(0, 50)
    return base
      .filter((e: any) =>
        `${e.nom ?? ''} ${e.prenom ?? ''} ${e.matricule ?? ''}`.toLowerCase().includes(s),
      )
      .slice(0, 50)
  }, [employes, search])

  const handleSave = async () => {
    if (!data.employe_id) {
      toast.error('Sélectionne un employé')
      return
    }
    if (!data.objet.trim()) {
      toast.error('Objet obligatoire')
      return
    }
    if (!data.message.trim()) {
      toast.error('Message obligatoire')
      return
    }
    setBusy(true)
    try {
      await discDemandeCreer(data)
      toast.success('Demande créée')
      await onSaved()
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur création')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ModalShell
      onClose={onClose}
      icon={Send}
      eyebrow="Nouvelle demande"
      title="Demande RH → employé"
      footer={
        <>
          <Button onClick={onClose} className="btn-ghost">
            Annuler
          </Button>
          <Button onClick={handleSave} disabled={busy} className="btn-primary">
            {busy ? (
              <Spinner className="h-4 w-4" />
            ) : (
              <Send className="h-4 w-4" strokeWidth={2.6} />
            )}{' '}
            Envoyer
          </Button>
        </>
      }
    >
      <Field label="Employé concerné *">
        <div className="relative mb-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Nom, prénom, matricule…"
            className="pl-9"
          />
        </div>
        <div className="max-h-[180px] overflow-y-auto rounded-md border border-ink-200 bg-white p-1.5 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-4 text-center text-sm text-ink-500">Aucun employé</div>
          ) : (
            filtered.map((e: any) => {
              const active = data.employe_id === e.id
              return (
                <button
                  key={e.id}
                  onClick={() => set('employe_id', e.id)}
                  className="w-full text-left p-2 rounded-md border transition-all flex items-center gap-2.5"
                  style={{
                    borderColor: active ? '#F5C518' : '#D9D6C6',
                    background: active
                      ? 'linear-gradient(180deg, #FFFDF2 0%, #FFF8D6 100%)'
                      : '#FFFFFF',
                  }}
                >
                  <span className="h-8 w-8 shrink-0 rounded-md bg-ink-100 border border-ink-200 flex items-center justify-center font-mono text-[11px] font-bold text-ink-700">
                    {`${e.nom?.[0] ?? ''}${e.prenom?.[0] ?? ''}`.toUpperCase() || '?'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-ink-900">
                      {e.nom} {e.prenom}
                    </div>
                    <div className="font-mono text-[10px] text-ink-500">{e.matricule}</div>
                  </div>
                </button>
              )
            })
          )}
        </div>
      </Field>

      <Field label="Type de demande *">
        <select
          value={data.type_demande}
          onChange={(e) => set('type_demande', e.target.value)}
          className="input-base"
        >
          {TYPES_DEMANDE.map((t) => (
            <option key={t.v} value={t.v}>
              {t.l}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Objet *">
        <Input
          value={data.objet}
          onChange={(e) => set('objet', e.target.value)}
          placeholder="Ex : Absence non justifiée du 01/06/2026"
        />
      </Field>

      <Field label="Message *">
        <textarea
          value={data.message}
          onChange={(e) => set('message', e.target.value)}
          rows={4}
          className="input-base w-full"
          placeholder="Corps de la lettre adressée à l'employé…"
        />
      </Field>

      <Field label="Délai de réponse (jours ouvrés)">
        <Input
          type="number"
          min={1}
          max={30}
          value={data.delai_reponse_jours ?? 3}
          onChange={(e) =>
            set('delai_reponse_jours', e.target.value === '' ? 3 : Number(e.target.value))
          }
        />
      </Field>

      <label className="flex items-start gap-3 p-3 rounded-md border border-ink-200 bg-white shadow-flat cursor-pointer">
        <input
          type="checkbox"
          checked={!!data.notifie_email}
          onChange={(e) => set('notifie_email', e.target.checked)}
          className="mt-1 h-4 w-4 accent-accent-500"
        />
        <div>
          <div className="text-sm font-semibold text-ink-900">Notifier par email interne</div>
          <div className="text-[11px] text-ink-500">
            Un email est envoyé à l'employé à la création.
          </div>
        </div>
      </label>
    </ModalShell>
  )
}

function DemandeDetailModal({
  demande,
  onClose,
}: {
  demande: DemandeRH
  onClose: () => void
}) {
  const [full, setFull] = useState<DemandeRH | null>(demande)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoading(true)
      try {
        const d = await discDemandeDetail(demande.id)
        if (!cancelled) setFull(d)
      } catch {
        /* on garde la version liste */
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [demande.id])

  const d = full || demande

  return (
    <ModalShell
      onClose={onClose}
      icon={FileWarning}
      eyebrow={demandeTypeLabel(d.type_demande)}
      title={d.objet || 'Demande'}
      footer={
        <Button onClick={onClose} className="btn-ghost">
          Fermer
        </Button>
      }
    >
      {loading ? (
        <div className="py-8 flex justify-center">
          <Spinner />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <DemandeStatutBadge statut={d.statut} />
            <span className="tag">Échéance {shortDate(d.date_limite_reponse)}</span>
            <span className="tag">Créée le {shortDate(d.created_at)}</span>
          </div>

          <DetailBlock label="Message">{d.message || '—'}</DetailBlock>

          {d.contexte && Object.keys(d.contexte).length > 0 && (
            <DetailBlock label="Contexte">
              <pre className="font-mono text-[11px] leading-relaxed whitespace-pre-wrap">
                {JSON.stringify(d.contexte, null, 2)}
              </pre>
            </DetailBlock>
          )}

          {d.reponse_employe && (
            <DetailBlock label={`Réponse de l'employé · ${shortDate(d.date_reponse)}`}>
              {d.reponse_employe}
            </DetailBlock>
          )}

          {d.decision_rh && (
            <DetailBlock label="Décision RH">
              <div className="flex items-center gap-2 mb-1">
                <span className="tag-accent">{d.decision_rh}</span>
              </div>
              {d.note_decision_rh && (
                <div className="text-sm text-ink-700">{d.note_decision_rh}</div>
              )}
            </DetailBlock>
          )}
        </div>
      )}
    </ModalShell>
  )
}

function DeciderDemandeModal({
  demande,
  onClose,
  onSaved,
}: {
  demande: DemandeRH
  onClose: () => void
  onSaved: () => void | Promise<void>
}) {
  const [decision, setDecision] = useState<'sans_suite' | 'accepte' | 'sanction_appliquee'>(
    'sans_suite',
  )
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [sanction, setSanction] = useState<SanctionData>({
    type_sanction: 'avertissement_ecrit',
    libelle: '',
    motif: '',
    periode_paie: currentPeriode(),
    mode_retenue: '',
    effet_paie: false,
    effet_planning: false,
  })

  const handleSave = async () => {
    const payload: DeciderSuitePayload = {
      decision,
      note_decision: note || null,
    }
    if (decision === 'sanction_appliquee') {
      if (!sanction.libelle.trim()) {
        toast.error('Libellé de la sanction obligatoire')
        return
      }
      payload.sanction_data = normalizeSanction(sanction)
    }
    setBusy(true)
    try {
      await discDemandeDecider(demande.id, payload)
      toast.success('Décision enregistrée')
      await onSaved()
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur décision')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ModalShell
      onClose={onClose}
      icon={Scale}
      eyebrow={`Décision · ${demandeTypeLabel(demande.type_demande)}`}
      title={demande.objet || 'Décision RH'}
      footer={
        <>
          <Button onClick={onClose} className="btn-ghost">
            Annuler
          </Button>
          <Button onClick={handleSave} disabled={busy} className="btn-primary">
            {busy ? (
              <Spinner className="h-4 w-4" />
            ) : (
              <CheckCircle2 className="h-4 w-4" strokeWidth={2.6} />
            )}{' '}
            Valider
          </Button>
        </>
      }
    >
      <Field label="Décision *">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <DecisionTile
            active={decision === 'sans_suite'}
            onClick={() => setDecision('sans_suite')}
            icon={XCircle}
            label="Sans suite"
          />
          <DecisionTile
            active={decision === 'accepte'}
            onClick={() => setDecision('accepte')}
            icon={CheckCircle2}
            label="Accepté"
          />
          <DecisionTile
            active={decision === 'sanction_appliquee'}
            onClick={() => setDecision('sanction_appliquee')}
            icon={Gavel}
            label="Sanction"
          />
        </div>
      </Field>

      <Field label="Note de décision">
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          className="input-base w-full"
          placeholder="Commentaire RH (optionnel)…"
        />
      </Field>

      {decision === 'sanction_appliquee' && (
        <div className="rounded-md border border-accent-300 bg-accent-50/40 p-4 space-y-4">
          <div className="label-micro flex items-center gap-1.5">
            <Gavel className="h-3 w-3 text-accent-600" /> Détail de la sanction
          </div>
          <SanctionFields value={sanction} onChange={setSanction} hideEmploye />
        </div>
      )}
    </ModalShell>
  )
}

function DecisionTile({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean
  onClick: () => void
  icon: any
  label: string
}) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center justify-center gap-2 h-11 rounded-md text-sm font-semibold transition-all border"
      style={{
        background: active
          ? 'linear-gradient(180deg, #FFFDF2 0%, #FFF8D6 100%)'
          : '#FFFFFF',
        borderColor: active ? '#F5C518' : '#D9D6C6',
        color: '#2F2D24',
        boxShadow: active ? '0 2px 8px -2px rgba(245,197,24,0.35)' : undefined,
      }}
    >
      <Icon className="h-4 w-4" strokeWidth={2.4} /> {label}
    </button>
  )
}