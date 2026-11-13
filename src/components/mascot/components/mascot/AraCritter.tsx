import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AraSprite, ARA_RATIO } from './AraSprite';
import { useAraBrain, type AraBrainOptions } from '../../hooks/useAraBrain';
import { tt } from '@/i18n/translate';

type AraCritterProps = AraBrainOptions & {
  stageW: number;
  size: number;
  track?: boolean;
};

const map = (v: number | number[], f: (n: number) => number) => Array.isArray(v) ? v.map(f) : f(v);

export function AraCritter({ stageW, size, track = true, ...brain }: AraCritterProps) {
  const { move, pose, face, say, poke } = useAraBrain(brain);
  const h = Math.round(size * ARA_RATIO);
  const footGap = Math.round(h * 9 / 130);
  const d = move.duration / 1000;
  const transition = { duration: d, ease: move.ease ?? 'easeInOut', times: move.times };
  const curX = Array.isArray(move.x) ? move.x[move.x.length - 1] : move.x;
  const align = curX < 60 ? 'l' : curX > stageW - size - 60 ? 'r' : 'c';

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-0">
      {/* Ombre au sol qui suit l'oiseau et rétrécit quand il monte */}
      <motion.div
        className="absolute bottom-0 start-0 h-1.5 rounded-full bg-black/20"
        style={{ width: size * 0.56, marginBottom: -3 }}
        initial={false}
        animate={{
          x: map(move.x, (v) => v + size * 0.24),
          scale: map(move.y, (v) => Math.max(0.35, 1 - v / 160)),
          opacity: map(move.y, (v) => Math.max(0.15, 1 - v / 140))
        }}
        transition={transition} />
      
      <motion.div
        className="absolute start-0"
        style={{ bottom: -footGap, width: size, height: h, zIndex: 3 }}
        initial={false}
        animate={{ x: move.x, y: map(move.y, (v) => -v) }}
        transition={transition}>
        
        <div
          className="absolute"
          style={{
            bottom: h + 4,
            ...(align === 'l'
              ? { left: 0 }
              : align === 'r'
              ? { right: 0 }
              : { left: '50%', transform: 'translateX(-50%)' }),
          }}>
          <AnimatePresence>
            {say && (
              <motion.span
                key={say}
                initial={{ opacity: 0, y: 6, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.96 }}
                transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                className="block w-max max-w-[190px] rounded-2xl px-3 py-1.5 text-center text-xs font-semibold leading-snug"
                style={{
                  background: 'linear-gradient(180deg, #36342A 0%, #0F0E0A 100%)',
                  color: '#FFFBE0',
                  border: '1px solid #0F0E0A',
                  boxShadow: '0 6px 16px -4px rgba(15,14,10,0.35), inset 0 1px 0 0 rgba(255,255,255,0.08)',
                }}>
                {say}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <motion.div
          initial={false}
          animate={{ rotate: move.rotate ?? 0 }}
          transition={{ duration: move.rotate ? d : 0, ease: 'linear', times: move.rotate ? move.times : undefined }}
          style={{ originX: 0.5, originY: 0.55 }}>
          
          <button
            type="button"
            tabIndex={-1}
            onClick={poke}
            className="pointer-events-auto block cursor-pointer focus:outline-none"
            aria-label={tt("Chatouiller la mascotte")}>
            
            <AraSprite pose={pose} size={size} face={face} shadow={false} track={track} />
          </button>
        </motion.div>
      </motion.div>
    </div>);

}