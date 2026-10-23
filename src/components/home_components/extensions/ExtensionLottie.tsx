import React, { useEffect, useState } from 'react';
import Lottie from 'lottie-react';

const cache = new Map<string, unknown>();

interface ExtensionLottieProps {
  src: string;
  className?: string;
}

/**
 * Animation Lottie servie par rh_manager (GET /api/extensions/{key}/lottie).
 * Si l'extension n'en déclare pas, le backend répond 404 et rien n'est rendu —
 * le bloc reste alors purement typographique, sans trou visuel.
 */
export function ExtensionLottie({ src, className }: ExtensionLottieProps) {
  const [data, setData] = useState<unknown>(() => cache.get(src) ?? null);

  useEffect(() => {
    if (!src || cache.has(src)) {
      setData(cache.get(src) ?? null);
      return;
    }
    let active = true;
    fetch(src).
    then((response) => response.ok ? response.json() : null).
    then((json) => {
      if (!json) return;
      cache.set(src, json);
      if (active) setData(json);
    }).
    catch(() => undefined);
    return () => {
      active = false;
    };
  }, [src]);

  if (!data) return null;

  return (
    <Lottie
      animationData={data}
      loop
      autoplay
      className={className}
      aria-hidden="true"
      rendererSettings={{ preserveAspectRatio: 'xMidYMid slice' }} />);


}