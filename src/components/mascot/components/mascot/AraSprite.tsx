import React, { useEffect, useRef } from 'react';
import type { Facing, Mood } from '../../types/mascot';

/* ─────────────────────────────────────────────────────────────────────
   Rubi — ara à front rouge (Ara rubrogenys)
   Style vectoriel plat : aplats nets, ombrage en paliers, sans contour.
   viewBox 120×130, pieds au sol à y≈120.
   ───────────────────────────────────────────────────────────────────── */

type AraSpriteProps = {
  pose: Mood;
  size: number;
  face?: Facing;
  shadow?: boolean;
  track?: boolean;
  className?: string;
};

export const ARA_RATIO = 130 / 120;

const C = {
  g1: '#7BC043',
  g2: '#4E9A2F',
  g3: '#2F6E22',
  gShade: '#3E8428',
  belly: '#A6CF4F',
  bellyLine: '#86B83F',
  red: '#E5322D',
  redLight: '#FF7A6E',
  redDark: '#B81F22',
  orange: '#F47A2A',
  thigh: '#E0582A',
  blue: '#2C6BE0',
  blueDark: '#1C4BA8',
  teal: '#1FA3B8',
  beak: '#262630',
  beakLow: '#3B3B48',
  beakHi: '#62627A',
  skin: '#F8E3D6',
  skinLine: '#E4C4B0',
  iris: '#FFF3CC',
  pupil: '#16161C',
  feet: '#8A919C',
  feetDark: '#5E6571',
  yellow: '#FFD23F'
};

const BODY = 'M46 52 C36 66 38 92 48 106 C54 114 72 116 80 106 C88 96 88 72 80 58 C72 46 54 42 46 52 Z';
const WING_FOLD = 'M62 54 C76 48 88 60 88 78 C88 94 85 106 80 118 C72 108 64 94 60 80 C57 70 57 60 62 54 Z';
const WING_OPEN =
'M60 64 C62 44 78 24 102 10 C104 14 102 18 99 21 C106 19 110 21 113 24 C107 28 103 30 99 32 C106 32 110 35 112 39 C104 41 99 43 95 45 C100 47 103 50 103 53 C94 55 82 59 72 70 Z';
const TAIL_TOP = 'M60 92 C70 104 86 118 104 128 C108 126 108 120 102 114 C92 104 82 96 74 90 Z';
const TAIL_UNDER = 'M58 96 C66 108 82 122 98 130 C100 128 100 126 98 124 C86 114 74 104 64 94 Z';
const STAR = 'M0 -5 L1.4 -1.4 L5 0 L1.4 1.4 L0 5 L-1.4 1.4 L-5 0 L-1.4 -1.4Z';

const FEATHERS = [
{ fx: '-30px', fy: '-16px', fr: '-140deg', fill: C.g1 },
{ fx: '28px', fy: '-22px', fr: '160deg', fill: C.red },
{ fx: '-18px', fy: '-32px', fr: '90deg', fill: C.blue },
{ fx: '34px', fy: '4px', fr: '-80deg', fill: C.g2 },
{ fx: '-34px', fy: '8px', fr: '120deg', fill: C.orange }];


function uid() {
  return Math.random().toString(36).slice(2, 10);
}

export function AraSprite({ pose, size, face = 'l', shadow = true, track = true, className = '' }: AraSpriteProps) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const gid = useRef('ar' + uid()).current;
  const faceRef = useRef(face);
  faceRef.current = face;

  // Les yeux suivent le curseur (variables CSS, aucun re-render)
  useEffect(() => {
    if (!track) return;
    const el = rootRef.current;
    if (!el) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const ex = faceRef.current === 'r' ? r.width * (1 - 44 / 120) : r.width * (44 / 120);
        const dx = e.clientX - (r.left + ex);
        const dy = e.clientY - (r.top + r.height * (37 / 130));
        const d = Math.hypot(dx, dy) || 1;
        const k = Math.min(1, d / 160);
        const s = faceRef.current === 'r' ? -1 : 1;
        el.style.setProperty('--px', String(s * (dx / d) * k * 1.8));
        el.style.setProperty('--py', String(dy / d * k * 1.8));
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
    };
  }, [track]);

  const h = Math.round(size * ARA_RATIO);
  const closed = pose === 'sleep';
  const happy = pose === 'happy' || pose === 'dance';
  const pensive = pose === 'think';
  const worried = pose === 'error';

  return (
    <span
      ref={rootRef}
      className={`ar ar-${pose} ${className}`}
      style={{ width: size, height: h, transform: face === 'r' ? 'scaleX(-1)' : undefined }}
      aria-hidden>
      
      <svg className="ar-svg" width={size} height={h} viewBox="0 0 120 130">
        <defs>
          <clipPath id={`${gid}b`}>
            <path d={BODY} />
          </clipPath>
          <clipPath id={`${gid}w`}>
            <path d={WING_FOLD} />
          </clipPath>
          <clipPath id={`${gid}o`}>
            <path d={WING_OPEN} />
          </clipPath>
          <clipPath id={`${gid}t`}>
            <path d={TAIL_TOP} />
          </clipPath>
          <clipPath id={`${gid}h`}>
            <circle cx="54" cy="36" r="22" />
          </clipPath>
        </defs>

        {shadow && <ellipse cx="64" cy="122" rx="30" ry="4" fill="#12140F" opacity=".14" />}

        <g className="ar-bob">
          <g className="ar-rig">
            {/* Aile lointaine (vol) */}
            <g className="ar-wfar">
              <path d={WING_OPEN} fill={C.g3} />
              <g clipPath={`url(#${gid}o)`}>
                <path d="M88 16 L130 0 L130 70 L98 58 C96 44 92 30 88 16 Z" fill={C.blueDark} />
              </g>
            </g>

            {/* Queue */}
            <g className="ar-tail">
              <path d={TAIL_UNDER} fill={C.orange} />
              <path d={TAIL_TOP} fill={C.g2} />
              <g clipPath={`url(#${gid}t)`}>
                <path d="M84 96 L130 96 L130 140 L84 140 Z" fill={C.teal} />
                <path d="M90 100 L130 100 L130 140 L90 140 Z" fill={C.blue} />
                <path d="M64 94 C76 104 90 116 104 125" stroke={C.g3} strokeWidth="1.4" fill="none" />
              </g>
            </g>

            {/* Pattes */}
            <g className="ar-feet">
              {[56, 67].map((x, i) =>
              <g key={x} className={`ar-foot ${i ? 'ar-fr' : 'ar-fl'}`}>
                  <rect x={x - 3} y="104" width="6" height="11" rx="3" fill={C.feetDark} />
                  <ellipse cx={x - 4} cy="116.5" rx="5.5" ry="2.8" fill={C.feet} />
                  <ellipse cx={x + 3.5} cy="117" rx="3.5" ry="2.4" fill={C.feetDark} />
                  <circle cx={x - 9} cy="117.6" r="1.2" fill="#3A3F48" />
                </g>
              )}
            </g>

            {/* Corps */}
            <path d={BODY} fill={C.g2} />
            <g clipPath={`url(#${gid}b)`}>
              <path d="M76 48 C94 68 94 100 80 114 L104 114 L104 48 Z" fill={C.g3} />
              <ellipse cx="50" cy="82" rx="12" ry="24" fill={C.belly} />
              <path
                d="M44 70 q4 3 8 0 M42 80 q4 3 8 0 M43 90 q4 3 8 0 M46 99 q4 3 8 0"
                stroke={C.bellyLine}
                strokeWidth="1.4"
                fill="none"
                strokeLinecap="round" />
              
              <ellipse cx="60" cy="107" rx="12" ry="7" fill={C.thigh} />
            </g>

            {/* Aile repliée */}
            <g className="ar-wfold">
              <path d={WING_FOLD} fill={C.g2} />
              <g clipPath={`url(#${gid}w)`}>
                <path d="M50 40 L100 40 L100 68 C88 72 74 70 56 64 Z" fill={C.orange} />
                <path d="M50 40 L100 40 L100 58 C86 62 72 60 56 56 Z" fill={C.red} />
                <path d="M58 70 q5 5 10 1 q5 5 10 0 q5 4 10 -1" stroke={C.g3} strokeWidth="1.3" fill="none" />
                <path d="M60 80 q5 5 10 1 q5 5 10 0 q4 4 8 -1" stroke={C.g3} strokeWidth="1.3" fill="none" />
                <path d="M50 86 C66 91 80 91 100 84 L100 130 L50 130 Z" fill={C.teal} />
                <path d="M50 91 C66 96 80 96 100 89 L100 130 L50 130 Z" fill={C.blue} />
                <path d="M68 97 C71 104 75 111 79 117 M75 96 C78 102 80 108 82 113" stroke={C.blueDark} strokeWidth="1.4" fill="none" strokeLinecap="round" />
              </g>
              <path d="M63 57 C70 53 78 55 83 61" stroke={C.redLight} strokeWidth="1.8" fill="none" strokeLinecap="round" />
            </g>

            {/* Aile ouverte (vol, salut) */}
            <g className="ar-wopen">
              <path d={WING_OPEN} fill={C.g2} />
              <g clipPath={`url(#${gid}o)`}>
                <path d="M54 70 C56 46 76 22 102 6 L108 12 C84 28 70 48 68 68 Z" fill={C.red} />
                <path d="M66 68 C70 48 84 30 108 12 L111 18 C90 32 78 50 74 66 Z" fill={C.orange} />
                <path d="M70 62 C78 52 86 46 96 41" stroke={C.g3} strokeWidth="1.3" fill="none" strokeLinecap="round" />
                <path d="M88 16 L130 0 L130 70 L98 58 C96 44 92 30 88 16 Z" fill={C.blue} />
                <path d="M96 26 L108 24 M96 35 L108 38 M95 45 L101 51" stroke={C.blueDark} strokeWidth="1.3" strokeLinecap="round" />
              </g>
            </g>

            {/* Tête */}
            <g className="ar-head">
              <g className="ar-crest">
                <path d="M50 18 C48 9 52 3 58 1 C56 7 56 11 58 15 Z" fill={C.redDark} />
                <path d="M56 15 C57 7 63 2 70 2 C66 6 64 10 63 16 Z" fill={C.red} />
                <path d="M62 18 C66 11 72 9 77 11 C72 13 69 16 67 20 Z" fill={C.red} />
              </g>
              <circle cx="54" cy="36" r="22" fill={C.g2} />
              <g clipPath={`url(#${gid}h)`}>
                <path d="M66 14 C84 26 82 50 64 60 L90 60 L90 0 Z" fill={C.gShade} />
                <path d="M20 42 C22 20 40 6 60 10 C68 12 74 16 78 22 C68 20 60 24 56 30 C48 27 38 32 32 42 Z" fill={C.red} />
                <path d="M34 22 Q44 13 56 13" stroke={C.redLight} strokeWidth="2.2" fill="none" strokeLinecap="round" />
                <ellipse cx="61" cy="45" rx="5.5" ry="3.2" transform="rotate(-25 61 45)" fill={C.red} />
              </g>

              {/* Masque facial */}
              <ellipse cx="43" cy="39" rx="11.5" ry="10.5" fill={C.skin} />
              <path d="M37 46 q4 2 8 1 M39 50 q4 1.5 7 0" stroke={C.skinLine} strokeWidth="1.1" fill="none" strokeLinecap="round" />

              {/* Bec */}
              <g className="ar-jaw">
                <path d="M33 44 C27 44 23 48 25 53 C28 58 35 56 37 49 Z" fill={C.beakLow} />
                {(happy || pose === 'talk' || pose === 'alert' || pose === 'wave') &&
                <ellipse cx="30" cy="49" rx="2.6" ry="1.6" fill="#F07A8A" />
                }
              </g>
              <path d="M33 29 C22 27 13 37 14 50 C14.5 55 18.5 56 19.5 52 C20.5 45 25 42 33 44 Z" fill={C.beak} />
              <path d="M30 31.5 C24 31.5 19 37 18 44" stroke={C.beakHi} strokeWidth="2" fill="none" strokeLinecap="round" />

              {/* Œil */}
              {closed ?
              <path d="M38 38 Q44 43 50 38" fill="none" stroke={C.pupil} strokeWidth="2.4" strokeLinecap="round" /> :
              happy ?
              <path d="M38 40 Q44 32 50 40" fill="none" stroke={C.pupil} strokeWidth="2.6" strokeLinecap="round" /> :

              <g className="ar-eye">
                  <circle cx="44" cy="37" r="6.8" fill={C.iris} stroke="#2B2B33" strokeWidth="1.2" />
                  <g className="ar-pupil">
                    <g className="ar-lookp">
                      <circle cx="43.5" cy="37.5" r="4.6" fill={C.pupil} />
                      <circle cx="45.4" cy="35.4" r="1.7" fill="#fff" />
                      <circle cx="42" cy="39.6" r=".8" fill="#fff" />
                    </g>
                  </g>
                  {pensive && <path d="M36.6 36 Q44 30.5 51.4 36 L51.4 29 L36.6 29 Z" fill={C.skin} />}
                  {worried && <path d="M36.6 33 L51.4 36.5 L51.4 29 L36.6 29 Z" fill={C.skin} />}
                </g>
              }
            </g>
          </g>
        </g>

        {/* Extras selon l'état */}
        {pose === 'sleep' &&
        <g fontFamily="'Bricolage Grotesque', system-ui, sans-serif" fontWeight="800" fill={C.blue}>
            <text className="ar-z" x="16" y="16" fontSize="13">z</text>
            <text className="ar-z" style={{ animationDelay: '1s' }} x="26" y="6" fontSize="10">z</text>
          </g>
        }
        {pensive &&
        <g fill={C.blue}>
            <circle className="ar-dot" cx="22" cy="16" r="2.6" />
            <circle className="ar-dot" style={{ animationDelay: '.2s' }} cx="31" cy="8" r="3" />
            <circle className="ar-dot" style={{ animationDelay: '.4s' }} cx="42" cy="2" r="3.4" />
          </g>
        }
        {pose === 'happy' &&
        <g fill={C.yellow}>
            <g transform="translate(12 22) scale(1.4)">
              <path className="ar-spark" d={STAR} />
            </g>
            <g transform="translate(98 8) scale(1.2)">
              <path className="ar-spark" style={{ animationDelay: '.3s' }} d={STAR} />
            </g>
            <g transform="translate(106 62) scale(1.5)">
              <path className="ar-spark" style={{ animationDelay: '.6s' }} d={STAR} />
            </g>
          </g>
        }
        {pose === 'dance' &&
        <g fill={C.blue} fontFamily="system-ui, sans-serif" fontWeight="900">
            <text className="ar-dot" x="10" y="20" fontSize="14">♪</text>
            <text className="ar-dot" style={{ animationDelay: '.4s' }} x="96" y="14" fontSize="12">♫</text>
          </g>
        }
        {pose === 'alert' &&
        <g>
            <circle className="ar-excl" cx="26" cy="8" r="8.5" fill={C.red} />
            <text x="26" y="12.5" textAnchor="middle" fontSize="12.5" fontWeight="900" fill="#fff" fontFamily="system-ui,sans-serif">!</text>
          </g>
        }
        {worried && <path className="ar-drop" d="M74 16 Q79 23 74 27 Q69 23 74 16 Z" fill="#60A5FA" />}
        {pose === 'ruffle' &&
        FEATHERS.map((f, i) =>
        <ellipse
          key={i}
          className="ar-feather"
          cx="62"
          cy="78"
          rx="3.4"
          ry="1.5"
          fill={f.fill}
          style={{ '--fx': f.fx, '--fy': f.fy, '--fr': f.fr, animationDelay: `${i * 40}ms` } as React.CSSProperties} />

        )}
      </svg>
    </span>);

}