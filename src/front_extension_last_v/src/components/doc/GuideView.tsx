import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDownIcon, ClockIcon, ImageIcon } from 'lucide-react';
import type { Extension } from '../../types/extension';
import { DocBlocks } from './DocBlocks';
import { mediaForSection } from '../../data/media';
import { MediaGallery } from '../media/MediaGallery';
import { parseMarkdownBlocks } from '../../utils/markdown';
import { tt } from '@/i18n/translate';

interface GuideViewProps {
  extension: Extension;
}

export function GuideView({ extension }: GuideViewProps) {
  const { guide, signature } = extension;
  const sections = guide?.sections ?? [];
  const faq = guide?.faq ?? [];

  const [activeId, setActiveId] = useState(sections[0]?.id ?? '');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const parsedSections = useMemo(
    () => sections.map((section) => ({ ...section, blocks: parseMarkdownBlocks(section.body) })),
    [sections]
  );

  useEffect(() => {
    const ids = [...sections.map((section) => section.id), 'faq'];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.
        filter((entry) => entry.isIntersecting).
        sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActiveId(visible.target.id);
      },
      { rootMargin: '-140px 0px -65% 0px', threshold: 0 }
    );
    ids.forEach((id) => {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, [sections]);

  if (!guide) {
    return (
      <div className="rounded-2xl border border-ash-200 bg-paper p-8">
        <h2 className="font-display text-xl font-semibold text-ash-900">{tt("Guide indisponible")}</h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-ash-600">{tt("rh_manager n’a pas renvoyé de guide pour {{name}}. Rechargez la page une fois le guide publié.", { name: extension.name })}</p>
      </div>);

  }

  return (
    <div className="grid gap-10 lg:grid-cols-[240px_1fr] lg:gap-14">
      <nav aria-label={tt("Sommaire du guide")} className="lg:sticky lg:top-28 lg:self-start">
        <p className="text-xs font-semibold uppercase tracking-wide text-ash-400">{tt("Sommaire")}</p>
        <div className="rail mt-4 max-h-[60vh] space-y-0.5 overflow-y-auto pe-2">
          {sections.map((section) => {
            const isActive = activeId === section.id;
            const hasMedia = mediaForSection(extension.media, section.id).length > 0;
            return (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="flex items-start gap-2.5 rounded-lg px-2.5 py-2 text-[13px] leading-5 transition-colors duration-150 ease-out"
                style={{
                  backgroundColor: isActive ? `${signature}14` : undefined,
                  color: isActive ? signature : '#5a5a52',
                  fontWeight: isActive ? 600 : 500
                }}>
                <span className="w-4 shrink-0 tabular-nums text-ash-400">{section.index}</span>
                <span className="flex-1">{section.title}</span>
                {hasMedia &&
                <ImageIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ash-400" aria-label={tt("Section illustrée")} />
                }
              </a>);

          })}
          {faq.length > 0 &&
          <a
            href="#faq"
            className="flex gap-2.5 rounded-lg px-2.5 py-2 text-[13px] leading-5"
            style={{
              backgroundColor: activeId === 'faq' ? `${signature}14` : undefined,
              color: activeId === 'faq' ? signature : '#5a5a52',
              fontWeight: activeId === 'faq' ? 600 : 500
            }}>
              <span className="w-4 shrink-0 text-ash-400">?</span>{tt("Foire aux questions")}</a>
          }
        </div>
      </nav>

      <div className="min-w-0">
        <div className="rounded-2xl border border-ash-200 bg-paper p-6">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-2xl font-bold tracking-tight text-ash-900">{tt("Guide utilisateur {{name}}", { name: extension.name })}</h2>
            {guide.readingTime &&
            <span className="inline-flex items-center gap-1.5 rounded-md bg-ash-100 px-2 py-1 text-xs font-medium text-ash-600">
                <ClockIcon className="h-3.5 w-3.5" aria-hidden="true" />
                {guide.readingTime}
              </span>
            }
          </div>
          <p className="mt-3 max-w-2xl text-[15px] leading-7 text-ash-600">{guide.intro}</p>
        </div>

        <div className="mt-10 space-y-14">
          {parsedSections.map((section) => {
            const sectionMedia = mediaForSection(extension.media, section.id);
            return (
              <section key={section.id} id={section.id} className="doc-scroll">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-sm font-semibold tabular-nums" style={{ color: signature }}>
                    {String(section.index).padStart(2, '0')}
                  </span>
                  <h2 className="font-display text-[26px] font-bold leading-tight tracking-tight text-ash-900">
                    {section.title}
                  </h2>
                </div>
                <div className="mt-5">
                  <DocBlocks blocks={section.blocks} accent={signature} />
                </div>
                {sectionMedia.length > 0 &&
                <div className="mt-7">
                    <MediaGallery slug={extension.slug} items={sectionMedia} />
                  </div>
                }
              </section>);

          })}

          {faq.length > 0 &&
          <section id="faq" className="doc-scroll">
              <h2 className="font-display text-[26px] font-bold tracking-tight text-ash-900">{tt("Foire aux questions")}</h2>
              <div className="mt-5 max-w-3xl divide-y divide-ash-200 overflow-hidden rounded-2xl border border-ash-200 bg-paper">
                {faq.map((item, index) => {
                const isOpen = openFaq === index;
                return (
                  <div key={`${item.question}-${index}`}>
                      <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : index)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center gap-4 px-5 py-4 text-start transition-colors duration-150 ease-out hover:bg-ash-50">
                        <span className="flex-1 text-[15px] font-semibold text-ash-900">{item.question}</span>
                        <ChevronDownIcon
                        className="h-4 w-4 shrink-0 text-ash-500 transition-transform duration-200 ease-out"
                        style={{ transform: isOpen ? 'rotate(180deg)' : undefined }}
                        aria-hidden="true" />
                      
                      </button>
                      {isOpen && <p className="px-5 pb-5 text-[15px] leading-7 text-ash-600">{item.answer}</p>}
                    </div>);

              })}
              </div>
            </section>
          }
        </div>
      </div>
    </div>);

}