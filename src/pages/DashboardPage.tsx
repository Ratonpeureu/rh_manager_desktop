import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users, UserCheck, Coffee, UserX,
  Bell, Calendar as CalendarIcon, Clock,
  ChevronLeft, ChevronRight, Pause, Play,
  AlertTriangle, ArrowRight, Sparkles, Activity,
  CalendarDays, FileText, Phone, Video, CheckSquare,
  StickyNote, MessageSquare, BriefcaseBusiness, Bot,Building2,
  Layers,MapPin,RefreshCw,
} from 'lucide-react';
import {
  notifsAlerts,
} from '@/lib/api_routes/notif_api';

import {
  dacGet,
  dacList,
  dacStructuresList,
  type DacDTO,
  type DacDetail,
} from '@/lib/api/dac_api';

import {
  getEmployeeWorkTimeNow,
  type EmployeeWorkTimeNow,
} from '@/lib/api_routes/emp_api';

import {
  PageGuide,
  type PageGuideItem,
} from "@/components/guide";


import { MapContainer, TileLayer, Marker, Popup, Rectangle, Tooltip, useMap } from 'react-leaflet';

import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  calendarUpcoming, calendarLatest,
} from '@/lib/api_routes/calendar_event_api';
import {
  presenceStats, presenceDaily,
} from '@/lib/api_routes/pointage_api'

import { Panel, EmptyState } from '@/components/ui/Panel';
import { Button } from '@/components/ui/Button';
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

/* =======================================================================
   Types (alignés sur l'API backend)
======================================================================= */
type PresStats = {
  total_employes: number;
  en_service: number;
  en_pause: number;
  absents: number;
};

type DailyEmp = {
  id: number;
  nom: string;
  prenom: string;
  statut_jour: 'travail' | 'pause' | 'off';
  heure_arrivee?: string | null;
  heure_pause?: string | null;
  heure_fin_pause?: string | null;
  heure_depart?: string | null;
};

type Alert = {
  id: string;
  type: string;
  titre: string;
  corps: string;
  emp_id: string;
  emp_nom: string;
  timestamp: string;
};

type CalEvent = {
  id: string;
  title: string;
  description?: string;
  etype: string;
  edate: string;
  h0?: string;
  h1?: string;
  all_day?: boolean;
  location?: string;
  note?: string;
};

/* =======================================================================
   Event types meta (identique à CalendrierPage)
======================================================================= */
type EtypeMeta = {
  label: string;
  short: string;
  Icon: any;
  gradient: string;
  solid: string;
  bg: string;
  text: string;
};

const ETYPE_META: Record<string, EtypeMeta> = {
  rendezvous: {
    label: tt("Rendez-vous"), short: tt("RDV"), Icon: CalendarDays,
    gradient: 'linear-gradient(135deg, #F5C518 0%, #D9A60D 100%)',
    solid: '#F5C518', bg: '#FEF7DA', text: '#7A5C00',
  },
  entretien_rh: {
    label: tt("Entretien RH"), short: tt("RH"), Icon: BriefcaseBusiness,
    gradient: 'linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)',
    solid: '#8B5CF6', bg: '#EDE9FE', text: '#5B21B6',
  },
  entretien_ia: {
    label: tt("Entretien IA"), short: tt("IA"), Icon: Bot,
    gradient: 'linear-gradient(135deg, #34D399 0%, #059669 100%)',
    solid: '#10B981', bg: '#D1FAE5', text: '#065F46',
  },
  rappel: {
    label: tt("Rappel"), short: tt("RAP"), Icon: Bell,
    gradient: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)',
    solid: '#F59E0B', bg: '#FEF3C7', text: '#92400E',
  },
  memo: {
    label: tt("Mémo"), short: tt("MEM"), Icon: StickyNote,
    gradient: 'linear-gradient(135deg, #FDE68A 0%, #F59E0B 100%)',
    solid: '#FBBF24', bg: '#FEF9C3', text: '#78350F',
  },
  note: {
    label: tt("Note"), short: tt("NOT"), Icon: FileText,
    gradient: 'linear-gradient(135deg, #94A3B8 0%, #475569 100%)',
    solid: '#64748B', bg: '#E2E8F0', text: '#334155',
  },
  appel: {
    label: tt("Appel"), short: tt("TEL"), Icon: Phone,
    gradient: 'linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)',
    solid: '#3B82F6', bg: '#DBEAFE', text: '#1E40AF',
  },
  visio: {
    label: tt("Visio"), short: tt("VIS"), Icon: Video,
    gradient: 'linear-gradient(135deg, #22D3EE 0%, #0891B2 100%)',
    solid: '#06B6D4', bg: '#CFFAFE', text: '#0E7490',
  },
  tache: {
    label: tt("Tâche"), short: tt("TAS"), Icon: CheckSquare,
    gradient: 'linear-gradient(135deg, #F472B6 0%, #DB2777 100%)',
    solid: '#EC4899', bg: '#FCE7F3', text: '#9D174D',
  },
  autre: {
    label: tt("Autre"), short: tt("AUT"), Icon: MessageSquare,
    gradient: 'linear-gradient(135deg, #A8A29E 0%, #57534E 100%)',
    solid: '#78716C', bg: '#E7E5E4', text: '#44403C',
  },
};
const metaOf = (e?: string) => (e && ETYPE_META[e]) || ETYPE_META.autre;

/* =======================================================================
   Helpers
======================================================================= */
function fmtTime(s?: string | null) {
  if (!s) return '—';
  // Cas fréquent : backend renvoie déjà "HH:MM" ou "HH:MM:SS"
  if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(s)) return s.slice(0, 5);
  try {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleTimeString(appLocale(), { hour: '2-digit', minute: '2-digit' });
  } catch {
    return s.slice(11, 16) || '—';
  }
}


function fmtDate(s?: string | null) {
  if (!s) return '—';
  try {
    return new Date(s).toLocaleDateString(appLocale(), {
      weekday: 'short', day: '2-digit', month: 'short',
    });
  } catch { return s.slice(0, 10); }
}
function fmtRelative(s?: string | null) {
  if (!s) return '—';
  try {
    const d = new Date(s);
    const diff = Math.round((Date.now() - d.getTime()) / 1000);
    if (diff < 60) return 'il y a < 1 min';
    if (diff < 3600) return `il y a ${Math.floor(diff / 60)} min`;
    if (diff < 86400) return `il y a ${Math.floor(diff / 3600)} h`;
    return `il y a ${Math.floor(diff / 86400)} j`;
  } catch { return '—'; }
}
function initials(p: string, n: string) {
  return ((p?.[0] ?? '') + (n?.[0] ?? '')).toUpperCase() || '??';
}
function isEventExpired(ev: CalEvent): boolean {
  const now = new Date();
  if (!ev.edate) return false;
  if (ev.all_day) {
    const eventDate = new Date(ev.edate + 'T23:59:59');
    return eventDate < now;
  }
  const h0 = ev.h0 || '00:00';
  const eventDateTime = new Date(ev.edate + 'T' + h0 + ':00');
  return eventDateTime < now;
}

/* =======================================================================
   Status pill (presence du jour)
======================================================================= */
function StatusPill({ s }: { s: DailyEmp['statut_jour'] }) {
  if (s === 'travail') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wide"
        style={{
          background: 'linear-gradient(135deg, #34D399 0%, #059669 100%)',
          color: '#fff',
          boxShadow: '0 4px 10px -2px rgba(16,185,129,.45)',
        }}>
        <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />{tt("En service")}</span>
    );
  }
  if (s === 'pause') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wide"
        style={{
          background: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)',
          color: '#fff',
          boxShadow: '0 4px 10px -2px rgba(245,158,11,.45)',
        }}>
        <Coffee className="w-3 h-3" />{tt("Pause")}</span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wide bg-ink-100 text-ink-500 border border-ink-200">
      <span className="w-1.5 h-1.5 rounded-full bg-ink-400" />{tt("Hors service")}</span>
  );
}

/* =======================================================================
   KPI Card
======================================================================= */
function KpiCard({
  label, value, sub, Icon, gradient, solid, delay = 0,
}: {
  label: string; value: number | string; sub?: string;
  Icon: any; gradient: string; solid: string; delay?: number;
}) {
  return (
    <div
      className="group relative overflow-hidden rounded-2xl bg-paper border border-ink-200/70 p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-raise-lg animate-slide-up"
      style={{
        animationDelay: `${delay}ms`,
        animationFillMode: 'both',
        boxShadow: '0 1px 0 rgba(255,255,255,.6) inset, 0 8px 18px -10px rgba(40,30,5,.18)',
      }}
    >
      <div
        className="pointer-events-none absolute -top-12 -end-12 w-44 h-44 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-2xl"
        style={{ background: `radial-gradient(circle, ${solid}55 0%, transparent 70%)` }}
      />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-[.14em] text-ink-500 font-semibold">{label}</p>
          <p className="mt-2 text-4xl font-black tracking-tight text-ink-900 leading-none tabular-nums">
            {value}
          </p>
          {sub && <p className="mt-1.5 text-xs text-ink-500">{sub}</p>}
        </div>
        <div
          className="shrink-0 w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-raise group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300"
          style={{ background: gradient, boxShadow: `0 8px 20px -6px ${solid}80` }}
        >
          <Icon className="w-6 h-6" strokeWidth={2.4} />
        </div>
      </div>
      <div
        className="absolute start-0 end-0 bottom-0 h-1 opacity-70 group-hover:opacity-100 transition-opacity"
        style={{ background: gradient }}
      />
    </div>
  );
}

/* =======================================================================
   Agenda Ticker — adapté aux champs backend
======================================================================= */
function AgendaTicker({
  events, latest, loading,
}: { events: CalEvent[]; latest?: CalEvent | null; loading: boolean }) {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const total = events.length;

  useEffect(() => { if (idx >= total) setIdx(0); }, [total, idx]);

  useEffect(() => {
    if (paused || total < 2) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % total), 4500);
    return () => clearInterval(t);
  }, [paused, total]);

  const ev = events[idx];
  const m = metaOf(ev?.etype);
  const startTime = ev ? (ev.all_day ? 'Toute la journée' : fmtTime(ev.edate + 'T' + (ev.h0 || '00:00') + ':00')) : '—';

  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-ink-200/70 bg-paper shadow-raise"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-60 transition-all duration-700"
        style={{
          background: ev
            ? `radial-gradient(1200px 200px at 10% 0%, ${m.solid}22 0%, transparent 60%), radial-gradient(800px 160px at 95% 100%, ${m.solid}1a 0%, transparent 60%)`
            : 'radial-gradient(1200px 200px at 10% 0%, #F5C51822 0%, transparent 60%)',
        }}
      />
      <div className="relative flex items-center justify-between px-5 pt-4">
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-raise"
              style={{ background: 'linear-gradient(135deg, #F5C518 0%, #D9A60D 100%)' }}>
              <Activity className="w-5 h-5" strokeWidth={2.4} />
            </div>
            <span className="absolute -top-0.5 -end-0.5 w-2.5 h-2.5 rounded-full bg-accent-400 ring-2 ring-paper animate-pulse" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[.14em] text-ink-500 font-semibold">{tt("Veilleuse · Agenda")}</p>
            <p className="text-sm font-semibold text-ink-900">
              {loading ? tt("Chargement…") : total ? tt("{{total}} évén. à venir", { total }) : tt("Aucun évén. à venir")}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setIdx((i) => (i - 1 + total) % Math.max(total, 1))}
            disabled={total < 2}
            className="w-8 h-8 rounded-lg bg-ink-100 hover:bg-ink-200 disabled:opacity-30 disabled:cursor-not-allowed text-ink-700 flex items-center justify-center transition"
            aria-label={tt("Précédent")}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => setPaused((p) => !p)}
            disabled={total < 2}
            className="w-8 h-8 rounded-lg bg-ink-100 hover:bg-ink-200 disabled:opacity-30 disabled:cursor-not-allowed text-ink-700 flex items-center justify-center transition"
            aria-label={paused ? tt("Lecture") : tt("Pause")}
          >
            {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setIdx((i) => (i + 1) % Math.max(total, 1))}
            disabled={total < 2}
            className="w-8 h-8 rounded-lg bg-ink-100 hover:bg-ink-200 disabled:opacity-30 disabled:cursor-not-allowed text-ink-700 flex items-center justify-center transition"
            aria-label={tt("Suivant")}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <Link to="/app/calendrier"
            className="ms-1 inline-flex items-center gap-1 px-3 h-8 rounded-lg bg-ink-900 hover:bg-ink-800 text-white text-xs font-semibold transition">{tt("Ouvrir")}{" "}<ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      <div className="relative px-5 py-5">
        {loading ? (
          <div className="h-24 rounded-xl bg-ink-100/60 animate-pulse" />
        ) : !ev ? (
          <EmptyState
            title={tt("Pas d'événement à l'horizon")}
            description={tt("Ajoutez un rendez-vous, un rappel ou un mémo pour voir la veilleuse s'animer.")}
            action={<Link to="/app/calendrier"><Button variant="primary">{tt("Aller à l'agenda")}</Button></Link>}
          />
        ) : (
          <div key={ev.id} className="animate-fade-in">
            <div className="flex items-start gap-4">
              <div
                className="shrink-0 w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-raise"
                style={{ background: m.gradient, boxShadow: `0 10px 22px -8px ${m.solid}80` }}
              >
                <m.Icon className="w-7 h-7" strokeWidth={2.2} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider"
                    style={{ background: m.bg, color: m.text }}
                  >
                    {m.label}
                  </span>
                  <span className="text-[11px] text-ink-500 inline-flex items-center gap-1">
                    <CalendarIcon className="w-3 h-3" /> {fmtDate(ev.edate)}
                  </span>
                  {!ev.all_day && (
                    <span className="text-[11px] text-ink-500 inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {startTime}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-lg font-bold text-ink-900 truncate">{ev.title}</p>
                {(ev.description || ev.note) && (
                  <p className="mt-0.5 text-sm text-ink-500 line-clamp-1">{ev.description || ev.note}</p>
                )}
              </div>
            </div>
            {total > 1 && (
              <div className="mt-4 flex items-center gap-1.5">
                {events.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setIdx(i)}
                    aria-label={tt("Aller à {{v}}", { v: i + 1 })}
                    className="h-1.5 rounded-full transition-all duration-300"
                    style={{
                      width: i === idx ? 28 : 8,
                      background: i === idx ? m.solid : '#E7E2CC',
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      {latest && (
        <div className="relative px-5 py-3 border-t border-ink-200/60 bg-ink-50/50 flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-accent-600" />
          <span className="text-[11px] uppercase tracking-[.14em] text-ink-500 font-semibold">{tt("Dernier ajout")}</span>
          <span className="text-xs font-semibold text-ink-900 truncate">{latest.title}</span>
          <span className="ms-auto text-[11px] text-ink-500">
            {fmtRelative(latest.edate + (latest.h0 ? 'T' + latest.h0 + ':00' : 'T00:00:00'))}
          </span>
        </div>
      )}
    </div>
  );
}

/* =======================================================================
   Presence row
======================================================================= */

function PresenceRow({ e, delay = 0 }: { e: DailyEmp; delay?: number }) {
  const hasTimes = !!(e.heure_arrivee || e.heure_depart);
  return (
    <Link
      to={`/app/employes?employe=${e.id}`}   // ← AVANT : /app/pointage?employe=…
      className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-ink-50 transition-colors animate-fade-in cursor-pointer"
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'both' }}
    >
      <div
        className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-raise shrink-0"
        style={{ background: 'linear-gradient(135deg, #F5C518 0%, #C89A0A 100%)' }}
      >
        {initials(e.prenom, e.nom)}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink-900 truncate">
          {e.prenom} {e.nom}
        </p>
        {hasTimes ? (
          <p className="text-[11px] text-ink-500 tabular-nums">{tt("arr {{fmtTime}} · dep {{fmtTime2}}", { fmtTime: fmtTime(e.heure_arrivee), fmtTime2: fmtTime(e.heure_depart) })}</p>
        ) : (
          <p className="text-[11px] text-ink-400 italic">
            {e.statut_jour === 'off' ? tt("Hors service") : tt("En attente de pointage")}
          </p>
        )}
      </div>
      <StatusPill s={e.statut_jour} />
    </Link>
  );
}

/* =======================================================================
   Alert row (adaptée aux champs backend)
======================================================================= */
function AlertRow({ a, delay = 0 }: { a: Alert; delay?: number }) {
  const isAbsence = a.type === 'absence';
  const isRetard = a.type === 'retard';
  const sev = isAbsence ? 'danger' : isRetard ? 'warning' : 'info';
  const color =
    sev === 'danger' ? { g: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)', s: '#EF4444' }
    : sev === 'warning' ? { g: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)', s: '#F59E0B' }
    : { g: 'linear-gradient(135deg, #94A3B8 0%, #475569 100%)', s: '#64748B' };
  return (
    <div
      className={`relative ps-3 pe-3 py-2.5 rounded-xl bg-paper border border-ink-200/60 hover:shadow-raise transition-all animate-fade-in`}
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'both' }}
    >
      <span
        className="absolute start-0 top-2 bottom-2 w-1 rounded-e-full"
        style={{ background: color.g }}
      />
      <div className="ms-2 flex items-start gap-2">
        <div className="shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-white"
          style={{ background: color.g, boxShadow: `0 4px 10px -2px ${color.s}80` }}>
          {sev === 'danger' ? <AlertTriangle className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink-900 truncate">{a.titre}</p>
          <p className="text-[11px] text-ink-500 line-clamp-1">{a.corps}</p>
        </div>
        <span className="text-[10px] text-ink-400 shrink-0">{fmtRelative(a.timestamp)}</span>
      </div>
    </div>
  );
}

/* =======================================================================
   Loading skeleton
======================================================================= */
function Skel({ h = 'h-10', cls = '' }: { h?: string; cls?: string }) {
  return <div className={`${h} ${cls} rounded-xl bg-ink-100/70 animate-shimmer`} />;
}


type DacPresenceSummary = {
  dac: DacDTO;
  services: number;
  totalAgents: number;
  enService: number;
  enPause: number;
  absents: number;
  horsService: number;
  nonRenseignes: number;
};

const DAC_MARKER = L.divIcon({
  className: '',
  html: `<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;background:#A4BD01;border:2px solid #728401;transform:rotate(-45deg);box-shadow:0 4px 10px -2px rgba(33,37,41,.4);display:flex;align-items:center;justify-content:center"><div style="width:8px;height:8px;border-radius:50%;background:#212529;transform:rotate(45deg)"></div></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -26],
});

const DAC_DEFAULT_CENTER: [number, number] = [14.4974, -14.4524];

function readDacGps(gps: any): [number, number] | null {
  if (!gps) return null;
  const lat = typeof gps.lat === 'number' ? gps.lat : undefined;
  const lon =
    typeof gps.lon === 'number'
      ? gps.lon
      : typeof gps.lng === 'number'
      ? gps.lng
      : undefined;
  if (lat == null || lon == null) return null;
  return [lat, lon];
}

type LatLngBounds2 = [[number, number], [number, number]];

/** Superficie (ha) lue depuis le DAC — tolère string / attributs. */
function readSuperficieHa(dac: DacDTO): number | null {
  const raw = dac?.superficie_ha ?? dac?.attributs?.superficie_ha;
  const n = typeof raw === 'string' ? parseFloat(raw.replace(',', '.')) : raw;
  return typeof n === 'number' && isFinite(n) && n > 0 ? n : null;
}

/** Carré de même surface que `ha`, centré sur `center`. */
function boundsFromSurface(center: [number, number], ha: number): LatLngBounds2 {
  const halfSide = Math.sqrt(ha * 10_000) / 2;            // mètres
  const dLat = halfSide / 111_320;
  const dLng = halfSide / (111_320 * Math.cos((center[0] * Math.PI) / 180));
  return [
    [center[0] - dLat, center[1] - dLng],
    [center[0] + dLat, center[1] + dLng],
  ];
}

/** Couleur du carré selon le taux de présence. */
function surfaceColor(taux: number, total: number) {
  if (!total) return { stroke: '#728401', fill: '#A4BD01' };   // pas d'agents
  if (taux >= 75) return { stroke: '#047857', fill: '#10B981' };
  if (taux >= 40) return { stroke: '#B45309', fill: '#F59E0B' };
  return { stroke: '#B91C1C', fill: '#EF4444' };
}



function DacFlyTo({
  pos,
  bounds,
}: {
  pos: [number, number] | null;
  bounds: LatLngBounds2 | null;
}) {
  const map = useMap();
  useEffect(() => {
    if (bounds) map.flyToBounds(bounds, { padding: [40, 40], maxZoom: 15, duration: 0.6 });
    else if (pos) map.flyTo(pos, 10, { duration: 0.6 });
  }, [pos, bounds, map]);
  return null;
}


type DacPresenceRow = {
  dac: DacDTO;
  pos: [number, number] | null;
  services: number;
  totalAgents: number;
  enService: number;
  enPause: number;
  absents: number;
  autres: number;
  taux: number; // % présents (service + pause) / total
  superficieHa: number | null;
  bounds: LatLngBounds2 | null;
};

function DacPresencePanel() {
  const [rows, setRows] = useState<DacPresenceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let alive = true;

    const load = async () => {
      setLoading(true);
      try {
        const dacs = await dacList({ actif_only: true });
        const list = Array.isArray(dacs) ? dacs : [];

        const summaries = await Promise.all(
          list.map(async (dac) => {
            const [detailRes, structuresRes] = await Promise.all([
              dacGet(dac.id).catch(() => null),
              dacStructuresList(dac.id).catch(() => []),
            ]);
            const detail = detailRes as DacDetail | null;
            const structures = Array.isArray(structuresRes) ? structuresRes : [];
            const agents = Array.isArray(detail?.agents) ? detail!.agents : [];

            const workTimes = await Promise.all(
              agents.map((agent) => {
                const empId = String(agent.matricule || '').trim();
                if (!empId) return Promise.resolve(null);
                return getEmployeeWorkTimeNow(empId).catch(() => null);
              }),
            );
            const statuses = workTimes.map((wt) =>
              String(wt?.status || '').toLowerCase().trim(),
            );

            const enService = statuses.filter((s) => s === 'en service').length;
            const enPause = statuses.filter((s) => s === 'en pause').length;
            const absents = statuses.filter((s) => s === 'absent').length;
            const autres = statuses.length - enService - enPause - absents;
            const totalAgents = agents.length;
            const taux =
              totalAgents > 0
                ? Math.round(((enService + enPause) / totalAgents) * 100)
                : 0;

            const pos = readDacGps((dac as any).coordonnees_gps);
            const superficieHa = readSuperficieHa(dac);

            return {
              dac,
              pos,
              superficieHa,
              bounds: pos && superficieHa ? boundsFromSurface(pos, superficieHa) : null,
              services: structures.length,
              totalAgents,
              enService,
              enPause,
              absents,
              autres,
              taux,
            } as DacPresenceRow;
          }),
        );

        if (alive) {
          setRows(summaries);
          setSelectedId((prev) =>
            prev && summaries.some((r) => r.dac.id === prev)
              ? prev
              : summaries[0]?.dac.id ?? null,
          );
        }
      } catch {
        if (alive) setRows([]);
      } finally {
        if (alive) setLoading(false);
      }
    };

    void load();
    const interval = window.setInterval(() => void load(), 30_000);
    return () => {
      alive = false;
      window.clearInterval(interval);
    };
  }, [reloadKey]);

  const totals = useMemo(
    () =>
      rows.reduce(
        (acc, r) => ({
          dacs: acc.dacs + 1,
          services: acc.services + r.services,
          agents: acc.agents + r.totalAgents,
          enService: acc.enService + r.enService,
          enPause: acc.enPause + r.enPause,
          absents: acc.absents + r.absents,
        }),
        { dacs: 0, services: 0, agents: 0, enService: 0, enPause: 0, absents: 0 },
      ),
    [rows],
  );

  const markers = useMemo(() => rows.filter((r) => r.pos), [rows]);
  const selected = rows.find((r) => r.dac.id === selectedId) ?? null;
  const selectedPos = selected?.pos ?? null;
  const selectedBounds = selected?.bounds ?? null;

  return (
    <Panel
      title={tt("Présence parDEC & SRV · vue terrain")}
      subtitle={
        loading
          ? tt("Synchronisation desDEC & SRV et présences…")
          : tt("{{dacs}}DEC & SRV · {{services}} service(s) · {{agents}} agent(s) · {{v}} présent(s)", { dacs: totals.dacs, services: totals.services, agents: totals.agents, v: totals.enService + totals.enPause })
      }
      icon={<Building2 className="w-4 h-4" />}
      right={
        <Button
          variant="outline"
          size="sm"
          onClick={() => setReloadKey((k) => k + 1)}
          loading={loading}
        >
          <RefreshCw className="w-3.5 h-3.5" />{tt("Actualiser")}</Button>
      }
    >
      {loading && rows.length === 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Skel h="h-80" />
          <div className="space-y-2">
            {[0, 1, 2, 3].map((i) => (
              <Skel key={i} h="h-16" />
            ))}
          </div>
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          title={tt("AucunDEC & SRV actif")}
          description={tt("LesDEC & SRV actifs, leurs services et la présence de leurs agents apparaîtront ici.")}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* CARTE */}
          <div className="h-80 lg:h-full min-h-80 overflow-hidden rounded-xl border border-ink-200 shadow-flat">
            <MapContainer
              center={selectedPos || DAC_DEFAULT_CENTER}
              zoom={selectedPos ? 10 : 6}
              scrollWheelZoom
              className="w-full h-full z-0"
            >
              <TileLayer
                attribution="&copy; OpenStreetMap"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <DacFlyTo pos={selectedPos} bounds={selectedBounds} />

              {markers
                .filter((r) => r.bounds)
                .map((r) => {
                  const active = r.dac.id === selectedId;
                  const c = surfaceColor(r.taux, r.totalAgents);
                  return (
                    <Rectangle
                      key={`surf-${r.dac.id}`}
                      bounds={r.bounds!}
                      pathOptions={{
                        color: c.stroke,
                        weight: active ? 3 : 1.5,
                        dashArray: active ? undefined : '4 4',
                        fillColor: c.fill,
                        fillOpacity: active ? 0.3 : 0.15,
                      }}
                      eventHandlers={{ click: () => setSelectedId(r.dac.id) }}
                    >
                      <Tooltip sticky direction="top">
                        <span className="font-sans text-xs">
                          <strong>{r.dac.intitule}</strong>{" "}{tt("· {{superficieHa}} ha", { superficieHa: r.superficieHa })}</span>
                      </Tooltip>
                    </Rectangle>
                  );
                })}
            </MapContainer>
          </div>

          {/* LISTE SYNTHÉTIQUE DESDEC & SRV */}
          <div className="space-y-2 max-h-[26rem] overflow-y-auto pe-0.5">
            {rows.map((r) => {
              const active = r.dac.id === selectedId;
              return (
                <button
                  key={r.dac.id}
                  onClick={() => setSelectedId(r.dac.id)}
                  className={`w-full text-start rounded-xl border bg-paper px-3.5 py-3 transition-all ${
                    active
                      ? 'border-accent-400 ring-2 ring-accent-200 shadow-raise'
                      : 'border-ink-200 hover:border-ink-300 hover:shadow-raise'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-100 text-accent-700">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="truncate text-sm font-bold text-ink-900">
                          {r.dac.intitule}
                        </h3>
                        <span className="shrink-0 rounded border border-ink-200 bg-ink-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-ink-600">
                          {r.dac.code}
                        </span>
                      </div>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-ink-500">
                        <MapPin className="h-3 w-3" />
                        {r.dac.region || tt("Région —")}{" "}{tt("· {{services}} svc · {{totalAgents}} agent(s)", { services: r.services, totalAgents: r.totalAgents })}</p>
                    </div>
                    <div className="shrink-0 text-end">
                      <div className="font-mono text-lg font-black tabular-nums text-ink-900 leading-none">
                        {r.taux}%
                      </div>
                      <div className="text-[10px] uppercase tracking-wider text-ink-500 font-semibold">{tt("présents")}</div>
                    </div>
                  </div>

                  {/* Barre de présence */}
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-ink-100 flex">
                    <span
                      className="h-full bg-emerald-500"
                      style={{
                        width: `${
                          r.totalAgents
                            ? (r.enService / r.totalAgents) * 100
                            : 0
                        }%`,
                      }}
                    />
                    <span
                      className="h-full bg-amber-500"
                      style={{
                        width: `${
                          r.totalAgents ? (r.enPause / r.totalAgents) * 100 : 0
                        }%`,
                      }}
                    />
                    <span
                      className="h-full bg-red-500"
                      style={{
                        width: `${
                          r.totalAgents ? (r.absents / r.totalAgents) * 100 : 0
                        }%`,
                      }}
                    />
                  </div>

                  {/* Chiffres présence */}
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-semibold">
                    <span className="inline-flex items-center gap-1 text-emerald-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />{tt("{{enService}} en service", { enService: r.enService })}</span>
                    <span className="inline-flex items-center gap-1 text-amber-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />{tt("{{enPause}} en pause", { enPause: r.enPause })}</span>
                    <span className="inline-flex items-center gap-1 text-red-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-red-500" />{tt("{{absents}} absent(s)", { absents: r.absents })}</span>
                    {r.autres > 0 && (
                      <span className="inline-flex items-center gap-1 text-ink-500">
                        <span className="h-1.5 w-1.5 rounded-full bg-ink-300" />{tt("{{autres}} autre(s)", { autres: r.autres })}</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </Panel>
  );
}




/* =======================================================================
   Dashboard Page
======================================================================= */
export default function DashboardPage() {
  const [stats, setStats] = useState<PresStats | null>(null);
  const [daily, setDaily] = useState<DailyEmp[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [upcoming, setUpcoming] = useState<CalEvent[]>([]);
  const [latest, setLatest] = useState<CalEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const mountedRef = useRef(true);

  const toArray = (x: any): any[] => {
    if (Array.isArray(x)) return x;

    if (x && typeof x === 'object') {
      if (Array.isArray(x.employees)) return x.employees;
      if (Array.isArray(x.employes)) return x.employes;
      if (Array.isArray(x.data)) return x.data;
      if (Array.isArray(x.items)) return x.items;
      if (Array.isArray(x.results)) return x.results;
      if (Array.isArray(x.result)) return x.result;
    }

    return [];
  };

  const loadAll = async () => {
    try {
      const [s, d, a, u, l] = await Promise.all([
        presenceStats().catch(() => null),
        presenceDaily().catch(() => []),
        notifsAlerts('tous').catch(() => []),
        calendarUpcoming(8).catch(() => []),
        calendarLatest().catch(() => null),
      ]);
      if (!mountedRef.current) return;

      if (s && typeof s === 'object') {
        setStats({
          total_employes: (s as any).total_employes ?? 0,
          en_service: (s as any).en_service ?? 0,
          en_pause: (s as any).en_pause ?? 0,
          absents: (s as any).absents ?? 0,
        });
      } else {
        setStats(null);
      }

      const rows = toArray(d).filter((e: any) => {
        const hasId = e?.id != null && e.id !== 0 && e.id !== '';
        const hasName = !!(e?.nom?.trim() || e?.prenom?.trim());
        return hasId && hasName;   // exclut les lignes orphelines
      });
      setDaily(rows);

      const alertsArr = toArray(a);
      setAlerts(alertsArr);

      const upcomingArr = toArray(u).filter(ev => !isEventExpired(ev));
      setUpcoming(upcomingArr);

      setLatest((l as any) || null);
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    loadAll();
    const t = setInterval(loadAll, 30_000);
    return () => { mountedRef.current = false; clearInterval(t); };
  }, []);

  const today = useMemo(() =>
    new Date().toLocaleDateString(appLocale(), {
      weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
    }), []);

  const { workers, pausers, off } = useMemo(() => {
    const w: DailyEmp[] = [], p: DailyEmp[] = [], o: DailyEmp[] = [];
    const list = Array.isArray(daily) ? daily : [];
    list.forEach((e) => {
      if (e.statut_jour === 'travail') w.push(e);
      else if (e.statut_jour === 'pause') p.push(e);
      else o.push(e);
    });
    return { workers: w, pausers: p, off: o };
  }, [daily]);

  return (
    <div className="space-y-6">
      {/* HERO HEADER (inchangé) */}
      <div className="relative overflow-hidden rounded-2xl border border-ink-200/70 bg-paper shadow-raise">
        <div
          className="pointer-events-none absolute -top-32 -end-20 w-[420px] h-[420px] rounded-full opacity-50 blur-3xl"
          style={{ background: 'radial-gradient(circle, #F5C51866 0%, transparent 60%)' }}
        />
        <div
          className="pointer-events-none absolute -bottom-24 -start-16 w-[320px] h-[320px] rounded-full opacity-30 blur-3xl"
          style={{ background: 'radial-gradient(circle, #F5C51844 0%, transparent 60%)' }}
        />
        <div className="pointer-events-none absolute inset-0 bg-dotted opacity-40" />

        <div className="relative px-6 sm:px-8 py-6 sm:py-7 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-ink-900 text-white text-[10px] font-bold uppercase tracking-[.16em] shadow-raise mb-3">
              <span className="w-1.5 h-1.5 rounded-full bg-accent-400 animate-pulse" />{tt("Tableau de bord · en direct")}</div>
            <h1 className="text-3xl sm:text-4xl font-black text-ink-900 tracking-tight leading-tight">{tt("Aujourd'hui,")}<span className="relative inline-block ms-2">
                <span className="relative z-10 capitalize">{today}</span>
                <span
                  className="absolute start-0 end-0 bottom-1 h-2 -z-0 rounded-sm opacity-60"
                  style={{ background: 'linear-gradient(90deg, #F5C518 0%, transparent 100%)' }}
                />
              </span>
            </h1>
            <p className="mt-2 text-sm text-ink-500 max-w-xl">{tt("Présence, pointages et événements RH en temps réel — synchronisés toutes les 30 secondes.")}</p>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/app/pointage">
              <Button variant="accent" className="shadow-glow-y">
                <Clock className="w-4 h-4 me-1.5" />{" "}{tt("Pointage")}</Button>
            </Link>
            <Link to="/app/calendrier">
              <Button variant="outline">
                <CalendarIcon className="w-4 h-4 me-1.5" />{" "}{tt("Agenda")}</Button>
            </Link>
          </div>
        </div>
      </div>

      {/* KPI GRID */}
      {loading && !stats ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[0,1,2,3].map(i => <Skel key={i} h="h-32" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            label={tt("Effectif total")}
            value={stats?.total_employes ?? 0}
            sub="employés inscrits"
            Icon={Users}
            gradient="linear-gradient(135deg, #1F2937 0%, #0B0B0B 100%)"
            solid="#1F2937"
            delay={0}
          />
          <KpiCard
            label={tt("En service")}
            value={stats?.en_service ?? 0}
            sub="en poste actuellement"
            Icon={UserCheck}
            gradient="linear-gradient(135deg, #34D399 0%, #059669 100%)"
            solid="#10B981"
            delay={80}
          />
          <KpiCard
            label={tt("En pause")}
            value={stats?.en_pause ?? 0}
            sub="pause en cours"
            Icon={Coffee}
            gradient="linear-gradient(135deg, #FBBF24 0%, #D97706 100%)"
            solid="#F59E0B"
            delay={160}
          />
          <KpiCard
            label={tt("Absents")}
            value={stats?.absents ?? 0}
            sub="pas encore pointé"
            Icon={UserX}
            gradient="linear-gradient(135deg, #F87171 0%, #DC2626 100%)"
            solid="#EF4444"
            delay={240}
          />
        </div>
      )}

      {/* AGENDA TICKER */}
      <AgendaTicker events={upcoming} latest={latest} loading={loading && upcoming.length === 0} />

      <DacPresencePanel />

      {/* MAIN GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* PRESENCE DU JOUR (inchangé) */}
        <div className="lg:col-span-2">
          <Panel
            title={tt("Présence du jour")}
            subtitle={tt("{{length}} employés suivis", { length: daily.length })}
            icon={<UserCheck className="w-4 h-4" />}
            right={
              <Link to="/app/employes" className="text-xs font-semibold text-ink-700 hover:text-accent-700 inline-flex items-center gap-1">{tt("Voir tous")}{" "}<ArrowRight className="w-3 h-3" />
              </Link>
            }
          >
            {loading && daily.length === 0 ? (
              <div className="space-y-2">
                {[0,1,2,3,4].map(i => <Skel key={i} h="h-12" />)}
              </div>
            ) : daily.length === 0 ? (
              <EmptyState
                title={tt("Aucun employé suivi aujourd'hui")}
                description={tt("Les présences apparaîtront ici dès le premier pointage.")}
              />
            ) : (
              <div className="space-y-5">
                {workers.length > 0 && (
                  <section>
                    <header className="flex items-center justify-between px-1 mb-1.5">
                      <h4 className="text-[11px] uppercase tracking-[.14em] text-ink-500 font-semibold inline-flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />{tt("En service")}</h4>
                      <span className="text-[11px] font-semibold text-emerald-700 tabular-nums">{workers.length}</span>
                    </header>
                    <div className="bg-paper rounded-2xl border border-ink-200/60 p-1.5 space-y-0.5">
                      {workers.slice(0, 5).map((e, i) => <PresenceRow key={e.id} e={e} delay={i * 30} />)}
                      {workers.length > 5 && (
                        <div className="text-center text-[11px] text-ink-500 py-1">{tt("+ {{v}} autres en service", { v: workers.length - 5 })}</div>
                      )}
                    </div>
                  </section>
                )}
                {pausers.length > 0 && (
                  <section>
                    <header className="flex items-center justify-between px-1 mb-1.5">
                      <h4 className="text-[11px] uppercase tracking-[.14em] text-ink-500 font-semibold inline-flex items-center gap-1.5">
                        <Coffee className="w-3 h-3 text-amber-500" />{tt("En pause")}</h4>
                      <span className="text-[11px] font-semibold text-amber-700 tabular-nums">{pausers.length}</span>
                    </header>
                    <div className="bg-paper rounded-2xl border border-ink-200/60 p-1.5 space-y-0.5">
                      {pausers.slice(0, 5).map((e, i) => <PresenceRow key={e.id} e={e} delay={i * 30} />)}
                    </div>
                  </section>
                )}
                {off.length > 0 && (
                  <section>
                    <header className="flex items-center justify-between px-1 mb-1.5">
                      <h4 className="text-[11px] uppercase tracking-[.14em] text-ink-500 font-semibold inline-flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-ink-400" />{tt("Hors service")}</h4>
                      <span className="text-[11px] font-semibold text-ink-500 tabular-nums">{off.length}</span>
                    </header>
                    <div className="bg-paper rounded-2xl border border-ink-200/60 p-1.5 space-y-0.5">
                      {off.slice(0, 4).map((e, i) => <PresenceRow key={e.id} e={e} delay={i * 30} />)}
                      {off.length > 4 && (
                        <div className="text-center text-[11px] text-ink-500 py-1">{tt("+ {{v}} autres hors service", { v: off.length - 4 })}</div>
                      )}
                    </div>
                  </section>
                )}
              </div>
            )}
          </Panel>
        </div>

        {/* ALERTES (adaptées) */}
        <div>
          <Panel
            title={tt("Alertes")}
            subtitle={`${alerts.length} alertes`}
            icon={<Bell className="w-4 h-4" />}
            right={
              <Link to="/app/notifications" className="text-xs font-semibold text-ink-700 hover:text-accent-700 inline-flex items-center gap-1">{tt("Toutes")}{" "}<ArrowRight className="w-3 h-3" />
              </Link>
            }
          >
            <div className="grid grid-cols-2 gap-2 mb-3">
              <div className="relative overflow-hidden rounded-xl bg-paper border border-ink-200/60 p-3">
                <p className="text-[10px] uppercase tracking-[.14em] text-ink-500 font-semibold">{tt("Aujourd'hui")}</p>
                <p className="mt-0.5 text-2xl font-black text-ink-900 tabular-nums">
                  {alerts.length}
                </p>
              </div>
              <div className="relative overflow-hidden rounded-xl bg-paper border border-ink-200/60 p-3">
                <p className="text-[10px] uppercase tracking-[.14em] text-ink-500 font-semibold">{tt("Non lues")}</p>
                <p className="mt-0.5 text-2xl font-black text-ink-900 tabular-nums">
                  {alerts.length}
                </p>
              </div>
            </div>

            {loading && alerts.length === 0 ? (
              <div className="space-y-2">
                {[0,1,2].map(i => <Skel key={i} h="h-14" />)}
              </div>
            ) : alerts.length === 0 ? (
              <EmptyState
                title={tt("Aucune alerte")}
                description={tt("Vous serez notifié des retards, anomalies et événements importants.")}
              />
            ) : (
              <div className="space-y-2">
                {alerts.slice(0, 6).map((a, i) => <AlertRow key={a.id} a={a} delay={i * 40} />)}
              </div>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}




