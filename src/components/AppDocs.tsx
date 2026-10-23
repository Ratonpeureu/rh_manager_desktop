import React from 'react'
import { Hero } from '@/docs/Hero'
import { TableOfContents } from '@/docs/TableOfContents'
import { Chapter01Welcome, Chapter02Init } from '@/docs/ChapterIntro'
import {
  Chapter03Config,
  Chapter04Regles,
  Chapter05Regimes,
} from '@/docs/ChapterConfig'
import {
  Chapter06Paiement,
  Chapter07HeuresSup,
} from '@/docs/ChapterPayment'
import {
  Chapter08Bulletins,
  Chapter09Workflow,
  Chapter10Elements,
} from '@/docs/ChapterWorkflow'
import {
  Chapter11Masse,
  Chapter12Automatisations,
} from '@/docs/ChapterReporting'
import { Chapter13Securite } from '@/docs/ChapterSecurity'
import { Chapter14Examples } from '@/docs/ChapterExamples'
import { Chapter15Parametres } from '@/docs/ChapterParametres'
import { NEW_TOC_ENTRIES, NEW_CHAPTERS } from '@/docs/docs-modules/index.ts';

export default function App() {
  return (
    <div className="min-h-screen w-full">
      <div className="mx-auto max-w-[1400px] px-4 lg:px-8 py-6 lg:py-10">
        <Hero />

        <div className="mt-8 lg:mt-12 grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-6 lg:gap-10">
          {/* Sommaire latéral */}
          <aside className="hidden lg:block">
            <TableOfContents />
          </aside>

          {/* Contenu principal */}
          <main className="space-y-14 lg:space-y-20 min-w-0 animate-fade-in">
            <Chapter01Welcome />
            <Chapter02Init />
            <Chapter03Config />
            <Chapter04Regles />
            <Chapter05Regimes />
            <Chapter06Paiement />
            <Chapter07HeuresSup />
            <Chapter08Bulletins />
            <Chapter09Workflow />
            <Chapter10Elements />
            <Chapter11Masse />
            <Chapter12Automatisations />
            <Chapter13Securite />
            <Chapter14Examples />
            <Chapter15Parametres />
            {NEW_CHAPTERS.map((Chapter, i) => (
              <Chapter key={i} />
            ))}
          </main>
        </div>
      </div>
    </div>
  )
}
