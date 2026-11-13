import React from 'react';
import { extensionKeyBySlug } from '../data/media';
import { extensionLogoUrl, getExtension } from '../data/extensions';
import { tt } from '@/i18n/translate';

interface BrandMarkProps {
  slug: string;
  className?: string;
  /** Halo « breathe » — réservé aux extensions qui signalent un état en direct. */
  animated?: boolean;
}

/**
 * Logo réel de chaque extension, servi par rh_manager
 * (GET /api/extensions/{key}/logo). Aucun chemin de fichier côté front.
 */
export function BrandMark({ slug, className = 'h-12 w-12', animated = false }: BrandMarkProps) {
  const key = extensionKeyBySlug[slug];
  if (!key) return null;

  const src = extensionLogoUrl(key);
  const name = getExtension(slug)?.name ?? slug;

  if (slug === 'fleetcar' && animated) {
    return (
      <span className={`relative inline-flex items-center justify-center ${className}`}>
        <span
          className="absolute inset-0 rounded-full bg-fleet-600/25 animate-breathe"
          aria-hidden="true" />
        
        <img
          src={src}
          alt={tt("Logo {{name}}", { name })}
          className="relative h-full w-full object-contain"
          loading="lazy"
          decoding="async" />
        
      </span>);

  }

  return (
    <img
      src={src}
      alt={tt("Logo {{name}}", { name })}
      className={`${className} object-contain`}
      loading="lazy"
      decoding="async" />);


}