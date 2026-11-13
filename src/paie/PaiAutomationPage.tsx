import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft, Plus, Pencil, Trash2, Play, Pause, X, Save, Calendar, Clock,
  Sparkles, Zap, FileSpreadsheet, BarChart3, Users2, Mail, ChevronDown,
  CheckCircle2, AlertCircle, FilePlus2, History, Filter, Send, CalendarClock,
} from 'lucide-react';
import { createPortal } from 'react-dom';
import { Button } from '@/components/ui/Button';
import { Field, Input, Select, Textarea } from '@/components/ui/Field';
import { LoadingBlock, Spinner } from '@/components/ui/Spinner';
import {
  listPlanifications, createPlanification, updatePlanification,
  deletePlanification, togglePlanification,
  lancerBulletins, lancerExportExcel, lancerRapportComparatif,
  lancerEnvoyerBulletins, lancerPlanificationsDuJour,
  listRegimes,
  type PlanificationPaie, type PlanificationCreatePayload,
  type TypeTacheAutomation, type LancerManuellementPayload,
} from '@/lib/api_routes/pai_api';
import { getEmployes } from '@/lib/api_routes/emp_api'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';
/* ════════ DICTIONNAIRES ════════ */
const TACHES_META: Record<TypeTacheAutomation, {
  label: string; desc: string; icon: any; bg: string; border: string;
}> = {
  generer_bulletins: {
    label: tt("Génération des bulletins"),
    desc: tt("Crée les brouillons de bulletins pour tous les employés actifs (ou ciblés)."),
    icon: FilePlus2, bg: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)', border: '#F5C518',
  },
  export_excel_paie: {
    label: tt("Export Excel récapitulatif"),
    desc: tt("Génère et envoie le fichier Excel mensuel (RH + comptabilité)."),
    icon: FileSpreadsheet, bg: 'linear-gradient(135deg, #34D399 0%, #059669 100%)', border: '#10B981',
  },
  rapport_comparatif: {
    label: tt("Rapport comparatif mensuel"),
    desc: tt("Compare le mois en cours avec le mois précédent (employé par employé)."),
    icon: BarChart3, bg: 'linear-gradient(135deg, #818CF8 0%, #4F46E5 100%)', border: '#6366F1',
  },
  comparatif_profils: {
    label: tt("Comparatif inter-profils"),
    desc: tt("Compare les moyennes salariales entre postes / profils."),
    icon: Users2, bg: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)', border: '#EF4444',
  },
};

const CRITERES_DISPO = [
  { v: 'jours_travailles', l: tt("Jours travaillés") },
  { v: 'taux_presence_pct', l: tt("Taux présence %") },
  { v: 'heures_normales', l: tt("Heures normales") },
  { v: 'heures_sup_25', l: tt("HS +25%") },
  { v: 'heures_sup_50', l: tt("HS +50%") },
  { v: 'total_retards_min', l: tt("Retards (min)") },
  { v: 'salaire_base', l: tt("Salaire base") },
  { v: 'total_primes_imposables', l: tt("Total primes") },
  { v: 'total_indemnites_exo', l: tt("Indemnités exo.") },
  { v: 'salaire_brut', l: tt("Salaire brut") },
  { v: 'total_cotis_sal', l: tt("Cotisations sal.") },
  { v: 'trimf', l: tt("TRIMF") },
  { v: 'ir', l: tt("IR") },
  { v: 'net_a_payer', l: tt("Net à payer") },
  { v: 'prix_heure', l: tt("Prix / heure") },
];

/* ════════ HELPERS ════════ */
function currentPeriode() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
function fmtDateTime(iso?: string | null) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString(appLocale(), {
      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  } catch { return iso; }
}
function emptyPlan(): PlanificationCreatePayload {
  return {
    type_tache: 'generer_bulletins',
    jour_du_mois: 25,
    heure_execution: '06:00',
    actif: true,
    regime_ids: null,
    employe_ids: null,
    postes_cibles: null,
    options: { envoyer_email: true },
  };
}

/* ════════════════════════════════════════════════════════════════
   PAGE
   ════════════════════════════════════════════════════════════════ */
export default function PaieAutomationsPage() {
  const [loading, setLoading] = useState(true);
  const [plans, setPlans] = useState<PlanificationPaie[]>([]);
  const [regimes, setRegimes] = useState<any[]>([]);
  const [employes, setEmployes] = useState<any[]>([]);
  const [editing, setEditing] = useState<PlanificationCreatePayload & { id?: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [runningScheduler, setRunningScheduler] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [pl, rgs, emps] = await Promise.all([
        listPlanifications(),
        listRegimes(true).catch(() => []),
        getEmployes(true).catch(() => []),
      ]);
      setPlans(Array.isArray(pl) ? pl : []);
      setRegimes(Array.isArray(rgs) ? rgs : []);
      setEmployes(Array.isArray(emps) ? emps : []);
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur de chargement"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const stats = useMemo(() => ({
    total: plans.length,
    actifs: plans.filter(p => p.actif).length,
    inactifs: plans.filter(p => !p.actif).length,
    executions: plans.reduce((s, p) => s + (p.nombre_executions || 0), 0),
  }), [plans]);

  const handleToggle = async (p: PlanificationPaie) => {
    setBusy(p.id);
    try { await togglePlanification(p.id, !p.actif); toast.success(p.actif ? tt("Désactivée") : tt("Activée")); await refresh(); }
    catch (e: any) { toast.error(e?.message || tt("Erreur")); }
    finally { setBusy(null); }
  };

  const handleDelete = async (p: PlanificationPaie) => {
    if (!confirm(tt("Supprimer la planification \"{{label}}\" ?", { label: TACHES_META[p.type_tache].label }))) return;
    setBusy(p.id);
    try { await deletePlanification(p.id); toast.success(tt("Planification supprimée")); await refresh(); }
    catch (e: any) { toast.error(e?.message || tt("Erreur")); }
    finally { setBusy(null); }
  };

  const handleRunSchedulerToday = async () => {
    setRunningScheduler(true);
    try {
      await lancerPlanificationsDuJour();
      toast.success(tt("Scheduler du jour déclenché"));
      await refresh();
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur"));
    } finally {
      setRunningScheduler(false);
    }
  };

  if (loading) return <LoadingBlock label={tt("Chargement des automatisations…")} />;

  return (
    <div className="relative space-y-6 pb-16 animate-fade-in">

      {/* ─────────── HEADER ─────────── */}
      <header className="relative panel overflow-hidden animate-slide-up" style={{ background: 'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 55%, #FFFDF2 100%)' }}>
        <div className="absolute inset-0 pointer-events-none opacity-50" style={{ backgroundImage: 'radial-gradient(rgba(15,14,10,0.06) 1px, transparent 1px)', backgroundSize: '14px 14px' }} />
        <div className="absolute -top-24 -end-24 h-72 w-72 rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(245,197,24,0.55) 0%, transparent 70%)' }} />
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />
        <div className="relative flex items-end justify-between gap-6 flex-wrap px-6 lg:px-8 py-6">
          <div>
            <div className="label-micro mb-3 flex items-center gap-2">
              <Sparkles className="h-3 w-3 text-accent-600" />{tt("Paie · Automatisation")}</div>
            <h1 className="font-display text-4xl md:text-5xl leading-[1.05] text-ink-900 tracking-tight">{tt("Processus")}{" "}<em className="not-italic relative inline-block">
                <span className="relative z-10 text-gradient-y">{tt("automatisés")}</span>
                <span className="absolute start-0 end-0 bottom-1 h-3 -z-0 rounded-sm" style={{ background: 'linear-gradient(90deg, rgba(245,197,24,0.4) 0%, rgba(245,197,24,0.15) 100%)' }} />
              </em>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-ink-600">{tt("Planifie la génération des bulletins, les exports comptables, les rapports et l'envoi aux employés. Ou lance-les manuellement à tout moment.")}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={handleRunSchedulerToday} disabled={runningScheduler} className="btn-outline">
              {runningScheduler ? <Spinner className="h-4 w-4" /> : <CalendarClock className="h-4 w-4" strokeWidth={2.6} />}{tt("Forcer le scheduler du jour")}</Button>
            <Button onClick={() => setEditing(emptyPlan())} className="btn-accent">
              <Plus className="h-4 w-4" strokeWidth={2.6} />{tt("Nouvelle planification")}</Button>
          </div>
        </div>
      </header>

      {/* ─────────── STATS ─────────── */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Counter label={tt("Planifications")} value={stats.total} tone="ink" />
        <Counter label={tt("Actives")} value={stats.actifs} tone="emerald" />
        <Counter label={tt("Désactivées")} value={stats.inactifs} tone="rose" />
        <Counter label={tt("Exécutions totales")} value={stats.executions} tone="amber" />
      </section>

      {/* ═════════ 1. LANCEMENT MANUEL ═════════ */}
      <SectionTitle step="1" eyebrow={tt("Étape 1")} title={tt("Lancer maintenant")} icon={Zap} />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <ManualRunCard type="bulletins" regimes={regimes} employes={employes} />
        <ManualRunCard type="export" regimes={regimes} employes={employes} />
        <ManualRunCard type="rapport" regimes={regimes} employes={employes} />
        <ManualRunCard type="envoyer" regimes={regimes} employes={employes} />
      </div>

      {/* ═════════ 2. PLANIFICATIONS PROGRAMMÉES ═════════ */}
      <SectionTitle step="2" eyebrow={tt("Étape 2")} title={tt("Planifications programmées")} icon={Calendar} />
      {plans.length === 0 ? (
        <div className="panel py-16 text-center">
          <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white border border-ink-200 shadow-raise mb-3">
            <Calendar className="h-6 w-6 text-ink-400" />
          </div>
          <div className="text-sm text-ink-600 font-medium">{tt("Aucune planification pour l'instant")}</div>
          <Button onClick={() => setEditing(emptyPlan())} className="btn-accent mt-4">
            <Plus className="h-4 w-4" strokeWidth={2.6} />{tt("Créer ma première automation")}</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {plans.map(p => (
            <PlanCard key={p.id} plan={p} busy={busy === p.id}
              onEdit={() => setEditing({ ...p })} onToggle={() => handleToggle(p)} onDelete={() => handleDelete(p)} />
          ))}
        </div>
      )}

      {/* ═════════ MODAL ÉDITION ═════════ */}
      {editing && (
        <PlanEditor initial={editing} regimes={regimes} employes={employes}
          onClose={() => setEditing(null)} onSaved={async () => { setEditing(null); await refresh(); }} />
      )}
    </div>
  );
}

/* ════════ SECTION TITLE / STATS ════════ */
function SectionTitle({ step, eyebrow, title, icon: Icon }: { step: string; eyebrow: string; title: string; icon: any }) {
  return (
    <div className="flex items-center gap-3 animate-slide-up">
      <div className="h-10 w-10 rounded-md flex items-center justify-center text-ink-900 shadow-raise relative shrink-0"
        style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)', boxShadow: '0 1px 0 0 rgb(184 136 0 / 0.5), inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 2px 8px -2px rgb(245 197 24 / 0.4)' }}>
        <Icon className="h-4.5 w-4.5" strokeWidth={2.4} />
        <span className="absolute -top-1.5 -end-1.5 h-5 w-5 rounded bg-ink-900 text-white text-[10px] font-mono font-bold flex items-center justify-center shadow-flat">{step}</span>
      </div>
      <div className="flex-1 section-rule mb-0 pb-3">
        <div className="label-micro mb-1">{eyebrow}</div>
        <h2 className="section-title text-2xl">{title}</h2>
      </div>
    </div>
  );
}

function Counter({ label, value, tone }: { label: string; value: number; tone: 'ink' | 'emerald' | 'amber' | 'rose' }) {
  const tones = {
    ink:     { border: '#D9D6C6', dot: 'linear-gradient(135deg, #928E7C 0%, #494638 100%)', text: '#2F2D24' },
    emerald: { border: '#A7F3D0', dot: 'linear-gradient(135deg, #34D399 0%, #059669 100%)', text: '#065F46' },
    amber:   { border: '#FDE68A', dot: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)', text: '#92400E' },
    rose:    { border: '#FECACA', dot: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)', text: '#991B1B' },
  }[tone];
  return (
    <div className="panel panel-hover px-4 py-3" style={{ borderColor: tones.border }}>
      <div className="flex items-center gap-2 mb-1.5">
        <span className="inline-block w-[10px] h-[10px] rounded-[2px]" style={{ background: tones.dot }} />
        <span className="label-micro" style={{ color: tones.text, opacity: 0.75 }}>{label}</span>
      </div>
      <div className="font-mono text-2xl font-bold tabular-nums" style={{ color: tones.text }}>{value}</div>
    </div>
  );
}

/* ════════ CARTE — PLANIFICATION ════════ */
function PlanCard({ plan, busy, onEdit, onToggle, onDelete }: {
  plan: PlanificationPaie; busy: boolean; onEdit: () => void; onToggle: () => void; onDelete: () => void;
}) {
  const meta = TACHES_META[plan.type_tache];
  const Icon = meta.icon;
  const scopeCount = (plan.employe_ids?.length || 0) + (plan.regime_ids?.length || 0) + (plan.postes_cibles?.length || 0);
  const envoyerEmail = plan.options?.envoyer_email;
  const destinataires = plan.options?.destinataires || [];

  return (
    <div className="relative panel panel-hover overflow-hidden p-5 flex flex-col" style={{ opacity: plan.actif ? 1 : 0.65 }}>
      {plan.actif && (<div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />)}
      <div className="flex items-start gap-3">
        <div className="h-12 w-12 rounded-xl flex items-center justify-center shadow-raise shrink-0" style={{ background: meta.bg }}>
          <Icon className="h-6 w-6 text-white" strokeWidth={2.4} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-display text-lg font-bold text-ink-900 leading-tight">{meta.label}</div>
          <div className="text-[11px] text-ink-600 mt-0.5 line-clamp-2">{meta.desc}</div>
        </div>
        <span className={plan.actif ? 'tag-success' : 'tag'}>
          <span className={`h-1.5 w-1.5 rounded-full ${plan.actif ? 'bg-success' : 'bg-ink-400'}`} />
          {plan.actif ? tt("Active") : tt("Inactive")}
        </span>
      </div>

      <div className="mt-4 p-3 rounded-md bg-ink-50 border border-ink-200">
        <div className="flex items-center gap-4 text-[13px] font-mono tabular-nums text-ink-800">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-ink-500" />
            <span>{tt("Le")}{" "}<strong>{plan.jour_du_mois}</strong>{" "}{tt("du mois")}</span>
          </span>
          <span className="text-ink-300">·</span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-ink-500" />
            <strong>{plan.heure_execution}</strong>
          </span>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2 flex-wrap">
        <span className="tag"><Filter className="h-3 w-3" />{scopeCount === 0 ? tt("Tous les employés") : tt("{{scopeCount}} ciblage(s)", { scopeCount })}</span>
        {envoyerEmail && (<span className="tag-accent"><Mail className="h-3 w-3" />{tt("Email")}{" "}{destinataires.length ? `(${destinataires.length})` : ''}</span>)}
      </div>

      <div className="mt-4 pt-3 border-t border-ink-150 text-[11px] text-ink-600 space-y-1">
        <div className="flex items-center gap-1.5">
          <History className="h-3 w-3 text-ink-400" />
          <span className="font-semibold text-ink-700">{plan.nombre_executions || 0}</span>
          <span>{tt("exécution(s)", { count: plan.nombre_executions || 0 })}</span>
        </div>
        {plan.derniere_execution && (
          <div className="flex items-center gap-1.5">
            <span className="label-micro normal-case tracking-normal">{tt("Dernière :")}</span>
            <span className="font-mono">{fmtDateTime(plan.derniere_execution)}</span>
            {plan.dernier_statut === 'success' && <CheckCircle2 className="h-3 w-3 text-success" />}
            {plan.dernier_statut === 'error' && <AlertCircle className="h-3 w-3 text-danger" />}
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center gap-2">
        <Button onClick={onToggle} disabled={busy} className="btn-outline flex-1">
          {busy ? <Spinner className="h-3.5 w-3.5" /> : plan.actif ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          {plan.actif ? tt("Désactiver") : tt("Activer")}
        </Button>
        <button onClick={onEdit} className="h-9 w-9 rounded-md border border-ink-200 bg-white shadow-flat hover:border-ink-300 hover:bg-ink-50 transition-all inline-flex items-center justify-center" title={tt("Modifier")}>
          <Pencil className="h-3.5 w-3.5 text-ink-700" />
        </button>
        <button onClick={onDelete} disabled={busy} className="h-9 w-9 rounded-md border border-ink-200 bg-white shadow-flat hover:border-red-300 hover:bg-red-50 transition-all inline-flex items-center justify-center" title={tt("Supprimer")}>
          <Trash2 className="h-3.5 w-3.5 text-danger" />
        </button>
      </div>
    </div>
  );
}

/* ════════ CARTE — LANCEMENT MANUEL ════════ */
function ManualRunCard({ type, regimes, employes }: {
  type: 'bulletins' | 'export' | 'rapport' | 'envoyer';
  regimes: any[]; employes: any[];
}) {
  const [open, setOpen] = useState(false);
  const [running, setRunning] = useState(false);
  const [periode, setPeriode] = useState(currentPeriode());
  const [envoyerEmail, setEnvoyerEmail] = useState(true);
  const [destinataires, setDestinataires] = useState('');
  const [typeRapport, setTypeRapport] = useState<'mensuel' | 'profils'>('mensuel');
  const [statutEnvoi, setStatutEnvoi] = useState('valide_rh');
  const [messageRh, setMessageRh] = useState('');

  const meta =
    type === 'bulletins' ? TACHES_META.generer_bulletins
    : type === 'export' ? TACHES_META.export_excel_paie
    : type === 'rapport' ? TACHES_META.rapport_comparatif
    : {
        label: tt("Envoi des bulletins"),
        desc: tt("Envoie les bulletins par messagerie interne à chaque employé concerné."),
        icon: Send, bg: 'linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)', border: '#2563EB',
      };
  const Icon = meta.icon;

  const handleRun = async () => {
    if (!periode || !/^\d{4}-\d{2}$/.test(periode)) { toast.error(tt("Période invalide (YYYY-MM)")); return; }
    setRunning(true);
    try {
      const payload: LancerManuellementPayload = {
        periode,
        envoyer_email: envoyerEmail,
        destinataires: destinataires ? destinataires.split(',').map(s => s.trim()).filter(Boolean) : null,
      };
      if (type === 'bulletins') {
        await lancerBulletins(payload);
        toast.success(tt("Génération des bulletins {{periode}} lancée", { periode }));
      } else if (type === 'export') {
        await lancerExportExcel(payload);
        toast.success(tt("Export Excel {{periode}} lancé", { periode }));
      } else if (type === 'rapport') {
        await lancerRapportComparatif(payload, typeRapport);
        toast.success(tt("Rapport {{typeRapport}} {{periode}} lancé", { typeRapport, periode }));
      } else {
        await lancerEnvoyerBulletins(payload, statutEnvoi, messageRh.trim() || undefined);
        toast.success(tt("Envoi des bulletins {{periode}} lancé", { periode }));
      }
      setOpen(false);
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur"));
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="panel panel-hover overflow-hidden p-5 flex flex-col">
      <div className="flex items-start gap-3">
        <div className="h-12 w-12 rounded-xl flex items-center justify-center shadow-raise shrink-0" style={{ background: meta.bg }}>
          <Icon className="h-6 w-6 text-white" strokeWidth={2.4} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-display text-lg font-bold text-ink-900 leading-tight">{meta.label}</div>
          <p className="text-[12px] text-ink-600 mt-1">{meta.desc}</p>
        </div>
      </div>

      <button onClick={() => setOpen(o => !o)}
        className="mt-4 w-full flex items-center justify-between px-3 h-10 rounded-md border border-ink-200 bg-white shadow-flat hover:border-ink-300 transition-all text-sm font-semibold text-ink-800">
        <span className="inline-flex items-center gap-2">
          <Zap className="h-4 w-4 text-accent-600" strokeWidth={2.6} />{tt("Lancer maintenant")}</span>
        <ChevronDown className={`h-4 w-4 text-ink-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="mt-3 space-y-3 animate-slide-up">
          <Field label={tt("Période (YYYY-MM)")} required>
            <Input value={periode} onChange={(e) => setPeriode(e.target.value)} placeholder="2025-03" />
          </Field>

          {type === 'rapport' && (
            <Field label={tt("Type de rapport")}>
              <Select value={typeRapport} onChange={(e) => setTypeRapport(e.target.value as any)}>
                <option value="mensuel">{tt("Mois N vs Mois N-1")}</option>
                <option value="profils">{tt("Comparatif inter-profils")}</option>
              </Select>
            </Field>
          )}

          {type === 'envoyer' && (
            <>
              <Field label={tt("Statut ciblé")}>
                <Select value={statutEnvoi} onChange={(e) => setStatutEnvoi(e.target.value)}>
                  <option value="valide_rh">{tt("Validés RH")}</option>
                  <option value="valide_compta">{tt("Validés Compta")}</option>
                  <option value="paye">{tt("Payés")}</option>
                  <option value="brouillon">{tt("Brouillons")}</option>
                </Select>
              </Field>
              <Field label={tt("Message RH (optionnel)")}>
                <Textarea value={messageRh} onChange={(e) => setMessageRh(e.target.value)} placeholder={tt("Note jointe à l'envoi des bulletins…")} />
              </Field>
            </>
          )}

          <label className="flex items-start gap-3 p-3 rounded-md border border-ink-200 bg-white shadow-flat cursor-pointer hover:border-ink-300">
            <input type="checkbox" checked={envoyerEmail} onChange={(e) => setEnvoyerEmail(e.target.checked)} className="mt-1 h-4 w-4 accent-accent-500" />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-ink-900">{tt("Envoyer par email")}</div>
              <div className="text-[11px] text-ink-500">{tt("Résultats expédiés à la fin du traitement")}</div>
            </div>
          </label>

          {envoyerEmail && (
            <Field label={tt("Destinataires")} hint={tt("Emails séparés par des virgules — laisse vide pour le RH par défaut")}>
              <Input value={destinataires} onChange={(e) => setDestinataires(e.target.value)} placeholder={tt("compta@internal.rh, rh@internal.rh")} />
            </Field>
          )}

          <Button onClick={handleRun} disabled={running} className="btn-accent w-full">
            {running ? <Spinner className="h-4 w-4" /> : <Play className="h-4 w-4" strokeWidth={2.6} />}{tt("Exécuter")}</Button>
        </div>
      )}
    </div>
  );
}

/* ════════ MODAL — ÉDITEUR DE PLANIFICATION ════════ */
function PlanEditor({ initial, regimes, employes, onClose, onSaved }: {
  initial: PlanificationCreatePayload & { id?: string };
  regimes: any[]; employes: any[]; onClose: () => void; onSaved: () => void | Promise<void>;
}) {
  const [p, setP] = useState<typeof initial>(initial);
  const [saving, setSaving] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const isEdit = Boolean(p.id);

  const set = (k: keyof PlanificationCreatePayload, v: any) => setP(cur => ({ ...cur, [k]: v }));
  const setOpt = (k: string, v: any) => setP(cur => ({ ...cur, options: { ...(cur.options || {}), [k]: v } }));

  const postesDispo = useMemo(() => {
    const s = new Set<string>();
    employes.forEach((e: any) => { if (e.poste) s.add(e.poste); });
    return Array.from(s).sort();
  }, [employes]);

  const needCriteres = p.type_tache === 'rapport_comparatif' || p.type_tache === 'comparatif_profils';
  const needPostes = p.type_tache === 'comparatif_profils';

  const toggleArr = (key: 'employe_ids' | 'regime_ids' | 'postes_cibles', value: string) => {
    setP(cur => {
      const list = Array.isArray(cur[key]) ? [...(cur[key] as string[])] : [];
      const idx = list.indexOf(value);
      if (idx >= 0) list.splice(idx, 1);
      else list.push(value);
      return { ...cur, [key]: list.length ? list : null };
    });
  };

  const toggleCritere = (val: string) => {
    const cur = (p.options?.criteres || []) as string[];
    const idx = cur.indexOf(val);
    const next = idx >= 0 ? cur.filter(c => c !== val) : [...cur, val];
    setOpt('criteres', next.length ? next : null);
  };

  const destinatairesText = useMemo(() => (p.options?.destinataires || []).join(', '), [p.options?.destinataires]);

  const handleSave = async () => {
    if (!p.type_tache) { toast.error(tt("Type de tâche requis")); return; }
    if (!p.jour_du_mois || p.jour_du_mois < 1 || p.jour_du_mois > 28) { toast.error(tt("Jour du mois entre 1 et 28")); return; }
    if (!/^\d{2}:\d{2}$/.test(p.heure_execution || '')) { toast.error(tt("Heure invalide (HH:MM)")); return; }

    const payload: PlanificationCreatePayload = {
      type_tache: p.type_tache,
      jour_du_mois: p.jour_du_mois,
      heure_execution: p.heure_execution,
      actif: p.actif ?? true,
      regime_ids: p.regime_ids?.length ? p.regime_ids : null,
      employe_ids: p.employe_ids?.length ? p.employe_ids : null,
      postes_cibles: p.postes_cibles?.length ? p.postes_cibles : null,
      options: p.options || {},
    };

    setSaving(true);
    try {
      if (isEdit && p.id) { await updatePlanification(p.id, payload); toast.success(tt("Planification mise à jour")); }
      else { await createPlanification(payload); toast.success(tt("Planification créée")); }
      await onSaved();
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur sauvegarde"));
    } finally {
      setSaving(false);
    }
  };

  const meta = TACHES_META[p.type_tache];
  const Icon = meta.icon;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-10 pb-10 px-4 overflow-y-auto bg-ink-900/40 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-3xl panel overflow-hidden animate-slide-up">
        <div className="relative px-6 py-4 border-b border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent flex items-center gap-3">
          <div className="h-10 w-10 rounded-md flex items-center justify-center text-white shadow-raise" style={{ background: meta.bg }}>
            <Icon className="h-5 w-5" strokeWidth={2.4} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="label-micro">{isEdit ? tt("Modification") : tt("Nouvelle automation")}</div>
            <div className="font-display text-2xl text-ink-900 leading-tight">{meta.label}</div>
          </div>
          <button onClick={onClose} className="h-8 w-8 rounded-md border border-ink-200 bg-white shadow-flat hover:bg-ink-50 inline-flex items-center justify-center">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5 max-h-[72vh] overflow-y-auto">
          {/* 1. Type de tâche */}
          <Field label={tt("Type de tâche")} required>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(Object.keys(TACHES_META) as TypeTacheAutomation[]).map((k) => {
                const m = TACHES_META[k];
                const I = m.icon;
                const active = p.type_tache === k;
                return (
                  <button key={k} type="button" onClick={() => set('type_tache', k)}
                    className="flex items-start gap-3 p-3 rounded-md border bg-white shadow-flat transition-all text-start"
                    style={{ borderColor: active ? m.border : '#D9D6C6', background: active ? 'linear-gradient(180deg, #FFFDF2 0%, #FFF8D6 100%)' : '#FFFFFF', boxShadow: active ? '0 4px 12px -2px rgba(245,197,24,0.35)' : undefined }}>
                    <div className="h-9 w-9 rounded-md flex items-center justify-center shrink-0 shadow-flat" style={{ background: m.bg }}>
                      <I className="h-4 w-4 text-white" strokeWidth={2.6} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-ink-900">{m.label}</div>
                      <div className="text-[11px] text-ink-500 mt-0.5 line-clamp-2">{m.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </Field>

          {/* 2. Déclenchement */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label={tt("Jour du mois")} required hint={tt("1 à 28")}>
              <Input type="number" min={1} max={28} value={p.jour_du_mois ?? 25} onChange={(e) => set('jour_du_mois', parseInt(e.target.value || '25', 10))} />
            </Field>
            <Field label={tt("Heure")} required hint={tt("HH:MM (Africa/Dakar)")}>
              <Input type="time" value={p.heure_execution || '06:00'} onChange={(e) => set('heure_execution', e.target.value)} />
            </Field>
            <Field label={tt("État")}>
              <label className="flex items-center gap-2 h-10 px-3 rounded-md border border-ink-200 bg-white shadow-flat cursor-pointer hover:border-ink-300">
                <input type="checkbox" checked={!!p.actif} onChange={(e) => set('actif', e.target.checked)} className="h-4 w-4 accent-accent-500" />
                <span className="text-sm text-ink-800">{p.actif ? tt("Active") : tt("Désactivée")}</span>
              </label>
            </Field>
          </div>

          {/* 3. Email */}
          <div className="rounded-lg border border-ink-200 bg-white shadow-flat p-4 space-y-3">
            <label className="flex items-start gap-3 cursor-pointer">
              <input type="checkbox" checked={!!p.options?.envoyer_email} onChange={(e) => setOpt('envoyer_email', e.target.checked)} className="mt-1 h-4 w-4 accent-accent-500" />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-ink-900 flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-accent-600" />{tt("Envoyer le résultat par email")}</div>
                <div className="text-[11px] text-ink-500">{tt("Le fichier sera envoyé à la fin du traitement.")}</div>
              </div>
            </label>
            {p.options?.envoyer_email && (
              <Field label={tt("Destinataires")} hint={tt("Emails séparés par des virgules — laisse vide pour le RH par défaut")}>
                <Input value={destinatairesText} onChange={(e) => {
                  const list = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
                  setOpt('destinataires', list.length ? list : null);
                }} placeholder={tt("compta@internal.rh, rh@internal.rh")} />
              </Field>
            )}
          </div>

          {/* 4. Critères (si rapport) */}
          {needCriteres && (
            <div>
              <div className="label-micro mb-2 flex items-center gap-1.5">
                <BarChart3 className="h-3 w-3" />{tt("Critères du rapport")}</div>
              <div className="rounded-md border border-ink-200 bg-white p-3 shadow-flat">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {CRITERES_DISPO.map(c => {
                    const checked = (p.options?.criteres || []).includes(c.v);
                    return (
                      <label key={c.v} className="flex items-center gap-2 px-2 py-1.5 rounded-md cursor-pointer text-[12px] transition-colors hover:bg-accent-50/60"
                        style={{ background: checked ? 'linear-gradient(180deg, #FFFDF2 0%, #FFF8D6 100%)' : undefined }}>
                        <input type="checkbox" checked={checked} onChange={() => toggleCritere(c.v)} className="h-3.5 w-3.5 accent-accent-500" />
                        <span className="font-semibold text-ink-800">{c.l}</span>
                      </label>
                    );
                  })}
                </div>
                <div className="text-[10px] text-ink-500 mt-2">{tt("Vide = tous les critères par défaut.")}</div>
              </div>
            </div>
          )}

          {/* 5. Périmètre avancé */}
          <button type="button" onClick={() => setShowAdvanced(s => !s)}
            className="w-full flex items-center justify-between px-3 h-10 rounded-md border border-ink-200 bg-white shadow-flat hover:border-ink-300 transition-all text-sm font-semibold text-ink-800">
            <span className="inline-flex items-center gap-2">
              <Filter className="h-4 w-4 text-ink-500" />{tt("Périmètre ciblé (avancé)")}</span>
            <ChevronDown className={`h-4 w-4 text-ink-400 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
          </button>

          {showAdvanced && (
            <div className="space-y-4 animate-slide-up">
              <div>
                <div className="label-micro mb-2">{tt("Régimes ciblés (vide = tous)")}</div>
                {regimes.length === 0 ? (
                  <div className="rounded-md border border-dashed border-ink-300 bg-ink-50/40 p-3 text-[12px] text-ink-500 text-center">{tt("Aucun régime créé")}</div>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {regimes.filter(r => r.actif).map((r: any) => {
                      const active = (p.regime_ids || []).includes(r.id);
                      return (
                        <button key={r.id} type="button" onClick={() => toggleArr('regime_ids', r.id)} className={active ? 'tag-accent' : 'tag'} style={{ cursor: 'pointer' }}>
                          {r.libelle}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {needPostes && (
                <div>
                  <div className="label-micro mb-2">{tt("Postes ciblés (vide = tous)")}</div>
                  {postesDispo.length === 0 ? (
                    <div className="rounded-md border border-dashed border-ink-300 bg-ink-50/40 p-3 text-[12px] text-ink-500 text-center">{tt("Aucun poste détecté")}</div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {postesDispo.map(poste => {
                        const active = (p.postes_cibles || []).includes(poste);
                        return (
                          <button key={poste} type="button" onClick={() => toggleArr('postes_cibles', poste)} className={active ? 'tag-accent' : 'tag'} style={{ cursor: 'pointer' }}>
                            {poste}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <div>
                <div className="label-micro mb-2">{tt("Employés ciblés (vide = tous les actifs)")}{(p.employe_ids?.length || 0) > 0 && (
                    <span className="ms-2 font-mono normal-case tracking-normal text-ink-700">{tt("{{length}} sélectionné(s)", { length: p.employe_ids?.length })}</span>
                  )}
                </div>
                <div className="max-h-48 overflow-y-auto rounded-md border border-ink-200 bg-white shadow-flat p-2 space-y-1">
                  {employes.length === 0 ? (
                    <div className="py-6 text-center text-sm text-ink-500">{tt("Aucun employé")}</div>
                  ) : (
                    employes.map((e: any) => {
                      const active = (p.employe_ids || []).includes(e.id);
                      return (
                        <label key={e.id} className="flex items-center gap-2 px-2 py-1.5 rounded-md cursor-pointer hover:bg-accent-50/60 text-[12px]">
                          <input type="checkbox" checked={active} onChange={() => toggleArr('employe_ids', e.id)} className="h-3.5 w-3.5 accent-accent-500" />
                          <span className="font-mono text-[10px] font-semibold bg-ink-100 px-1.5 py-0.5 rounded">{(e.id || '').slice(0, 6).toUpperCase()}</span>
                          <span className="text-ink-900 font-semibold">{e.prenom} {e.nom}</span>
                          {e.poste && <span className="text-ink-500">— {e.poste}</span>}
                        </label>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-ink-200 bg-gradient-to-t from-ink-50/40 to-transparent flex items-center justify-end gap-2">
          <Button onClick={onClose} className="btn-ghost">{tt("Annuler")}</Button>
          <Button onClick={handleSave} disabled={saving} className="btn-primary">
            {saving ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" strokeWidth={2.6} />}
            {isEdit ? tt("Enregistrer") : tt("Créer la planification")}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}