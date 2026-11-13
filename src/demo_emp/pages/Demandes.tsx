import React, { useEffect, useState, createContext, useContext, useCallback } from 'react'
import { Plus, X, FileText, Loader2, Send, Inbox, CheckCircle2 } from 'lucide-react'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

type Tab = 'envoyees' | 'recues'
type Tone = 'warn' | 'success' | 'danger' | 'accent' | 'neutral'

/* ═══════════════ TOAST (inline) ═══════════════ */
type Toast = { id: number; msg: string }
const ToastCtx = createContext<{ push: (m: string, t?: string) => void }>({ push: () => {} })
const useToast = () => useContext(ToastCtx)

function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const push = useCallback((msg: string) => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, msg }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2800)
  }, [])
  return (
    <ToastCtx.Provider value={{ push }}>
      {children}
      <div className="fixed bottom-4 end-4 z-50 flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg animate-slide-up"
          >
            <CheckCircle2 className="h-4 w-4 text-amber-400" />
            {t.msg}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

/* ═══════════════ PRIMITIVES (inline) ═══════════════ */
function Badge({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  const map: Record<Tone, string> = {
    warn: 'bg-amber-100 text-amber-800',
    success: 'bg-emerald-100 text-emerald-800',
    danger: 'bg-red-100 text-red-700',
    accent: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
    neutral: 'bg-stone-100 text-stone-600',
  }
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${map[tone]}`}>
      {label}
    </span>
  )
}

function EmptyState({ title, description, icon }: { title: string; description: string; icon: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-stone-100 text-stone-400">
        {icon}
      </div>
      <h3 className="font-semibold text-stone-800">{title}</h3>
      <p className="mt-1 max-w-xs text-sm text-stone-500">{description}</p>
    </div>
  )
}

function SkeletonList({ count, height }: { count: number; height: string }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={`w-full animate-pulse rounded-xl bg-stone-100 ${height}`} />
      ))}
    </div>
  )
}

/* ═══════════════ DONNÉES DÉMO ═══════════════ */
const DEMO_ENVOYEES: any[] = [
  {
    id: 'd1', type_demande: 'congé', statut: 'approuvé',
    date_debut: '2026-07-14', date_fin: '2026-07-25',
    description: tt("Congés d’été en famille."), reponse: 'Validé, bonnes vacances !',
  },
  {
    id: 'd2', type_demande: 'rtt', statut: 'en_attente',
    date_debut: '2026-06-20', date_fin: '2026-06-20',
    description: tt("Journée RTT pour rendez-vous personnel."),
  },
  {
    id: 'd3', type_demande: 'formation', statut: 'refusé',
    date_debut: '2026-09-01', date_fin: '2026-09-05',
    description: tt("Formation React avancée."), reponse: 'Budget formation épuisé pour ce trimestre.',
  },
]

const DEMO_RECUES = {
  total: 2, en_attente: 1,
  demandes: [
    {
      id: 'r1', statut: 'en_attente',
      objet: 'Justificatif d’absence', motif: 'Absence non justifiée du 12/05',
      date_limite: '2026-06-15', emetteur: 'Service RH',
      sanction_liee: { id: 's1', type: 'Avertissement', date: '2026-05-13', gravite: 'Légère' },
    },
    {
      id: 'r2', statut: 'cloture',
      objet: 'Mise à jour des coordonnées', motif: 'Vérification de l’adresse postale',
      emetteur: 'Service RH',
    },
  ],
}

/* ═══════════════ PAGE ═══════════════ */
export function Demandes() {
  const [tab, setTab] = useState<Tab>('envoyees')

  return (
    <ToastProvider>
      <div className="min-h-screen w-full bg-stone-50 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl">
          <header className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-stone-900">{tt("Demandes")}</h1>
            <p className="mt-1 text-sm text-stone-500">{tt("Vos demandes et celles reçues du RH")}</p>
          </header>

          <div className="mb-5 flex items-center gap-1 border-b border-stone-200">
            <TabButton active={tab === 'envoyees'} onClick={() => setTab('envoyees')} label={tt("Mes demandes")} />
            <TabButton active={tab === 'recues'} onClick={() => setTab('recues')} label={tt("Demandes du RH")} />
          </div>

          {tab === 'envoyees' ? <DemandesEnvoyees /> : <DemandesRecues />}
        </div>
      </div>
    </ToastProvider>
  )
}

function TabButton({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`relative px-4 py-2.5 text-sm font-semibold transition-colors ${active ? 'text-stone-900' : 'text-stone-500 hover:text-stone-700'}`}
    >
      {label}
      {active && (
        <span
          className="absolute start-0 end-0 -bottom-px h-0.5 rounded-full"
          style={{ background: 'linear-gradient(90deg, #F5C518 0%, #D9A60D 100%)' }}
        />
      )}
    </button>
  )
}

/* ─── TAB 1 — ENVOYÉES ─── */
function DemandesEnvoyees() {
  const toast = useToast()
  const [items, setItems] = useState<any[] | null>(null)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setItems(DEMO_ENVOYEES), 500)
    return () => clearTimeout(t)
  }, [])

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm text-stone-500">
          {items ? tt("{{count}} demande(s)", { count: items.length }) : ''}
        </span>
        {!creating && (
          <button onClick={() => setCreating(true)} className={BTN_ACCENT}>
            <Plus className="h-4 w-4" />{" "}{tt("Nouvelle demande")}</button>
        )}
      </div>

      {creating && (
        <DemandeForm
          onCancel={() => setCreating(false)}
          onSubmit={async (data) => {
            setItems((prev) => [{ id: `d${Date.now()}`, statut: 'en_attente', ...data }, ...(prev || [])])
            toast.push('Demande envoyée')
            setCreating(false)
          }}
        />
      )}

      {items === null ? (
        <SkeletonList count={3} height="h-24" />
      ) : items.length === 0 ? (
        <Panel>
          <EmptyState title={tt("Aucune demande")} description={tt("Vos congés, RTT et autres demandes apparaîtront ici.")} icon={<FileText className="h-7 w-7" />} />
        </Panel>
      ) : (
        <div className="space-y-3">
          {items.map((d, i) => (
            <DemandeCard key={d.id} d={d} delay={i * 50} />
          ))}
        </div>
      )}
    </div>
  )
}

function DemandeCard({ d, delay }: { d: any; delay: number }) {
  const approved = ['approuvé', 'approuve', 'approved'].includes(d.statut)
  const refused = ['refusé', 'refuse', 'refused'].includes(d.statut)
  const tone: Tone = d.statut === 'en_attente' ? 'warn' : approved ? 'success' : refused ? 'danger' : 'neutral'
  const label = d.statut === 'en_attente' ? 'En attente' : approved ? 'Approuvé' : refused ? 'Refusé' : d.statut

  return (
    <article className={`${PANEL} animate-slide-up p-5`} style={{ animationDelay: `${delay}ms`, animationFillMode: 'both' }}>
      <header className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-md bg-amber-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-amber-700 ring-1 ring-amber-200">
            {d.type_demande}
          </span>
          <Badge label={label} tone={tone} />
        </div>
        <span className="font-mono text-[11px] tabular-nums text-stone-500">
          {fmtD(d.date_debut)} → {fmtD(d.date_fin)}
        </span>
      </header>

      {d.description && <p className="text-sm leading-relaxed text-stone-700">{d.description}</p>}

      {d.reponse && (
        <div className="mt-4 rounded border-s-2 border-amber-400 bg-amber-50/60 p-3 text-sm text-stone-700">
          <div className={LABEL_MICRO}>{tt("Réponse RH")}</div>
          {d.reponse}
        </div>
      )}
    </article>
  )
}

function DemandeForm({ onCancel, onSubmit }: { onCancel: () => void; onSubmit: (d: any) => Promise<void> }) {
  const [type, setType] = useState('congé')
  const [description, setDescription] = useState('')
  const [dateDebut, setDateDebut] = useState('')
  const [dateFin, setDateFin] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const canSubmit = dateDebut && dateFin && !submitting

  const submit = async () => {
    if (!canSubmit) return
    setSubmitting(true)
    await onSubmit({ type_demande: type, description, date_debut: dateDebut, date_fin: dateFin })
    setSubmitting(false)
  }

  return (
    <div className="mb-5 animate-slide-up rounded-xl border border-amber-200 bg-amber-50/40 p-6">
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-amber-700" />
          <span className="text-xl font-bold text-stone-900">{tt("Nouvelle demande")}</span>
        </div>
        <button onClick={onCancel} className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label className={LABEL_BASE}>{tt("Type")}</label>
          <select value={type} onChange={(e) => setType(e.target.value)} className={INPUT}>
            <option value="congé">{tt("Congé")}</option>
            <option value="rtt">{tt("RTT")}</option>
            <option value="maladie">{tt("Maladie")}</option>
            <option value="formation">{tt("Formation")}</option>
            <option value="autre">{tt("Autre")}</option>
          </select>
        </div>
        <div>
          <label className={LABEL_BASE}>{tt("Date début")}</label>
          <input type="date" value={dateDebut} onChange={(e) => setDateDebut(e.target.value)} className={INPUT} />
        </div>
        <div>
          <label className={LABEL_BASE}>{tt("Date fin")}</label>
          <input type="date" value={dateFin} onChange={(e) => setDateFin(e.target.value)} className={INPUT} />
        </div>
      </div>

      <div className="mb-4">
        <label className={LABEL_BASE}>{tt("Description")}</label>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className={`${INPUT} h-auto py-2.5 leading-relaxed`} placeholder={tt("Précisez le motif…")} />
      </div>

      <div className="flex justify-end gap-2">
        <button onClick={onCancel} className={BTN_OUTLINE}>{tt("Annuler")}</button>
        <button onClick={submit} disabled={!canSubmit} className={BTN_ACCENT}>
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          {submitting ? tt("Envoi…") : tt("Envoyer")}
        </button>
      </div>
    </div>
  )
}

/* ─── TAB 2 — REÇUES ─── */
function DemandesRecues() {
  const [data, setData] = useState<any | null>(null)

  useEffect(() => {
    const t = setTimeout(() => setData(DEMO_RECUES), 500)
    return () => clearTimeout(t)
  }, [])

  if (data === null) return <SkeletonList count={3} height="h-28" />
  const demandes: any[] = data.demandes || []

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <span className="text-sm text-stone-500">{tt("{{count}} demande(s)", { count: data.total })}</span>
        {data.en_attente > 0 && <Badge label={tt("{{en_attente}} en attente", { en_attente: data.en_attente })} tone="warn" />}
      </div>

      {demandes.length === 0 ? (
        <Panel>
          <EmptyState title={tt("Aucune demande du RH")} description={tt("Les demandes que le RH vous adresse apparaîtront ici.")} icon={<Inbox className="h-7 w-7" />} />
        </Panel>
      ) : (
        <div className="space-y-3">
          {demandes.map((d, i) => (
            <DemandeRhCard key={d.id || i} d={d} delay={i * 50} />
          ))}
        </div>
      )}
    </div>
  )
}

function DemandeRhCard({ d, delay }: { d: any; delay: number }) {
  const toast = useToast()
  const [detail, setDetail] = useState<any | null>(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [answering, setAnswering] = useState(false)
  const [reponse, setReponse] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [statut, setStatut] = useState(d.statut)

  const tone: Tone =
    statut === 'en_attente' ? 'warn' : statut === 'repondu' ? 'accent' : statut === 'cloture' ? 'success' : statut === 'ignore' ? 'danger' : 'neutral'

  const toggleDetail = async () => {
    if (detail) return setDetail(null)
    setLoadingDetail(true)
    await new Promise((r) => setTimeout(r, 400))
    setDetail(d)
    setLoadingDetail(false)
  }

  const submitReponse = async () => {
    if (!reponse.trim()) return
    setSubmitting(true)
    await new Promise((r) => setTimeout(r, 500))
    toast.push('Réponse envoyée')
    setStatut('repondu')
    setAnswering(false)
    setReponse('')
    setSubmitting(false)
  }

  return (
    <article className={`${PANEL} animate-slide-up p-5`} style={{ animationDelay: `${delay}ms`, animationFillMode: 'both' }}>
      <header className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <FileText className="h-4 w-4 text-amber-700" />
          {statut && <Badge label={String(statut).replace(/_/g, ' ')} tone={tone} />}
        </div>
      </header>

      <KeyValues obj={d} exclude={['id', 'statut', 'created_at', 'updated_at', 'sanction_liee']} />

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {statut === 'en_attente' && !answering && (
          <button onClick={() => setAnswering(true)} className={BTN_ACCENT}>
            <Send className="h-4 w-4" />{" "}{tt("Répondre")}</button>
        )}
        <button onClick={toggleDetail} className={BTN_OUTLINE}>
          {loadingDetail ? <Loader2 className="h-4 w-4 animate-spin" /> : detail ? tt("Masquer le détail") : tt("Voir le détail")}
        </button>
      </div>

      {answering && (
        <div className="mt-4 animate-slide-up rounded border border-amber-200 bg-amber-50/40 p-4">
          <label className={LABEL_BASE}>{tt("Votre réponse")}</label>
          <textarea value={reponse} onChange={(e) => setReponse(e.target.value)} rows={3} className={`${INPUT} h-auto py-2.5 leading-relaxed`} placeholder={tt("Rédigez votre réponse…")} />
          <div className="mt-3 flex justify-end gap-2">
            <button onClick={() => { setAnswering(false); setReponse('') }} className={BTN_OUTLINE}>{tt("Annuler")}</button>
            <button onClick={submitReponse} disabled={!reponse.trim() || submitting} className={BTN_ACCENT}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {submitting ? tt("Envoi…") : tt("Envoyer")}
            </button>
          </div>
        </div>
      )}

      {detail && (
        <div className="mt-4 animate-fade-in rounded border border-stone-200 bg-stone-50 p-4">
          <div className={LABEL_MICRO + ' mb-2'}>{tt("Détail de la demande")}</div>
          <KeyValues obj={detail} exclude={['id', 'sanction_liee']} />
          {detail.sanction_liee && (
            <div className="mt-4 rounded border border-stone-200 bg-white p-3">
              <div className={LABEL_MICRO + ' mb-2'}>{tt("Sanction liée")}</div>
              <KeyValues obj={detail.sanction_liee} exclude={['id']} />
            </div>
          )}
        </div>
      )}
    </article>
  )
}

function Panel({ children }: { children: React.ReactNode }) {
  return <div className={PANEL}>{children}</div>
}

function KeyValues({ obj, exclude = [] }: { obj: any; exclude?: string[] }) {
  if (!obj || typeof obj !== 'object') return null
  const entries = Object.entries(obj).filter(
    ([k, v]) => !exclude.includes(k) && v !== null && v !== undefined && v !== '' && ['string', 'number', 'boolean'].includes(typeof v),
  )
  if (entries.length === 0) return null
  return (
    <div className="space-y-1.5">
      {entries.map(([k, v]) => (
        <div key={k} className="flex items-start gap-2 text-sm">
          <span className={`${LABEL_MICRO} min-w-[120px] shrink-0`}>{k.replace(/_/g, ' ')}</span>
          <span className="break-words text-stone-700">{String(v)}</span>
        </div>
      ))}
    </div>
  )
}

function fmtD(s?: string): string {
  if (!s) return '—'
  const d = new Date(s)
  if (isNaN(d.getTime())) return s
  return d.toLocaleDateString(appLocale(), { day: '2-digit', month: 'short' })
}

/* ═══════════════ CLASSES PARTAGÉES ═══════════════ */
const PANEL = 'rounded-xl border border-stone-200 bg-white shadow-sm transition-shadow hover:shadow-md'
const BTN_ACCENT = 'inline-flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-stone-900 transition-colors hover:bg-amber-500 disabled:cursor-not-allowed disabled:opacity-50'
const BTN_OUTLINE = 'inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-50'
const INPUT = 'mt-1.5 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none transition-colors focus:border-amber-400 focus:ring-2 focus:ring-amber-100'
const LABEL_BASE = 'block text-xs font-semibold text-stone-600'
const LABEL_MICRO = 'text-[10px] font-bold uppercase tracking-wider text-stone-400'