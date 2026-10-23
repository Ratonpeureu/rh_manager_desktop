import React, { useEffect, useState, useRef } from 'react';
import {
  MessageSquare,
  X,
  Minus,
  Send,
  Sparkles,
  Bot,
  User as UserIcon,
  CornerDownLeft,
  Maximize2,
  Minimize2,
  Trash2,
  Command,
  Paperclip,
  FileText,
  Image as ImageIcon,
  File as FileIcon,
  Music,
  Video,
  FileArchive,
  XCircle,
  Download } from
'lucide-react';
import { chatWithFiles } from '@/lib/api_routes/chat_ia';
import { createPortal } from 'react-dom';
import { ConfigIA } from './ConfigIA';

import { AraSprite } from '@/components/mascot/components/mascot/AraSprite';
import { AraCritter } from '@/components/mascot/components/mascot/AraCritter';
import { MascotStyles } from '@/components/mascot/components/mascot/MascotStyles';
import { useElementWidth } from '@/components/mascot/hooks/useElementWidth';
import type { Mood, Perch } from '@/components/mascot/types/mascot';

type Role = 'user' | 'assistant';

type Attachment = {
  id: string;
  name: string;
  size: number; // bytes
  type: string; // MIME
  kind: 'image' | 'pdf' | 'audio' | 'video' | 'archive' | 'doc' | 'other';
  dataUrl?: string; // for images (preview)
};

type GeneratedDocument = {
  filename: string;
  mime: string;
  file_b64: string;
};

type Message = {
  id: string;
  role: Role;
  content: string;
  attachments?: Attachment[];
  document?: GeneratedDocument;
  createdAt: number;
};

type WidgetState = 'closed' | 'open' | 'minimized';
type DockMode = 'floating' | 'side';

const STORAGE_KEY = 'mp-chat-widget-history';
const MAX_FILE_SIZE = 8 * 1024 * 1024; // 8 MB
const MAX_FILES = 6;

const SUGGESTIONS = [
'Résume cette page',
'Aide-moi à rédiger',
'Explique-moi…',
'Idées créatives'];

/* ─────────────────────────────────────────────────────────────────────
   Helpers
   ───────────────────────────────────────────────────────────────────── */

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function formatTime(ts: number) {
  return new Date(ts).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatBytes(b: number) {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
}

function downloadGeneratedDocument(document: GeneratedDocument) {
  const byteCharacters = atob(document.file_b64);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);
  const blob = new Blob([byteArray], { type: document.mime });
  const url = URL.createObjectURL(blob);
  const link = window.document.createElement('a');
  link.href = url;
  link.download = document.filename;
  link.click();
  URL.revokeObjectURL(url);
}

function kindFromMime(type: string, name: string): Attachment['kind'] {
  if (type.startsWith('image/')) return 'image';
  if (type === 'application/pdf' || name.toLowerCase().endsWith('.pdf'))
  return 'pdf';
  if (type.startsWith('audio/')) return 'audio';
  if (type.startsWith('video/')) return 'video';
  if (/zip|rar|tar|7z|gzip/.test(type) || /\.(zip|rar|7z|tar|gz)$/i.test(name))
  return 'archive';
  if (
  /word|officedocument|msword|spreadsheetml|presentationml/.test(type) ||
  /\.(doc|docx|xls|xlsx|ppt|pptx|txt|md|csv)$/i.test(name))
  return 'doc';
  return 'other';
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

function iconForKind(kind: Attachment['kind']) {
  switch (kind) {
    case 'image':
      return ImageIcon;
    case 'pdf':
      return FileText;
    case 'audio':
      return Music;
    case 'video':
      return Video;
    case 'archive':
      return FileArchive;
    case 'doc':
      return FileText;
    default:
      return FileIcon;
  }
}

/* Ambiance de la mascotte uniquement (aucun impact sur la logique du chat) */
function isNightNow() {
  const h = new Date().getHours();
  return h >= 23 || h < 6;
}

/* ─────────────────────────────────────────────────────────────────────
   Launcher bubble (l'icône de chat) + Rubi l'ara qui vit autour
   ───────────────────────────────────────────────────────────────────── */

const L_STAGE_W = 330;
const L_BUBBLE = 56;
const L_SIZE = 68;
const L_BUBBLE_LEFT = L_STAGE_W - L_BUBBLE;

// Rubi se pose sur le dessus de la bulle de chat (centré)
const L_PERCH: Perch = {
  x: L_BUBBLE_LEFT + L_BUBBLE / 2 - L_SIZE / 2,
  y: L_BUBBLE - 2
};
// Il se balade sur le sol, à gauche de la bulle
const L_MAX_X = L_BUBBLE_LEFT - L_SIZE - 4;
// Hauteur max de vol (au-dessus du sol)
const L_MAX_Y = 170;

const LAUNCHER_LINES = [
'Salut ! 👋',
'Besoin d\'un coup de main ?',
'Psst… par ici !',
'Je suis Rubi !',
'Une question ?',
'Rrraa !'];

const PANEL_LINES = [
'Je suis là !',
'On y va ?',
'Pose-moi une question !',
'Rrraa !'];

function Launcher({
  onClick,
  hasUnread
}: {onClick: () => void;hasUnread: boolean;}) {
  const [hovered, setHovered] = useState(false);
  const force = hasUnread ? 'alert' : hovered ? 'greet' : null;

  return (
    <div
      className="fixed bottom-6 right-6 z-[9998] pointer-events-none"
      style={{ width: L_STAGE_W, height: L_BUBBLE }}>
      <AraCritter
        stageW={L_STAGE_W}
        size={L_SIZE}
        minX={4}
        maxX={L_MAX_X}
        maxY={L_MAX_Y}
        perch={L_PERCH}
        force={force}
        night={isNightNow()}
        lines={LAUNCHER_LINES} />

      <button
        onClick={onClick}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        className="group absolute bottom-0 right-0 z-[2] pointer-events-auto h-14 w-14 rounded-full flex items-center justify-center text-ink-900 border border-accent-600 transition-all duration-200 hover:scale-105 active:scale-95"
        style={{
          background: 'linear-gradient(180deg, #FFE26B 0%, #F5C518 100%)',
          boxShadow:
          '0 1px 0 0 rgb(184 136 0 / 0.6), inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 12px 28px -6px rgba(245,197,24,0.6)'
        }}
        aria-label="Ouvrir l'assistant IA"
        title="Assistant IA — Ctrl+Shift+A">
        <MessageSquare className="h-6 w-6" strokeWidth={2.4} />
        {hasUnread &&
        <span className="absolute -top-1 -right-1 h-3.5 w-3.5 rounded-full bg-ink-900 border-2 border-accent-300 animate-pulse" />
        }
        <span
          className="pointer-events-none absolute right-full mr-3 px-2.5 py-1 rounded-md text-[11px] font-semibold text-white bg-ink-900 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-raise"
          style={{
            boxShadow: '0 4px 12px -2px rgba(15,14,10,0.3)'
          }}>
          Assistant IA
          <kbd className="ml-1.5 px-1 py-0.5 rounded bg-ink-700 text-[9px] font-mono">
            ⌃⇧A
          </kbd>
        </span>
      </button>
    </div>);
}

/* ─────────────────────────────────────────────────────────────────────
   Attachment chip (used in input area before send)
   ───────────────────────────────────────────────────────────────────── */

function AttachmentChip({
  att,
  onRemove
}: {att: Attachment;onRemove: () => void;}) {
  const Icon = iconForKind(att.kind);
  const isImage = att.kind === 'image' && att.dataUrl;
  return (
    <div
      className="group relative flex items-center gap-2 pl-1 pr-2 py-1 bg-white border border-ink-200 rounded-md shadow-flat max-w-[200px]"
      title={att.name}>
      {isImage ?
      <img
        src={att.dataUrl}
        alt=""
        className="h-7 w-7 rounded object-cover border border-ink-200 shrink-0" /> :
      <span
        className="h-7 w-7 rounded flex items-center justify-center shrink-0 text-ink-900 border border-accent-600"
        style={{
          background: 'linear-gradient(135deg, #FFF8D6 0%, #FFE26B 100%)',
          boxShadow: 'inset 0 1px 0 0 rgb(255 255 255 / 0.6)'
        }}>
          <Icon className="h-3.5 w-3.5" strokeWidth={2.2} />
        </span>
      }
      <div className="min-w-0 flex-1 leading-tight">
        <div className="text-[11px] font-semibold text-ink-900 truncate">
          {att.name}
        </div>
        <div className="text-[10px] font-mono text-ink-500 tabular-nums">
          {formatBytes(att.size)}
        </div>
      </div>
      <button
        onClick={onRemove}
        className="shrink-0 text-ink-400 hover:text-danger transition-colors"
        aria-label="Retirer le fichier">
        <XCircle className="h-3.5 w-3.5" />
      </button>
    </div>);
}

/* ─────────────────────────────────────────────────────────────────────
   Attachment renderer inside a message bubble
   ───────────────────────────────────────────────────────────────────── */

function AttachmentInMessage({
  att,
  fromUser
}: {att: Attachment;fromUser: boolean;}) {
  const Icon = iconForKind(att.kind);
  if (att.kind === 'image' && att.dataUrl) {
    return (
      <a
        href={att.dataUrl}
        download={att.name}
        target="_blank"
        rel="noreferrer"
        className="block max-w-[260px] rounded-lg overflow-hidden border border-ink-200 bg-white shadow-flat hover:shadow-raise transition-shadow">
        <img
          src={att.dataUrl}
          alt={att.name}
          className="block w-full h-auto max-h-[220px] object-cover" />
        <div className="px-2.5 py-1.5 flex items-center gap-2 border-t border-ink-200 bg-white">
          <ImageIcon className="h-3 w-3 text-ink-500 shrink-0" />
          <span className="text-[11px] font-semibold text-ink-800 truncate flex-1">
            {att.name}
          </span>
          <span className="text-[10px] font-mono text-ink-500 tabular-nums shrink-0">
            {formatBytes(att.size)}
          </span>
        </div>
      </a>);
  }
  return (
    <a
      href={att.dataUrl}
      download={att.name}
      target="_blank"
      rel="noreferrer"
      className={`group flex items-center gap-2.5 px-2.5 py-2 rounded-lg border transition-colors max-w-[260px] ${fromUser ? 'bg-white/95 border-ink-200 hover:border-accent-400' : 'bg-white border-ink-200 hover:border-accent-400'}`}>
      <span
        className="h-9 w-9 rounded-md flex items-center justify-center text-ink-900 border border-accent-600 shrink-0"
        style={{
          background: 'linear-gradient(135deg, #FFF8D6 0%, #FFE26B 100%)',
          boxShadow:
          'inset 0 1px 0 0 rgb(255 255 255 / 0.6), 0 1px 0 0 rgb(184 136 0 / 0.3)'
        }}>
        <Icon className="h-4 w-4" strokeWidth={2.2} />
      </span>
      <div className="min-w-0 flex-1 leading-tight">
        <div className="text-[12px] font-semibold text-ink-900 truncate">
          {att.name}
        </div>
        <div className="text-[10px] font-mono text-ink-500 uppercase tracking-wider">
          {att.kind} · {formatBytes(att.size)}
        </div>
      </div>
      <Download className="h-3.5 w-3.5 text-ink-400 group-hover:text-accent-700 shrink-0 transition-colors" />
    </a>);
}

/* ─────────────────────────────────────────────────────────────────────
   Rendu enrichi du texte : tableaux, <br>, **gras**, *italique*,
   `code`, ```blocs```, listes, titres, citations, liens
   ───────────────────────────────────────────────────────────────────── */

const INLINE_RE =
/(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*|(?<![A-Za-z0-9])_[^_\n]+_(?![A-Za-z0-9])|`[^`]+`|\[[^\]]+\]\([^)\s]+\)|https?:\/\/[^\s)|]+)/g;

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
    } else if (t.startsWith('**')) {
      out.push(<strong key={key} className="font-bold">{t.slice(2, -2)}</strong>);
    } else if (t.startsWith('__')) {
      out.push(<strong key={key} className="font-bold">{t.slice(2, -2)}</strong>);
    } else if (t.startsWith('`')) {
      out.push(
        <code
          key={key}
          className="px-1 py-[1px] rounded bg-ink-100 border border-ink-200 font-mono text-[0.85em] text-ink-900">
          {t.slice(1, -1)}
        </code>
      );
    } else if (t.startsWith('[')) {
      const mm = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(t);
      out.push(
        <a
          key={key}
          href={mm ? mm[2] : '#'}
          target="_blank"
          rel="noreferrer"
          className="font-semibold text-accent-700 underline decoration-accent-400 hover:decoration-accent-700 break-all">
          {mm ? mm[1] : t}
        </a>
      );
    } else if (t.startsWith('http')) {
      out.push(
        <a
          key={key}
          href={t}
          target="_blank"
          rel="noreferrer"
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

function splitRow(line: string): string[] {
  return line.
  trim().
  replace(/^\s*\|/, '').
  replace(/\|\s*$/, '').
  split('|').
  map((c) => c.trim());
}

function isTableSep(line?: string): boolean {
  if (!line) return false;
  return /^\s*\|?[\s:|-]*-{2,}[\s:|-]*\|?\s*$/.test(line) && line.includes('-');
}

function RichText({ text }: {text: string;}) {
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

    // ── bloc de code ```
    if (/^\s*```/.test(line)) {
      const buf: string[] = [];
      i++;
      while (i < lines.length && !/^\s*```/.test(lines[i])) buf.push(lines[i++]);
      i++;
      blocks.push(
        <pre
          key={`c${key++}`}
          className="my-1 p-2.5 rounded-lg overflow-x-auto text-[12px] leading-relaxed"
          style={{ background: '#1A1810', border: '1px solid #36342A' }}>
          <code className="font-mono" style={{ color: '#FFE26B' }}>{buf.join('\n')}</code>
        </pre>
      );
      continue;
    }

    // ── tableau
    if (line.includes('|') && isTableSep(lines[i + 1])) {
      const head = splitRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim() !== '') {
        rows.push(splitRow(lines[i++]));
      }
      blocks.push(
        <div
          key={`t${key++}`}
          className="my-1 -mx-1 overflow-x-auto rounded-lg border border-ink-200 bg-white">
          <table className="w-full border-collapse text-[12px]">
            <thead>
              <tr style={{ background: 'linear-gradient(180deg, #FFF8D6 0%, #FFEFA8 100%)' }}>
                {head.map((h, hi) =>
                <th
                  key={hi}
                  className="px-2.5 py-1.5 text-left align-top font-semibold text-ink-900 border-b border-accent-600 whitespace-pre-line"
                  style={{ borderRight: hi < head.length - 1 ? '1px solid #E6E3D8' : undefined }}>
                    {renderInline(h, `th${hi}`)}
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, ri) =>
              <tr key={ri} className={ri % 2 ? 'bg-ink-50/60' : 'bg-white'}>
                  {head.map((_, ci) =>
                <td
                  key={ci}
                  className="px-2.5 py-1.5 align-top text-ink-800 border-b border-ink-200 whitespace-pre-line"
                  style={{ borderRight: ci < head.length - 1 ? '1px solid #EFEDE4' : undefined }}>
                      {renderInline(r[ci] ?? '', `td${ri}-${ci}`)}
                    </td>
                )}
                </tr>
              )}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // ── titre
    const h = /^(#{1,6})\s+(.*)$/.exec(line);
    if (h) {
      const lvl = h[1].length;
      const size = lvl <= 2 ? 'text-[15px]' : lvl === 3 ? 'text-[14px]' : 'text-[13px]';
      blocks.push(
        <div key={`h${key++}`} className={`${size} font-bold text-ink-900 mt-1`}>
          {renderInline(h[2], `h${key}`)}
        </div>
      );
      i++;
      continue;
    }

    // ── séparateur
    if (/^\s*([-*_])\s*\1\s*\1[\s\-*_]*$/.test(line)) {
      blocks.push(<hr key={`hr${key++}`} className="my-1.5 border-t border-ink-200" />);
      i++;
      continue;
    }

    // ── citation
    if (/^\s*>\s?/.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^\s*>\s?/, ''));
      blocks.push(
        <blockquote
          key={`q${key++}`}
          className="pl-2.5 border-l-[3px] border-accent-500 text-ink-700 italic whitespace-pre-line">
          {renderInline(buf.join('\n'), `q${key}`)}
        </blockquote>
      );
      continue;
    }

    // ── liste à puces
    if (/^\s*[-*+•]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+•]\s+/.test(lines[i])) {
        items.push(lines[i++].replace(/^\s*[-*+•]\s+/, ''));
      }
      blocks.push(
        <ul key={`u${key++}`} className="space-y-0.5 pl-1">
          {items.map((it, ii) =>
          <li key={ii} className="flex gap-2">
              <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-accent-600" aria-hidden />
              <span className="min-w-0 whitespace-pre-line">{renderInline(it, `u${key}-${ii}`)}</span>
            </li>
          )}
        </ul>
      );
      continue;
    }

    // ── liste numérotée
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        items.push(lines[i++].replace(/^\s*\d+[.)]\s+/, ''));
      }
      blocks.push(
        <ol key={`o${key++}`} className="space-y-0.5 pl-1">
          {items.map((it, ii) =>
          <li key={ii} className="flex gap-2">
              <span className="mt-[1px] shrink-0 font-mono text-[11px] font-bold text-accent-700 tabular-nums">
                {ii + 1}.
              </span>
              <span className="min-w-0 whitespace-pre-line">{renderInline(it, `o${key}-${ii}`)}</span>
            </li>
          )}
        </ol>
      );
      continue;
    }

    // ── paragraphe
    if (line.trim() === '') {
      i++;
      continue;
    }
    const buf: string[] = [];
    while (
    i < lines.length &&
    lines[i].trim() !== '' &&
    !/^\s*```/.test(lines[i]) &&
    !/^(#{1,6})\s+/.test(lines[i]) &&
    !/^\s*>\s?/.test(lines[i]) &&
    !/^\s*[-*+•]\s+/.test(lines[i]) &&
    !/^\s*\d+[.)]\s+/.test(lines[i]) &&
    !(lines[i].includes('|') && isTableSep(lines[i + 1])))
    {
      buf.push(lines[i++]);
    }
    flushParagraph(buf);
  }

  return <div className="flex flex-col gap-1.5 min-w-0">{blocks}</div>;
}

/* ─────────────────────────────────────────────────────────────────────
   Message bubble
   ───────────────────────────────────────────────────────────────────── */

function MessageBubble({ msg }: {msg: Message;}) {
  const isUser = msg.role === 'user';
  return (
    <div
      className={`flex gap-2.5 min-w-0 animate-slide-up ${isUser ? 'flex-row-reverse' : ''}`}>
      {/* Avatar */}
      <div
        className="shrink-0 h-7 w-7 rounded-md flex items-center justify-center shadow-flat border border-accent-600 text-ink-900"
        style={{
          background: isUser ?
          'linear-gradient(135deg, #36342A 0%, #0F0E0A 100%)' :
          'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
          boxShadow: isUser ?
          'inset 0 1px 0 0 rgb(255 255 255 / 0.08), 0 1px 0 0 rgb(15 14 10 / 0.4)' :
          'inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 1px 0 0 rgb(184 136 0 / 0.4)',
          borderColor: isUser ? '#0F0E0A' : '#D9A60D',
          color: isUser ? '#FFFBE0' : undefined
        }}>
        {isUser ?
        <UserIcon className="h-3.5 w-3.5" strokeWidth={2.4} /> :
        <Bot className="h-3.5 w-3.5" strokeWidth={2.4} />
        }
      </div>

      {/* Bubble container */}
      <div
        className={`flex flex-col min-w-0 ${isUser ? 'items-end max-w-[86%]' : 'items-start max-w-[96%] flex-1'}`}>
        {/* Attachments BEFORE text (stacked) */}
        {msg.attachments && msg.attachments.length > 0 &&
        <div
          className={`flex flex-col gap-1.5 mb-1.5 ${isUser ? 'items-end' : 'items-start'}`}>
            {msg.attachments.map((a) =>
          <AttachmentInMessage key={a.id} att={a} fromUser={isUser} />
          )}
          </div>
        }

        {/* Text bubble (only if content) */}
        {msg.content &&
        <div
          className={`relative w-full px-3.5 py-2.5 text-[13.5px] leading-relaxed shadow-flat ${isUser ? 'text-ink-900 rounded-2xl rounded-tr-md pr-4' : 'text-ink-900 bg-white border border-ink-200 rounded-2xl rounded-tl-md pl-4'}`}
          style={{
            wordBreak: 'break-word',
            overflowWrap: 'anywhere',
            maxWidth: '100%',
            ...(isUser ?
            {
              background:
              'linear-gradient(180deg, #FFF8D6 0%, #FFEFA8 100%)',
              border: '1px solid #F5C518',
              boxShadow:
              '0 1px 0 0 rgb(184 136 0 / 0.25), inset 0 1px 0 0 rgb(255 255 255 / 0.6)'
            } :
            {})
          }}>
            {/* Accent stripe */}
            <span
            className={`absolute top-2 bottom-2 w-[3px] rounded-r-sm ${isUser ? 'right-0 rounded-l-sm rounded-r-none' : 'left-0'}`}
            style={{
              background: isUser ?
              'linear-gradient(180deg, #B88800 0%, #8C6900 100%)' :
              'linear-gradient(180deg, #FFD43B 0%, #B88800 100%)'
            }}
            aria-hidden />
            <RichText text={msg.content} />
          </div>
        }

        {msg.document &&
        <button
          type="button"
          onClick={() => downloadGeneratedDocument(msg.document!)}
          className="mt-2 flex items-center gap-2 rounded-lg border border-accent-600 bg-white px-3 py-2 text-left text-xs font-semibold text-ink-900 shadow-flat transition hover:bg-accent-50 hover:shadow-raise">
            <Download className="h-4 w-4 text-accent-700" />
            <span className="min-w-0 truncate">
              Télécharger {msg.document.filename}
            </span>
          </button>
        }

        <span className="mt-1 text-[10px] font-mono text-ink-400 tabular-nums px-1">
          {formatTime(msg.createdAt)}
        </span>
      </div>
    </div>);
}

/* ─────────────────────────────────────────────────────────────────────
   Typing indicator
   ───────────────────────────────────────────────────────────────────── */

function TypingDots() {
  return (
    <div className="flex gap-2.5 animate-fade-in">
      <div
        className="shrink-0 h-7 w-7 rounded-md flex items-center justify-center border border-accent-600 text-ink-900"
        style={{
          background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
          boxShadow:
          'inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 1px 0 0 rgb(184 136 0 / 0.4)'
        }}>
        <Bot className="h-3.5 w-3.5" strokeWidth={2.4} />
      </div>
      <div className="bg-white border border-ink-200 rounded-2xl rounded-tl-md shadow-flat px-4 py-3 flex items-center gap-1.5">
        <span
          className="h-1.5 w-1.5 rounded-full bg-ink-400 animate-bounce-dot"
          style={{
            animationDelay: '0ms'
          }} />
        <span
          className="h-1.5 w-1.5 rounded-full bg-ink-400 animate-bounce-dot"
          style={{
            animationDelay: '160ms'
          }} />
        <span
          className="h-1.5 w-1.5 rounded-full bg-ink-400 animate-bounce-dot"
          style={{
            animationDelay: '320ms'
          }} />
      </div>
    </div>);
}

/* ─────────────────────────────────────────────────────────────────────
   Chat panel
   ───────────────────────────────────────────────────────────────────── */

type ChatPanelProps = {
  messages: Message[];
  isTyping: boolean;
  dock: DockMode;
  size: {w: number;h: number;};
  onResize: (s: {w: number;h: number;}) => void;
  onSend: (text: string, attachments: Attachment[]) => void;
  onClose: () => void;
  onMinimize: () => void;
  onClear: () => void;
  onToggleDock: () => void;
};

const P_SIZE = 56; // taille de Rubi dans la bande de sol du panneau

function ChatPanel({
  messages, isTyping, dock, size, onResize, onSend,
  onClose, onMinimize, onClear, onToggleDock
}: ChatPanelProps) {
  const [input, setInput] = useState('');
  const [pending, setPending] = useState<Attachment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Mascotte (design uniquement) : bande de sol au-dessus de la saisie
  const { ref: stripRef, width: stripW } = useElementWidth<HTMLDivElement>();
  const [celebrate, setCelebrate] = useState(false);
  const prevLen = useRef(messages.length);

  useEffect(() => {
    const last = messages[messages.length - 1];
    if (messages.length > prevLen.current && last?.role === 'assistant') {
      setCelebrate(true);
      prevLen.current = messages.length;
      const t = setTimeout(() => setCelebrate(false), 2600);
      return () => clearTimeout(t);
    }
    prevLen.current = messages.length;
  }, [messages]);

  const lastMsg = messages[messages.length - 1];
  const lastIsError =
  !!lastMsg && lastMsg.role === 'assistant' && lastMsg.content.startsWith('Désolé, une erreur');
  const panelForce: 'think' | 'happy' | 'error' | null = isTyping ?
  'think' :
  celebrate ? lastIsError ? 'error' : 'happy' : null;

  const [isWide, setIsWide] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(min-width: 640px)').matches
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 640px)');
    const f = () => setIsWide(mq.matches);
    mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, []);

  const dragRef = useRef<{x: number;y: number;w: number;h: number;dir: string;} | null>(null);

  const onResizeStart = (e: React.PointerEvent, dir: 'w' | 'n' | 'nw') => {
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = { x: e.clientX, y: e.clientY, w: size.w, h: size.h, dir };
  };

  const onResizeMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    let w = d.w;
    let h = d.h;
    if (d.dir.includes('w')) w = d.w + (d.x - e.clientX);
    if (d.dir.includes('n')) h = d.h + (d.y - e.clientY);
    onResize({
      w: Math.max(340, Math.min(w, window.innerWidth - 16)),
      h: Math.max(380, Math.min(h, window.innerHeight - 24))
    });
  };

  const onResizeEnd = (e: React.PointerEvent) => {
    dragRef.current = null;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
  };

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (el)
    el.scrollTo({
      top: el.scrollHeight,
      behavior: 'smooth'
    });
  }, [messages, isTyping, pending.length]);

  // Auto-resize textarea
  useEffect(() => {
    const ta = inputRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 140) + 'px';
  }, [input]);

  const addFiles = async (files: FileList | File[]) => {
    setError(null);
    const arr = Array.from(files);
    const slots = Math.max(0, MAX_FILES - pending.length);
    if (slots === 0) {
      setError(`Maximum ${MAX_FILES} fichiers.`);
      return;
    }
    const toProcess = arr.slice(0, slots);
    if (arr.length > slots) {
      setError(
        `Seuls ${slots} fichier(s) supplémentaires acceptés (max ${MAX_FILES}).`
      );
    }
    const next: Attachment[] = [];
    for (const f of toProcess) {
      if (f.size > MAX_FILE_SIZE) {
        setError(`« ${f.name} » dépasse ${formatBytes(MAX_FILE_SIZE)}.`);
        continue;
      }
      const kind = kindFromMime(f.type, f.name);
      let dataUrl: string | undefined;
      try {
        // Always store dataUrl so attachments can be displayed/downloaded after reload
        dataUrl = await readFileAsDataUrl(f);
      } catch {
        // ignore
      }
      next.push({
        id: uid(),
        name: f.name,
        size: f.size,
        type: f.type || 'application/octet-stream',
        kind,
        dataUrl
      });
    }
    if (next.length) setPending((p) => [...p, ...next]);
  };

  const onFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) addFiles(e.target.files);
    e.target.value = ''; // allow re-selecting same file
  };

  const handleSubmit = () => {
    const t = input.trim();
    if (!t && pending.length === 0 || isTyping) return;
    onSend(t, pending);
    setInput('');
    setPending([]);
    setError(null);
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  // Drag & drop on the panel
  const onDragOver = (e: React.DragEvent) => {
    if (e.dataTransfer?.types?.includes('Files')) {
      e.preventDefault();
      setDragOver(true);
    }
  };

  const onDragLeave = (e: React.DragEvent) => {
    if (e.currentTarget === e.target) setDragOver(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files);
  };

  const isSide = dock === 'side';

  return (
    <div
      className={`fixed z-[9999] animate-slide-in-br flex flex-col bg-paper border border-ink-200 overflow-hidden ${isSide ? 'top-0 right-0 bottom-0 w-full rounded-none border-y-0 border-r-0' : 'bottom-6 right-2 left-2 sm:left-auto sm:right-6 h-[calc(100vh-3rem)] sm:h-auto rounded-2xl'}`}
      style={{
        ...(isWide ?
        isSide ?
        { width: size.w, maxWidth: '100vw' } :
        {
          width: size.w,
          height: Math.min(size.h, window.innerHeight - 24),
          maxWidth: 'calc(100vw - 1rem)'
        } :
        {}),
        boxShadow:
        '0 2px 0 0 rgba(15,14,10,0.06), 0 24px 60px -12px rgba(15,14,10,0.35), inset 0 1px 0 0 rgba(255,255,255,0.7)'
      }}
      role="dialog"
      aria-label="Assistant IA"
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}>

      {/* Poignées de redimensionnement */}
      {isWide &&
      <>
          <div
          onPointerDown={(e) => onResizeStart(e, 'w')}
          onPointerMove={onResizeMove}
          onPointerUp={onResizeEnd}
          onPointerCancel={onResizeEnd}
          className="absolute left-0 top-0 bottom-0 w-2 z-40 cursor-ew-resize hover:bg-accent-300/40"
          title="Redimensionner la largeur"
          aria-hidden />

          {!isSide &&
        <>
              <div
            onPointerDown={(e) => onResizeStart(e, 'n')}
            onPointerMove={onResizeMove}
            onPointerUp={onResizeEnd}
            onPointerCancel={onResizeEnd}
            className="absolute top-0 left-0 right-0 h-2 z-40 cursor-ns-resize hover:bg-accent-300/40"
            title="Redimensionner la hauteur"
            aria-hidden />

              <div
            onPointerDown={(e) => onResizeStart(e, 'nw')}
            onPointerMove={onResizeMove}
            onPointerUp={onResizeEnd}
            onPointerCancel={onResizeEnd}
            className="absolute top-0 left-0 h-4 w-4 z-40 cursor-nwse-resize"
            title="Redimensionner"
            aria-hidden />

            </>
        }
        </>
      }

      {/* Drag overlay */}
      {dragOver &&
      <div
        className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none animate-fade-in"
        style={{
          background: 'rgba(255, 248, 214, 0.92)',
          border: '2px dashed #F5C518'
        }}>
          <div className="text-center flex flex-col items-center">
            <AraSprite pose="happy" size={96} track={false} />
            <Paperclip className="h-6 w-6 text-accent-700 mx-auto mt-1 mb-1" />
            <div className="font-display text-xl text-ink-900">
              Déposez vos fichiers
            </div>
            <div className="text-xs text-ink-500 mt-1">
              Images, PDFs, documents… jusqu'à {formatBytes(MAX_FILE_SIZE)}
            </div>
          </div>
        </div>
      }

      {/* Header */}
      <header className="relative shrink-0 px-4 h-14 flex items-center gap-3 border-b border-ink-200 bg-white">
        <div
          className="absolute inset-x-0 bottom-0 h-[2px]"
          style={{
            background:
            'linear-gradient(90deg, #FFD43B 0%, #F5C518 50%, transparent 100%)'
          }}
          aria-hidden />
        <div className="h-10 w-10 shrink-0 flex items-end justify-center">
          <AraSprite
            pose={isTyping ? 'think' : 'idle'}
            size={40}
            shadow={false}
            track={false} />
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-ink-500">
            Assistant
          </div>
          <div className="font-display text-lg text-ink-900 leading-none truncate">
            Rubi · Aide IA
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={onClear}
            className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100 transition-colors"
            title="Effacer la conversation"
            aria-label="Effacer">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          <ConfigIA />
          <button
            onClick={onToggleDock}
            className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100 transition-colors"
            title={
            isSide ? 'Vue flottante' : 'Ancrer à droite (décaler la page)'
            }
            aria-label="Changer la disposition">
            {isSide ?
            <Minimize2 className="h-3.5 w-3.5" /> :
            <Maximize2 className="h-3.5 w-3.5" />
            }
          </button>
          <button
            onClick={onMinimize}
            className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100 transition-colors"
            title="Réduire"
            aria-label="Réduire">
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={onClose}
            className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100 transition-colors"
            title="Fermer (Échap)"
            aria-label="Fermer">
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Messages */}
      <div
        ref={scrollRef}
        className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden px-4 py-5 space-y-4 bg-paper">
        {messages.length === 0 ?
        <div className="h-full flex flex-col items-center justify-center text-center py-8">
            <AraSprite pose="wave" size={96} track={false} />
            <div className="font-display text-2xl text-ink-900 leading-tight mt-2">
              Bonjour 👋
            </div>
            <p className="mt-1.5 text-sm text-ink-500 max-w-[260px]">
              Je suis Rubi. Posez-moi une question, joignez un fichier, ou explorez une idée.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2 w-full max-w-[280px]">
              {SUGGESTIONS.map((s) =>
            <button
              key={s}
              onClick={() => onSend(s, [])}
              className="text-left px-3 py-2 text-[12px] font-medium text-ink-700 bg-white border border-ink-200 rounded-md shadow-flat hover:border-accent-400 hover:bg-accent-50 hover:text-ink-900 transition-all">
                  {s}
                </button>
            )}
            </div>
          </div> :
        <>
            {messages.map((m) =>
          <MessageBubble key={m.id} msg={m} />
          )}
            {isTyping && <TypingDots />}
          </>
        }
      </div>

      {/* Bande de sol : Rubi se balade ici */}
      <div
        ref={stripRef}
        className="relative z-10 shrink-0 h-8 pointer-events-none"
        aria-hidden>
        {stripW > 0 &&
        <AraCritter
          stageW={stripW}
          size={P_SIZE}
          minX={6}
          maxX={Math.max(12, stripW - P_SIZE - 6)}
          maxY={110}
          force={panelForce}
          night={isNightNow()}
          lines={PANEL_LINES} />
        }
      </div>

      {/* Pending attachments + Input */}
      <div className="shrink-0 border-t border-ink-200 bg-white px-3 pt-3 pb-3">
        {pending.length > 0 &&
        <div className="flex flex-wrap gap-1.5 mb-2">
            {pending.map((a) =>
          <AttachmentChip
            key={a.id}
            att={a}
            onRemove={() =>
            setPending((p) => p.filter((x) => x.id !== a.id))
            } />
          )}
          </div>
        }

        {error &&
        <div className="mb-2 px-2.5 py-1.5 rounded-md bg-red-50 border border-red-200 text-[11px] font-medium text-red-700 flex items-start gap-2">
            <span>{error}</span>
            <button
            onClick={() => setError(null)}
            className="ml-auto text-red-500 hover:text-red-700"
            aria-label="Fermer l'erreur">
              <X className="h-3 w-3" />
            </button>
          </div>
        }

        <div className="relative flex items-end gap-1 bg-white border border-ink-200 rounded-xl shadow-flat focus-within:border-accent-500 focus-within:shadow-focus transition-all">
          {/* Attach button */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="m-1.5 h-9 w-9 shrink-0 rounded-lg flex items-center justify-center text-ink-600 hover:text-ink-900 hover:bg-ink-100 transition-colors"
            title="Joindre un fichier"
            aria-label="Joindre un fichier">
            <Paperclip className="h-4 w-4" strokeWidth={2.2} />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.md,.csv,.zip,.rar,audio/*,video/*"
            onChange={onFileInput}
            className="hidden" />

          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKey}
            rows={1}
            placeholder="Écrivez un message ou déposez un fichier…"
            className="flex-1 min-w-0 resize-none bg-transparent py-2.5 pr-2 text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none max-h-[140px] min-h-[40px] leading-relaxed"
            style={{
              overflowWrap: 'anywhere',
              wordBreak: 'break-word'
            }} />

          {/* Send button */}
          <button
            onClick={handleSubmit}
            disabled={!input.trim() && pending.length === 0 || isTyping}
            className="m-1.5 h-9 w-9 shrink-0 rounded-lg flex items-center justify-center text-ink-900 border border-accent-600 transition-all duration-150 hover:scale-105 active:translate-y-px disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100"
            style={{
              background: 'linear-gradient(180deg, #FFE26B 0%, #F5C518 100%)',
              boxShadow:
              '0 1px 0 0 rgb(184 136 0 / 0.6), inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 2px 6px -1px rgb(245 197 24 / 0.45)'
            }}
            aria-label="Envoyer">
            <Send className="h-4 w-4" strokeWidth={2.4} />
          </button>
        </div>

        <div className="mt-2 px-1 flex items-center justify-between text-[10px] font-mono text-ink-400 uppercase tracking-[0.12em] gap-2">
          <span className="inline-flex items-center gap-1 truncate">
            <CornerDownLeft className="h-3 w-3 shrink-0" />
            <span className="truncate">
              Entrée pour envoyer · Maj+Entrée pour saut de ligne
            </span>
          </span>
          <span className="inline-flex items-center gap-1 shrink-0">
            <Command className="h-3 w-3" /> ⇧A
          </span>
        </div>
      </div>
    </div>);
}

/* ─────────────────────────────────────────────────────────────────────
   Minimized pill (Rubi est perché dessus)
   ───────────────────────────────────────────────────────────────────── */

const PILL_IDLE_POSES: Mood[] = ['idle', 'look', 'talk', 'idle', 'ruffle'];

function PillBuddy({ unread }: {unread: number;}) {
  const [pose, setPose] = useState<Mood>('idle');
  useEffect(() => {
    if (unread > 0) {
      setPose('alert');
      return;
    }
    setPose('idle');
    const id = setInterval(() => {
      setPose(PILL_IDLE_POSES[Math.floor(Math.random() * PILL_IDLE_POSES.length)]);
    }, 3600);
    return () => clearInterval(id);
  }, [unread]);
  return (
    <span className="pointer-events-none absolute right-5 bottom-full -mb-[6px]">
      <AraSprite pose={pose} size={56} shadow={false} />
    </span>);
}

function MinimizedPill({
  onClick,
  unread
}: {onClick: () => void;unread: number;}) {
  return (
    <button
      onClick={onClick}
      className="fixed bottom-6 right-6 z-[9998] h-12 pl-2 pr-4 rounded-full inline-flex items-center gap-2.5 bg-white border border-ink-200 text-ink-900 transition-all duration-200 hover:border-accent-400 hover:shadow-raise-lg animate-slide-in-br"
      style={{
        boxShadow:
        '0 1px 0 0 rgb(15 14 10 / 0.06), 0 12px 28px -8px rgba(15,14,10,0.25), inset 0 1px 0 0 rgba(255,255,255,0.7)'
      }}
      aria-label="Reprendre la conversation">
      <PillBuddy unread={unread} />
      <span
        className="h-9 w-9 rounded-full flex items-center justify-center text-ink-900 border border-accent-600"
        style={{
          background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
          boxShadow:
          'inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 1px 0 0 rgb(184 136 0 / 0.4)'
        }}>
        <Sparkles className="h-4 w-4" strokeWidth={2.4} />
      </span>
      <span className="text-sm font-semibold">Assistant IA</span>
      {unread > 0 &&
      <span
        className="min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center text-ink-900 border-2 border-white"
        style={{
          background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
          boxShadow: '0 2px 6px -1px rgba(245,197,24,0.55)'
        }}>
          {unread > 9 ? '9+' : unread}
        </span>
      }
    </button>);
}

/* ─────────────────────────────────────────────────────────────────────
   Root widget
   ───────────────────────────────────────────────────────────────────── */

export function ChatWidget() {
  const [state, setState] = useState<WidgetState>('closed');
  const [dock, setDock] = useState<DockMode>('floating');
  const [size, setSize] = useState<{w: number;h: number;}>(() => ({
    w: Math.min(560, typeof window !== 'undefined' ? window.innerWidth - 16 : 560),
    h: Math.min(760, typeof window !== 'undefined' ? window.innerHeight - 24 : 760)
  }));

  const [messages, setMessages] = useState<Message[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw) as Message[];
    } catch {}
    return [];
  });

  const [isTyping, setIsTyping] = useState(false);
  const [unread, setUnread] = useState(0);

  // Persist messages
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {}
  }, [messages]);

  // ──────────────── Side-dock : décale réellement la page ────────────────
  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    const apply = () => {
      const isWide = window.matchMedia('(min-width: 640px)').matches;
      const shift = state === 'open' && dock === 'side' && isWide;
      const px = shift ? `${size.w}px` : '0px';
      root.style.setProperty('--chat-side-offset', px);
      body.style.transition = 'padding-right 200ms cubic-bezier(0.23, 1, 0.32, 1)';
      body.style.paddingRight = shift ? px : '';
      if (shift) body.style.overflowX = 'hidden';else
      body.style.removeProperty('overflow-x');
    };
    apply();
    window.addEventListener('resize', apply);
    return () => {
      window.removeEventListener('resize', apply);
      root.style.setProperty('--chat-side-offset', '0px');
      body.style.paddingRight = '';
      body.style.removeProperty('overflow-x');
    };
  }, [state, dock, size.w]);

  // Global shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent | any) => {
      if (
      (e.ctrlKey || e.metaKey) &&
      e.shiftKey && (
      e.key === 'A' || e.key === 'a'))
      {
        e.preventDefault();
        setState((s) => s === 'open' ? 'closed' : 'open');
        setUnread(0);
      }
      if (e.key === 'Escape') {
        setState((s) => s === 'open' ? 'closed' : s);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const open = () => {
    setState('open');
    setUnread(0);
  };
  const close = () => setState('closed');
  const minimize = () => setState('minimized');
  const toggleDock = () =>
  setDock((d) => d === 'floating' ? 'side' : 'floating');
  const clearAll = () => setMessages([]);

  const send = async (text: string, attachments: Attachment[]) => {
    // 1. Historique des messages précédents (sans le nouveau message utilisateur)
    const history = messages.map((m) => ({
      role: m.role,
      content: m.content
    }));

    // 2. Création du message utilisateur courant
    const userMsg: Message = {
      id: uid(),
      role: 'user',
      content: text,
      attachments: attachments.length ? attachments : undefined,
      createdAt: Date.now()
    };

    // 3. Mise à jour de l'état local
    setMessages((prev) => [...prev, userMsg]);
    setIsTyping(true);

    try {
      // 4. Conversion des pièces jointes en File (comme avant)
      const files: File[] = await Promise.all(
        attachments.map(async (att) => {
          const dataUrl = att.dataUrl!;
          const base64 = dataUrl.split(',')[1];
          const binary = atob(base64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
          }
          const blob = new Blob([bytes], { type: att.type });
          return new File([blob], att.name, { type: att.type });
        })
      );

      // 5. Appel API avec l'historique
      const result = await chatWithFiles(text, undefined, files, history);

      // 6. Ajout de la réponse du bot
      const botMsg: Message = {
        id: uid(),
        role: 'assistant',
        content: result.reply,
        document: result.document,
        createdAt: Date.now()
      };
      setMessages((prev) => [...prev, botMsg]);
      if (state !== 'open') setUnread((n) => n + 1);
    } catch (err: any) {
      const errorMsg: Message = {
        id: uid(),
        role: 'assistant',
        content: "Désolé, une erreur s'est produite. Veuillez réessayer.",
        createdAt: Date.now()
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  return createPortal(
    <>
      <MascotStyles />
      {state === 'closed' && <Launcher onClick={open} hasUnread={unread > 0} />}
      {state === 'minimized' && <MinimizedPill onClick={open} unread={unread} />}
      {state === 'open' &&
      <ChatPanel
        messages={messages}
        isTyping={isTyping}
        dock={dock}
        size={size}
        onResize={setSize}
        onSend={send}
        onClose={close}
        onMinimize={minimize}
        onClear={clearAll}
        onToggleDock={toggleDock} />
      }
    </>,
    document.body
  );
}