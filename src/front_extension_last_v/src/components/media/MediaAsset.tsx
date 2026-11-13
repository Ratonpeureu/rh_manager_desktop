import React, { useState } from 'react';
import { ExternalLinkIcon, PlayIcon } from 'lucide-react';
import type { MediaItem } from '../../types/extension';
import { isTauriApp } from '../../utils/env';
import { tt } from '@/i18n/translate';

interface MediaAssetProps {
  item: MediaItem;
  className?: string;
}

/**
 * Rendu brut d'un média servi par rh_manager.
 * Desktop (WebKitGTK) : une <video> ne doit JAMAIS être montée sans action de
 * l'utilisateur, sinon GStreamer est initialisé et peut faire tomber le
 * processus web (fenêtre blanche / gelée) quand les plugins manquent.
 */
export function MediaAsset({ item, className = '' }: MediaAssetProps) {
  const [armed, setArmed] = useState(!isTauriApp);
  const [failed, setFailed] = useState(false);

  if (item.kind === 'video') {
    if (failed) {
      return (
        <a
          href={item.src}
          target="_blank"
          rel="noopener noreferrer"
          className={`flex aspect-video items-center justify-center gap-2 bg-black/80 text-sm font-semibold text-white ${className}`}>
          <ExternalLinkIcon className="h-4 w-4" aria-hidden="true" />{tt("Ouvrir la vidéo dans le navigateur")}</a>
      );
    }

    if (!armed) {
      return (
        <button
          type="button"
          onClick={() => setArmed(true)}
          aria-label={tt("Lire la vidéo : {{title}}", { title: item.title })}
          className={`group flex aspect-video w-full items-center justify-center bg-black/80 ${className}`}>
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/90 text-black transition-transform duration-150 ease-out group-hover:scale-105">
            <PlayIcon className="h-6 w-6" aria-hidden="true" />
          </span>
        </button>
      );
    }

    return (
      <video
        src={item.src}
        className={className}
        controls
        autoPlay={isTauriApp}
        preload={isTauriApp ? 'none' : 'metadata'}
        playsInline
        aria-label={item.title}
        onError={() => setFailed(true)}>
        {item.caption}
      </video>
    );
  }

  return (
    <img
      src={item.src}
      alt={item.title}
      className={className}
      loading="lazy"
      decoding="async"
    />
  );
}