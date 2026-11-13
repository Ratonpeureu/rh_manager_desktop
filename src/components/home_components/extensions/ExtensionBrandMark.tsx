import React, { useState } from 'react';
import type { Extension } from '../types/extension';
import { tt } from '@/i18n/translate';

interface ExtensionBrandMarkProps {
  extension: Extension;
  className?: string;
  /** Halo « breathe » — réservé aux extensions signalant un état en direct. */
  animated?: boolean;
}

/**
 * Logo réel de l'extension, servi par rh_manager
 * (GET /api/extensions/{key}/logo). Aucun chemin de fichier côté front.
 * Si l'endpoint ne répond pas, un monogramme aux couleurs de la marque prend
 * le relais : jamais de case vide dans la vitrine.
 */
export function ExtensionBrandMark({
  extension,
  className = 'h-12 w-12',
  animated = false
}: ExtensionBrandMarkProps) {
  const [failed, setFailed] = useState(false);

  const mark = failed ?
  <span
    className="flex h-full w-full items-center justify-center rounded-lg font-display text-base uppercase leading-none"
    style={{ backgroundColor: extension.signature, color: extension.onSignature }}
    aria-hidden="true">
    
      {extension.name.slice(0, 2)}
    </span> :

  <img
    src={extension.logoSrc}
    alt={tt("Logo {{name}}", { name: extension.name })}
    className="relative h-full w-full object-contain"
    loading="lazy"
    decoding="async"
    onError={() => setFailed(true)} />;



  if (!animated) {
    return <span className={`relative inline-flex ${className}`}>{mark}</span>;
  }

  return (
    <span className={`relative inline-flex items-center justify-center ${className}`}>
      <span
        className="absolute inset-0 rounded-full animate-breathe"
        style={{ backgroundColor: `${extension.signature}33` }}
        aria-hidden="true" />
      
      {mark}
    </span>);

}