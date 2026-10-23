import React from 'react';
import type { MediaItem } from '../../types/extension';

interface MediaAssetProps {
  item: MediaItem;
  className?: string;
}

/**
 * Rendu brut d'un média servi par rh_manager : image / gif (balise img) ou
 * vidéo (lecteur natif, streaming Range côté backend).
 * Aucune décoration ici — la mise en forme appartient à la DA de chaque produit.
 */
export function MediaAsset({ item, className = '' }: MediaAssetProps) {
  if (item.kind === 'video') {
    return (
      <video
        src={item.src}
        className={className}
        controls
        preload="metadata"
        playsInline
        aria-label={item.title}>
        {item.caption}
      </video>);

  }

  return (
    <img src={item.src} alt={item.title} className={className} loading="lazy" decoding="async" />);

}