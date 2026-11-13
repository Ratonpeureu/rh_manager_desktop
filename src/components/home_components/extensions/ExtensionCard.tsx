// components/home_components/extensions/ExtensionCard.tsx
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRightIcon, BookOpenIcon } from 'lucide-react';
import type { Extension } from '../types/extension';
import { ExtensionBrandMark } from './ExtensionBrandMark';
import { ExtensionLottie } from './ExtensionLottie';
import { extensionGuidePath } from '../lib/extensionsEndpoints';
import { tt } from '@/i18n/translate';

interface ExtensionCardProps {
  extension: Extension;
  featured?: boolean;
}

export function ExtensionCard({ extension, featured = false }: ExtensionCardProps) {
  const navigate = useNavigate();

  const handleCardClick = () => {
    navigate(extensionGuidePath(extension.slug));
  };

  // ✅ Version feature
  if (featured) {
    return (
      <article
        className="panel flex h-full flex-col overflow-hidden cursor-pointer transition-shadow hover:shadow-raise"
        onClick={handleCardClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleCardClick();
          }
        }}
      >
        <div
          className="relative flex items-center gap-6 overflow-hidden px-8 py-9"
          style={{ backgroundColor: extension.signatureSoft }}
        >
          <div
            className="pointer-events-none absolute -end-6 -top-10 h-52 w-52 opacity-80"
            aria-hidden="true"
          >
            <ExtensionLottie src={extension.lottieSrc} className="h-full w-full" />
          </div>
          <span className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-ink-200 bg-white shadow-raise">
            <ExtensionBrandMark extension={extension} className="h-12 w-12" animated />
          </span>
          <div className="relative min-w-0">
            <span
              className="inline-flex rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.12em]"
              style={{ backgroundColor: extension.signature, color: extension.onSignature }}
            >
              {extension.category}
            </span>
            <h3 className="mt-2 font-display text-4xl leading-none tracking-tight text-ink-900">
              {extension.name}
            </h3>
            <p className="mt-1 text-sm font-semibold" style={{ color: extension.signature }}>
              {extension.tagline}
            </p>
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-6 p-8">
          <p className="text-[15px] leading-relaxed text-ink-600">{extension.shortDescription}</p>

          {extension.features.length > 0 && (
            <ul className="grid gap-2.5 sm:grid-cols-2">
              {extension.features.slice(0, 4).map((feature) => (
                <li key={feature.title} className="flex items-start gap-2.5 text-sm text-ink-700">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: extension.signature }}
                    aria-hidden="true"
                  />
                  {feature.title}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-ink-200 pt-6">
            <Link
              to={extensionGuidePath(extension.slug)}
              className="inline-flex h-11 items-center justify-center rounded-lg px-5 text-sm font-bold shadow-raise transition-[filter,transform] duration-150 ease-out hover:brightness-110 active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
              style={{ backgroundColor: extension.signature, color: extension.onSignature }}
              onClick={(e) => e.stopPropagation()}
            >
              <BookOpenIcon className="me-2 h-4 w-4" aria-hidden="true" />{tt("Guide {{name}}", { name: extension.name })}</Link>
            {extension.version && (
              <span className="text-xs font-semibold text-ink-500">
                v{extension.version}
                {extension.updated ? ` · ${extension.updated}` : ''}
              </span>
            )}
          </div>
        </div>
      </article>
    );
  }

  // ✅ Version normale
  return (
    <article
      className="panel panel-hover group flex gap-4 p-5 cursor-pointer transition-shadow hover:shadow-raise focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
      onClick={handleCardClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleCardClick();
        }
      }}
    >
      <span
        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-ink-200"
        style={{ backgroundColor: extension.signatureSoft }}
      >
        <ExtensionBrandMark extension={extension} className="h-8 w-8" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <h3 className="font-display text-xl leading-none tracking-tight text-ink-900">
            {extension.name}
          </h3>
          <span className="label-micro">{extension.category}</span>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-ink-600">{extension.shortDescription}</p>
        <span
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold"
          style={{ color: extension.signature }}
        >{tt("Lire le guide")}<ArrowUpRightIcon
            className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </span>
      </div>
    </article>
  );
}