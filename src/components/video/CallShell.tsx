import { useEffect, useRef, useState } from 'react';
import {
  Mic, MicOff, Video as VideoIcon, VideoOff, MonitorUp, MonitorOff,
  PhoneOff, MessageSquare, X, Minimize2, Maximize2, Users,
  Crown, Send, Move, Circle, ChevronRight,
} from 'lucide-react';
import {
  Participant, Track,
  ConnectionState,
} from 'livekit-client';
import { useCall } from '@/lib/video/CallProvider';

/* ════════════════════════════════════════════════════════════════════════
   HELPERS
   ════════════════════════════════════════════════════════════════════════ */

function fmtElapsed(startedAt: number | null) {
  if (!startedAt) return '00:00';
  const s = Math.floor((Date.now() - startedAt) / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => n.toString().padStart(2, '0');
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

function initials(name?: string) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?';
}

/* ════════════════════════════════════════════════════════════════════════
   VIDEO TILE
   ════════════════════════════════════════════════════════════════════════ */

function VideoTile({
  participant, isLocal, speaking, isModeratorIdentity, big = false,
}: {
  participant: Participant;
  isLocal: boolean;
  speaking: boolean;
  isModeratorIdentity: boolean;
  big?: boolean;
}) {
  const videoRef  = useRef<HTMLVideoElement>(null);
  const screenRef = useRef<HTMLVideoElement>(null);
  const audioRef  = useRef<HTMLAudioElement>(null);

  const [hasCam,    setHasCam]    = useState(false);
  const [hasScreen, setHasScreen] = useState(false);
  const [micMuted,  setMicMuted]  = useState(true);

  useEffect(() => {
    const attach = () => {
      // ── Caméra ──────────────────────────────────────────────────
      const camPub = participant.getTrackPublication(Track.Source.Camera);
      const camTrack = camPub?.videoTrack;          // ← .videoTrack pas .track
      if (camTrack && videoRef.current) {
        camTrack.attach(videoRef.current);
        setHasCam(!camPub!.isMuted && camPub!.isSubscribed !== false);
      } else {
        if (videoRef.current) videoRef.current.srcObject = null;
        setHasCam(false);
      }

      // ── Screen share ─────────────────────────────────────────────
      const screenPub   = participant.getTrackPublication(Track.Source.ScreenShare);
      const screenTrack = screenPub?.videoTrack;
      if (screenTrack && screenRef.current) {
        screenTrack.attach(screenRef.current);
        setHasScreen(true);
      } else {
        if (screenRef.current) screenRef.current.srcObject = null;
        setHasScreen(false);
      }

      // ── Micro ────────────────────────────────────────────────────
      if (!isLocal) {
        const micPub   = participant.getTrackPublication(Track.Source.Microphone);
        const micTrack = micPub?.audioTrack;
        if (micTrack && audioRef.current) micTrack.attach(audioRef.current);
        setMicMuted(!!micPub?.isMuted || !micPub);
      } else {
        const micPub = participant.getTrackPublication(Track.Source.Microphone);
        setMicMuted(!!micPub?.isMuted || !micPub);
      }
    };

    // Attacher immédiatement
    attach();

    // Ré-attacher sur tout événement track
    const events = [
      'trackSubscribed', 'trackUnsubscribed',
      'trackPublished',  'trackUnpublished',
      'trackMuted',      'trackUnmuted',
      'trackStreamStateChanged',
    ];
    events.forEach((ev) => participant.on(ev as any, attach));

    return () => {
      events.forEach((ev) => participant.off(ev as any, attach));

      // Détacher proprement
      const camPub    = participant.getTrackPublication(Track.Source.Camera);
      const screenPub = participant.getTrackPublication(Track.Source.ScreenShare);
      const micPub    = participant.getTrackPublication(Track.Source.Microphone);
      if (videoRef.current)  camPub?.videoTrack?.detach(videoRef.current);
      if (screenRef.current) screenPub?.videoTrack?.detach(screenRef.current);
      if (audioRef.current && !isLocal) micPub?.audioTrack?.detach(audioRef.current);
    };
  }, [participant, isLocal]);

  const name = participant.name || participant.identity || 'Invité';

  return (
    <div
      className={[
        'relative overflow-hidden rounded-xl bg-ink-900 transition-all duration-200 border-2',
        speaking ? '' : 'border-ink-800',
      ].join(' ')}
      style={{
        borderColor: speaking ? '#F5C518' : undefined,
        boxShadow: speaking
          ? '0 0 0 4px rgba(245,197,24,0.25), 0 12px 32px -8px rgba(245,197,24,0.45)'
          : '0 4px 14px -4px rgba(0,0,0,0.4)',
        aspectRatio: big ? '16 / 9' : '4 / 3',
      }}
    >
      {/* Screen share */}
      <video
        ref={screenRef}
        autoPlay playsInline muted={isLocal}
        className={[
          'absolute inset-0 w-full h-full object-contain bg-black',
          hasScreen ? '' : 'hidden',
        ].join(' ')}
      />

      {/* Caméra */}
      <video
        ref={videoRef}
        autoPlay playsInline muted={isLocal}
        className={[
          'absolute inset-0 w-full h-full object-cover',
          hasCam && !hasScreen ? '' : 'hidden',
        ].join(' ')}
      />

      {/* Avatar fallback */}
      {!hasCam && !hasScreen && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="rounded-full flex items-center justify-center font-display font-bold text-ink-900 shadow-raise-lg"
            style={{
              width: big ? 120 : 64,
              height: big ? 120 : 64,
              fontSize: big ? 44 : 24,
              background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
            }}
          >
            {initials(name)}
          </div>
        </div>
      )}

      {/* Audio remote */}
      {!isLocal && <audio ref={audioRef} autoPlay />}

      {/* Overlay bas */}
      <div className="absolute inset-x-0 bottom-0 p-2.5 flex items-center gap-2 bg-gradient-to-t from-black/75 via-black/40 to-transparent">
        <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-black/50 backdrop-blur-sm text-white text-[12px] font-semibold max-w-[70%]">
          {micMuted
            ? <MicOff className="h-3 w-3 text-red-400 shrink-0" strokeWidth={2.6} />
            : <Mic    className="h-3 w-3 text-emerald-400 shrink-0" strokeWidth={2.6} />
          }
          <span className="truncate">{name}{isLocal ? ' (vous)' : ''}</span>
        </div>

        {isModeratorIdentity && (
          <span
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider text-ink-900"
            style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }}
          >
            <Crown className="h-2.5 w-2.5" strokeWidth={3} />
            Mod
          </span>
        )}

        {hasScreen && (
          <span className="ml-auto inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-500 text-white text-[10px] font-bold uppercase tracking-wider">
            <MonitorUp className="h-2.5 w-2.5" strokeWidth={3} />
            Partage
          </span>
        )}
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   TOOLBAR BUTTON (gros bouton rond)
   ════════════════════════════════════════════════════════════════════════ */

function ToolBtn({
  onClick, active, danger, label, badge, children,
}: {
  onClick: () => void;
  active?: boolean;
  danger?: boolean;
  label: string;
  badge?: number;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className={[
        'group relative h-12 w-12 rounded-full flex items-center justify-center',
        'transition-all duration-150 active:translate-y-px',
        'border-2',
      ].join(' ')}
      style={
        danger
          ? {
              background: 'linear-gradient(180deg, #F87171 0%, #DC2626 100%)',
              borderColor: '#B91C1C',
              boxShadow: '0 8px 20px -4px rgba(220,38,38,0.55), inset 0 1px 0 rgba(255,255,255,0.25)',
              color: '#fff',
            }
          : active
          ? {
              background: 'linear-gradient(180deg, #FFE26B 0%, #F5C518 100%)',
              borderColor: '#B88800',
              boxShadow: '0 6px 16px -4px rgba(245,197,24,0.6), inset 0 1px 0 rgba(255,255,255,0.6)',
              color: '#0F0E0A',
            }
          : {
              background: 'rgba(255,255,255,0.08)',
              borderColor: 'rgba(255,255,255,0.15)',
              color: '#fff',
              backdropFilter: 'blur(8px)',
            }
      }
    >
      {children}
      {badge !== undefined && badge > 0 && (
        <span
          className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold text-white flex items-center justify-center border-2 border-ink-900"
          style={{ background: '#DC2626' }}
        >
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </button>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   CHAT PANEL
   ════════════════════════════════════════════════════════════════════════ */

function ChatPanel({ onClose }: { onClose: () => void }) {
  const { chat, sendChat } = useCall();
  const [text, setText] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chat.length]);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    sendChat(text);
    setText('');
  };

  return (
    <aside className="w-[340px] shrink-0 bg-paper border-l border-ink-200 flex flex-col animate-slide-in-l">
      <header className="h-14 px-4 flex items-center gap-2 border-b border-ink-200 bg-white">
        <MessageSquare className="h-4 w-4 text-accent-600" />
        <div className="label-micro">Chat de la réunion</div>
        <button
          onClick={onClose}
          className="ml-auto h-7 w-7 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100"
        >
          <X className="h-4 w-4" />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {chat.length === 0 && (
          <div className="text-center text-xs text-ink-500 py-12">
            Aucun message pour l'instant.
          </div>
        )}
        {chat.map((m) => (
          <div key={m.id} className={m.mine ? 'flex justify-end' : 'flex justify-start'}>
            <div
              className={[
                'max-w-[80%] rounded-lg px-3 py-2 text-sm shadow-flat',
                m.mine ? 'text-ink-900' : 'bg-white border border-ink-200 text-ink-800',
              ].join(' ')}
              style={
                m.mine
                  ? {
                      background: 'linear-gradient(180deg, #FFF8D6 0%, #FFE26B 100%)',
                      border: '1px solid #F5C518',
                    }
                  : undefined
              }
            >
              {!m.mine && (
                <div className="text-[10px] font-mono font-semibold uppercase tracking-wider text-ink-500 mb-0.5">
                  {m.fromName}
                </div>
              )}
              <div className="whitespace-pre-wrap break-words leading-snug">{m.text}</div>
              <div className="mt-0.5 text-[10px] font-mono text-ink-500 text-right tabular-nums">
                {new Date(m.ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <form onSubmit={onSubmit} className="p-3 border-t border-ink-200 bg-white flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Écrire un message…"
          className="input-base flex-1"
        />
        <button
          type="submit"
          disabled={!text.trim()}
          className="btn-accent h-10 px-3 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Send className="h-4 w-4" strokeWidth={2.6} />
        </button>
      </form>
    </aside>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   GRID LAYOUT (1, 2, 3, 4+)
   ════════════════════════════════════════════════════════════════════════ */

function gridClass(n: number) {
  if (n <= 1) return 'grid-cols-1';
  if (n === 2) return 'grid-cols-1 md:grid-cols-2';
  if (n <= 4) return 'grid-cols-2';
  if (n <= 6) return 'grid-cols-2 lg:grid-cols-3';
  if (n <= 9) return 'grid-cols-3';
  return 'grid-cols-3 lg:grid-cols-4';
}

/* ════════════════════════════════════════════════════════════════════════
   MINIMIZED PIP BUBBLE (draggable)
   ════════════════════════════════════════════════════════════════════════ */

function PipBubble() {
  const {
    participants, activeSpeakers, meet, startedAt,
    isMicOn, isCamOn, toggleMic, toggleCam, leaveMeet, setView,
  } = useCall();

  // position
  const [pos, setPos] = useState({ x: window.innerWidth - 320, y: window.innerHeight - 260 });
  const dragRef = useRef<{ dx: number; dy: number } | null>(null);

  const onDown = (e: React.MouseEvent) => {
    dragRef.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };
  const onMove = (e: MouseEvent) => {
    if (!dragRef.current) return;
    const x = Math.max(8, Math.min(window.innerWidth - 296, e.clientX - dragRef.current.dx));
    const y = Math.max(8, Math.min(window.innerHeight - 240, e.clientY - dragRef.current.dy));
    setPos({ x, y });
  };
  const onUp = () => {
    dragRef.current = null;
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
  };

  // Timer tick
  const [, force] = useState(0);
  useEffect(() => {
    const t = setInterval(() => force((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);

  // Affiche le speaker actif sinon local
  const speaker =
    participants.find((p) => activeSpeakers.has(p.identity) && !p.isLocal) ||
    participants.find((p) => p.isLocal) ||
    participants[0];

  const isModeratorOfThis = !!(speaker && meet && speaker.identity === meet.created_by);

  return (
    <div
      className="fixed z-[60] w-[288px] rounded-xl overflow-hidden shadow-raise-lg animate-slide-up"
      style={{
        left: pos.x,
        top: pos.y,
        background: '#0F0E0A',
        border: '2px solid #F5C518',
        boxShadow: '0 20px 50px -10px rgba(0,0,0,0.5), 0 0 0 4px rgba(245,197,24,0.2)',
      }}
    >
      {/* Drag header */}
      <div
        onMouseDown={onDown}
        className="h-9 px-3 flex items-center gap-2 cursor-grab active:cursor-grabbing select-none"
        style={{ background: 'linear-gradient(180deg, #1C1B15 0%, #0F0E0A 100%)' }}
      >
        <Move className="h-3 w-3 text-ink-400" />
        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-white truncate flex-1">
          {meet?.titre || 'Réunion'}
        </span>
        <span className="flex items-center gap-1 text-[10px] font-mono font-bold text-accent-300 tabular-nums">
          <Circle className="h-1.5 w-1.5 fill-red-500 text-red-500 animate-pulse" />
          {fmtElapsed(startedAt)}
        </span>
        <button
          onClick={() => setView('expanded')}
          title="Agrandir"
          className="h-6 w-6 rounded flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10"
        >
          <Maximize2 className="h-3 w-3" />
        </button>
      </div>

      {/* Mini video */}
      <div className="relative" style={{ aspectRatio: '16 / 10' }}>
        {speaker ? (
          <VideoTile
            participant={speaker}
            isLocal={speaker.isLocal}
            speaking={activeSpeakers.has(speaker.identity)}
            isModeratorIdentity={isModeratorOfThis}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-white/50 text-xs">
            Connexion…
          </div>
        )}
        {/* Compteur participants */}
        <div className="absolute top-2 right-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/60 backdrop-blur-sm text-white text-[10px] font-mono font-bold">
          <Users className="h-3 w-3" />
          {participants.length}
        </div>
      </div>

      {/* Mini toolbar */}
      <div className="flex items-center justify-center gap-2 p-2 bg-ink-900">
        <button
          onClick={toggleMic}
          className="h-9 w-9 rounded-full flex items-center justify-center transition"
          style={
            isMicOn
              ? { background: 'rgba(255,255,255,0.1)', color: '#fff' }
              : { background: '#DC2626', color: '#fff' }
          }
          title={isMicOn ? 'Couper le micro' : 'Activer le micro'}
        >
          {isMicOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
        </button>
        <button
          onClick={toggleCam}
          className="h-9 w-9 rounded-full flex items-center justify-center transition"
          style={
            isCamOn
              ? { background: 'rgba(255,255,255,0.1)', color: '#fff' }
              : { background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.7)' }
          }
          title={isCamOn ? 'Couper la caméra' : 'Activer la caméra'}
        >
          {isCamOn ? <VideoIcon className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
        </button>
        <button
          onClick={() => leaveMeet(false)}
          className="h-9 px-3 rounded-full flex items-center gap-1.5 text-white text-xs font-bold transition"
          style={{
            background: 'linear-gradient(180deg, #F87171 0%, #DC2626 100%)',
            boxShadow: '0 4px 12px -2px rgba(220,38,38,0.5)',
          }}
        >
          <PhoneOff className="h-3.5 w-3.5" />
          Quitter
        </button>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   EXPANDED FULLSCREEN
   ════════════════════════════════════════════════════════════════════════ */

function ExpandedView() {
  const {
    participants, activeSpeakers, meet, startedAt, isModerator,
    isMicOn, isCamOn, isScreenSharing,
    toggleMic, toggleCam, toggleScreen,
    leaveMeet, setView, unreadChat, markChatRead,
  } = useCall();

  const [chatOpen, setChatOpen] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState<false | 'self' | 'all'>(false);

  // timer
  const [, force] = useState(0);
  useEffect(() => {
    const t = setInterval(() => force((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);

  // Esc → minimiser
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setView('minimized');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setView]);

  // ouverture chat → reset unread
  useEffect(() => {
    if (chatOpen) markChatRead();
  }, [chatOpen, markChatRead]);

  // limite la grille à 9 tiles, le reste en "+N"
  const MAX_TILES = 9;
  const visible = participants.slice(0, MAX_TILES);
  const overflow = Math.max(0, participants.length - MAX_TILES);

  return (
    <div className="fixed inset-0 z-[55] flex animate-fade-in" style={{ background: '#06060A' }}>
      {/* MAIN COLUMN */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header
          className="h-16 px-5 flex items-center gap-3 border-b border-ink-800 shrink-0"
          style={{ background: 'linear-gradient(180deg, #1C1B15 0%, #0F0E0A 100%)' }}
        >
          <div
            className="h-9 w-9 rounded-md flex items-center justify-center text-ink-900 shrink-0"
            style={{
              background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.6), 0 4px 12px -2px rgba(245,197,24,0.5)',
            }}
          >
            <VideoIcon className="h-4 w-4" strokeWidth={2.6} />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-mono font-bold uppercase tracking-[0.16em] text-accent-300">
              Réunion en cours
            </div>
            <div className="font-display text-lg text-white leading-none truncate">
              {meet?.titre || 'Réunion'}
            </div>
          </div>

          <div className="ml-auto flex items-center gap-2">
            {/* live tag */}
            <span className="inline-flex items-center gap-1.5 px-2.5 h-7 rounded-full bg-red-500/15 border border-red-500/40 text-[10px] font-bold uppercase tracking-wider text-red-300">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-70" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-red-500" />
              </span>
              En direct
            </span>

            {/* timer */}
            <span className="inline-flex items-center gap-1.5 px-3 h-7 rounded-full bg-white/5 border border-white/10 text-[12px] font-mono font-bold tabular-nums text-white">
              {fmtElapsed(startedAt)}
            </span>

            {/* moderator badge */}
            {isModerator && (
              <span
                className="inline-flex items-center gap-1 px-2 h-7 rounded-full text-[10px] font-bold uppercase tracking-wider text-ink-900"
                style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }}
              >
                <Crown className="h-3 w-3" strokeWidth={3} />
                Modérateur
              </span>
            )}

            {/* participants count */}
            <span className="inline-flex items-center gap-1.5 px-2.5 h-7 rounded-full bg-white/5 border border-white/10 text-[11px] font-bold text-white">
              <Users className="h-3 w-3" />
              {participants.length}
            </span>

            {/* minimize */}
            <button
              onClick={() => setView('minimized')}
              title="Réduire (Esc)"
              className="h-9 px-3 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <Minimize2 className="h-3.5 w-3.5" />
              Réduire
            </button>
          </div>
        </header>

        {/* Grid */}
        <div className="flex-1 overflow-auto p-4 lg:p-6">
          {participants.length === 0 ? (
            <div className="h-full flex items-center justify-center text-white/60 text-sm">
              En attente de participants…
            </div>
          ) : (
            <div className={`grid ${gridClass(visible.length + (overflow ? 1 : 0))} gap-4 h-full content-start`}>
              {visible.map((p) => {
                const isMod = !!(meet && p.identity === meet.created_by);
                return (
                  <VideoTile
                    key={p.identity}
                    participant={p}
                    isLocal={p.isLocal}
                    speaking={activeSpeakers.has(p.identity)}
                    isModeratorIdentity={isMod}
                    big={visible.length <= 2}
                  />
                );
              })}
              {overflow > 0 && (
                <div
                  className="rounded-xl border-2 border-dashed border-white/15 bg-white/5 flex flex-col items-center justify-center text-white/70"
                  style={{ aspectRatio: '4 / 3' }}
                >
                  <Users className="h-8 w-8 mb-1" />
                  <div className="text-xl font-display font-bold">+{overflow}</div>
                  <div className="text-[11px] uppercase tracking-wider">autres</div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Toolbar bottom */}
        <div className="shrink-0 py-4 flex items-center justify-center gap-3 border-t border-ink-800 bg-black/40">
          <ToolBtn onClick={toggleMic} active={isMicOn} label="Micro">
            {isMicOn ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
          </ToolBtn>

          <ToolBtn onClick={toggleCam} active={isCamOn} label="Caméra">
            {isCamOn ? <VideoIcon className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
          </ToolBtn>

          <ToolBtn onClick={toggleScreen} active={isScreenSharing} label="Partage d'écran">
            {isScreenSharing ? <MonitorOff className="h-5 w-5" /> : <MonitorUp className="h-5 w-5" />}
          </ToolBtn>

          <ToolBtn
            onClick={() => setChatOpen((v) => !v)}
            active={chatOpen}
            label="Chat"
            badge={chatOpen ? 0 : unreadChat}
          >
            <MessageSquare className="h-5 w-5" />
          </ToolBtn>

          <div className="w-px h-8 bg-white/15 mx-1" />

          <ToolBtn
            onClick={() => setConfirmLeave(isModerator ? 'all' : 'self')}
            danger
            label="Raccrocher"
          >
            <PhoneOff className="h-5 w-5" />
          </ToolBtn>
        </div>
      </div>

      {/* Chat sidebar */}
      {chatOpen && <ChatPanel onClose={() => setChatOpen(false)} />}

      {/* Confirm leave modal */}
      {confirmLeave && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 animate-fade-in"
          style={{ background: 'rgba(0,0,0,0.6)' }}
          onClick={() => setConfirmLeave(false)}
        >
          <div
            className="panel max-w-md w-full p-6 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-2xl text-ink-900 mb-2">Quitter la réunion ?</h3>
            <p className="text-sm text-ink-600 mb-5">
              {isModerator
                ? 'En tant que modérateur, vous pouvez quitter sans interrompre, ou terminer la réunion pour tout le monde.'
                : 'Vous quittez cette réunion. Les autres participants continueront.'}
            </p>
            <div className="flex flex-col sm:flex-row gap-2 justify-end">
              <button className="btn-outline" onClick={() => setConfirmLeave(false)}>
                Annuler
              </button>
              <button
                className="btn-danger"
                onClick={async () => { setConfirmLeave(false); await leaveMeet(false); }}
              >
                <PhoneOff className="h-3.5 w-3.5" />
                Quitter seul
              </button>
              {isModerator && (
                <button
                  className="btn-primary"
                  style={{
                    background: 'linear-gradient(180deg, #F87171 0%, #DC2626 100%)',
                    borderColor: '#B91C1C',
                  }}
                  onClick={async () => { setConfirmLeave(false); await leaveMeet(true); }}
                >
                  Terminer pour tous
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   ENTRY
   ════════════════════════════════════════════════════════════════════════ */

export default function CallShell() {
  const { view, connectionState } = useCall();

  if (view === 'hidden') return null;
  if (connectionState === ConnectionState.Disconnected) return null;

  if (view === 'minimized') return <PipBubble />;
  return <ExpandedView />;
}