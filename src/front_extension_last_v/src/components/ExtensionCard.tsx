import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRightIcon, StarIcon, DownloadIcon } from 'lucide-react';
import type { Extension } from '../types/extension';
import { BrandMark } from './BrandMark';
import { extPath } from '../routes';

interface ExtensionCardProps {
  extension: Extension;
  featured?: boolean;
}

export function ExtensionCard({ extension, featured = false }: ExtensionCardProps) {
  const hasRating = Boolean(extension.rating);
  const hasInstalls = Boolean(extension.installs);

  if (featured) {
    return (
      <Link
        to={extPath(extension.slug)}
        className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-ash-200 bg-paper shadow-soft outline-none transition-shadow duration-200 ease-out hover:shadow-lift focus-visible:ring-2 focus-visible:ring-ash-900">
        <div
          className="flex items-center gap-5 px-7 py-8"
          style={{ backgroundColor: extension.signatureSoft }}>
          <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-paper shadow-soft">
            <BrandMark slug={extension.slug} className="h-12 w-12" animated />
          </span>
          <div className="min-w-0">
            <span
              className="inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide"
              style={{ backgroundColor: extension.signature, color: extension.onSignature }}>
              {extension.category}
            </span>
            <h3 className="mt-2 truncate font-display text-3xl font-bold tracking-tight text-ash-900">
              {extension.name}
            </h3>
            <p className="truncate text-sm font-medium" style={{ color: extension.signature }}>
              {extension.tagline}
            </p>
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-5 p-7">
          <p className="text-[15px] leading-relaxed text-ash-600">{extension.shortDescription}</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {extension.features.slice(0, 4).map((feature) =>
            <li key={feature.title} className="flex items-start gap-2 text-sm text-ash-700">
                <span
                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: extension.signature }}
                aria-hidden="true" />
              
                {feature.title}
              </li>
            )}
          </ul>
          <div className="mt-auto flex items-center gap-4 border-t border-ash-100 pt-5 text-xs font-medium text-ash-500">
            {hasRating &&
            <span className="inline-flex items-center gap-1.5">
                <StarIcon className="h-3.5 w-3.5" aria-hidden="true" /> {extension.rating}
                {extension.reviews && <span className="text-ash-400">({extension.reviews})</span>}
              </span>
            }
            {hasInstalls &&
            <span className="inline-flex items-center gap-1.5">
                <DownloadIcon className="h-3.5 w-3.5" aria-hidden="true" /> {extension.installs}
              </span>
            }
            <span className="ml-auto inline-flex items-center gap-1 font-semibold text-ash-900">
              Voir la fiche
              <ArrowUpRightIcon
                className="h-4 w-4 transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true" />
              
            </span>
          </div>
        </div>
      </Link>);

  }

  return (
    <Link
      to={extPath(extension.slug)}
      className="group flex gap-4 rounded-2xl border border-ash-200 bg-paper p-5 shadow-soft outline-none transition-shadow duration-200 ease-out hover:shadow-lift focus-visible:ring-2 focus-visible:ring-ash-900">
      <span
        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl"
        style={{ backgroundColor: extension.signatureSoft }}>
        <BrandMark slug={extension.slug} className="h-8 w-8" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <h3 className="font-display text-lg font-semibold tracking-tight text-ash-900">
            {extension.name}
          </h3>
          <span className="truncate text-xs text-ash-400">{extension.category}</span>
        </div>
        <p className="mt-1 text-sm leading-relaxed text-ash-600">{extension.shortDescription}</p>
        <div className="mt-3 flex items-center gap-3 text-xs font-medium text-ash-500">
          {hasRating &&
          <span className="inline-flex items-center gap-1">
              <StarIcon className="h-3.5 w-3.5" aria-hidden="true" /> {extension.rating}
            </span>
          }
          {hasInstalls &&
          <span className="inline-flex items-center gap-1">
              <DownloadIcon className="h-3.5 w-3.5" aria-hidden="true" /> {extension.installs}
            </span>
          }
          <span
            className="ml-auto inline-flex items-center gap-1 font-semibold opacity-0 transition-opacity duration-150 ease-out group-hover:opacity-100"
            style={{ color: extension.signature }}>
            Ouvrir
            <ArrowUpRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </div>
      </div>
    </Link>);

}