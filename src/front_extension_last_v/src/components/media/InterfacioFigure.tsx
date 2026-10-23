import React from 'react';
import type { MediaItem } from '../../types/extension';
import { MediaAsset } from './MediaAsset';

interface InterfacioFigureProps {
  item: MediaItem;
  /** l'aperçu proéminent occupe la largeur, les autres restent discrets */
  prominent?: boolean;
}

const statusLabel: Record<MediaItem['kind'], {text: string;color: string;}> = {
  photo: { text: 'capture_ecran', color: '#3f7d58' },
  gif: { text: 'demo_interaction', color: '#3c5a6e' },
  video: { text: 'parcours_complet', color: '#a8722b' }
};

/**
 * DA Interfacio : la plus sobre — fond paper, bordure fine ash-200, shadow-soft,
 * badge de statut en monospace, fade-in très bref, aucun mouvement décoratif.
 */
export function InterfacioFigure({ item, prominent = false }: InterfacioFigureProps) {
  const status = statusLabel[item.kind];
  const fileName = item.src.split('/').pop() ?? item.src;

  return (
    <figure className="animate-fade-in overflow-hidden rounded-xl border border-ash-200 bg-paper shadow-soft">
      <div className="flex items-center justify-between gap-3 border-b border-ash-200 px-3 py-2">
        <span className="truncate font-mono text-[12px] text-ash-500">{fileName}</span>
        <span className="shrink-0 font-mono text-[12px]" style={{ color: status.color }}>
          {status.text}
        </span>
      </div>
      <div className="bg-ash-50">
        <MediaAsset item={item} className="w-full" />
      </div>
      <figcaption className="px-4 py-3">
        <p
          className={
          prominent ?
          'font-display text-[22px] font-semibold text-ash-900' :
          'font-display text-[16px] font-semibold text-ash-900'
          }>
          {item.title}
        </p>
        <p className="mt-1 text-[14px] leading-6 text-ash-700">{item.caption}</p>
      </figcaption>
    </figure>);

}