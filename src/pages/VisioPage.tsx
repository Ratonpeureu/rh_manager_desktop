import { useEffect, useMemo, useState, useCallback } from 'react';
import {
  Video as VideoIcon, Plus, Clock, Calendar as CalendarIcon,
  PhoneCall, CheckCircle2, XCircle, Loader2, Search, X, Crown,
  Sparkles, PlayCircle,  UserCheck,UserPlus,Send,
} from 'lucide-react';
import toast from 'react-hot-toast';

import {
  videoCreateMeet, videoListMeets, videoEndMeet,
  VideoMeet, videoInviteParticipants,
} from '@/lib/api_routes/vision_api';
import { getEmployes } from '@/lib/api_routes/emp_api'
import { useCall } from '@/lib/video/CallProvider';
import { useAuth } from '@/lib/auth';
import { Employe } from '@/pages/PointagePage'; // tu peux importer ton type depuis où il vit
import { createPortal } from 'react-dom'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

/* ════════════════════════════════════════════════════════════════════════
   HELPERS
   ════════════════════════════════════════════════════════════════════════ */
function InviteModal({
  meetId,
  employes,
  open,
  onClose,
}: {
  meetId: string;
  employes: Employe[];
  employesMap: Map<string, Employe>;
  open: boolean;
  onClose: () => void;
}) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) { setSearch(''); setSelected(new Set()); setBusy(false); }
  }, [open]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return employes.slice(0, 30);
    return employes.filter(e =>
      (`${e.prenom} ${e.nom} ${e.matricule}`).toLowerCase().includes(q)
    ).slice(0, 50);
  }, [search, employes]);

  const toggle = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleInvite = async () => {
    if (selected.size === 0) return;
    setBusy(true);
    const t = toast.loading(tt("Envoi des invitations…"));
    try {
      await videoInviteParticipants(meetId, Array.from(selected));
      toast.success(tt("{{size}} invitation(s) envoyée(s)", { size: selected.size }), { id: t });
      onClose();
    } catch (err: any) {
      toast.error(err?.message || tt("Erreur"), { id: t });
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in bg-black/40 backdrop-blur-sm"
      onClick={onClose}
    >
      <div className="panel max-w-lg w-full p-6 animate-slide-up" onClick={e => e.stopPropagation()}>
        <h3 className="font-display text-2xl text-ink-900 mb-4">{tt("Inviter des participants")}</h3>
        <div className="relative mb-2">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
          <input
            className="input-base ps-9"
            placeholder={tt("Rechercher…")}
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="max-h-60 overflow-y-auto border rounded-md divide-y">
          {filtered.map(emp => {
            const checked = selected.has(String(emp.id));
            return (
              <button
                key={emp.id}
                onClick={() => toggle(String(emp.id))}
                className={`flex items-center gap-3 px-3 py-2 w-full text-start ${checked ? 'bg-accent-50' : 'hover:bg-ink-50'}`}
              >
                <div className="h-7 w-7 rounded-full bg-gradient-to-br from-[#FFE26B] to-[#F5C518] flex items-center justify-center text-xs font-bold text-ink-900">
                  {initials(emp.prenom, emp.nom)}
                </div>
                <span className="text-sm font-medium">{emp.prenom} {emp.nom}</span>
                <span className="ms-auto text-xs text-ink-500">{emp.email_interne || '—'}</span>
                <div className={`h-5 w-5 rounded border-2 ms-2 flex items-center justify-center ${checked ? 'border-accent-500 bg-accent-100' : 'border-ink-300'}`}>
                  {checked && <CheckCircle2 className="h-3 w-3 text-ink-900" strokeWidth={3} />}
                </div>
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button className="btn-outline" onClick={onClose}>{tt("Annuler")}</button>
          <button
            className="btn-accent"
            disabled={busy || selected.size === 0}
            onClick={handleInvite}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}{tt("Inviter ({{size}})", { size: selected.size })}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
function fmtDateTime(iso?: string | null) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString(appLocale(), {
      weekday: 'short', day: '2-digit', month: 'short',
      hour: '2-digit', minute: '2-digit',
    });
  } catch { return iso; }
}
function fmtRelative(iso?: string | null) {
  if (!iso) return '—';
  try {
    const d = new Date(iso).getTime();
    const diff = Math.round((Date.now() - d) / 1000);
    if (diff < 60) return 'à l\'instant';
    if (diff < 3600) return `il y a ${Math.floor(diff / 60)} min`;
    if (diff < 86400) return `il y a ${Math.floor(diff / 3600)} h`;
    return `il y a ${Math.floor(diff / 86400)} j`;
  } catch { return '—'; }
}
function initials(p: string, n: string) {
  return ((p?.[0] ?? '') + (n?.[0] ?? '')).toUpperCase() || '??';
}

const STATUS_META: Record<string, { label: string; cls: string; dot: string }> = {
  planned: { label: tt("Planifiée"), cls: 'bg-emerald-50 border-emerald-200 text-emerald-700', dot: 'bg-emerald-500' },
  active:  { label: tt("En direct"),  cls: 'bg-red-50 border-red-200 text-red-700',           dot: 'bg-red-500 animate-pulse' },
  ended:   { label: tt("Terminée"),   cls: 'bg-ink-100 border-ink-200 text-ink-500',          dot: 'bg-ink-400' },
};

/* ════════════════════════════════════════════════════════════════════════
   STAT PILL
   ════════════════════════════════════════════════════════════════════════ */

function StatPill({
  icon: Icon, label, value, gradient, solid,
}: { icon: any; label: string; value: number | string; gradient: string; solid: string }) {
  return (
    <div className="group relative overflow-hidden rounded-2xl bg-paper border border-ink-200/70 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-raise-lg">
      <div
        className="absolute -top-12 -end-12 w-40 h-40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-2xl pointer-events-none"
        style={{ background: `radial-gradient(circle, ${solid}55 0%, transparent 70%)` }}
      />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-[.14em] text-ink-500 font-semibold">{label}</p>
          <p className="mt-2 text-4xl font-black text-ink-900 tabular-nums leading-none">{value}</p>
        </div>
        <div
          className="shrink-0 w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-raise"
          style={{ background: gradient, boxShadow: `0 8px 20px -6px ${solid}80` }}
        >
          <Icon className="w-6 h-6" strokeWidth={2.4} />
        </div>
      </div>
      <div className="absolute start-0 end-0 bottom-0 h-1 opacity-70" style={{ background: gradient }} />
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   MEET CARD
   ════════════════════════════════════════════════════════════════════════ */

function MeetCard({
  meet, employesMap, isMine, onJoin, onEnd,onInvite, 
}: {
  meet: VideoMeet;
  employesMap: Map<string, Employe>;
  isMine: boolean;
  onJoin: (id: string) => void;
  onEnd: (id: string) => void;
  onInvite: (id: string) => void; 
}) {
  const s = STATUS_META[meet.status] ?? STATUS_META.ended;
  const canJoin = meet.status !== 'ended';

  return (
    <article className="panel panel-hover p-5 animate-slide-up">
      <header className="flex items-start gap-3 mb-3">
        <div
          className="h-11 w-11 rounded-md flex items-center justify-center text-ink-900 shrink-0 shadow-flat"
          style={{
            background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.6), 0 2px 8px -2px rgba(245,197,24,0.4)',
          }}
        >
          <VideoIcon className="h-5 w-5" strokeWidth={2.4} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`tag ${s.cls}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
              {s.label}
            </span>
            {isMine && (
              <span
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider text-ink-900"
                style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }}
              >
                <Crown className="h-2.5 w-2.5" strokeWidth={3} />{tt("Vous êtes modérateur")}</span>
            )}
          </div>
          <h3 className="font-display text-xl text-ink-900 leading-tight mt-1 truncate">
            {meet.titre}
          </h3>
          <div className="mt-1 flex items-center gap-3 text-[11px] text-ink-500 flex-wrap">
            <span className="inline-flex items-center gap-1">
              <CalendarIcon className="h-3 w-3" />
              {meet.scheduled_at ? fmtDateTime(meet.scheduled_at) : tt("Créée {{fmtRelative}}", { fmtRelative: fmtRelative(meet.created_at) })}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {meet.duration_min} min
            </span>
            <span className="font-mono text-ink-400">#{meet.id}</span>
          </div>
        </div>
      </header>

      {/* Participants avatars */}
      {meet.participants?.length > 0 && (
        <div className="flex items-center gap-2 mb-4">
          <div className="flex -space-x-2 rtl:space-x-reverse">
            {meet.participants.slice(0, 5).map((pid) => {
              const e = employesMap.get(pid);
              const label = e ? initials(e.prenom, e.nom) : '?';
              return (
                <div
                  key={pid}
                  title={e ? `${e.prenom} ${e.nom}` : pid}
                  className="h-7 w-7 rounded-full flex items-center justify-center text-[10px] font-bold text-ink-900 ring-2 ring-white shadow-flat"
                  style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }}
                >
                  {label}
                </div>
              );
            })}
            {meet.participants.length > 5 && (
              <div className="h-7 w-7 rounded-full bg-ink-100 border-2 border-white text-[10px] font-bold text-ink-700 flex items-center justify-center">
                +{meet.participants.length - 5}
              </div>
            )}
          </div>
          <span className="text-[11px] text-ink-500 ms-1">{tt("{{count}} invité(s)", { count: meet.participants.length })}</span>
        </div>
      )}

      <div className="flex items-center gap-2">
        {canJoin ? (
          <button onClick={() => onJoin(meet.id)} className="btn-accent flex-1">
            <PlayCircle className="h-4 w-4" strokeWidth={2.4} />{tt("Rejoindre")}</button>
        ) : (
          <button disabled className="btn-outline flex-1 opacity-60 cursor-not-allowed">{tt("Terminée")}</button>
        )}
        {isMine && meet.status === 'planned' && (
          <button onClick={() => onInvite(meet.id)} className="btn-ghost text-sm">
            <UserPlus className="h-4 w-4" />{tt("Inviter")}</button>
        )}
        {isMine && canJoin && (
          <button
            onClick={() => onEnd(meet.id)}
            className="btn-outline"
            title={tt("Terminer pour tous")}
          >
            <XCircle className="h-4 w-4 text-danger" />
          </button>
        )}
      </div>
    </article>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   CREATE MODAL
   ════════════════════════════════════════════════════════════════════════ */

function CreateMeetModal({
  open, onClose, onCreated, employes,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (m: VideoMeet) => void;
  employes: Employe[];
}) {
  const { entreprise } = useAuth();
  const [titre, setTitre] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [duration, setDuration] = useState(60);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) {
      setTitre(''); setScheduledAt(''); setDuration(60);
      setSelected(new Set()); setSearch(''); setBusy(false);
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return employes.slice(0, 30);
    return employes.filter((e) =>
      (`${e.prenom} ${e.nom} ${e.matricule} ${e.poste ?? ''}`).toLowerCase().includes(q)
    ).slice(0, 50);
  }, [search, employes]);

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!entreprise) return;
    if (!titre.trim()) { toast.error(tt("Titre requis")); return; }

    setBusy(true);
    const t = toast.loading(tt("Création de la réunion…"));
    try {
      const meet = await videoCreateMeet({
        titre: titre.trim(),
        created_by: entreprise.id,
        participants: Array.from(selected),
        scheduled_at: scheduledAt ? new Date(scheduledAt).toISOString() : null,
        duration_min: duration,
      });
      toast.success(tt("Réunion créée"), { id: t });
      onCreated(meet);
      onClose();
    } catch (err: any) {
      toast.error(err?.message || tt("Création impossible"), { id: t });
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in"
      style={{ background: 'rgba(15,14,10,0.55)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
    >
      <div
        className="panel w-full max-w-2xl max-h-[90vh] flex flex-col animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="px-6 py-4 border-b border-ink-200 flex items-center gap-3">
          <div
            className="h-10 w-10 rounded-md flex items-center justify-center text-ink-900 shrink-0 shadow-flat"
            style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }}
          >
            <VideoIcon className="h-5 w-5" strokeWidth={2.4} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="label-micro">{tt("Nouvelle réunion")}</div>
            <h2 className="font-display text-2xl text-ink-900 leading-none">{tt("Créer une visio")}</h2>
          </div>
          <button onClick={onClose} className="btn-ghost h-9 w-9 p-0">
            <X className="h-4 w-4" />
          </button>
        </header>

        <form onSubmit={submit} className="flex-1 overflow-y-auto p-6 space-y-5">
          <div>
            <label className="label-base">{tt("Titre")}</label>
            <input
              autoFocus
              className="input-base"
              value={titre}
              onChange={(e) => setTitre(e.target.value)}
              placeholder={tt("Entretien annuel — Pierre Dupont")}
              required
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label-base">{tt("Planifiée pour")}</label>
              <input
                type="datetime-local"
                className="input-base"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
              />
              <p className="text-[11px] text-ink-500 mt-1">{tt("Laisser vide pour une réunion immédiate")}</p>
            </div>
            <div>
              <label className="label-base">{tt("Durée prévue")}</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={15}
                  step={15}
                  className="input-base flex-1"
                  value={duration}
                  onChange={(e) => setDuration(Math.max(15, parseInt(e.target.value || '0', 10)))}
                />
                <div className="flex items-center px-3 rounded-md border border-ink-200 bg-ink-50 text-xs font-semibold text-ink-600">
                  min
                </div>
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="label-base mb-0">{tt("Participants")}</label>
              <span className="text-[11px] text-ink-500 font-semibold tabular-nums">{tt("{{count}} sélectionné(s)", { count: selected.size })}</span>
            </div>
            <div className="relative mb-2">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <input
                className="input-base ps-9"
                placeholder={tt("Rechercher un employé…")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="max-h-60 overflow-y-auto rounded-md border border-ink-200 bg-white divide-y divide-ink-150">
              {filtered.length === 0 ? (
                <div className="px-3 py-8 text-center text-xs text-ink-500">{tt("Aucun employé")}</div>
              ) : filtered.map((e) => {
                const checked = selected.has(String(e.id));
                return (
                  <button
                    type="button"
                    key={e.id}
                    onClick={() => toggle(String(e.id))}
                    className={[
                      'w-full flex items-center gap-3 px-3 py-2 text-start transition-colors',
                      checked ? 'bg-accent-50' : 'hover:bg-ink-50',
                    ].join(' ')}
                  >
                    <div
                      className="h-8 w-8 rounded-full flex items-center justify-center text-[11px] font-bold text-ink-900 shadow-flat shrink-0"
                      style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }}
                    >
                      {initials(e.prenom, e.nom)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-ink-900 truncate">
                        {e.prenom} {e.nom}
                      </div>
                      <div className="text-[11px] text-ink-500 truncate font-mono">
                        {e.matricule}{e.poste ? ` · ${e.poste}` : ''}
                      </div>
                    </div>
                    <div
                      className={[
                        'h-5 w-5 rounded flex items-center justify-center border-2 shrink-0 transition-all',
                        checked ? 'border-accent-500' : 'border-ink-300',
                      ].join(' ')}
                      style={
                        checked
                          ? { background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }
                          : { background: '#fff' }
                      }
                    >
                      {checked && <CheckCircle2 className="h-3 w-3 text-ink-900" strokeWidth={3} />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </form>

        <footer className="px-6 py-4 border-t border-ink-200 bg-ink-50/40 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-outline">{tt("Annuler")}</button>
          <button type="button" onClick={submit} disabled={busy || !titre.trim()} className="btn-accent">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" strokeWidth={2.4} />}{tt("Créer la réunion")}</button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}

/* ════════════════════════════════════════════════════════════════════════
   PAGE
   ════════════════════════════════════════════════════════════════════════ */

export default function VisioPage() {
  const { entreprise } = useAuth();
  const { joinMeet, meet: activeMeet, setView } = useCall();

  const [meets, setMeets] = useState<VideoMeet[]>([]);
  const [employes, setEmployes] = useState<Employe[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'planned' | 'active' | 'ended'>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [inviteMeetId, setInviteMeetId] = useState<string | null>(null);

  const employesMap = useMemo(() => {
    const m = new Map<string, Employe>();
    employes.forEach((e) => m.set(String(e.id), e));
    return m;
  }, [employes]);

  const refresh = useCallback(async () => {
    try {
      const [ms, emps] = await Promise.all([
        videoListMeets().catch(() => []),
        getEmployes().catch(() => []),
      ]);
      setMeets(Array.isArray(ms) ? ms : []);
      setEmployes(Array.isArray(emps) ? emps : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 30_000);
    return () => clearInterval(t);
  }, [refresh]);

  const stats = useMemo(() => ({
    total: meets.length,
    planned: meets.filter((m) => m.status === 'planned').length,
    active: meets.filter((m) => m.status === 'active').length,
    ended: meets.filter((m) => m.status === 'ended').length,
  }), [meets]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return meets
      .filter((m) => statusFilter === 'all' ? true : m.status === statusFilter)
      .filter((m) => !q ? true : (m.titre + ' ' + m.id).toLowerCase().includes(q))
      .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  }, [meets, search, statusFilter]);

  const handleJoin = (id: string) => {
    // si déjà connecté à un meet → on remet juste l'overlay
    if (activeMeet?.id === id) { setView('expanded'); return; }
    joinMeet(id);
  };

  const handleEnd = async (id: string) => {
    const t = toast.loading(tt("Fin de la réunion…"));
    try {
      await videoEndMeet(id);
      toast.success(tt("Réunion terminée"), { id: t });
      refresh();
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur"), { id: t });
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* HERO */}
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
              <PhoneCall className="h-3 w-3 text-accent-400" />{tt("Visio · Salles privées")}</div>
            <h1 className="text-3xl sm:text-4xl font-black text-ink-900 tracking-tight leading-tight">{tt("Vos")}<span className="relative inline-block ms-2">
                <span className="relative z-10">{tt("réunions vidéo")}</span>
                <span
                  className="absolute start-0 end-0 bottom-1 h-2 -z-0 rounded-sm opacity-60"
                  style={{ background: 'linear-gradient(90deg, #F5C518 0%, transparent 100%)' }}
                />
              </span>
            </h1>
            <p className="mt-2 text-sm text-ink-500 max-w-xl">{tt("Créez, planifiez et rejoignez des réunions sécurisées. Continuez à naviguer dans l'app sans couper l'appel.")}</p>
          </div>
          <div className="flex items-center gap-2">
            {activeMeet && (
              <button onClick={() => setView('expanded')} className="btn-outline">
                <Sparkles className="h-4 w-4 text-accent-600" />{tt("Reprendre l'appel")}</button>
            )}
            <button onClick={() => setCreateOpen(true)} className="btn-accent">
              <Plus className="h-4 w-4" strokeWidth={2.4} />{tt("Nouvelle réunion")}</button>
          </div>
        </div>
      </div>

      {/* KPI */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatPill icon={VideoIcon}   label={tt("Total")}      value={stats.total}   gradient="linear-gradient(135deg, #1F2937 0%, #0B0B0B 100%)" solid="#1F2937" />
        <StatPill icon={UserCheck}   label={tt("Planifiées")} value={stats.planned} gradient="linear-gradient(135deg, #34D399 0%, #059669 100%)" solid="#10B981" />
        <StatPill icon={PhoneCall}   label={tt("En direct")}  value={stats.active}  gradient="linear-gradient(135deg, #F87171 0%, #DC2626 100%)" solid="#EF4444" />
        <StatPill icon={CheckCircle2} label={tt("Terminées")} value={stats.ended}   gradient="linear-gradient(135deg, #94A3B8 0%, #475569 100%)" solid="#64748B" />
      </div>

      {/* FILTERS */}
      <div className="panel p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input
            className="input-base ps-9"
            placeholder={tt("Rechercher par titre ou identifiant…")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-1 p-1 rounded-md bg-ink-100 border border-ink-200">
          {(['all', 'planned', 'active', 'ended'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={[
                'px-3 h-8 rounded text-xs font-semibold transition-all',
                statusFilter === s
                  ? 'bg-white text-ink-900 shadow-flat border border-ink-200'
                  : 'text-ink-600 hover:text-ink-900',
              ].join(' ')}
            >
              {s === 'all' ? tt("Toutes") : STATUS_META[s].label}
            </button>
          ))}
        </div>
      </div>

      {/* LIST */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[0,1,2,3,4,5].map((i) => (
            <div key={i} className="panel p-5 h-44 animate-shimmer bg-ink-100/60" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="panel p-12 text-center">
          <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white border border-ink-200 shadow-raise mb-3">
            <VideoIcon className="h-6 w-6 text-ink-400" />
          </div>
          <h3 className="font-display text-2xl text-ink-900">{tt("Aucune réunion")}</h3>
          <p className="text-sm text-ink-500 mt-1 mb-4">{tt("Créez votre première visio pour commencer.")}</p>
          <button onClick={() => setCreateOpen(true)} className="btn-accent">
            <Plus className="h-4 w-4" />{" "}{tt("Nouvelle réunion")}</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((m) => (
            <MeetCard
              key={m.id}
              meet={m}
              employesMap={employesMap}
              isMine={!!(entreprise && m.created_by === entreprise.id)}
              onJoin={handleJoin}
              onEnd={handleEnd}
              onInvite={(id) => setInviteMeetId(id)}
            />
          ))}
        </div>
      )}
      {inviteMeetId && (
        <InviteModal
          meetId={inviteMeetId}
          employes={employes}
          employesMap={employesMap}
          open={!!inviteMeetId}
          onClose={() => setInviteMeetId(null)}
        />
      )}

      <CreateMeetModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => refresh()}
        employes={employes}
      />
    </div>
  );
}