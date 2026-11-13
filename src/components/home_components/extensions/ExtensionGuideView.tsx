import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDownIcon, ClockIcon } from 'lucide-react';
import type { Extension } from '../types/extension';
import { DocBlocks } from './DocBlocks';
import { parseMarkdownBlocks } from '../utils/markdown';
import { tt } from '@/i18n/translate';

interface ExtensionGuideViewProps {
  extension: Extension;
}

/**
 * Guide public d'une extension : sommaire ancré + sections + FAQ.
 * Aucune donnée de compte, aucun statut d'installation — lecture seule.
 */
export function ExtensionGuideView({ extension }: ExtensionGuideViewProps) {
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
    if (sections.length === 0) return;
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

  if (!guide || sections.length === 0) {
    return (
      <div className="panel p-8">
        <h2 className="font-display text-2xl text-ink-900">{tt("Guide indisponible")}</h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-ink-600">{tt("rh_manager n’a pas renvoyé de guide pour {{name}}. Rechargez la page une fois le guide publié côté backend.", { name: extension.name })}</p>
      </div>);

  }

  return (
    <div className="grid gap-10 lg:grid-cols-[240px_1fr] lg:gap-14">
      <nav aria-label={tt("Sommaire du guide")} className="lg:sticky lg:top-28 lg:self-start">
        <p className="label-micro">{tt("Sommaire")}</p>
        <div className="rail mt-4 max-h-[60vh] space-y-0.5 overflow-y-auto pe-2">
          {sections.map((section) => {
            const isActive = activeId === section.id;
            return (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="flex items-start gap-2.5 rounded-lg px-2.5 py-2 text-[13px] leading-5 transition-colors duration-150 ease-out"
                style={{
                  backgroundColor: isActive ? `${signature}14` : undefined,
                  color: isActive ? signature : '#5a5a52',
                  fontWeight: isActive ? 700 : 500
                }}>
                
                <span className="w-4 shrink-0 font-mono tabular-nums text-ink-400">
                  {section.index}
                </span>
                <span className="flex-1">{section.title}</span>
              </a>);

          })}
          {faq.length > 0 &&
          <a
            href="#faq"
            className="flex gap-2.5 rounded-lg px-2.5 py-2 text-[13px] leading-5 transition-colors duration-150 ease-out"
            style={{
              backgroundColor: activeId === 'faq' ? `${signature}14` : undefined,
              color: activeId === 'faq' ? signature : '#5a5a52',
              fontWeight: activeId === 'faq' ? 700 : 500
            }}>
            
              <span className="w-4 shrink-0 font-mono text-ink-400">?</span>{tt("Foire aux questions")}</a>
          }
        </div>
      </nav>

      <div className="min-w-0">
        <div className="panel p-6">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-3xl tracking-tight text-ink-900">{tt("Guide utilisateur {{name}}", { name: extension.name })}</h2>
            {guide.readingTime &&
            <span className="inline-flex items-center gap-1.5 rounded-md bg-ink-100 px-2 py-1 text-xs font-semibold text-ink-600">
                <ClockIcon className="h-3.5 w-3.5" aria-hidden="true" />
                {guide.readingTime}
              </span>
            }
          </div>
          <p className="mt-3 max-w-2xl text-[15px] leading-7 text-ink-600">{guide.intro}</p>
        </div>

        <div className="mt-10 space-y-14">
          {parsedSections.map((section) =>
          <section key={section.id} id={section.id} className="doc-scroll">
              <div className="flex items-baseline gap-3">
                <span
                className="font-mono text-sm font-bold tabular-nums"
                style={{ color: signature }}>
                
                  {String(section.index).padStart(2, '0')}
                </span>
                <h2 className="font-display text-[28px] leading-tight tracking-tight text-ink-900">
                  {section.title}
                </h2>
              </div>
              <div className="mt-5">
                <DocBlocks blocks={section.blocks} accent={signature} />
              </div>
            </section>
          )}

          {faq.length > 0 &&
          <section id="faq" className="doc-scroll">
              <h2 className="font-display text-[28px] tracking-tight text-ink-900">{tt("Foire aux questions")}</h2>
              <div className="mt-5 max-w-3xl divide-y divide-ink-200 overflow-hidden rounded-xl border border-ink-200 bg-white">
                {faq.map((item, index) => {
                const isOpen = openFaq === index;
                return (
                  <div key={`${item.question}-${index}`}>
                      <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : index)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center gap-4 px-5 py-4 text-start transition-colors duration-150 ease-out hover:bg-ink-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink-900">
                      
                        <span className="flex-1 text-[15px] font-semibold text-ink-900">
                          {item.question}
                        </span>
                        <ChevronDownIcon
                        className="h-4 w-4 shrink-0 text-ink-500 transition-transform duration-200 ease-out"
                        style={{ transform: isOpen ? 'rotate(180deg)' : undefined }}
                        aria-hidden="true" />
                      
                      </button>
                      {isOpen &&
                    <p className="px-5 pb-5 text-[15px] leading-7 text-ink-600">{item.answer}</p>
                    }
                    </div>);

              })}
              </div>
            </section>
          }
        </div>
      </div>
    </div>);

}