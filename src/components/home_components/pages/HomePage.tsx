import React from 'react';
import { SiteHeader } from '../components/SiteHeader';
import { SiteFooter } from '../components/SiteFooter';
import { HomeHero } from '../components/sections/HomeHero';
import { FeatureGrid } from '../components/sections/FeatureGrid';
import { PayrollSpotlight } from '../components/sections/PayrollSpotlight';
import { PayrollEngine } from '../components/sections/PayrollEngine';
import { DemoSection } from '../components/sections/DemoSection';
import { ExtensionsShowcase } from '../components/sections/ExtensionsShowcase';
import { PricingSection } from '../components/sections/PricingSection';
import { WaveDivider } from '../components/Dividers';

/**
 * Page d'accueil rh_manager.
 *
 * Règles de layout appliquées partout ici, pour éviter le retour du bug
 * « image qui flotte au-dessus des sections » :
 *  - aucune photo décorative en `position: absolute` hors de son cadre ;
 *  - toute sous-app / aperçu passe par `EmbeddedPreview` (containing block) ;
 *  - aucun `100vh` dans le flux de la page.
 */
export function HomePage() {
  return (
    <div className="w-full bg-ink-50 text-ink-900">
      <SiteHeader />

      <main>
        <HomeHero />
        <WaveDivider fill="#ffffff" />
        <FeatureGrid />
        <WaveDivider flip fill="#ffffff" bg="#fafaf9" />
        <PayrollSpotlight />
        <PayrollEngine />
        <DemoSection />
        <ExtensionsShowcase />
        <PricingSection />
      </main>

      <SiteFooter />
    </div>);

}