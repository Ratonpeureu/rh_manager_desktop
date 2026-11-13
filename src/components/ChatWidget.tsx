import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import toast from 'react-hot-toast';
import {
  MessageSquare, X, Minus, Send, Sparkles, Bot, User as UserIcon, CornerDownLeft,
  Maximize2, Minimize2, Trash2, Paperclip, FileText, Image as ImageIcon,
  File as FileIcon, Music, Video, FileArchive, XCircle, Download, Square, RotateCcw, Copy,
} from 'lucide-react';
import { chatWithFiles } from '@/lib/api_routes/chat_ia';
import { ConfigIA } from './ConfigIA';

import { AraSprite } from '@/components/mascot/components/mascot/AraSprite';
import { AraCritter } from '@/components/mascot/components/mascot/AraCritter';
import { MascotStyles } from '@/components/mascot/components/mascot/MascotStyles';
import { useElementWidth } from '@/components/mascot/hooks/useElementWidth';
import { useAppActive } from '@/components/mascot/hooks/useAppActive';
import type { Mood, Perch } from '@/components/mascot/types/mascot';

import { useAuth } from '@/lib/auth';
import { useCall } from '@/lib/video/CallProvider';
import { usePrefs, getPrefs } from '@/desktop/prefs';
import { useCommands } from '@/desktop/commands';
import { formatCombo } from '@/desktop/shortcuts';
import { copyText, notifyNative, saveBlobNative, isTauri } from '@/desktop/platform';
import { useContextMenu } from '@/desktop/ui';
import {
  assistantPrefs, assistantUI, MASCOT_MODES,
  openAssistant, closeAssistant, minimizeAssistant, toggleAssistantDock,
} from '@/desktop/assistantStore';
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

/* ═══════════════════════════════════════════════════════════════════
   Types & constantes
   ═══════════════════════════════════════════════════════════════════ */
type Role = 'user' | 'assistant';
type AttachmentKind = 'image' | 'pdf' | 'audio' | 'video' | 'archive' | 'doc' | 'other';

type Attachment = {
  id: string;
  name: string;
  size: number;
  type: string;
  kind: AttachmentKind;
  file?: File;  // mémoire uniquement — jamais persisté
  url?: string; // object URL (images) — révoqué dès qu'on n'en a plus besoin
};

type GeneratedDocument = { filename: string; mime: string; file_b64: string };

type Message = {
  id: string;
  role: Role;
  content: string;
  attachments?: Attachment[];
  document?: GeneratedDocument;
  error?: boolean;
  createdAt: number;
};

const STORAGE_PREFIX = 'mp-chat-widget-history';
const MAX_FILE_SIZE = 8 * 1024 * 1024;
const MAX_FILES = 6;
const MAX_MESSAGES = 80;          // messages gardés en mémoire / persistés
const KEEP_FILES_FOR = 12;        // seuls les N derniers messages gardent leurs File/URL en mémoire
const HISTORY_SENT = 20;          // historique envoyé au backend
const MAX_PERSISTED_DOC_B64 = 400_000;
const PAGE_CONTEXT_MAX = 12_000;
const MIN_W = 360;
const MIN_H = 400;

const SUGGESTIONS: { label: string; text: string; send?: boolean; withPage?: boolean }[] = [
  { label: tt("Résume cette page"), text: tt("Résume le contenu de cette page en points clés."), send: true, withPage: true },
  { label: tt("Aide-moi à rédiger"), text: tt("Aide-moi à rédiger ") },
  { label: tt("Explique-moi…"), text: tt("Explique-moi ") },
  { label: tt("Idées créatives"), text: tt("Donne-moi des idées créatives pour ") },
];

/* ═══════════════════════════════════════════════════════════════════
   Helpers
   ═══════════════════════════════════════════════════════════════════ */
const uid = () => Math.random().toString(36).slice(2, 10);

const formatTime = (ts: number) =>
  new Date(ts).toLocaleTimeString(appLocale(), { hour: '2-digit', minute: '2-digit' });

function formatBytes(b: number) {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
}

function isNightNow() {
  const h = new Date().getHours();
  return h >= 23 || h < 6;
}

const plainPreview = (s: string) =>
  s.replace(/[*_`#>|[\]]/g, '').replace(/\s+/g, ' ').trim().slice(0, 140);

function kindFromMime(type: string, name: string): AttachmentKind {
  if (type.startsWith('image/')) return 'image';
  if (type === 'application/pdf' || name.toLowerCase().endsWith('.pdf')) return 'pdf';
  if (type.startsWith('audio/')) return 'audio';
  if (type.startsWith('video/')) return 'video';
  if (/zip|rar|tar|7z|gzip/.test(type) || /\.(zip|rar|7z|tar|gz)$/i.test(name)) return 'archive';
  if (
    /word|officedocument|msword|spreadsheetml|presentationml/.test(type) ||
    /\.(doc|docx|xls|xlsx|ppt|pptx|txt|md|csv)$/i.test(name)
  ) return 'doc';
  return 'other';
}

function iconForKind(kind: AttachmentKind) {
  switch (kind) {
    case 'image': return ImageIcon;
    case 'pdf': return FileText;
    case 'audio': return Music;
    case 'video': return Video;
    case 'archive': return FileArchive;
    case 'doc': return FileText;
    default: return FileIcon;
  }
}

const revokeAttachment = (a: Attachment) => { if (a.url) URL.revokeObjectURL(a.url); };
const releaseAttachments = (list: Message[]) =>
  list.forEach((m) => m.attachments?.forEach(revokeAttachment));

/** Borne la mémoire : max N messages, et File/URL conservés seulement sur les plus récents */
function compact(list: Message[]): Message[] {
  let out = list;
  if (out.length > MAX_MESSAGES) {
    releaseAttachments(out.slice(0, out.length - MAX_MESSAGES));
    out = out.slice(-MAX_MESSAGES);
  }
  const keepFrom = out.length - KEEP_FILES_FOR;
  return out.map((m, i) => {
    if (i >= keepFrom || !m.attachments?.some((a) => a.file || a.url)) return m;
    m.attachments.forEach(revokeAttachment);
    return { ...m, attachments: m.attachments.map(({ file, url, ...a }) => a) };
  });
}

/** Forme persistée : jamais de File/URL, documents volumineux tronqués */
function toPersisted(m: Message) {
  const { attachments, document: doc, ...rest } = m;
  return {
    ...rest,
    attachments: attachments?.map(({ file, url, ...a }) => a),
    document: doc
      ? doc.file_b64.length <= MAX_PERSISTED_DOC_B64 ? doc : { ...doc, file_b64: '' }
      : undefined,
  };
}

function loadHistory(key: string): Message[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.slice(-MAX_MESSAGES) : [];
  } catch { return []; }
}

function saveHistory(key: string, list: Message[]) {
  let slice = list.slice(-MAX_MESSAGES).map(toPersisted);
  for (let i = 0; i < 3 && slice.length; i++) {
    try { localStorage.setItem(key, JSON.stringify(slice)); return; }
    catch { slice = slice.slice(Math.ceil(slice.length / 2)); } // quota : on réduit
  }
}

/** Texte visible de l'onglet actif (contexte joint à la demande de l'utilisateur) */
function getPageContext(): { label: string; text: string } | null {
  const pane = window.document.querySelector<HTMLElement>('[data-tab-pane][data-active="true"]');
  if (!pane) return null;
  const raw = (pane.innerText || '').replace(/\n{3,}/g, '\n\n').trim();
  if (!raw) return null;
  const label = window.document.title.replace(/\s+—\s+RH Manager$/, '') || 'Page';
  return {
    label,
    text: raw.length > PAGE_CONTEXT_MAX ? raw.slice(0, PAGE_CONTEXT_MAX) + '\n[… tronqué]' : raw,
  };
}

/** Enregistrement natif (boîte « Enregistrer sous ») — compatible avec installNativeLinks */
async function downloadGeneratedDocument(doc: GeneratedDocument) {
  if (!doc.file_b64) {
    toast.error(tt("Document plus disponible — redemandez-le à Rubi."));
    return;
  }
  try {
    const bin = atob(doc.file_b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const blob = new Blob([bytes], { type: doc.mime });
    if (isTauri) {
      const p = await saveBlobNative(blob, doc.filename);
      if (p) toast.success(tt("Document enregistré"));
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = window.document.createElement('a');
    a.href = url;
    a.download = doc.filename;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (e: any) {
    toast.error(e?.message || tt("Enregistrement impossible"));
  }
}

/** Marge du bas : on ne recouvre jamais la barre de statut */
function useBottomInset() {
  const p = usePrefs();
  return p.zen || !p.statusbar ? '0px' : 'var(--statusbar, 24px)';
}
const topInset = (zen: boolean) => (zen ? '0px' : 'var(--titlebar, 38px)');

/* ═══════════════════════════════════════════════════════════════════
   Mascotte — bouton flottant
   ═══════════════════════════════════════════════════════════════════ */
const L_STAGE_W = 330;
const L_BUBBLE = 56;
const L_SIZE = 68;
const L_BUBBLE_LEFT = L_STAGE_W - L_BUBBLE;
const L_PERCH: Perch = { x: L_BUBBLE_LEFT + L_BUBBLE / 2 - L_SIZE / 2, y: L_BUBBLE - 2 };
const L_MAX_X = L_BUBBLE_LEFT - L_SIZE - 4;
const L_MAX_Y = 170;
const P_SIZE = 56;

const LAUNCHER_LINES = ['Salut ! 👋', "Besoin d'un coup de main ?", 'Psst… par ici !', 'Je suis Rubi !', 'Une question ?', 'Rrraa !'];
const PANEL_LINES = ['Je suis là !', 'On y va ?', 'Pose-moi une question !', 'Rrraa !'];

function Launcher({ hasUnread, shortcut }: { hasUnread: boolean; shortcut?: string }) {
  const [hovered, setHovered] = useState(false);
  const { mascot } = assistantPrefs.use();
  const active = useAppActive();
  const inset = useBottomInset();
  const { meet, view } = useCall();
  const lift = meet && view === 'minimized' ? 116 : 0; // évite la mini-carte d'appel
  const force = hasUnread ? 'alert' : hovered ? 'greet' : null;

  const menu = useContextMenu(() => [
    { label: tt("Ouvrir l'assistant"), icon: MessageSquare, shortcut, onClick: openAssistant },
    { type: 'separator' },
    {
      label: tt("Mascotte"), icon: Sparkles,
      submenu: MASCOT_MODES.map((m) => ({
        label: `${m.l} — ${m.hint}`,
        checked: mascot === m.v,
        onClick: () => assistantPrefs.set({ mascot: m.v }),
      })),
    },
  ]);

  return (
    <div
      className="dk-chrome fixed z-[70] pointer-events-none"
      style={{
        right: 16,
        bottom: `calc(${inset} + 16px + ${lift}px)`,
        width: L_STAGE_W,
        height: L_BUBBLE,
        transition: 'bottom 220ms cubic-bezier(0.23,1,0.32,1)',
      }}>
      {mascot !== 'masque' && (
        <AraCritter
          stageW={L_STAGE_W}
          size={L_SIZE}
          minX={4}
          maxX={L_MAX_X}
          maxY={L_MAX_Y}
          perch={L_PERCH}
          force={force}
          night={isNightNow()}
          lines={LAUNCHER_LINES}
          active={active}
          calm={mascot === 'perche'} />
      )}

      <button
        onClick={openAssistant}
        onContextMenu={menu}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        className="group absolute bottom-0 end-0 z-[2] pointer-events-auto h-14 w-14 rounded-full flex items-center justify-center text-ink-900 border border-accent-600 transition-all duration-200 hover:scale-105 active:scale-95"
        style={{
          background: 'linear-gradient(180deg, #FFE26B 0%, #F5C518 100%)',
          boxShadow: '0 1px 0 0 rgb(184 136 0 / 0.6), inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 12px 28px -6px rgba(245,197,24,0.6)',
        }}
        aria-label={tt("Ouvrir l'assistant IA")}>
        <MessageSquare className="h-6 w-6" strokeWidth={2.4} />
        {hasUnread && (
          <span className="absolute -top-1 -end-1 h-3.5 w-3.5 rounded-full bg-ink-900 border-2 border-accent-300 animate-pulse" />
        )}
        <span
          className="pointer-events-none absolute end-full me-3 px-2.5 py-1 rounded-md text-[11px] font-semibold text-white bg-ink-900 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-raise">{tt("Assistant IA")}{shortcut && (
            <kbd className="ms-1.5 px-1 py-0.5 rounded bg-ink-700 text-[9px] font-mono">{formatCombo(shortcut)}</kbd>
          )}
        </span>
      </button>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   Pastille réduite
   ═══════════════════════════════════════════════════════════════════ */
const PILL_IDLE_POSES: Mood[] = ['idle', 'look', 'talk', 'idle', 'ruffle'];

function PillBuddy({ unread }: { unread: number }) {
  const [pose, setPose] = useState<Mood>('idle');
  const active = useAppActive();
  useEffect(() => {
    if (unread > 0) { setPose('alert'); return; }
    setPose('idle');
    if (!active) return;
    const id = setInterval(() => {
      setPose(PILL_IDLE_POSES[Math.floor(Math.random() * PILL_IDLE_POSES.length)]);
    }, 3600);
    return () => clearInterval(id);
  }, [unread, active]);
  return (
    <span className="pointer-events-none absolute end-5 bottom-full -mb-[6px]">
      <AraSprite pose={pose} size={56} shadow={false} />
    </span>
  );
}

function MinimizedPill({ unread }: { unread: number }) {
  const { mascot } = assistantPrefs.use();
  const inset = useBottomInset();
  return (
    <button
      onClick={openAssistant}
      className="dk-chrome fixed z-[70] h-12 ps-2 pe-4 rounded-full inline-flex items-center gap-2.5 bg-white border border-ink-200 text-ink-900 transition-all duration-200 hover:border-accent-400 hover:shadow-raise-lg animate-slide-up"
      style={{
        right: 16,
        bottom: `calc(${inset} + 16px)`,
        boxShadow: '0 1px 0 0 rgb(15 14 10 / 0.06), 0 12px 28px -8px rgba(15,14,10,0.25), inset 0 1px 0 0 rgba(255,255,255,0.7)',
      }}
      aria-label={tt("Reprendre la conversation")}>
      {mascot !== 'masque' && <PillBuddy unread={unread} />}
      <span
        className="h-9 w-9 rounded-full flex items-center justify-center text-ink-900 border border-accent-600"
        style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }}>
        <Sparkles className="h-4 w-4" strokeWidth={2.4} />
      </span>
      <span className="text-sm font-semibold">{tt("Assistant IA")}</span>
      {unread > 0 && (
        <span
          className="min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center text-ink-900 border-2 border-white"
          style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }}>
          {unread > 9 ? '9+' : unread}
        </span>
      )}
    </button>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   Pièces jointes
   ═══════════════════════════════════════════════════════════════════ */
function AttachmentChip({ att, onRemove }: { att: Attachment; onRemove: () => void }) {
  const Icon = iconForKind(att.kind);
  return (
    <div
      className="relative flex items-center gap-2 ps-1 pe-2 py-1 bg-white border border-ink-200 rounded-md shadow-flat max-w-[200px]"
      title={att.name}>
      {att.url ? (
        <img src={att.url} alt="" className="h-7 w-7 rounded object-cover border border-ink-200 shrink-0" />
      ) : (
        <span
          className="h-7 w-7 rounded flex items-center justify-center shrink-0 text-ink-900 border border-accent-600"
          style={{ background: 'linear-gradient(135deg, #FFF8D6 0%, #FFE26B 100%)' }}>
          <Icon className="h-3.5 w-3.5" strokeWidth={2.2} />
        </span>
      )}
      <div className="min-w-0 flex-1 leading-tight">
        <div className="text-[11px] font-semibold text-ink-900 truncate">{att.name}</div>
        <div className="text-[10px] font-mono text-ink-500 tabular-nums">{formatBytes(att.size)}</div>
      </div>
      <button onClick={onRemove} className="shrink-0 text-ink-400 hover:text-danger transition-colors" aria-label={tt("Retirer le fichier")}>
        <XCircle className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function AttachmentInMessage({ att }: { att: Attachment }) {
  const Icon = iconForKind(att.kind);
  const save = async () => {
    if (!att.file) return;
    try {
      const p = await saveBlobNative(att.file, att.name);
      if (p) toast.success(tt("Fichier enregistré"));
    } catch (e: any) {
      toast.error(e?.message || tt("Enregistrement impossible"));
    }
  };

  if (att.kind === 'image' && att.url) {
    return (
      <button
        type="button"
        onClick={save}
        className="block max-w-[260px] text-start rounded-lg overflow-hidden border border-ink-200 bg-white shadow-flat hover:shadow-raise transition-shadow">
        <img src={att.url} alt={att.name} className="block w-full h-auto max-h-[220px] object-cover" />
        <div className="px-2.5 py-1.5 flex items-center gap-2 border-t border-ink-200 bg-white">
          <ImageIcon className="h-3 w-3 text-ink-500 shrink-0" />
          <span className="text-[11px] font-semibold text-ink-800 truncate flex-1">{att.name}</span>
          <span className="text-[10px] font-mono text-ink-500 tabular-nums shrink-0">{formatBytes(att.size)}</span>
        </div>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={save}
      disabled={!att.file}
      title={att.file ? tt("Enregistrer sous…") : tt("Fichier non conservé après redémarrage")}
      className="group flex items-center gap-2.5 px-2.5 py-2 rounded-lg border bg-white border-ink-200 hover:border-accent-400 transition-colors max-w-[260px] text-start disabled:opacity-70 disabled:hover:border-ink-200">
      <span
        className="h-9 w-9 rounded-md flex items-center justify-center text-ink-900 border border-accent-600 shrink-0"
        style={{ background: 'linear-gradient(135deg, #FFF8D6 0%, #FFE26B 100%)' }}>
        <Icon className="h-4 w-4" strokeWidth={2.2} />
      </span>
      <div className="min-w-0 flex-1 leading-tight">
        <div className="text-[12px] font-semibold text-ink-900 truncate">{att.name}</div>
        <div className="text-[10px] font-mono text-ink-500 uppercase tracking-wider">
          {att.kind} · {formatBytes(att.size)}
        </div>
      </div>
      {att.file && <Download className="h-3.5 w-3.5 text-ink-400 group-hover:text-accent-700 shrink-0 transition-colors" />}
    </button>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   Rendu texte enrichi (sans lookbehind → compatible WebKit ancien)
   ═══════════════════════════════════════════════════════════════════ */
const INLINE_RE =
  /(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\)|https?:\/\/[^\s)|]+)/g;

const SAFE_HREF = /^(https?:|mailto:)/i; // jamais de javascript: / data: issus d'une réponse IA

function renderInline(raw: string, k: string): React.ReactNode[] {
  const text = String(raw ?? '').replace(/<br\s*\/?>/gi, '\n');
  const out: React.ReactNode[] = [];
  let last = 0;
  let n = 0;
  let m: RegExpExecArray | null;
  INLINE_RE.lastIndex = 0;
  while ((m = INLINE_RE.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const t = m[0];
    const key = `${k}-i${n++}`;
    if (t.startsWith('***')) {
      out.push(<strong key={key} className="font-bold italic">{t.slice(3, -3)}</strong>);
    } else if (t.startsWith('**') || t.startsWith('__')) {
      out.push(<strong key={key} className="font-bold">{t.slice(2, -2)}</strong>);
    } else if (t.startsWith('`')) {
      out.push(
        <code key={key} className="px-1 py-[1px] rounded bg-ink-100 border border-ink-200 font-mono text-[0.85em] text-ink-900">
          {t.slice(1, -1)}
        </code>
      );
    } else if (t.startsWith('[')) {
      const mm = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(t);
      if (mm && SAFE_HREF.test(mm[2])) {
        out.push(
          <a key={key} href={mm[2]} target="_blank" rel="noreferrer"
            className="font-semibold text-accent-700 underline decoration-accent-400 hover:decoration-accent-700 break-all">
            {mm[1]}
          </a>
        );
      } else {
        out.push(t);
      }
    } else if (t.startsWith('http')) {
      out.push(
        <a key={key} href={t} target="_blank" rel="noreferrer"
          className="font-medium text-accent-700 underline decoration-accent-400 hover:decoration-accent-700 break-all">
          {t}
        </a>
      );
    } else {
      out.push(<em key={key} className="italic">{t.slice(1, -1)}</em>);
    }
    last = m.index + t.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const splitRow = (line: string): string[] =>
  line.trim().replace(/^\s*\|/, '').replace(/\|\s*$/, '').split('|').map((c) => c.trim());

function isTableSep(line?: string): boolean {
  if (!line) return false;
  return /^\s*\|?[\s:|-]*-{2,}[\s:|-]*\|?\s*$/.test(line) && line.includes('-');
}

const RichText = memo(function RichText({ text }: { text: string }) {
  const lines = String(text ?? '').replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let key = 0;

  const flushParagraph = (buf: string[]) => {
    if (!buf.length) return;
    blocks.push(
      <p key={`p${key++}`} className="whitespace-pre-line">
        {renderInline(buf.join('\n'), `p${key}`)}
      </p>
    );
  };

  while (i < lines.length) {
    const line = lines[i];

    if (/^\s*```/.test(line)) {
      const buf: string[] = [];
      i++;
      while (i < lines.length && !/^\s*```/.test(lines[i])) buf.push(lines[i++]);
      i++;
      blocks.push(
        <pre key={`c${key++}`} className="my-1 p-2.5 rounded-lg overflow-x-auto text-[12px] leading-relaxed"
          style={{ background: '#1A1810', border: '1px solid #36342A' }}>
          <code className="font-mono" style={{ color: '#FFE26B' }}>{buf.join('\n')}</code>
        </pre>
      );
      continue;
    }

    if (line.includes('|') && isTableSep(lines[i + 1])) {
      const head = splitRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim() !== '') rows.push(splitRow(lines[i++]));
      blocks.push(
        <div key={`t${key++}`} className="my-1 -mx-1 overflow-x-auto rounded-lg border border-ink-200 bg-white">
          <table className="w-full border-collapse text-[12px]">
            <thead>
              <tr style={{ background: 'linear-gradient(180deg, #FFF8D6 0%, #FFEFA8 100%)' }}>
                {head.map((h, hi) => (
                  <th key={hi}
                    className="px-2.5 py-1.5 text-start align-top font-semibold text-ink-900 border-b border-accent-600 whitespace-pre-line"
                    style={{ borderRight: hi < head.length - 1 ? '1px solid #E6E3D8' : undefined }}>
                    {renderInline(h, `th${hi}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, ri) => (
                <tr key={ri} className={ri % 2 ? 'bg-ink-50/60' : 'bg-white'}>
                  {head.map((_, ci) => (
                    <td key={ci}
                      className="px-2.5 py-1.5 align-top text-ink-800 border-b border-ink-200 whitespace-pre-line"
                      style={{ borderRight: ci < head.length - 1 ? '1px solid #EFEDE4' : undefined }}>
                      {renderInline(r[ci] ?? '', `td${ri}-${ci}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    const h = /^(#{1,6})\s+(.*)$/.exec(line);
    if (h) {
      const lvl = h[1].length;
      const size = lvl <= 2 ? 'text-[15px]' : lvl === 3 ? 'text-[14px]' : 'text-[13px]';
      blocks.push(<div key={`h${key++}`} className={`${size} font-bold text-ink-900 mt-1`}>{renderInline(h[2], `h${key}`)}</div>);
      i++;
      continue;
    }

    if (/^\s*([-*_])\s*\1\s*\1[\s\-*_]*$/.test(line)) {
      blocks.push(<hr key={`hr${key++}`} className="my-1.5 border-t border-ink-200" />);
      i++;
      continue;
    }

    if (/^\s*>\s?/.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^\s*>\s?/, ''));
      blocks.push(
        <blockquote key={`q${key++}`} className="ps-2.5 border-s-[3px] border-accent-500 text-ink-700 italic whitespace-pre-line">
          {renderInline(buf.join('\n'), `q${key}`)}
        </blockquote>
      );
      continue;
    }

    if (/^\s*[-*+•]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+•]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*[-*+•]\s+/, ''));
      blocks.push(
        <ul key={`u${key++}`} className="space-y-0.5 ps-1">
          {items.map((it, ii) => (
            <li key={ii} className="flex gap-2">
              <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-accent-600" aria-hidden />
              <span className="min-w-0 whitespace-pre-line">{renderInline(it, `u${key}-${ii}`)}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*\d+[.)]\s+/, ''));
      blocks.push(
        <ol key={`o${key++}`} className="space-y-0.5 ps-1">
          {items.map((it, ii) => (
            <li key={ii} className="flex gap-2">
              <span className="mt-[1px] shrink-0 font-mono text-[11px] font-bold text-accent-700 tabular-nums">{ii + 1}.</span>
              <span className="min-w-0 whitespace-pre-line">{renderInline(it, `o${key}-${ii}`)}</span>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    if (line.trim() === '') { i++; continue; }

    const buf: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^\s*```/.test(lines[i]) &&
      !/^(#{1,6})\s+/.test(lines[i]) &&
      !/^\s*>\s?/.test(lines[i]) &&
      !/^\s*[-*+•]\s+/.test(lines[i]) &&
      !/^\s*\d+[.)]\s+/.test(lines[i]) &&
      !(lines[i].includes('|') && isTableSep(lines[i + 1]))
    ) buf.push(lines[i++]);
    flushParagraph(buf);
  }

  return <div className="flex flex-col gap-1.5 min-w-0">{blocks}</div>;
});

/* ═══════════════════════════════════════════════════════════════════
   Bulle de message
   ═══════════════════════════════════════════════════════════════════ */
const MessageBubble = memo(function MessageBubble({
  msg, onRetry,
}: { msg: Message; onRetry?: () => void }) {
  const isUser = msg.role === 'user';

  const menu = useContextMenu(() => {
    const sel = window.getSelection()?.toString().trim();
    const items: any[] = [];
    if (sel) items.push({ label: tt("Copier la sélection"), icon: Copy, onClick: () => { void copyText(sel); } });
    items.push({ label: tt("Copier le message"), icon: Copy, onClick: () => { void copyText(msg.content); toast.success(tt("Message copié")); } });
    if (msg.document?.file_b64) {
      items.push({ label: tt("Enregistrer {{filename}}", { filename: msg.document.filename }), icon: Download, onClick: () => { void downloadGeneratedDocument(msg.document!); } });
    }
    return items;
  });

  return (
    <div onContextMenu={menu} className={`flex gap-2.5 min-w-0 animate-slide-up ${isUser ? 'flex-row-reverse' : ''}`}>
      <div
        className="shrink-0 h-7 w-7 rounded-md flex items-center justify-center shadow-flat border text-ink-900"
        style={{
          background: isUser
            ? 'linear-gradient(135deg, #36342A 0%, #0F0E0A 100%)'
            : 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
          borderColor: isUser ? '#0F0E0A' : '#D9A60D',
          color: isUser ? '#FFFBE0' : undefined,
        }}>
        {isUser ? <UserIcon className="h-3.5 w-3.5" strokeWidth={2.4} /> : <Bot className="h-3.5 w-3.5" strokeWidth={2.4} />}
      </div>

      <div className={`flex flex-col min-w-0 ${isUser ? 'items-end max-w-[86%]' : 'items-start max-w-[96%] flex-1'}`}>
        {msg.attachments && msg.attachments.length > 0 && (
          <div className={`flex flex-col gap-1.5 mb-1.5 ${isUser ? 'items-end' : 'items-start'}`}>
            {msg.attachments.map((a) => <AttachmentInMessage key={a.id} att={a} />)}
          </div>
        )}

        {msg.content && (
          <div
            className={`relative w-full px-3.5 py-2.5 text-[13.5px] leading-relaxed shadow-flat text-ink-900 ${
              isUser ? 'rounded-2xl rounded-se-md pe-4' : 'bg-white border border-ink-200 rounded-2xl rounded-ss-md ps-4'
            }`}
            style={{
              wordBreak: 'break-word',
              overflowWrap: 'anywhere',
              maxWidth: '100%',
              ...(isUser
                ? {
                    background: 'linear-gradient(180deg, #FFF8D6 0%, #FFEFA8 100%)',
                    border: '1px solid #F5C518',
                    boxShadow: '0 1px 0 0 rgb(184 136 0 / 0.25), inset 0 1px 0 0 rgb(255 255 255 / 0.6)',
                  }
                : {}),
            }}>
            <span
              className={`absolute top-2 bottom-2 w-[3px] rounded-e-sm ${isUser ? 'end-0 rounded-s-sm rounded-e-none' : 'start-0'}`}
              style={{
                background: isUser
                  ? 'linear-gradient(180deg, #B88800 0%, #8C6900 100%)'
                  : 'linear-gradient(180deg, #FFD43B 0%, #B88800 100%)',
              }}
              aria-hidden />
            <RichText text={msg.content} />
          </div>
        )}

        {msg.document && (
          <button
            type="button"
            onClick={() => downloadGeneratedDocument(msg.document!)}
            disabled={!msg.document.file_b64}
            className="mt-2 flex items-center gap-2 rounded-lg border border-accent-600 bg-white px-3 py-2 text-start text-xs font-semibold text-ink-900 shadow-flat transition hover:bg-accent-50 hover:shadow-raise disabled:opacity-60">
            <Download className="h-4 w-4 text-accent-700" />
            <span className="min-w-0 truncate">
              {msg.document.file_b64 ? tt("Enregistrer {{filename}}", { filename: msg.document.filename }) : tt("{{filename}} (non conservé)", { filename: msg.document.filename })}
            </span>
          </button>
        )}

        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-2 inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md border border-ink-200 bg-white text-[11px] font-semibold text-ink-700 hover:border-accent-400 hover:bg-accent-50 transition-colors">
            <RotateCcw className="h-3 w-3" />{" "}{tt("Réessayer")}</button>
        )}

        <span className="mt-1 text-[10px] font-mono text-ink-400 tabular-nums px-1">{formatTime(msg.createdAt)}</span>
      </div>
    </div>
  );
});

function TypingDots() {
  return (
    <div className="flex gap-2.5 animate-fade-in">
      <div
        className="shrink-0 h-7 w-7 rounded-md flex items-center justify-center border border-accent-600 text-ink-900"
        style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }}>
        <Bot className="h-3.5 w-3.5" strokeWidth={2.4} />
      </div>
      <div className="bg-white border border-ink-200 rounded-2xl rounded-ss-md shadow-flat px-4 py-3 flex items-center gap-1.5">
        {[0, 160, 320].map((d) => (
          <span key={d} className="h-1.5 w-1.5 rounded-full bg-ink-400 animate-bounce" style={{ animationDelay: `${d}ms` }} />
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   Panneau de chat
   ═══════════════════════════════════════════════════════════════════ */
type ChatPanelProps = {
  messages: Message[];
  typing: boolean;
  shortcut?: string;
  onSend: (text: string, attachments: Attachment[], withPage: boolean) => void;
  onStop: () => void;
  onRetry: () => void;
  onClear: () => void;
};

function clampSize(w: number, h: number, side: boolean) {
  const maxW = Math.floor(window.innerWidth * (side ? 0.6 : 0.9));
  const maxH = Math.max(MIN_H, window.innerHeight - 38 - 24 - 32);
  return { w: Math.max(MIN_W, Math.min(w, maxW)), h: Math.max(MIN_H, Math.min(h, maxH)) };
}

function ChatPanel({ messages, typing, shortcut, onSend, onStop, onRetry, onClear }: ChatPanelProps) {
  const prefs = assistantPrefs.use();
  const ui = assistantUI.use();
  const appPrefs = usePrefs();
  const active = useAppActive();

  const [input, setInput] = useState('');
  const [pending, setPending] = useState<Attachment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [live, setLive] = useState<{ w: number; h: number } | null>(null);

  const panelRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const firstScroll = useRef(true);
  const liveRef = useRef<{ w: number; h: number } | null>(null);
  const dragRef = useRef<{ x: number; y: number; w: number; h: number; dir: 'w' | 'n' | 'nw' } | null>(null);
  const pendingRef = useRef(pending);
  pendingRef.current = pending;

  const isSide = prefs.dock === 'side';
  const w = live?.w ?? prefs.width;
  const h = live?.h ?? prefs.height;
  const mascot = prefs.mascot;
  const includePage = prefs.includePage;

  const top = topInset(appPrefs.zen);
  const bottom = appPrefs.zen || !appPrefs.statusbar ? '0px' : 'var(--statusbar, 24px)';

  /* ── Mascotte du bandeau (sol au-dessus de la saisie) ── */
  const { ref: stripRef, width: stripW } = useElementWidth<HTMLDivElement>();
  const [celebrate, setCelebrate] = useState(false);
  const prevLen = useRef(messages.length);

  useEffect(() => {
    const lastMsg = messages[messages.length - 1];
    if (messages.length > prevLen.current && lastMsg?.role === 'assistant') {
      prevLen.current = messages.length;
      setCelebrate(true);
      const t = setTimeout(() => setCelebrate(false), 2600);
      return () => clearTimeout(t);
    }
    prevLen.current = messages.length;
  }, [messages]);

  const lastMsg = messages[messages.length - 1];
  const lastIsError = !!lastMsg?.error;
  const panelForce: 'think' | 'happy' | 'error' | null =
    typing ? 'think' : celebrate ? (lastIsError ? 'error' : 'happy') : null;

  /* ── Page poussée en mode ancré (variables lues par DesktopShell) ── */
  useEffect(() => {
    const root = document.documentElement;
    if (!isSide) { root.style.setProperty('--chat-side-offset', '0px'); return; }
    const apply = () => root.style.setProperty('--chat-side-offset', `${Math.min(w, Math.floor(window.innerWidth * 0.6))}px`);
    apply();
    window.addEventListener('resize', apply);
    return () => {
      window.removeEventListener('resize', apply);
      root.style.setProperty('--chat-side-offset', '0px');
    };
  }, [isSide, w]);

  /* ── Brouillon / focus ── */
  useEffect(() => { inputRef.current?.focus(); }, []);
  useEffect(() => {
    if (!ui.draft) return;
    setInput(ui.draft);
    assistantUI.set({ draft: null });
    requestAnimationFrame(() => {
      const el = inputRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    });
  }, [ui.draft]);

  /* ── Auto-scroll ── */
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: firstScroll.current ? 'auto' : 'smooth' });
    firstScroll.current = false;
  }, [messages.length, typing, pending.length]);

  /* ── Auto-resize de la zone de saisie ── */
  useEffect(() => {
    const ta = inputRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 140) + 'px';
  }, [input]);

  /* ── Nettoyage des object URLs en attente à la fermeture ── */
  useEffect(() => () => pendingRef.current.forEach(revokeAttachment), []);

  /* ── Redimensionnement (commit en fin de geste : 1 seule écriture localStorage) ── */
  const onResizeStart = (e: React.PointerEvent, dir: 'w' | 'n' | 'nw') => {
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = { x: e.clientX, y: e.clientY, w, h, dir };
    document.documentElement.style.setProperty('--chat-side-transition', 'none');
  };
  const onResizeMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    let nw = d.w;
    let nh = d.h;
    if (d.dir.includes('w')) nw = d.w + (d.x - e.clientX);
    if (d.dir.includes('n')) nh = d.h + (d.y - e.clientY);
    const size = clampSize(nw, isSide ? d.h : nh, isSide);
    liveRef.current = size;
    setLive(size);
  };
  const onResizeEnd = (e: React.PointerEvent) => {
    dragRef.current = null;
    try { (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId); } catch { /* noop */ }
    document.documentElement.style.removeProperty('--chat-side-transition');
    if (liveRef.current) assistantPrefs.set({ width: liveRef.current.w, height: liveRef.current.h });
    liveRef.current = null;
    setLive(null);
  };

  /* ── Fichiers ── */
  const addFiles = (files: FileList | File[]) => {
    setError(null);
    const arr = Array.from(files);
    const slots = Math.max(0, MAX_FILES - pending.length);
    if (slots === 0) { setError(tt("Maximum {{MAX_FILES}} fichiers.", { MAX_FILES })); return; }
    if (arr.length > slots) setError(tt("Seuls {{slots}} fichier(s) supplémentaires acceptés (max {{MAX_FILES}}).", { slots, MAX_FILES }));
    const next: Attachment[] = [];
    for (const f of arr.slice(0, slots)) {
      if (f.size > MAX_FILE_SIZE) { setError(tt("« {{name}} » dépasse {{formatBytes}}.", { name: f.name, formatBytes: formatBytes(MAX_FILE_SIZE) })); continue; }
      const kind = kindFromMime(f.type, f.name);
      next.push({
        id: uid(), name: f.name, size: f.size, type: f.type || 'application/octet-stream', kind,
        file: f, url: kind === 'image' ? URL.createObjectURL(f) : undefined,
      });
    }
    if (next.length) setPending((p) => [...p, ...next]);
  };

  const removePending = (a: Attachment) => {
    revokeAttachment(a);
    setPending((p) => p.filter((x) => x.id !== a.id));
  };

  const handleSubmit = () => {
    const t = input.trim();
    if ((!t && pending.length === 0) || typing) return;
    onSend(t, pending, includePage);
    setInput('');
    setPending([]); // les URLs passent dans le message : on ne les révoque pas ici
    setError(null);
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const onDragOver = (e: React.DragEvent) => {
    if (e.dataTransfer?.types?.includes('Files')) { e.preventDefault(); setDragOver(true); }
  };
  const onDragLeave = (e: React.DragEvent) => { if (e.currentTarget === e.target) setDragOver(false); };
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files);
  };

  const geometry: React.CSSProperties = isSide
    ? { top, bottom, right: 0, width: w, maxWidth: '60vw' }
    : {
        right: 16,
        bottom: `calc(${bottom} + 16px)`,
        width: w,
        height: h,
        maxWidth: 'calc(100vw - 32px)',
        maxHeight: `calc(100vh - ${top} - ${bottom} - 32px)`,
      };

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label={tt("Assistant IA")}
      onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); closeAssistant(); } }}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={`dk-chrome fixed z-[95] flex flex-col bg-paper border border-ink-200 overflow-hidden animate-slide-up ${
        isSide ? 'rounded-none border-y-0 border-e-0' : 'rounded-2xl'
      }`}
      style={{
        ...geometry,
        contain: 'layout paint',
        boxShadow: '0 2px 0 0 rgba(15,14,10,0.06), 0 24px 60px -12px rgba(15,14,10,0.35), inset 0 1px 0 0 rgba(255,255,255,0.7)',
      }}>

      {/* Poignées de redimensionnement */}
      <div
        onPointerDown={(e) => onResizeStart(e, 'w')} onPointerMove={onResizeMove}
        onPointerUp={onResizeEnd} onPointerCancel={onResizeEnd}
        className="absolute start-0 top-0 bottom-0 w-2 z-40 cursor-ew-resize hover:bg-accent-300/40"
        title={tt("Redimensionner la largeur")} aria-hidden />
      {!isSide && (
        <>
          <div
            onPointerDown={(e) => onResizeStart(e, 'n')} onPointerMove={onResizeMove}
            onPointerUp={onResizeEnd} onPointerCancel={onResizeEnd}
            className="absolute top-0 start-0 end-0 h-2 z-40 cursor-ns-resize hover:bg-accent-300/40"
            title={tt("Redimensionner la hauteur")} aria-hidden />
          <div
            onPointerDown={(e) => onResizeStart(e, 'nw')} onPointerMove={onResizeMove}
            onPointerUp={onResizeEnd} onPointerCancel={onResizeEnd}
            className="absolute top-0 start-0 h-4 w-4 z-40 cursor-nwse-resize"
            title={tt("Redimensionner")} aria-hidden />
        </>
      )}

      {/* Dépôt de fichiers */}
      {dragOver && (
        <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none animate-fade-in"
          style={{ background: 'rgba(255, 248, 214, 0.92)', border: '2px dashed #F5C518' }}>
          <div className="text-center flex flex-col items-center">
            {mascot !== 'masque' && <AraSprite pose="happy" size={96} track={false} />}
            <Paperclip className="h-6 w-6 text-accent-700 mx-auto mt-1 mb-1" />
            <div className="font-display text-xl text-ink-900">{tt("Déposez vos fichiers")}</div>
            <div className="text-xs text-ink-500 mt-1">{tt("Images, PDF, documents… jusqu'à {{formatBytes}}", { formatBytes: formatBytes(MAX_FILE_SIZE) })}</div>
          </div>
        </div>
      )}

      {/* En-tête */}
      <header className="relative shrink-0 px-4 h-14 flex items-center gap-3 border-b border-ink-200 bg-white">
        <div className="absolute inset-x-0 bottom-0 h-[2px]"
          style={{ background: 'linear-gradient(90deg, #FFD43B 0%, #F5C518 50%, transparent 100%)' }} aria-hidden />
        <div className="h-10 w-10 shrink-0 flex items-end justify-center">
          {mascot !== 'masque' ? (
            <AraSprite pose={typing ? 'think' : 'idle'} size={40} shadow={false} track={false} />
          ) : (
            <span className="h-9 w-9 rounded-md flex items-center justify-center border border-accent-600 text-ink-900"
              style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }}>
              <Bot className="h-4 w-4" strokeWidth={2.4} />
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-ink-500">{tt("Assistant")}</div>
          <div className="font-display text-lg text-ink-900 leading-none truncate">{tt("Rubi · Aide IA")}</div>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={onClear} title={tt("Effacer la conversation")} aria-label={tt("Effacer")}
            className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100 transition-colors">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          <ConfigIA />
          <button onClick={toggleAssistantDock}
            title={isSide ? tt("Vue flottante") : tt("Ancrer à droite (décale la page)")} aria-label={tt("Changer la disposition")}
            className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100 transition-colors">
            {isSide ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
          <button onClick={minimizeAssistant} title={tt("Réduire")} aria-label={tt("Réduire")}
            className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100 transition-colors">
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button onClick={closeAssistant} title={tt("Fermer (Échap)")} aria-label={tt("Fermer")}
            className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100 transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Messages */}
      <div ref={scrollRef}
        className="select-text flex-1 min-w-0 overflow-y-auto overflow-x-hidden px-4 py-5 space-y-4 bg-paper">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-8">
            {mascot !== 'masque' && <AraSprite pose="wave" size={96} track={false} />}
            <div className="font-display text-2xl text-ink-900 leading-tight mt-2">{tt("Bonjour 👋")}</div>
            <p className="mt-1.5 text-sm text-ink-500 max-w-[280px]">{tt("Je suis Rubi. Posez-moi une question, joignez un fichier, ou demandez-moi de résumer la page ouverte.")}</p>
            <div className="mt-5 grid grid-cols-2 gap-2 w-full max-w-[300px]">
              {SUGGESTIONS.map((s) => (
                <button key={s.label}
                  onClick={() => {
                    if (s.send) onSend(s.text, [], !!s.withPage);
                    else { setInput(s.text); inputRef.current?.focus(); }
                  }}
                  className="text-start px-3 py-2 text-[12px] font-medium text-ink-700 bg-white border border-ink-200 rounded-md shadow-flat hover:border-accent-400 hover:bg-accent-50 hover:text-ink-900 transition-all">
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((m, idx) => (
              <MessageBubble key={m.id} msg={m}
                onRetry={m.error && idx === messages.length - 1 && !typing ? onRetry : undefined} />
            ))}
            {typing && <TypingDots />}
          </>
        )}
      </div>

      {/* Bande de sol : Rubi se promène ici */}
      {mascot !== 'masque' && (
        <div ref={stripRef} className="relative z-10 shrink-0 h-8 pointer-events-none" aria-hidden>
          {stripW > 0 && (
            <AraCritter
              stageW={stripW}
              size={P_SIZE}
              minX={6}
              maxX={Math.max(12, stripW - P_SIZE - 6)}
              maxY={110}
              force={panelForce}
              night={isNightNow()}
              lines={PANEL_LINES}
              active={active}
              calm={mascot !== 'libre'} />
          )}
        </div>
      )}

      {/* Saisie */}
      <div className="shrink-0 border-t border-ink-200 bg-white px-3 pt-3 pb-3">
        {pending.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-2">
            {pending.map((a) => <AttachmentChip key={a.id} att={a} onRemove={() => removePending(a)} />)}
          </div>
        )}

        {includePage && (
          <div className="mb-2 inline-flex items-center gap-1.5 px-2 h-6 rounded-md border border-accent-300 bg-accent-50 text-[11px] font-semibold text-accent-800">
            <FileText className="h-3 w-3" />{" "}{tt("Contenu de la page active joint à chaque message")}</div>
        )}

        {error && (
          <div className="mb-2 px-2.5 py-1.5 rounded-md bg-red-50 border border-red-200 text-[11px] font-medium text-red-700 flex items-start gap-2">
            <span>{error}</span>
            <button onClick={() => setError(null)} className="ms-auto text-red-500 hover:text-red-700" aria-label={tt("Fermer l'erreur")}>
              <X className="h-3 w-3" />
            </button>
          </div>
        )}

        <div className="relative flex items-end gap-1 bg-white border border-ink-200 rounded-xl shadow-flat focus-within:border-accent-500 focus-within:shadow-focus transition-all">
          <button onClick={() => fileInputRef.current?.click()} title={tt("Joindre un fichier")} aria-label={tt("Joindre un fichier")}
            className="m-1.5 h-9 w-9 shrink-0 rounded-lg flex items-center justify-center text-ink-600 hover:text-ink-900 hover:bg-ink-100 transition-colors">
            <Paperclip className="h-4 w-4" strokeWidth={2.2} />
          </button>
          <input ref={fileInputRef} type="file" multiple className="hidden"
            accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.md,.csv,.zip,.rar,audio/*,video/*"
            onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ''; }} />

          <button
            onClick={() => assistantPrefs.set({ includePage: !includePage })}
            title={includePage ? tt("Ne plus joindre la page ouverte") : tt("Joindre le contenu de la page ouverte à mes questions")}
            aria-pressed={includePage} aria-label={tt("Joindre la page ouverte")}
            className={`my-1.5 h-9 w-9 shrink-0 rounded-lg flex items-center justify-center transition-colors ${
              includePage ? 'bg-accent-100 text-ink-900 border border-accent-400' : 'text-ink-600 hover:text-ink-900 hover:bg-ink-100'
            }`}>
            <FileText className="h-4 w-4" strokeWidth={2.2} />
          </button>

          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKey}
            rows={1}
            placeholder={tt("Écrivez un message ou déposez un fichier…")}
            className="select-text flex-1 min-w-0 resize-none bg-transparent py-2.5 pe-2 text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none max-h-[140px] min-h-[40px] leading-relaxed"
            style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }} />

          {typing ? (
            <button onClick={onStop} aria-label={tt("Arrêter")} title={tt("Arrêter la réponse")}
              className="m-1.5 h-9 w-9 shrink-0 rounded-lg flex items-center justify-center text-white bg-ink-900 border border-ink-900 hover:bg-ink-700 transition-colors">
              <Square className="h-3.5 w-3.5" fill="currentColor" />
            </button>
          ) : (
            <button onClick={handleSubmit} disabled={!input.trim() && pending.length === 0} aria-label={tt("Envoyer")}
              className="m-1.5 h-9 w-9 shrink-0 rounded-lg flex items-center justify-center text-ink-900 border border-accent-600 transition-all duration-150 hover:scale-105 active:translate-y-px disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100"
              style={{
                background: 'linear-gradient(180deg, #FFE26B 0%, #F5C518 100%)',
                boxShadow: '0 1px 0 0 rgb(184 136 0 / 0.6), inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 2px 6px -1px rgb(245 197 24 / 0.45)',
              }}>
              <Send className="h-4 w-4" strokeWidth={2.4} />
            </button>
          )}
        </div>

        <div className="mt-2 px-1 flex items-center justify-between text-[10px] font-mono text-ink-400 uppercase tracking-[0.12em] gap-2">
          <span className="inline-flex items-center gap-1 truncate">
            <CornerDownLeft className="h-3 w-3 shrink-0" />
            <span className="truncate">{tt("Entrée pour envoyer · Maj+Entrée pour saut de ligne")}</span>
          </span>
          {shortcut && <span className="shrink-0">{formatCombo(shortcut)}</span>}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   Widget racine
   ═══════════════════════════════════════════════════════════════════ */
export function ChatWidget() {
  const { entreprise } = useAuth();
  const { shortcutOf } = useCommands();
  const ui = assistantUI.use();
  const storageKey = `${STORAGE_PREFIX}:${entreprise?.id ?? 'anon'}`;
  const shortcut = shortcutOf('assistant.toggle');

  const [messages, setMessages] = useState<Message[]>(() => loadHistory(storageKey));
  const [typing, setTyping] = useState(false);

  const messagesRef = useRef(messages);
  messagesRef.current = messages;
  const reqRef = useRef(0);
  const lastSent = useRef<{ text: string; attachments: Attachment[]; withPage: boolean } | null>(null);

  /* ── Persistance débouncée + flush à la fermeture ── */
  useEffect(() => {
    const t = window.setTimeout(() => saveHistory(storageKey, messages), 600);
    return () => window.clearTimeout(t);
  }, [messages, storageKey]);

  useEffect(() => {
    const flush = () => saveHistory(storageKey, messagesRef.current);
    window.addEventListener('pagehide', flush);
    return () => { window.removeEventListener('pagehide', flush); flush(); };
  }, [storageKey]);

  useEffect(() => () => releaseAttachments(messagesRef.current), []);

  /* ── Envoi ── */
  const send = useCallback(async (text: string, attachments: Attachment[] = [], withPage = false) => {
    const clean = text.trim();
    if (!clean && attachments.length === 0) return;

    const req = ++reqRef.current;
    const history = messagesRef.current
      .filter((m) => !m.error && m.content)
      .slice(-HISTORY_SENT)
      .map((m) => ({ role: m.role, content: m.content }));

    lastSent.current = { text: clean, attachments, withPage };

    const userMsg: Message = {
      id: uid(), role: 'user', content: clean,
      attachments: attachments.length ? attachments : undefined,
      createdAt: Date.now(),
    };
    setMessages((prev) => compact([...prev, userMsg]));
    setTyping(true);

    try {
      let payload = clean;
      if (withPage) {
        const ctx = getPageContext();
        if (ctx) {
          payload = `[Contexte — page « ${ctx.label} » affichée à l'écran]\n${ctx.text}\n[Fin du contexte]\n\n${clean}`;
        } else {
          toast(tt("Aucun contenu de page à joindre"), { icon: 'ℹ️' });
        }
      }
      const files = attachments.flatMap((a) => (a.file ? [a.file] : []));
      const result = await chatWithFiles(payload, undefined, files, history);
      if (req !== reqRef.current) return; // annulé (Stop / Effacer)

      const botMsg: Message = {
        id: uid(), role: 'assistant', content: result.reply ?? '',
        document: result.document, createdAt: Date.now(),
      };
      setMessages((prev) => compact([...prev, botMsg]));

      if (assistantUI.get().state !== 'open') assistantUI.set((s) => ({ unread: s.unread + 1 }));
      if (getPrefs().nativeNotifs && (document.hidden || !document.hasFocus())) {
        void notifyNative('Rubi · Aide IA', plainPreview(botMsg.content) || 'Nouvelle réponse');
      }
    } catch {
      if (req !== reqRef.current) return;
      setMessages((prev) => compact([...prev, {
        id: uid(), role: 'assistant', error: true,
        content: "Désolé, une erreur s'est produite. Veuillez réessayer.",
        createdAt: Date.now(),
      }]));
    } finally {
      if (req === reqRef.current) setTyping(false);
    }
  }, []);

  const stop = useCallback(() => { reqRef.current++; setTyping(false); }, []);

  const retry = useCallback(() => {
    const last = lastSent.current;
    if (!last) return;
    const list = messagesRef.current;
    const n = list.length;
    const trimmed = list[n - 1]?.error && list[n - 2]?.role === 'user'
      ? list.slice(0, n - 2)
      : list.filter((m) => !m.error);
    messagesRef.current = trimmed; // synchrone : l'historique envoyé ne contient plus l'échec
    setMessages(trimmed);
    void send(last.text, last.attachments, last.withPage);
  }, [send]);

  const clearAll = useCallback(() => {
    reqRef.current++;
    setTyping(false);
    releaseAttachments(messagesRef.current);
    messagesRef.current = [];
    setMessages([]);
    try { localStorage.removeItem(storageKey); } catch { /* noop */ }
  }, [storageKey]);

  /* ── Demandes venant du reste de l'app (palette, menu, sélection) ── */
  useEffect(() => {
    const p = ui.pending;
    if (!p || typing) return;
    assistantUI.set({ pending: null });
    void send(p.text, [], p.withPage);
  }, [ui.pending, typing, send]);

  useEffect(() => {
    if (ui.clearTick > 0) clearAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ui.clearTick]);

  return createPortal(
    <>
      <MascotStyles />
      {ui.state === 'closed' && <Launcher hasUnread={ui.unread > 0} shortcut={shortcut} />}
      {ui.state === 'minimized' && <MinimizedPill unread={ui.unread} />}
      {ui.state === 'open' && (
        <ChatPanel
          messages={messages}
          typing={typing}
          shortcut={shortcut}
          onSend={send}
          onStop={stop}
          onRetry={retry}
          onClear={clearAll} />
      )}
    </>,
    document.body
  );
}