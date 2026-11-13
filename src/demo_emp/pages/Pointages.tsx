import React, { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  TrendingUp,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  Activity,
  CheckCircle2,
  Sparkles,
  AlertTriangle,
  LogIn,
  LogOut,
  Coffee,
  Award,
  Target,
  Info,
  Ban,
  MinusCircle,
  AlertCircle } from
'lucide-react';
import {
  useApi,
  type HeuresSupMois,
  type SuiviTemps,
  type HeuresSupDetail } from
'../lib/api';
import { Panel, EmptyState } from '../components/Panel';
import { Badge } from '../components/Badge';
import { Skeleton, SkeletonList } from '../components/Skeleton';
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';
type Props = {
  onBack?: () => void;
};
type PointageRaw = {
  date_jour: string;
  heure_arrivee?: string;
  heure_depart?: string;
  statut?: string;
  temps_travail_min?: number;
};
type DayMerged = HeuresSupDetail & {
  statut?: string;
  temps_travail_min?: number;
};
/* ─── TYPES BACKEND PLANNING (stricts, depuis le router) ────────── */
interface HorairePrevu {
  debut: string;
  fin: string;
  pause: string;
}
interface PlanningJour {
  date: string;
  jour_semaine: string;
  est_off: boolean;
  est_suspension: boolean;
  statut_pointage: string | null;
  heure_arrivee: string | null;
  heure_depart: string | null;
  horaire_prevu: HorairePrevu;
}
interface PlanningMoisEnrichi {
  annee: number;
  mois: number;
  source_planning: string;
  nb_jours_suspension: number;
  jours: PlanningJour[];
}
interface KpiData {
  employe_id: string;
  score_evaluation: number | null;
  kpi_atteint: boolean | null;
  impact_primes: string;
  note: string;
}
const JOUR_INDEX: Record<string, number> = {
  lundi: 0,
  mardi: 1,
  mercredi: 2,
  jeudi: 3,
  vendredi: 4,
  samedi: 5,
  dimanche: 6
};
export function Pointages({ onBack }: Props) {
  const api = useApi();
  const [periode, setPeriode] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [suivi, setSuivi] = useState<SuiviTemps | null>(null);
  const [hs, setHs] = useState<HeuresSupMois | null>(null);
  const [pointagesRaw, setPointagesRaw] = useState<PointageRaw[] | null>(null);
  const [kpi, setKpi] = useState<KpiData | null>(null);
  const [planning, setPlanning] = useState<PlanningMoisEnrichi | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<
    'liste' | 'calendrier' | 'graphique' | 'planning'>(
    'liste');
  useEffect(() => {
    let alive = true;
    setLoading(true);
    const [annee, mois] = periode.split('-').map(Number);
    Promise.all([
    api(`/suivi-temps?periode=${periode}`).catch(() => null),
    api(`/heures-sup?periode=${periode}`).catch(() => null),
    api(`/pointages?limit=90`).catch(() => []),
    api(`/kpi`).catch(() => null),
    api(`/planning/mois-enrichi?annee=${annee}&mois=${mois}`).catch(
      () => null
    )]
    ).then(([s, h, p, k, pl]) => {
      if (!alive) return;
      setSuivi(s as SuiviTemps | null);
      setHs(h as HeuresSupMois | null);
      setPointagesRaw(Array.isArray(p) ? p : []);
      setKpi(k as KpiData | null);
      setPlanning(pl as PlanningMoisEnrichi | null);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [api, periode]);
  /* ── Fusion suivi-temps (HS + heures) + pointages (statut) ────── */
  const days: DayMerged[] = useMemo(() => {
    const base = suivi?.details || hs?.details || [];
    if (!pointagesRaw) return base;
    const map = new Map(pointagesRaw.map((p) => [p.date_jour, p]));
    return base.map((d) => {
      const p = map.get(d.date_jour);
      return {
        ...d,
        statut: p?.statut,
        temps_travail_min: p?.temps_travail_min
      };
    });
  }, [suivi, hs, pointagesRaw]);
  /* ── Heures travaillées par jour (depuis /suivi-temps) ────────── */
  const heuresParJour = useMemo(() => {
    const m = new Map<
      string,
      {
        trav: number;
        sup: number;
      }>(
    );
    suivi?.details?.forEach((d) => {
      m.set(d.date_jour, {
        trav: d.heures_travaillees,
        sup: d.heures_sup
      });
    });
    return m;
  }, [suivi]);
  const shiftMonth = (delta: number) => {
    const [y, m] = periode.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    setPeriode(
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    );
  };
  const periodeLabel = useMemo(() => {
    const [y, m] = periode.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString(appLocale(), {
      month: 'long',
      year: 'numeric'
    });
  }, [periode]);
  const totalHs = suivi?.total_heures_sup ?? hs?.total_heures_sup ?? 0;
  const totalTravaillees =
  suivi?.total_heures_travaillees ?? hs?.total_heures_travaillees ?? 0;
  const joursTravailles =
  suivi?.jours_travailles ??
  days.filter((d) => d.heures_travaillees > 0).length;
  const joursAbsence = suivi?.jours_absence ?? 0;
  const retards = days.filter((d) => d.statut === 'retard').length;
  const joursAvecHs = days.filter((d) => d.heures_sup > 0);
  const leadingBlanks = planning?.jours?.length ?
  JOUR_INDEX[planning.jours[0].jour_semaine] ?? 0 :
  0;
  /* ── Aujourd'hui ─────────────────────────────────────────────── */
  const today = useMemo(() => {
    const t = new Date().toISOString().slice(0, 10);
    return (
      days.find((d) => d.date_jour === t) ||
      pointagesRaw?.find((p) => p.date_jour === t));

  }, [days, pointagesRaw]);
  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div
        className="relative overflow-hidden rounded-2xl border border-ink-200/70 bg-white shadow-raise"
        style={{
          boxShadow:
          '0 1px 0 rgba(255,255,255,.6) inset, 0 8px 18px -10px rgba(40,30,5,.18)'
        }}>
        
        <div
          className="pointer-events-none absolute -top-32 -end-20 w-[420px] h-[420px] rounded-full opacity-40 blur-3xl"
          style={{
            background:
            'radial-gradient(circle, rgba(245,197,24,0.4) 0%, transparent 60%)'
          }} />
        
        <div
          className="pointer-events-none absolute -bottom-24 -start-16 w-[320px] h-[320px] rounded-full opacity-30 blur-3xl"
          style={{
            background:
            'radial-gradient(circle, rgba(167,139,250,0.35) 0%, transparent 60%)'
          }} />
        
        <div className="pointer-events-none absolute inset-0 bg-dotted bg-dot-18 opacity-40" />
        <div className="relative px-6 sm:px-8 py-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            {onBack &&
            <button
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-500 hover:text-ink-900 mb-3 transition-colors">
              
                <ArrowLeft className="w-3.5 h-3.5" />{" "}{tt("Retour")}</button>
            }
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-ink-900 text-white text-[10px] font-bold uppercase tracking-[.16em] shadow-raise mb-3">
              <Clock className="w-3 h-3" />{" "}{tt("Pointages & heures sup.")}</div>
            <h1 className="text-3xl sm:text-4xl font-black text-ink-900 tracking-tight leading-tight capitalize">
              {periodeLabel}
            </h1>
            <p className="mt-2 text-sm text-ink-500 max-w-xl">{tt("Vos arrivées, départs et heures supplémentaires — au jour le jour.")}</p>
          </div>

          {/* Sélecteur de mois */}
          <div className="flex items-center gap-1.5 self-start sm:self-end">
            <button
              onClick={() => shiftMonth(-1)}
              className="w-9 h-9 rounded-lg bg-white border border-ink-200 hover:bg-ink-50 text-ink-700 flex items-center justify-center transition shadow-raise"
              aria-label={tt("Mois précédent")}>
              
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="month"
              value={periode}
              onChange={(e) => setPeriode(e.target.value)}
              className="h-9 px-3 rounded-lg bg-white border border-ink-200 text-sm font-semibold text-ink-900 tabular-nums shadow-raise focus:outline-none focus:ring-2 focus:ring-accent-400" />
            
            <button
              onClick={() => shiftMonth(1)}
              className="w-9 h-9 rounded-lg bg-white border border-ink-200 hover:bg-ink-50 text-ink-700 flex items-center justify-center transition shadow-raise"
              aria-label={tt("Mois suivant")}>
              
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* POINTAGE DU JOUR */}
      {today && <TodayCard today={today} />}

      {/* KPI */}
      {loading ?
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) =>
        <Skeleton key={i} height="h-32" />
        )}
        </div> :

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
          label={tt("Jours travaillés")}
          value={joursTravailles}
          sub={
          joursAbsence > 0 ?
          `${joursAbsence} absence${joursAbsence > 1 ? 's' : ''}` :
          'aucune absence'
          }
          Icon={CalendarDays}
          gradient="linear-gradient(135deg, #34D399 0%, #059669 100%)"
          solid="#10B981"
          delay={0} />
        
          <StatCard
          label={tt("Heures travaillées")}
          value={`${totalTravaillees.toFixed(1)}h`}
          sub={`moyenne ${(joursTravailles ? totalTravaillees / joursTravailles : 0).toFixed(1)}h/j`}
          Icon={Clock}
          gradient="linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)"
          solid="#F5C518"
          delay={80} />
        
          <StatCard
          label={tt("Heures sup.")}
          value={`${totalHs.toFixed(1)}h`}
          sub={
          joursAvecHs.length === 0 ?
          'aucune ce mois' :
          `sur ${joursAvecHs.length} jour${joursAvecHs.length > 1 ? 's' : ''}`
          }
          Icon={TrendingUp}
          gradient="linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)"
          solid="#7C3AED"
          delay={160} />
        
          <StatCard
          label={tt("Retards")}
          value={retards}
          sub={retards === 0 ? 'ponctualité parfaite' : 'à surveiller'}
          Icon={AlertTriangle}
          gradient="linear-gradient(135deg, #FBBF24 0%, #D97706 100%)"
          solid="#F59E0B"
          delay={240} />
        
        </div>
      }

      {/* ONGLETS LISTE / CALENDRIER / GRAPHIQUE / PLANNING */}
      <Panel
        title={tt("Détail du mois")}
        subtitle={
        loading ?
        '' :
        tt("{{count}} jour(s) pointé(s)", { count: days.length })
        }
        icon={<CalendarDays className="w-4 h-4" />}
        right={
        <div className="flex items-center gap-1 p-0.5 bg-ink-100 rounded-lg">
            {(['liste', 'calendrier', 'graphique', 'planning'] as const).map(
            (t) =>
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider transition ${tab === t ? 'bg-white text-ink-900 shadow-raise' : 'text-ink-500 hover:text-ink-900'}`}>
              
                  {t}
                </button>

          )}
          </div>
        }>
        
        {loading ?
        <SkeletonList count={6} height="h-14" /> :
        tab === 'planning' ?
        <PlanningTab
          kpi={kpi}
          planning={planning}
          heuresParJour={heuresParJour}
          leadingBlanks={leadingBlanks}
          totals={{
            travaillees: totalTravaillees,
            hs: totalHs,
            joursTravailles,
            joursAbsence
          }} /> :

        days.length === 0 ?
        <EmptyState
          title={tt("Aucun pointage")}
          description={tt("Pas encore de données pour cette période.")}
          icon={<CheckCircle2 className="w-7 h-7" />} /> :

        tab === 'liste' ?
        <div className="space-y-1.5">
            {days.map((d, i) =>
          <DayRow key={d.date_jour} d={d} delay={i * 25} />
          )}
          </div> :
        tab === 'calendrier' ?
        <CalendarGrid periode={periode} days={days} /> :

        <div className="space-y-4">
            <BarChart details={days} />
            <Legend />
          </div>
        }
      </Panel>

      {/* CUMUL HS */}
      {!loading && totalHs > 0 &&
      <div
        className="relative overflow-hidden rounded-2xl border border-accent-200 p-5 text-ink-900"
        style={{
          background:
          'linear-gradient(135deg, rgba(255,226,107,.4) 0%, rgba(167,139,250,.15) 100%)'
        }}>
        
          <div className="flex items-start gap-3">
            <div
            className="shrink-0 w-11 h-11 rounded-xl flex items-center justify-center text-white shadow-raise"
            style={{
              background: 'linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)'
            }}>
            
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <p className="text-[11px] uppercase tracking-[.14em] text-ink-700 font-bold">{tt("Récapitulatif heures supplémentaires")}</p>
              <p className="mt-1 text-sm text-ink-700">{tt("Vous avez accumulé")}{" "}<span className="font-black text-ink-900 tabular-nums">
                  {totalHs.toFixed(1)}h
                </span>{" "}{tt("supplémentaires sur")}{" "}<span className="font-bold">{joursAvecHs.length}</span>{" "}{tt("jour(s) ce mois-ci. Elles seront valorisées sur votre prochain bulletin de paie.", { count: joursAvecHs.length })}</p>
            </div>
          </div>
        </div>
      }
    </div>);

}
/* ─── ONGLET PLANNING (KPI + calendrier enrichi) ───────────────── */
function PlanningTab({
  kpi,
  planning,
  heuresParJour,
  leadingBlanks,
  totals

















}: {kpi: KpiData | null;planning: PlanningMoisEnrichi | null;heuresParJour: Map<string, {trav: number;sup: number;}>;leadingBlanks: number;totals: {travaillees: number;hs: number;joursTravailles: number;joursAbsence: number;};}) {
  return (
    <div className="space-y-5">
      {/* KPI EMPLOYÉ */}
      {kpi &&
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <KpiCard
          label={tt("Score d'évaluation")}
          value={
          kpi.score_evaluation != null ?
          `${kpi.score_evaluation.toFixed(1)} / 5` :
          '—'
          }
          sub="évalué par votre RH"
          Icon={Award}
          color="#6366F1" />
        
          <KpiCard
          label={tt("KPI du mois")}
          value={
          kpi.kpi_atteint === true ?
          'Atteint' :
          kpi.kpi_atteint === false ?
          'Non atteint' :
          'En attente'
          }
          sub={kpi.impact_primes}
          Icon={Target}
          color={
          kpi.kpi_atteint === true ?
          '#10B981' :
          kpi.kpi_atteint === false ?
          '#EF4444' :
          '#F59E0B'
          } />
        
          <KpiCard
          label={tt("Heures travaillées")}
          value={`${totals.travaillees.toFixed(1)} h`}
          sub={`${totals.hs.toFixed(1)} h sup · ${totals.joursTravailles}j présents · ${totals.joursAbsence}j absents`}
          Icon={TrendingUp}
          color="#0891B2" />
        
        </div>
      }

      {kpi?.note &&
      <div className="flex items-start gap-2 p-3 rounded-xl bg-ink-50 border border-ink-150 text-xs text-ink-600">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-ink-400" />
          <span>{kpi.note}</span>
        </div>
      }

      {/* CALENDRIER ENRICHI */}
      {!planning?.jours?.length ?
      <EmptyState
        title={tt("Aucun planning")}
        description={tt("Aucun planning n'est défini pour ce mois.")}
        icon={<CalendarDays className="w-7 h-7" />} /> :


      <>
          <div className="text-[11px] text-ink-500">{tt("Source : planning {{source_planning}} · {{nb_jours_suspension}} jour(s) de suspension", { source_planning: planning.source_planning, nb_jours_suspension: planning.nb_jours_suspension })}</div>

          <div className="grid grid-cols-7 gap-1.5">
            {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((j) =>
          <div
            key={j}
            className="text-center text-[10px] font-bold uppercase tracking-wider text-ink-400 py-1">
            
                {j}
              </div>
          )}

            {Array.from({
            length: leadingBlanks
          }).map((_, i) =>
          <div key={`blank-${i}`} />
          )}

            {planning.jours.map((jour) =>
          <PlanningDayCell
            key={jour.date}
            jour={jour}
            heures={heuresParJour.get(jour.date)} />

          )}
          </div>

          <div className="mt-2 pt-4 border-t border-ink-150 flex flex-wrap gap-x-4 gap-y-2 text-[11px]">
            <PlanningLegendItem color="#10B981" label={tt("Présent")} />
            <PlanningLegendItem color="#EF4444" label={tt("Absent")} />
            <PlanningLegendItem color="#F97316" label={tt("Retard")} />
            <PlanningLegendItem color="#DC2626" label={tt("Suspension")} />
            <PlanningLegendItem color="#9CA3AF" label={tt("Repos")} />
          </div>
        </>
      }
    </div>);

}
function KpiCard({
  label,
  value,
  sub,
  Icon,
  color






}: {label: string;value: string;sub?: string;Icon: any;color: string;}) {
  return (
    <div
      className="relative overflow-hidden rounded-2xl bg-white border border-ink-200/70 p-5"
      style={{
        boxShadow:
        '0 1px 0 rgba(255,255,255,.6) inset, 0 8px 18px -10px rgba(40,30,5,.18)'
      }}>
      
      <div
        className="pointer-events-none absolute -top-12 -end-12 w-44 h-44 rounded-full opacity-30 blur-2xl"
        style={{
          background: `radial-gradient(circle, ${color}55 0%, transparent 70%)`
        }} />
      
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] uppercase tracking-[.14em] text-ink-500 font-semibold">
            {label}
          </p>
          <p className="mt-2 text-2xl font-black tracking-tight text-ink-900 leading-tight tabular-nums">
            {value}
          </p>
          {sub && <p className="mt-1.5 text-xs text-ink-500">{sub}</p>}
        </div>
        <div
          className="shrink-0 w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-raise"
          style={{
            background: color,
            boxShadow: `0 8px 20px -6px ${color}80`
          }}>
          
          <Icon className="w-6 h-6" strokeWidth={2.4} />
        </div>
      </div>
      <div
        className="absolute start-0 end-0 bottom-0 h-1"
        style={{
          background: color
        }} />
      
    </div>);

}
function PlanningDayCell({
  jour,
  heures






}: {jour: PlanningJour;heures?: {trav: number;sup: number;};}) {
  const num = Number(jour.date.split('-')[2]);
  const statut = (jour.statut_pointage || '').toLowerCase();
  const isSuspension = jour.est_suspension;
  const isAbsent = !isSuspension && statut === 'absent';
  const isRetard = !isSuspension && !isAbsent && statut.includes('retard');
  const isOff = !isSuspension && !isAbsent && !isRetard && jour.est_off;
  const aTravaille = jour.heure_arrivee || heures && heures.trav > 0;
  let bg = 'bg-white border-ink-150';
  let dot = '#9CA3AF';
  let tag: {
    label: string;
    Icon: any;
    color: string;
  } | null = null;
  if (isSuspension) {
    bg = 'bg-red-50/60 border-red-200';
    dot = '#DC2626';
    tag = {
      label: tt("Suspension"),
      Icon: Ban,
      color: '#DC2626'
    };
  } else if (isAbsent) {
    bg = 'bg-red-50/40 border-red-150';
    dot = '#EF4444';
    tag = {
      label: tt("Absent"),
      Icon: MinusCircle,
      color: '#EF4444'
    };
  } else if (isRetard) {
    bg = 'bg-orange-50/60 border-orange-200';
    dot = '#F97316';
    tag = {
      label: tt("Retard"),
      Icon: AlertCircle,
      color: '#F97316'
    };
  } else if (isOff) {
    bg = 'bg-ink-50/50 border-ink-150';
    dot = '#9CA3AF';
    tag = {
      label: tt("Repos"),
      Icon: Coffee,
      color: '#9CA3AF'
    };
  } else if (aTravaille) {
    bg = 'bg-emerald-50/40 border-emerald-150';
    dot = '#10B981';
    tag = {
      label: tt("Présent"),
      Icon: CheckCircle2,
      color: '#10B981'
    };
  }
  const horaireValide =
  jour.horaire_prevu.debut !== 'OFF' && jour.horaire_prevu.fin !== 'OFF';
  return (
    <div
      className={`relative rounded-xl border ${bg} p-2 min-h-[92px] flex flex-col transition-colors`}>
      
      <div className="flex items-center justify-between">
        <span className="text-sm font-bold text-ink-900 tabular-nums">
          {num}
        </span>
        <span
          className="w-1.5 h-1.5 rounded-full"
          style={{
            background: dot
          }} />
        
      </div>

      {tag &&
      <div
        className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold"
        style={{
          color: tag.color
        }}>
        
          <tag.Icon className="w-3 h-3" /> {tag.label}
        </div>
      }

      {horaireValide && !isSuspension && !isOff &&
      <div className="mt-1 text-[10px] text-ink-500 tabular-nums">
          {jour.horaire_prevu.debut}–{jour.horaire_prevu.fin}
        </div>
      }

      {(jour.heure_arrivee || jour.heure_depart) &&
      <div className="mt-auto pt-1 flex items-center gap-1 text-[10px] text-ink-600 tabular-nums">
          <Clock className="w-2.5 h-2.5 text-ink-400" />
          {jour.heure_arrivee || '—'}
          {jour.heure_depart ? ` › ${jour.heure_depart}` : ''}
        </div>
      }

      {heures && heures.trav > 0 &&
      <div className="mt-1 text-[10px] font-semibold text-emerald-700 tabular-nums">
          {heures.trav.toFixed(1)}h
          {heures.sup > 0 ? tt("(+{{toFixed}} sup)", { toFixed: heures.sup.toFixed(1) }) : ''}
        </div>
      }
    </div>);

}
function PlanningLegendItem({
  color,
  label



}: {color: string;label: string;}) {
  return (
    <div className="inline-flex items-center gap-1.5 text-ink-600">
      <span
        className="w-2.5 h-2.5 rounded-full"
        style={{
          background: color
        }} />
      
      {label}
    </div>);

}
/* ─── POINTAGE DU JOUR ─────────────────────────────────────────── */
function TodayCard({ today }: {today: any;}) {
  const arrivee = today.heure_arrivee;
  const depart = today.heure_depart;
  const hs = today.heures_sup ?? 0;
  const state = !arrivee ? 'pas-pointe' : depart ? 'termine' : 'en-cours';
  const stateMeta = {
    'pas-pointe': {
      label: tt("Pas encore pointé"),
      color: '#9CA3AF',
      bg: '#F3F4F6',
      Icon: Clock
    },
    'en-cours': {
      label: tt("Au travail"),
      color: '#F5C518',
      bg: '#FFF8E0',
      Icon: Activity
    },
    termine: {
      label: tt("Journée terminée"),
      color: '#10B981',
      bg: '#D1FAE5',
      Icon: CheckCircle2
    }
  }[state];
  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-ink-200/70 bg-white shadow-raise p-5"
      style={{
        boxShadow:
        '0 1px 0 rgba(255,255,255,.6) inset, 0 8px 18px -10px rgba(40,30,5,.18)'
      }}>
      
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div
            className="shrink-0 w-12 h-12 rounded-xl flex items-center justify-center"
            style={{
              background: stateMeta.bg,
              color: stateMeta.color
            }}>
            
            <stateMeta.Icon className="w-6 h-6" strokeWidth={2.4} />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[.14em] text-ink-500 font-semibold">{tt("Aujourd'hui")}</p>
            <p className="text-lg font-black text-ink-900">{stateMeta.label}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 flex-wrap">
          <TimeBlock
            Icon={LogIn}
            label={tt("Arrivée")}
            value={arrivee}
            color="#10B981" />
          
          <TimeBlock
            Icon={LogOut}
            label={tt("Départ")}
            value={depart}
            color="#EF4444" />
          

          {hs > 0 &&
          <div
            className="flex items-center gap-2 px-3 h-12 rounded-xl text-white shadow-raise"
            style={{
              background: 'linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)'
            }}>
            
              <Sparkles className="w-4 h-4" />
              <div className="text-sm">
                <div className="text-[10px] uppercase tracking-wider opacity-80 font-bold">{tt("HS")}</div>
                <div className="font-black tabular-nums">{tt("+{{toFixed}}h", { toFixed: hs.toFixed(1) })}</div>
              </div>
            </div>
          }
        </div>
      </div>
    </div>);

}
function TimeBlock({
  Icon,
  label,
  value,
  color





}: {Icon: any;label: string;value?: string;color: string;}) {
  return (
    <div className="flex items-center gap-2">
      <div
        className="w-9 h-9 rounded-lg flex items-center justify-center"
        style={{
          background: `${color}15`,
          color
        }}>
        
        <Icon className="w-4 h-4" strokeWidth={2.4} />
      </div>
      <div>
        <div className="text-[10px] uppercase tracking-wider text-ink-500 font-bold">
          {label}
        </div>
        <div className="text-base font-black text-ink-900 font-mono tabular-nums leading-tight">
          {value || '—'}
        </div>
      </div>
    </div>);

}
/* ─── STAT CARD ────────────────────────────────────────────────── */
function StatCard({
  label,
  value,
  sub,
  Icon,
  gradient,
  solid,
  delay = 0








}: {label: string;value: string | number;sub?: string;Icon: any;gradient: string;solid: string;delay?: number;}) {
  return (
    <div
      className="group relative overflow-hidden rounded-2xl bg-white border border-ink-200/70 p-5 animate-slide-up"
      style={{
        animationDelay: `${delay}ms`,
        animationFillMode: 'both',
        boxShadow:
        '0 1px 0 rgba(255,255,255,.6) inset, 0 8px 18px -10px rgba(40,30,5,.18)'
      }}>
      
      <div
        className="pointer-events-none absolute -top-12 -end-12 w-44 h-44 rounded-full opacity-30 blur-2xl"
        style={{
          background: `radial-gradient(circle, ${solid}55 0%, transparent 70%)`
        }} />
      
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] uppercase tracking-[.14em] text-ink-500 font-semibold">
            {label}
          </p>
          <p className="mt-2 text-3xl font-black tracking-tight text-ink-900 leading-none tabular-nums">
            {value}
          </p>
          {sub && <p className="mt-1.5 text-xs text-ink-500">{sub}</p>}
        </div>
        <div
          className="shrink-0 w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-raise"
          style={{
            background: gradient,
            boxShadow: `0 8px 20px -6px ${solid}80`
          }}>
          
          <Icon className="w-6 h-6" strokeWidth={2.4} />
        </div>
      </div>
      <div
        className="absolute start-0 end-0 bottom-0 h-1"
        style={{
          background: gradient
        }} />
      
    </div>);

}
/* ─── DAY ROW (liste détaillée) ────────────────────────────────── */
function DayRow({ d, delay }: {d: DayMerged;delay: number;}) {
  const hasHs = d.heures_sup > 0;
  const isAbsent = d.heures_travaillees === 0;
  const isRetard = d.statut === 'retard';
  const dt = new Date(d.date_jour);
  const isWeekend = dt.getDay() === 0 || dt.getDay() === 6;
  const isToday = d.date_jour === new Date().toISOString().slice(0, 10);
  const borderClass = hasHs ?
  'border-accent-300 bg-accent-50/40' :
  isAbsent && !isWeekend ?
  'border-red-200 bg-red-50/40' :
  isRetard ?
  'border-amber-200 bg-amber-50/40' :
  isWeekend ?
  'border-ink-150 bg-ink-50/30' :
  'border-ink-150 hover:bg-ink-50';
  return (
    <div
      className={`relative flex items-center gap-3 px-3 py-3 rounded-xl border transition-colors animate-fade-in ${borderClass}`}
      style={{
        animationDelay: `${delay}ms`,
        animationFillMode: 'both'
      }}>
      
      {isToday &&
      <span className="absolute start-0 top-2 bottom-2 w-1 rounded-e-full bg-accent-500" />
      }
      <div className="shrink-0 w-14 text-center">
        <div className="text-[10px] uppercase tracking-wider text-ink-500 font-semibold">
          {dt.toLocaleDateString(appLocale(), {
            weekday: 'short'
          })}
        </div>
        <div
          className={`text-lg font-black tabular-nums ${isWeekend ? 'text-ink-400' : 'text-ink-900'}`}>
          
          {String(dt.getDate()).padStart(2, '0')}
        </div>
      </div>

      <div className="min-w-0 flex-1">
        {isAbsent ?
        <div className="text-sm font-medium text-ink-500 italic">
            {isWeekend ? tt("Jour off") : tt("Absent / non pointé")}
          </div> :

        <>
            <div className="flex items-center gap-2 flex-wrap text-sm">
              <span className="inline-flex items-center gap-1 font-mono tabular-nums text-ink-700">
                <LogIn className="w-3 h-3 text-emerald-600" />
                {d.heure_arrivee || '—'}
              </span>
              <span className="text-ink-300">→</span>
              <span className="inline-flex items-center gap-1 font-mono tabular-nums text-ink-700">
                <LogOut className="w-3 h-3 text-red-600" />
                {d.heure_depart || '—'}
              </span>
              <span className="text-ink-300">·</span>
              <span className="font-semibold text-ink-900 tabular-nums">
                {d.heures_travaillees.toFixed(1)}h
              </span>
            </div>

            {hasHs &&
          <div className="mt-1.5 flex items-center gap-1.5">
                <div className="h-1.5 rounded-full bg-ink-100 overflow-hidden flex-1 max-w-[200px]">
                  <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.min(100, d.heures_sup / 4 * 100)}%`,
                  background:
                  'linear-gradient(90deg, #A78BFA 0%, #7C3AED 100%)'
                }} />
              
                </div>
                <span className="text-[11px] text-ink-500 tabular-nums font-semibold">{tt("+{{toFixed}}h sup", { toFixed: d.heures_sup.toFixed(1) })}</span>
              </div>
          }
          </>
        }
      </div>

      <div className="shrink-0 flex items-center gap-1.5">
        {isToday && <Badge label={tt("Aujourd'hui")} tone="accent" />}
        {hasHs ?
        <Badge label={tt("+{{toFixed}}h", { toFixed: d.heures_sup.toFixed(1) })} tone="accent" /> :
        isRetard ?
        <Badge label={tt("Retard")} tone="warn" /> :
        isAbsent && !isWeekend ?
        <Badge label={tt("Absent")} tone="danger" /> :
        isAbsent ?
        <Badge label={tt("Off")} tone="neutral" /> :

        <Badge label={tt("Présent")} tone="success" />
        }
      </div>
    </div>);

}
/* ─── CALENDAR GRID ────────────────────────────────────────────── */
function CalendarGrid({
  periode,
  days



}: {periode: string;days: DayMerged[];}) {
  const [y, m] = periode.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const last = new Date(y, m, 0);
  const startWeekday = (first.getDay() + 6) % 7; // lundi = 0
  const daysInMonth = last.getDate();
  const dayMap = new Map(days.map((d) => [d.date_jour, d]));
  const today = new Date().toISOString().slice(0, 10);
  const cells: Array<{
    date?: string;
    day?: DayMerged;
    empty?: boolean;
    isToday?: boolean;
  }> = [];
  for (let i = 0; i < startWeekday; i++)
  cells.push({
    empty: true
  });
  for (let i = 1; i <= daysInMonth; i++) {
    const dateStr = `${y}-${String(m).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
    cells.push({
      date: dateStr,
      day: dayMap.get(dateStr),
      isToday: dateStr === today
    });
  }
  return (
    <div>
      <div className="grid grid-cols-7 gap-1 mb-2">
        {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((d) =>
        <div
          key={d}
          className="text-center text-[10px] uppercase tracking-wider text-ink-500 font-bold py-1">
          
            {d}
          </div>
        )}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((c, i) => {
          if (c.empty) return <div key={i} />;
          const d = c.day;
          const dt = new Date(c.date!);
          const isWeekend = dt.getDay() === 0 || dt.getDay() === 6;
          const hasHs = d && d.heures_sup > 0;
          const isAbsent = !d || d.heures_travaillees === 0;
          const isRetard = d?.statut === 'retard';
          const bg = hasHs ?
          'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' :
          isRetard ?
          '#FEF3C7' :
          isAbsent && !isWeekend ?
          '#FEE2E2' :
          isAbsent ?
          '#F3F4F6' :
          '#D1FAE5';
          const textColor = hasHs ?
          '#7C2D12' :
          isRetard ?
          '#92400E' :
          isAbsent && !isWeekend ?
          '#991B1B' :
          isAbsent ?
          '#6B7280' :
          '#065F46';
          return (
            <div
              key={i}
              className={`relative aspect-square rounded-lg flex flex-col items-center justify-center gap-0.5 border transition-all hover:scale-105 ${c.isToday ? 'ring-2 ring-accent-500 ring-offset-1' : 'border-ink-150'}`}
              style={{
                background: bg,
                color: textColor
              }}
              title={
              d ?
              `${c.date} — ${d.heures_travaillees.toFixed(1)}h${hasHs ? ` (+${d.heures_sup.toFixed(1)}h sup)` : ''}` :
              c.date
              }>
              
              <div className="text-sm font-black tabular-nums">
                {dt.getDate()}
              </div>
              {d && d.heures_travaillees > 0 &&
              <div className="text-[9px] tabular-nums font-bold opacity-80">
                  {d.heures_travaillees.toFixed(1)}h
                </div>
              }
              {hasHs &&
              <div
                className="absolute top-0.5 end-0.5 w-2 h-2 rounded-full"
                style={{
                  background: '#7C3AED'
                }} />

              }
            </div>);

        })}
      </div>
      <Legend />
    </div>);

}
/* ─── LEGEND ───────────────────────────────────────────────────── */
function Legend() {
  const items = [
  {
    color: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
    label: tt("Avec heures sup.")
  },
  {
    color: '#D1FAE5',
    label: tt("Présent")
  },
  {
    color: '#FEF3C7',
    label: tt("Retard")
  },
  {
    color: '#FEE2E2',
    label: tt("Absent")
  },
  {
    color: '#F3F4F6',
    label: tt("Jour off / Weekend")
  }];

  return (
    <div className="mt-4 flex items-center gap-3 flex-wrap text-[11px] text-ink-500">
      {items.map((it, i) =>
      <div key={i} className="inline-flex items-center gap-1.5">
          <span
          className="w-3 h-3 rounded border border-ink-200"
          style={{
            background: it.color
          }} />
        
          {it.label}
        </div>
      )}
    </div>);

}
/* ─── BAR CHART ────────────────────────────────────────────────── */
function BarChart({ details }: {details: DayMerged[];}) {
  const max = Math.max(...details.map((d) => d.heures_travaillees), 8);
  return (
    <div className="flex items-end gap-1 h-48 px-1">
      {details.map((d) => {
        const dt = new Date(d.date_jour);
        const isWeekend = dt.getDay() === 0 || dt.getDay() === 6;
        const normalH = Math.max(0, d.heures_travaillees - d.heures_sup);
        const totalPct = d.heures_travaillees / max * 100;
        return (
          <div
            key={d.date_jour}
            className="flex-1 flex flex-col items-center gap-1 min-w-0 group">
            
            <div className="w-full flex-1 flex flex-col justify-end relative">
              {d.heures_travaillees > 0 ?
              <div
                className="relative w-full rounded-t-sm overflow-hidden transition-all group-hover:opacity-80"
                style={{
                  height: `${totalPct}%`,
                  minHeight: 4
                }}>
                
                  <div
                  className="absolute inset-x-0 bottom-0"
                  style={{
                    height: `${normalH / d.heures_travaillees * 100 || 0}%`,
                    background:
                    'linear-gradient(180deg, #FFE26B 0%, #F5C518 100%)'
                  }} />
                
                  {d.heures_sup > 0 &&
                <div
                  className="absolute inset-x-0 top-0"
                  style={{
                    height: `${d.heures_sup / d.heures_travaillees * 100}%`,
                    background:
                    'linear-gradient(180deg, #A78BFA 0%, #7C3AED 100%)'
                  }} />

                }
                </div> :

              <div className="w-full h-1 rounded-full bg-ink-200" />
              }
              <div className="opacity-0 group-hover:opacity-100 transition absolute -top-12 left-1/2 -translate-x-1/2 z-10 bg-ink-900 text-white text-[10px] font-bold px-2 py-1 rounded whitespace-nowrap pointer-events-none">
                {d.heures_travaillees.toFixed(1)}h
                {d.heures_sup > 0 ? ` (+${d.heures_sup.toFixed(1)})` : ''}
              </div>
            </div>
            <div
              className={`text-[9px] tabular-nums font-mono ${isWeekend ? 'text-ink-300' : 'text-ink-500'}`}>
              
              {String(dt.getDate()).padStart(2, '0')}
            </div>
          </div>);

      })}
    </div>);

}