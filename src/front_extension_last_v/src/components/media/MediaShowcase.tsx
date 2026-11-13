import React from 'react';
import type { Extension } from '../../types/extension';
import { MediaGallery } from './MediaGallery';
import { tt } from '@/i18n/translate';

interface MediaShowcaseProps {
  extension: Extension;
}

/**
 * Galerie complète d'une extension, présentée dans le cadre visuel de sa DA :
 * enveloppe papier chaud pour Collabo, fond de grille technique pour Koodo,
 * atelier neutre pour Interfacio, panneau opérationnel pour Fleet Car.
 */
export function MediaShowcase({ extension }: MediaShowcaseProps) {
  const { slug, media } = extension;
  if (media.length === 0) return null;

  const photos = media.filter((item) => item.kind === 'photo').length;
  const gifs = media.filter((item) => item.kind === 'gif').length;
  const videos = media.filter((item) => item.kind === 'video').length;

  const heading =
  slug === 'collabo' ?
  'font-outfit text-[28px] font-bold tracking-tight text-collabo-ink' :
  slug === 'koodo' ?
  'font-outfit text-[28px] font-bold tracking-tight text-koodo-ink' :
  slug === 'fleetcar' ?
  'font-display text-[26px] font-bold tracking-tight text-fleet-ink900' :
  'font-display text-[24px] font-semibold tracking-tight text-ash-900';

  const wrapper =
  slug === 'collabo' ?
  'rounded-4xl bg-collabo-paperSoft p-6 lg:p-9' :
  slug === 'koodo' ?
  'rounded-3xl bg-grid-sky bg-paper p-6 lg:p-9' :
  slug === 'fleetcar' ?
  'rounded-card bg-fleet-ink50 p-6 lg:p-9' :
  'rounded-xl border border-ash-200 bg-canvas p-6 lg:p-9';

  const meta =
  slug === 'interfacio' || slug === 'fleetcar' ?
  'font-mono text-[12px] text-ash-500' :
  'font-jakarta text-[13px] text-ash-500';

  return (
    <section className={wrapper} aria-label={tt("Illustrations de {{name}}", { name: extension.name })}>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className={heading}>{tt("Les fonctionnalités en images")}</h2>
        <p className={meta}>{tt("{{photos}} captures · {{gifs}} animations · {{videos}} vidéos", { photos, gifs, videos })}</p>
      </div>
      <p
        className={
        slug === 'interfacio' || slug === 'fleetcar' ?
        'mt-3 max-w-3xl text-[14px] leading-7 text-ash-600' :
        'mt-3 max-w-3xl font-jakarta text-[15px] leading-7 text-ash-600'
        }>{tt("Chaque média illustre une fonctionnalité décrite dans le guide utilisateur, et se retrouve dans la section correspondante de la documentation.")}</p>
      <div className="mt-7">
        <MediaGallery slug={slug} items={media} />
      </div>
    </section>);

}