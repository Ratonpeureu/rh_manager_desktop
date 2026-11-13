import React from 'react';
import { useReducedMotion } from 'framer-motion';
import { photos, portraitFallback } from '../../data/profile';
import { AssetImage } from './AssetImage';
import { tt } from '@/i18n/translate';

export function PhotoStrip() {
  const reduce = useReducedMotion();
  const items = [...photos, ...photos];

  return (
    <section id="galerie" className="relative overflow-hidden border-y-2 border-ink-800 bg-paper py-14">
      <div className="mx-auto mb-8 max-w-shell px-6 lg:px-8">
        <p className="font-mono text-micro uppercase text-ink-500">{tt("Carnet de bord")}</p>
        <h2 className="mt-3 font-display text-[clamp(1.9rem,4vw,3rem)] leading-tight text-ink-900">{tt("La galerie du Beau Gosse")}</h2>
      </div>

      <div className="flex overflow-hidden">
        <ul className={`flex shrink-0 items-center gap-8 pe-8 ${reduce ? '' : 'animate-marquee'}`}>
          {items.map((photo, index) =>
          <li key={`${photo.src}-${index}`} className="shrink-0">
              <figure className="flex flex-col items-center gap-3">
                <div className="h-40 w-40 overflow-hidden rounded-full border-2 border-ink-800 bg-ink-100 shadow-raise">
                  <AssetImage
                  src={photo.src}
                  alt={photo.caption}
                  fallbackSrc={portraitFallback}
                  className="h-full w-full object-cover" />
                
                </div>
                <figcaption className="font-mono text-micro uppercase text-ink-400">
                  {photo.caption}
                </figcaption>
              </figure>
            </li>
          )}
        </ul>
      </div>
    </section>);

}