import React from 'react';
import type { MediaItem } from '../../types/extension';
import { MediaAsset } from './MediaAsset';
import { tt } from '@/i18n/translate';

interface KoodoFigureProps {
  item: MediaItem;
  /** un seul indicateur « en direct » par vue — DA Koodo */
  live?: boolean;
}

const kindLabel: Record<MediaItem['kind'], string> = {
  photo: 'Écran',
  gif: 'Démo',
  video: 'Parcours'
};

/**
 * DA Koodo : dense, orientée données, entrée fade-up, shadow-card,
 * pulse-ring réservé au seul élément « en direct » déclaré .
 */
export function KoodoFigure({ item, live = false }: KoodoFigureProps) {
  return (
    <figure className="animate-fade-up overflow-hidden rounded-2xl bg-paper shadow-card">
      <div className="relative overflow-hidden bg-koodo-ink/5">
        <MediaAsset item={item} className="w-full" />
        {live &&
        <span className="absolute end-3 top-3 inline-flex items-center gap-2 rounded-2xl bg-paper/90 px-2.5 py-1 text-[11px] font-semibold text-koodo-ink">
            <span className="relative flex h-2 w-2">
              <span
              className="absolute inline-flex h-2 w-2 rounded-full bg-koodo-mint animate-pulse-ring"
              aria-hidden="true" />
            
              <span className="relative inline-flex h-2 w-2 rounded-full bg-koodo-mint" aria-hidden="true" />
            </span>{tt("En direct")}</span>
        }
      </div>
      <figcaption className="p-4">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-outfit text-[16px] font-bold text-koodo-ink">{item.title}</p>
          <span className="shrink-0 rounded-lg bg-koodo-sky/10 px-2 py-0.5 text-[11px] font-semibold text-koodo-sky">
            {kindLabel[item.kind]}
          </span>
        </div>
        <p className="mt-1.5 font-jakarta text-[13.5px] leading-6 text-koodo-inkSoft">{item.caption}</p>
      </figcaption>
    </figure>);

}