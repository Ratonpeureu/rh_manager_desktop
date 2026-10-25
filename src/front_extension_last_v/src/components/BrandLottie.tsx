import React, { useEffect, useState } from 'react';
import Lottie from 'lottie-react';
import { extensionKeyBySlug } from '../data/media';
import { extensionLottieUrl } from '../data/extensions';
import { isLinuxDesktop } from '../utils/env';

const cache = new Map<string, unknown>();

type BrandLottieProps = { slug: string; className?: string };

export function BrandLottie({ slug, className }: BrandLottieProps) {
  const key = extensionKeyBySlug[slug];
  const src = key && !isLinuxDesktop ? extensionLottieUrl(key) : undefined;
  const [data, setData] = useState<unknown>(() => (src ? cache.get(src) ?? null : null));

  useEffect(() => {
    if (!src || cache.has(src)) return;
    let active = true;
    fetch(src)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!json) return;
        cache.set(src, json);
        if (active) setData(json);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [src]);

  if (isLinuxDesktop || !data) return null;

  return (
    <Lottie
      animationData={data}
      loop
      autoplay
      className={className}
      aria-hidden="true"
      rendererSettings={{ preserveAspectRatio: 'xMidYMid slice' }}
    />
  );
}