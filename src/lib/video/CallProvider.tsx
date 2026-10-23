import {
  createContext, useContext, useRef, useState, useCallback,
  useEffect, ReactNode,
} from 'react';
import {
  Room, RoomEvent, Track, RemoteParticipant, LocalParticipant,
  Participant, ConnectionState, RoomOptions,
  createLocalAudioTrack, createLocalVideoTrack,
  LocalTrackPublication, RemoteTrackPublication,
} from 'livekit-client';
import toast from 'react-hot-toast';

import {
  videoJoinMeet, videoEndMeet, LIVEKIT_WS_URL,
  VideoMeet, VideoJoinResult,
} from '@/lib/api_routes/vision_api';
import {
  getEntreprise
} from '@/lib/api';
import { useAuth } from '@/lib/auth';

/* ──────────────────────────────────────────────────────────────────────
   TYPES
   ────────────────────────────────────────────────────────────────────── */

export interface ChatMessage {
  id: string;
  from: string;          // identity
  fromName: string;
  text: string;
  ts: number;
  mine: boolean;
}

export type CallView = 'hidden' | 'minimized' | 'expanded';

interface CallContextValue {
  // état
  room: Room | null;
  meet: VideoMeet | null;
  joinInfo: VideoJoinResult | null;
  view: CallView;
  connectionState: ConnectionState;
  isModerator: boolean;
  participants: Participant[];           // local + remote
  activeSpeakers: Set<string>;           // identities
  isMicOn: boolean;
  isCamOn: boolean;
  isScreenSharing: boolean;
  chat: ChatMessage[];
  unreadChat: number;
  startedAt: number | null;

  // actions
  joinMeet: (meetId: string) => Promise<void>;
  leaveMeet: (endForAll?: boolean) => Promise<void>;
  toggleMic: () => Promise<void>;
  toggleCam: () => Promise<void>;
  toggleScreen: () => Promise<void>;
  sendChat: (text: string) => Promise<void>;
  setView: (v: CallView) => void;
  markChatRead: () => void;
}

const CallContext = createContext<CallContextValue | null>(null);

export const useCall = () => {
  const ctx = useContext(CallContext);
  if (!ctx) throw new Error('useCall must be inside <CallProvider>');
  return ctx;
};

/* ──────────────────────────────────────────────────────────────────────
   PROVIDER
   ────────────────────────────────────────────────────────────────────── */

export function CallProvider({ children }: { children: ReactNode }) {
  const { entreprise } = useAuth();

  // Room LIVE dans un ref → survit aux re-renders & changements de route
  const roomRef = useRef<Room | null>(null);

  // états exposés (déclenchent re-render)
  const [meet, setMeet] = useState<VideoMeet | null>(null);
  const [joinInfo, setJoinInfo] = useState<VideoJoinResult | null>(null);
  const [view, setView] = useState<CallView>('hidden');
  const [connectionState, setConnectionState] = useState<ConnectionState>(ConnectionState.Disconnected);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [activeSpeakers, setActiveSpeakers] = useState<Set<string>>(new Set());
  const [isMicOn, setIsMicOn] = useState(false);
  const [isCamOn, setIsCamOn] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [unreadChat, setUnreadChat] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);

  const isModerator = !!(meet && entreprise && meet.created_by === entreprise.id);

  /* ── helpers ─────────────────────────────────────────────────────── */

  const refreshParticipants = useCallback(() => {
    const r = roomRef.current;
    if (!r) { setParticipants([]); return; }
    const all: Participant[] = [
      r.localParticipant,
      ...Array.from(r.remoteParticipants.values()),
    ];
    setParticipants(all);
  }, []);

  const wireEvents = useCallback((r: Room) => {
    r.on(RoomEvent.ConnectionStateChanged, (s) => setConnectionState(s));

    r.on(RoomEvent.ParticipantConnected, refreshParticipants);
    r.on(RoomEvent.ParticipantDisconnected, refreshParticipants);
    r.on(RoomEvent.TrackSubscribed, refreshParticipants);
    r.on(RoomEvent.TrackUnsubscribed, refreshParticipants);
    r.on(RoomEvent.TrackPublished, refreshParticipants);
    r.on(RoomEvent.TrackUnpublished, refreshParticipants);
    r.on(RoomEvent.TrackMuted, refreshParticipants);
    r.on(RoomEvent.TrackUnmuted, refreshParticipants);
    r.on(RoomEvent.LocalTrackPublished, refreshParticipants);
    r.on(RoomEvent.LocalTrackUnpublished, refreshParticipants);

    r.on(RoomEvent.ActiveSpeakersChanged, (speakers) => {
      setActiveSpeakers(new Set(speakers.map((s) => s.identity)));
    });

    r.on(RoomEvent.Disconnected, () => {
      setConnectionState(ConnectionState.Disconnected);
      setView('hidden');
      setMeet(null);
      setJoinInfo(null);
      setParticipants([]);
      setActiveSpeakers(new Set());
      setIsMicOn(false);
      setIsCamOn(false);
      setIsScreenSharing(false);
      setChat([]);
      setUnreadChat(0);
      setStartedAt(null);
      roomRef.current = null;
    });

    // Chat via DataChannel
    r.on(RoomEvent.DataReceived, (payload, participant) => {
      try {
        const txt = new TextDecoder().decode(payload);
        const msg = JSON.parse(txt);
        if (msg.type !== 'chat') return;
        const id = participant?.identity ?? 'unknown';
        const name = participant?.name || participant?.identity || 'Invité';
        const me = id === r.localParticipant.identity;
        setChat((prev) => [
          ...prev,
          {
            id: `${id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            from: id,
            fromName: name,
            text: String(msg.text || ''),
            ts: Date.now(),
            mine: me,
          },
        ]);
        if (!me) setUnreadChat((n) => n + 1);
      } catch { /* noop */ }
    });
  }, [refreshParticipants]);

  /* ── join ────────────────────────────────────────────────────────── */

  // CallProvider.tsx — remplacer l'appel dans joinMeet

  const joinMeet = useCallback(async (meetId: string) => {
    const ent = getEntreprise() || entreprise;
    if (!ent?.id) {
      toast.error('Non authentifié');
      return;
    }
    if (!entreprise) {
      toast.error('Non authentifié');
      return;
    }
    if (roomRef.current && connectionState !== ConnectionState.Disconnected) {
      toast.error('Vous êtes déjà dans un appel');
      setView('expanded');
      return;
    }

    const t = toast.loading('Connexion à la réunion…');
    try {
      // 1) demander join token au backend
      const info = await videoJoinMeet(meetId, {
        user_id: ent.id,  // ← garanti non-vide
        user_name: ent.nom || ent.email || 'Admin',
      });

      // 2) connecter Room LiveKit
      const opts: RoomOptions = {
        adaptiveStream: true,
        dynacast: true,
        publishDefaults: {
          videoSimulcastLayers: [],
          dtx: true,
        },
      };
      const r = new Room(opts);
      wireEvents(r);
      roomRef.current = r;

      const wsUrl = info.server_url || info.url || LIVEKIT_WS_URL;
      await r.connect(wsUrl, info.token, { autoSubscribe: true });
      // 3) tracks par défaut: micro ON, cam OFF
      try {
        await r.localParticipant.setMicrophoneEnabled(true);
        setIsMicOn(true);
      } catch {
        setIsMicOn(false);
      }

      setJoinInfo(info);
      setMeet(info.meet);
      setStartedAt(Date.now());
      setView('expanded');
      refreshParticipants();

      toast.success('Connecté', { id: t });
    } catch (e: any) {
      toast.error(e?.message || 'Impossible de rejoindre', { id: t });
      try { await roomRef.current?.disconnect(); } catch {}
      roomRef.current = null;
    }
  }, [entreprise, connectionState, wireEvents, refreshParticipants]);
    
  /* ── leave / end ─────────────────────────────────────────────────── */

  const leaveMeet = useCallback(async (endForAll = false) => {
    const r = roomRef.current;
    const currentMeet = meet;
    try {
      if (r) await r.disconnect();
    } catch {}
    roomRef.current = null;

    if (endForAll && currentMeet && isModerator) {
      try { await videoEndMeet(currentMeet.id); } catch {}
    }
  }, [meet, isModerator]);

  /* ── toggles ─────────────────────────────────────────────────────── */

  const toggleMic = useCallback(async () => {
    const r = roomRef.current;
    if (!r) return;
    const next = !isMicOn;
    try {
      await r.localParticipant.setMicrophoneEnabled(next);
      setIsMicOn(next);
    } catch (e: any) {
      toast.error(e?.message || 'Micro indisponible');
    }
  }, [isMicOn]);

  const toggleCam = useCallback(async () => {
    const r = roomRef.current;
    if (!r) return;
    const next = !isCamOn;
    try {
      await r.localParticipant.setCameraEnabled(next);
      setIsCamOn(next);
    } catch (e: any) {
      toast.error(e?.message || 'Caméra indisponible');
    }
  }, [isCamOn]);

  const toggleScreen = useCallback(async () => {
    const r = roomRef.current;
    if (!r) return;
    const next = !isScreenSharing;
    try {
      await r.localParticipant.setScreenShareEnabled(next);
      setIsScreenSharing(next);
    } catch (e: any) {
      toast.error(e?.message || 'Partage d\'écran refusé');
    }
  }, [isScreenSharing]);

  /* ── chat ────────────────────────────────────────────────────────── */

  const sendChat = useCallback(async (text: string) => {
    const r = roomRef.current;
    if (!r || !text.trim()) return;
    const payload = new TextEncoder().encode(JSON.stringify({ type: 'chat', text }));
    try {
      await r.localParticipant.publishData(payload, { reliable: true });
      setChat((prev) => [
        ...prev,
        {
          id: `me-${Date.now()}`,
          from: r.localParticipant.identity,
          fromName: r.localParticipant.name || 'Moi',
          text,
          ts: Date.now(),
          mine: true,
        },
      ]);
    } catch (e: any) {
      toast.error(e?.message || 'Envoi impossible');
    }
  }, []);

  const markChatRead = useCallback(() => setUnreadChat(0), []);

  /* ── cleanup au démontage de l'app ───────────────────────────────── */
  useEffect(() => {
    return () => {
      try { roomRef.current?.disconnect(); } catch {}
      roomRef.current = null;
    };
  }, []);

  /* ── value ────────────────────────────────────────────────────────── */
  const value: CallContextValue = {
    room: roomRef.current,
    meet,
    joinInfo,
    view,
    connectionState,
    isModerator,
    participants,
    activeSpeakers,
    isMicOn,
    isCamOn,
    isScreenSharing,
    chat,
    unreadChat,
    startedAt,
    joinMeet,
    leaveMeet,
    toggleMic,
    toggleCam,
    toggleScreen,
    sendChat,
    setView,
    markChatRead,
  };

  return <CallContext.Provider value={value}>{children}</CallContext.Provider>;
}

