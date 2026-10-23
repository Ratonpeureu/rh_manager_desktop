import React from 'react';
import type { MediaItem } from '../../types/extension';
import { CollaboFigure } from './CollaboFigure';
import { KoodoFigure } from './KoodoFigure';
import { InterfacioFigure } from './InterfacioFigure';
import { FleetCarFigure } from './FleetCarFigure';

interface MediaGalleryProps {
  slug: string;
  items: MediaItem[];
}

/**
 * Un seul indicateur « en direct » par vue : c'est le backend qui désigne le
 * média concerné (`live: true` dans content.yaml). Rien n'est deviné côté front.
 */
function liveIndex(items: MediaItem[]): number {
  return items.findIndex((item) => item.live === true);
}

/**
 * Dispose les médias d'une extension selon sa direction artistique propre :
 * colonne de lecture aérée pour Collabo, grille dense pour Koodo,
 * aperçu proéminent + outils discrets pour Interfacio, cartes-pin pour Fleet Car.
 */
export function MediaGallery({ slug, items }: MediaGalleryProps) {
  if (items.length === 0) return null;

  const live = liveIndex(items);

  if (slug === 'collabo') {
    return (
      <div className="max-w-3xl space-y-6">
        {items.map((item) =>
        <CollaboFigure key={item.src} item={item} />
        )}
      </div>);

  }

  if (slug === 'koodo') {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        {items.map((item, index) =>
        <KoodoFigure key={item.src} item={item} live={index === live} />
        )}
      </div>);

  }

  if (slug === 'interfacio') {
    const [first, ...rest] = items;
    return (
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)] lg:items-start">
        <InterfacioFigure item={first} prominent />
        {rest.length > 0 &&
        <div className="space-y-4">
            {rest.map((item) =>
          <InterfacioFigure key={item.src} item={item} />
          )}
          </div>
        }
      </div>);

  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {items.map((item, index) =>
      <FleetCarFigure key={item.src} item={item} live={index === live} />
      )}
    </div>);

}