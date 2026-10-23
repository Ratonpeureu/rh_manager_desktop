import React from 'react';
import type { MediaItem } from '../../types/extension';
import { MediaAsset } from './MediaAsset';

interface FleetCarFigureProps {
  item: MediaItem;
  /** breathe = suivi en direct ; déclaré  sur le média concerné */
  live?: boolean;
}

const kindTag: Record<MediaItem['kind'], string> = {
  photo: 'ecran',
  gif: 'sequence',
  video: 'parcours'
};

/**
 * DA Fleet Car : radius asymétrique (22 22 22 5), bordure gauche de statut,
 * données techniques en IBM Plex Mono, breathe uniquement sur un média « en direct ».
 */
export function FleetCarFigure({ item, live = false }: FleetCarFigureProps) {
  return (
    <figure
      className="overflow-hidden rounded-card border-l-4 bg-paper shadow-soft"
      style={{ borderLeftColor: live ? '#7338e0' : '#ded5ff' }}>
      <div className="relative overflow-hidden bg-fleet-ink50">
        <MediaAsset item={item} className="w-full" />
        {live &&
        <span className="absolute right-3 top-3 inline-flex items-center gap-2 rounded-blob bg-paper/90 px-2.5 py-1 font-plex text-[11px] text-fleet-900">
            <span className="relative flex h-2.5 w-2.5 items-center justify-center">
              <span className="absolute h-2.5 w-2.5 rounded-full bg-fleet-600 animate-breathe" aria-hidden="true" />
              <span className="relative h-1.5 w-1.5 rounded-full bg-fleet-600" aria-hidden="true" />
            </span>
            suivi_temps_reel
          </span>
        }
      </div>
      <figcaption className="p-4">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-display text-[19px] font-semibold text-fleet-ink900">{item.title}</p>
          <span className="shrink-0 rounded-blob bg-fleet-100 px-2 py-0.5 font-plex text-[11px] text-fleet-800">
            {kindTag[item.kind]}
          </span>
        </div>
        <p className="mt-1.5 text-[14px] leading-6 text-ash-600">{item.caption}</p>
      </figcaption>
    </figure>);

}