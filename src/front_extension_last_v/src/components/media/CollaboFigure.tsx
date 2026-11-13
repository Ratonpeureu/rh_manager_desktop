import React from 'react';
import type { MediaItem } from '../../types/extension';
import { MediaAsset } from './MediaAsset';
import { tt } from '@/i18n/translate';

interface CollaboFigureProps {
  item: MediaItem;
}

const kindColor: Record<MediaItem['kind'], {bg: string;text: string;label: string;}> = {
  photo: { bg: 'rgba(77, 124, 255, 0.12)', text: '#4d7cff', label: tt("Capture") },
  gif: { bg: 'rgba(255, 79, 163, 0.12)', text: '#ff4fa3', label: tt("Animation") },
  video: { bg: 'rgba(18, 184, 166, 0.12)', text: '#12b8a6', label: tt("Vidéo") }
};

/**
 * DA Collabo : colonne unique de lecture, radius 4xl très généreux, shadow-card douce,
 * pas de bordure dure — hiérarchie par nuance (paper / paper-soft). Scale léger au survol.
 */
export function CollaboFigure({ item }: CollaboFigureProps) {
  const tone = kindColor[item.kind];

  return (
    <figure className="overflow-hidden rounded-4xl bg-collabo-paper p-4 shadow-card transition-transform duration-150 ease-out hover:scale-[1.02]">
      <div className="overflow-hidden rounded-3xl bg-collabo-paperSoft">
        <MediaAsset item={item} className="w-full" />
      </div>
      <figcaption className="px-2 pb-1 pt-5">
        <span
          className="inline-flex rounded-2xl px-2.5 py-1 text-[11px] font-semibold"
          style={{ backgroundColor: tone.bg, color: tone.text }}>
          {tone.label}
        </span>
        <p className="mt-3 font-outfit text-[17px] font-semibold text-collabo-ink">{item.title}</p>
        <p className="mt-1.5 font-jakarta text-[15px] leading-7 text-ash-600">{item.caption}</p>
      </figcaption>
    </figure>);

}