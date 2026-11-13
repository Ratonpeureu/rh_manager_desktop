import React from 'react';
import { ContactSection } from './ContactSection';
import { Hero } from './Hero';
import { PhotoStrip } from './PhotoStrip';
import { RoleGraphSection } from './RoleGraphSection';
import { tt } from '@/i18n/translate';

export function Portfolio() {
  return (
    <main className="relative w-full bg-paper font-sans text-ink-800">
      <a
        href="/"
        className="fixed top-4 start-4 z-50 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-full bg-paper/80 backdrop-blur-md border border-ink-800/10 shadow-sm hover:bg-paper transition-all"
      >{tt("← Retour à l'accueil")}</a>
      <Hero />
      <RoleGraphSection />
      <PhotoStrip />
      <ContactSection />
    </main>
  );
}