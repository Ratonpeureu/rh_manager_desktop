import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  Search, LogIn, Coffee, Play, LogOut, Clock, Users,
  TrendingUp, CheckCircle2, Pause,
  Sparkles, Activity, Hand, ArrowRight, X, Check,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  presenceQuickPointage,
  presenceManualPointage,
  presenceSearch,
  presenceStats,
} from '@/lib/api_routes/pointage_api';
import { getEmployes } from '@/lib/api_routes/emp_api'
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Field } from '@/components/ui/Field';
import { LoadingBlock, Spinner } from '@/components/ui/Loading';
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

type PointageAction = 'arrivee' | 'pause' | 'fin_pause' | 'depart';

export interface Employe {
  id: number | string;
  nom: string;
  prenom: string;
  matricule: string;
  poste?: string;
  avatar_url?: string;
  photo_b64?: string;
  [key: string]: any;
}

interface BadgeFeedback {
  id: number;
  employe: Employe;
  action: PointageAction;
  timestamp: Date;
}

/* ════════════════════════════════════════════════════════════════════════
   ACTION META — 4 couleurs VIVES qui se détachent du style sobre
   ════════════════════════════════════════════════════════════════════════ */

type ActionMeta = {
  label: string;
  sub: string;
  icon: any;
  /** Gradient principal du bouton */
  gradient: string;
  /** Couleur "solide" pour les highlights */
  solid: string;
  /** Couleur foncée pour bordures / hover */
  dark: string;
  /** Glow rgba */
  glow: string;
  /** Lettre raccourci clavier */
  key: string;
};

const ACTION_META: Record<PointageAction, ActionMeta> = {
  arrivee: {
    label: tt("Arrivée"),
    sub: tt("Entrée du jour"),
    icon: LogIn,
    gradient: 'linear-gradient(135deg, #34D399 0%, #059669 100%)',
    solid: '#10B981',
    dark: '#047857',
    glow: 'rgba(16, 185, 129, 0.55)',
    key: '1',
  },
  pause: {
    label: tt("Pause"),
    sub: tt("Début de pause"),
    icon: Coffee,
    gradient: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)',
    solid: '#F59E0B',
    dark: '#B45309',
    glow: 'rgba(245, 158, 11, 0.55)',
    key: '2',
  },
  fin_pause: {
    label: tt("Fin pause"),
    sub: tt("Reprise du travail"),
    icon: Play,
    gradient: 'linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)',
    solid: '#3B82F6',
    dark: '#1D4ED8',
    glow: 'rgba(59, 130, 246, 0.55)',
    key: '3',
  },
  depart: {
    label: tt("Départ"),
    sub: tt("Sortie du jour"),
    icon: LogOut,
    gradient: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)',
    solid: '#EF4444',
    dark: '#B91C1C',
    glow: 'rgba(239, 68, 68, 0.55)',
    key: '4',
  },
};

const ACTIONS_LIST: PointageAction[] = ['arrivee', 'pause', 'fin_pause', 'depart'];

/* ════════════════════════════════════════════════════════════════════════
   HELPERS
   ════════════════════════════════════════════════════════════════════════ */

function formatClock(d: Date) {
  return d.toLocaleTimeString(appLocale(), { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
function formatDate(d: Date) {
  return d.toLocaleDateString(appLocale(), {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
}

function useIdle(delayMs: number) {
  const [idle, setIdle] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const reset = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (idle) setIdle(false);
      timerRef.current = setTimeout(() => setIdle(true), delayMs);
    };
    const events: (keyof WindowEventMap)[] = ['mousemove','mousedown','keydown','touchstart','scroll','wheel'];
    events.forEach((ev) => window.addEventListener(ev, reset, { passive: true }));
    reset();
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      events.forEach((ev) => window.removeEventListener(ev, reset));
    };
  }, [delayMs, idle]);
  return idle;
}

/* ════════════════════════════════════════════════════════════════════════
   PAGE
   ════════════════════════════════════════════════════════════════════════ */

export default function PointagePage() {
  const [now, setNow] = useState(() => new Date());
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<Employe[]>([]);
  const [allEmps, setAllEmps] = useState<Employe[]>([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const [feedback, setFeedback] = useState<BadgeFeedback | null>(null);

  /** Action choisie (étape 1). Toujours libre, ne dépend d'aucun état serveur. */
  const [action, setAction] = useState<PointageAction>('arrivee');

  /** Pointage en cours pour un employé donné (id), pour l'animation locale */
  const [pendingId, setPendingId] = useState<number | string | null>(null);

  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const feedbackCounter = useRef(0);
  const idle = useIdle(5 * 60 * 1000);
  const searchInputRef = useRef<HTMLInputElement>(null);

  /* ── clock ── */
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  /* ── data initiale + refresh stats (DB = source de vérité) ── */
  const refresh = useCallback(async () => {
    try {
      const [emps, st] = await Promise.all([getEmployes(), presenceStats()]);
      setAllEmps(emps);
      setStats(st);
    } catch (e: any) {
      toast.error(e.message ?? tt("Erreur de chargement"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 30_000);
    return () => clearInterval(t);
  }, [refresh]);

  /* ── search ── */
  useEffect(() => {
    if (!search.trim()) { setResults([]); return; }
    let cancelled = false;
    setSearching(true);
    const t = setTimeout(async () => {
      try {
        const r = await presenceSearch(search.trim());
        if (!cancelled) setResults(r);
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 250);
    return () => { cancelled = true; clearTimeout(t); };
  }, [search]);

  /* ── feedback overlay ── */
  const showFeedback = useCallback((employe: Employe, a: PointageAction) => {
    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
    feedbackCounter.current += 1;
    const id = feedbackCounter.current;
    setFeedback({ id, employe, action: a, timestamp: new Date() });
    feedbackTimerRef.current = setTimeout(() => {
      setFeedback((cur) => (cur && cur.id === id ? null : cur));
      feedbackTimerRef.current = null;
    }, 2200);
  }, []);

  useEffect(() => () => {
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
  }, []);

  /* ── Raccourcis clavier 1/2/3/4 pour choisir l'action ── */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;
      if (e.key === '1') setAction('arrivee');
      else if (e.key === '2') setAction('pause');
      else if (e.key === '3') setAction('fin_pause');
      else if (e.key === '4') setAction('depart');
      else if (e.key === '/') { e.preventDefault(); searchInputRef.current?.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /* ── POINTAGE : pas de logique côté client, on envoie et basta ── */
  const punch = useCallback(async (emp: Employe) => {
    if (pendingId) return;
    setPendingId(emp.id);
    const sentAction = action;
    try {
      await presenceQuickPointage(String(emp.id), sentAction);
      showFeedback(emp, sentAction);
      // pas de toast en plus, l'overlay est l'animation
      // on rafraîchit en arrière-plan pour mettre à jour les stats DB
      refresh();
      // Reset clavier-friendly : on garde l'action sélectionnée, l'opérateur enchaîne
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur de pointage"));
    } finally {
      // léger délai pour laisser l'anim se voir
      setTimeout(() => setPendingId(null), 600);
    }
  }, [action, pendingId, refresh, showFeedback]);

  const displayList: Employe[] = useMemo(() => {
    if (search.trim()) return results;
    return allEmps.slice(0, 60);
  }, [search, results, allEmps]);

  if (loading) return <LoadingBlock label={tt("Chargement du pointage…")} />;

  const currentMeta = ACTION_META[action];

  return (
    <div className="relative space-y-6 pb-16 animate-fade-in">
      {/* ═══════ HEADER ═══════ */}
      <header
        className="relative panel overflow-hidden animate-slide-up"
        style={{ background: 'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 55%, #FFFDF2 100%)' }}
      >
        <div
          className="absolute inset-0 pointer-events-none opacity-50"
          style={{
            backgroundImage: 'radial-gradient(rgba(15,14,10,0.06) 1px, transparent 1px)',
            backgroundSize: '14px 14px',
          }}
        />
        <div
          className="absolute -top-24 -end-24 h-72 w-72 rounded-full pointer-events-none transition-all duration-500"
          style={{ background: `radial-gradient(circle, ${currentMeta.glow} 0%, transparent 70%)` }}
        />
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />

        <div className="relative flex items-end justify-between gap-6 flex-wrap px-6 lg:px-8 py-6">
          <div>
            <div className="label-micro mb-3 flex items-center gap-2">
              <Activity className="h-3 w-3 text-accent-600" />{tt("Station de badgeage · Temps réel")}</div>
            <h1 className="font-display text-4xl md:text-5xl leading-[1.05] text-ink-900 tracking-tight">{tt("Pointage")}{" "}<em className="not-italic relative inline-block">
                <span className="relative z-10 text-gradient-y">{tt("temps réel")}</span>
                <span
                  className="absolute start-0 end-0 bottom-1 h-3 -z-0 rounded-sm"
                  style={{ background: 'linear-gradient(90deg, rgba(245,197,24,0.4) 0%, rgba(245,197,24,0.15) 100%)' }}
                />
              </em>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-ink-600">
              <span className="font-semibold text-ink-900">1.</span>{" "}{tt("Choisis l'action ·")}{" "}<span className="font-semibold text-ink-900">2.</span>{" "}{tt("Sélectionne l'employé ·")}</p>
          </div>
          <div className="flex flex-col items-end gap-1 rounded-md border border-ink-200 bg-white px-5 py-3 shadow-raise">
            <div className="label-micro">{formatDate(now)}</div>
            <div className="font-mono text-3xl font-bold tabular-nums text-ink-900">{formatClock(now)}</div>
          </div>
        </div>
      </header>

      {/* ═══════ STATS ═══════ */}
      {stats && (
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatPill icon={Users}        label={tt("Effectif")}  value={stats.total_employes ?? stats.total ?? '—'} tone="ink" />
          <StatPill icon={CheckCircle2} label={tt("En service")} value={stats.en_service ?? stats.presents ?? '—'} tone="emerald" />
          <StatPill icon={Pause}        label={tt("En pause")}   value={stats.en_pause ?? '—'} tone="amber" />
          <StatPill icon={TrendingUp}   label={tt("Absents")}    value={stats.absents ?? '—'} tone="rose" />
        </section>
      )}

      {/* ═══════════════════════════════════════════════════════════════════
          STEP 1 — SELECTEUR D'ACTION (TRÈS VISIBLE, COULEURS VIVES)
          ═══════════════════════════════════════════════════════════════════ */}
      <section className="animate-slide-up">
        <div className="flex items-center gap-3 mb-4">
          <div
            className="h-9 w-9 rounded-md flex items-center justify-center text-white font-display text-lg font-bold shadow-raise"
            style={{ background: 'linear-gradient(135deg, #F5C518 0%, #B88800 100%)' }}
          >
            1
          </div>
          <div>
            <div className="label-micro">{tt("Étape 1")}</div>
            <div className="font-display text-xl text-ink-900 leading-tight">{tt("Choisis l'action à pointer")}</div>
          </div>
          <div className="ms-auto hidden sm:flex items-center gap-1.5 text-[11px] text-ink-500 font-mono font-semibold">
            <kbd className="px-1.5 py-0.5 bg-white border border-ink-300 rounded shadow-flat">1</kbd>
            <kbd className="px-1.5 py-0.5 bg-white border border-ink-300 rounded shadow-flat">2</kbd>
            <kbd className="px-1.5 py-0.5 bg-white border border-ink-300 rounded shadow-flat">3</kbd>
            <kbd className="px-1.5 py-0.5 bg-white border border-ink-300 rounded shadow-flat">4</kbd>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
          {ACTIONS_LIST.map((a) => (
            <ActionPicker
              key={a}
              action={a}
              active={action === a}
              onClick={() => setAction(a)}
            />
          ))}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          STEP 2 — LISTE EMPLOYÉS (CLIC = POINTAGE)
          ═══════════════════════════════════════════════════════════════════ */}
      <section className="animate-slide-up">
        <div className="flex items-center gap-3 mb-4 flex-wrap">
          <div
            className="h-9 w-9 rounded-md flex items-center justify-center text-white font-display text-lg font-bold shadow-raise"
            style={{ background: currentMeta.gradient }}
          >
            2
          </div>
          <div>
            <div className="label-micro">{tt("Étape 2")}</div>
            <div className="font-display text-xl text-ink-900 leading-tight">{tt("Sélectionne l'employé pour pointer")}{" "}<span
                className="px-2 py-0.5 rounded-md text-white text-base font-bold inline-flex items-center gap-1.5 ms-1 shadow-flat"
                style={{ background: currentMeta.gradient }}
              >
                <currentMeta.icon className="h-4 w-4" strokeWidth={2.6} />
                {currentMeta.label}
              </span>
            </div>
          </div>
          <div className="ms-auto text-xs text-ink-500 font-semibold">{tt("{{count}} affiché(s)", { count: displayList.length })}</div>
        </div>

        <div className="panel overflow-hidden">
          {/* Barre de recherche */}
          <div className="p-4 border-b-2 border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent">
            <div className="relative">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <Input
                ref={searchInputRef}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tt("Rechercher par nom, prénom, matricule…    [ / ]")}
                className="ps-9 pe-9 h-12 text-base"
              />
              {searching && (
                <div className="absolute end-3 top-1/2 -translate-y-1/2">
                  <Spinner className="h-4 w-4" />
                </div>
              )}
              {search && !searching && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Grille employés */}
          <div className="p-4 max-h-[640px] overflow-y-auto">
            {displayList.length === 0 ? (
              <div className="py-16 text-center">
                <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white border border-ink-200 shadow-raise mb-3">
                  <Users className="h-6 w-6 text-ink-400" />
                </div>
                <div className="text-sm text-ink-600 font-medium">
                  {search ? tt("Aucun résultat") : tt("Aucun employé")}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {displayList.map((emp) => (
                  <EmployeeCard
                    key={emp.id}
                    emp={emp}
                    meta={currentMeta}
                    pending={pendingId === emp.id}
                    disabled={pendingId !== null && pendingId !== emp.id}
                    onClick={() => punch(emp)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ═══════ SAISIE MANUELLE (matricule direct, secours) ═══════ */}
      <ManualEntry
        action={action}
        onDone={refresh}
        onFeedback={showFeedback}
        employes={allEmps}
      />

      {/* ═══════ FEEDBACK OVERLAY (animation puis disparaît) ═══════ */}
      {feedback && <BadgeConfirmCard key={feedback.id} feedback={feedback} />}

      {/* ═══════ AFK ═══════ */}
      {idle && !feedback && <AfkOverlay />}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   ACTION PICKER — gros bouton coloré
   ════════════════════════════════════════════════════════════════════════ */

function ActionPicker({
  action, active, onClick,
}: { action: PointageAction; active: boolean; onClick: () => void }) {
  const m = ACTION_META[action];
  const Icon = m.icon;
  return (
    <button
      onClick={onClick}
      className={[
        'group relative overflow-hidden rounded-xl text-start transition-all duration-200',
        'active:translate-y-px',
        active
          ? 'scale-[1.02] -translate-y-1'
          : 'hover:-translate-y-0.5',
      ].join(' ')}
      style={{
        background: active ? m.gradient : '#FFFFFF',
        border: active ? `2px solid ${m.dark}` : '2px solid #D9D6C6',
        boxShadow: active
          ? `0 8px 24px -4px ${m.glow}, inset 0 1px 0 0 rgba(255,255,255,0.3)`
          : '0 1px 0 0 rgb(15 14 10 / 0.04), 0 2px 4px -1px rgb(15 14 10 / 0.06)',
      }}
    >
      {/* halo lumineux quand actif */}
      {active && (
        <div
          className="absolute -top-12 -end-12 h-32 w-32 rounded-full pointer-events-none animate-pulse"
          style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.5) 0%, transparent 70%)' }}
        />
      )}

      {/* Touche clavier en coin */}
      <span
        className={[
          'absolute top-2 end-2 h-6 w-6 rounded inline-flex items-center justify-center font-mono text-[11px] font-bold border transition-all',
          active ? 'bg-white/95 text-ink-900 border-white shadow-flat' : 'bg-ink-50 text-ink-600 border-ink-200',
        ].join(' ')}
      >
        {m.key}
      </span>

      <div className="relative p-4 sm:p-5">
        <div
          className={[
            'h-14 w-14 rounded-xl flex items-center justify-center mb-4 transition-all duration-200',
            active ? 'bg-white/95 shadow-raise' : '',
          ].join(' ')}
          style={!active ? { background: m.gradient, boxShadow: `0 4px 12px -2px ${m.glow}` } : {}}
        >
          <Icon
            className="h-7 w-7"
            strokeWidth={2.6}
            style={{ color: active ? m.dark : '#FFFFFF' }}
          />
        </div>

        <div
          className={[
            'font-display text-2xl leading-none font-bold transition-colors',
            active ? 'text-white' : 'text-ink-900',
          ].join(' ')}
        >
          {m.label}
        </div>
        <div
          className={[
            'mt-1.5 text-[12px] font-medium transition-colors',
            active ? 'text-white/90' : 'text-ink-500',
          ].join(' ')}
        >
          {m.sub}
        </div>

        {active && (
          <div className="mt-3 inline-flex items-center gap-1.5 px-2 py-1 rounded bg-white/95 text-[11px] font-bold uppercase tracking-wider shadow-flat" style={{ color: m.dark }}>
            <Check className="h-3 w-3" strokeWidth={3} />{tt("Sélectionné")}</div>
        )}
      </div>
    </button>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   EMPLOYEE CARD
   ════════════════════════════════════════════════════════════════════════ */

function EmployeeCard({
  emp, meta, pending, disabled, onClick,
}: {
  emp: Employe;
  meta: ActionMeta;
  pending: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      disabled={pending || disabled}
      className={[
        'group relative overflow-hidden rounded-lg text-start transition-all duration-200',
        'border-2 bg-white p-3',
        pending ? 'scale-[1.04] z-10' : 'hover:-translate-y-0.5 hover:shadow-raise',
        disabled ? 'opacity-40 cursor-not-allowed' : '',
      ].join(' ')}
      style={{
        borderColor: pending ? meta.solid : '#D9D6C6',
        boxShadow: pending ? `0 12px 28px -6px ${meta.glow}` : undefined,
      }}
    >
      {/* halo quand pending */}
      {pending && (
        <div
          className="absolute inset-0 pointer-events-none animate-pulse"
          style={{ background: `radial-gradient(circle at center, ${meta.glow} 0%, transparent 70%)` }}
        />
      )}

      <div className="relative flex items-center gap-3">
        <Avatar emp={emp} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold text-ink-900">
            {emp.nom} {emp.prenom}
          </div>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="font-mono text-[10px] font-semibold text-ink-600 bg-ink-100 px-1.5 py-0.5 rounded">
              {emp.matricule}
            </span>
          </div>
          {emp.poste && (
            <div className="text-[11px] text-ink-500 truncate mt-0.5">{emp.poste}</div>
          )}
        </div>
        {pending ? (
          <div
            className="h-9 w-9 shrink-0 rounded-md flex items-center justify-center text-white shadow-raise animate-pulse"
            style={{ background: meta.gradient }}
          >
            <Spinner className="h-4 w-4 text-white" />
          </div>
        ) : (
          <div
            className="h-9 w-9 shrink-0 rounded-md flex items-center justify-center text-white opacity-0 group-hover:opacity-100 group-hover:scale-100 scale-90 transition-all"
            style={{ background: meta.gradient, boxShadow: `0 4px 12px -2px ${meta.glow}` }}
          >
            <ArrowRight className="h-4 w-4" strokeWidth={2.6} />
          </div>
        )}
      </div>
    </button>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   BADGE FEEDBACK CARD (animation 2s puis disparaît)
   ════════════════════════════════════════════════════════════════════════ */

function BadgeConfirmCard({ feedback }: { feedback: BadgeFeedback }) {
  const { employe, action, timestamp } = feedback;
  const m = ACTION_META[action];
  const Icon = m.icon;

  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex items-start justify-center pt-20">
      <div
        className="pointer-events-auto relative w-[92%] max-w-md overflow-hidden rounded-2xl animate-slide-up"
        style={{
          background: 'linear-gradient(180deg, #FFFFFF 0%, #FAFAF7 100%)',
          border: `3px solid ${m.solid}`,
          boxShadow: `0 25px 50px -12px ${m.glow}, 0 0 0 4px ${m.glow}`,
        }}
      >
        {/* halo */}
        <div
          className="absolute -top-16 -end-16 h-48 w-48 rounded-full pointer-events-none"
          style={{ background: m.gradient, filter: 'blur(40px)', opacity: 0.4 }}
        />

        {/* progress bar 2s */}
        <div className="absolute start-0 top-0 h-1.5 w-full overflow-hidden bg-ink-100">
          <div
            className="h-full"
            style={{
              background: m.gradient,
              animation: 'shrink 2.2s linear forwards',
            }}
          />
        </div>

        <div className="relative p-6">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className="relative h-14 w-14 rounded-xl flex items-center justify-center text-white shadow-raise"
                style={{ background: m.gradient }}
              >
                <Icon className="h-7 w-7" strokeWidth={2.6} />
                <span className="absolute -end-1 -top-1 flex h-3.5 w-3.5">
                  <span
                    className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75"
                    style={{ background: m.solid }}
                  />
                  <span
                    className="relative inline-flex h-3.5 w-3.5 rounded-full border-2 border-white"
                    style={{ background: m.solid }}
                  />
                </span>
              </div>
              <div>
                <div className="label-micro" style={{ color: m.dark }}>{m.sub}</div>
                <div className="font-display text-3xl leading-none font-bold" style={{ color: m.dark }}>
                  {m.label}
                </div>
              </div>
            </div>
            <div className="text-end">
              <div className="label-micro">{tt("Heure")}</div>
              <div className="font-mono text-base font-bold tabular-nums text-ink-900">
                {formatClock(timestamp)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 p-3 rounded-lg bg-ink-50 border border-ink-200">
            <BigAvatar emp={employe} />
            <div className="min-w-0 flex-1">
              <div className="truncate font-display text-xl text-ink-900 font-bold">
                {employe.nom} {employe.prenom}
              </div>
              <div className="mt-1 flex items-center gap-2 text-sm text-ink-600">
                <span className="rounded-md bg-white px-1.5 py-0.5 font-mono text-xs font-semibold text-ink-800 border border-ink-200 shadow-flat">
                  {employe.matricule}
                </span>
                {employe.poste && <span className="truncate font-medium">{employe.poste}</span>}
              </div>
            </div>
            <Sparkles className="h-6 w-6 animate-pulse" style={{ color: m.solid }} />
          </div>

          <div
            className="mt-4 flex items-center justify-center gap-2 py-2 rounded-md font-bold text-sm text-white uppercase tracking-wider"
            style={{ background: m.gradient, boxShadow: `inset 0 1px 0 rgba(255,255,255,0.3)` }}
          >
            <Check className="h-4 w-4" strokeWidth={3} />{tt("Pointage enregistré")}</div>
        </div>
      </div>

      <style>{`
        @keyframes shrink {
          from { width: 100%; }
          to { width: 0%; }
        }
      `}</style>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   AFK OVERLAY
   ════════════════════════════════════════════════════════════════════════ */

function AfkOverlay() {
  const [t, setT] = useState(() => new Date());
  useEffect(() => {
    const it = setInterval(() => setT(new Date()), 1000);
    return () => clearInterval(it);
  }, []);
  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center bg-ink-900/40 backdrop-blur-sm animate-fade-in">
      <div className="pointer-events-auto flex flex-col items-center gap-6 rounded-2xl border border-ink-200 bg-white/95 px-12 py-10 shadow-raise-lg">
        <div className="relative">
          <div className="absolute inset-0 animate-ping rounded-full bg-accent-300/60" />
          <div
            className="relative flex h-20 w-20 items-center justify-center rounded-full text-ink-900 shadow-xl"
            style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }}
          >
            <Hand className="h-10 w-10" strokeWidth={2.5} />
          </div>
        </div>
        <div className="text-center">
          <div className="font-display text-3xl text-ink-900">{tt("En veille")}</div>
          <p className="mt-1 text-sm text-ink-600">{tt("Touchez l'écran ou bougez la souris pour reprendre.")}</p>
        </div>
        <div className="font-mono text-5xl font-bold tabular-nums text-ink-900">{formatClock(t)}</div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   STAT PILL
   ════════════════════════════════════════════════════════════════════════ */

function StatPill({
  icon: Icon, label, value, tone,
}: {
  icon: any; label: string; value: any;
  tone: 'ink' | 'emerald' | 'amber' | 'rose';
}) {
  const tones = {
    ink:     { bg: '#FFFFFF', border: '#D9D6C6', text: '#2F2D24', icon: '#494638', accent: 'linear-gradient(135deg, #928E7C 0%, #494638 100%)' },
    emerald: { bg: '#FFFFFF', border: '#A7F3D0', text: '#065F46', icon: '#FFFFFF', accent: 'linear-gradient(135deg, #34D399 0%, #059669 100%)' },
    amber:   { bg: '#FFFFFF', border: '#FDE68A', text: '#92400E', icon: '#FFFFFF', accent: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)' },
    rose:    { bg: '#FFFFFF', border: '#FECACA', text: '#991B1B', icon: '#FFFFFF', accent: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)' },
  }[tone];

  return (
    <div
      className="flex items-center gap-3 rounded-lg px-4 py-3 panel-hover transition-all hover:-translate-y-0.5"
      style={{ background: tones.bg, border: `1px solid ${tones.border}` }}
    >
      <div
        className="h-10 w-10 rounded-md flex items-center justify-center shadow-raise"
        style={{ background: tones.accent }}
      >
        <Icon className="h-5 w-5" style={{ color: tones.icon }} strokeWidth={2.4} />
      </div>
      <div className="min-w-0">
        <div className="label-micro" style={{ color: tones.text, opacity: 0.7 }}>{label}</div>
        <div className="font-mono text-2xl font-bold tabular-nums" style={{ color: tones.text }}>{value}</div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   MANUAL ENTRY (saisie matricule de secours)
   ════════════════════════════════════════════════════════════════════════ */

function ManualEntry({
  action, onDone, onFeedback, employes,
}: {
  action: PointageAction;
  onDone: () => void;
  onFeedback: (emp: Employe, action: PointageAction) => void;
  employes: Employe[];
}) {
  const [matricule, setMatricule] = useState('');
  const [busy, setBusy] = useState(false);
  const meta = ACTION_META[action];

  const handle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matricule.trim()) return;
    setBusy(true);
    try {
      const emp = employes.find(
        (x) => x.matricule?.toLowerCase() === matricule.trim().toLowerCase()
      );
      if (!emp) {
        toast.error(tt("Matricule introuvable"));
        return;
      }
      // On envoie via presenceQuickPointage avec l'ID
      await presenceQuickPointage(String(emp.id), action);
      onFeedback(emp, action);
      setMatricule('');
      onDone();
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur saisie manuelle"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <details className="panel group animate-slide-up">
      <summary className="px-5 py-3 cursor-pointer flex items-center gap-2 list-none border-b border-transparent group-open:border-ink-200">
        <Clock className="h-3.5 w-3.5 text-ink-500" />
        <span className="label-micro">{tt("Saisie manuelle par matricule")}</span>
        <span className="ms-auto text-[11px] text-ink-500 font-medium group-open:hidden">{tt("Cliquer pour ouvrir")}</span>
      </summary>
      <form onSubmit={handle} className="p-5">
        <div className="flex flex-col sm:flex-row gap-3 items-end">
          <Field label={tt("Matricule")} className="flex-1 w-full">
            <Input
              value={matricule}
              onChange={(e) => setMatricule(e.target.value)}
              placeholder={tt("Ex : EMP-001")}
              required
            />
          </Field>
          <Button
            type="submit"
            disabled={busy || !matricule.trim()}
            className="w-full sm:w-auto"
            style={{
              background: meta.gradient,
              border: `1px solid ${meta.dark}`,
              boxShadow: `0 4px 12px -2px ${meta.glow}`,
              color: '#FFFFFF',
            }}
          >
            {busy ? <Spinner className="h-4 w-4" /> : (
              <>
                <meta.icon className="h-3.5 w-3.5" strokeWidth={2.6} />{tt("Pointer · {{label}}", { label: meta.label })}</>
            )}
          </Button>
        </div>
      </form>
    </details>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   AVATARS
   ════════════════════════════════════════════════════════════════════════ */

function Avatar({ emp }: { emp: Employe }) {
  const initials = `${emp.nom?.[0] ?? ''}${emp.prenom?.[0] ?? ''}`.toUpperCase() || '?';
  const src = emp.avatar_url || (emp.photo_b64 ? `data:image/png;base64,${emp.photo_b64}` : undefined);
  return (
    <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-md bg-ink-100 font-mono text-sm font-bold text-ink-700 border border-ink-200 shadow-flat">
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : initials}
    </div>
  );
}

function BigAvatar({ emp }: { emp: Employe }) {
  const initials = `${emp.nom?.[0] ?? ''}${emp.prenom?.[0] ?? ''}`.toUpperCase() || '?';
  const src = emp.avatar_url || (emp.photo_b64 ? `data:image/png;base64,${emp.photo_b64}` : undefined);
  return (
    <div
      className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white font-display text-2xl font-bold text-ink-900 shadow-raise"
      style={{ border: '2px solid #F5C518' }}
    >
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : initials}
    </div>
  );
}