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
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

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
  return new Date(ts).toLocaleTimeString(appLocale(), {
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
   MASCOTTE : Pango le pangolin
   - <Sprite>  : le dessin SVG vectoriel animé (pattes, queue, yeux…)
   - <Critter> : le "cerveau" qui le fait marcher, sauter, s'asseoir,
                 dormir, se cacher, réagir, parler…
   ───────────────────────────────────────────────────────────────────── */

type Mood =
'idle' | 'walk' | 'run' | 'sit' | 'sitg' | 'sitwave' | 'sitlook' | 'sleep' |
'wave' | 'think' | 'happy' | 'error' | 'hop' | 'roll' | 'look' | 'jump' | 'alert';

const POSE_CLASS: Record<Mood, string> = {
  idle: 'pg-idle',
  walk: 'pg-walk',
  run: 'pg-run',
  sit: 'pg-sit',
  sitg: 'pg-sit pg-gnd',
  sitwave: 'pg-sit pg-wave',
  sitlook: 'pg-sit pg-look',
  sleep: 'pg-sleep',
  wave: 'pg-wave',
  think: 'pg-think',
  happy: 'pg-happy',
  error: 'pg-error',
  hop: 'pg-hop',
  roll: 'pg-roll',
  look: 'pg-look',
  jump: 'pg-jump',
  alert: 'pg-alert'
};

const MASCOT_CSS = `
.pg{display:inline-block;line-height:0;position:relative;flex-shrink:0;--st:.5s;--sa:28deg}
.pg-svg{overflow:visible;display:block}

/* respiration */
.pg-bob{transform-origin:70px 102px;animation:pg-breath 3.2s ease-in-out infinite}
@keyframes pg-breath{0%,100%{transform:scale(1,1)}50%{transform:scale(1.012,1.03)}}
.pg-rig{transition:transform .35s cubic-bezier(.3,1.4,.5,1)}
.pg-tail{transform-origin:104px 70px;animation:pg-tail 2.8s ease-in-out infinite;transition:transform .4s}
@keyframes pg-tail{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(8deg)}}
.pg-head{transform-origin:58px 72px;animation:pg-head 4.5s ease-in-out infinite;transition:transform .4s}
@keyframes pg-head{0%,100%{transform:rotate(0deg)}50%{transform:rotate(-2.5deg)}}
.pg-eye{transform-box:fill-box;transform-origin:center;animation:pg-blink 4.6s infinite}
@keyframes pg-blink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.08)}}
.pg-pupil{transform:translate(calc(var(--px,0)*1px),calc(var(--py,0)*1px));transition:transform .12s ease-out}
.pg-leg{transition:transform .25s ease,opacity .25s}

/* marche / course : pattes en opposition de phase */
.pg-walk{--st:.5s;--sa:28deg}
.pg-run{--st:.3s;--sa:42deg}
.pg-walk .pg-bob,.pg-run .pg-bob{animation:pg-walkbob var(--st) ease-in-out infinite}
@keyframes pg-walkbob{
  0%,100%{transform:translateY(0) rotate(0deg)}
  25%{transform:translateY(-2.4px) rotate(-1.2deg)}
  50%{transform:translateY(0) rotate(0deg)}
  75%{transform:translateY(-2.4px) rotate(1.2deg)}}
.pg-walk .pg-lfn,.pg-walk .pg-lbf,.pg-run .pg-lfn,.pg-run .pg-lbf{animation:pg-step var(--st) ease-in-out infinite}
.pg-walk .pg-lff,.pg-walk .pg-lbn,.pg-run .pg-lff,.pg-run .pg-lbn{animation:pg-step var(--st) ease-in-out infinite;animation-delay:calc(var(--st) / -2)}
@keyframes pg-step{
  0%,100%{transform:rotate(calc(var(--sa) * -1))}
  50%{transform:rotate(var(--sa))}}
.pg-walk .pg-head,.pg-run .pg-head{animation:pg-nod var(--st) ease-in-out infinite}
@keyframes pg-nod{0%,100%{transform:rotate(1.5deg)}50%{transform:rotate(-3deg)}}
.pg-walk .pg-tail{animation-duration:.8s}
.pg-run .pg-tail{animation-duration:.4s}

/* salut */
.pg-wave .pg-lfn{animation:pg-wave .5s ease-in-out infinite}
@keyframes pg-wave{0%,100%{transform:rotate(115deg)}50%{transform:rotate(160deg)}}
.pg-wave .pg-tail{animation-duration:.6s}

/* assis (les pattes pendent dans le vide) */
.pg-sit .pg-rig{transform-origin:100px 98px;transform:rotate(-13deg)}
.pg-sit .pg-lbn,.pg-sit .pg-lbf{transform:rotate(88deg)}
.pg-sit .pg-lfn{animation:pg-swing 1.8s ease-in-out infinite}
.pg-sit .pg-lff{animation:pg-swing 1.8s ease-in-out infinite;animation-delay:-.9s}
@keyframes pg-swing{0%,100%{transform:rotate(24deg)}50%{transform:rotate(2deg)}}
.pg-sit.pg-gnd .pg-lfn,.pg-sit.pg-gnd .pg-lff{animation:none;transform:rotate(8deg)}
.pg-sit.pg-wave .pg-lfn{animation:pg-wave .5s ease-in-out infinite}
.pg-sit .pg-tail{animation-duration:3.6s}

/* dort : roulé en boule */
.pg-sleep .pg-rig{transform-origin:70px 100px;transform:translateY(3px) scale(1,.9)}
.pg-sleep .pg-leg,.pg-roll .pg-leg{opacity:0}
.pg-sleep .pg-head,.pg-roll .pg-head{animation:none;transform:translate(16px,10px) rotate(24deg)}
.pg-sleep .pg-tail,.pg-roll .pg-tail{animation:none;transform:translate(-22px,12px) rotate(-70deg)}
.pg-sleep .pg-bob{animation:pg-sleepb 4.5s ease-in-out infinite}
@keyframes pg-sleepb{0%,100%{transform:scale(1,1)}50%{transform:scale(1.03,1.07)}}
.pg-z{opacity:0;animation:pg-z 3s ease-in-out infinite}
@keyframes pg-z{
  0%{opacity:0;transform:translate(0,0) scale(.6)}
  30%{opacity:1}
  100%{opacity:0;transform:translate(8px,-14px) scale(1.15)}}

/* roule */
.pg-roll .pg-rig{transform-origin:70px 64px;animation:pg-spin .8s linear infinite}
@keyframes pg-spin{to{transform:rotate(-360deg)}}

/* saut / bond */
.pg-jump .pg-bob{transform-origin:70px 102px;animation:pg-stretch .65s ease-out 1}
@keyframes pg-stretch{
  0%{transform:scale(1.12,.84)}
  35%{transform:scale(.9,1.14)}
  100%{transform:scale(1,1)}}
.pg-jump .pg-lfn,.pg-jump .pg-lff,.pg-hop .pg-lfn,.pg-hop .pg-lff,.pg-happy .pg-lfn,.pg-happy .pg-lff,.pg-alert .pg-lfn,.pg-alert .pg-lff{transform:rotate(-35deg)}
.pg-jump .pg-lbn,.pg-jump .pg-lbf,.pg-hop .pg-lbn,.pg-hop .pg-lbf,.pg-happy .pg-lbn,.pg-happy .pg-lbf,.pg-alert .pg-lbn,.pg-alert .pg-lbf{transform:rotate(45deg)}
.pg-hop .pg-bob{transform-origin:70px 102px;animation:pg-hopb .65s ease-in-out 2}
.pg-happy .pg-bob,.pg-alert .pg-bob{transform-origin:70px 102px;animation:pg-hopb .75s ease-in-out infinite}
@keyframes pg-hopb{
  0%,100%{transform:translateY(0) scale(1.06,.92)}
  40%{transform:translateY(-24px) scale(.95,1.07)}
  70%{transform:translateY(0) scale(1.06,.92)}}
.pg-happy .pg-tail,.pg-alert .pg-tail{animation-duration:.3s}

/* regarde autour de lui */
.pg-lookp{transition:transform .2s}
.pg-look .pg-lookp{animation:pg-lookp 2s ease-in-out 1}
@keyframes pg-lookp{0%,100%{transform:translate(0,0)}25%{transform:translate(-2.8px,0)}62%{transform:translate(2.8px,-.6px)}}
.pg-look .pg-head{animation:pg-lookh 2s ease-in-out 1}
@keyframes pg-lookh{0%,100%{transform:rotate(0deg)}25%{transform:rotate(-5deg)}62%{transform:rotate(4deg)}}

/* réfléchit */
.pg-think .pg-head{animation:none;transform:rotate(-7deg)}
.pg-think .pg-lookp{transform:translate(1.2px,-2.4px)}
.pg-dot{animation:pg-dot 1.2s ease-in-out infinite}
@keyframes pg-dot{0%,100%{opacity:.25;transform:translateY(0)}50%{opacity:1;transform:translateY(-3px)}}

/* étincelles, "!" et erreur */
.pg-spark{transform-box:fill-box;transform-origin:center;animation:pg-spark 1.1s ease-in-out infinite}
@keyframes pg-spark{0%,100%{transform:scale(0) rotate(0deg);opacity:0}50%{transform:scale(1) rotate(45deg);opacity:1}}
.pg-excl{transform-box:fill-box;transform-origin:center;animation:pg-excl .6s ease-in-out infinite}
@keyframes pg-excl{0%,100%{transform:scale(1)}50%{transform:scale(1.25)}}
.pg-error .pg-svg{animation:pg-shake .4s ease-in-out 3}
@keyframes pg-shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-2px)}75%{transform:translateX(2px)}}
.pg-drop{animation:pg-drop 1.4s ease-in infinite}
@keyframes pg-drop{0%{opacity:0;transform:translateY(-3px)}40%{opacity:1}100%{opacity:0;transform:translateY(7px)}}

/* apparition + bulle de dialogue */
.pg-pop{transform-origin:50% 100%;animation:pg-pop .55s cubic-bezier(.3,1.6,.5,1) both}
@keyframes pg-pop{from{transform:scale(0)}to{transform:scale(1)}}
.pg-say{position:absolute;white-space:nowrap;padding:4px 10px;border-radius:12px;background:#fff;border:1px solid #E6E3D8;font:600 11px/1.3 system-ui,sans-serif;color:#0F0E0A;box-shadow:0 6px 16px -4px rgba(15,14,10,.25);animation:pg-sayin .28s cubic-bezier(.3,1.6,.5,1) both;pointer-events:none}
.pg-say-l{left:0;transform-origin:20% 100%}
.pg-say-r{right:0;transform-origin:80% 100%}
.pg-say-c{left:0;right:0;margin:auto;width:max-content}
@keyframes pg-sayin{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:scale(1)}}

@media (prefers-reduced-motion:reduce){
  .pg,.pg *{animation:none!important}
  .pg-mv,.pg-mvy{transition:none!important}
}
`;

function MascotStyles() {
  return <style>{MASCOT_CSS}</style>;
}

const PG_BODY =
'M36 68 C34 46 58 33 84 35 C108 37 122 54 113 76 C108 89 90 93 70 93 C50 93 37 84 36 68 Z';
const PG_HEAD =
'M54 49 C42 41 22 49 9 61 C4 65 5 70 11 71 C27 77 47 79 58 72 C63 63 61 54 54 49 Z';

function Leg({ cls, x, far }: {cls: string;x: number;far?: boolean;}) {
  const y = 83;
  return (
    <g className={`pg-leg ${cls}`} style={{ transformOrigin: `${x}px ${y}px` }}>
      <path d={`M${x} ${y} L${x} ${y + 12}`} stroke="#8A4E1F" strokeWidth="11.5" strokeLinecap="round" />
      <path d={`M${x} ${y} L${x} ${y + 12}`} stroke={far ? '#B77132' : '#D69A52'} strokeWidth="9" strokeLinecap="round" />
      <ellipse cx={x - 1.5} cy={y + 15} rx="6.4" ry="3.8" fill={far ? '#9B5A25' : '#E2A25B'} stroke="#8A4E1F" strokeWidth="1.1" />
      <path
        d={`M${x - 7} ${y + 14.5} l-2.4 1.6 M${x - 6} ${y + 17} l-2.2 2`}
        stroke="#4A2A14"
        strokeWidth="1.3"
        strokeLinecap="round" />
    </g>);
}

type SpriteProps = {
  pose: Mood;
  size: number;
  face?: 'l' | 'r';
  shadow?: boolean;
  track?: boolean;
  className?: string;
};

function Sprite({ pose, size, face = 'l', shadow = true, track = true, className = '' }: SpriteProps) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const gid = useRef('pg' + uid()).current;
  const faceRef = useRef(face);
  faceRef.current = face;

  // Les yeux suivent le curseur (variables CSS, aucun re-render React)
  useEffect(() => {
    if (!track) return;
    const el = rootRef.current;
    if (!el) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width * 0.3);
        const dy = e.clientY - (r.top + r.height * 0.5);
        const d = Math.hypot(dx, dy) || 1;
        const k = Math.min(1, d / 160);
        const s = faceRef.current === 'r' ? -1 : 1;
        el.style.setProperty('--px', String(s * (dx / d) * k * 2.4));
        el.style.setProperty('--py', String((dy / d) * k * 1.8));
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
    };
  }, [track]);

  const h = Math.round(size * 112 / 140);
  const sleeping = pose === 'sleep';
  const closed = sleeping || pose === 'roll';
  const happy = pose === 'happy' || pose === 'alert';

  return (
    <span
      ref={rootRef}
      className={`pg ${POSE_CLASS[pose]} ${className}`}
      style={{ width: size, height: h, transform: face === 'r' ? 'scaleX(-1)' : undefined }}
      aria-hidden>
      <svg className="pg-svg" width={size} height={h} viewBox="0 0 140 112">
        <defs>
          <linearGradient id={`${gid}b`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#F2B55A" />
            <stop offset=".55" stopColor="#D98A3A" />
            <stop offset="1" stopColor="#A9622A" />
          </linearGradient>
          <linearGradient id={`${gid}h`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FBE0AE" />
            <stop offset="1" stopColor="#E8B870" />
          </linearGradient>
          <linearGradient id={`${gid}t`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#E9A24B" />
            <stop offset="1" stopColor="#B7692B" />
          </linearGradient>
          <pattern id={`${gid}s`} width="16" height="12" patternUnits="userSpaceOnUse">
            <circle cx="0" cy="0" r="8" fill="none" stroke="#7A4318" strokeOpacity=".4" strokeWidth="1.3" />
            <circle cx="16" cy="0" r="8" fill="none" stroke="#7A4318" strokeOpacity=".4" strokeWidth="1.3" />
            <circle cx="8" cy="6" r="8" fill="none" stroke="#7A4318" strokeOpacity=".4" strokeWidth="1.3" />
            <circle cx="0" cy="12" r="8" fill="none" stroke="#7A4318" strokeOpacity=".4" strokeWidth="1.3" />
            <circle cx="16" cy="12" r="8" fill="none" stroke="#7A4318" strokeOpacity=".4" strokeWidth="1.3" />
          </pattern>
          <clipPath id={`${gid}c`}>
            <path d={PG_BODY} />
          </clipPath>
        </defs>

        {/* Ombre au sol */}
        {shadow &&
        <ellipse cx="70" cy="104" rx="40" ry="4" fill="#0F0E0A" opacity=".16" />
        }

        <g className="pg-bob">
          <g className="pg-rig">
            {/* Pattes du fond */}
            <Leg cls="pg-lbf" x={86} far />
            <Leg cls="pg-lff" x={64} far />

            {/* Queue */}
            <g className="pg-tail">
              <path
                d="M104 74 C120 80 136 66 132 46 C130 36 121 37 123 47 C125 58 114 62 102 60 Z"
                fill={`url(#${gid}t)`}
                stroke="#8A4E1F"
                strokeWidth="1.2"
                strokeLinejoin="round" />
              <path
                d="M118 58 Q124 56 126 50 M122 66 Q130 62 131 54"
                stroke="#7A4318"
                strokeOpacity=".4"
                fill="none"
                strokeLinecap="round" />
            </g>

            {/* Corps */}
            <path d={PG_BODY} fill={`url(#${gid}b)`} stroke="#8A4E1F" strokeWidth="1.4" strokeLinejoin="round" />
            <g clipPath={`url(#${gid}c)`}>
              <rect x="30" y="30" width="95" height="68" fill={`url(#${gid}s)`} />
              <ellipse cx="82" cy="44" rx="26" ry="7" fill="#fff" opacity=".2" />
              <path d="M36 84 C56 96 100 98 116 80 L116 100 L36 100 Z" fill="#F7DDAA" opacity=".92" />
            </g>

            {/* Tête */}
            <g className="pg-head">
              <path d={PG_HEAD} fill={`url(#${gid}h)`} stroke="#8A4E1F" strokeWidth="1.4" strokeLinejoin="round" />
              <ellipse cx="50" cy="50" rx="3.6" ry="4.6" fill="#E2A25B" stroke="#8A4E1F" strokeWidth="1.1" />
              <ellipse cx="8.5" cy="65" rx="3.4" ry="2.8" fill="#4A2A14" />
              <circle cx="7.6" cy="64" r=".9" fill="#fff" opacity=".7" />
              <circle cx="40" cy="67" r="4.6" fill="#FF7F9A" opacity=".5" />

              {/* Yeux */}
              {closed ?
              <path d="M25 58 Q31 63 37 58" fill="none" stroke="#4A2A14" strokeWidth="1.8" strokeLinecap="round" /> :
              happy ?
              <path d="M25 59 Q31 51 37 59" fill="none" stroke="#4A2A14" strokeWidth="1.8" strokeLinecap="round" /> :
              <g className="pg-eye">
                  <circle cx="31" cy="57" r="6.6" fill="#fff" stroke="#4A2A14" strokeWidth="1.3" />
                  <g className="pg-pupil">
                    <g className="pg-lookp">
                      <circle cx="31.6" cy="58" r="3.6" fill="#2B1A0E" />
                      <circle cx="33" cy="56.4" r="1.2" fill="#fff" />
                    </g>
                  </g>
                </g>
              }

              {/* Bouche */}
              {happy ?
              <>
                  <path d="M16 68 Q22 78 30 68 Z" fill="#7A2E2E" stroke="#4A2A14" strokeWidth="1.3" strokeLinejoin="round" />
                  <ellipse cx="23" cy="73" rx="3" ry="1.8" fill="#FF8FA3" />
                </> :
              pose === 'think' ?
              <path d="M17 70 L27 70" stroke="#4A2A14" strokeWidth="1.6" strokeLinecap="round" /> :
              closed ?
              <path d="M18 70 Q22 71.5 27 70" fill="none" stroke="#4A2A14" strokeWidth="1.5" strokeLinecap="round" /> :
              pose === 'error' ?
              <path d="M16 72 Q22 66 29 72" fill="none" stroke="#4A2A14" strokeWidth="1.6" strokeLinecap="round" /> :
              <path d="M17 68 Q22 72 28 68" fill="none" stroke="#4A2A14" strokeWidth="1.6" strokeLinecap="round" />
              }
            </g>

            {/* Écharpe */}
            <path
              d="M52 72 C60 80 70 76 74 66 L79 72 C74 86 60 90 50 82 Z"
              fill="#2FB6A6"
              stroke="#17796D"
              strokeWidth="1.2"
              strokeLinejoin="round" />
            <path d="M66 84 L64 96 L72 93 L72 83 Z" fill="#26A091" stroke="#17796D" strokeWidth="1.2" strokeLinejoin="round" />

            {/* Pattes de devant / arrière (premier plan) */}
            <Leg cls="pg-lbn" x={98} />
            <Leg cls="pg-lfn" x={52} />
          </g>
        </g>

        {/* Extras selon l'état */}
        {sleeping &&
        <g>
            <text className="pg-z" x="14" y="40" fontSize="12" fontWeight="800" fill="#6B5A2A" fontFamily="ui-monospace,monospace">z</text>
            <text className="pg-z" style={{ animationDelay: '1s' }} x="24" y="30" fontSize="9" fontWeight="800" fill="#6B5A2A" fontFamily="ui-monospace,monospace">z</text>
          </g>
        }
        {pose === 'think' &&
        <g>
            <circle className="pg-dot" cx="20" cy="34" r="2.6" fill="#F5C518" stroke="#B88800" strokeWidth=".8" />
            <circle className="pg-dot" style={{ animationDelay: '.2s' }} cx="31" cy="28" r="2.6" fill="#F5C518" stroke="#B88800" strokeWidth=".8" />
            <circle className="pg-dot" style={{ animationDelay: '.4s' }} cx="44" cy="26" r="2.6" fill="#F5C518" stroke="#B88800" strokeWidth=".8" />
          </g>
        }
        {pose === 'happy' &&
        <g fill="#F5C518" stroke="#B88800" strokeWidth=".6">
            <g transform="translate(14 38) scale(1.4)">
              <path className="pg-spark" d="M0 -5 L1.4 -1.4 L5 0 L1.4 1.4 L0 5 L-1.4 1.4 L-5 0 L-1.4 -1.4Z" />
            </g>
            <g transform="translate(70 22) scale(1.2)">
              <path className="pg-spark" style={{ animationDelay: '.3s' }} d="M0 -5 L1.4 -1.4 L5 0 L1.4 1.4 L0 5 L-1.4 1.4 L-5 0 L-1.4 -1.4Z" />
            </g>
            <g transform="translate(112 34) scale(1.5)">
              <path className="pg-spark" style={{ animationDelay: '.6s' }} d="M0 -5 L1.4 -1.4 L5 0 L1.4 1.4 L0 5 L-1.4 1.4 L-5 0 L-1.4 -1.4Z" />
            </g>
          </g>
        }
        {pose === 'alert' &&
        <g>
            <circle className="pg-excl" cx="30" cy="26" r="8" fill="#EF4444" stroke="#B91C1C" strokeWidth="1" />
            <text x="30" y="30.5" textAnchor="middle" fontSize="12" fontWeight="900" fill="#fff" fontFamily="system-ui,sans-serif">!</text>
          </g>
        }
        {pose === 'error' &&
        <path className="pg-drop" d="M24 40 Q28 46 24 49 Q20 46 24 40 Z" fill="#6EC8F5" stroke="#2C8FC4" strokeWidth=".8" />
        }
      </svg>
    </span>);
}

/* ── Le cerveau de Pango ─────────────────────────────────────────── */

type Perch = {standX: number;sitX: number;sitY: number;};

type CritterProps = {
  stageW: number;
  size: number;
  minX: number;
  maxX: number;
  perch?: Perch;
  hideX?: number;
  force?: 'think' | 'happy' | 'error' | 'alert' | 'greet' | null;
  night?: boolean;
  lines?: string[];
  track?: boolean;
};

const Critter = React.memo(function Critter({
  stageW, size, minX, maxX, perch, hideX,
  force = null, night = false, lines = [], track = true
}: CritterProps) {
  const spriteH = Math.round(size * 112 / 140);
  const init = useRef(minX + Math.round((maxX - minX) * 0.4)).current;

  const [x, setX] = useState(init);
  const [y, setY] = useState(0);
  const [face, setFace] = useState<'l' | 'r'>('l');
  const [pose, setPose] = useState<Mood>('idle');
  const [behind, setBehind] = useState(false);
  const [say, setSay] = useState<string | null>(null);
  const [mv, setMv] = useState({ xd: 0, xe: 'linear', yd: 0, ye: 'ease' });
  const [poke, setPoke] = useState(0);

  const pos = useRef({ x: init, y: 0 });
  const faceRef = useRef<'l' | 'r'>('l');
  const moverRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const handled = useRef(0);
  const nightDone = useRef(false);
  const sayTimer = useRef<any>(null);
  const cfg = useRef({ minX, maxX, perch, hideX, lines, night });
  cfg.current = { minX, maxX, perch, hideX, lines, night };

  useEffect(() => () => clearTimeout(sayTimer.current), []);

  useEffect(() => {
    const timers: any[] = [];
    const wait = (ms: number) =>
    new Promise<void>((res) => {timers.push(setTimeout(res, ms));});
    const c = () => cfg.current;
    const rnd = (a: number, b: number) => a + Math.random() * (b - a);
    function pick<T>(arr: T[]): T {return arr[Math.floor(Math.random() * arr.length)];}

    const speak = (t: string, ms = 2400) => {
      setSay(t);
      clearTimeout(sayTimer.current);
      sayTimer.current = setTimeout(() => setSay(null), ms);
    };
    const turn = (f: 'l' | 'r') => {faceRef.current = f;setFace(f);};
    const curX = () => {
      const r = moverRef.current;
      const s = stageRef.current;
      if (r && s) return r.getBoundingClientRect().left - s.getBoundingClientRect().left;
      return pos.current.x;
    };
    const moveX = (tx: number, d: number, ease: string) => {
      setMv((m) => ({ ...m, xd: d, xe: ease }));
      setX(tx);
      pos.current.x = tx;
    };

    /* ── Déplacements ── */
    const walkTo = async (tx: number, run = false) => {
      const from = curX();
      const dist = Math.abs(tx - from);
      if (dist < 3) return;
      turn(tx < from ? 'l' : 'r');
      const d = Math.round(dist / (run ? 175 : 62) * 1000);
      setPose(run ? 'run' : 'walk');
      moveX(tx, d, 'linear');
      await wait(d);
      setPose('idle');
    };

    const jumpTo = async (tx: number, ty: number) => {
      turn(tx < curX() ? 'l' : 'r');
      setPose('jump');
      setMv({ xd: 640, xe: 'cubic-bezier(.35,.05,.45,1)', yd: 640, ye: 'cubic-bezier(.25,1.8,.5,1)' });
      setX(tx);
      setY(ty);
      pos.current = { x: tx, y: ty };
      await wait(680);
      setPose('idle');
    };

    const dropTo = async (tx: number) => {
      turn(tx < curX() ? 'l' : 'r');
      setPose('jump');
      const y0 = pos.current.y;
      setMv({ xd: 220, xe: 'ease-out', yd: 220, ye: 'ease-out' });
      setY(y0 + 14);
      setX((curX() + tx) / 2);
      await wait(230);
      setMv({ xd: 320, xe: 'ease-in', yd: 320, ye: 'cubic-bezier(.55,0,1,.7)' });
      setY(0);
      setX(tx);
      pos.current = { x: tx, y: 0 };
      await wait(340);
      setPose('idle');
    };

    const rollTo = async (tx: number) => {
      const cur = curX();
      const dist = Math.abs(tx - cur);
      if (dist < 20) {
        setPose('hop');
        await wait(1300);
        setPose('idle');
        return;
      }
      turn(tx < cur ? 'l' : 'r');
      setPose('roll');
      const d = Math.round(dist / 190 * 1000) + 150;
      moveX(tx, d, 'ease-in-out');
      await wait(d);
      setPose('idle');
    };

    /* ── Perchoir (sur la bulle de chat) ── */
    const climb = async () => {
      const p = c().perch;
      if (!p || pos.current.y > 0) return;
      await walkTo(p.standX, Math.random() < 0.4);
      await wait(180);
      await jumpTo(p.sitX, p.sitY);
      turn('l');
      setPose('sit');
    };
    const descend = async () => {
      const p = c().perch;
      if (!p || pos.current.y === 0) return;
      await dropTo(p.standX - 8);
    };

    const sitFor = async (total: number, base: Mood = 'sit') => {
      setPose(base);
      let t = 0;
      while (t < total) {
        const d = rnd(1600, 3200);
        await wait(d);
        t += d;
        const r = Math.random();
        if (r < 0.28) {
          speak(pick(c().lines.length ? c().lines : ['…']));
        } else if (r < 0.5) {
          setPose(base === 'sit' ? 'sitwave' : 'wave');
          await wait(1800);
          t += 1800;
          setPose(base);
        } else if (r < 0.7) {
          setPose(base === 'sit' ? 'sitlook' : 'look');
          await wait(2000);
          t += 2000;
          setPose(base);
        }
      }
    };

    const sleepFor = async (ms: number) => {
      setPose('sleep');
      await wait(ms);
      setPose('look');
      await wait(1400);
      setPose(pos.current.y > 0 ? 'sit' : 'idle');
    };

    /* ── Actions au sol ── */
    const stroll = async () => {
      const { minX: a, maxX: b } = c();
      let tx = rnd(a, b);
      const cur = curX();
      if (Math.abs(tx - cur) < 40) {
        tx = cur < (a + b) / 2 ? Math.min(b, cur + rnd(50, 120)) : Math.max(a, cur - rnd(50, 120));
      }
      if (Math.random() < 0.3 && c().lines.length) speak(pick(c().lines));
      await walkTo(tx, Math.random() < 0.2);
      await wait(rnd(500, 1500));
    };
    const lookAround = async () => {setPose('look');await wait(2100);setPose('idle');};
    const waveAct = async () => {setPose('wave');await wait(2000);setPose('idle');};
    const hopAct = async () => {setPose('hop');await wait(1400);setPose('idle');};
    const rollAct = async () => {
      const { minX: a, maxX: b } = c();
      const cur = curX();
      const tx = cur > (a + b) / 2 ?
      Math.max(a, cur - rnd(70, 160)) :
      Math.min(b, cur + rnd(70, 160));
      await rollTo(tx);
    };
    const sitGround = async () => {await sitFor(rnd(3500, 7000), 'sitg');setPose('idle');};
    const sleepGround = async () => {await sleepFor(rnd(8000, 14000));};

    /* ── Actions autour de la bulle ── */
    const climbAndSit = async () => {await climb();await sitFor(rnd(4000, 8000));};
    const sleepOnTop = async () => {
      await climb();
      await sleepFor(rnd(9000, 16000));
      if (Math.random() < 0.5) await descend();
    };
    const hideSeek = async () => {
      const p = c().perch;
      const hx = c().hideX;
      if (!p || hx == null) return;
      await walkTo(p.standX - 10);
      setBehind(true);
      await walkTo(hx);
      setPose('look');
      await wait(1700);
      turn('l');
      speak('Coucou !', 1600);
      setPose('hop');
      await wait(900);
      setBehind(false);
      await walkTo(p.standX - 70, true);
      setPose('wave');
      await wait(1300);
      setPose('idle');
    };
    const orbit = async () => {
      const p = c().perch;
      const hx = c().hideX;
      if (!p || hx == null) return;
      await climb();
      await wait(700);
      setBehind(true);
      await dropTo(hx);
      await wait(800);
      turn('l');
      setBehind(false);
      await rollTo(Math.max(c().minX, p.standX - 110));
    };

    const tickle = async () => {
      speak(pick(['Hihi !', 'Chatouilles !', 'Hé hé !', 'Waaah !']), 1600);
      if (pos.current.y > 0) {
        setPose('happy');
        await wait(1700);
        setPose('sit');
      } else {
        const { minX: a, maxX: b } = c();
        const cur = curX();
        const dir = cur > (a + b) / 2 ? -1 : 1;
        await rollTo(Math.max(a, Math.min(b, cur + dir * rnd(60, 110))));
      }
    };

    /* ── États forcés (survol, message non lu, IA qui réfléchit…) ── */
    const forced = async () => {
      const p = c().perch;
      if (force === 'greet' && p) {
        if (pos.current.y === 0) {
          speak('Salut !', 1800);
          await walkTo(p.standX, true);
          await wait(120);
          await jumpTo(p.sitX, p.sitY);
        }
        turn('l');
        for (;;) {
          setPose('sitwave');
          await wait(1800);
          setPose('sit');
          await wait(2200);
        }
      }
      if (force === 'alert' && p) {
        await climb();
        speak('Nouveau message !', 3200);
        setPose('alert');
        await wait(1e9);
      }
      if (force === 'think') {
        speak('Hmm…', 1800);
        for (;;) {
          const { minX: a, maxX: b } = c();
          const mid = (a + b) / 2;
          await walkTo(Math.max(a, Math.min(b, mid + rnd(-90, 90))));
          setPose('think');
          await wait(rnd(1500, 2600));
        }
      }
      if (force === 'happy') {
        setPose('happy');
        speak(pick(['Voilà !', 'Et hop !', 'Tadam !']), 2000);
        await wait(2200);
        setPose(pos.current.y > 0 ? 'sit' : 'idle');
      }
      if (force === 'error') {
        setPose('error');
        speak('Oups…', 2200);
        await wait(2600);
        setPose(pos.current.y > 0 ? 'sit' : 'idle');
      }
    };

    /* ── La vie de tous les jours ── */
    const wpick = (arr: [() => Promise<void>, number][]) => {
      const tot = arr.reduce((s, a) => s + a[1], 0);
      let r = Math.random() * tot;
      for (const [f, w] of arr) {
        r -= w;
        if (r <= 0) return f;
      }
      return arr[0][0];
    };

    const life = async () => {
      if (c().night && c().perch && !nightDone.current) {
        nightDone.current = true;
        await sleepOnTop();
      }
      for (;;) {
        const { perch: p, hideX: hx, night: nt } = c();
        if (pos.current.y > 0) {
          const r = Math.random();
          if (r < 0.55) await sitFor(rnd(4000, 8000));else
          if (r < 0.7) await sleepFor(rnd(8000, 14000));else
          await descend();
          continue;
        }
        const w: [() => Promise<void>, number][] = [
        [stroll, 4], [lookAround, 1.5], [waveAct, 1], [hopAct, 1.2], [rollAct, 1], [sitGround, 1.4]];
        if (p) {
          w.push([climbAndSit, 3], [sleepOnTop, nt ? 7 : 1.2]);
          if (hx != null) w.push([hideSeek, 1.2], [orbit, 1.2]);
        } else {
          w.push([sleepGround, nt ? 6 : 0.8]);
        }
        await wpick(w)();
      }
    };

    const run = async () => {
      setBehind(false);
      if (poke !== handled.current) {
        handled.current = poke;
        await tickle();
      }
      if (force) await forced();
      await life();
    };
    run();

    return () => {timers.forEach(clearTimeout);};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [force, night, poke]);

  const align: 'l' | 'r' | 'c' = x < 70 ? 'l' : x > stageW - size - 60 ? 'r' : 'c';

  return (
    <div
      ref={stageRef}
      className="absolute start-0 bottom-0 pointer-events-none"
      style={{ width: stageW, height: 0 }}>
      <div
        ref={moverRef}
        className="pg-mv absolute start-0"
        style={{
          bottom: -3,
          width: size,
          height: spriteH,
          zIndex: behind ? 1 : 3,
          transform: `translateX(${x}px)`,
          transition: `transform ${mv.xd}ms ${mv.xe}`
        }}>
        <div
          className="pg-mvy relative"
          style={{
            width: size,
            height: spriteH,
            transform: `translateY(${-y}px)`,
            transition: `transform ${mv.yd}ms ${mv.ye}`
          }}>
          {say &&
          <span key={say} className={`pg-say pg-say-${align}`} style={{ bottom: spriteH + 4 }}>
              {say}
            </span>
          }
          <div className="pg-pop">
            <button
              type="button"
              tabIndex={-1}
              onClick={() => setPoke((p) => p + 1)}
              className="pointer-events-auto block cursor-pointer focus:outline-none"
              aria-label={tt("Chatouiller la mascotte")}>
              <Sprite pose={pose} size={size} face={face} shadow={y === 0} track={track} />
            </button>
          </div>
        </div>
      </div>
    </div>);
});

/* ─────────────────────────────────────────────────────────────────────
   Launcher bubble (l'icône de chat) + Pango qui vit autour
   ───────────────────────────────────────────────────────────────────── */

const L_STAGE_W = 330;
const L_BUBBLE = 56;
const L_SIZE = 76;
const L_BUBBLE_LEFT = L_STAGE_W - L_BUBBLE;
const L_PERCH: Perch = {
  standX: L_BUBBLE_LEFT - L_SIZE - 4,
  sitX: L_BUBBLE_LEFT + L_BUBBLE / 2 - L_SIZE / 2,
  sitY: L_BUBBLE - 6
};
const L_HIDE_X = L_BUBBLE_LEFT - 30;
const LAUNCHER_LINES = [
'Salut ! 👋',
'Besoin d\'un coup de main ?',
'Psst… par ici !',
'Je garde la boutique 🐾',
'Une question ?'];

const PANEL_LINES = [
'Je suis là 🐾',
'On y va ?',
'Pose-moi une question !',
'Hihi'];

function Launcher({
  onClick,
  hasUnread
}: {onClick: () => void;hasUnread: boolean;}) {
  const [hovered, setHovered] = useState(false);
  const force = hasUnread ? 'alert' : hovered ? 'greet' : null;

  return (
    <div
      className="fixed bottom-6 end-6 z-[9998] pointer-events-none"
      style={{ width: L_STAGE_W, height: L_BUBBLE }}>
      <Critter
        stageW={L_STAGE_W}
        size={L_SIZE}
        minX={4}
        maxX={L_PERCH.standX}
        perch={L_PERCH}
        hideX={L_HIDE_X}
        force={force}
        night={isNightNow()}
        lines={LAUNCHER_LINES} />

      <button
        onClick={onClick}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        className="group absolute bottom-0 end-0 z-[2] pointer-events-auto h-14 w-14 rounded-full flex items-center justify-center text-ink-900 border border-accent-600 transition-all duration-200 hover:scale-105 active:scale-95"
        style={{
          background: 'linear-gradient(180deg, #FFE26B 0%, #F5C518 100%)',
          boxShadow:
          '0 1px 0 0 rgb(184 136 0 / 0.6), inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 12px 28px -6px rgba(245,197,24,0.6)'
        }}
        aria-label={tt("Ouvrir l'assistant IA")}
        title={tt("Assistant IA — Ctrl+Shift+A")}>
        <MessageSquare className="h-6 w-6" strokeWidth={2.4} />
        {hasUnread &&
        <span className="absolute -top-1 -end-1 h-3.5 w-3.5 rounded-full bg-ink-900 border-2 border-accent-300 animate-pulse" />
        }
        <span
          className="pointer-events-none absolute end-full me-3 px-2.5 py-1 rounded-md text-[11px] font-semibold text-white bg-ink-900 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-raise"
          style={{
            boxShadow: '0 4px 12px -2px rgba(15,14,10,0.3)'
          }}>{tt("Assistant IA")}<kbd className="ms-1.5 px-1 py-0.5 rounded bg-ink-700 text-[9px] font-mono">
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
      className="group relative flex items-center gap-2 ps-1 pe-2 py-1 bg-white border border-ink-200 rounded-md shadow-flat max-w-[200px]"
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
        aria-label={tt("Retirer le fichier")}>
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
                  className="px-2.5 py-1.5 text-start align-top font-semibold text-ink-900 border-b border-accent-600 whitespace-pre-line"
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
          className="ps-2.5 border-s-[3px] border-accent-500 text-ink-700 italic whitespace-pre-line">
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
        <ul key={`u${key++}`} className="space-y-0.5 ps-1">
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
        <ol key={`o${key++}`} className="space-y-0.5 ps-1">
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
          className={`relative w-full px-3.5 py-2.5 text-[13.5px] leading-relaxed shadow-flat ${isUser ? 'text-ink-900 rounded-2xl rounded-se-md pe-4' : 'text-ink-900 bg-white border border-ink-200 rounded-2xl rounded-ss-md ps-4'}`}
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
            className={`absolute top-2 bottom-2 w-[3px] rounded-e-sm ${isUser ? 'end-0 rounded-s-sm rounded-e-none' : 'start-0'}`}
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
          className="mt-2 flex items-center gap-2 rounded-lg border border-accent-600 bg-white px-3 py-2 text-start text-xs font-semibold text-ink-900 shadow-flat transition hover:bg-accent-50 hover:shadow-raise">
            <Download className="h-4 w-4 text-accent-700" />
            <span className="min-w-0 truncate">{tt("Télécharger {{filename}}", { filename: msg.document.filename })}</span>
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
      <div className="bg-white border border-ink-200 rounded-2xl rounded-ss-md shadow-flat px-4 py-3 flex items-center gap-1.5">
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
  const stripRef = useRef<HTMLDivElement>(null);
  const [stripW, setStripW] = useState(360);
  const [celebrate, setCelebrate] = useState(false);
  const prevLen = useRef(messages.length);

  useEffect(() => {
    const el = stripRef.current;
    if (!el) return;
    const update = () => setStripW(el.clientWidth || 360);
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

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
      setError(tt("Maximum {{MAX_FILES}} fichiers.", { MAX_FILES }));
      return;
    }
    const toProcess = arr.slice(0, slots);
    if (arr.length > slots) {
      setError(
        tt("Seuls {{slots}} fichier(s) supplémentaires acceptés (max {{MAX_FILES}}).", { slots, MAX_FILES })
      );
    }
    const next: Attachment[] = [];
    for (const f of toProcess) {
      if (f.size > MAX_FILE_SIZE) {
        setError(tt("« {{name}} » dépasse {{formatBytes}}.", { name: f.name, formatBytes: formatBytes(MAX_FILE_SIZE) }));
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
      className={`fixed z-[9999] animate-slide-in-br flex flex-col bg-paper border border-ink-200 overflow-hidden ${isSide ? 'top-0 end-0 bottom-0 w-full rounded-none border-y-0 border-e-0' : 'bottom-6 end-2 start-2 sm:start-auto sm:end-6 h-[calc(100vh-3rem)] sm:h-auto rounded-2xl'}`}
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
      aria-label={tt("Assistant IA")}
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
          className="absolute start-0 top-0 bottom-0 w-2 z-40 cursor-ew-resize hover:bg-accent-300/40"
          title={tt("Redimensionner la largeur")}
          aria-hidden />

          {!isSide &&
        <>
              <div
            onPointerDown={(e) => onResizeStart(e, 'n')}
            onPointerMove={onResizeMove}
            onPointerUp={onResizeEnd}
            onPointerCancel={onResizeEnd}
            className="absolute top-0 start-0 end-0 h-2 z-40 cursor-ns-resize hover:bg-accent-300/40"
            title={tt("Redimensionner la hauteur")}
            aria-hidden />

              <div
            onPointerDown={(e) => onResizeStart(e, 'nw')}
            onPointerMove={onResizeMove}
            onPointerUp={onResizeEnd}
            onPointerCancel={onResizeEnd}
            className="absolute top-0 start-0 h-4 w-4 z-40 cursor-nwse-resize"
            title={tt("Redimensionner")}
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
            <Sprite pose="happy" size={96} track={false} />
            <Paperclip className="h-6 w-6 text-accent-700 mx-auto mt-1 mb-1" />
            <div className="font-display text-xl text-ink-900">{tt("Déposez vos fichiers")}</div>
            <div className="text-xs text-ink-500 mt-1">{tt("Images, PDFs, documents… jusqu'à {{formatBytes}}", { formatBytes: formatBytes(MAX_FILE_SIZE) })}</div>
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
        <div
          className="h-9 w-9 rounded-md flex items-center justify-center text-ink-900 border border-accent-600 shrink-0"
          style={{
            background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
            boxShadow:
            '0 1px 0 0 rgb(184 136 0 / 0.5), inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 2px 8px -2px rgb(245 197 24 / 0.5)'
          }}>
          <Sparkles className="h-4 w-4" strokeWidth={2.4} />
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-ink-500">{tt("Assistant")}</div>
          <div className="font-display text-lg text-ink-900 leading-none truncate">{tt("Aide IA")}</div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={onClear}
            className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100 transition-colors"
            title={tt("Effacer la conversation")}
            aria-label={tt("Effacer")}>
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          <ConfigIA />
          <button
            onClick={onToggleDock}
            className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100 transition-colors"
            title={
            isSide ? tt("Vue flottante") : tt("Ancrer à droite (décaler la page)")
            }
            aria-label={tt("Changer la disposition")}>
            {isSide ?
            <Minimize2 className="h-3.5 w-3.5" /> :
            <Maximize2 className="h-3.5 w-3.5" />
            }
          </button>
          <button
            onClick={onMinimize}
            className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100 transition-colors"
            title={tt("Réduire")}
            aria-label={tt("Réduire")}>
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={onClose}
            className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100 transition-colors"
            title={tt("Fermer (Échap)")}
            aria-label={tt("Fermer")}>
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
            <div
            className="h-14 w-14 rounded-2xl flex items-center justify-center text-ink-900 border border-accent-600 mb-4"
            style={{
              background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
              boxShadow:
              '0 1px 0 0 rgb(184 136 0 / 0.5), inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 8px 22px -6px rgb(245 197 24 / 0.6)'
            }}>
              <Sparkles className="h-6 w-6" strokeWidth={2.2} />
            </div>
            <div className="font-display text-2xl text-ink-900 leading-tight">{tt("Bonjour 👋")}</div>
            <p className="mt-1.5 text-sm text-ink-500 max-w-[260px]">{tt("Posez-moi une question, joignez un fichier, ou explorez une idée.")}</p>
            <div className="mt-5 grid grid-cols-2 gap-2 w-full max-w-[280px]">
              {SUGGESTIONS.map((s) =>
            <button
              key={s}
              onClick={() => onSend(s, [])}
              className="text-start px-3 py-2 text-[12px] font-medium text-ink-700 bg-white border border-ink-200 rounded-md shadow-flat hover:border-accent-400 hover:bg-accent-50 hover:text-ink-900 transition-all">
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

      {/* Bande de sol : Pango se balade ici */}
      <div
        ref={stripRef}
        className="relative z-10 shrink-0 h-8 pointer-events-none"
        aria-hidden>
        <Critter
          stageW={stripW}
          size={54}
          minX={6}
          maxX={Math.max(12, stripW - 54 - 6)}
          force={panelForce}
          night={isNightNow()}
          lines={PANEL_LINES} />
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
            className="ms-auto text-red-500 hover:text-red-700"
            aria-label={tt("Fermer l'erreur")}>
              <X className="h-3 w-3" />
            </button>
          </div>
        }

        <div className="relative flex items-end gap-1 bg-white border border-ink-200 rounded-xl shadow-flat focus-within:border-accent-500 focus-within:shadow-focus transition-all">
          {/* Attach button */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="m-1.5 h-9 w-9 shrink-0 rounded-lg flex items-center justify-center text-ink-600 hover:text-ink-900 hover:bg-ink-100 transition-colors"
            title={tt("Joindre un fichier")}
            aria-label={tt("Joindre un fichier")}>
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
            placeholder={tt("Écrivez un message ou déposez un fichier…")}
            className="flex-1 min-w-0 resize-none bg-transparent py-2.5 pe-2 text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none max-h-[140px] min-h-[40px] leading-relaxed"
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
            aria-label={tt("Envoyer")}>
            <Send className="h-4 w-4" strokeWidth={2.4} />
          </button>
        </div>

        <div className="mt-2 px-1 flex items-center justify-between text-[10px] font-mono text-ink-400 uppercase tracking-[0.12em] gap-2">
          <span className="inline-flex items-center gap-1 truncate">
            <CornerDownLeft className="h-3 w-3 shrink-0" />
            <span className="truncate">{tt("Entrée pour envoyer · Maj+Entrée pour saut de ligne")}</span>
          </span>
          <span className="inline-flex items-center gap-1 shrink-0">
            <Command className="h-3 w-3" />{" "}{tt("⇧A")}</span>
        </div>
      </div>
    </div>);
}

/* ─────────────────────────────────────────────────────────────────────
   Minimized pill (Pango est assis dessus)
   ───────────────────────────────────────────────────────────────────── */

function PillBuddy({ unread }: {unread: number;}) {
  const [pose, setPose] = useState<Mood>('sit');
  useEffect(() => {
    if (unread > 0) {
      setPose('alert');
      return;
    }
    setPose('sit');
    const id = setInterval(() => {
      const r = Math.random();
      setPose(r < 0.35 ? 'sitwave' : r < 0.7 ? 'sitlook' : 'sit');
    }, 3600);
    return () => clearInterval(id);
  }, [unread]);
  return (
    <span className="pointer-events-none absolute end-5 bottom-full -mb-[6px]">
      <Sprite pose={pose} size={56} shadow={false} />
    </span>);
}

function MinimizedPill({
  onClick,
  unread
}: {onClick: () => void;unread: number;}) {
  return (
    <button
      onClick={onClick}
      className="fixed bottom-6 end-6 z-[9998] h-12 ps-2 pe-4 rounded-full inline-flex items-center gap-2.5 bg-white border border-ink-200 text-ink-900 transition-all duration-200 hover:border-accent-400 hover:shadow-raise-lg animate-slide-in-br"
      style={{
        boxShadow:
        '0 1px 0 0 rgb(15 14 10 / 0.06), 0 12px 28px -8px rgba(15,14,10,0.25), inset 0 1px 0 0 rgba(255,255,255,0.7)'
      }}
      aria-label={tt("Reprendre la conversation")}>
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
      <span className="text-sm font-semibold">{tt("Assistant IA")}</span>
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