import React from 'react'
import { PageModule } from './PageModule'

import finalBulletinPaiImg from '../../../assets/images_home/final_bulletin_pai.webp'
import documentationPaiImg from '../../../assets/images_home/documentation_pai.webp'
import regimeReglesImg from '../../../assets/images_home/regime_regles.webp'
import allConfigCompilPaiImg from '../../../assets/images_home/all_config_compil_pai.webp'
import { tt } from '@/i18n/translate';

export function RegimeRegles() {
  return (
    <div id="regimes-regles" className="bg-white border-b border-ink-200">
      {/* ─── Module : Bulletin de paie (détail) ─── */}
      <PageModule
        id="module-bulletin-detail"
        eyebrow={tt("Module · Bulletin de paie")}
        title={tt("Lisez, validez et payez chaque")}
        highlight="bulletin"
        description={tt("Une page de détail complète par bulletin : net à payer, workflow de validation, détail du brut, des cotisations et des éléments manuels — avec téléchargement Excel et envoi à l'employé.")}
        features={[
          { label: tt("Workflow de validation"), desc: tt("Validation RH → Validation Compta → Paiement effectif, avec rejet possible et commentaire.") },
          { label: tt("Détail intégral"), desc: tt("temps de travail, composantes du brut, règles appliquées et rejetées, cotisations salariales et patronales.") },
          { label: tt("Éléments manuels & net"), desc: tt("avances et autres retenues, salaire imposable et net à payer mis en avant.") },
          { label: tt("Export & envoi"), desc: tt("téléchargement du bulletin en Excel et envoi à l’employé avec message RH joint.") },
        ]}
        images={[
          { src: finalBulletinPaiImg, alt: "Aperçu de la page Détail d'un bulletin de paie" },
          { src: documentationPaiImg, alt: 'Détail des cotisations et des règles appliquées' },
        ]}
        ctaLabel={tt("Découvrir le bulletin")}
        ctaHref="/app/paie/bulletins"
      />

      {/* ─── Module : Règles & Régimes de paie ─── */}
      <PageModule
        id="module-regles-regimes"
        eyebrow={tt("Module · Règles & régimes")}
        title={tt("Modélisez votre paie avec des")}
        highlight={tt("règles")}
        description={tt("Deux onglets en un : un catalogue de règles (primes, indemnités, retenues) avec conditions d'application fines, et des régimes qui regroupent vos employés et leur modèle de salaire.")}
        features={[
          { label: tt("Catalogue de règles"), desc: tt("primes, indemnités et retenues, modes de calcul fixe ou en pourcentage, ordre de calcul et plancher/plafond.") },
          { label: tt("Conditions d’application"), desc: tt("ancienneté, présence, types de contrat, postes, performance, mois d’application, causes d’annulation et non-cumul.") },
          { label: tt("Régimes & modèle de salaire"), desc: tt("régimes regroupant règles et employés, mode de salaire fixe ou horaire, application individuelle ou groupée.") },
          { label: tt("Assignation & défaut"), desc: tt("assignez un régime à chaque employé et définissez le régime appliqué par défaut.") },
        ]}
        reversed
        images={[
          { src: regimeReglesImg, alt: 'Aperçu de la page Règles & régimes de paie' },
          { src: allConfigCompilPaiImg, alt: "Conditions d'application d'une règle" },
        ]}
        ctaLabel={tt("Découvrir les règles & régimes")}
        ctaHref="/app/paie"
      />
    </div>
  )
}