import React from 'react'
import { PageModule } from './PageModule'

import finalBulletinPaiImg from '../../../assets/images_home/final_bulletin_pai.webp'
import documentationPaiImg from '../../../assets/images_home/documentation_pai.webp'
import regimeReglesImg from '../../../assets/images_home/regime_regles.webp'
import allConfigCompilPaiImg from '../../../assets/images_home/all_config_compil_pai.webp'

export function RegimeRegles() {
  return (
    <div id="regimes-regles" className="bg-white border-b border-ink-200">
      {/* ─── Module : Bulletin de paie (détail) ─── */}
      <PageModule
        id="module-bulletin-detail"
        eyebrow="Module · Bulletin de paie"
        title="Lisez, validez et payez chaque"
        highlight="bulletin"
        description="Une page de détail complète par bulletin : net à payer, workflow de validation, détail du brut, des cotisations et des éléments manuels — avec téléchargement Excel et envoi à l'employé."
        features={[
          { label: 'Workflow de validation', desc: 'Validation RH → Validation Compta → Paiement effectif, avec rejet possible et commentaire.' },
          { label: 'Détail intégral', desc: 'temps de travail, composantes du brut, règles appliquées et rejetées, cotisations salariales et patronales.' },
          { label: 'Éléments manuels & net', desc: 'avances et autres retenues, salaire imposable et net à payer mis en avant.' },
          { label: 'Export & envoi', desc: 'téléchargement du bulletin en Excel et envoi à l’employé avec message RH joint.' },
        ]}
        images={[
          { src: finalBulletinPaiImg, alt: "Aperçu de la page Détail d'un bulletin de paie" },
          { src: documentationPaiImg, alt: 'Détail des cotisations et des règles appliquées' },
        ]}
        ctaLabel="Découvrir le bulletin"
        ctaHref="/app/paie/bulletins"
      />

      {/* ─── Module : Règles & Régimes de paie ─── */}
      <PageModule
        id="module-regles-regimes"
        eyebrow="Module · Règles & régimes"
        title="Modélisez votre paie avec des"
        highlight="règles"
        description="Deux onglets en un : un catalogue de règles (primes, indemnités, retenues) avec conditions d'application fines, et des régimes qui regroupent vos employés et leur modèle de salaire."
        features={[
          { label: 'Catalogue de règles', desc: 'primes, indemnités et retenues, modes de calcul fixe ou en pourcentage, ordre de calcul et plancher/plafond.' },
          { label: 'Conditions d’application', desc: 'ancienneté, présence, types de contrat, postes, performance, mois d’application, causes d’annulation et non-cumul.' },
          { label: 'Régimes & modèle de salaire', desc: 'régimes regroupant règles et employés, mode de salaire fixe ou horaire, application individuelle ou groupée.' },
          { label: 'Assignation & défaut', desc: 'assignez un régime à chaque employé et définissez le régime appliqué par défaut.' },
        ]}
        reversed
        images={[
          { src: regimeReglesImg, alt: 'Aperçu de la page Règles & régimes de paie' },
          { src: allConfigCompilPaiImg, alt: "Conditions d'application d'une règle" },
        ]}
        ctaLabel="Découvrir les règles & régimes"
        ctaHref="/app/paie"
      />
    </div>
  )
}