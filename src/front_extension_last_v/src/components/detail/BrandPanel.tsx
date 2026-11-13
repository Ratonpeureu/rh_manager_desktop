import React from 'react';
import type { Extension } from '../../types/extension';
import { BrandMark } from '../BrandMark';
import { CopyButton } from '../CopyButton';
import { iconFormats } from '../../data/marketplace';
import { tt } from '@/i18n/translate';

interface BrandPanelProps {
  extension: Extension;
}

const sizes = [
{ px: 128, label: tt("128 px") },
{ px: 64, label: tt("64 px") },
{ px: 32, label: tt("32 px") }];


export function BrandPanel({ extension }: BrandPanelProps) {
  const identity = [
  { label: tt("Nom"), value: extension.name },
  { label: tt("Tagline"), value: extension.tagline },
  { label: tt("Personnalité"), value: extension.personality },
  { label: tt("Positionnement"), value: extension.positioning },
  { label: tt("Utilisateur cible"), value: extension.audience },
  { label: tt("Émotion recherchée"), value: extension.emotion }].
  filter((item) => Boolean(item.value));

  const prompts = [
  { label: extension.logo.primaryLabel, prompt: extension.logo.primaryPrompt },
  { label: extension.logo.altLabel, prompt: extension.logo.altPrompt }].
  filter((item) => Boolean(item.label && item.prompt)) as {label: string;prompt: string;}[];

  const logoTitle = extension.logo.direction ?? extension.logo.concept;
  const showRole = extension.palette.some((entry) => entry.role);
  const showUsage = extension.palette.some((entry) => entry.usage);

  return (
    <div className="space-y-16">
      {identity.length > 0 &&
      <section>
          <h2 className="font-display text-2xl font-bold tracking-tight text-ash-900">{tt("Identité de marque")}</h2>
          <dl className="mt-5 grid gap-x-10 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            {identity.map((item) =>
          <div key={item.label} className="border-t border-ash-200 pt-4">
                <dt className="text-xs font-semibold uppercase tracking-wide text-ash-400">{item.label}</dt>
                <dd className="mt-2 text-[15px] leading-7 text-ash-700">{item.value}</dd>
              </div>
          )}
          </dl>
        </section>
      }

      {extension.palette.length > 0 &&
      <section>
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="font-display text-2xl font-bold tracking-tight text-ash-900">{tt("Palette")}</h2>
            {extension.signature &&
          <p className="text-sm font-medium" style={{ color: extension.signature }}>{tt("Signature :")}{" "}{extension.signatureName ? `${extension.signatureName} ` : ''}
                {extension.signature}
              </p>
          }
          </div>
          {extension.paletteReading &&
        <p className="mt-4 max-w-3xl text-[15px] leading-7 text-ash-600">
              {extension.paletteReading}
            </p>
        }
          <div className="mt-6 overflow-hidden rounded-2xl border border-ash-200 bg-paper">
            <table className="w-full text-start text-sm">
              <thead className="bg-ash-50">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold text-ash-900">{tt("Couleur")}</th>
                  {showRole &&
                <th scope="col" className="px-4 py-3 font-semibold text-ash-900">{tt("Rôle")}</th>
                }
                  {showUsage &&
                <th scope="col" className="hidden px-4 py-3 font-semibold text-ash-900 sm:table-cell">{tt("Usage")}</th>
                }
                  <th scope="col" className="px-4 py-3 font-semibold text-ash-900">{tt("Hex")}</th>
                </tr>
              </thead>
              <tbody>
                {extension.palette.map((entry) =>
              <tr key={entry.hex + entry.name} className="border-t border-ash-200">
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-3">
                        <span
                      className="h-7 w-7 shrink-0 rounded-lg border border-ash-200"
                      style={{ backgroundColor: entry.hex }}
                      aria-hidden="true" />
                    
                        <span className="font-medium text-ash-900">{entry.name}</span>
                      </span>
                    </td>
                    {showRole &&
                <td className="px-4 py-3 align-middle text-ash-600">{entry.role ?? '—'}</td>
                }
                    {showUsage &&
                <td className="hidden px-4 py-3 align-middle text-ash-600 sm:table-cell">
                        {entry.usage ?? '—'}
                      </td>
                }
                    <td className="px-4 py-3 align-middle">
                      <span className="flex items-center gap-2">
                        <code className="font-mono text-[13px] text-ash-700">{entry.hex}</code>
                        <CopyButton value={entry.hex} label="" accent={extension.signature} />
                      </span>
                    </td>
                  </tr>
              )}
              </tbody>
            </table>
          </div>
        </section>
      }

      <section>
        <h2 className="font-display text-2xl font-bold tracking-tight text-ash-900">{tt("Typographie")}</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-ash-200 bg-paper p-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-ash-400">{tt("Display")}</p>
            <p
              className="mt-3 text-3xl font-bold tracking-tight text-ash-900"
              style={
              extension.typography.display ?
              { fontFamily: `"${extension.typography.display}", sans-serif` } :
              undefined
              }>
              {extension.typography.display ? tt("Aa") : '—'}
            </p>
            <p className="mt-2 text-sm font-medium text-ash-700">
              {extension.typography.display ?? tt("Non déclarée")}
            </p>
          </div>
          <div className="rounded-2xl border border-ash-200 bg-paper p-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-ash-400">{tt("Texte")}</p>
            <p
              className="mt-3 text-3xl font-semibold text-ash-900"
              style={
              extension.typography.sans ?
              { fontFamily: `"${extension.typography.sans}", sans-serif` } :
              undefined
              }>
              {extension.typography.sans ? tt("Aa") : '—'}
            </p>
            <p className="mt-2 text-sm font-medium text-ash-700">
              {extension.typography.sans ?? tt("Non déclarée")}
            </p>
          </div>
          <div className="rounded-2xl border border-ash-200 bg-paper p-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-ash-400">{tt("Monospace")}</p>
            <p
              className="mt-3 text-3xl font-medium text-ash-900"
              style={
              extension.typography.mono ?
              { fontFamily: `"${extension.typography.mono}", monospace` } :
              undefined
              }>
              {extension.typography.mono ? tt("Aa") : '—'}
            </p>
            <p className="mt-2 text-sm font-medium text-ash-700">
              {extension.typography.mono ?? tt("Non utilisée dans cette identité")}
            </p>
          </div>
        </div>
        {extension.typography.note &&
        <p className="mt-5 max-w-3xl text-[15px] leading-7 text-ash-600">
            {extension.typography.note}
          </p>
        }
      </section>

      <section>
        <h2 className="font-display text-2xl font-bold tracking-tight text-ash-900">{tt("Concept de logo")}{logoTitle ? ` — ${logoTitle}` : ''}
        </h2>
        {extension.logo.rationale &&
        <p className="mt-4 max-w-3xl text-[15px] leading-7 text-ash-600">
            {extension.logo.rationale}
          </p>
        }
        {extension.logo.colors && extension.logo.colors.length > 0 &&
        <div className="mt-4 flex flex-wrap gap-2">
            {extension.logo.colors.map((color) =>
          <span
            key={color}
            className="inline-flex items-center gap-2 rounded-lg border border-ash-200 py-1 ps-1 pe-2">
                <span
              className="h-6 w-6 rounded-md"
              style={{ backgroundColor: color }}
              aria-hidden="true" />
            
                <span className="font-mono text-[12px] text-ash-600">{color}</span>
              </span>
          )}
          </div>
        }

        <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_1fr]">
          <div className="rounded-2xl border border-ash-200 bg-paper p-7">
            <p className="text-xs font-semibold uppercase tracking-wide text-ash-400">{tt("Icône maître")}</p>
            <div className="mt-5 flex items-center justify-center rounded-xl bg-ash-50 py-10">
              <BrandMark slug={extension.slug} className="h-28 w-28" animated />
            </div>
            <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-ash-400">{tt("Test de silhouette")}</p>
            <div className="mt-4 flex items-end gap-6">
              {sizes.map((size) =>
              <div key={size.px} className="text-center">
                  <div className="flex h-[72px] items-end justify-center">
                    <span
                    className="flex items-center justify-center"
                    style={{ width: size.px / 2, height: size.px / 2 }}>
                      <BrandMark slug={extension.slug} className="h-full w-full" />
                    </span>
                  </div>
                  <p className="mt-2 text-[11px] font-medium text-ash-500">{size.label}</p>
                </div>
              )}
            </div>
          </div>

          <div
            className="flex flex-col items-center justify-center rounded-2xl p-7"
            style={{ backgroundColor: extension.signature }}>
            <p
              className="self-start text-xs font-semibold uppercase tracking-wide"
              style={{ color: extension.onSignature, opacity: 0.75 }}>{tt("Vignette catalogue 400 × 400")}</p>
            <div className="flex flex-1 items-center py-10">
              <span className="flex h-32 w-32 items-center justify-center rounded-3xl bg-paper">
                <BrandMark slug={extension.slug} className="h-20 w-20" />
              </span>
            </div>
            <p
              className="self-start font-display text-2xl font-bold tracking-tight"
              style={{ color: extension.onSignature }}>
              {extension.name}
            </p>
            {extension.logoShape &&
            <p className="self-start text-sm" style={{ color: extension.onSignature, opacity: 0.8 }}>
                {extension.logoShape}
              </p>
            }
          </div>
        </div>

        {prompts.length > 0 &&
        <div className="mt-6 space-y-4">
            {prompts.map((item) =>
          <div key={item.label} className="rounded-2xl border border-ash-200 bg-paper p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-[15px] font-semibold text-ash-900">{item.label}</h3>
                  <CopyButton value={item.prompt} label={tt("Copier le prompt")} accent={extension.signature} />
                </div>
                <p className="mt-3 rounded-xl bg-ash-50 p-4 font-mono text-[12.5px] leading-6 text-ash-700">
                  {item.prompt}
                </p>
              </div>
          )}
          </div>
        }
      </section>

      {iconFormats.length > 0 &&
      <section>
          <h2 className="font-display text-2xl font-bold tracking-tight text-ash-900">{tt("Formats à produire")}</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {iconFormats.map((format) =>
          <div key={format.label} className="rounded-2xl border border-ash-200 bg-paper p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-[15px] font-semibold text-ash-900">{format.label}</h3>
                  <code className="font-mono text-xs text-ash-500">{format.size}</code>
                </div>
                <p className="mt-2 text-sm leading-6 text-ash-600">{format.detail}</p>
              </div>
          )}
          </div>
        </section>
      }

      <section>
        <h2 className="font-display text-2xl font-bold tracking-tight text-ash-900">{tt("Copy marketplace")}</h2>
        <div className="mt-5 space-y-4">
          <div className="rounded-2xl border border-ash-200 bg-paper p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-[15px] font-semibold text-ash-900">{tt("Description courte")}</h3>
              <CopyButton value={extension.shortDescription} accent={extension.signature} />
            </div>
            <p className="mt-3 text-[15px] leading-7 text-ash-700">{extension.shortDescription}</p>
          </div>
          <div className="rounded-2xl border border-ash-200 bg-paper p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-[15px] font-semibold text-ash-900">{tt("Description longue")}</h3>
              <CopyButton value={extension.longDescription} accent={extension.signature} />
            </div>
            <p className="mt-3 text-[15px] leading-7 text-ash-700">{extension.longDescription}</p>
          </div>
        </div>
      </section>
    </div>);

}