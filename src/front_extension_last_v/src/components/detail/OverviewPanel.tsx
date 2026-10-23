import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightIcon, BookOpenIcon } from 'lucide-react';
import type { Extension } from '../../types/extension';
import { MediaShowcase } from '../media/MediaShowcase';
import { extPath } from '../../routes';

interface OverviewPanelProps {
  extension: Extension;
}

export function OverviewPanel({ extension }: OverviewPanelProps) {
  const meta = [
  { label: 'Éditeur', value: extension.publisher },
  { label: 'Version', value: extension.version },
  { label: 'Catégorie', value: extension.category },
  { label: 'Mise à jour', value: extension.updated },
  { label: 'Identifiant technique', value: extension.formerName ?? extension.key, mono: true }].
  filter((item) => Boolean(item.value));

  const sectionCount = extension.guide?.sections.length ?? 0;

  return (
    <div className="space-y-16">
      <div className="grid gap-12 lg:grid-cols-[1fr_320px] lg:gap-16">
        <div className="min-w-0">
          <h2 className="font-display text-2xl font-bold tracking-tight text-ash-900">
            À propos de cette extension
          </h2>
          <p className="mt-4 max-w-2xl text-[17px] leading-8 text-ash-700">
            {extension.longDescription}
          </p>

          {extension.features.length > 0 &&
          <>
              <h3 className="mt-12 font-display text-xl font-semibold tracking-tight text-ash-900">
                Ce que vous pouvez faire
              </h3>
              <div className="mt-5 grid gap-x-10 gap-y-6 sm:grid-cols-2">
                {extension.features.map((feature) =>
              <div key={feature.title}>
                    <div className="flex items-center gap-2.5">
                      <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: extension.signature }}
                    aria-hidden="true" />
                  
                      <h4 className="text-[15px] font-semibold text-ash-900">{feature.title}</h4>
                    </div>
                    <p className="mt-1.5 pl-[18px] text-sm leading-6 text-ash-600">
                      {feature.description}
                    </p>
                  </div>
              )}
              </div>
            </>
          }

          {sectionCount > 0 &&
          <div
            className="mt-12 flex flex-col gap-4 rounded-2xl p-7 sm:flex-row sm:items-center"
            style={{ backgroundColor: extension.signatureSoft }}>
              <div className="flex-1">
                <h3 className="font-display text-lg font-semibold tracking-tight text-ash-900">
                  Guide utilisateur complet
                </h3>
                <p className="mt-1 text-sm leading-6 text-ash-600">
                  {sectionCount} sections détaillées
                  {extension.guide && extension.guide.faq.length > 0 ?
                ' + foire aux questions' :
                ''}
                  , illustrées par {extension.media.length} médias, écrites pour les utilisateurs et
                  non pour les développeurs.
                </p>
              </div>
              <Link
              to={extPath(extension.slug, 'documentation')}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-opacity duration-150 ease-out hover:opacity-90"
              style={{ backgroundColor: extension.signature, color: extension.onSignature }}>
                <BookOpenIcon className="h-4 w-4" aria-hidden="true" />
                Ouvrir la documentation
              </Link>
            </div>
          }
        </div>

        <aside className="space-y-8 lg:sticky lg:top-28 lg:self-start">
          {meta.length > 0 &&
          <div className="rounded-2xl border border-ash-200 bg-paper p-6">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-ash-400">
                Informations
              </h3>
              <dl className="mt-4 space-y-3.5">
                {meta.map((item) =>
              <div key={item.label} className="flex items-baseline justify-between gap-4 text-sm">
                    <dt className="text-ash-500">{item.label}</dt>
                    <dd
                  className={
                  item.mono ?
                  'font-mono text-[13px] font-medium text-ash-900' :
                  'text-right font-medium text-ash-900'
                  }>
                      {item.value}
                    </dd>
                  </div>
              )}
              </dl>
            </div>
          }

          <div className="rounded-2xl border border-ash-200 bg-paper p-6">
            {extension.audience &&
            <>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-ash-400">Pour qui</h3>
                <p className="mt-3 text-sm leading-6 text-ash-700">{extension.audience}</p>
              </>
            }
            {extension.positioning &&
            <>
                <h3 className="mt-6 text-xs font-semibold uppercase tracking-wide text-ash-400">
                  Positionnement
                </h3>
                <p className="mt-3 text-sm leading-6 text-ash-700">{extension.positioning}</p>
              </>
            }
            {extension.emotion &&
            <>
                <h3 className="mt-6 text-xs font-semibold uppercase tracking-wide text-ash-400">
                  Émotion recherchée
                </h3>
                <p className="mt-3 text-sm leading-6 text-ash-700">{extension.emotion}</p>
              </>
            }
          </div>

          <div className="rounded-2xl border border-ash-200 bg-paper p-6">
            {extension.keywords.length > 0 &&
            <>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-ash-400">Mots-clés</h3>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {extension.keywords.map((keyword) =>
                <li
                  key={keyword}
                  className="rounded-lg px-2.5 py-1 text-xs font-medium"
                  style={{
                    backgroundColor: extension.signatureSoft,
                    color: extension.signature
                  }}>
                      {keyword}
                    </li>
                )}
                </ul>
              </>
            }
            <Link
              to={extPath(extension.slug, 'marque')}
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-ash-900 transition-colors duration-150 ease-out hover:text-ash-600">
              Voir la charte de marque
              <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </div>

      <MediaShowcase extension={extension} />
    </div>);

}