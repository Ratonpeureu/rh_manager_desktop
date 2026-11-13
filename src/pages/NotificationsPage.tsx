import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle, Clock, Info, CheckCircle2, Trash2, RefreshCw,
  BellOff, Check, Bell, Activity, Zap, Sparkles, CheckCheck, Wand2,
  SlidersHorizontal, Plus, Pencil, Power, Sprout, Archive,X, Save, Tag, Users,
} from 'lucide-react';
import { LoadingBlock } from '@/components/ui/Spinner';
import { Button } from '@/components/ui/Button';
import {
  // Flux
  notifGenList, notifNonLuesCount, notifGenMarkRead, notifGenMarkAllRead,
  notifGenPurge, notifEvaluer,
  // Règles
  notifReglesList, notifRegleCreate, notifRegleUpdate, notifRegleDelete,
  notifRegleToggle, notifReglesSeed,
  // Données sélectionnables (backend = unique source de vérité)
  notifGenArchive,
  // Types
  type NotifItem, type NotifListResponse, type NotifPriorite,
  type RegleNotif, type RegleNotifCreate, type TypeRegleNotif,
  type CibleEntityType, type CibleType, 
} from '@/lib/api_routes/notif_api';
import {
  type FormulaireRH,listForms
} from '@/lib/manage_docs'
import {
  getEmployes,
} from '@/lib/api_routes/emp_api'
import toast from 'react-hot-toast';
import { createPortal } from 'react-dom'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

type View = 'flux' | 'regles';
type FeedFilter = 'tous' | 'non_lues';

/* ════════ META couleurs par PRIORITÉ (backend: priorite) ════════ */
type PrioMeta = { label: string; icon: any; gradient: string; solid: string; glow: string; tagCls: string };
const PRIO_META: Record<'error' | 'warning' | 'success' | 'info', PrioMeta> = {
  error:   { label: tt("Critique"),  icon: AlertTriangle, gradient: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)', solid: '#EF4444', glow: 'rgba(239,68,68,0.45)', tagCls: 'bg-red-50 text-red-700 border-red-200' },
  warning: { label: tt("Attention"), icon: Clock,         gradient: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)', solid: '#F59E0B', glow: 'rgba(245,158,11,0.45)', tagCls: 'bg-amber-50 text-amber-800 border-amber-200' },
  success: { label: tt("Succès"),    icon: CheckCircle2,  gradient: 'linear-gradient(135deg, #4ADE80 0%, #16A34A 100%)', solid: '#22C55E', glow: 'rgba(34,197,94,0.45)', tagCls: 'bg-green-50 text-green-700 border-green-200' },
  info:    { label: tt("Info"),      icon: Info,          gradient: 'linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)', solid: '#3B82F6', glow: 'rgba(59,130,246,0.45)', tagCls: 'bg-blue-50 text-blue-800 border-blue-200' },
};
function metaFor(p?: NotifPriorite | string): PrioMeta {
  if (p === 'error' || p === 'warning' || p === 'success' || p === 'info') return PRIO_META[p];
  return PRIO_META.info;
}

/* ════════ Libellés types de règles (affichage uniquement) ════════ */
const TYPE_REGLE_OPTIONS: { value: TypeRegleNotif; label: string }[] = [
  { value: 'absence_consecutive',   label: tt("Absences consécutives") },
  { value: 'retard_cumul',          label: tt("Cumul de retards") },
  { value: 'kpi_atteint',           label: tt("KPI atteint") },
  { value: 'score_evaluation',      label: tt("Score d'évaluation") },
  { value: 'fin_contrat',           label: tt("Fin de contrat") },
  { value: 'anniversaire',          label: tt("Anniversaire") },
  { value: 'info_perso',            label: tt("Information personnelle") },
  { value: 'formulaire_non_rempli', label: tt("Formulaire non rempli") },
  { value: 'formulaire_rempli',     label: tt("Formulaire rempli") },
  { value: 'formulaire_restant',    label: tt("Formulaire restant") },
  { value: 'bulletin_rejete',       label: tt("Bulletin rejeté") },
  { value: 'document_expire',       label: tt("Document expiré") },
];

const ENTITY_OPTIONS: CibleEntityType[]   = ['employe', 'formulaire', 'bulletin', 'document', 'autre'];
const CIBLE_TYPE_OPTIONS: CibleType[]      = ['tous', 'employes', 'departement', 'poste', 'formulaire_ids'];
const PRIORITE_OPTIONS: NotifPriorite[]    = ['info', 'warning', 'error', 'success'];

function typeRegleLabel(t: TypeRegleNotif | string): string {
  return TYPE_REGLE_OPTIONS.find((o) => o.value === t)?.label || String(t);
}

/* ════════ Schéma des CONDITIONS par type de règle ════════
   Strictement aligné sur les clés présentes dans le backend
   (routes_notifications.py : docstrings + seeds). Aucun champ inventé.
   Aucune saisie libre / JSON : champs typés et sélectionnables. */
type CondFieldKind = 'number' | 'date' | 'bool' | 'enum';
interface CondFieldSpec {
  key: string;
  label: string;
  kind: CondFieldKind;
  options?: { value: string; label: string }[]; // pour enum
}
const CONDITIONS_SCHEMA: Record<string, CondFieldSpec[]> = {
  absence_consecutive: [
    { key: 'jours_consecutifs', label: tt("Jours consécutifs"), kind: 'number' },
  ],
  retard_cumul: [
    { key: 'retard_cumul_min_min', label: tt("Cumul retard (minutes)"), kind: 'number' },
    { key: 'periode', label: tt("Période"), kind: 'enum', options: [{ value: 'mois', label: tt("Mois") }] },
  ],
  kpi_atteint: [
    { key: 'kpi_atteint', label: tt("KPI atteint"), kind: 'bool' },
  ],
  fin_contrat: [
    { key: 'jours_avant_expiration', label: tt("Jours avant expiration"), kind: 'number' },
  ],
  formulaire_non_rempli: [
    { key: 'deadline', label: tt("Date limite"), kind: 'date' },
  ],
  // Les types ci-dessous n'exposent aucune condition documentée côté backend
  // → conditions = {} (rien à saisir).
};

/* ════════════════════════════════════════════════════════════════ */
export default function NotificationsPage() {
  const [view, setView] = useState<View>('flux');
  const [badge, setBadge] = useState<number>(0);

  const refreshBadge = async () => {
    try {
      const r = await notifNonLuesCount();
      setBadge(r?.non_lues ?? 0);
    } catch { /* silencieux */ }
  };

  useEffect(() => {
    refreshBadge();
    const t = setInterval(refreshBadge, 60000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="relative space-y-6 pb-16 animate-fade-in">
      {/* ═══════ HEADER ═══════ */}
      <header
        className="relative panel overflow-hidden animate-slide-up"
        style={{ background: 'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 55%, #FFFDF2 100%)' }}
      >
        <div className="absolute inset-0 pointer-events-none opacity-50" style={{ backgroundImage: 'radial-gradient(rgba(15,14,10,0.06) 1px, transparent 1px)', backgroundSize: '14px 14px' }} />
        <div className="absolute -top-24 -end-24 h-72 w-72 rounded-full pointer-events-none" style={{ background: `radial-gradient(circle, ${badge > 0 ? PRIO_META.warning.glow : PRIO_META.success.glow} 0%, transparent 70%)` }} />
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />
        <div className="relative flex items-end justify-between gap-6 flex-wrap px-6 lg:px-8 py-6">
          <div className="min-w-0">
            <div className="label-micro mb-3 flex items-center gap-2">
              <Activity className="h-3 w-3 text-accent-600" />{tt("Centre de notifications")}</div>
            <h1 className="font-display text-4xl md:text-5xl leading-[1.05] text-ink-900 tracking-tight">
              {badge > 0 ? (
                <>
                  <em className="not-italic relative inline-block">
                    <span className="relative z-10 text-gradient-y num">{badge}</span>
                    <span className="absolute start-0 end-0 bottom-1 h-3 -z-0 rounded-sm" style={{ background: 'linear-gradient(90deg, rgba(245,197,24,0.4) 0%, rgba(245,197,24,0.15) 100%)' }} />
                  </em>{" "}{tt("non lue(s)", { count: badge })}</>
              ) : (
                <>{tt("Tout est")}{" "}<em className="not-italic relative inline-block">
                    <span className="relative z-10 text-gradient-y">{tt("au clair")}</span>
                    <span className="absolute start-0 end-0 bottom-1 h-3 -z-0 rounded-sm" style={{ background: 'linear-gradient(90deg, rgba(245,197,24,0.4) 0%, rgba(245,197,24,0.15) 100%)' }} />
                  </em>
                </>
              )}
            </h1>
            <p className="mt-2 max-w-xl text-sm text-ink-600">{tt("Notifications générées + moteur de règles.")}</p>
          </div>

          {/* Switch de vue */}
          <div className="inline-flex items-center bg-white border-2 border-ink-200 rounded-lg p-1 shadow-flat shrink-0">
            {(['flux', 'regles'] as View[]).map((v) => {
              const isActive = view === v;
              const label = v === 'flux' ? 'Flux' : 'Règles';
              const VIcon = v === 'flux' ? Bell : SlidersHorizontal;
              return (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  className={[
                    'inline-flex items-center gap-2 px-4 h-10 text-[13px] font-semibold rounded-md transition-all',
                    isActive ? 'text-white scale-[1.02]' : 'text-ink-700 hover:text-ink-900 hover:bg-ink-50',
                  ].join(' ')}
                  style={isActive ? { background: 'linear-gradient(180deg, #2F2D24 0%, #0F0E0A 100%)', boxShadow: '0 1px 0 0 rgb(15 14 10 / 0.5)' } : undefined}
                >
                  <VIcon className="h-4 w-4" />
                  {label}
                  {v === 'flux' && badge > 0 && (
                    <span className={['tabular-nums font-mono text-[11px] px-1.5 py-0.5 rounded', isActive ? 'bg-white/95 text-ink-900' : 'bg-red-500 text-white'].join(' ')}>
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {view === 'flux'
        ? <FeedView onAnyChange={refreshBadge} />
        : <RulesView />}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════ */
/* VUE FLUX                                                           */
/* ════════════════════════════════════════════════════════════════ */
function FeedView({ onAnyChange }: { onAnyChange: () => void }) {
  const [filter, setFilter] = useState<FeedFilter>('tous');
  const [data, setData] = useState<NotifListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [purging, setPurging] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [archivingSelected, setArchivingSelected] = useState(false);
  const [showArchive, setShowArchive] = useState(false);
  const [period, setPeriod] = useState("30");

  const getSinceDate = () => {
    if (period === "all") return undefined;

    const date = new Date();
    date.setDate(date.getDate() - Number(period));

    return date.toISOString();
  };

  const load = async (silent = false) => {
    if (silent) setRefreshing(true); else setLoading(true);
    try {
      const res = await notifGenList({
        non_lu_only:
          !showArchive && filter === "non_lues" ? true : undefined,
        archivees: showArchive,
        depuis: getSinceDate(),
        limit: 200,
      });
      setData(res);
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur"));
    } finally {
      setLoading(false); setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
    const t = setInterval(() => load(true), 60000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, showArchive, period]);
  useEffect(() => {
    setSelectedIds([]);
  }, [showArchive, filter, period]);

  const after = async () => { await load(true); onAnyChange(); };

  const markRead = async (id: string) => {
    setBusyId(id);
    try { await notifGenMarkRead(id); await after(); }
    catch (e: any) { toast.error(e?.message || tt("Erreur")); }
    finally { setBusyId(null); }
  };

  const toggleSelected = (notifId: string) => {
    setSelectedIds((current) =>
      current.includes(notifId)
        ? current.filter((id) => id !== notifId)
        : [...current, notifId],
    );
  };

  const archiveOne = async (notifId: string) => {
    setBusyId(notifId);

    try {
      await notifGenArchive(notifId);

      setSelectedIds((current) =>
        current.filter((id) => id !== notifId),
      );

      toast.success(tt("Notification archivée"));
      await after();
    } catch (e: any) {
      toast.error(e?.message || tt("Impossible d’archiver la notification"));
    } finally {
      setBusyId(null);
    }
  };

  const archiveSelected = async () => {
    if (selectedIds.length === 0) return;

    setArchivingSelected(true);

    try {
      await Promise.all(selectedIds.map((id) => notifGenArchive(id)));

      toast.success(
        `${selectedIds.length} notification${
          selectedIds.length > 1 ? 's archivées' : ' archivée'
        }`,
      );

      setSelectedIds([]);
      await after();
    } catch (e: any) {
      toast.error(e?.message || tt("Impossible d’archiver la sélection"));
    } finally {
      setArchivingSelected(false);
    }
  };

  const markAllRead = async () => {
    setMarkingAll(true);
    try { const r = await notifGenMarkAllRead(); toast.success(`${r?.marquees_lues ?? 0} marquée(s) lue(s)`); await after(); }
    catch (e: any) { toast.error(e?.message || tt("Erreur")); }
    finally { setMarkingAll(false); }
  };

  const evaluer = async () => {
    setEvaluating(true);
    try { await notifEvaluer(); toast.success(tt("Évaluation des règles terminée")); await after(); }
    catch (e: any) { toast.error(e?.message || tt("Erreur")); }
    finally { setEvaluating(false); }
  };

  const purge = async () => {
    if (!confirm(tt("Purger les notifications de plus de 30 jours ?"))) return;
    setPurging(true);
    try { const r = await notifGenPurge({ jours: 30 }); toast.success(`${r?.supprimees ?? 0} supprimée(s)`); await after(); }
    catch (e: any) { toast.error(e?.message || tt("Erreur")); }
    finally { setPurging(false); }
  };

  const total = data?.total ?? 0;
  const nonLues = data?.non_lues ?? 0;
  const lues = Math.max(0, total - nonLues);
  const items = data?.notifications ?? [];

  return (
    <>
      {/* Actions */}
      <section className="flex items-center gap-2 flex-wrap animate-slide-up">
        <Button variant="outline" size="md" onClick={() => load()} disabled={loading}>
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />{" "}{tt("Rafraîchir")}</Button>
        <Button variant="outline" size="md" onClick={evaluer} loading={evaluating}>
          <Wand2 className="h-3.5 w-3.5" />{" "}{tt("Évaluer les règles")}</Button>
        <Button variant="outline" size="md" onClick={markAllRead} loading={markingAll} disabled={nonLues === 0}>
          <CheckCheck className="h-3.5 w-3.5" />{" "}{tt("Tout marquer lu")}</Button>
        {!showArchive && selectedIds.length > 0 && (
          <Button
            variant="outline"
            size="md"
            onClick={archiveSelected}
            loading={archivingSelected}
          >
            <Archive className="h-3.5 w-3.5" />{tt("Archiver la sélection ({{length}})", { length: selectedIds.length })}</Button>
        )}
        <Button variant="danger" size="md" onClick={purge} loading={purging}>
          <Trash2 className="h-3.5 w-3.5" />{" "}{tt("Purger")}</Button>
      </section>

      {/* KPI (backend) */}
      <section className="grid grid-cols-3 gap-3 animate-slide-up">
        <KpiCard icon={Bell}          label={tt("Total")}    value={total}   ratio={1}                          tone="accent" showPct={false} />
        <KpiCard icon={AlertTriangle} label={tt("Non lues")} value={nonLues} ratio={total ? nonLues / total : 0} tone="amber" />
        <KpiCard icon={CheckCircle2}  label={tt("Lues")}     value={lues}    ratio={total ? lues / total : 0}    tone="green" />
      </section>

      {/* Filtre serveur */}
      <section className="animate-slide-up">
        <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div
              className="h-9 w-9 rounded-md flex items-center justify-center text-ink-900 shadow-raise"
              style={{
                background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
                boxShadow:
                  '0 1px 0 0 rgb(184 136 0 / 0.5), inset 0 1px 0 0 rgb(255 255 255 / 0.7)',
              }}
            >
              <Zap className="h-4 w-4" strokeWidth={2.4} />
            </div>

            <div>
              <div className="label-micro">{tt("Activité")}</div>
              <div className="font-display text-xl text-ink-900 leading-tight">
                {showArchive ? tt("Archives des notifications") : tt("Flux de notifications")}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Actives / Archives */}
            <select
              className="input-base h-9 w-auto text-[12px]"
              value={showArchive ? 'archive' : 'active'}
              onChange={(event) => {
                setShowArchive(event.target.value === 'archive');
              }}
            >
              <option value="active">{tt("Notifications actives")}</option>
              <option value="archive">{tt("Archives")}</option>
            </select>

            {/* Période */}
            <select
              className="input-base h-9 w-auto text-[12px]"
              value={period}
              onChange={(event) => setPeriod(event.target.value)}
            >
              <option value="7">{tt("7 derniers jours")}</option>
              <option value="30">{tt("30 derniers jours")}</option>
              <option value="90">{tt("3 derniers mois")}</option>
              <option value="365">{tt("Cette année")}</option>
              <option value="all">{tt("Toutes les dates")}</option>
            </select>

            {/* Toutes / Non lues : seulement dans les notifications actives */}
            {!showArchive && (
              <div className="inline-flex items-center bg-white border-2 border-ink-200 rounded-lg p-1 shadow-flat">
                {(['tous', 'non_lues'] as FeedFilter[]).map((f) => {
                  const isActive = filter === f;
                  const label = f === 'tous' ? 'Toutes' : 'Non lues';
                  const count = f === 'tous' ? total : nonLues;

                  return (
                    <button
                      key={f}
                      onClick={() => setFilter(f)}
                      className={[
                        'inline-flex items-center gap-2 px-3 h-9 text-[12px] font-semibold rounded-md transition-all',
                        isActive
                          ? 'text-white scale-[1.02]'
                          : 'text-ink-700 hover:text-ink-900 hover:bg-ink-50',
                      ].join(' ')}
                      style={
                        isActive
                          ? {
                              background:
                                f === 'non_lues'
                                  ? PRIO_META.warning.gradient
                                  : 'linear-gradient(180deg, #2F2D24 0%, #0F0E0A 100%)',
                              boxShadow:
                                f === 'non_lues'
                                  ? `0 4px 12px -2px ${PRIO_META.warning.glow}`
                                  : '0 1px 0 0 rgb(15 14 10 / 0.5)',
                            }
                          : undefined
                      }
                    >
                      {label}

                      <span
                        className={[
                          'tabular-nums font-mono text-[11px] px-1.5 py-0.5 rounded',
                          isActive
                            ? 'bg-white/95 text-ink-900'
                            : 'bg-ink-100 text-ink-600',
                        ].join(' ')}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {loading ? (
          <LoadingBlock label={tt("Chargement des notifications…")} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={BellOff}
            title={tt("Aucune notification")}
            desc={filter === 'tous' ? tt("Aucune notification générée pour le moment.") : tt("Aucune notification non lue.")}
          />
        ) : (
          <ul className="space-y-2.5">
            {items.map((n, i) => (
              <NotifRow
                key={n.id}
                notif={n}
                delay={i * 25}
                busy={busyId === n.id}
                isSelected={selectedIds.includes(n.id)}
                canArchive={!showArchive && n.lu}
                onMarkRead={() => markRead(n.id)}
                onToggleSelect={() => toggleSelected(n.id)}
                onArchive={() => archiveOne(n.id)}
              />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

/* ════════════════════════════════════════════════════════════════ */
/* VUE RÈGLES                                                         */
/* ════════════════════════════════════════════════════════════════ */
function RulesView() {
  const [regles, setRegles] = useState<RegleNotif[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [toggling, setToggling] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<RegleNotif | null>(null);

  const load = async (silent = false) => {
    if (silent) setRefreshing(true); else setLoading(true);
    try { setRegles(await notifReglesList()); }
    catch (e: any) { toast.error(e?.message || tt("Erreur")); }
    finally { setLoading(false); setRefreshing(false); }
  };

  useEffect(() => { load(); }, []);

  const seed = async () => {
    setSeeding(true);
    try { const r = await notifReglesSeed(); toast.success(r?.message || `${r?.creees ?? 0} règle(s) créée(s)`); await load(true); }
    catch (e: any) { toast.error(e?.message || tt("Erreur")); }
    finally { setSeeding(false); }
  };

  const toggle = async (r: RegleNotif) => {
    setToggling(r.id);
    try { await notifRegleToggle(r.id, !r.actif); await load(true); }
    catch (e: any) { toast.error(e?.message || tt("Erreur")); }
    finally { setToggling(null); }
  };

  const remove = async (r: RegleNotif) => {
    if (!confirm(tt("Supprimer la règle « {{nom}} » ?", { nom: r.nom }))) return;
    setDeleting(r.id);
    try { await notifRegleDelete(r.id); toast.success(tt("Règle supprimée")); await load(true); }
    catch (e: any) { toast.error(e?.message || tt("Erreur")); }
    finally { setDeleting(null); }
  };

  const openCreate = () => { setEditing(null); setEditorOpen(true); };
  const openEdit = (r: RegleNotif) => { setEditing(r); setEditorOpen(true); };

  const actives = useMemo(() => regles.filter((r) => r.actif).length, [regles]);

  return (
    <>
      <section className="flex items-center gap-2 flex-wrap animate-slide-up">
        <Button variant="outline" size="md" onClick={() => load()} disabled={loading}>
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />{" "}{tt("Rafraîchir")}</Button>
        <Button variant="outline" size="md" onClick={seed} loading={seeding}>
          <Sprout className="h-3.5 w-3.5" />{" "}{tt("Règles par défaut")}</Button>
        <Button variant="primary" size="md" onClick={openCreate}>
          <Plus className="h-3.5 w-3.5" />{" "}{tt("Nouvelle règle")}</Button>
        <span className="ms-auto label-micro flex items-center gap-1.5 text-ink-600">
          <span className="h-1.5 w-1.5 rounded-full bg-success" />{tt("{{count}} active(s) / {{length}}", { count: actives, length: regles.length })}</span>
      </section>

      <section className="animate-slide-up">
        <div className="flex items-center gap-3 mb-5">
          <div className="h-9 w-9 rounded-md flex items-center justify-center text-ink-900 shadow-raise" style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)', boxShadow: '0 1px 0 0 rgb(184 136 0 / 0.5), inset 0 1px 0 0 rgb(255 255 255 / 0.7)' }}>
            <SlidersHorizontal className="h-4 w-4" strokeWidth={2.4} />
          </div>
          <div>
            <div className="label-micro">{tt("Moteur")}</div>
            <div className="font-display text-xl text-ink-900 leading-tight">{tt("Règles de notification")}</div>
          </div>
        </div>

        {loading ? (
          <LoadingBlock label={tt("Chargement des règles…")} />
        ) : regles.length === 0 ? (
          <EmptyState
            icon={SlidersHorizontal}
            title={tt("Aucune règle")}
            desc={tt("Créez une règle ou chargez les règles par défaut.")}
          />
        ) : (
          <ul className="space-y-2.5">
            {regles.map((r, i) => (
              <RuleRow
                key={r.id}
                regle={r}
                delay={i * 25}
                toggling={toggling === r.id}
                deleting={deleting === r.id}
                onToggle={() => toggle(r)}
                onEdit={() => openEdit(r)}
                onDelete={() => remove(r)}
              />
            ))}
          </ul>
        )}
      </section>

      {editorOpen && (
        <RuleEditor
          regle={editing}
          onClose={() => setEditorOpen(false)}
          onSaved={async () => { setEditorOpen(false); await load(true); }}
        />
      )}
    </>
  );
}

/* ════════ Ligne de règle ════════ */
function RuleRow({
  regle, delay, toggling, deleting, onToggle, onEdit, onDelete,
}: {
  regle: RegleNotif; delay: number; toggling: boolean; deleting: boolean;
  onToggle: () => void; onEdit: () => void; onDelete: () => void;
}) {
  const meta = metaFor(regle.priorite);
  const Icon = meta.icon;

  return (
    <li className="animate-slide-up" style={{ animationDelay: `${delay}ms` }}>
      <div
        className={['relative overflow-hidden rounded-lg bg-white border-2 transition-all duration-200 hover:-translate-y-0.5 flex items-start gap-3 px-4 py-3', regle.actif ? '' : 'opacity-60'].join(' ')}
        style={{ borderColor: regle.actif ? meta.solid : '#D9D6C6', boxShadow: regle.actif ? `0 1px 0 0 rgb(15 14 10 / 0.04), 0 4px 12px -2px ${meta.glow}` : '0 1px 0 0 rgb(15 14 10 / 0.04)' }}
      >
        <span className="absolute start-0 top-0 bottom-0 w-1" style={{ background: meta.gradient }} />
        <div className="h-9 w-9 shrink-0 rounded-md flex items-center justify-center shadow-flat" style={{ background: meta.gradient }}>
          <Icon className="h-4 w-4 text-white" strokeWidth={2.5} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className={`inline-flex items-center px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded border ${meta.tagCls}`}>{meta.label}</span>
            <span className="text-[13px] font-semibold text-ink-900 leading-snug">{regle.nom}</span>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-ink-100 text-ink-600">
              {regle.declencheur === 'auto' ? tt("Auto") : tt("Manuel")}
            </span>
          </div>
          {regle.message_titre && (
            <div className="text-[12px] text-ink-700 font-medium leading-relaxed">{regle.message_titre}</div>
          )}
          {regle.message_corps && (
            <div className="text-[12px] text-ink-500 leading-relaxed">{regle.message_corps}</div>
          )}
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-ink-700 bg-ink-50 border border-ink-200 px-1.5 py-0.5 rounded">
              <Tag className="h-2.5 w-2.5" /> {typeRegleLabel(regle.type_regle)}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-ink-700 bg-ink-50 border border-ink-200 px-1.5 py-0.5 rounded">
              <Users className="h-2.5 w-2.5" /> {regle.cible_type}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <Button variant="outline" size="sm" onClick={onToggle} loading={toggling}>
            <Power className="h-3 w-3" /> {regle.actif ? tt("Désactiver") : tt("Activer")}
          </Button>
          <Button variant="outline" size="sm" onClick={onEdit}>
            <Pencil className="h-3 w-3" />
          </Button>
          <Button variant="danger" size="sm" onClick={onDelete} loading={deleting}>
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      </div>
    </li>
  );
}

/* ════════ Éditeur de règle (modale) — 100% sélectionnable, zéro JSON ════════ */
interface EmployeOption { id: string; label: string }

function RuleEditor({
  regle, onClose, onSaved,
}: {
  regle: RegleNotif | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEdit = !!regle;
  const [saving, setSaving] = useState(false);

  // Données sélectionnables chargées depuis le backend (source de vérité)
  const [employes, setEmployes] = useState<EmployeOption[]>([]);
  const [forms, setForms] = useState<FormulaireRH[]>([]);
  const [loadingCibles, setLoadingCibles] = useState(false);

  const [form, setForm] = useState<RegleNotifCreate & { conditions: Record<string, any> }>(() => ({
    nom: regle?.nom ?? '',
    type_regle: regle?.type_regle ?? 'absence_consecutive',
    cible_entity_type: (regle?.cible_entity_type as CibleEntityType) ?? 'employe',
    cible_type: (regle?.cible_type as CibleType) ?? 'tous',
    cible_ids: regle?.cible_ids ?? null,
    message_titre: regle?.message_titre ?? '',
    message_corps: regle?.message_corps ?? '',
    priorite: (regle?.priorite as NotifPriorite) ?? 'info',
    declencheur: (regle?.declencheur as 'auto' | 'manuel') ?? 'auto',
    actif: regle?.actif ?? true,
    conditions: regle?.conditions ?? {},
  }));

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((p) => ({ ...p, [k]: v }));
  const setCond = (key: string, v: any) => setForm((p) => ({ ...p, conditions: { ...p.conditions, [key]: v } }));

  // Chargement des cibles sélectionnables (employés / formulaires) depuis l'API
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoadingCibles(true);
      try {
        const [emps, frms] = await Promise.all([
          getEmployes(true).catch(() => []),
          listForms().catch(() => []),
        ]);
        if (cancelled) return;
        const opts: EmployeOption[] = (Array.isArray(emps) ? emps : []).map((e: any) => {
          const prenom = e?.prenom ?? '';
          const nom = e?.nom ?? '';
          const mat = e?.matricule ? ` (${e.matricule})` : '';
          const label = `${prenom} ${nom}`.trim();
          return { id: String(e?.id ?? ''), label: (label || String(e?.id ?? '')) + mat };
        }).filter((o) => o.id);
        setEmployes(opts);
        setForms(Array.isArray(frms) ? frms : []);
      } finally {
        if (!cancelled) setLoadingCibles(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Champs de conditions à afficher pour le type courant (clés backend uniquement)
  const condFields = CONDITIONS_SCHEMA[form.type_regle as string] ?? [];

  // Liste des cibles selon cible_type
  const selectedIds: string[] = form.cible_ids ?? [];
  const toggleId = (id: string) => {
    const next = selectedIds.includes(id)
      ? selectedIds.filter((x) => x !== id)
      : [...selectedIds, id];
    set('cible_ids', next.length ? next : null);
  };

  const submit = async () => {
    if (!form.nom.trim()) { toast.error(tt("Le nom est requis")); return; }

    // On ne transmet que les conditions correspondant au schéma backend du type choisi.
    const conditions: Record<string, any> = {};
    for (const f of condFields) {
      const v = form.conditions?.[f.key];
      if (v === undefined || v === null || v === '') continue;
      conditions[f.key] = f.kind === 'number' ? Number(v) : v;
    }

    // cible_ids n'est pertinent que pour employes / formulaire_ids
    const cible_ids =
      form.cible_type === 'employes' || form.cible_type === 'formulaire_ids'
        ? (selectedIds.length ? selectedIds : null)
        : null;

    const payload: RegleNotifCreate = {
      nom: form.nom.trim(),
      type_regle: form.type_regle,
      cible_entity_type: form.cible_entity_type,
      cible_type: form.cible_type,
      cible_ids,
      conditions,
      message_titre: form.message_titre,
      message_corps: form.message_corps,
      priorite: form.priorite,
      declencheur: form.declencheur,
      actif: form.actif,
    };

    setSaving(true);
    try {
      if (isEdit && regle) { await notifRegleUpdate(regle.id, payload); toast.success(tt("Règle mise à jour")); }
      else { await notifRegleCreate(payload); toast.success(tt("Règle créée")); }
      onSaved();
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur"));
    } finally {
      setSaving(false);
    }
  };

  const showEmployeSelector = form.cible_type === 'employes';
  const showFormSelector = form.cible_type === 'formulaire_ids';

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink-900/40 backdrop-blur-sm animate-fade-in" onClick={onClose} aria-hidden />
      <div className="relative panel w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-slide-up bg-white">
        <div className="flex items-center justify-between px-6 py-4 border-b-2 border-ink-100 sticky top-0 bg-white z-10">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-md flex items-center justify-center text-ink-900 shadow-raise" style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }}>
              <SlidersHorizontal className="h-4 w-4" strokeWidth={2.4} />
            </div>
            <div>
              <div className="label-micro">{isEdit ? tt("Modifier") : tt("Créer")}</div>
              <div className="font-display text-xl text-ink-900 leading-tight">{isEdit ? regle?.nom : tt("Nouvelle règle")}</div>
            </div>
          </div>
          <button onClick={onClose} className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-50 transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <Field label={tt("Nom de la règle")}>
            <input className={inputCls} value={form.nom} onChange={(e) => set('nom', e.target.value)} placeholder={tt("Ex : Absences répétées")} />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label={tt("Type de règle")}>
              <select
                className={inputCls}
                value={form.type_regle}
                onChange={(e) => setForm((p) => ({ ...p, type_regle: e.target.value as TypeRegleNotif, conditions: {} }))}
              >
                {TYPE_REGLE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </Field>
            <Field label={tt("Priorité")}>
              <select className={inputCls} value={form.priorite as string} onChange={(e) => set('priorite', e.target.value as NotifPriorite)}>
                {PRIORITE_OPTIONS.map((p) => <option key={p} value={p}>{metaFor(p).label}</option>)}
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label={tt("Type d'entité ciblée")}>
              <select className={inputCls} value={form.cible_entity_type as string} onChange={(e) => set('cible_entity_type', e.target.value as CibleEntityType)}>
                {ENTITY_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </Field>
            <Field label={tt("Cible")}>
              <select
                className={inputCls}
                value={form.cible_type as string}
                onChange={(e) => setForm((p) => ({ ...p, cible_type: e.target.value as CibleType, cible_ids: null }))}
              >
                {CIBLE_TYPE_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </Field>
          </div>

          {/* Sélecteur d'employés (aucune saisie manuelle d'ID) */}
          {showEmployeSelector && (
            <Field label={tt("Employés ciblés (laisser vide = tous les employés)")}>
              {loadingCibles ? (
                <LoadingBlock label={tt("Chargement des employés…")} />
              ) : employes.length === 0 ? (
                <div className="text-[12px] text-ink-500 px-3 py-2 rounded-md border-2 border-ink-200 bg-ink-50">{tt("Aucun employé disponible.")}</div>
              ) : (
                <div className="max-h-44 overflow-y-auto rounded-md border-2 border-ink-200 bg-white divide-y divide-ink-100">
                  {employes.map((emp) => {
                    const checked = selectedIds.includes(emp.id);
                    return (
                      <label key={emp.id} className="flex items-center gap-2 px-3 py-2 cursor-pointer hover:bg-ink-50 transition-colors">
                        <input type="checkbox" checked={checked} onChange={() => toggleId(emp.id)} className="h-4 w-4 accent-accent-500" />
                        <span className="text-[13px] text-ink-800">{emp.label}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </Field>
          )}

          {/* Sélecteur de formulaires (aucune saisie manuelle d'ID) */}
          {showFormSelector && (
            <Field label={tt("Formulaires ciblés (laisser vide = tous)")}>
              {loadingCibles ? (
                <LoadingBlock label={tt("Chargement des formulaires…")} />
              ) : forms.length === 0 ? (
                <div className="text-[12px] text-ink-500 px-3 py-2 rounded-md border-2 border-ink-200 bg-ink-50">{tt("Aucun formulaire disponible.")}</div>
              ) : (
                <div className="max-h-44 overflow-y-auto rounded-md border-2 border-ink-200 bg-white divide-y divide-ink-100">
                  {forms.map((f) => {
                    const checked = selectedIds.includes(f.id);
                    return (
                      <label key={f.id} className="flex items-center gap-2 px-3 py-2 cursor-pointer hover:bg-ink-50 transition-colors">
                        <input type="checkbox" checked={checked} onChange={() => toggleId(f.id)} className="h-4 w-4 accent-accent-500" />
                        <span className="text-[13px] text-ink-800">{f.name}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </Field>
          )}

          {/* Conditions — champs typés selon le type de règle (jamais de JSON) */}
          {condFields.length > 0 ? (
            <div className="rounded-md border-2 border-ink-200 bg-ink-50/40 px-4 py-3 space-y-3">
              <div className="label-micro text-ink-600">{tt("Conditions de déclenchement")}</div>
              <div className="grid grid-cols-2 gap-4">
                {condFields.map((f) => (
                  <Field key={f.key} label={f.label}>
                    {f.kind === 'number' && (
                      <input
                        type="number"
                        className={inputCls}
                        value={form.conditions?.[f.key] ?? ''}
                        onChange={(e) => setCond(f.key, e.target.value === '' ? '' : Number(e.target.value))}
                      />
                    )}
                    {f.kind === 'date' && (
                      <input
                        type="date"
                        className={inputCls}
                        value={form.conditions?.[f.key] ?? ''}
                        onChange={(e) => setCond(f.key, e.target.value)}
                      />
                    )}
                    {f.kind === 'enum' && (
                      <select
                        className={inputCls}
                        value={form.conditions?.[f.key] ?? (f.options?.[0]?.value ?? '')}
                        onChange={(e) => setCond(f.key, e.target.value)}
                      >
                        {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                    )}
                    {f.kind === 'bool' && (
                      <select
                        className={inputCls}
                        value={String(form.conditions?.[f.key] ?? false)}
                        onChange={(e) => setCond(f.key, e.target.value === 'true')}
                      >
                        <option value="true">{tt("Oui")}</option>
                        <option value="false">{tt("Non")}</option>
                      </select>
                    )}
                  </Field>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-md border-2 border-ink-200 bg-ink-50/40 px-4 py-3 text-[12px] text-ink-500">{tt("Ce type de règle ne nécessite aucune condition supplémentaire.")}</div>
          )}

          <Field label={tt("Titre du message")}>
            <input className={inputCls} value={form.message_titre} onChange={(e) => set('message_titre', e.target.value)} placeholder={tt("Titre affiché dans la notification")} />
          </Field>

          <Field label={tt("Corps du message")}>
            <textarea className={`${inputCls} min-h-[80px] resize-y`} value={form.message_corps} onChange={(e) => set('message_corps', e.target.value)} placeholder={tt("Texte du message…")} />
          </Field>

          <div className="grid grid-cols-2 gap-4 items-end">
            <Field label={tt("Déclencheur")}>
              <select className={inputCls} value={form.declencheur as string} onChange={(e) => set('declencheur', e.target.value as 'auto' | 'manuel')}>
                <option value="auto">{tt("Automatique")}</option>
                <option value="manuel">{tt("Manuel")}</option>
              </select>
            </Field>
            <label className="inline-flex items-center gap-2 h-[42px] px-3 rounded-md border-2 border-ink-200 cursor-pointer select-none">
              <input type="checkbox" checked={!!form.actif} onChange={(e) => set('actif', e.target.checked)} className="h-4 w-4 accent-accent-500" />
              <span className="text-[13px] font-semibold text-ink-800">{tt("Règle active")}</span>
            </label>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t-2 border-ink-100 sticky bottom-0 bg-white">
          <Button variant="outline" size="md" onClick={onClose}>{tt("Annuler")}</Button>
          <Button variant="primary" size="md" onClick={submit} loading={saving}>
            <Save className="h-3.5 w-3.5" /> {isEdit ? tt("Enregistrer") : tt("Créer la règle")}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

const inputCls = 'w-full h-[42px] px-3 rounded-md border-2 border-ink-200 bg-white text-[13px] text-ink-900 focus:border-accent-500 focus:outline-none transition-colors';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="label-micro mb-1.5 text-ink-600">{label}</div>
      {children}
    </div>
  );
}

/* ════════ KPI CARD ════════ */
function KpiCard({
  icon: Icon, label, value, ratio, tone, showPct = true,
}: {
  icon: any; label: string; value: number; ratio: number;
  tone: 'accent' | 'amber' | 'green'; showPct?: boolean;
}) {
  const tones = {
    accent: { bg: 'linear-gradient(180deg, #FFFDF2 0%, #FFFFFF 100%)', border: '#F5C518', iconBg: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)', iconColor: '#5C4400', valueColor: '#8A6500', bar: 'linear-gradient(90deg, #FFD43B 0%, #B88800 100%)', glow: 'rgba(245,197,24,0.35)' },
    amber:  { bg: 'linear-gradient(180deg, #FFFBEB 0%, #FFFFFF 100%)', border: '#FCD34D', iconBg: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)', iconColor: '#FFFFFF', valueColor: '#92400E', bar: 'linear-gradient(90deg, #FBBF24 0%, #D97706 100%)', glow: 'rgba(245,158,11,0.35)' },
    green:  { bg: 'linear-gradient(180deg, #F0FDF4 0%, #FFFFFF 100%)', border: '#86EFAC', iconBg: 'linear-gradient(135deg, #4ADE80 0%, #16A34A 100%)', iconColor: '#FFFFFF', valueColor: '#166534', bar: 'linear-gradient(90deg, #4ADE80 0%, #16A34A 100%)', glow: 'rgba(34,197,94,0.35)' },
  }[tone];

  return (
    <div className="relative overflow-hidden rounded-lg px-5 py-4 transition-all duration-200 hover:-translate-y-0.5" style={{ background: tones.bg, border: `1.5px solid ${tones.border}`, boxShadow: `0 1px 0 0 rgb(15 14 10 / 0.04), 0 2px 6px -1px ${tones.glow}` }}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-md flex items-center justify-center shadow-raise" style={{ background: tones.iconBg }}>
            <Icon className="h-4 w-4" style={{ color: tones.iconColor }} strokeWidth={2.5} />
          </div>
          <span className="label-micro" style={{ color: tones.valueColor, opacity: 0.75 }}>{label}</span>
        </div>
        {showPct && (
          <span className="text-[11px] font-mono font-bold tabular-nums px-1.5 py-0.5 rounded bg-white/80 border border-current/20" style={{ color: tones.valueColor }}>
            {Math.round((ratio || 0) * 100)}%
          </span>
        )}
      </div>
      <div className="font-display text-[44px] leading-none tracking-tight num mb-3" style={{ fontWeight: 400, color: tones.valueColor, letterSpacing: '-0.035em' }}>{value}</div>
      <div className="h-[5px] bg-white rounded-full overflow-hidden border border-ink-100">
        <div className="h-full rounded-full transition-all duration-500 ease-out" style={{ width: `${Math.max(2, Math.min(100, (ratio || 0) * 100))}%`, background: tones.bar }} />
      </div>
    </div>
  );
}

/* ════════ Ligne de notification ════════ */
function NotifRow({
  notif,
  delay,
  busy,
  isSelected,
  canArchive,
  onMarkRead,
  onToggleSelect,
  onArchive,
}: {
  notif: NotifItem;
  delay: number;
  busy: boolean;
  isSelected: boolean;
  canArchive: boolean;
  onMarkRead: () => void;
  onToggleSelect: () => void;
  onArchive: () => void;
}) {
  const meta = metaFor(notif.priorite);
  const Icon = meta.icon;
  const isUnread = !notif.lu;

  return (
    <li className="animate-slide-up" style={{ animationDelay: `${delay}ms` }}>
      <div
        className={[
          'relative overflow-hidden rounded-lg bg-white border-2 transition-all duration-200 flex items-start gap-3 px-4 py-3',
          isUnread ? '' : 'opacity-70',
          isSelected ? 'ring-2 ring-accent-400 ring-offset-1' : '',
        ].join(' ')}
        style={{
          borderColor: isUnread ? meta.solid : '#D9D6C6',
          boxShadow: isUnread
            ? `0 1px 0 0 rgb(15 14 10 / 0.04), 0 4px 12px -2px ${meta.glow}`
            : '0 1px 0 0 rgb(15 14 10 / 0.04)',
        }}
      >
        <span
          className="absolute start-0 top-0 bottom-0 w-1"
          style={{ background: meta.gradient }}
        />

        {/* Sélection : seulement disponible pour les notifications lues */}
        {canArchive && (
          <label
            className="mt-2 shrink-0 cursor-pointer"
            title={tt("Sélectionner pour archivage")}
          >
            <input
              type="checkbox"
              checked={isSelected}
              onChange={onToggleSelect}
              className="h-4 w-4 accent-accent-500"
              aria-label={tt("Sélectionner {{titre}}", { titre: notif.titre })}
            />
          </label>
        )}

        <div
          className="h-9 w-9 shrink-0 rounded-md flex items-center justify-center shadow-flat"
          style={{ background: meta.gradient }}
        >
          <Icon className="h-4 w-4 text-white" strokeWidth={2.5} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span
              className={`inline-flex items-center px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded border ${meta.tagCls}`}
            >
              {meta.label}
            </span>

            <span className="text-[13px] font-semibold text-ink-900 leading-snug">
              {notif.titre}
            </span>

            {isUnread && (
              <span
                className="inline-flex items-center gap-1 ms-auto text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full text-white"
                style={{ background: meta.gradient }}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />{tt("Nouveau")}</span>
            )}
          </div>

          {notif.corps && (
            <div className="text-[12px] text-ink-600 leading-relaxed">
              {notif.corps}
            </div>
          )}

          <div className="flex items-center gap-2 mt-3 flex-wrap">
            <span className="text-[11px] font-mono font-semibold text-ink-700 tabular-nums bg-ink-50 border border-ink-200 px-1.5 py-0.5 rounded">
              {formatDateTime(notif.timestamp)}
            </span>

            {isUnread ? (
              <Button
                variant="outline"
                size="sm"
                onClick={onMarkRead}
                loading={busy}
              >
                <Check className="h-3 w-3" strokeWidth={3} />{tt("Marquer lue")}</Button>
            ) : (
              <>
                <span className="inline-flex items-center gap-1 text-[10px] text-ink-500 font-semibold">
                  <Check className="h-2.5 w-2.5" strokeWidth={3} />{tt("Lue")}</span>

                {canArchive && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={onArchive}
                    loading={busy}
                  >
                    <Archive className="h-3 w-3" />{tt("Archiver")}</Button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}

/* ════════ Empty state ════════ */
function EmptyState({ icon: Icon, title, desc }: { icon: any; title: string; desc: string }) {
  return (
    <div className="panel py-16 text-center">
      <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-white border-2 border-accent-300 shadow-raise mb-4" style={{ background: 'linear-gradient(135deg, #FFF8D6 0%, #FFFFFF 100%)' }}>
        <Icon className="h-7 w-7 text-accent-600" />
      </div>
      <h3 className="font-display text-2xl text-ink-900 mb-2">{title}</h3>
      <p className="text-sm text-ink-600 max-w-md mx-auto">{desc}</p>
      <div className="mt-4 inline-flex items-center gap-1.5 text-success text-xs font-bold uppercase tracking-wider">
        <Sparkles className="h-3.5 w-3.5" />{" "}{tt("Tout est en ordre")}</div>
    </div>
  );
}

/* ════════ Helpers d'affichage ════════ */
function formatDateTime(raw?: string) {
  if (!raw) return '—';
  try {
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return raw;
    return d.toLocaleString(appLocale(), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  } catch { return raw; }
}