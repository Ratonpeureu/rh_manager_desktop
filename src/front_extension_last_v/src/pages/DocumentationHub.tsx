import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightIcon, ClockIcon, ImageIcon, FilmIcon, PlayIcon } from 'lucide-react';
import { extensions } from '../data/extensions';
import { BrandMark } from '../components/BrandMark';
import { extPath } from '../routes';

export function DocumentationHub() {
  return (
    <main className="mx-auto max-w-shell px-5 py-16 lg:px-8">
      <div className="max-w-2xl">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-ash-500">
          Documentation utilisateur
        </p>
        <h1 className="mt-4 font-display text-[40px] font-bold leading-[1.08] tracking-tight text-ash-900">
          Les guides complets des extensions
        </h1>
        <p className="mt-5 text-[17px] leading-8 text-ash-600">
          Ce que fait chaque fonctionnalité, comment l’utiliser au quotidien et les bonnes pratiques.
          Écrit pour les utilisateurs finaux, sans jargon technique, et illustré par les captures,
          animations et vidéos de chaque produit.
        </p>
      </div>

      <div className="mt-12 space-y-5">
        {extensions.map((extension) => {
          const photos = extension.media.filter((item) => item.kind === 'photo').length;
          const gifs = extension.media.filter((item) => item.kind === 'gif').length;
          const videos = extension.media.filter((item) => item.kind === 'video').length;
          const guide = extension.guide;

          return (
            <article
              key={extension.slug}
              className="grid gap-7 rounded-3xl border border-ash-200 bg-paper p-7 shadow-soft lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
              <div>
                <div className="flex items-center gap-4">
                  <span
                    className="flex h-14 w-14 items-center justify-center rounded-2xl"
                    style={{ backgroundColor: extension.signatureSoft }}>
                    <BrandMark slug={extension.slug} className="h-8 w-8" />
                  </span>
                  <div>
                    <h2 className="font-display text-2xl font-bold tracking-tight text-ash-900">
                      {extension.name}
                    </h2>
                    <p className="text-sm font-medium" style={{ color: extension.signature }}>
                      {extension.tagline}
                    </p>
                  </div>
                </div>

                <p className="mt-5 text-[15px] leading-7 text-ash-600">
                  {guide?.intro ?? 'Aucun guide renvoyé par rh_manager pour cette extension.'}
                </p>

                {guide &&
                <div className="mt-5 flex flex-wrap items-center gap-4 text-xs font-medium text-ash-500">
                    {guide.readingTime &&
                  <span className="inline-flex items-center gap-1.5">
                        <ClockIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        {guide.readingTime}
                      </span>
                  }
                    <span>{guide.sections.length} sections</span>
                    <span>{guide.faq.length} questions fréquentes</span>
                  </div>
                }

                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-medium text-ash-500">
                  <span className="inline-flex items-center gap-1.5">
                    <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" /> {photos} captures
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <FilmIcon className="h-3.5 w-3.5" aria-hidden="true" /> {gifs} animations
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <PlayIcon className="h-3.5 w-3.5" aria-hidden="true" /> {videos} vidéos
                  </span>
                </div>

                <Link
                  to={extPath(extension.slug, 'documentation')}
                  className="mt-6 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-opacity duration-150 ease-out hover:opacity-90"
                  style={{ backgroundColor: extension.signature, color: extension.onSignature }}>
                  Ouvrir le guide
                  <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              <ol className="grid content-start gap-x-8 gap-y-1.5 sm:grid-cols-2">
                {(guide?.sections ?? []).map((section) => {
                  const illustrated = extension.media.some((item) => item.sectionId === section.id);
                  return (
                    <li key={section.id}>
                      <Link
                        to={`${extPath(extension.slug, 'documentation')}#${section.id}`}
                        className="flex gap-2.5 rounded-lg px-2 py-1.5 text-[13.5px] leading-6 text-ash-600 transition-colors duration-150 ease-out hover:bg-ash-50 hover:text-ash-900">
                        <span className="w-4 shrink-0 tabular-nums text-ash-400">{section.index}</span>
                        <span className="flex-1">{section.title}</span>
                        {illustrated &&
                        <ImageIcon
                          className="mt-1 h-3.5 w-3.5 shrink-0 text-ash-400"
                          aria-label="Section illustrée" />

                        }
                      </Link>
                    </li>);

                })}
              </ol>
            </article>);

        })}
      </div>
    </main>);

}