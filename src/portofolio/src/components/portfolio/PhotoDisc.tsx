import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { photos, portraitFallback, profile } from '../../data/profile';
import { AssetImage } from './AssetImage';
import { tt } from '@/i18n/translate';

const EASE = [0.23, 1, 0.32, 1] as const;

type PhotoDiscProps = {
  autoPlayMs?: number;
};

export function PhotoDisc({ autoPlayMs = 3800 }: PhotoDiscProps) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const go = useCallback((delta: number) => {
    setIndex((current) => (current + delta + photos.length) % photos.length);
  }, []);

  useEffect(() => {
    if (paused || reduce) return;
    const timer = window.setInterval(() => go(1), autoPlayMs);
    return () => window.clearInterval(timer);
  }, [paused, reduce, autoPlayMs, go]);

  const photo = photos[index];

  return (
    <div
      className="relative mx-auto aspect-square w-full max-w-[26rem]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}>
      
      {/* Anneau de texte tournant */}
      <svg
        viewBox="0 0 300 300"
        className={`absolute inset-0 h-full w-full ${reduce ? '' : 'animate-spin-slower'}`}
        aria-hidden="true">
        
        <defs>
          <path id="ring-path" d="M150,150 m-141,0 a141,141 0 1,1 282,0 a141,141 0 1,1 -282,0" />
        </defs>
        <text className="fill-ink-500 font-mono" style={{ fontSize: 11, letterSpacing: '0.32em' }}>
          <textPath href="#ring-path" startOffset="0">
            {profile.ring.repeat(2)}
          </textPath>
        </text>
      </svg>

      {/* Cercle jaune décalé */}
      <div
        className="absolute inset-[9%] rounded-full bg-accent-300 transition-transform duration-300 ease-out"
        style={{ transform: 'translate(10px, 12px)' }}
        aria-hidden="true" />
      

      <div className="absolute inset-[9%] overflow-hidden rounded-full border-2 border-ink-800 bg-ink-100 shadow-raise-lg">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.div
            key={photo.src}
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.28, ease: EASE }}
            className="absolute inset-0">
            
            <AssetImage
              src={photo.src}
              alt={`${photo.caption} — ${profile.name}`}
              fallbackSrc={portraitFallback}
              className="h-full w-full object-cover" />
            
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Progression circulaire en points */}
      <ul className="absolute inset-x-0 -bottom-1 flex items-center justify-center gap-1.5">
        {photos.map((item, i) =>
        <li key={item.src}>
            <button
            type="button"
            onClick={() => setIndex(i)}
            aria-label={item.caption}
            aria-current={i === index ? 'true' : undefined}
            className="block h-2.5 w-2.5 rounded-full border border-ink-700 transition-colors duration-150 ease-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
            style={{ backgroundColor: i === index ? '#0F0E0A' : 'transparent' }} />
          
          </li>
        )}
      </ul>

      <button
        type="button"
        onClick={() => go(-1)}
        aria-label={tt("Photo précédente")}
        className="absolute start-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border-2 border-ink-800 bg-paper text-ink-800 shadow-raise transition-transform duration-150 ease-out hover:-translate-y-[calc(50%+2px)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500">
        
        <ChevronLeftIcon className="h-5 w-5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => go(1)}
        aria-label={tt("Photo suivante")}
        className="absolute end-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border-2 border-ink-800 bg-accent-400 text-ink-900 shadow-raise transition-transform duration-150 ease-out hover:-translate-y-[calc(50%+2px)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500">
        
        <ChevronRightIcon className="h-5 w-5" aria-hidden="true" />
      </button>

      <p className="absolute -bottom-10 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-micro uppercase text-ink-400">
        {photo.caption}
      </p>
    </div>);

}